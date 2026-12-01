export async function getDashboardOverview(req, res, next) {
  try {
    const supabase = req.supabase;
    const userId = req.user.id;

    const { data: memberships, error: memErr } = await supabase
      .from('trip_members')
      .select('trip_id, role, trips(*)')
      .eq('user_id', userId);

    if (memErr) throw memErr;

    const trips = (memberships || [])
      .map((m) => (m.trips ? { ...m.trips, user_role: m.role } : null))
      .filter(Boolean);

    const tripIds = trips.map((t) => t.id);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const upcomingTrips = trips
      .filter((t) => new Date(t.end_date) >= today)
      .sort((a, b) => new Date(a.start_date) - new Date(b.start_date));

    let uniqueMemberCount = 0;
    let totalExpenses = 0;
    let recentExpenses = [];

    if (tripIds.length > 0) {
      const { data: allMembers } = await supabase
        .from('trip_members')
        .select('user_id')
        .in('trip_id', tripIds);

      uniqueMemberCount = new Set((allMembers || []).map((m) => m.user_id)).size;

      const { data: expenses } = await supabase
        .from('expenses')
        .select('id, trip_id, title, amount, category, expense_date, paid_by, profiles!expenses_paid_by_fkey(full_name)')
        .in('trip_id', tripIds)
        .order('expense_date', { ascending: false })
        .order('created_at', { ascending: false });

      const tripNameMap = new Map(trips.map((t) => [t.id, t.name]));
      totalExpenses = (expenses || []).reduce((sum, e) => sum + Number(e.amount || 0), 0);
      recentExpenses = (expenses || []).slice(0, 5).map((e) => ({
        id: e.id,
        trip_id: e.trip_id,
        trip_name: tripNameMap.get(e.trip_id) || 'Trip',
        title: e.title,
        amount: Number(e.amount),
        category: e.category,
        expense_date: e.expense_date,
        paid_by_name: e.profiles?.full_name || 'Member',
      }));
    }

    const { data: recentActivities } = await supabase
      .from('notifications')
      .select('id, title, message, type, link, created_at, is_read')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(6);

    return res.json({
      stats: {
        totalTrips: trips.length,
        upcomingTrips: upcomingTrips.length,
        totalMembers: uniqueMemberCount,
        totalExpenses: Number(totalExpenses.toFixed(2)),
      },
      upcomingTrips: upcomingTrips.slice(0, 4),
      recentExpenses,
      recentActivities: recentActivities || [],
    });
  } catch (err) {
    return next(err);
  }
}
