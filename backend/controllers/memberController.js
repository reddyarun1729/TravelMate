import { AppError } from '../middleware/errorHandler.js';
import { notifyTripMembers } from '../utils/notifications.js';

export async function listTripMembers(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const { data: members, error } = await supabase
      .from('trip_members')
      .select('id, user_id, role, joined_at, profiles(id, full_name, email, avatar_url, home_city)')
      .eq('trip_id', tripId)
      .order('joined_at', { ascending: true });

    if (error) throw error;

    return res.json({
      members: (members || []).map((m) => ({
        id: m.id,
        user_id: m.user_id,
        role: m.role,
        joined_at: m.joined_at,
        full_name: m.profiles?.full_name || m.profiles?.email || 'Member',
        email: m.profiles?.email || '',
        avatar_url: m.profiles?.avatar_url || null,
        home_city: m.profiles?.home_city || '',
      })),
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMemberRole(req, res, next) {
  try {
    const supabase = req.supabase;
    const { id: tripId, memberId } = req.params;
    const { role } = req.body;

    const { data: target, error: findErr } = await supabase
      .from('trip_members')
      .select('id, user_id, role')
      .eq('id', memberId)
      .eq('trip_id', tripId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) throw new AppError('Trip member not found.', 404);

    if (target.role === 'owner' && role !== 'owner') {
      const { count } = await supabase
        .from('trip_members')
        .select('id', { count: 'exact', head: true })
        .eq('trip_id', tripId)
        .eq('role', 'owner');

      if ((count || 0) <= 1) {
        throw new AppError('A trip must always have at least one Trip Owner.', 400);
      }
    }

    const { data: updated, error } = await supabase
      .from('trip_members')
      .update({ role })
      .eq('id', memberId)
      .eq('trip_id', tripId)
      .select('*')
      .single();

    if (error) throw error;

    await notifyTripMembers(supabase, {
      tripId,
      actorUserId: req.user.id,
      targetUserIds: [target.user_id],
      type: 'member_update',
      title: 'Trip role updated',
      message: `Your role in the trip was updated to ${role}.`,
      link: `/trips/${tripId}`,
    });

    return res.json({ member: updated });
  } catch (err) {
    return next(err);
  }
}

export async function removeTripMember(req, res, next) {
  try {
    const supabase = req.supabase;
    const { id: tripId, memberId } = req.params;
    const actorRole = req.tripMember.role;

    const { data: target, error: findErr } = await supabase
      .from('trip_members')
      .select('id, user_id, role')
      .eq('id', memberId)
      .eq('trip_id', tripId)
      .maybeSingle();

    if (findErr) throw findErr;
    if (!target) throw new AppError('Trip member not found.', 404);

    const isSelf = target.user_id === req.user.id;
    if (!isSelf) {
      if (actorRole === 'member') {
        throw new AppError('Only Trip Owners or Admins can remove other members.', 403);
      }
      if (actorRole === 'admin' && target.role !== 'member') {
        throw new AppError('Trip Admins can only remove regular members.', 403);
      }
    }

    if (target.role === 'owner') {
      const { count } = await supabase
        .from('trip_members')
        .select('id', { count: 'exact', head: true })
        .eq('trip_id', tripId)
        .eq('role', 'owner');

      if ((count || 0) <= 1) {
        throw new AppError('Transfer ownership before leaving or removing the sole Trip Owner.', 400);
      }
    }

    const { error } = await supabase
      .from('trip_members')
      .delete()
      .eq('id', memberId)
      .eq('trip_id', tripId);

    if (error) throw error;

    await notifyTripMembers(supabase, {
      tripId,
      actorUserId: req.user.id,
      type: 'member_update',
      title: 'Member list updated',
      message: isSelf ? `${req.user.full_name} left the trip.` : `A member was removed from the trip.`,
      link: `/trips/${tripId}`,
    });

    return res.json({ message: 'Member removed successfully.' });
  } catch (err) {
    return next(err);
  }
}
