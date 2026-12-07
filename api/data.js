import { sql, guard, isAdmin, raterId, COLS } from "./_lib.js";

// Everyone can read fixtures, results, teams and stats; only the manager can change them (see doc.js).
// Visitors get other people's ratings under throwaway keys, so marks can be averaged but not traced.
export default guard(async (req, res) => {
  if (req.method !== "GET") return res.status(405).end();
  const admin = isAdmin(req);
  const me = admin ? "owner" : raterId(req, res);
  const docs = Object.fromEntries(COLS.map((c) => [c, {}]));
  let n = 0;
  for (const r of await sql`select col, id, data from docs`) {
    if (!docs[r.col]) continue;
    const id = r.col === "ratings" && !admin && r.id !== me ? "x" + ++n : r.id;
    docs[r.col][id] = r.data;
  }
  res.json({ admin, me, docs });
});
