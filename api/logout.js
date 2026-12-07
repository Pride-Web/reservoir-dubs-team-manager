import { guard, clearAdminCookie } from "./_lib.js";

export default guard(async (req, res) => {
  if (req.method !== "POST") return res.status(405).end();
  res.setHeader("Set-Cookie", clearAdminCookie());
  res.status(204).end();
});
