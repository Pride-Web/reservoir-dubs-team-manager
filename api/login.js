import { guard, body, checkPassword, adminCookie } from "./_lib.js";

export default guard(async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  if (!process.env.ADMIN_PASSWORD) return res.status(503).json({ error: "no password set" });
  if (!checkPassword(body(req).password)) {
    await new Promise((r) => setTimeout(r, 800));
    return res.status(401).json({ error: "wrong password" });
  }
  res.setHeader("Set-Cookie", adminCookie());
  res.status(204).end();
});
