# Simulation

End-to-end test that opens the site in Chromium against a mocked Supabase (no real data is touched).
It covers layout on phone and desktop, every tab, hangar, Craft Planner and predicted quality, group orders,
loans and loot, events, chat, AI assistant, news, themes and the release notes.

## Run

1. Serve `public/`: `python3 -m http.server 8765 --directory public`
2. With Node and `playwright` installed: `node tests/sim.js`
   (optional environment variables: `SITE_URL`, `CHROME_PATH`)

Screenshots are written to `tests/screenshots/` (ignored by git).

The mock replaces the Supabase client, so Discord login and real permissions must be checked on the live site.
