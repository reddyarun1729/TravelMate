export function requireTripRole(allowedRoles = ['owner', 'admin', 'member']) {
  return async function authorizeTripMember(req, res, next) {
    try {
      const tripId = req.params.id || req.params.tripId;
      if (!tripId) {
        return res.status(400).json({ error: 'Trip ID is required.' });
      }

      const { data: member, error } = await req.supabase
        .from('trip_members')
        .select('id, trip_id, user_id, role')
        .eq('trip_id', tripId)
        .eq('user_id', req.user.id)
        .maybeSingle();

      if (error) {
        return next(error);
      }

      if (!member) {
        return res.status(403).json({ error: 'You are not a member of this trip.' });
      }

      if (!allowedRoles.includes(member.role)) {
        return res.status(403).json({
          error: `Insufficient permissions. Required role: ${allowedRoles.join(' or ')}.`,
        });
      }

      req.tripMember = member;
      return next();
    } catch (err) {
      return next(err);
    }
  };
}
