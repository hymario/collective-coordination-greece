// Open Agora v2 — κοινός server (κοινός πίνακας, όχι ιδιοκτήτης).
// Χωρίς εξαρτήσεις: μόνο Node.js >= 18. Δέχεται υπογεγραμμένες εγγραφές,
// επαληθεύει υπογραφές, αποθηκεύει append-only, σερβίρει /records και /counter.
// Οποιοσδήποτε μπορεί να στήσει αντίγραφο (mirror) με τα ίδια δεδομένα.
"use strict";
const http = require("http");
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const PORT = Number(process.env.PORT) || 8787;
const HOST = process.env.HOST || "0.0.0.0";
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, "data", "records.jsonl");
const MODERATOR_USERNAMES = ["catscene13"]; // μόνο αυτός ανεβάζει ανακοινώσεις
const ALLOWED_TYPES = new Set([
  "identity", "connection", "goal", "goal_support", "project", "project_vote", "project_edit",
  "announcement", "vouch_request", "vouch_confirm", "comment", "candidacy", "deliberation"
]);
const MAX_BODY = 2 * 1024 * 1024; // 2 MB ανά sync
const MAX_RECORDS_PER_SYNC = 500;

// ---------- canonical JSON (ίδιο με ledger.js) ----------
function canonical(v) {
  if (v === null || typeof v !== "object") return JSON.stringify(v);
  if (Array.isArray(v)) return "[" + v.map(canonical).join(",") + "]";
  return "{" + Object.keys(v).sort()
    .map((k) => JSON.stringify(k) + ":" + canonical(v[k])).join(",") + "}";
}
function signedContent(rec) {
  return canonical({
    id: rec.id, type: rec.type, payload: rec.payload,
    author: rec.author, authorPublicKey: rec.authorPublicKey, timestamp: rec.timestamp
  });
}
function verifyRecord(rec) {
  try {
    if (!rec || typeof rec !== "object") return false;
    if (!rec.id || !ALLOWED_TYPES.has(rec.type) || !rec.author || !rec.signature) return false;
    if (!rec.authorPublicKey || rec.authorPublicKey.kty !== "EC" || rec.authorPublicKey.crv !== "P-256")
      return false;
    if (rec.type === "announcement" && !MODERATOR_USERNAMES.includes(String(rec.author).toLowerCase()))
      return false; // ανακοινώσεις μόνο moderator, ούτε ο server δεν το παρακάμπτει
    const key = crypto.createPublicKey({ key: rec.authorPublicKey, format: "jwk" });
    return crypto.verify("sha256", Buffer.from(signedContent(rec), "utf8"),
      { key, dsaEncoding: "ieee-p1363" },
      Buffer.from(String(rec.signature).replace(/-/g, "+").replace(/_/g, "/"), "base64"));
  } catch (e) { return false; }
}

// ---------- append-only αποθήκευση ----------
let records = [];       // [{seq, ...rec}]
let byId = new Map();
let seq = 0;
function load() {
  try {
    fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
    if (!fs.existsSync(DATA_FILE)) return;
    for (const line of fs.readFileSync(DATA_FILE, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try {
        const rec = JSON.parse(line);
        if (rec && rec.id && !byId.has(rec.id)) {
          rec.seq = ++seq;
          records.push(rec); byId.set(rec.id, rec);
        }
      } catch (e) { /* αγνόησε χαλασμένη γραμμή */ }
    }
  } catch (e) { console.error("load error", e.message); }
}
function append(rec) {
  const stored = { ...rec, seq: ++seq };
  fs.appendFileSync(DATA_FILE, JSON.stringify(stored) + "\n");
  records.push(stored); byId.set(stored.id, stored);
  return stored;
}
load();

function counter() {
  const latest = new Map(); // author -> connected?
  for (const r of records) {
    if (r.type === "connection") latest.set(r.author, !!(r.payload && r.payload.connected));
  }
  let connected = 0;
  latest.forEach((v) => { if (v) connected++; });
  return { connected, denominator: 9044676, records: records.length, seq };
}

// ---------- HTTP ----------
function send(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, {
    "Content-Type": "application/json; charset=utf-8",
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Cache-Control": "no-store"
  });
  res.end(body);
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, "http://localhost");
  if (req.method === "OPTIONS") return send(res, 204, {});
  if (req.method === "GET" && url.pathname === "/health")
    return send(res, 200, { ok: true, service: "open-agora-v2-sync", ...counter() });
  if (req.method === "GET" && url.pathname === "/counter")
    return send(res, 200, counter());
  if (req.method === "GET" && url.pathname === "/records") {
    const since = Number(url.searchParams.get("since")) || 0;
    const out = records.filter((r) => r.seq > since).slice(0, 2000);
    return send(res, 200, { records: out, seq });
  }
  if (req.method === "POST" && url.pathname === "/sync") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > MAX_BODY) req.destroy();
    });
    req.on("end", () => {
      let data;
      try { data = JSON.parse(body || "{}"); }
      catch (e) { return send(res, 400, { error: "invalid json" }); }
      const incoming = Array.isArray(data.records) ? data.records.slice(0, MAX_RECORDS_PER_SYNC) : [];
      const accepted = [], rejected = [];
      for (const rec of incoming) {
        if (rec && byId.has(rec.id)) { accepted.push(rec.id); continue; } // idempotent
        if (verifyRecord(rec)) { append(rec); accepted.push(rec.id); }
        else rejected.push(rec && rec.id ? rec.id : null);
      }
      return send(res, 200, { accepted, rejected, seq, counter: counter() });
    });
    return;
  }
  return send(res, 404, { error: "not found", routes: ["/health", "/counter", "/records?since=", "POST /sync"] });
});
server.listen(PORT, HOST, () => {
  console.log(`Open Agora v2 sync server: http://${HOST}:${PORT}  records=${records.length} file=${DATA_FILE}`);
});
