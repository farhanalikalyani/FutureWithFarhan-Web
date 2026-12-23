// Plain HTTP host for the calls in api.js. It speaks the same protocol as
// Firebase callable functions, so the app uses the same client code for both.
const {ROUTES, HTTP_STATUS, run} = require("./api");

const MAX_BODY = 200 * 1024;
// Sites that may call the server from a browser. More can be added with
// FWF_ALLOWED_ORIGINS (comma separated).
const ORIGINS = ["https://farhanalikalyani.github.io", "http://localhost:8081", "http://localhost:8082"];

function corsHeaders(origin, extra) {
  const allowed = ORIGINS.concat(String(extra || "").split(",").map((s) => s.trim()).filter(Boolean));
  const headers = {"Vary": "Origin"};
  if (origin && allowed.includes(origin)) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Authorization, Content-Type, Firebase-Instance-ID-Token, X-Firebase-AppCheck";
    headers["Access-Control-Max-Age"] = "7200";
  }
  return headers;
}

function reply(status, headers, body) {
  return {status, headers: {...headers, "Content-Type": "application/json", "Cache-Control": "no-store"}, body: JSON.stringify(body)};
}

function failure(headers, e) {
  return reply(HTTP_STATUS[e.code], headers, {error: {
    status: e.code.toUpperCase().replace(/-/g, "_"), message: e.message, ...(e.details ? {details: e.details} : {}),
  }});
}

const err = (code, message) => Object.assign(new Error(message), {code});

// request: {method, name, origin, authorization, body}. Returns {status, headers, body}.
async function handle({db, auth, origins}, request) {
  const headers = corsHeaders(request.origin, origins);
  if (request.method === "OPTIONS") return {status: 204, headers, body: null};
  if (!Object.hasOwn(ROUTES, request.name)) return failure(headers, err("not-found", "Unknown call."));
  if (request.method !== "POST") return failure(headers, err("invalid-argument", "Use POST."));
  const text = String(request.body || "");
  if (text.length > MAX_BODY) return failure(headers, err("invalid-argument", "The request is too large."));

  let data;
  try {
    data = JSON.parse(text).data;
  } catch {
    return failure(headers, err("invalid-argument", "The request is not valid."));
  }
  if (data != null && (typeof data !== "object" || Array.isArray(data))) {
    return failure(headers, err("invalid-argument", "The request is not valid."));
  }

  const token = /^Bearer (.+)$/.exec(request.authorization || "");
  let uid = null;
  if (token) {
    try {
      uid = (await auth.verifyIdToken(token[1])).uid;
    } catch (e) {
      console.warn("Sign-in token refused:", e.code || e.message);
      return failure(headers, err("unauthenticated", "Please sign in again."));
    }
  }
  try {
    const result = await run(db, request.name, uid, data);
    return reply(200, headers, {result: result === undefined ? null : result});
  } catch (e) {
    return failure(headers, e);
  }
}

module.exports = {handle};
