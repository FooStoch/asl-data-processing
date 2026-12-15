-- Run this in the Supabase SQL Editor as the project owner.
-- Only accounts whose auth.users.raw_app_meta_data.role is "developer"
-- can read recordings or their private Storage objects.

ALTER TABLE public."ASL recordings" ENABLE ROW LEVEL SECURITY;

-- The reviewer only needs to change the approval decision. This prevents
-- authenticated clients from updating labels, paths, ownership, or timestamps.
REVOKE UPDATE ON TABLE public."ASL recordings" FROM anon, authenticated, PUBLIC;
REVOKE UPDATE (id, created_at, video_path, sentence, user_id, mediapipe_landmarks_path)
  ON TABLE public."ASL recordings" FROM anon, authenticated, PUBLIC;
GRANT SELECT ON TABLE public."ASL recordings" TO authenticated;
GRANT UPDATE (approved) ON TABLE public."ASL recordings" TO authenticated;

DROP POLICY IF EXISTS "ASL developers read recordings" ON public."ASL recordings";
CREATE POLICY "ASL developers read recordings"
  ON public."ASL recordings"
  FOR SELECT
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'developer');

DROP POLICY IF EXISTS "ASL developers update approval only" ON public."ASL recordings";
CREATE POLICY "ASL developers update approval only"
  ON public."ASL recordings"
  FOR UPDATE
  TO authenticated
  USING ((auth.jwt() -> 'app_metadata' ->> 'role') = 'developer')
  WITH CHECK ((auth.jwt() -> 'app_metadata' ->> 'role') = 'developer');

-- These buckets hold signer video and landmark files. Keep them private so
-- reads must pass the policies below.
UPDATE storage.buckets
SET public = false
WHERE id IN ('ASL videos', 'MediaPipe landmarks');

DROP POLICY IF EXISTS "ASL developers read videos for review" ON storage.objects;
CREATE POLICY "ASL developers read videos for review"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'ASL videos'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'developer'
  );

DROP POLICY IF EXISTS "ASL developers read landmarks for review" ON storage.objects;
CREATE POLICY "ASL developers read landmarks for review"
  ON storage.objects
  FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'MediaPipe landmarks'
    AND (auth.jwt() -> 'app_metadata' ->> 'role') = 'developer'
  );
