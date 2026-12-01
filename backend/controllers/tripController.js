import { AppError } from '../middleware/errorHandler.js';

export async function createTrip(req, res, next) {
  try {
    const supabase = req.supabase;
    const {
      name,
      destination,
      start_date,
      end_date,
      total_budget = 0,
      description = '',
      cover_image = '',
      max_group_size = 10,
    } = req.body;

    if (new Date(end_date) < new Date(start_date)) {
      throw new AppError('Ending date must be on or after the starting date.', 400);
    }

    const { data: trip, error: tripErr } = await supabase
      .from('trips')
      .insert({
        name,
        destination,
        start_date,
        end_date,
        total_budget,
        description,
        cover_image,
        max_group_size,
        created_by: req.user.id,
      })
      .select('*')
      .single();

    if (tripErr) throw tripErr;

    const { error: memberErr } = await supabase.from('trip_members').insert({
      trip_id: trip.id,
      user_id: req.user.id,
      role: 'owner',
    });

    if (memberErr) {
      await supabase.from('trips').delete().eq('id', trip.id);
      throw memberErr;
    }

    return res.status(201).json({
      trip: { ...trip, user_role: 'owner', member_count: 1, spent_amount: 0 },
    });
  } catch (err) {
    return next(err);
  }
}

export async function listTrips(req, res, next) {
  try {
    const supabase = req.supabase;
    const { status = 'all', q = '' } = req.query;

    const { data: memberships, error } = await supabase
      .from('trip_members')
      .select('role, trips(*)')
      .eq('user_id', req.user.id);

    if (error) throw error;

    let trips = (memberships || [])
      .map((m) => (m.trips ? { ...m.trips, user_role: m.role } : null))
      .filter(Boolean);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (status === 'upcoming') {
      trips = trips.filter((t) => new Date(t.end_date) >= today);
    } else if (status === 'completed') {
      trips = trips.filter((t) => new Date(t.end_date) < today);
    }

    const search = String(q).trim().toLowerCase();
    if (search) {
      trips = trips.filter(
        (t) =>
          t.name.toLowerCase().includes(search) ||
          t.destination.toLowerCase().includes(search) ||
          (t.description || '').toLowerCase().includes(search)
      );
    }

    trips.sort((a, b) => new Date(a.start_date) - new Date(b.start_date));

    if (trips.length > 0) {
      const tripIds = trips.map((t) => t.id);
      const [{ data: memberRows }, { data: expenseRows }] = await Promise.all([
        supabase.from('trip_members').select('trip_id').in('trip_id', tripIds),
        supabase.from('expenses').select('trip_id, amount').in('trip_id', tripIds),
      ]);

      const countMap = new Map();
      for (const m of memberRows || []) {
        countMap.set(m.trip_id, (countMap.get(m.trip_id) || 0) + 1);
      }

      const spentMap = new Map();
      for (const e of expenseRows || []) {
        spentMap.set(e.trip_id, (spentMap.get(e.trip_id) || 0) + Number(e.amount || 0));
      }

      trips = trips.map((t) => ({
        ...t,
        member_count: countMap.get(t.id) || 1,
        spent_amount: Number((spentMap.get(t.id) || 0).toFixed(2)),
      }));
    }

    return res.json({ trips });
  } catch (err) {
    return next(err);
  }
}

export async function getTripById(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const [{ data: trip, error: tripErr }, { data: members, error: memErr }] = await Promise.all([
      supabase.from('trips').select('*').eq('id', tripId).single(),
      supabase
        .from('trip_members')
        .select('id, user_id, role, joined_at, profiles(id, full_name, email, avatar_url, home_city)')
        .eq('trip_id', tripId)
        .order('joined_at', { ascending: true }),
    ]);

    if (tripErr || !trip) {
      throw new AppError('Trip not found.', 404);
    }
    if (memErr) throw memErr;

    const formattedMembers = (members || []).map((m) => ({
      id: m.id,
      user_id: m.user_id,
      role: m.role,
      joined_at: m.joined_at,
      full_name: m.profiles?.full_name || m.profiles?.email || 'Member',
      email: m.profiles?.email || '',
      avatar_url: m.profiles?.avatar_url || null,
      home_city: m.profiles?.home_city || '',
    }));

    return res.json({
      trip: {
        ...trip,
        user_role: req.tripMember.role,
        members: formattedMembers,
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateTrip(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;
    const updates = { ...req.body };

    if (updates.start_date && updates.end_date && new Date(updates.end_date) < new Date(updates.start_date)) {
      throw new AppError('Ending date must be on or after the starting date.', 400);
    }

    const { data: trip, error } = await supabase
      .from('trips')
      .update(updates)
      .eq('id', tripId)
      .select('*')
      .single();

    if (error) throw error;
    return res.json({ trip: { ...trip, user_role: req.tripMember.role } });
  } catch (err) {
    return next(err);
  }
}

export async function deleteTrip(req, res, next) {
  try {
    const supabase = req.supabase;
    const tripId = req.params.id;

    const { error } = await supabase.from('trips').delete().eq('id', tripId);
    if (error) throw error;

    return res.json({ message: 'Trip deleted successfully.' });
  } catch (err) {
    return next(err);
  }
}
