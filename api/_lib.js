import { neon } from "@neondatabase/serverless";
import crypto from "node:crypto";

export const sql = neon(process.env.DATABASE_URL);
export const COLS = ["panels", "comps", "games", "cfg", "pub", "ratings"];

let ready;
export function init() {
  ready ??= sql`create table if not exists docs (
    col text not null, id text not null, data jsonb not null,
    updated timestamptz not null default now(), primary key (col, id))`
    .catch((e) => { ready = undefined; throw e; });
  return ready;
}

export function cookies(req) {
  const o = {};
  for (const part of (req.headers.cookie || "").split(";")) {
    const i = part.indexOf("=");
    if (i > 0) o[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim());
  }
  return o;
}

// The admin cookie is an HMAC of the password, so changing ADMIN_PASSWORD signs everyone out.
function token() {
  const pw = process.env.ADMIN_PASSWORD;
  return pw ? crypto.createHmac("sha256", pw).update("rd-admin-v1").digest("hex") : null;
}
export function isAdmin(req) {
  const t = token(), c = cookies(req).rd_admin;
  if (!t || !c || c.length !== t.length) return false;
  return crypto.timingSafeEqual(Buffer.from(c), Buffer.from(t));
}
export function checkPassword(pw) {
  const real = process.env.ADMIN_PASSWORD;
  if (!real || typeof pw !== "string") return false;
  const h = (s) => crypto.createHash("sha256").update(s).digest();
  return crypto.timingSafeEqual(h(pw), h(real));
}
const SECURE = "Path=/; HttpOnly; Secure; SameSite=Lax";
export const adminCookie = () => `rd_admin=${token()}; ${SECURE}; Max-Age=${60 * 60 * 24 * 180}`;
export const clearAdminCookie = () => `rd_admin=; ${SECURE}; Max-Age=0`;

// Anonymous rater id, one per browser.
export function raterId(req, res) {
  let id = cookies(req).rd_rater;
  if (!/^[a-f0-9-]{36}$/.test(id || "")) {
    id = crypto.randomUUID();
    res.setHeader("Set-Cookie", `rd_rater=${id}; ${SECURE}; Max-Age=${60 * 60 * 24 * 730}`);
  }
  return "r-" + id;
}

export const validId = (s) => typeof s === "string" && /^[A-Za-z0-9_.~:@+-]{1,100}$/.test(s);
export function body(req) {
  if (req.body && typeof req.body === "object") return req.body;
  try { return JSON.parse(req.body || "{}"); } catch { return {}; }
}
export function guard(fn) {
  return async (req, res) => {
    res.setHeader("Cache-Control", "no-store");
    try { await init(); await fn(req, res); }
    catch (e) { console.error(e); if (!res.headersSent) res.status(500).json({ error: "server error" }); }
  };
}
