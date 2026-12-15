-- =============================================================================
-- SkillSwap — Peer Skill Exchange & Time-Credit Platform
-- Complete Supabase / PostgreSQL Schema, Views, RPC Functions, RLS & Seed Data
-- Run this entire script in the Supabase SQL Editor.
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS pgcrypto;

-- Sequence for human-friendly unique booking codes (e.g., BK-1010A9)
CREATE SEQUENCE IF NOT EXISTS public.booking_code_seq START WITH 1010 INCREMENT BY 1;

-- -----------------------------------------------------------------------------
-- 1. TABLES & CONSTRAINTS
-- -----------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS public.members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(trim(name)) >= 2),
  bio text NOT NULL DEFAULT '',
  avatar_color text NOT NULL DEFAULT '#2563EB',
  credits_start integer NOT NULL DEFAULT 10 CHECK (credits_start = 10),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.offers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  mentor_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  title text NOT NULL CHECK (char_length(trim(title)) >= 3),
  description text NOT NULL DEFAULT '',
  category text NOT NULL CHECK (char_length(trim(category)) >= 2),
  level text NOT NULL CHECK (level IN ('Beginner', 'Intermediate', 'Advanced')),
  duration_minutes integer NOT NULL CHECK (duration_minutes IN (30, 60)),
  credit_cost integer NOT NULL CHECK (credit_cost BETWEEN 1 AND 5),
  rating_avg numeric(3,2) NOT NULL DEFAULT 0.00 CHECK (rating_avg >= 0 AND rating_avg <= 5),
  rating_count integer NOT NULL DEFAULT 0 CHECK (rating_count >= 0),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.slots (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  starts_at timestamptz NOT NULL,
  ends_at timestamptz NOT NULL,
  status text NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'booked')),
  booked_by uuid REFERENCES public.members(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT uq_slots_offer_start UNIQUE (offer_id, starts_at),
  CONSTRAINT chk_slots_end_after_start CHECK (ends_at > starts_at)
);

CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_code text NOT NULL UNIQUE,
  slot_id uuid NOT NULL REFERENCES public.slots(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  learner_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  mentor_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  credits integer NOT NULL CHECK (credits BETWEEN 1 AND 5),
  status text NOT NULL DEFAULT 'Booked' CHECK (status IN ('Booked', 'Completed', 'Cancelled')),
  created_at timestamptz NOT NULL DEFAULT now(),
  cancelled_at timestamptz,
  completed_at timestamptz,
  CONSTRAINT chk_bookings_distinct_parties CHECK (learner_id <> mentor_id)
);

-- Enforce that a slot can have at most ONE active ('Booked') booking at a time
CREATE UNIQUE INDEX IF NOT EXISTS idx_bookings_one_active_per_slot
  ON public.bookings (slot_id)
  WHERE status = 'Booked';

CREATE INDEX IF NOT EXISTS idx_bookings_learner_status ON public.bookings (learner_id, status);
CREATE INDEX IF NOT EXISTS idx_bookings_mentor_status ON public.bookings (mentor_id, status);
CREATE INDEX IF NOT EXISTS idx_slots_offer_starts ON public.slots (offer_id, starts_at);

CREATE TABLE IF NOT EXISTS public.ledger_entries (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  booking_id uuid REFERENCES public.bookings(id) ON DELETE SET NULL,
  type text NOT NULL CHECK (type IN ('booking', 'refund', 'earning')),
  amount integer NOT NULL,
  description text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_ledger_member_created ON public.ledger_entries (member_id, created_at DESC);

CREATE TABLE IF NOT EXISTS public.ratings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  booking_id uuid NOT NULL UNIQUE REFERENCES public.bookings(id) ON DELETE CASCADE,
  offer_id uuid NOT NULL REFERENCES public.offers(id) ON DELETE CASCADE,
  learner_id uuid NOT NULL REFERENCES public.members(id) ON DELETE CASCADE,
  score integer NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. DERIVED VIEWS
-- -----------------------------------------------------------------------------

CREATE OR REPLACE VIEW public.member_balances AS
SELECT
  m.id AS member_id,
  m.name,
  m.credits_start,
  COALESCE(SUM(l.amount), 0)::integer AS ledger_sum,
  (m.credits_start + COALESCE(SUM(l.amount), 0))::integer AS balance
FROM public.members m
LEFT JOIN public.ledger_entries l ON l.member_id = m.id
GROUP BY m.id, m.name, m.credits_start;

CREATE OR REPLACE VIEW public.mentor_leaderboard AS
SELECT
  m.id AS mentor_id,
  m.name,
  m.avatar_color,
  COUNT(DISTINCT b.id) FILTER (WHERE b.status = 'Completed')::integer AS completed_sessions,
  COALESCE(SUM(b.credits) FILTER (WHERE b.status = 'Completed'), 0)::integer AS credits_earned,
  COALESCE(ROUND(AVG(r.score), 2), 0.00)::numeric(3,2) AS avg_rating
FROM public.members m
LEFT JOIN public.bookings b ON b.mentor_id = m.id
LEFT JOIN public.ratings r ON r.booking_id = b.id
GROUP BY m.id, m.name, m.avatar_color
ORDER BY completed_sessions DESC, credits_earned DESC, avg_rating DESC, m.name ASC;

-- -----------------------------------------------------------------------------
-- 3. TRANSACTIONAL RPC FUNCTIONS (SECURITY DEFINER)
-- -----------------------------------------------------------------------------

CREATE OR REPLACE FUNCTION public.book_slot(
  p_slot_id uuid,
  p_learner_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_slot RECORD;
  v_learner RECORD;
  v_balance integer;
  v_active_count integer;
  v_overlap_title text;
  v_booking_id uuid;
  v_booking_code text;
  v_now timestamptz := now();
BEGIN
  SELECT
    s.id,
    s.offer_id,
    s.starts_at,
    s.ends_at,
    s.status,
    o.mentor_id,
    o.credit_cost,
    o.title
  INTO v_slot
  FROM public.slots s
  JOIN public.offers o ON o.id = s.offer_id
  WHERE s.id = p_slot_id
  FOR UPDATE OF s;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected time slot was not found.' USING ERRCODE = 'P0002';
  END IF;

  SELECT id, name, credits_start
  INTO v_learner
  FROM public.members
  WHERE id = p_learner_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Selected member profile was not found.' USING ERRCODE = 'P0002';
  END IF;

  -- Block 5: Own offer
  IF v_slot.mentor_id = p_learner_id THEN
    RAISE EXCEPTION 'You cannot book your own skill offer.' USING ERRCODE = 'P0001';
  END IF;

  -- Block 2: Taken or past slot
  IF v_slot.status <> 'open' OR EXISTS (
    SELECT 1 FROM public.bookings b
    WHERE b.slot_id = p_slot_id AND b.status = 'Booked'
  ) THEN
    RAISE EXCEPTION 'This slot is already taken. Please pick another open time slot.' USING ERRCODE = 'P0001';
  END IF;

  IF v_slot.starts_at <= v_now THEN
    RAISE EXCEPTION 'This slot is in the past and can no longer be booked.' USING ERRCODE = 'P0001';
  END IF;

  -- Block 1: Insufficient credits
  SELECT (v_learner.credits_start + COALESCE(SUM(amount), 0))::integer
  INTO v_balance
  FROM public.ledger_entries
  WHERE member_id = p_learner_id;

  IF v_balance < v_slot.credit_cost THEN
    RAISE EXCEPTION 'Insufficient credits: your balance is % credit(s), but this session costs % credit(s).',
      v_balance, v_slot.credit_cost USING ERRCODE = 'P0001';
  END IF;

  -- Block 3: Max 3 active (Booked) bookings
  SELECT COUNT(*)::integer
  INTO v_active_count
  FROM public.bookings
  WHERE learner_id = p_learner_id
    AND status = 'Booked';

  IF v_active_count >= 3 THEN
    RAISE EXCEPTION 'Booking limit reached: you already have 3 active (Booked) sessions.' USING ERRCODE = 'P0001';
  END IF;

  -- Block 4: Overlapping active session
  SELECT o2.title
  INTO v_overlap_title
  FROM public.bookings b2
  JOIN public.slots s2 ON s2.id = b2.slot_id
  JOIN public.offers o2 ON o2.id = b2.offer_id
  WHERE b2.learner_id = p_learner_id
    AND b2.status = 'Booked'
    AND s2.starts_at < v_slot.ends_at
    AND s2.ends_at > v_slot.starts_at
  LIMIT 1;

  IF v_overlap_title IS NOT NULL THEN
    RAISE EXCEPTION 'Schedule overlap: you already have a booked session ("%") overlapping this time.',
      v_overlap_title USING ERRCODE = 'P0001';
  END IF;

  v_booking_code := 'BK-' || nextval('public.booking_code_seq')::text ||
    upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 2));

  UPDATE public.slots
  SET status = 'booked',
      booked_by = p_learner_id
  WHERE id = p_slot_id;

  INSERT INTO public.bookings (
    booking_code, slot_id, offer_id, learner_id, mentor_id, credits, status
  )
  VALUES (
    v_booking_code, p_slot_id, v_slot.offer_id, p_learner_id, v_slot.mentor_id, v_slot.credit_cost, 'Booked'
  )
  RETURNING id INTO v_booking_id;

  INSERT INTO public.ledger_entries (
    member_id, booking_id, type, amount, description
  )
  VALUES (
    p_learner_id,
    v_booking_id,
    'booking',
    -v_slot.credit_cost,
    'Booked "' || v_slot.title || '" (' || v_booking_code || ')'
  );

  RETURN jsonb_build_object(
    'booking_id', v_booking_id,
    'booking_code', v_booking_code,
    'credits', v_slot.credit_cost,
    'balance_after', v_balance - v_slot.credit_cost
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_booking(
  p_booking_id uuid,
  p_learner_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_refund integer;
  v_full_refund boolean;
  v_now timestamptz := now();
BEGIN
  SELECT
    b.id,
    b.booking_code,
    b.slot_id,
    b.learner_id,
    b.credits,
    b.status,
    s.starts_at,
    o.title
  INTO v_booking
  FROM public.bookings b
  JOIN public.slots s ON s.id = b.slot_id
  JOIN public.offers o ON o.id = b.offer_id
  WHERE b.id = p_booking_id
  FOR UPDATE OF b;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_booking.learner_id <> p_learner_id THEN
    RAISE EXCEPTION 'Only the learner who made this booking can cancel it.' USING ERRCODE = 'P0001';
  END IF;

  IF v_booking.status <> 'Booked' THEN
    RAISE EXCEPTION 'Only Booked sessions can be cancelled (current status: %).', v_booking.status USING ERRCODE = 'P0001';
  END IF;

  v_full_refund := (v_booking.starts_at - v_now) >= interval '2 hours';
  IF v_full_refund THEN
    v_refund := v_booking.credits;
  ELSE
    v_refund := floor(v_booking.credits * 0.5)::integer;
  END IF;

  UPDATE public.bookings
  SET status = 'Cancelled',
      cancelled_at = v_now
  WHERE id = p_booking_id;

  UPDATE public.slots
  SET status = 'open',
      booked_by = NULL
  WHERE id = v_booking.slot_id;

  INSERT INTO public.ledger_entries (
    member_id, booking_id, type, amount, description
  )
  VALUES (
    p_learner_id,
    p_booking_id,
    'refund',
    v_refund,
    'Refund for "' || v_booking.title || '" (' || v_booking.booking_code || ')'
  );

  RETURN jsonb_build_object(
    'booking_id', p_booking_id,
    'booking_code', v_booking.booking_code,
    'refund_amount', v_refund,
    'full_refund', v_full_refund
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.complete_booking(
  p_booking_id uuid,
  p_mentor_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_now timestamptz := now();
BEGIN
  SELECT
    b.id,
    b.booking_code,
    b.mentor_id,
    b.credits,
    b.status,
    s.starts_at,
    o.title
  INTO v_booking
  FROM public.bookings b
  JOIN public.slots s ON s.id = b.slot_id
  JOIN public.offers o ON o.id = b.offer_id
  WHERE b.id = p_booking_id
  FOR UPDATE OF b;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_booking.mentor_id <> p_mentor_id THEN
    RAISE EXCEPTION 'Only the mentor who owns this offer can mark the session completed.' USING ERRCODE = 'P0001';
  END IF;

  IF v_booking.status <> 'Booked' THEN
    RAISE EXCEPTION 'Only Booked sessions can be marked completed (current status: %).', v_booking.status USING ERRCODE = 'P0001';
  END IF;

  IF v_now < v_booking.starts_at THEN
    RAISE EXCEPTION 'You can mark this session completed only after its scheduled start time.' USING ERRCODE = 'P0001';
  END IF;

  UPDATE public.bookings
  SET status = 'Completed',
      completed_at = v_now
  WHERE id = p_booking_id;

  INSERT INTO public.ledger_entries (
    member_id, booking_id, type, amount, description
  )
  VALUES (
    p_mentor_id,
    p_booking_id,
    'earning',
    v_booking.credits,
    'Earned from teaching "' || v_booking.title || '" (' || v_booking.booking_code || ')'
  );

  RETURN jsonb_build_object(
    'booking_id', p_booking_id,
    'booking_code', v_booking.booking_code,
    'credits_earned', v_booking.credits
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.rate_booking(
  p_booking_id uuid,
  p_learner_id uuid,
  p_score integer
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_booking RECORD;
  v_avg numeric(3,2);
  v_count integer;
BEGIN
  IF p_score IS NULL OR p_score < 1 OR p_score > 5 THEN
    RAISE EXCEPTION 'Rating must be an integer between 1 and 5.' USING ERRCODE = 'P0001';
  END IF;

  SELECT id, offer_id, learner_id, status
  INTO v_booking
  FROM public.bookings
  WHERE id = p_booking_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Booking not found.' USING ERRCODE = 'P0002';
  END IF;

  IF v_booking.learner_id <> p_learner_id THEN
    RAISE EXCEPTION 'Only the learner who attended this session can rate it.' USING ERRCODE = 'P0001';
  END IF;

  IF v_booking.status <> 'Completed' THEN
    RAISE EXCEPTION 'You can only rate sessions after they are marked Completed.' USING ERRCODE = 'P0001';
  END IF;

  IF EXISTS (SELECT 1 FROM public.ratings WHERE booking_id = p_booking_id) THEN
    RAISE EXCEPTION 'You have already submitted a rating for this session.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.ratings (booking_id, offer_id, learner_id, score)
  VALUES (p_booking_id, v_booking.offer_id, p_learner_id, p_score);

  SELECT
    COALESCE(ROUND(AVG(score), 2), 0.00)::numeric(3,2),
    COUNT(*)::integer
  INTO v_avg, v_count
  FROM public.ratings
  WHERE offer_id = v_booking.offer_id;

  UPDATE public.offers
  SET rating_avg = v_avg,
      rating_count = v_count
  WHERE id = v_booking.offer_id;

  RETURN jsonb_build_object(
    'booking_id', p_booking_id,
    'offer_id', v_booking.offer_id,
    'score', p_score,
    'rating_avg', v_avg,
    'rating_count', v_count
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.create_offer(
  p_mentor_id uuid,
  p_title text,
  p_description text,
  p_category text,
  p_level text,
  p_duration_minutes integer,
  p_credit_cost integer,
  p_slot_starts timestamptz[]
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_offer_id uuid;
  v_slot_ts timestamptz;
  v_now timestamptz := now();
  v_slots_created integer := 0;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.members WHERE id = p_mentor_id) THEN
    RAISE EXCEPTION 'Mentor profile not found.' USING ERRCODE = 'P0002';
  END IF;

  IF p_title IS NULL OR char_length(trim(p_title)) < 3 THEN
    RAISE EXCEPTION 'Offer title must be at least 3 characters.' USING ERRCODE = 'P0001';
  END IF;

  IF p_category IS NULL OR char_length(trim(p_category)) < 2 THEN
    RAISE EXCEPTION 'Please select or enter a valid category.' USING ERRCODE = 'P0001';
  END IF;

  IF p_level NOT IN ('Beginner', 'Intermediate', 'Advanced') THEN
    RAISE EXCEPTION 'Level must be Beginner, Intermediate, or Advanced.' USING ERRCODE = 'P0001';
  END IF;

  IF p_duration_minutes NOT IN (30, 60) THEN
    RAISE EXCEPTION 'Session duration must be 30 or 60 minutes.' USING ERRCODE = 'P0001';
  END IF;

  IF p_credit_cost IS NULL OR p_credit_cost < 1 OR p_credit_cost > 5 THEN
    RAISE EXCEPTION 'Credit cost must be between 1 and 5 credits.' USING ERRCODE = 'P0001';
  END IF;

  IF p_slot_starts IS NULL OR array_length(p_slot_starts, 1) IS NULL OR array_length(p_slot_starts, 1) < 1 THEN
    RAISE EXCEPTION 'Add at least one future time slot for your offer.' USING ERRCODE = 'P0001';
  END IF;

  INSERT INTO public.offers (
    mentor_id, title, description, category, level, duration_minutes, credit_cost
  )
  VALUES (
    p_mentor_id,
    trim(p_title),
    COALESCE(trim(p_description), ''),
    trim(p_category),
    p_level,
    p_duration_minutes,
    p_credit_cost
  )
  RETURNING id INTO v_offer_id;

  FOREACH v_slot_ts IN ARRAY p_slot_starts LOOP
    IF v_slot_ts IS NULL OR v_slot_ts <= v_now THEN
      RAISE EXCEPTION 'All time slots must be strictly in the future.' USING ERRCODE = 'P0001';
    END IF;

    IF EXISTS (
      SELECT 1 FROM public.slots
      WHERE offer_id = v_offer_id AND starts_at = v_slot_ts
    ) THEN
      RAISE EXCEPTION 'Duplicate time slot detected. Each slot on an offer must have a unique start time.' USING ERRCODE = 'P0001';
    END IF;

    INSERT INTO public.slots (offer_id, starts_at, ends_at, status)
    VALUES (
      v_offer_id,
      v_slot_ts,
      v_slot_ts + make_interval(mins => p_duration_minutes),
      'open'
    );
    v_slots_created := v_slots_created + 1;
  END LOOP;

  RETURN jsonb_build_object(
    'offer_id', v_offer_id,
    'slots_created', v_slots_created
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.reset_demo()
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_now timestamptz := now();

  m_sofia uuid := '11111111-1111-4111-8111-111111111104';
  m_aarav uuid := '11111111-1111-4111-8111-111111111101';
  m_maya  uuid := '11111111-1111-4111-8111-111111111102';
  m_liam  uuid := '11111111-1111-4111-8111-111111111103';
  m_priya uuid := '11111111-1111-4111-8111-111111111105';
  m_new   uuid := '11111111-1111-4111-8111-111111111107';

  o_html    uuid := '22222222-2222-4222-8222-222222222201';
  o_js      uuid := '22222222-2222-4222-8222-222222222202';
  o_react   uuid := '22222222-2222-4222-8222-222222222203';
  o_ts      uuid := '22222222-2222-4222-8222-222222222204';
  o_figma   uuid := '22222222-2222-4222-8222-222222222205';
  o_ui      uuid := '22222222-2222-4222-8222-222222222206';
  o_dance   uuid := '22222222-2222-4222-8222-222222222207';
  o_hiphop  uuid := '22222222-2222-4222-8222-222222222208';
  o_vocal   uuid := '22222222-2222-4222-8222-222222222209';
  o_harmony uuid := '22222222-2222-4222-8222-222222222210';
  o_guitar  uuid := '22222222-2222-4222-8222-222222222211';
  o_theory  uuid := '22222222-2222-4222-8222-222222222212';
  o_linalg  uuid := '22222222-2222-4222-8222-222222222213';
  o_sql     uuid := '22222222-2222-4222-8222-222222222214';
  o_spanish uuid := '22222222-2222-4222-8222-222222222215';
  o_writing uuid := '22222222-2222-4222-8222-222222222216';

  s_sofia_html   uuid;
  s_aarav_figma  uuid;
  s_aarav_vocal  uuid;
  s_maya_guitar  uuid;
  s_liam_figma   uuid;
  s_liam_react   uuid;
  s_maya_vocal   uuid;
  s_aarav_spanish uuid;
  s_liam_ui      uuid;

  b_1 uuid := '33333333-3333-4333-8333-333333333301';
  b_2 uuid := '33333333-3333-4333-8333-333333333302';
  b_3 uuid := '33333333-3333-4333-8333-333333333303';
  b_4 uuid := '33333333-3333-4333-8333-333333333304';
  b_5 uuid := '33333333-3333-4333-8333-333333333305';
  b_6 uuid := '33333333-3333-4333-8333-333333333306';
  b_7 uuid := '33333333-3333-4333-8333-333333333307';
  b_8 uuid := '33333333-3333-4333-8333-333333333308';
  b_9 uuid := '33333333-3333-4333-8333-333333333309';
BEGIN
  DELETE FROM public.ratings WHERE id IS NOT NULL;
  DELETE FROM public.ledger_entries WHERE id IS NOT NULL;
  DELETE FROM public.bookings WHERE id IS NOT NULL;
  DELETE FROM public.slots WHERE id IS NOT NULL;
  DELETE FROM public.offers WHERE id IS NOT NULL;
  DELETE FROM public.members WHERE id IS NOT NULL;

  PERFORM setval('public.booking_code_seq', 1020, false);

  -- 6 members (all balances < 20, New User starts cleanly with 10 credits)
  INSERT INTO public.members (id, name, bio, avatar_color, credits_start) VALUES
    (m_sofia, 'Sofia Morales', 'Contemporary dancer & Spanish mentor', '#E11D48', 10),
    (m_aarav, 'Aarav Mehta', 'Full-stack TypeScript, React & CSS architect', '#2563EB', 10),
    (m_maya,  'Maya Lin', 'Product designer specializing in Figma systems', '#0D9488', 10),
    (m_liam,  'Liam O''Connor', 'Acoustic guitarist & songwriting tutor', '#D97706', 10),
    (m_priya, 'Priya Sharma', 'Vocalist & applied math/data tutor', '#7C3AED', 10),
    (m_new,   'New User', 'Fresh peer member starting with 10 credits', '#475569', 10);

  -- 16 skill offers across Coding, Design, Dance, Singing, Music, Academics, Languages
  INSERT INTO public.offers (id, mentor_id, title, description, category, level, duration_minutes, credit_cost, rating_avg, rating_count) VALUES
    (o_html,    m_aarav, 'HTML5 & CSS3 Responsive Layouts', 'Semantic HTML5, modern Flexbox, CSS Grid, and responsive breakpoints.', 'Coding', 'Beginner', 60, 2, 0.00, 0),
    (o_js,      m_aarav, 'Modern JavaScript & Async Patterns', 'Closures, promises, async/await, and clean DOM architecture.', 'Coding', 'Intermediate', 60, 3, 0.00, 0),
    (o_react,   m_aarav, 'React Hooks & State Patterns', 'Master custom hooks, memoization, and clean state boundaries.', 'Coding', 'Advanced', 60, 4, 5.00, 1),
    (o_ts,      m_aarav, 'TypeScript Generics Workshop', 'Practical type narrowing, utility types, and inference.', 'Coding', 'Advanced', 60, 4, 0.00, 0),
    (o_figma,   m_maya,  'Figma Auto-Layout & UI Systems', 'Build responsive component libraries with variables and tokens.', 'Design', 'Intermediate', 60, 3, 0.00, 0),
    (o_ui,      m_maya,  'UI Critique & Portfolio Polish', 'Live 30-minute visual hierarchy and typography review.', 'Design', 'Beginner', 30, 2, 4.00, 1),
    (o_dance,   m_sofia, 'Contemporary Dance & Choreography', 'Floor work, musicality, and expressive movement phrases.', 'Dance', 'Intermediate', 60, 3, 0.00, 0),
    (o_hiphop,  m_sofia, 'Hip-Hop Groove & Footwork', 'Foundational grooves, isolations, and rhythm drills.', 'Dance', 'Beginner', 30, 2, 0.00, 0),
    (o_vocal,   m_priya, 'Vocal Training & Singing Basics', 'Pitch accuracy, warm-ups, and confident vocal projection.', 'Singing', 'Beginner', 30, 2, 0.00, 0),
    (o_harmony, m_priya, 'Harmonization & Breath Control', 'Diaphragmatic support and multi-part vocal harmonies.', 'Singing', 'Intermediate', 60, 3, 0.00, 0),
    (o_guitar,  m_liam,  'Acoustic Guitar Fingerpicking', 'Learn Travis picking and clean chord transitions.', 'Music', 'Beginner', 30, 2, 0.00, 0),
    (o_theory,  m_liam,  'Chord Progressions & Songwriting', 'Modal interchange, melody writing, and voice leading.', 'Music', 'Intermediate', 60, 3, 0.00, 0),
    (o_linalg,  m_priya, 'Linear Algebra for Machine Learning', 'Intuition behind eigenvalues, projections, and SVD.', 'Academics', 'Advanced', 60, 5, 0.00, 0),
    (o_sql,     m_priya, 'SQL Window Functions & Data Modeling', 'Solve analytics problems using OVER, PARTITION BY, and CTEs.', 'Academics', 'Intermediate', 60, 3, 0.00, 0),
    (o_spanish, m_sofia, 'Conversational Spanish Practice', 'Real-world dialogue practice with gentle grammar feedback.', 'Languages', 'Beginner', 30, 2, 0.00, 0),
    (o_writing, m_maya,  'Technical & Academic Writing Clinic', 'Sharpen thesis clarity, structure, and concise prose.', 'Academics', 'Beginner', 30, 1, 0.00, 0);

  -- Open slots across the next 7 days (all except o_figma which is Fully Booked)
  INSERT INTO public.slots (offer_id, starts_at, ends_at, status) VALUES
    (o_html,    v_now + interval '1 day 2 hours',  v_now + interval '1 day 3 hours',  'open'),
    (o_html,    v_now + interval '3 days 4 hours', v_now + interval '3 days 5 hours', 'open'),
    (o_html,    v_now + interval '5 days 2 hours', v_now + interval '5 days 3 hours', 'open'),
    (o_js,      v_now + interval '1 day 5 hours',  v_now + interval '1 day 6 hours',  'open'),
    (o_js,      v_now + interval '4 days 1 hour',  v_now + interval '4 days 2 hours', 'open'),
    (o_react,   v_now + interval '2 days 2 hours', v_now + interval '2 days 3 hours', 'open'),
    (o_react,   v_now + interval '5 days 4 hours', v_now + interval '5 days 5 hours', 'open'),
    (o_ts,      v_now + interval '2 days 5 hours', v_now + interval '2 days 6 hours', 'open'),
    (o_ts,      v_now + interval '6 days 2 hours', v_now + interval '6 days 3 hours', 'open'),
    (o_ui,      v_now + interval '6 hours',        v_now + interval '6 hours 30 minutes', 'open'),
    (o_ui,      v_now + interval '3 days 2 hours', v_now + interval '3 days 2 hours 30 minutes', 'open'),
    (o_dance,   v_now + interval '1 day 4 hours',  v_now + interval '1 day 5 hours',  'open'),
    (o_dance,   v_now + interval '4 days 4 hours', v_now + interval '4 days 5 hours', 'open'),
    (o_hiphop,  v_now + interval '8 hours',        v_now + interval '8 hours 30 minutes', 'open'),
    (o_hiphop,  v_now + interval '2 days 4 hours', v_now + interval '2 days 4 hours 30 minutes', 'open'),
    (o_vocal,   v_now + interval '1 day 1 hour',   v_now + interval '1 day 1 hour 30 minutes', 'open'),
    (o_vocal,   v_now + interval '3 days 5 hours', v_now + interval '3 days 5 hours 30 minutes', 'open'),
    (o_vocal,   v_now + interval '5 days 3 hours', v_now + interval '5 days 3 hours 30 minutes', 'open'),
    (o_harmony, v_now + interval '2 days 6 hours', v_now + interval '2 days 7 hours', 'open'),
    (o_harmony, v_now + interval '6 days 1 hour',  v_now + interval '6 days 2 hours', 'open'),
    (o_guitar,  v_now + interval '1 day 6 hours',  v_now + interval '1 day 6 hours 30 minutes', 'open'),
    (o_guitar,  v_now + interval '3 days 3 hours', v_now + interval '3 days 3 hours 30 minutes', 'open'),
    (o_guitar,  v_now + interval '5 days 1 hour',  v_now + interval '5 days 1 hour 30 minutes', 'open'),
    (o_theory,  v_now + interval '2 days 3 hours', v_now + interval '2 days 4 hours', 'open'),
    (o_theory,  v_now + interval '4 days 6 hours', v_now + interval '4 days 7 hours', 'open'),
    (o_linalg,  v_now + interval '2 days 7 hours', v_now + interval '2 days 8 hours', 'open'),
    (o_linalg,  v_now + interval '6 days 4 hours', v_now + interval '6 days 5 hours', 'open'),
    (o_sql,     v_now + interval '1 day 7 hours',  v_now + interval '1 day 8 hours',  'open'),
    (o_sql,     v_now + interval '4 days 2 hours', v_now + interval '4 days 3 hours', 'open'),
    (o_spanish, v_now + interval '1 day 3 hours',  v_now + interval '1 day 3 hours 30 minutes', 'open'),
    (o_spanish, v_now + interval '3 days 6 hours', v_now + interval '3 days 6 hours 30 minutes', 'open'),
    (o_writing, v_now + interval '5 hours',        v_now + interval '5 hours 30 minutes', 'open'),
    (o_writing, v_now + interval '2 days 1 hour',  v_now + interval '2 days 1 hour 30 minutes', 'open');

  -- Booked slots for demo & edge-case verification
  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_html, v_now + interval '3 hours', v_now + interval '4 hours', 'booked', m_sofia)
  RETURNING id INTO s_sofia_html;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_figma, v_now - interval '45 minutes', v_now + interval '15 minutes', 'booked', m_aarav)
  RETURNING id INTO s_aarav_figma;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_vocal, v_now + interval '45 minutes', v_now + interval '75 minutes', 'booked', m_aarav)
  RETURNING id INTO s_aarav_vocal;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_guitar, v_now + interval '2 days', v_now + interval '2 days 30 minutes', 'booked', m_maya)
  RETURNING id INTO s_maya_guitar;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_figma, v_now + interval '3 days', v_now + interval '3 days 1 hour', 'booked', m_liam)
  RETURNING id INTO s_liam_figma;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_react, v_now - interval '3 days', v_now - interval '2 days 23 hours', 'booked', m_liam)
  RETURNING id INTO s_liam_react;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_vocal, v_now - interval '1 day', v_now - interval '23 hours 30 minutes', 'booked', m_maya)
  RETURNING id INTO s_maya_vocal;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_spanish, v_now - interval '2 days', v_now - interval '1 day 23 hours 30 minutes', 'booked', m_aarav)
  RETURNING id INTO s_aarav_spanish;

  INSERT INTO public.slots (offer_id, starts_at, ends_at, status, booked_by)
  VALUES (o_ui, v_now - interval '4 days', v_now - interval '3 days 23 hours 30 minutes', 'booked', m_liam)
  RETURNING id INTO s_liam_ui;

  -- Seed bookings
  INSERT INTO public.bookings (id, booking_code, slot_id, offer_id, learner_id, mentor_id, credits, status, created_at, completed_at) VALUES
    (b_1, 'BK-1001H2', s_sofia_html,   o_html,    m_sofia, m_aarav, 2, 'Booked',    v_now - interval '4 hours', NULL),
    (b_2, 'BK-1002F1', s_aarav_figma,  o_figma,   m_aarav, m_maya,  3, 'Booked',    v_now - interval '6 hours', NULL),
    (b_3, 'BK-1003V1', s_aarav_vocal,  o_vocal,   m_aarav, m_priya, 2, 'Booked',    v_now - interval '2 hours', NULL),
    (b_4, 'BK-1004G1', s_maya_guitar,  o_guitar,  m_maya,  m_liam,  2, 'Booked',    v_now - interval '3 hours', NULL),
    (b_5, 'BK-1005F2', s_liam_figma,   o_figma,   m_liam,  m_maya,  3, 'Booked',    v_now - interval '5 hours', NULL),
    (b_6, 'BK-1006R1', s_liam_react,   o_react,   m_liam,  m_aarav, 4, 'Completed', v_now - interval '4 days',  v_now - interval '2 days 22 hours'),
    (b_7, 'BK-1007V2', s_maya_vocal,   o_vocal,   m_maya,  m_priya, 2, 'Completed', v_now - interval '2 days',  v_now - interval '23 hours'),
    (b_8, 'BK-1008S1', s_aarav_spanish,o_spanish, m_aarav, m_sofia, 2, 'Completed', v_now - interval '3 days',  v_now - interval '1 day 23 hours'),
    (b_9, 'BK-1009U1', s_liam_ui,      o_ui,      m_liam,  m_maya,  2, 'Completed', v_now - interval '5 days',  v_now - interval '3 days 23 hours');

  -- Ledger entries matching every booking and completion (all balances < 20)
  INSERT INTO public.ledger_entries (member_id, booking_id, type, amount, description, created_at) VALUES
    (m_sofia, b_1, 'booking', -2, 'Booked "HTML5 & CSS3 Responsive Layouts" (BK-1001H2)', v_now - interval '4 hours'),
    (m_aarav, b_2, 'booking', -3, 'Booked "Figma Auto-Layout & UI Systems" (BK-1002F1)', v_now - interval '6 hours'),
    (m_aarav, b_3, 'booking', -2, 'Booked "Vocal Training & Singing Basics" (BK-1003V1)', v_now - interval '2 hours'),
    (m_maya,  b_4, 'booking', -2, 'Booked "Acoustic Guitar Fingerpicking" (BK-1004G1)', v_now - interval '3 hours'),
    (m_liam,  b_5, 'booking', -3, 'Booked "Figma Auto-Layout & UI Systems" (BK-1005F2)', v_now - interval '5 hours'),
    (m_liam,  b_6, 'booking', -4, 'Booked "React Hooks & State Patterns" (BK-1006R1)', v_now - interval '4 days'),
    (m_aarav, b_6, 'earning',  4, 'Earned from teaching "React Hooks & State Patterns" (BK-1006R1)', v_now - interval '2 days 22 hours'),
    (m_maya,  b_7, 'booking', -2, 'Booked "Vocal Training & Singing Basics" (BK-1007V2)', v_now - interval '2 days'),
    (m_priya, b_7, 'earning',  2, 'Earned from teaching "Vocal Training & Singing Basics" (BK-1007V2)', v_now - interval '23 hours'),
    (m_aarav, b_8, 'booking', -2, 'Booked "Conversational Spanish Practice" (BK-1008S1)', v_now - interval '3 days'),
    (m_sofia, b_8, 'earning',  2, 'Earned from teaching "Conversational Spanish Practice" (BK-1008S1)', v_now - interval '1 day 23 hours'),
    (m_liam,  b_9, 'booking', -2, 'Booked "UI Critique & Portfolio Polish" (BK-1009U1)', v_now - interval '5 days'),
    (m_maya,  b_9, 'earning',  2, 'Earned from teaching "UI Critique & Portfolio Polish" (BK-1009U1)', v_now - interval '3 days 23 hours');

  -- Ratings (b_7 left unrated so Maya can test submitting a rating right away)
  INSERT INTO public.ratings (booking_id, offer_id, learner_id, score, created_at) VALUES
    (b_6, o_react, m_liam, 5, v_now - interval '2 days 20 hours'),
    (b_9, o_ui,    m_liam, 4, v_now - interval '3 days 20 hours');

  RETURN jsonb_build_object(
    'status', 'ok',
    'members', 6,
    'offers', 16,
    'reset_at', v_now
  );
END;
$$;

-- -----------------------------------------------------------------------------
-- 4. ROW LEVEL SECURITY & ANON PERMISSIONS
-- -----------------------------------------------------------------------------

ALTER TABLE public.members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.offers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ledger_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.ratings ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow anon read members" ON public.members;
CREATE POLICY "Allow anon read members" ON public.members FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow anon read offers" ON public.offers;
CREATE POLICY "Allow anon read offers" ON public.offers FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow anon read slots" ON public.slots;
CREATE POLICY "Allow anon read slots" ON public.slots FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow anon read bookings" ON public.bookings;
CREATE POLICY "Allow anon read bookings" ON public.bookings FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow anon read ledger" ON public.ledger_entries;
CREATE POLICY "Allow anon read ledger" ON public.ledger_entries FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "Allow anon read ratings" ON public.ratings;
CREATE POLICY "Allow anon read ratings" ON public.ratings FOR SELECT TO anon, authenticated USING (true);

REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON
  public.members,
  public.offers,
  public.slots,
  public.bookings,
  public.ledger_entries,
  public.ratings
FROM anon, authenticated;

GRANT USAGE ON SCHEMA public TO anon, authenticated;

GRANT SELECT ON
  public.members,
  public.offers,
  public.slots,
  public.bookings,
  public.ledger_entries,
  public.ratings,
  public.member_balances,
  public.mentor_leaderboard
TO anon, authenticated;

REVOKE ALL ON FUNCTION public.book_slot(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.cancel_booking(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.complete_booking(uuid, uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.rate_booking(uuid, uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.create_offer(uuid, text, text, text, text, integer, integer, timestamptz[]) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.reset_demo() FROM PUBLIC;

GRANT EXECUTE ON FUNCTION public.book_slot(uuid, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.cancel_booking(uuid, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.complete_booking(uuid, uuid) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.rate_booking(uuid, uuid, integer) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.create_offer(uuid, text, text, text, text, integer, integer, timestamptz[]) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.reset_demo() TO anon, authenticated, service_role;

-- -----------------------------------------------------------------------------
-- 5. INITIAL SEED EXECUTION
-- -----------------------------------------------------------------------------
SELECT public.reset_demo();
