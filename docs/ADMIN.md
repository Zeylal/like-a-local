# Admin mode: the online editor

The site has a built-in editor at **/keystatic**: forms for every trip,
country, destination guide, place and record-player song. No code needed.

- **Live site** (`https://<your-site>/keystatic`): log in with GitHub. Every
  "Save" is a commit on `main`, and Vercel republishes the site about a minute
  later. Only GitHub accounts with access to the repo can save anything.
- **On your computer** (`npm run dev`, then http://localhost:4321/keystatic):
  edits the files directly; nothing goes online until you push.

Tips:
- `TODO: ...` / `VERIFY: ...` at the start of any text = shows in red in the
  local preview, hidden on the live site.
- Destination guides stay hidden while **Status = draft**.
- A place is only **tested** if I actually went.
- Photos: type the path of a file in `public/Assets/...` (e.g.
  `/Assets/Italy/photo.jpg`) or paste an image URL.
- New places/guides: the "File path" is folder + name, e.g. `egy/cairo/new-cafe`.
- Songs: Record player songs → Add → country code (e.g. `TUR`) → paste YouTube links.

## One-time GitHub setup (about 10 minutes)

The live editor needs a small GitHub App so it can log you in and save to the repo.

1. In the project folder run:
   ```
   PUBLIC_KEYSTATIC_GITHUB=true npm run dev
   ```
   and open http://127.0.0.1:4321/keystatic
2. Click **Create GitHub App**, give it a name (e.g. `like-a-local-editor`) and
   follow GitHub's screens. When asked, **install it on the `like-a-local`
   repository only**. This writes four secrets into a `.env` file in the
   project (already git-ignored - never share or commit it).
3. In **Vercel → the project → Settings → Environment Variables**, add the four
   values from `.env`: `KEYSTATIC_GITHUB_CLIENT_ID`,
   `KEYSTATIC_GITHUB_CLIENT_SECRET`, `KEYSTATIC_SECRET`,
   `PUBLIC_KEYSTATIC_GITHUB_APP_SLUG`.
4. On GitHub: **Settings → Developer settings → GitHub Apps → your app →
   Callback URL**, add
   `https://<your-site>/api/keystatic/github/oauth/callback`
   (next to the localhost one that's already there).
5. Redeploy on Vercel, open `https://<your-site>/keystatic` and log in with GitHub.

If you add a new field to the site's content (src/content/models.ts or
src/content.config.ts), add it to `keystatic.config.ts` too - otherwise saving
from the editor would drop that field.
