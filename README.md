# ASL Data Processing

The developer review website for ASL recordings. It uses the same Supabase Auth project as `asl-data-collection`, reads pending recording metadata and private video/landmark files, and changes only the `approved` field when a reviewer makes a decision.

## Supabase setup

Set these environment variables in the local `.env.local` and in the Vercel project settings:

```env
NEXT_PUBLIC_SUPABASE_URL=https://eruwvwendopnqtvssama.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<the project's publishable key>
```

Run [`supabase/review-policies.sql`](supabase/review-policies.sql) in the Supabase SQL Editor as the project owner. It adds reviewer-only read policies for `public."ASL recordings"` and the `ASL videos` and `MediaPipe landmarks` buckets. It also limits authenticated database updates to the `approved` column and makes those two buckets private. The existing signer insert and upload policies are left in place.

In Supabase **Authentication → URL Configuration → Redirect URLs**, allow these callback paths so confirmation and password reset emails can return to this app:

```text
https://asl-data-processing.vercel.app/protected
https://asl-data-processing.vercel.app/auth/update-password
http://localhost:3000/protected
http://localhost:3000/auth/update-password
```

Keep the existing user website URL in that list too. Supabase only accepts `emailRedirectTo` and reset redirect URLs that are on its allow list.

If the signup email template has a custom confirmation link hardcoded to `{{ .SiteURL }}`, update it to use `{{ .RedirectTo }}` so the developer site can receive the confirmation callback too.

The SQL uses the trusted Supabase `app_metadata` role. After a reviewer has signed up with the existing Supabase Auth project, grant their account access by running this in the SQL Editor (replace the email):

```sql
UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"developer"}'::jsonb
WHERE email = 'reviewer@example.com';
```

Have that reviewer sign out and sign back in so their session receives the updated role. To remove reviewer access, run:

```sql
UPDATE auth.users
SET raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) - 'role'
WHERE email = 'reviewer@example.com';
```

Only grant the role to developer accounts: the app uses the same Auth users as the signer website, but signers do not get review access by default. Sign out and back in after changing the role; existing access tokens can keep their old role claim until they expire or refresh.

## Review behavior

- Signed-out visitors see sign-in and account creation links. Authenticated accounts without the developer role see an access-required page.
- The queue count includes rows where `approved IS NULL`; `false` means disapproved and is not counted.
- “Get next unapproved video” loads the oldest pending row, streams its video through a signed URL, and downloads the timestamped landmark JSON through the signed-in Supabase client.
- Video links expire after one hour. A link that was already created remains usable until that hour ends, even if the reviewer role is removed in the meantime.
- The video overlay follows playback and seeking. Pose is orange, left hand is green, and right hand is magenta, matching the optimized colors in the prototype Streamlit app.
- Approve writes `approved = true`; disapprove writes `approved = false`. A compare-and-set filter avoids overwriting a row already handled by another reviewer.

## Run locally

```bash
npm install
npm run dev
```
