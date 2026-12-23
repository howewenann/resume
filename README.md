# Nicholas Howe — Portfolio Website

A minimalist single-page CV website built with React, Vite, and Tailwind CSS. All résumé content is rendered directly from `cv_public.md`, paired with **MIRI** — a floating chat interface designed to plug into a separate Python backend.

## 1. Run Locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (defaults to `http://localhost:3000`).

## 2. Edit CV Content

Edit **`cv_public.md`** in the repository root. You do not need to modify any React code.

- Keep the `# Name`, bold title line (`**Senior Data Scientist**`), and `Label: value` contact lines at the top (email, phone, LinkedIn, GitHub, and Medium are auto-linked).
- Use `##` headings for major sections (automatically added to the top navigation bar).
- Use `###` headings for role titles and an italicized line right below (`*Apr 2022 – Present*`) for dates.
- Standard bold text, links, and nested bullet lists are preserved as written.

Non-CV UI text (navigation brand name, **MIRI** greeting, AI disclosure, suggested questions, and optional profile photo path) lives in `src/config/siteCopy.ts`. To add your portrait photo, save it as `public/photo.jpg` and set `profilePhotoUrl: './photo.jpg'`.

## 3. Build for Production

```bash
npm run build
```

The static production site is written to `dist/`. You can preview it locally with `npm run preview`.

## 4. Deploy to GitHub Pages

`vite.config.ts` uses a relative default base path (`./`) and respects an optional `VITE_BASE_PATH` environment variable for repository subpaths:

```bash
# Example if hosted at https://<username>.github.io/resume/
VITE_BASE_PATH="/resume/" npm run build
```

When deploying via GitHub Actions, build `dist/` with `VITE_BASE_PATH` set to `/<repo-name>/` (or leave default `./`) and pass any public `VITE_API_BASE_URL` secret/variable at build time, then publish `dist/` using `actions/deploy-pages`.

## 5. Connect the Python Chatbot Backend

All networking is isolated in `src/services/chatApi.ts`.

Provisional contract expected by the frontend:

- **Endpoint:** `POST {VITE_API_BASE_URL}/api/chat`
- **Request JSON:** `{ "message": "...", "session_id": "visitor-session-id" }`
- **Response JSON:** `{ "reply": "...", "session_id": "visitor-session-id" }`

To switch from the built-in mock adapter to your live Python API:

1. Copy `.env.example` to `.env.local` (or set a build environment variable in CI).
2. Set `VITE_API_BASE_URL` to your deployed backend origin (no trailing slash), e.g.:
   ```env
   VITE_API_BASE_URL="https://your-python-api.example.com"
   ```
3. Ensure your Python backend enables CORS for your GitHub Pages origin.
4. Rebuild (`npm run build`). Leave `VITE_API_BASE_URL` empty to return to mock mode.

Never place API keys, LLM provider secrets, or backend credentials in frontend `.env` files.
