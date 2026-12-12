-- One Sabas Employee Attendance System — Supabase Schema & Strict RLS
-- Project Ref: nxyamobakpkzplwljrlx (ap-southeast-1)

-- 1. Attendance Table
CREATE TABLE IF NOT EXISTS public.attendance (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    employee_name text NOT NULL CHECK (char_length(trim(employee_name)) BETWEEN 1 AND 120),
    employee_id text CHECK (employee_id IS NULL OR char_length(trim(employee_id)) <= 60),
    attendance_type text NOT NULL DEFAULT 'CLOCK_IN' CHECK (attendance_type IN ('CLOCK_IN', 'CLOCK_OUT')),
    notes text CHECK (notes IS NULL OR char_length(notes) <= 500),
    latitude double precision NOT NULL CHECK (latitude BETWEEN -90 AND 90),
    longitude double precision NOT NULL CHECK (longitude BETWEEN -180 AND 180),
    accuracy_meters double precision,
    address text NOT NULL CHECK (char_length(trim(address)) > 0),
    selfie_path text NOT NULL CHECK (char_length(trim(selfie_path)) > 0),
    status text NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    reviewed_at timestamptz,
    reviewed_by uuid REFERENCES auth.users(id),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_attendance_status_created_at ON public.attendance (status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_created_at ON public.attendance (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_attendance_employee_name ON public.attendance (employee_name);

-- 2. Strict Row-Level Security
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.attendance FROM PUBLIC, anon, authenticated;

GRANT INSERT (
    id,
    employee_name,
    employee_id,
    attendance_type,
    notes,
    latitude,
    longitude,
    accuracy_meters,
    address,
    selfie_path,
    status
) ON public.attendance TO anon, authenticated;

GRANT SELECT ON public.attendance TO authenticated;
GRANT UPDATE (status, reviewed_at, reviewed_by) ON public.attendance TO authenticated;

DROP POLICY IF EXISTS "anon_insert_pending_only" ON public.attendance;
DROP POLICY IF EXISTS "boss_select_attendance" ON public.attendance;
DROP POLICY IF EXISTS "boss_update_status" ON public.attendance;

CREATE POLICY "anon_insert_pending_only"
ON public.attendance
FOR INSERT
TO anon, authenticated
WITH CHECK (
    status = 'PENDING'
    AND reviewed_at IS NULL
    AND reviewed_by IS NULL
    AND char_length(trim(employee_name)) > 0
    AND char_length(trim(address)) > 0
    AND char_length(trim(selfie_path)) > 0
);

CREATE POLICY "boss_select_attendance"
ON public.attendance
FOR SELECT
TO authenticated
USING (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'boss'
);

CREATE POLICY "boss_update_status"
ON public.attendance
FOR UPDATE
TO authenticated
USING (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'boss'
)
WITH CHECK (
    COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'boss'
    AND status IN ('PENDING', 'APPROVED', 'REJECTED')
);

-- 3. Private Storage Bucket 'selfies' & Storage RLS
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'selfies',
    'selfies',
    false,
    5242880,
    ARRAY['image/jpeg', 'image/png', 'image/webp']
)
ON CONFLICT (id) DO UPDATE
SET public = EXCLUDED.public,
    file_size_limit = EXCLUDED.file_size_limit,
    allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "selfies_anon_insert" ON storage.objects;
DROP POLICY IF EXISTS "selfies_boss_select" ON storage.objects;

CREATE POLICY "selfies_anon_insert"
ON storage.objects
FOR INSERT
TO anon, authenticated
WITH CHECK (
    bucket_id = 'selfies'
    AND (storage.foldername(name))[1] = 'uploads'
);

CREATE POLICY "selfies_boss_select"
ON storage.objects
FOR SELECT
TO authenticated
USING (
    bucket_id = 'selfies'
    AND COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '') = 'boss'
);
