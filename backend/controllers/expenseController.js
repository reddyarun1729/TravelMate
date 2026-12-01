import { AppError } from '../middleware/errorHandler.js';
import { buildSplitRows, calculateTripBalances } from '../utils/settlement.js';
import { notifyTripMembers } from '../utils/notifications.js';

async function getTripMembersMap(supabase, tripId) {
  const { data: members, error } = await supabase
    .from('trip_members')
    .select('user_id, role, profiles(id, full_name, email, avatar_url)')
    .eq('trip_id', tripId);

  if (error) throw error;
  const formatted = (members || []).map((m) => ({
    user_id: m.user_id,
    role: m.role,
    full_name: m.profiles?.full_name || m.profiles?.email || 'Member',
    email: m.profiles?.email || '',
    avatar_url: m.profiles?.avatar_url || null,
  }));
  return {
    members: formatted,
    memberIds: new Set(formatted.map((m) => m.user_id)),
  };
}

export async function listTripExpenses(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const [{ members }, { data: expenses, error }] = await Promise.all([
      getTripMembersMap(supabase, tripId),
      supabase
        .from('expenses')
        .select(
          '*, paid_by_profile:profiles!expenses_paid_by_fkey(full_name, avatar_url), expense_splits(id, user_id, share_amount, profiles(full_name))'
        )
        .eq('trip_id', tripId)
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false }),
    ]);

    if (error) throw error;

    const formattedExpenses = (expenses || []).map((exp) => ({
      ...exp,
      amount: Number(exp.amount),
      paid_by_name: exp.paid_by_profile?.full_name || 'Member',
      splits: (exp.expense_splits || []).map((s) => ({
        id: s.id,
        user_id: s.user_id,
        share_amount: Number(s.share_amount),
        full_name: s.profiles?.full_name || 'Member',
      })),
    }));

    const summary = calculateTripBalances({
      members,
      expenses: formattedExpenses,
    });

    return res.json({
      expenses: formattedExpenses,
      summary,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listAllMyExpenses(req, res, next) {
  try {
    const supabase = req.supabase;
    const { data: memberships, error: memErr } = await supabase
      .from('trip_members')
      .select('trip_id, trips(id, name, destination)')
      .eq('user_id', req.user.id);

    if (memErr) throw memErr;
    const trips = (memberships || []).map((m) => m.trips).filter(Boolean);
    if (trips.length === 0) {
      return res.json({ expenses: [], trips: [] });
    }

    const tripIds = trips.map((t) => t.id);
    const tripMap = new Map(trips.map((t) => [t.id, t]));

    const { data: expenses, error } = await supabase
      .from('expenses')
      .select('*, paid_by_profile:profiles!expenses_paid_by_fkey(full_name), expense_splits(user_id, share_amount)')
      .in('trip_id', tripIds)
      .order('expense_date', { ascending: false })
      .order('created_at', { ascending: false });

    if (error) throw error;

    return res.json({
      trips,
      expenses: (expenses || []).map((e) => ({
        ...e,
        amount: Number(e.amount),
        trip_name: tripMap.get(e.trip_id)?.name || 'Trip',
        paid_by_name: e.paid_by_profile?.full_name || 'Member',
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createExpense(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;
    const {
      title,
      amount,
      category,
      paid_by,
      expense_date,
      description = '',
      split_type = 'equal',
      participant_ids = [],
      custom_splits = [],
    } = req.body;

    const { members, memberIds } = await getTripMembersMap(supabase, tripId);
    const payerId = paid_by || req.user.id;
    if (!memberIds.has(payerId)) {
      throw new AppError('The payer must be a member of this trip.', 400);
    }

    const effectiveParticipants =
      split_type === 'equal' && (!participant_ids || participant_ids.length === 0)
        ? members.map((m) => m.user_id)
        : participant_ids;

    for (const uid of effectiveParticipants) {
      if (!memberIds.has(uid)) {
        throw new AppError('All split participants must be members of this trip.', 400);
      }
    }
    for (const cs of custom_splits) {
      if (!memberIds.has(cs.user_id)) {
        throw new AppError('All custom split participants must be members of this trip.', 400);
      }
    }

    const splitRows = buildSplitRows({
      amount,
      splitType: split_type,
      participantIds: effectiveParticipants,
      customSplits: custom_splits,
    });

    const { data: expense, error: expErr } = await supabase
      .from('expenses')
      .insert({
        trip_id: tripId,
        title,
        amount,
        category,
        paid_by: payerId,
        expense_date,
        description,
        split_type,
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (expErr) throw expErr;

    const { error: splitErr } = await supabase.from('expense_splits').insert(
      splitRows.map((row) => ({
        expense_id: expense.id,
        user_id: row.user_id,
        share_amount: row.share_amount,
      }))
    );

    if (splitErr) {
      await supabase.from('expenses').delete().eq('id', expense.id);
      throw splitErr;
    }

    await notifyTripMembers(supabase, {
      tripId,
      actorUserId: req.user.id,
      type: 'new_expense',
      title: 'New expense added',
      message: `${req.user.full_name} logged "${title}" (₹${Number(amount).toLocaleString('en-IN')}).`,
      link: `/trips/${tripId}?tab=expenses`,
    });

    return res.status(201).json({ expense: { ...expense, splits: splitRows } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteExpense(req, res, next) {
  try {
    const supabase = req.supabase;
    const { id: tripId, expenseId } = req.params;

    const { data: existing } = await supabase
      .from('expenses')
      .select('id, created_by')
      .eq('id', expenseId)
      .eq('trip_id', tripId)
      .maybeSingle();

    if (!existing) throw new AppError('Expense not found.', 404);

    const isPrivileged = ['owner', 'admin'].includes(req.tripMember.role);
    if (existing.created_by !== req.user.id && !isPrivileged) {
      throw new AppError('Only the expense creator, Trip Owner, or Admin can delete it.', 403);
    }

    const { error } = await supabase
      .from('expenses')
      .delete()
      .eq('id', expenseId)
      .eq('trip_id', tripId);

    if (error) throw error;
    return res.json({ message: 'Expense deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}
