--
-- PostgreSQL database dump
--



SET statement_timeout = 0;
SET lock_timeout = 0;
SET idle_in_transaction_session_timeout = 0;
SET transaction_timeout = 0;
SET client_encoding = 'UTF8';
SET standard_conforming_strings = on;
SELECT pg_catalog.set_config('search_path', '', false);
SET check_function_bodies = false;
SET xmloption = content;
SET client_min_messages = warning;
SET row_security = off;

--
-- Name: public; Type: SCHEMA; Schema: -; Owner: -
--

CREATE SCHEMA public;


--
-- Name: SCHEMA public; Type: COMMENT; Schema: -; Owner: -
--

COMMENT ON SCHEMA public IS 'standard public schema';


--
-- Name: enforce_notification_update_columns(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.enforce_notification_update_columns() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF current_setting('role', true) = 'authenticated' THEN
    NEW.id           := OLD.id;
    NEW.recipient_id := OLD.recipient_id;
    NEW.type         := OLD.type;
    NEW.title        := OLD.title;
    NEW.body         := OLD.body;
    NEW.link         := OLD.link;
    NEW.priority     := OLD.priority;
    NEW.created_by   := OLD.created_by;
    NEW.created_at   := OLD.created_at;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: enforce_student_qaida_progress_columns(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.enforce_student_qaida_progress_columns() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
BEGIN
  IF NOT public.is_teacher() THEN
    NEW.id          := OLD.id;
    NEW.student_id  := OLD.student_id;
    NEW.card_id     := OLD.card_id;
    NEW.mastered_at := OLD.mastered_at;
    NEW.created_at  := OLD.created_at;
    IF OLD.status IN ('mastered', 'needs_work') OR NEW.status NOT IN ('seen', 'practising') THEN
      NEW.status := OLD.status;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: guard_student_delete(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.guard_student_delete() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF coalesce(current_setting('app.allow_student_delete', true), '') <> 'on' THEN
    RAISE EXCEPTION 'Deleting students is blocked: it also deletes their fees, attendance and progress. Set the status to Completed or Left Uncompleted instead. (To really delete, use SET LOCAL app.allow_student_delete = ''on'' in the same transaction.)';
  END IF;
  RETURN CASE WHEN TG_LEVEL = 'ROW' THEN OLD ELSE NULL END;
END;
$$;


--
-- Name: is_teacher(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.is_teacher() RETURNS boolean
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    SELECT
      COALESCE((auth.jwt() -> 'app_metadata' ->> 'login_disabled')::boolean, false) = false
      AND (
        COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'teacher'
        OR EXISTS (
          SELECT 1 FROM public.profiles
          WHERE id = auth.uid() AND role = 'teacher'
        )
      );
$$;


--
-- Name: my_student_id(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.my_student_id() RETURNS uuid
    LANGUAGE sql STABLE SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
    SELECT CASE
      WHEN COALESCE((auth.jwt() -> 'app_metadata' ->> 'login_disabled')::boolean, false) = true
        THEN NULL::uuid
      ELSE (SELECT student_id FROM public.profiles WHERE id = auth.uid())
    END;
$$;


--
-- Name: pkt_to_student_shift(text); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.pkt_to_student_shift(p_country text) RETURNS interval
    LANGUAGE sql STABLE
    SET search_path TO ''
    AS $$
  SELECT (now() AT TIME ZONE z) - (now() AT TIME ZONE 'Asia/Karachi')
  FROM (SELECT CASE p_country
    WHEN 'United Kingdom' THEN 'Europe/London'
    WHEN 'United States'  THEN 'America/New_York'
    WHEN 'Canada'         THEN 'America/Toronto'
    WHEN 'Australia'      THEN 'Australia/Sydney'
  END AS z) t
$$;


--
-- Name: refresh_class_times(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.refresh_class_times() RETURNS integer
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE n integer;
BEGIN
  UPDATE public.students s
  SET class_time = t.pkt
  FROM (
    SELECT id, to_char(date '2000-01-01'
                       + (class_time_local - public.pkt_to_student_shift(country)),
                       'FMHH12:MI AM') || ' PKT' AS pkt
    FROM public.students
    WHERE class_time_local IS NOT NULL
  ) t
  WHERE t.id = s.id AND t.pkt IS NOT NULL AND s.class_time IS DISTINCT FROM t.pkt;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;


--
-- Name: rls_auto_enable(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.rls_auto_enable() RETURNS event_trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'pg_catalog'
    AS $$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$$;


--
-- Name: set_class_time_local(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_class_time_local() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF TG_OP = 'UPDATE'
     AND NEW.class_time IS NOT DISTINCT FROM OLD.class_time
     AND NEW.country IS NOT DISTINCT FROM OLD.country THEN
    RETURN NEW;
  END IF;
  NEW.class_time_local := CASE
    WHEN NEW.class_time ~* '^\s*(0?[1-9]|1[0-2]):[0-5]\d\s*[AP]M'
    THEN substring(NEW.class_time from '(?i)\d{1,2}:\d{2}\s*[AP]M')::time
         + public.pkt_to_student_shift(NEW.country)
  END;
  RETURN NEW;
END;
$$;


--
-- Name: set_updated_at(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.set_updated_at() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
DECLARE ignored text[] := array_append(TG_ARGV, 'updated_at');
BEGIN
  IF to_jsonb(NEW) - ignored IS DISTINCT FROM to_jsonb(OLD) - ignored THEN
    NEW.updated_at := now();
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: stamp_fee_amount(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.stamp_fee_amount() RETURNS trigger
    LANGUAGE plpgsql
    SET search_path TO ''
    AS $$
BEGIN
  IF NEW.is_paid IS NOT TRUE THEN
    NEW.amount := NULL;
    NEW.currency := NULL;
  ELSIF NEW.amount IS NULL AND (TG_OP = 'INSERT' OR OLD.is_paid IS NOT TRUE) THEN
    SELECT s.fee, s.fee_currency INTO NEW.amount, NEW.currency
    FROM public.students s WHERE s.id = NEW.student_id;
  END IF;
  RETURN NEW;
END;
$$;


--
-- Name: sync_memorization_status(); Type: FUNCTION; Schema: public; Owner: -
--

CREATE FUNCTION public.sync_memorization_status() RETURNS trigger
    LANGUAGE plpgsql SECURITY DEFINER
    SET search_path TO 'public'
    AS $$
DECLARE
  v_student_id uuid;
  v_catalog_id uuid;
  v_total int;
  v_done int;
BEGIN
  v_student_id := COALESCE(NEW.student_id, OLD.student_id);
  SELECT catalog_id INTO v_catalog_id
    FROM memorization_chunks
    WHERE id = COALESCE(NEW.chunk_id, OLD.chunk_id);

  IF v_catalog_id IS NULL THEN
    RETURN NULL;
  END IF;

  SELECT count(*) INTO v_total
    FROM memorization_chunks WHERE catalog_id = v_catalog_id;

  SELECT count(*) INTO v_done
    FROM student_memorization_chunks smc
    JOIN memorization_chunks mc ON mc.id = smc.chunk_id
    WHERE smc.student_id = v_student_id AND mc.catalog_id = v_catalog_id;

  IF v_total = 0 THEN
    RETURN NULL;
  END IF;

  UPDATE student_memorization
    SET status = CASE WHEN v_done >= v_total THEN 'memorized' ELSE 'memorizing' END,
        revision_assigned_at = CASE
          WHEN v_done >= v_total THEN revision_assigned_at
          ELSE NULL
        END
    WHERE student_id = v_student_id AND catalog_id = v_catalog_id;

  RETURN NULL;
END;
$$;


SET default_tablespace = '';

SET default_table_access_method = heap;

--
-- Name: achievement_definitions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.achievement_definitions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    slug text NOT NULL,
    domain text NOT NULL,
    kind text DEFAULT 'badge'::text NOT NULL,
    title text NOT NULL,
    description text,
    image_url text,
    issues_certificate boolean DEFAULT false NOT NULL,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT achievement_definitions_domain_check CHECK ((domain = ANY (ARRAY['quran'::text, 'qaida'::text, 'memorization'::text, 'namaz'::text, 'streak'::text, 'quiz'::text, 'hadith'::text]))),
    CONSTRAINT achievement_definitions_kind_check CHECK ((kind = ANY (ARRAY['badge'::text, 'certificate'::text])))
);


--
-- Name: activity_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.activity_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid,
    user_id uuid,
    event_type text NOT NULL,
    path text,
    label text,
    href text,
    meta jsonb DEFAULT '{}'::jsonb NOT NULL,
    occurred_at timestamp with time zone DEFAULT now() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: ai_usage_logs; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.ai_usage_logs (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    teacher_id uuid,
    feature text DEFAULT 'quiz_generation'::text NOT NULL,
    model text DEFAULT 'gemini-2.0-flash'::text NOT NULL,
    prompt_tokens integer DEFAULT 0 NOT NULL,
    completion_tokens integer DEFAULT 0 NOT NULL,
    total_tokens integer DEFAULT 0 NOT NULL,
    status text DEFAULT 'success'::text NOT NULL,
    topic text,
    error_message text,
    CONSTRAINT ai_usage_logs_status_check CHECK ((status = ANY (ARRAY['success'::text, 'rate_limited'::text, 'error'::text, 'fallback'::text])))
);


--
-- Name: class_attendance; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_attendance (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    class_date date NOT NULL,
    status text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT class_attendance_status_check CHECK ((status = ANY (ARRAY['present'::text, 'student_absent'::text, 'teacher_absent'::text, 'holiday'::text])))
);


--
-- Name: class_sessions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.class_sessions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    started_at timestamp with time zone NOT NULL,
    ended_at timestamp with time zone,
    duration_seconds integer,
    starting_para integer,
    ending_para integer,
    paras_covered integer[] DEFAULT '{}'::integer[],
    memorization_revised text[] DEFAULT '{}'::text[],
    notes text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    ending_page integer,
    last_page integer,
    ending_line integer,
    ending_pointer_x numeric,
    ending_pointer_y numeric,
    starting_page integer,
    ending_card_id text,
    CONSTRAINT class_sessions_ending_line_check CHECK (((ending_line >= 1) AND (ending_line <= 16))),
    CONSTRAINT class_sessions_starting_page_check CHECK ((starting_page >= 1))
);


--
-- Name: fee_payments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.fee_payments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    month integer NOT NULL,
    year integer NOT NULL,
    is_paid boolean DEFAULT false,
    paid_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    amount numeric,
    currency text,
    updated_at timestamp with time zone,
    CONSTRAINT fee_payments_amount_check CHECK (((amount >= (0)::numeric) AND ((amount IS NULL) = (currency IS NULL)))),
    CONSTRAINT fee_payments_month_check CHECK (((month >= 1) AND (month <= 12)))
);


--
-- Name: hadith_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hadith_assignments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hadith_id uuid NOT NULL,
    student_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    assigned_at timestamp with time zone DEFAULT now(),
    due_date timestamp with time zone,
    CONSTRAINT hadith_assignments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text])))
);


--
-- Name: hadiths; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.hadiths (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    hadith_number integer NOT NULL,
    topic text DEFAULT 'general'::text NOT NULL,
    arabic_text text NOT NULL,
    english_text text NOT NULL,
    urdu_text text NOT NULL,
    narrator text,
    reference text NOT NULL,
    kids_lesson text NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    is_published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT hadiths_topic_check CHECK ((topic = ANY (ARRAY['manners'::text, 'knowledge'::text, 'kindness'::text, 'purity'::text, 'family'::text, 'prayer'::text, 'truthfulness'::text, 'general'::text])))
);


--
-- Name: islamic_history; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.islamic_history (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    arabic_title text,
    summary text,
    content text,
    category text DEFAULT 'Event'::text NOT NULL,
    hijri_month smallint,
    cover_image_url text,
    file_url text,
    file_type text,
    is_published boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    subtitle text,
    topic_slug text,
    target_age_group text DEFAULT 'all'::text,
    hero_virtue text,
    reading_time_mins integer DEFAULT 4,
    quran_gem jsonb DEFAULT '{}'::jsonb,
    life_lessons jsonb DEFAULT '[]'::jsonb,
    reflection_challenge text,
    quiz_id uuid,
    cover_prompt text,
    CONSTRAINT islamic_history_category_check CHECK ((category = ANY (ARRAY['Prophets'::text, 'Companions'::text, 'Battles'::text, 'Events'::text, 'Places'::text, 'Other'::text]))),
    CONSTRAINT islamic_history_file_type_check CHECK ((file_type = ANY (ARRAY['pdf'::text, 'image'::text, 'doc'::text]))),
    CONSTRAINT islamic_history_hijri_month_check CHECK (((hijri_month >= 1) AND (hijri_month <= 12))),
    CONSTRAINT islamic_history_target_age_group_check CHECK ((target_age_group = ANY (ARRAY['5-8'::text, '9-12'::text, '13-16'::text, 'all'::text])))
);


--
-- Name: media_library; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.media_library (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    type text NOT NULL,
    category text DEFAULT 'general'::text NOT NULL,
    file_url text NOT NULL,
    file_type text NOT NULL,
    meta jsonb DEFAULT '{}'::jsonb,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT media_library_file_type_check CHECK ((file_type = ANY (ARRAY['pdf'::text, 'image'::text, 'audio'::text, 'video'::text]))),
    CONSTRAINT media_library_type_check CHECK ((type = ANY (ARRAY['quran'::text, 'memorization'::text, 'general'::text, 'qaida'::text])))
);


--
-- Name: memorization_catalog; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.memorization_catalog (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    category text DEFAULT 'General'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    image_url text,
    arabic_text text,
    CONSTRAINT memorization_catalog_category_check CHECK ((category = ANY (ARRAY['Surah'::text, 'Dua'::text, 'Namaz'::text, 'General'::text])))
);


--
-- Name: memorization_chunks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.memorization_chunks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    catalog_id uuid NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    label text,
    image_url text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    arabic_text text
);


--
-- Name: monthly_report_extras; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.monthly_report_extras (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    year integer NOT NULL,
    month integer NOT NULL,
    extra_revisions text[] DEFAULT '{}'::text[] NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    edited_html text,
    edited_at timestamp with time zone,
    extra_memorized jsonb DEFAULT '[]'::jsonb NOT NULL,
    hidden_items text[] DEFAULT '{}'::text[] NOT NULL,
    CONSTRAINT monthly_report_extras_month_check CHECK (((month >= 1) AND (month <= 12))),
    CONSTRAINT monthly_report_extras_year_check CHECK (((year >= 2020) AND (year <= 2100)))
);


--
-- Name: namaz_step_parts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.namaz_step_parts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    step_id uuid NOT NULL,
    title text NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    image_url text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    arabic_text text,
    translation text,
    action_text text,
    word_tr text[],
    repeat_count smallint,
    audio_url text,
    word_timings real[],
    needs_review boolean DEFAULT false NOT NULL,
    review_note text,
    CONSTRAINT namaz_step_parts_repeat_count_check CHECK (((repeat_count IS NULL) OR (repeat_count > 0)))
);


--
-- Name: namaz_steps; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.namaz_steps (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    order_index integer DEFAULT 0 NOT NULL,
    image_url text,
    card_color text DEFAULT '#0d9488'::text NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: notifications; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.notifications (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    recipient_id uuid NOT NULL,
    type text DEFAULT 'announcement'::text NOT NULL,
    title text NOT NULL,
    body text,
    link text,
    priority text DEFAULT 'normal'::text NOT NULL,
    read_at timestamp with time zone,
    created_by uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT notifications_priority_check CHECK ((priority = ANY (ARRAY['low'::text, 'normal'::text, 'high'::text])))
);


--
-- Name: profiles; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.profiles (
    id uuid NOT NULL,
    role text DEFAULT 'student'::text NOT NULL,
    student_id uuid,
    username text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT profiles_role_check CHECK ((role = ANY (ARRAY['teacher'::text, 'student'::text])))
);


--
-- Name: qaida_audio; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.qaida_audio (
    audio_key text NOT NULL,
    audio_url text NOT NULL,
    recorded_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: quiz_assignments; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quiz_assignments (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    student_id uuid NOT NULL,
    status text DEFAULT 'pending'::text NOT NULL,
    assigned_at timestamp with time zone DEFAULT now(),
    due_date timestamp with time zone,
    CONSTRAINT quiz_assignments_status_check CHECK ((status = ANY (ARRAY['pending'::text, 'completed'::text])))
);


--
-- Name: quiz_attempts; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quiz_attempts (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    student_id uuid NOT NULL,
    assignment_id uuid,
    score integer DEFAULT 0 NOT NULL,
    total_questions integer DEFAULT 0 NOT NULL,
    percentage integer DEFAULT 0 NOT NULL,
    passed boolean DEFAULT false NOT NULL,
    answers jsonb DEFAULT '{}'::jsonb NOT NULL,
    completed_at timestamp with time zone DEFAULT now()
);


--
-- Name: quiz_questions; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quiz_questions (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    quiz_id uuid NOT NULL,
    question_text text NOT NULL,
    question_type text DEFAULT 'single_choice'::text NOT NULL,
    options jsonb DEFAULT '[]'::jsonb NOT NULL,
    explanation text,
    order_index integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT quiz_questions_question_type_check CHECK ((question_type = ANY (ARRAY['single_choice'::text, 'multi_choice'::text, 'true_false'::text])))
);


--
-- Name: quizzes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quizzes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    title text NOT NULL,
    description text,
    category text DEFAULT 'general'::text NOT NULL,
    age_group text DEFAULT 'all'::text NOT NULL,
    passing_score integer DEFAULT 80 NOT NULL,
    badge_slug text NOT NULL,
    badge_title text NOT NULL,
    badge_description text,
    is_published boolean DEFAULT true NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT quizzes_age_group_check CHECK ((age_group = ANY (ARRAY['5-8'::text, '9-12'::text, '13-16'::text, 'all'::text]))),
    CONSTRAINT quizzes_category_check CHECK ((category = ANY (ARRAY['general'::text, 'seerah'::text, 'prophets'::text, 'quran'::text, 'hadith'::text, 'fiqh'::text, 'events'::text])))
);


--
-- Name: quran_rounds; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.quran_rounds (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    type text NOT NULL,
    round_number integer DEFAULT 1 NOT NULL,
    started_at date NOT NULL,
    completed_at date,
    desc_completed integer DEFAULT 0 NOT NULL,
    asc_completed integer DEFAULT 0 NOT NULL,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    updated_at timestamp with time zone,
    CONSTRAINT quran_rounds_asc_completed_check CHECK (((asc_completed >= 0) AND (asc_completed <= 30))),
    CONSTRAINT quran_rounds_desc_completed_check CHECK (((desc_completed >= 0) AND (desc_completed <= 30))),
    CONSTRAINT quran_rounds_type_check CHECK ((type = ANY (ARRAY['qaida'::text, 'quran'::text])))
);


--
-- Name: session_mistakes; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.session_mistakes (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    session_id uuid,
    student_id uuid NOT NULL,
    para_number integer NOT NULL,
    page integer NOT NULL,
    x_pct numeric NOT NULL,
    y_pct numeric NOT NULL,
    category text NOT NULL,
    severity integer DEFAULT 1 NOT NULL,
    note text,
    resolved_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT session_mistakes_category_check CHECK ((category = ANY (ARRAY['tajweed'::text, 'pronunciation'::text, 'forgot'::text, 'hesitation'::text, 'other'::text]))),
    CONSTRAINT session_mistakes_page_check CHECK ((page >= 1)),
    CONSTRAINT session_mistakes_para_number_check CHECK (((para_number >= 1) AND (para_number <= 30))),
    CONSTRAINT session_mistakes_severity_check CHECK (((severity >= 1) AND (severity <= 3))),
    CONSTRAINT session_mistakes_x_pct_check CHECK (((x_pct >= (0)::numeric) AND (x_pct <= (1)::numeric))),
    CONSTRAINT session_mistakes_y_pct_check CHECK (((y_pct >= (0)::numeric) AND (y_pct <= (1)::numeric)))
);


--
-- Name: student_achievements; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_achievements (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    achievement_id uuid NOT NULL,
    earned_at timestamp with time zone DEFAULT now(),
    source text,
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: student_certificates; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_certificates (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    achievement_id uuid NOT NULL,
    student_achievement_id uuid,
    certificate_number text NOT NULL,
    issued_at timestamp with time zone DEFAULT now(),
    metadata jsonb DEFAULT '{}'::jsonb NOT NULL
);


--
-- Name: student_hadith_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_hadith_progress (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    hadith_id uuid NOT NULL,
    status text DEFAULT 'reading'::text NOT NULL,
    memorized_at timestamp with time zone,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT student_hadith_progress_status_check CHECK ((status = ANY (ARRAY['reading'::text, 'memorizing'::text, 'memorized'::text])))
);


--
-- Name: student_memorization; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_memorization (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    catalog_id uuid NOT NULL,
    status text DEFAULT 'memorizing'::text NOT NULL,
    last_revised_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    revision_assigned_at timestamp with time zone,
    updated_at timestamp with time zone,
    CONSTRAINT student_memorization_status_check CHECK ((status = ANY (ARRAY['memorizing'::text, 'memorized'::text])))
);


--
-- Name: student_memorization_chunks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_memorization_chunks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    chunk_id uuid NOT NULL,
    memorized_at timestamp with time zone DEFAULT now()
);


--
-- Name: student_para_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_para_progress (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    para_number integer NOT NULL,
    last_page integer DEFAULT 1 NOT NULL,
    total_pages integer,
    updated_at timestamp with time zone DEFAULT now() NOT NULL,
    last_line integer,
    last_pointer_x numeric,
    last_pointer_y numeric,
    CONSTRAINT student_para_progress_bounds_check CHECK ((((para_number >= 0) AND (para_number <= 30)) AND (last_page >= 1))),
    CONSTRAINT student_para_progress_last_line_check CHECK (((last_line >= 1) AND (last_line <= 16))),
    CONSTRAINT student_para_progress_para_number_check CHECK (((para_number >= 0) AND (para_number <= 30)))
);


--
-- Name: student_qaida_checks; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_qaida_checks (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    unit smallint NOT NULL,
    score smallint NOT NULL,
    total smallint NOT NULL,
    passed boolean NOT NULL,
    note text,
    checked_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT student_qaida_checks_check CHECK (((total > 0) AND (score <= total))),
    CONSTRAINT student_qaida_checks_score_check CHECK ((score >= 0)),
    CONSTRAINT student_qaida_checks_unit_check CHECK (((unit >= 1) AND (unit <= 10)))
);


--
-- Name: student_qaida_letters; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_qaida_letters (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    letter_key text NOT NULL,
    learned_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: student_qaida_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_qaida_progress (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    card_id text NOT NULL,
    status text DEFAULT 'seen'::text NOT NULL,
    attempts integer DEFAULT 0 NOT NULL,
    correct integer DEFAULT 0 NOT NULL,
    last_seen_at timestamp with time zone DEFAULT now() NOT NULL,
    mastered_at timestamp with time zone,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT student_qaida_progress_attempts_check CHECK ((attempts >= 0)),
    CONSTRAINT student_qaida_progress_check CHECK (((correct >= 0) AND (correct <= attempts))),
    CONSTRAINT student_qaida_progress_status_check CHECK ((status = ANY (ARRAY['seen'::text, 'practising'::text, 'mastered'::text, 'needs_work'::text])))
);


--
-- Name: student_story_progress; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.student_story_progress (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    student_id uuid NOT NULL,
    story_id uuid NOT NULL,
    completed_at timestamp with time zone DEFAULT now() NOT NULL,
    reflection_pledged boolean DEFAULT false NOT NULL,
    quiz_attempt_id uuid,
    created_at timestamp with time zone DEFAULT now() NOT NULL
);


--
-- Name: students; Type: TABLE; Schema: public; Owner: -
--

CREATE TABLE public.students (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    name text NOT NULL,
    guardian_name text NOT NULL,
    country text,
    started_at date NOT NULL,
    ended_at date,
    status text DEFAULT 'Reading'::text NOT NULL,
    fee numeric NOT NULL,
    fee_currency text DEFAULT 'GBP'::text NOT NULL,
    class_time text,
    created_at timestamp with time zone DEFAULT now() NOT NULL,
    is_qaida boolean DEFAULT true NOT NULL,
    desc_completed integer DEFAULT 0 NOT NULL,
    asc_completed integer DEFAULT 0 NOT NULL,
    class_days smallint[],
    qaida_media_id uuid,
    last_device text,
    last_device_at timestamp with time zone,
    qaida_card_id text,
    gender text,
    class_time_local time without time zone,
    updated_at timestamp with time zone,
    CONSTRAINT students_asc_completed_check CHECK (((asc_completed >= 0) AND (asc_completed <= 30))),
    CONSTRAINT students_desc_completed_check CHECK (((desc_completed >= 0) AND (desc_completed <= 30))),
    CONSTRAINT students_fee_currency_check CHECK ((fee_currency = ANY (ARRAY['PKR'::text, 'USD'::text, 'GBP'::text, 'SAR'::text, 'BHD'::text, 'CAD'::text, 'AUD'::text, 'EUR'::text, 'AED'::text, 'QAR'::text, 'KWD'::text, 'OMR'::text]))),
    CONSTRAINT students_gender_check CHECK ((gender = ANY (ARRAY['boy'::text, 'girl'::text]))),
    CONSTRAINT students_status_check CHECK ((status = ANY (ARRAY['Reading'::text, 'Completed'::text, 'Left Uncompleted'::text])))
);


--
-- Name: COLUMN students.class_days; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.students.class_days IS 'Days of week the student has class: 0=Sun … 6=Sat. Empty/null = not configured.';


--
-- Name: COLUMN students.class_time_local; Type: COMMENT; Schema: public; Owner: -
--

COMMENT ON COLUMN public.students.class_time_local IS 'Class time on the student''s own clock. Set by trigger from class_time; NULL where clocks never change. Do not edit: edit class_time.';


--
-- Name: achievement_definitions achievement_definitions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.achievement_definitions
    ADD CONSTRAINT achievement_definitions_pkey PRIMARY KEY (id);


--
-- Name: achievement_definitions achievement_definitions_slug_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.achievement_definitions
    ADD CONSTRAINT achievement_definitions_slug_key UNIQUE (slug);


--
-- Name: activity_logs activity_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_pkey PRIMARY KEY (id);


--
-- Name: ai_usage_logs ai_usage_logs_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_usage_logs
    ADD CONSTRAINT ai_usage_logs_pkey PRIMARY KEY (id);


--
-- Name: class_attendance class_attendance_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_attendance
    ADD CONSTRAINT class_attendance_pkey PRIMARY KEY (id);


--
-- Name: class_attendance class_attendance_student_date_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_attendance
    ADD CONSTRAINT class_attendance_student_date_key UNIQUE (student_id, class_date);


--
-- Name: class_sessions class_sessions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_sessions
    ADD CONSTRAINT class_sessions_pkey PRIMARY KEY (id);


--
-- Name: fee_payments fee_payments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fee_payments
    ADD CONSTRAINT fee_payments_pkey PRIMARY KEY (id);


--
-- Name: fee_payments fee_payments_student_id_month_year_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fee_payments
    ADD CONSTRAINT fee_payments_student_id_month_year_key UNIQUE (student_id, month, year);


--
-- Name: hadith_assignments hadith_assignments_hadith_id_student_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadith_assignments
    ADD CONSTRAINT hadith_assignments_hadith_id_student_id_key UNIQUE (hadith_id, student_id);


--
-- Name: hadith_assignments hadith_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadith_assignments
    ADD CONSTRAINT hadith_assignments_pkey PRIMARY KEY (id);


--
-- Name: hadiths hadiths_hadith_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadiths
    ADD CONSTRAINT hadiths_hadith_number_key UNIQUE (hadith_number);


--
-- Name: hadiths hadiths_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadiths
    ADD CONSTRAINT hadiths_pkey PRIMARY KEY (id);


--
-- Name: islamic_history islamic_history_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.islamic_history
    ADD CONSTRAINT islamic_history_pkey PRIMARY KEY (id);


--
-- Name: media_library media_library_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.media_library
    ADD CONSTRAINT media_library_pkey PRIMARY KEY (id);


--
-- Name: memorization_catalog memorization_catalog_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memorization_catalog
    ADD CONSTRAINT memorization_catalog_pkey PRIMARY KEY (id);


--
-- Name: memorization_catalog memorization_catalog_title_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memorization_catalog
    ADD CONSTRAINT memorization_catalog_title_key UNIQUE (title);


--
-- Name: memorization_chunks memorization_chunks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memorization_chunks
    ADD CONSTRAINT memorization_chunks_pkey PRIMARY KEY (id);


--
-- Name: monthly_report_extras monthly_report_extras_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.monthly_report_extras
    ADD CONSTRAINT monthly_report_extras_pkey PRIMARY KEY (id);


--
-- Name: monthly_report_extras monthly_report_extras_student_month_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.monthly_report_extras
    ADD CONSTRAINT monthly_report_extras_student_month_key UNIQUE (student_id, year, month);


--
-- Name: namaz_step_parts namaz_step_parts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.namaz_step_parts
    ADD CONSTRAINT namaz_step_parts_pkey PRIMARY KEY (id);


--
-- Name: namaz_step_parts namaz_step_parts_step_id_title_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.namaz_step_parts
    ADD CONSTRAINT namaz_step_parts_step_id_title_key UNIQUE (step_id, title);


--
-- Name: namaz_steps namaz_steps_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.namaz_steps
    ADD CONSTRAINT namaz_steps_pkey PRIMARY KEY (id);


--
-- Name: namaz_steps namaz_steps_title_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.namaz_steps
    ADD CONSTRAINT namaz_steps_title_key UNIQUE (title);


--
-- Name: notifications notifications_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_pkey PRIMARY KEY (id);


--
-- Name: profiles profiles_username_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_username_key UNIQUE (username);


--
-- Name: qaida_audio qaida_audio_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.qaida_audio
    ADD CONSTRAINT qaida_audio_pkey PRIMARY KEY (audio_key);


--
-- Name: quiz_assignments quiz_assignments_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_pkey PRIMARY KEY (id);


--
-- Name: quiz_assignments quiz_assignments_quiz_id_student_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_quiz_id_student_id_key UNIQUE (quiz_id, student_id);


--
-- Name: quiz_attempts quiz_attempts_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_pkey PRIMARY KEY (id);


--
-- Name: quiz_questions quiz_questions_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_pkey PRIMARY KEY (id);


--
-- Name: quizzes quizzes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quizzes
    ADD CONSTRAINT quizzes_pkey PRIMARY KEY (id);


--
-- Name: quran_rounds quran_rounds_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quran_rounds
    ADD CONSTRAINT quran_rounds_pkey PRIMARY KEY (id);


--
-- Name: quran_rounds quran_rounds_student_id_type_round_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quran_rounds
    ADD CONSTRAINT quran_rounds_student_id_type_round_number_key UNIQUE (student_id, type, round_number);


--
-- Name: session_mistakes session_mistakes_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_mistakes
    ADD CONSTRAINT session_mistakes_pkey PRIMARY KEY (id);


--
-- Name: student_achievements student_achievements_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_achievements
    ADD CONSTRAINT student_achievements_pkey PRIMARY KEY (id);


--
-- Name: student_achievements student_achievements_student_id_achievement_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_achievements
    ADD CONSTRAINT student_achievements_student_id_achievement_id_key UNIQUE (student_id, achievement_id);


--
-- Name: student_certificates student_certificates_certificate_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_certificate_number_key UNIQUE (certificate_number);


--
-- Name: student_certificates student_certificates_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_pkey PRIMARY KEY (id);


--
-- Name: student_certificates student_certificates_student_id_achievement_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_student_id_achievement_id_key UNIQUE (student_id, achievement_id);


--
-- Name: student_hadith_progress student_hadith_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_hadith_progress
    ADD CONSTRAINT student_hadith_progress_pkey PRIMARY KEY (id);


--
-- Name: student_hadith_progress student_hadith_progress_student_id_hadith_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_hadith_progress
    ADD CONSTRAINT student_hadith_progress_student_id_hadith_id_key UNIQUE (student_id, hadith_id);


--
-- Name: student_memorization_chunks student_memorization_chunks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization_chunks
    ADD CONSTRAINT student_memorization_chunks_pkey PRIMARY KEY (id);


--
-- Name: student_memorization_chunks student_memorization_chunks_student_id_chunk_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization_chunks
    ADD CONSTRAINT student_memorization_chunks_student_id_chunk_id_key UNIQUE (student_id, chunk_id);


--
-- Name: student_memorization student_memorization_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization
    ADD CONSTRAINT student_memorization_pkey PRIMARY KEY (id);


--
-- Name: student_memorization student_memorization_student_id_catalog_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization
    ADD CONSTRAINT student_memorization_student_id_catalog_id_key UNIQUE (student_id, catalog_id);


--
-- Name: student_para_progress student_para_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_para_progress
    ADD CONSTRAINT student_para_progress_pkey PRIMARY KEY (id);


--
-- Name: student_para_progress student_para_progress_student_id_para_number_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_para_progress
    ADD CONSTRAINT student_para_progress_student_id_para_number_key UNIQUE (student_id, para_number);


--
-- Name: student_qaida_checks student_qaida_checks_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_checks
    ADD CONSTRAINT student_qaida_checks_pkey PRIMARY KEY (id);


--
-- Name: student_qaida_letters student_qaida_letters_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_letters
    ADD CONSTRAINT student_qaida_letters_pkey PRIMARY KEY (id);


--
-- Name: student_qaida_letters student_qaida_letters_student_letter_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_letters
    ADD CONSTRAINT student_qaida_letters_student_letter_key UNIQUE (student_id, letter_key);


--
-- Name: student_qaida_progress student_qaida_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_progress
    ADD CONSTRAINT student_qaida_progress_pkey PRIMARY KEY (id);


--
-- Name: student_qaida_progress student_qaida_progress_student_id_card_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_progress
    ADD CONSTRAINT student_qaida_progress_student_id_card_id_key UNIQUE (student_id, card_id);


--
-- Name: student_story_progress student_story_progress_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_story_progress
    ADD CONSTRAINT student_story_progress_pkey PRIMARY KEY (id);


--
-- Name: student_story_progress student_story_progress_student_id_story_id_key; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_story_progress
    ADD CONSTRAINT student_story_progress_student_id_story_id_key UNIQUE (student_id, story_id);


--
-- Name: students students_pkey; Type: CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_pkey PRIMARY KEY (id);


--
-- Name: idx_achievement_definitions_domain; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_achievement_definitions_domain ON public.achievement_definitions USING btree (domain);


--
-- Name: idx_activity_logs_event_type; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_logs_event_type ON public.activity_logs USING btree (event_type);


--
-- Name: idx_activity_logs_occurred_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_logs_occurred_at ON public.activity_logs USING btree (occurred_at DESC);


--
-- Name: idx_activity_logs_student_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_activity_logs_student_time ON public.activity_logs USING btree (student_id, occurred_at DESC);


--
-- Name: idx_ai_usage_created_at; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_usage_created_at ON public.ai_usage_logs USING btree (created_at);


--
-- Name: idx_ai_usage_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_usage_status ON public.ai_usage_logs USING btree (status);


--
-- Name: idx_ai_usage_teacher; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_ai_usage_teacher ON public.ai_usage_logs USING btree (teacher_id);


--
-- Name: idx_class_sessions_started; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_sessions_started ON public.class_sessions USING btree (started_at DESC);


--
-- Name: idx_class_sessions_student_started; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_class_sessions_student_started ON public.class_sessions USING btree (student_id, started_at DESC);


--
-- Name: idx_fee_payments_month_year; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_fee_payments_month_year ON public.fee_payments USING btree (month, year);


--
-- Name: idx_hadith_assignments_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hadith_assignments_status ON public.hadith_assignments USING btree (status);


--
-- Name: idx_hadith_assignments_student; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hadith_assignments_student ON public.hadith_assignments USING btree (student_id);


--
-- Name: idx_hadiths_is_published; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hadiths_is_published ON public.hadiths USING btree (is_published);


--
-- Name: idx_hadiths_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hadiths_order ON public.hadiths USING btree (order_index);


--
-- Name: idx_hadiths_topic; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_hadiths_topic ON public.hadiths USING btree (topic);


--
-- Name: idx_islamic_history_topic_slug; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX idx_islamic_history_topic_slug ON public.islamic_history USING btree (topic_slug) WHERE (topic_slug IS NOT NULL);


--
-- Name: idx_media_type_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_media_type_category ON public.media_library USING btree (type, category);


--
-- Name: idx_mem_chunks_catalog; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_mem_chunks_catalog ON public.memorization_chunks USING btree (catalog_id, order_index);


--
-- Name: idx_namaz_parts_step; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_namaz_parts_step ON public.namaz_step_parts USING btree (step_id, order_index);


--
-- Name: idx_namaz_steps_order; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_namaz_steps_order ON public.namaz_steps USING btree (order_index);


--
-- Name: idx_notifications_recipient_time; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_notifications_recipient_time ON public.notifications USING btree (recipient_id, created_at DESC);


--
-- Name: idx_quiz_assignments_student; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_assignments_student ON public.quiz_assignments USING btree (student_id, status);


--
-- Name: idx_quiz_attempts_quiz; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_attempts_quiz ON public.quiz_attempts USING btree (quiz_id);


--
-- Name: idx_quiz_attempts_student; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_attempts_student ON public.quiz_attempts USING btree (student_id);


--
-- Name: idx_quiz_questions_quiz; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quiz_questions_quiz ON public.quiz_questions USING btree (quiz_id, order_index);


--
-- Name: idx_quizzes_category; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quizzes_category ON public.quizzes USING btree (category);


--
-- Name: idx_quizzes_is_published; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_quizzes_is_published ON public.quizzes USING btree (is_published);


--
-- Name: idx_session_mistakes_session; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_mistakes_session ON public.session_mistakes USING btree (session_id);


--
-- Name: idx_session_mistakes_student_para_page; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_mistakes_student_para_page ON public.session_mistakes USING btree (student_id, para_number, page);


--
-- Name: idx_session_mistakes_unresolved; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_session_mistakes_unresolved ON public.session_mistakes USING btree (student_id, resolved_at) WHERE (resolved_at IS NULL);


--
-- Name: idx_student_hadith_progress_hadith; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_hadith_progress_hadith ON public.student_hadith_progress USING btree (hadith_id);


--
-- Name: idx_student_hadith_progress_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_hadith_progress_status ON public.student_hadith_progress USING btree (status);


--
-- Name: idx_student_mem_catalog; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_mem_catalog ON public.student_memorization USING btree (catalog_id);


--
-- Name: idx_student_mem_chunks_chunk; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_mem_chunks_chunk ON public.student_memorization_chunks USING btree (chunk_id);


--
-- Name: idx_student_mem_revision_assigned; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_mem_revision_assigned ON public.student_memorization USING btree (student_id) WHERE ((status = 'memorized'::text) AND (revision_assigned_at IS NOT NULL));


--
-- Name: idx_student_qaida_checks_student; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_qaida_checks_student ON public.student_qaida_checks USING btree (student_id, unit);


--
-- Name: idx_student_story_progress_story; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_student_story_progress_story ON public.student_story_progress USING btree (story_id);


--
-- Name: idx_students_status; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX idx_students_status ON public.students USING btree (status);


--
-- Name: islamic_history_category_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX islamic_history_category_idx ON public.islamic_history USING btree (category) WHERE (is_published = true);


--
-- Name: islamic_history_month_idx; Type: INDEX; Schema: public; Owner: -
--

CREATE INDEX islamic_history_month_idx ON public.islamic_history USING btree (hijri_month) WHERE (is_published = true);


--
-- Name: profiles_student_id_key; Type: INDEX; Schema: public; Owner: -
--

CREATE UNIQUE INDEX profiles_student_id_key ON public.profiles USING btree (student_id) WHERE (student_id IS NOT NULL);


--
-- Name: fee_payments fee_payments_stamp_amount; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER fee_payments_stamp_amount BEFORE INSERT OR UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.stamp_fee_amount();


--
-- Name: students students_guard_delete; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER students_guard_delete BEFORE DELETE ON public.students FOR EACH ROW EXECUTE FUNCTION public.guard_student_delete();


--
-- Name: students students_guard_truncate; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER students_guard_truncate BEFORE TRUNCATE ON public.students FOR EACH STATEMENT EXECUTE FUNCTION public.guard_student_delete();


--
-- Name: students students_set_class_time_local; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER students_set_class_time_local BEFORE INSERT OR UPDATE OF class_time, country ON public.students FOR EACH ROW EXECUTE FUNCTION public.set_class_time_local();


--
-- Name: notifications trg_enforce_notification_update_columns; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_enforce_notification_update_columns BEFORE UPDATE ON public.notifications FOR EACH ROW EXECUTE FUNCTION public.enforce_notification_update_columns();


--
-- Name: student_qaida_progress trg_enforce_student_qaida_progress_columns; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_enforce_student_qaida_progress_columns BEFORE UPDATE ON public.student_qaida_progress FOR EACH ROW EXECUTE FUNCTION public.enforce_student_qaida_progress_columns();


--
-- Name: student_memorization_chunks trg_sync_mem_status; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER trg_sync_mem_status AFTER INSERT OR DELETE ON public.student_memorization_chunks FOR EACH ROW EXECUTE FUNCTION public.sync_memorization_status();


--
-- Name: class_attendance zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.class_attendance FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: fee_payments zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.fee_payments FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: hadiths zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.hadiths FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: islamic_history zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.islamic_history FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: monthly_report_extras zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.monthly_report_extras FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: quizzes zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.quizzes FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: quran_rounds zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.quran_rounds FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: student_hadith_progress zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.student_hadith_progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: student_memorization zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.student_memorization FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: student_para_progress zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.student_para_progress FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();


--
-- Name: students zz_set_updated_at; Type: TRIGGER; Schema: public; Owner: -
--

CREATE TRIGGER zz_set_updated_at BEFORE UPDATE ON public.students FOR EACH ROW EXECUTE FUNCTION public.set_updated_at('last_device', 'last_device_at');


--
-- Name: activity_logs activity_logs_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: activity_logs activity_logs_user_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.activity_logs
    ADD CONSTRAINT activity_logs_user_id_fkey FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: ai_usage_logs ai_usage_logs_teacher_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.ai_usage_logs
    ADD CONSTRAINT ai_usage_logs_teacher_id_fkey FOREIGN KEY (teacher_id) REFERENCES public.profiles(id) ON DELETE SET NULL;


--
-- Name: class_attendance class_attendance_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_attendance
    ADD CONSTRAINT class_attendance_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: class_sessions class_sessions_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.class_sessions
    ADD CONSTRAINT class_sessions_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: fee_payments fee_payments_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.fee_payments
    ADD CONSTRAINT fee_payments_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: hadith_assignments hadith_assignments_hadith_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadith_assignments
    ADD CONSTRAINT hadith_assignments_hadith_id_fkey FOREIGN KEY (hadith_id) REFERENCES public.hadiths(id) ON DELETE CASCADE;


--
-- Name: hadith_assignments hadith_assignments_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.hadith_assignments
    ADD CONSTRAINT hadith_assignments_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: islamic_history islamic_history_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.islamic_history
    ADD CONSTRAINT islamic_history_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE SET NULL;


--
-- Name: memorization_chunks memorization_chunks_catalog_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.memorization_chunks
    ADD CONSTRAINT memorization_chunks_catalog_id_fkey FOREIGN KEY (catalog_id) REFERENCES public.memorization_catalog(id) ON DELETE CASCADE;


--
-- Name: monthly_report_extras monthly_report_extras_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.monthly_report_extras
    ADD CONSTRAINT monthly_report_extras_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: namaz_step_parts namaz_step_parts_step_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.namaz_step_parts
    ADD CONSTRAINT namaz_step_parts_step_id_fkey FOREIGN KEY (step_id) REFERENCES public.namaz_steps(id) ON DELETE CASCADE;


--
-- Name: notifications notifications_created_by_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id) ON DELETE SET NULL;


--
-- Name: notifications notifications_recipient_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.notifications
    ADD CONSTRAINT notifications_recipient_id_fkey FOREIGN KEY (recipient_id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_id_fkey FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE;


--
-- Name: profiles profiles_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.profiles
    ADD CONSTRAINT profiles_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: quiz_assignments quiz_assignments_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- Name: quiz_assignments quiz_assignments_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_assignments
    ADD CONSTRAINT quiz_assignments_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: quiz_attempts quiz_attempts_assignment_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_assignment_id_fkey FOREIGN KEY (assignment_id) REFERENCES public.quiz_assignments(id) ON DELETE SET NULL;


--
-- Name: quiz_attempts quiz_attempts_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- Name: quiz_attempts quiz_attempts_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_attempts
    ADD CONSTRAINT quiz_attempts_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: quiz_questions quiz_questions_quiz_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quiz_questions
    ADD CONSTRAINT quiz_questions_quiz_id_fkey FOREIGN KEY (quiz_id) REFERENCES public.quizzes(id) ON DELETE CASCADE;


--
-- Name: quran_rounds quran_rounds_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.quran_rounds
    ADD CONSTRAINT quran_rounds_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: session_mistakes session_mistakes_session_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_mistakes
    ADD CONSTRAINT session_mistakes_session_id_fkey FOREIGN KEY (session_id) REFERENCES public.class_sessions(id) ON DELETE CASCADE;


--
-- Name: session_mistakes session_mistakes_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.session_mistakes
    ADD CONSTRAINT session_mistakes_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_achievements student_achievements_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_achievements
    ADD CONSTRAINT student_achievements_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES public.achievement_definitions(id) ON DELETE CASCADE;


--
-- Name: student_achievements student_achievements_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_achievements
    ADD CONSTRAINT student_achievements_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_certificates student_certificates_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_achievement_id_fkey FOREIGN KEY (achievement_id) REFERENCES public.achievement_definitions(id) ON DELETE CASCADE;


--
-- Name: student_certificates student_certificates_student_achievement_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_student_achievement_id_fkey FOREIGN KEY (student_achievement_id) REFERENCES public.student_achievements(id) ON DELETE SET NULL;


--
-- Name: student_certificates student_certificates_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_certificates
    ADD CONSTRAINT student_certificates_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_hadith_progress student_hadith_progress_hadith_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_hadith_progress
    ADD CONSTRAINT student_hadith_progress_hadith_id_fkey FOREIGN KEY (hadith_id) REFERENCES public.hadiths(id) ON DELETE CASCADE;


--
-- Name: student_hadith_progress student_hadith_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_hadith_progress
    ADD CONSTRAINT student_hadith_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_memorization student_memorization_catalog_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization
    ADD CONSTRAINT student_memorization_catalog_id_fkey FOREIGN KEY (catalog_id) REFERENCES public.memorization_catalog(id) ON DELETE CASCADE;


--
-- Name: student_memorization_chunks student_memorization_chunks_chunk_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization_chunks
    ADD CONSTRAINT student_memorization_chunks_chunk_id_fkey FOREIGN KEY (chunk_id) REFERENCES public.memorization_chunks(id) ON DELETE CASCADE;


--
-- Name: student_memorization_chunks student_memorization_chunks_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization_chunks
    ADD CONSTRAINT student_memorization_chunks_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_memorization student_memorization_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_memorization
    ADD CONSTRAINT student_memorization_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_para_progress student_para_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_para_progress
    ADD CONSTRAINT student_para_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_qaida_checks student_qaida_checks_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_checks
    ADD CONSTRAINT student_qaida_checks_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_qaida_letters student_qaida_letters_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_letters
    ADD CONSTRAINT student_qaida_letters_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_qaida_progress student_qaida_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_qaida_progress
    ADD CONSTRAINT student_qaida_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: student_story_progress student_story_progress_quiz_attempt_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_story_progress
    ADD CONSTRAINT student_story_progress_quiz_attempt_id_fkey FOREIGN KEY (quiz_attempt_id) REFERENCES public.quiz_attempts(id) ON DELETE SET NULL;


--
-- Name: student_story_progress student_story_progress_story_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_story_progress
    ADD CONSTRAINT student_story_progress_story_id_fkey FOREIGN KEY (story_id) REFERENCES public.islamic_history(id) ON DELETE CASCADE;


--
-- Name: student_story_progress student_story_progress_student_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.student_story_progress
    ADD CONSTRAINT student_story_progress_student_id_fkey FOREIGN KEY (student_id) REFERENCES public.students(id) ON DELETE CASCADE;


--
-- Name: students students_qaida_media_id_fkey; Type: FK CONSTRAINT; Schema: public; Owner: -
--

ALTER TABLE ONLY public.students
    ADD CONSTRAINT students_qaida_media_id_fkey FOREIGN KEY (qaida_media_id) REFERENCES public.media_library(id) ON DELETE SET NULL;


--
-- Name: achievement_definitions Authenticated read achievement_definitions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated read achievement_definitions" ON public.achievement_definitions FOR SELECT TO authenticated USING (true);


--
-- Name: namaz_step_parts Authenticated users read namaz_step_parts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users read namaz_step_parts" ON public.namaz_step_parts FOR SELECT TO authenticated USING (true);


--
-- Name: namaz_steps Authenticated users read namaz_steps; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Authenticated users read namaz_steps" ON public.namaz_steps FOR SELECT TO authenticated USING (true);


--
-- Name: profiles Own profile read; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Own profile read" ON public.profiles FOR SELECT TO authenticated USING ((id = auth.uid()));


--
-- Name: notifications Read own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Read own notifications" ON public.notifications FOR SELECT TO authenticated USING ((recipient_id = auth.uid()));


--
-- Name: student_qaida_progress Student insert own student_qaida_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student insert own student_qaida_progress" ON public.student_qaida_progress FOR INSERT TO authenticated WITH CHECK (((student_id = public.my_student_id()) AND (status = ANY (ARRAY['seen'::text, 'practising'::text])) AND (mastered_at IS NULL)));


--
-- Name: memorization_catalog Student read catalog; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read catalog" ON public.memorization_catalog FOR SELECT TO authenticated USING ((public.my_student_id() IS NOT NULL));


--
-- Name: memorization_chunks Student read chunks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read chunks" ON public.memorization_chunks FOR SELECT TO authenticated USING ((public.my_student_id() IS NOT NULL));


--
-- Name: media_library Student read media; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read media" ON public.media_library FOR SELECT TO authenticated USING ((public.my_student_id() IS NOT NULL));


--
-- Name: class_attendance Student read own class_attendance; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own class_attendance" ON public.class_attendance FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: fee_payments Student read own fees; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own fees" ON public.fee_payments FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: hadith_assignments Student read own hadith assignments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own hadith assignments" ON public.hadith_assignments FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_hadith_progress Student read own hadith progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own hadith progress" ON public.student_hadith_progress FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_memorization Student read own memorization; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own memorization" ON public.student_memorization FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_memorization_chunks Student read own memorization_chunks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own memorization_chunks" ON public.student_memorization_chunks FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_para_progress Student read own para_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own para_progress" ON public.student_para_progress FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: quiz_assignments Student read own quiz_assignments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own quiz_assignments" ON public.quiz_assignments FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: quiz_attempts Student read own quiz_attempts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own quiz_attempts" ON public.quiz_attempts FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: quran_rounds Student read own quran_rounds; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own quran_rounds" ON public.quran_rounds FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: students Student read own record; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own record" ON public.students FOR SELECT TO authenticated USING ((id = public.my_student_id()));


--
-- Name: session_mistakes Student read own session_mistakes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own session_mistakes" ON public.session_mistakes FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: class_sessions Student read own sessions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own sessions" ON public.class_sessions FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_achievements Student read own student_achievements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_achievements" ON public.student_achievements FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_certificates Student read own student_certificates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_certificates" ON public.student_certificates FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_qaida_checks Student read own student_qaida_checks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_qaida_checks" ON public.student_qaida_checks FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_qaida_letters Student read own student_qaida_letters; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_qaida_letters" ON public.student_qaida_letters FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_qaida_progress Student read own student_qaida_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_qaida_progress" ON public.student_qaida_progress FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: student_story_progress Student read own student_story_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read own student_story_progress" ON public.student_story_progress FOR SELECT TO authenticated USING ((student_id = public.my_student_id()));


--
-- Name: hadiths Student read published hadiths; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read published hadiths" ON public.hadiths FOR SELECT TO authenticated USING (((public.my_student_id() IS NOT NULL) AND (is_published = true)));


--
-- Name: islamic_history Student read published islamic_history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read published islamic_history" ON public.islamic_history FOR SELECT TO authenticated USING (((public.my_student_id() IS NOT NULL) AND (is_published = true)));


--
-- Name: qaida_audio Student read qaida_audio; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read qaida_audio" ON public.qaida_audio FOR SELECT TO authenticated USING ((public.my_student_id() IS NOT NULL));


--
-- Name: quiz_questions Student read quiz_questions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read quiz_questions" ON public.quiz_questions FOR SELECT TO authenticated USING (((public.my_student_id() IS NOT NULL) AND (EXISTS ( SELECT 1
   FROM public.quizzes q
  WHERE ((q.id = quiz_questions.quiz_id) AND (q.is_published = true))))));


--
-- Name: quizzes Student read quizzes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student read quizzes" ON public.quizzes FOR SELECT TO authenticated USING (((public.my_student_id() IS NOT NULL) AND (is_published = true)));


--
-- Name: student_para_progress Student update own para_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student update own para_progress" ON public.student_para_progress FOR UPDATE TO authenticated USING ((student_id = public.my_student_id())) WITH CHECK ((student_id = public.my_student_id()));


--
-- Name: student_qaida_progress Student update own student_qaida_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student update own student_qaida_progress" ON public.student_qaida_progress FOR UPDATE TO authenticated USING ((student_id = public.my_student_id())) WITH CHECK ((student_id = public.my_student_id()));


--
-- Name: student_para_progress Student write own para_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Student write own para_progress" ON public.student_para_progress FOR INSERT TO authenticated WITH CHECK ((student_id = public.my_student_id()));


--
-- Name: achievement_definitions Teacher full access on achievement_definitions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on achievement_definitions" ON public.achievement_definitions TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: ai_usage_logs Teacher full access on ai_usage_logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on ai_usage_logs" ON public.ai_usage_logs TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: class_attendance Teacher full access on class_attendance; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on class_attendance" ON public.class_attendance TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: class_sessions Teacher full access on class_sessions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on class_sessions" ON public.class_sessions TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: fee_payments Teacher full access on fee_payments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on fee_payments" ON public.fee_payments TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: hadith_assignments Teacher full access on hadith_assignments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on hadith_assignments" ON public.hadith_assignments TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: hadiths Teacher full access on hadiths; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on hadiths" ON public.hadiths TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: islamic_history Teacher full access on islamic_history; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on islamic_history" ON public.islamic_history TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: media_library Teacher full access on media_library; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on media_library" ON public.media_library TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: memorization_catalog Teacher full access on memorization_catalog; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on memorization_catalog" ON public.memorization_catalog TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: memorization_chunks Teacher full access on memorization_chunks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on memorization_chunks" ON public.memorization_chunks TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: monthly_report_extras Teacher full access on monthly_report_extras; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on monthly_report_extras" ON public.monthly_report_extras TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: namaz_step_parts Teacher full access on namaz_step_parts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on namaz_step_parts" ON public.namaz_step_parts TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: namaz_steps Teacher full access on namaz_steps; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on namaz_steps" ON public.namaz_steps TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: qaida_audio Teacher full access on qaida_audio; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on qaida_audio" ON public.qaida_audio TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: quiz_assignments Teacher full access on quiz_assignments; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on quiz_assignments" ON public.quiz_assignments TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: quiz_attempts Teacher full access on quiz_attempts; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on quiz_attempts" ON public.quiz_attempts TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: quiz_questions Teacher full access on quiz_questions; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on quiz_questions" ON public.quiz_questions TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: quizzes Teacher full access on quizzes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on quizzes" ON public.quizzes TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: quran_rounds Teacher full access on quran_rounds; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on quran_rounds" ON public.quran_rounds TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: session_mistakes Teacher full access on session_mistakes; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on session_mistakes" ON public.session_mistakes TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_achievements Teacher full access on student_achievements; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_achievements" ON public.student_achievements TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_certificates Teacher full access on student_certificates; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_certificates" ON public.student_certificates TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_hadith_progress Teacher full access on student_hadith_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_hadith_progress" ON public.student_hadith_progress TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_memorization Teacher full access on student_memorization; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_memorization" ON public.student_memorization TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_memorization_chunks Teacher full access on student_memorization_chunks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_memorization_chunks" ON public.student_memorization_chunks TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_para_progress Teacher full access on student_para_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_para_progress" ON public.student_para_progress TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_qaida_checks Teacher full access on student_qaida_checks; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_qaida_checks" ON public.student_qaida_checks TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_qaida_letters Teacher full access on student_qaida_letters; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_qaida_letters" ON public.student_qaida_letters TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_qaida_progress Teacher full access on student_qaida_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_qaida_progress" ON public.student_qaida_progress TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: student_story_progress Teacher full access on student_story_progress; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on student_story_progress" ON public.student_story_progress TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: students Teacher full access on students; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher full access on students" ON public.students TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: profiles Teacher manage profiles; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher manage profiles" ON public.profiles TO authenticated USING (public.is_teacher()) WITH CHECK (public.is_teacher());


--
-- Name: activity_logs Teacher read activity_logs; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Teacher read activity_logs" ON public.activity_logs FOR SELECT TO authenticated USING (public.is_teacher());


--
-- Name: notifications Update own notifications; Type: POLICY; Schema: public; Owner: -
--

CREATE POLICY "Update own notifications" ON public.notifications FOR UPDATE TO authenticated USING ((recipient_id = auth.uid())) WITH CHECK ((recipient_id = auth.uid()));


--
-- Name: achievement_definitions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.achievement_definitions ENABLE ROW LEVEL SECURITY;

--
-- Name: activity_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.activity_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: ai_usage_logs; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.ai_usage_logs ENABLE ROW LEVEL SECURITY;

--
-- Name: class_attendance; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.class_attendance ENABLE ROW LEVEL SECURITY;

--
-- Name: class_sessions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.class_sessions ENABLE ROW LEVEL SECURITY;

--
-- Name: fee_payments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.fee_payments ENABLE ROW LEVEL SECURITY;

--
-- Name: hadith_assignments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.hadith_assignments ENABLE ROW LEVEL SECURITY;

--
-- Name: hadiths; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.hadiths ENABLE ROW LEVEL SECURITY;

--
-- Name: islamic_history; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.islamic_history ENABLE ROW LEVEL SECURITY;

--
-- Name: media_library; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.media_library ENABLE ROW LEVEL SECURITY;

--
-- Name: memorization_catalog; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.memorization_catalog ENABLE ROW LEVEL SECURITY;

--
-- Name: memorization_chunks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.memorization_chunks ENABLE ROW LEVEL SECURITY;

--
-- Name: monthly_report_extras; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.monthly_report_extras ENABLE ROW LEVEL SECURITY;

--
-- Name: namaz_step_parts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.namaz_step_parts ENABLE ROW LEVEL SECURITY;

--
-- Name: namaz_steps; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.namaz_steps ENABLE ROW LEVEL SECURITY;

--
-- Name: notifications; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;

--
-- Name: profiles; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

--
-- Name: qaida_audio; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.qaida_audio ENABLE ROW LEVEL SECURITY;

--
-- Name: quiz_assignments; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quiz_assignments ENABLE ROW LEVEL SECURITY;

--
-- Name: quiz_attempts; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quiz_attempts ENABLE ROW LEVEL SECURITY;

--
-- Name: quiz_questions; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quiz_questions ENABLE ROW LEVEL SECURITY;

--
-- Name: quizzes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quizzes ENABLE ROW LEVEL SECURITY;

--
-- Name: quran_rounds; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.quran_rounds ENABLE ROW LEVEL SECURITY;

--
-- Name: session_mistakes; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.session_mistakes ENABLE ROW LEVEL SECURITY;

--
-- Name: student_achievements; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_achievements ENABLE ROW LEVEL SECURITY;

--
-- Name: student_certificates; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_certificates ENABLE ROW LEVEL SECURITY;

--
-- Name: student_hadith_progress; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_hadith_progress ENABLE ROW LEVEL SECURITY;

--
-- Name: student_memorization; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_memorization ENABLE ROW LEVEL SECURITY;

--
-- Name: student_memorization_chunks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_memorization_chunks ENABLE ROW LEVEL SECURITY;

--
-- Name: student_para_progress; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_para_progress ENABLE ROW LEVEL SECURITY;

--
-- Name: student_qaida_checks; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_qaida_checks ENABLE ROW LEVEL SECURITY;

--
-- Name: student_qaida_letters; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_qaida_letters ENABLE ROW LEVEL SECURITY;

--
-- Name: student_qaida_progress; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_qaida_progress ENABLE ROW LEVEL SECURITY;

--
-- Name: student_story_progress; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.student_story_progress ENABLE ROW LEVEL SECURITY;

--
-- Name: students; Type: ROW SECURITY; Schema: public; Owner: -
--

ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;

--
-- PostgreSQL database dump complete
--


