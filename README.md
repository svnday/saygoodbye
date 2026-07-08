# Say Goodbye

Anonymous letters and voice notes for people you can no longer speak to.

## What is built

- Start screen with "Start writing" and "Record a voice note".
- Paper unfolding into a writing surface.
- Handwriting-style animated text reveal while typing.
- Voice recorder with a moving recording animation and playback preview.
- Send flow with "the wall" or "nowhere" destination choice.
- Envelope send animation.
- Public wall of approved envelopes.
- Admin moderation queue for wall submissions.
- Supabase-ready storage, with an in-memory development fallback when env vars are not set.

## Local development

```bash
npm run dev
```

Open `http://localhost:3000`.

Without Supabase env vars, the app runs in local demo mode. The admin password defaults to `admin` in non-production.

## Supabase setup

1. Create a Supabase project.
2. Run `supabase/001_initial.sql` in the SQL editor.
3. Create a private Storage bucket named `voice-letters`.
4. Set the environment variables from `.env.example`.
5. Set a strong `ADMIN_PASSWORD` and `ADMIN_SESSION_SECRET` before production deploy.

The app uses server route handlers with `SUPABASE_SERVICE_ROLE_KEY`, so the browser never receives privileged database or storage credentials.
