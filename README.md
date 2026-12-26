# आपत्ती सज्ज महाराष्ट्र

योग्य माहिती. योग्य कृती. सुरक्षित जीवन.

Next.js + TypeScript + Tailwind PWA for disaster awareness training videos.

## A. Demo on a laptop or panel (no accounts, no internet)

Needs Node.js 20.9 or newer.

```bash
npm install
npm run setup        # prints the admin email and password
npm run build
npm start            # open http://localhost:3000
```

Admin: the small **Admin** link at the bottom of the homepage.
Data and uploaded files are kept in `data/`. Back up that folder.

Offline saving and "Install app" work on `http://localhost` or an `https://` address,
not on a plain `http://192.168.x.x` address. This mode is **not** for Vercel, which does not keep files.

## B. Online (Vercel + Supabase)

1. Create a Supabase project.
2. SQL Editor → paste all of `supabase/schema.sql` → Run.
3. Authentication → Users → Add user (email + strong password, auto-confirm).
4. SQL Editor, with your email:
   ```sql
   insert into public.admins (user_id) select id from auth.users where email = 'you@example.com';
   ```
5. Authentication → Sign In / Providers → turn off new user sign-ups.
6. Push this folder to a Git repository and import it in Vercel.
7. In Vercel → Settings → Environment Variables, add
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, then redeploy.

No other Vercel configuration is needed. Uploads go straight from the browser to Supabase Storage.

**Video size:** Supabase's Free plan limits each file to **50 MB**. For longer videos use a paid plan
(raise the limit under Storage → Settings), compress the video, or use a YouTube/Vimeo link
(links cannot be saved for offline viewing).

```bash
# Compress to web-friendly 720p H.264
ffmpeg -i input.mp4 -vf scale=-2:720 -c:v libx264 -crf 26 -preset slow -c:a aac -b:a 96k -movflags +faststart output.mp4
```

## Adding a training video

Admin → Videos → pick the category → **Edit** an entry (or **+ Add video**) → choose the MP4 →
add Marathi subtitles (`.vtt` / `.srt`) → tick **Published** → Save.
Duration and thumbnail are filled in automatically for uploads and direct links.
For YouTube/Vimeo, type the duration.

Use MP4 with H.264 video and AAC audio.

## Android APK (later, Supabase mode only)

```bash
npm run build:static                     # creates out/
npm i @capacitor/core @capacitor/android && npm i -D @capacitor/cli
npx cap add android && npx cap sync
npx cap open android                     # build the APK in Android Studio
```

Change `appId` in `capacitor.config.json` first. Offline saving inside the APK needs testing on a device.

## Testing

With the server running on an **empty** `DATA_DIR` (the test changes data):

```bash
pip install playwright            # plus Google Chrome and ffmpeg
ADMIN_EMAIL=… ADMIN_PASSWORD=… BASE=http://localhost:3000 python3 tests/e2e.py
```

## Before a public demonstration

- Check every emergency number (Admin → Settings) with the local authority.
- Have the training videos reviewed by a qualified disaster-management or fire officer.
- Open each video once on the demo panel; save it for offline use if the venue network is weak.

## Layout

| Path | Contents |
|---|---|
| `app/` | Pages and server routes |
| `components/` | Player, admin screens, shared UI |
| `lib/backend/` | Local and Supabase data layers |
| `lib/seed.json` | Default categories and the 20 fire entries |
| `supabase/schema.sql` | Tables, security rules, storage bucket, seed |
| `public/sw.js` | Offline support |
