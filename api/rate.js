import { sql, guard, isAdmin, raterId, body, validId } from "./_lib.js";

// One mark per player per rater; v = null clears it. Only open matches and players on the sheet.
export default guard(async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  const { g, p, v } = body(req);
  if (!validId(g) || !validId(p) || !(v === null || (Number.isInteger(v) && v >= 1 && v <= 10)))
    return res.status(400).json({ error: "bad request" });
  const [pub] = await sql`select data from docs where col = 'pub' and id = ${g}`;
  if (!pub || !pub.data.open) return res.status(403).json({ error: "closed" });
  if (!(pub.data.players || []).some((x) => x.id === p)) return res.status(400).json({ error: "unknown player" });
  const me = isAdmin(req) ? "owner" : raterId(req, res);
  if (v === null) {
    await sql`update docs set data = data #- array['g', ${g}::text, ${p}::text], updated = now()
      where col = 'ratings' and id = ${me}`;
  } else {
    await sql`insert into docs (col, id, data)
      values ('ratings', ${me}, jsonb_build_object('g', jsonb_build_object(${g}::text, jsonb_build_object(${p}::text, ${v}::int))))
      on conflict (col, id) do update set
        data = jsonb_set(docs.data || jsonb_build_object('g', coalesce(docs.data -> 'g', '{}'::jsonb)),
                         array['g', ${g}::text],
                         coalesce(docs.data -> 'g' -> ${g}::text, '{}'::jsonb) || jsonb_build_object(${p}::text, ${v}::int)),
        updated = now()`;
  }
  res.status(204).end();
});
