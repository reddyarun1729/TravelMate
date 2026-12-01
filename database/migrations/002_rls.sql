-- TravelMate Row Level Security Policies (Migration 002)

-- Security-definer helpers avoid recursive RLS checks on trip_members
CREATE OR REPLACE FUNCTION public.is_trip_member(p_trip_id UUID, p_user_id UUID)
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trip_members
    WHERE trip_id = p_trip_id AND user_id = p_user_id
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

CREATE OR REPLACE FUNCTION public.has_trip_role(p_trip_id UUID, p_user_id UUID, p_roles TEXT[])
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.trip_members
    WHERE trip_id = p_trip_id AND user_id = p_user_id AND role = ANY(p_roles)
  );
$$ LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public;

-- Enable RLS on all 11 tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trips ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trip_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.itinerary ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.expense_splits ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.polls ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_options ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.poll_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

-- PROFILES
CREATE POLICY "Profiles readable by authenticated users"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (TRUE);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = auth.uid());

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- TRIPS
CREATE POLICY "Trips visible to members"
  ON public.trips FOR SELECT
  TO authenticated
  USING (created_by = auth.uid() OR public.is_trip_member(id, auth.uid()));

CREATE POLICY "Authenticated users can create trips"
  ON public.trips FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid());

CREATE POLICY "Owners and admins can update trips"
  ON public.trips FOR UPDATE
  TO authenticated
  USING (public.has_trip_role(id, auth.uid(), ARRAY['owner', 'admin']))
  WITH CHECK (public.has_trip_role(id, auth.uid(), ARRAY['owner', 'admin']));

CREATE POLICY "Only owners can delete trips"
  ON public.trips FOR DELETE
  TO authenticated
  USING (public.has_trip_role(id, auth.uid(), ARRAY['owner']));

-- TRIP_MEMBERS
CREATE POLICY "Members visible to co-members"
  ON public.trip_members FOR SELECT
  TO authenticated
  USING (public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Owners and admins can add members"
  ON public.trip_members FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
    OR EXISTS (
      SELECT 1 FROM public.trips t WHERE t.id = trip_id AND t.created_by = auth.uid()
    )
  );

CREATE POLICY "Owners can update member roles"
  ON public.trip_members FOR UPDATE
  TO authenticated
  USING (public.has_trip_role(trip_id, auth.uid(), ARRAY['owner']))
  WITH CHECK (public.has_trip_role(trip_id, auth.uid(), ARRAY['owner']));

CREATE POLICY "Owners/admins or self can remove members"
  ON public.trip_members FOR DELETE
  TO authenticated
  USING (
    user_id = auth.uid()
    OR public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

-- INVITATIONS
CREATE POLICY "Invitations visible to trip managers or invitee"
  ON public.invitations FOR SELECT
  TO authenticated
  USING (
    public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
    OR lower(invitee_email) = lower((SELECT email FROM public.profiles WHERE id = auth.uid()))
  );

CREATE POLICY "Owners and admins can create invitations"
  ON public.invitations FOR INSERT
  TO authenticated
  WITH CHECK (
    invited_by = auth.uid()
    AND public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

CREATE POLICY "Owners/admins or invitee can update invitation status"
  ON public.invitations FOR UPDATE
  TO authenticated
  USING (
    public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
    OR lower(invitee_email) = lower((SELECT email FROM public.profiles WHERE id = auth.uid()))
  );

-- ITINERARY
CREATE POLICY "Itinerary visible to trip members"
  ON public.itinerary FOR SELECT
  TO authenticated
  USING (public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Trip members can add itinerary items"
  ON public.itinerary FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid() AND public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Trip members can edit itinerary items"
  ON public.itinerary FOR UPDATE
  TO authenticated
  USING (public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Creators, owners and admins can delete itinerary items"
  ON public.itinerary FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

-- EXPENSES
CREATE POLICY "Expenses visible to trip members"
  ON public.expenses FOR SELECT
  TO authenticated
  USING (public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Trip members can create expenses"
  ON public.expenses FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid() AND public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Creators, owners and admins can update expenses"
  ON public.expenses FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

CREATE POLICY "Creators, owners and admins can delete expenses"
  ON public.expenses FOR DELETE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

-- EXPENSE_SPLITS
CREATE POLICY "Expense splits visible to trip members"
  ON public.expense_splits FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_id AND public.is_trip_member(e.trip_id, auth.uid())
    )
  );

CREATE POLICY "Trip members can manage expense splits"
  ON public.expense_splits FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.expenses e
      WHERE e.id = expense_id AND public.is_trip_member(e.trip_id, auth.uid())
    )
  );

-- POLLS
CREATE POLICY "Polls visible to trip members"
  ON public.polls FOR SELECT
  TO authenticated
  USING (public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Trip members can create polls"
  ON public.polls FOR INSERT
  TO authenticated
  WITH CHECK (created_by = auth.uid() AND public.is_trip_member(trip_id, auth.uid()));

CREATE POLICY "Poll creators and trip owners/admins can update polls"
  ON public.polls FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid()
    OR public.has_trip_role(trip_id, auth.uid(), ARRAY['owner', 'admin'])
  );

-- POLL_OPTIONS
CREATE POLICY "Poll options visible to trip members"
  ON public.poll_options FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_id AND public.is_trip_member(p.trip_id, auth.uid())
    )
  );

CREATE POLICY "Trip members can add poll options"
  ON public.poll_options FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_id AND public.is_trip_member(p.trip_id, auth.uid())
    )
  );

-- POLL_VOTES
CREATE POLICY "Poll votes visible to trip members"
  ON public.poll_votes FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_id AND public.is_trip_member(p.trip_id, auth.uid())
    )
  );

CREATE POLICY "Trip members can cast their own vote"
  ON public.poll_votes FOR INSERT
  TO authenticated
  WITH CHECK (
    user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.polls p
      WHERE p.id = poll_id AND p.is_closed = FALSE AND public.is_trip_member(p.trip_id, auth.uid())
    )
  );

-- NOTIFICATIONS
CREATE POLICY "Users see only their notifications"
  ON public.notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
  ON public.notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());
