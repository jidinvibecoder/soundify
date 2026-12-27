# Soundify

An ad-free, Spotify-inspired music player starter built with Next.js. It plays the included demo audio sources and lets users play audio files from their own device.

## Features
- Responsive dark music-player interface.
- Search across the local track list.
- Play, pause, previous, next, seek, and volume controls.
- Like tracks during the current session.
- Local audio-file upload (files stay in the browser; they are not uploaded to a server).
- Optional Google sign-in through Supabase OAuth.
- No advertising SDKs, ad placements, trackers, or ad network integrations included.

## Important notes
- "Ad-free" describes this app's interface and code. The app cannot control ads or availability on third-party services or audio hosts.
- The included SoundHelix tracks are demo audio URLs, not a catalog of commercial releases.
- To add commercial music, use a licensed music provider or audio files you have permission to stream. This project does not scrape YouTube or bypass provider playback, ads, or access controls.
- Google sign-in is optional. It uses Supabase's official OAuth flow; the app never collects or emails passwords, phone numbers, or third-party credentials.
- The app currently does not persist playlists or likes to a database.

## Run locally
Requires Node.js 20.9+.

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Optional Google sign-in setup
1. Create a Supabase project.
2. In Supabase Authentication, enable Google as an OAuth provider and configure its provider credentials.
3. Add the Supabase project URL and anon/public key to `.env.local`:

```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```

4. In Supabase Auth URL configuration, add your local and production callback/site URLs (for example `http://localhost:3000` and your Vercel deployment URL).
5. Restart the dev server.

Never put a Supabase service-role key in a `NEXT_PUBLIC_` variable or browser code.

## Deploy to Vercel
1. Push this folder to a Git repository.
2. Import the repository in Vercel.
3. Keep the default Next.js build settings.
4. If using Google sign-in, add the two `NEXT_PUBLIC_SUPABASE_*` environment variables in Vercel Project Settings and configure the production URL in Supabase.
5. Deploy.

## Project structure
- `app/page.tsx` - player UI and browser-side playback logic.
- `app/globals.css` - responsive visual design.
- `app/layout.tsx` - root layout and metadata.
- `lib/supabase.ts` - optional browser OAuth client.
