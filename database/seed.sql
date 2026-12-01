-- TravelMate Realistic Development Seed Script
-- Run AFTER creating demo users in Supabase Auth (or replace UUIDs with real auth.users UUIDs).
-- Example: Replace the placeholder UUIDs below with actual user IDs from auth.users.

DO $$
DECLARE
  u_aarav UUID := '11111111-1111-1111-1111-111111111111';
  u_maya  UUID := '22222222-2222-2222-2222-222222222222';
  u_rohan UUID := '33333333-3333-3333-3333-333333333333';
  u_priya UUID := '44444444-4444-4444-4444-444444444444';
  u_kabir UUID := '55555555-5555-5555-5555-555555555555';
  u_ananya UUID := '66666666-6666-6666-6666-666666666666';

  t_coorg UUID := 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';
  e_villa UUID := 'bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb';
  e_jeep  UUID := 'cccccccc-cccc-cccc-cccc-cccccccccccc';
  p_stay  UUID := 'dddddddd-dddd-dddd-dddd-dddddddddddd';
  o_estate UUID := 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee';
  o_river  UUID := 'ffffffff-ffff-ffff-ffff-ffffffffffff';
BEGIN
  -- Ensure seed only runs if the demo auth users exist
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id = u_aarav) THEN
    RAISE NOTICE 'Seed skipped: create demo auth.users first or update UUIDs in seed.sql.';
    RETURN;
  END IF;

  INSERT INTO public.trips (id, name, destination, start_date, end_date, total_budget, description, cover_image, max_group_size, created_by)
  VALUES (
    t_coorg,
    'Coorg Monsoon Coffee Retreat',
    'Madikeri, Coorg, India',
    CURRENT_DATE + 21,
    CURRENT_DATE + 24,
    30000,
    'Four days of misty coffee estates, Abbey Falls hike, jeep trails to Mandalpatti, and campfire dinners.',
    'https://images.unsplash.com/photo-1506744038136-46273834b3fb?auto=format&fit=crop&w=1200&q=80',
    8,
    u_aarav
  ) ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.trip_members (trip_id, user_id, role) VALUES
    (t_coorg, u_aarav, 'owner'),
    (t_coorg, u_maya, 'admin'),
    (t_coorg, u_rohan, 'member'),
    (t_coorg, u_priya, 'member'),
    (t_coorg, u_kabir, 'member'),
    (t_coorg, u_ananya, 'member')
  ON CONFLICT (trip_id, user_id) DO NOTHING;

  INSERT INTO public.itinerary (trip_id, created_by, day_number, activity_date, start_time, end_time, title, description, location, estimated_cost) VALUES
    (t_coorg, u_aarav, 1, CURRENT_DATE + 21, '08:00', '09:30', 'Breakfast at Coorg Gate', 'Filter coffee, Akki rotti, and pandi curry stop on the highway.', 'Kushalnagar', 1800),
    (t_coorg, u_aarav, 1, CURRENT_DATE + 21, '10:00', '12:30', 'Visit Abbey Falls', 'Scenic suspension bridge walk surrounded by spice plantations.', 'Abbey Falls Rd', 600),
    (t_coorg, u_maya, 1, CURRENT_DATE + 21, '13:00', '14:30', 'Lunch at Raintree', 'Traditional Kodava lunch platter with bamboo shoot curry.', 'Madikeri Town', 3200),
    (t_coorg, u_maya, 1, CURRENT_DATE + 21, '15:00', '17:30', 'Explore Raja''s Seat & Coffee Walk', 'Sunset viewpoint followed by estate tour.', 'Raja''s Seat', 1200),
    (t_coorg, u_aarav, 1, CURRENT_DATE + 21, '18:00', '21:00', 'Return to accommodation', 'Check-in to the hillside estate villa and evening bonfire.', 'Silver Oaks Estate', 0);

  INSERT INTO public.expenses (id, trip_id, title, amount, category, paid_by, expense_date, description, split_type, created_by)
  VALUES
    (e_villa, t_coorg, 'Hillside Coffee Estate Villa (3 Nights)', 12000, 'Accommodation', u_aarav, CURRENT_DATE, 'Full 6-guest heritage bungalow booking', 'equal', u_aarav),
    (e_jeep, t_coorg, 'Mandalpatti 4x4 Jeep & Fuel', 6000, 'Transport', u_maya, CURRENT_DATE, 'Two 4x4 jeeps + toll and diesel', 'equal', u_maya)
  ON CONFLICT (id) DO NOTHING;

  -- Total = 18,000 across 6 friends -> 3,000 per person
  INSERT INTO public.expense_splits (expense_id, user_id, share_amount) VALUES
    (e_villa, u_aarav, 2000), (e_villa, u_maya, 2000), (e_villa, u_rohan, 2000),
    (e_villa, u_priya, 2000), (e_villa, u_kabir, 2000), (e_villa, u_ananya, 2000),
    (e_jeep,  u_aarav, 1000), (e_jeep,  u_maya, 1000), (e_jeep,  u_rohan, 1000),
    (e_jeep,  u_priya, 1000), (e_jeep,  u_kabir, 1000), (e_jeep,  u_ananya, 1000)
  ON CONFLICT (expense_id, user_id) DO NOTHING;

  INSERT INTO public.polls (id, trip_id, created_by, question, category)
  VALUES (p_stay, t_coorg, u_aarav, 'Which stay vibe do we prefer for Night 3?', 'hotel')
  ON CONFLICT (id) DO NOTHING;

  INSERT INTO public.poll_options (id, poll_id, option_text) VALUES
    (o_estate, p_stay, 'Misty Coffee Estate Homestay'),
    (o_river, p_stay, 'Riverside Glamping Tents')
  ON CONFLICT (id) DO NOTHING;
END $$;
