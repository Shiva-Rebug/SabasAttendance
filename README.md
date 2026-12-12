# One Sabas Employee Attendance System

Static HTML + Tailwind CSS + Supabase JS employee attendance system with live worker selfie verification, GPS-to-OpenStreetMap reverse geocoding, pre-filled Boss WhatsApp notifications (`+60 17-748 9628`), Boss approval queue, and filterable admin dashboard with CSV export.

## Pages

- **`index.html`** — Worker Attendance Check-In / Check-Out (anonymous submission, live camera or photo upload selfie, GPS coordinates resolved to OpenStreetMap street address, pre-filled WhatsApp notification link to `60177489628` with direct approval deep link).
- **`approve.html`** — Boss Approval Portal (Supabase Auth sign-in required; inspect signed worker selfies + OpenStreetMap/Google Maps pins and **Approve** or **Reject** records).
- **`admin.html`** — Boss Admin Dashboard (Supabase Auth sign-in required; KPI summary cards, search/status/type/date range filters, inline approval controls, and UTF-8 CSV export with 7-day signed selfie links).

## Security & Row-Level Security (RLS)

- **Supabase Project**: `https://nxyamobakpkzplwljrlx.supabase.co` (`ap-southeast-1`)
- **`public.attendance`**:
  - `FORCE ROW LEVEL SECURITY` enabled and public Auth signups disabled.
  - Anonymous users (`anon`) can **only `INSERT`** rows with `status = 'PENDING'`, `reviewed_at IS NULL`, and `reviewed_by IS NULL`.
  - Anonymous users **cannot `SELECT`, `UPDATE`, or `DELETE`** any rows.
  - Only an authenticated Boss user (`app_metadata.role = 'boss'`) can **`SELECT`** rows or **`UPDATE`** `status`, `reviewed_at`, and `reviewed_by`.
- **`storage.objects` (`selfies` bucket)**:
  - Private bucket (`5 MB` max, JPEG/PNG/WebP only).
  - Anonymous users can **only `INSERT`** into `uploads/...` (`upsert: false`).
  - Only an authenticated Boss user can **`SELECT`** / generate signed URLs for selfies.

## Deployment

Zero build step is required — `assets/tailwind.css` is precompiled and all asset/navigation paths are relative (`./`), so the site works at the root domain (Netlify) or under a repository subpath (GitHub Pages).

### Option A: Deploy to Netlify
1. Push this repository to GitHub (or run `npx netlify-cli deploy --prod --dir=.`).
2. In Netlify, choose **Add new site → Import an existing project**, select your repo, leave **Build command** blank, and set **Publish directory** to `.` (configured automatically via `netlify.toml`).

### Option B: Deploy to GitHub Pages
1. Push this repository to the `main` branch on GitHub.
2. In your GitHub repository, open **Settings → Pages**, and under **Build and deployment → Source**, select **GitHub Actions**.
3. The included `.github/workflows/deploy-pages.yml` workflow automatically publishes the site.
