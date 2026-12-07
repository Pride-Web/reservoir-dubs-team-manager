import { sql, guard, isAdmin, body, validId, COLS } from "./_lib.js";

// Manager-only writes: panels, competitions, games, kit and rating sheets.
export default guard(async (req, res) => {
  if (!isAdmin(req)) return res.status(401).json({ error: "sign in" });
  if (req.method === "PUT") {
    const { col, id, data } = body(req);
    if (!COLS.includes(col) || col === "ratings" || !validId(id) || !data || typeof data !== "object" || Array.isArray(data))
      return res.status(400).json({ error: "bad request" });
    const json = JSON.stringify(data);
    if (json.length > 250000) return res.status(413).end();
    await sql`insert into docs (col, id, data) values (${col}, ${id}, ${json}::jsonb)
      on conflict (col, id) do update set data = excluded.data, updated = now()`;
    return res.status(204).end();
  }
  if (req.method === "DELETE") {
    const { col, id } = req.query;
    if (!COLS.includes(col) || !validId(id)) return res.status(400).end();
    await sql`delete from docs where col = ${col} and id = ${id}`;
    return res.status(204).end();
  }
  res.status(405).end();
});
