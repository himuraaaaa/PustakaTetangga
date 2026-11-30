<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/b3be7fe0-5ec4-41bd-98c1-5fb45bcfbe35

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
3. Run the app:
   `npm run dev`

## Source Structure

- `src/pages/<feature>/` contains page-level composition for a feature.
- `src/components/<feature>/` contains reusable UI components scoped to that feature.
- `src/features/<feature>/` contains feature-specific business logic and data access.
- `src/types/` and `src/utils/` contain shared types and utilities.

Keep source files at 200 lines or fewer. Split larger modules by responsibility, and keep page components focused on composing feature components.

## Backend API

The simulator remains the default. To use the Go API, set `VITE_API_BASE_URL` in `.env.local` to the backend API base URL including `/api/v1` (for example, `http://localhost:8080/api/v1`), then restart Vite. API mode uses backend login/registration, keeps its bearer token for the browser session, and does not store remote app state in local storage.

Start the backend first and make sure its `CORS_ORIGINS` includes the frontend origin (default `http://localhost:3000`). See [the backend README](../backend/README.md) for database and API setup.

When `VITE_API_BASE_URL` is unset, login, registration, and guest browsing continue to use the local demo simulator; passwords are not verified or stored in that mode.

Google users can sign in without a location. A city is required before requesting a loan and can be added later under **Profil Saya → Kelola Akun Saya**. The profile also provides separate pages for reputation changes and borrowing/lending history.
