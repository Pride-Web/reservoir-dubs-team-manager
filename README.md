# Reservoir Dubs Team Manager

Pick panels and teams for each code and season, track competitions, fixtures and scorers, make team-sheet images, and collect anonymous player ratings from a shared match link.

- `index.html` is the whole front end.
- `api/` holds the Vercel Functions: `data` (read), `doc` (manager-only writes), `rate` (anyone, open matches only), `login` / `logout`.
- Data lives in one Postgres table, `docs (col, id, data jsonb)`, on Neon (connected through Vercel, `DATABASE_URL`).
- The manager signs in with `ADMIN_PASSWORD`, set in the Vercel project's environment variables. Changing it signs everyone out.
