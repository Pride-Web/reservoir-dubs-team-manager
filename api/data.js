import { sql, guard, isAdmin, raterId, COLS } from "./_lib.js";

// Everything for the manager; for everyone else only rating sheets, the kit and their own marks.
export default guard(async (req, res) => {
  if (req.method !== "GET") return res.status(405).end();
  if (isAdmin(req)) {
    const docs = Object.fromEntries(COLS.map((c) => [c, {}]));
    for (const r of await sql`select col, id, data from docs`) if (docs[r.col]) docs[r.col][r.id] = r.data;
    return res.json({ admin: true, me: "owner", docs });
  }
  const me = raterId(req, res);
  const docs = { pub: {}, cfg: {}, ratings: {} };
  const rows = await sql`select col, id, data from docs
    where col = 'pub' or (col = 'cfg' and id = 'club') or (col = 'ratings' and id = ${me})`;
  for (const r of rows) docs[r.col][r.id] = r.data;
  res.json({ admin: false, me, docs });
});
