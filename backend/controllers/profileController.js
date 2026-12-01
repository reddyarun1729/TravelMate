export async function getMyProfile(req, res, next) {
  try {
    const supabase = req.supabase;
    const userId = req.user.id;

    const [{ data: profile, error: profErr }, { data: memberships }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('trip_members').select('trip_id, trips(end_date)').eq('user_id', userId),
    ]);

    if (profErr) throw profErr;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const trips = (memberships || []).map((m) => m.trips).filter(Boolean);
    const completedTrips = trips.filter((t) => new Date(t.end_date) < today).length;

    const { data: paidExpenses } = await supabase
      .from('expenses')
      .select('amount')
      .eq('paid_by', userId);

    const totalPaid = (paidExpenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0);

    return res.json({
      profile,
      travelStats: {
        totalTrips: trips.length,
        completedTrips,
        upcomingTrips: trips.length - completedTrips,
        totalPaid: Number(totalPaid.toFixed(2)),
      },
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfile(req, res, next) {
  try {
    const supabase = req.supabase;
    const { full_name, avatar_url, bio, home_city, preferred_currency } = req.body;

    const updates = {};
    if (full_name !== undefined) updates.full_name = full_name;
    if (avatar_url !== undefined) updates.avatar_url = avatar_url;
    if (bio !== undefined) updates.bio = bio;
    if (home_city !== undefined) updates.home_city = home_city;
    if (preferred_currency !== undefined) updates.preferred_currency = preferred_currency;

    const { data: profile, error } = await supabase
      .from('profiles')
      .update(updates)
      .eq('id', req.user.id)
      .select('*')
      .single();

    if (error) throw error;
    return res.json({ profile });
  } catch (err) {
    return next(err);
  }
}
