// Collective Coordination / Open Agora v2 — standalone PWA (vanilla JS)
// Local-first: δεδομένα στο κινητό, υπογεγραμμένες εγγραφές (ledger.js),
// sync σε κοινό server όταν οριστεί (Ρυθμίσεις μέσα στο Προφίλ). Χωρίς server: πλήρως τοπικά.
"use strict";

const DENOMINATOR = 9044676; // κάτοικοι Ελλάδας 15+ (εκτίμηση ΕΛΣΤΑΤ 1.1.2025)
const AGE_FACTOR = 0.872;    // ποσοστό πληθυσμού 15+
const LS_KEY = "cc_state_v1";
const SESSION_KEY = "cc_session_active_v1"; // sessionStorage: ζει όσο η καρτέλα/εφαρμογή
const PROJECT_FREQUENCIES = ["εφάπαξ", "τον μήνα", "τον χρόνο"];
const MODERATOR_USERNAMES = ["catscene13"]; // ο mario, χωρίς email
const MODERATOR_NAMES = ["mario", "μάριο"];
const SITE_URL = "https://catscene13.neocities.org/"; // σταθερό: το QR είναι εκτυπωμένο στο site
// Όρια φωτογραφίας προφίλ & συνημμένων έργων (τοπική αποθήκευση localStorage)
const PROFILE_PHOTO_MAX_DIM = 256;
const PROFILE_PHOTO_MAX_BYTES = 150 * 1024;
const PROJECT_ATTACHMENT_MAX_FILES = 6;
const PROJECT_PDF_MAX_BYTES = 2 * 1024 * 1024;      // ανά PDF (localStorage)
const PROJECT_IMAGE_RAW_MAX_BYTES = 12 * 1024 * 1024;
const PROJECT_IMAGE_STORED_MAX_BYTES = 600 * 1024;  // μετά από συμπίεση
const PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES = 3 * 1024 * 1024;

// Δήμοι: [όνομα, πληθυσμός (απογραφή 2021, κατά προσέγγιση), lat, lon]
const MUNICIPALITIES = [
  ["Αθηναίων",643449,37.98,23.73],["Θεσσαλονίκης",319045,40.64,22.94],
  ["Πατρέων",215922,38.25,21.73],["Ηρακλείου",179302,35.34,25.18],
  ["Πειραιώς",168151,37.94,23.65],["Λαρισαίων",164095,39.64,22.42],
  ["Βόλου",139670,39.36,22.95],["Περιστερίου",133630,38.02,23.69],
  ["Ρόδου",125113,36.43,28.22],["Ιωαννιτών",113978,39.67,20.85],
  ["Χανίων",111375,35.51,24.02],["Χαλκιδέων",109256,38.46,23.60],
  ["Αχαρνών",108041,38.08,23.73],["Κορδελιού-Ευόσμου",105352,40.67,22.89],
  ["Νίκαιας-Αγ. Ι. Ρέντη",103866,37.97,23.65],["Παύλου Μελά",100611,40.66,22.93],
  ["Καλλιθέας",97302,37.96,23.70],["Καλαμαριάς",92629,40.58,22.95],
  ["Κερατσινίου-Δραπετσώνας",91400,37.96,23.62],["Αγρινίου",90510,38.62,21.41],
  ["Γλυφάδας",87305,37.86,23.75],["Κατερίνης",85110,40.27,22.50],
  ["Νεάπολης-Συκεών",80017,40.65,22.96],["Τρικκαίων",78190,39.56,21.77],
  ["Ηλιούπολης",76230,37.93,23.75],["Σερρών",73502,41.09,23.55],
  ["Καλαμάτας",72890,37.04,22.11],["Αλεξανδρούπολης",71364,40.85,25.87],
  ["Αμαρουσίου",71551,38.06,23.81],["Ζωγράφου",69516,37.98,23.77],
  ["Ξάνθης",67645,41.14,24.89],["Λαμιέων",67605,38.90,22.43],
  ["Κοζάνης",67324,40.30,21.79],["Κέρκυρας",67112,39.62,19.92],
  ["Καβάλας",66580,40.94,24.41],["Βέροιας",66054,40.52,22.20],
  ["Αιγάλεω",65831,37.99,23.68],["Κομοτηνής",65449,41.12,25.40],
  ["Πέλλας (Γιαννιτσά)",61180,40.79,22.41],["Μυτιλήνης",59526,39.10,26.55],
  ["Δράμας",58079,41.15,24.15],["Ρεθύμνης",55525,35.37,24.47],
  ["Κορίνθου",55304,37.91,22.93],["Χίου",51248,38.37,26.14],
  ["Κιλκίς",48868,40.99,22.87],["Αιγιαλείας (Αίγιο)",47404,38.25,22.08],
  ["Τρίπολης",44345,37.51,22.38],["Πύργου",44290,37.67,21.44],
  ["Εορδαίας (Πτολεμαΐδα)",42312,40.51,21.68],["Άρτας",41502,39.16,20.99],
  ["Ζακύνθου",40914,37.79,20.90],["Άργους-Μυκηνών",39465,37.63,22.72],
  ["Κω",37131,36.89,27.29],["Θηβαίων",32599,38.32,23.32],
  ["Ναυπλιέων",32760,37.57,22.80],["Μεσολογγίου",32015,38.37,21.43],
  ["Σπάρτης",32118,37.07,22.43],["Ορεστιάδας",31235,41.50,26.53],
  ["Λιβαδειάς",30790,38.44,22.88],["Νέας Προποντίδας",30184,40.27,23.29],
  ["Πρέβεζας",28300,38.96,20.75],["Ιεράπετρας",27745,35.01,25.73],
  ["Αγίου Νικολάου",27558,35.19,25.72],["Έδεσσας",26006,40.80,22.05],
  ["Γρεβενών",25905,40.08,21.43],["Ηγουμενίτσας",25414,39.50,20.26],
  ["Φλώρινας",24962,40.78,21.41],["Αργοστολίου",23273,38.18,20.49],
  ["Λευκάδας",21863,38.83,20.71],["Ερμούπολης (Σύρος)",21005,37.44,24.94],
  ["Πολυγύρου",20313,40.38,23.44],["Ανατολικής Σάμου",20000,37.75,26.98],
  ["Νάξου",19398,37.10,25.38],["Σητείας",18965,35.21,26.10],
  ["Διδυμοτείχου",18829,41.35,26.50],["Λήμνου",16853,39.87,25.27],
  ["Καλύμνου",16610,36.95,26.98],["Θήρας (Σαντορίνη)",15550,36.39,25.46],
  ["Σουφλίου",12938,41.19,26.30],["Μυκόνου",10652,37.45,25.33],
  ["Ικαρίας",8443,37.60,26.17],["Κυθήρων",3630,36.16,22.98],
  ["Σαμοθράκης",2723,40.47,25.52]
];

function seedState() {
  return {
    user: null, // {name,username,municipality,connected,skills[],degrees[],guardianVolunteer}
    rememberMe: true, // προεπιλογή: μένεις συνδεδεμένος/η σε αυτή τη συσκευή
    connections: [], // [{username,name,municipality,ts}] τοπικές συνδέσεις (demo)
    goals: [
      { id: "g-spread", title: "Εξάπλωση της πλατφόρμας",
        desc: "Πρώτος στόχος: να συνδεθεί το 100% της Ελλάδας (15+). Πρώτα ο συντονισμός, μετά το έργο. Όσο πληθαίνουμε, τόσο πιο εύκολα συνδέονται οι υπόλοιποι.",
        supporters: [], createdBy: "system", ts: Date.now() },
      { id: "g-hunger", title: "Εξάλειψη της πείνας",
        desc: "Πρώτος κοινωνικός στόχος: κανείς να μην πεινάει. Ξεκινάμε από τα βασικά της επιβίωσης, με έργα που εγκρίνει ο καθένας ξεχωριστά.",
        supporters: [], createdBy: "system", ts: Date.now() }
    ],
    projects: [
      { id: "p-example", goalId: "g-hunger", title: "Παράδειγμα: 1.000 γεύματα για ανθρώπους που πεινάνε",
        desc: "Παράδειγμα έργου για να δεις πώς δουλεύει: ίση συνεισφορά 1€, ενεργοποίηση όταν καλυφθεί το κόστος από όσους συμφωνούν.",
        cost: 1000, perPerson: 1, frequency: "εφάπαξ", agree: [], disagree: [],
        createdBy: "system", example: true, ts: Date.now() }
    ],
    comments: [], // [{id,goalId,projectId|null,text,mentions[],authorName,authorUsername,ts}] σχόλια στόχου ή έργου
    notifications: [], // [{id,toUser,commentId,goalId,projectId,fromUser,fromName,text,ts,read}] αναφορές @username
    accounts: [], // [{id,username,passHash,name,municipality,knowsNames[],vouches:[{byUser,byName,status,ts}],skills,degrees,guardianVolunteer,connected}]
    messages: [], // [{id,fromUser,toUser,text,ts}]
    recoveries: [], // [{id,oldUser,newUser,confirmations:[username],status,ts}]
    announcements: [], // [{id,title,text,authorName,authorUsername,ts}] μόνο moderator, ορατές σε όλους στην Αρχική
    deliberations: [] // [{id,projectId,text,authorName,authorUsername,ts}] τελικές σκέψεις/αλλαγές πριν την εκτέλεση έργου
  };
}

let S = loadState();
let ui = { tab: "home", goalId: null, goalView: "projects", projectId: null,
  projectReturn: null, mapSearch: "", chatWith: null,
  reelIndex: 0, proposeGoalOpen: false, goalFocus: null,
  projectAttachments: [], projectAttachmentError: "",
  // Επεξεργασία έργου: ξεχωριστή staged κατάσταση, να μην αγγίζει τη φόρμα πρότασης.
  editingProjectId: null, editAttachments: [], editAttachmentError: "", editError: "" };
const RECOVERY_THRESHOLD = 5;

function normUsername(u) { return String(u || "").trim().toLowerCase(); }
function passHash(username, password) {
  // Τοπικό hash μόνο για αυτή τη συσκευή (πρώτη έκδοση, χωρίς server).
  let h1 = 0x811c9dc5, h2 = 5381;
  const str = normUsername(username) + "::" + String(password || "");
  for (let i = 0; i < str.length; i++) {
    h1 = Math.imul(h1 ^ str.charCodeAt(i), 0x01000193) >>> 0;
    h2 = ((h2 * 33) ^ str.charCodeAt(i)) >>> 0;
  }
  return h1.toString(16) + "-" + h2.toString(16);
}
// Παλιά τοπικά δεδομένα (με username) -> username, χωρίς να σπάει τίποτα.
function migrateLegacyEmails() {
  const map = new Map(); // παλιό email -> username
  const taken = new Set((S.accounts || []).map((a) => normUsername(a.username)).filter(Boolean));
  const derive = (username) => {
    const key = String(username || "").toLowerCase();
    if (!key.includes("@")) return key;
    if (map.has(key)) return map.get(key);
    let base = key.split("@")[0].replace(/[^a-z0-9._-]/g, "") || "politis";
    let cand = base, n = 2;
    while (taken.has(cand)) cand = base + "-" + (n++);
    taken.add(cand); map.set(key, cand);
    return cand;
  };
  const conv = (v) => (typeof v === "string" && v.includes("@")) ? derive(v) : v;
  (S.accounts || []).forEach((a) => {
    if (!a.username && a.email) a.username = derive(a.email);
    delete a.email;
    (a.vouches || []).forEach((v) => { if (!v.byUser && v.byEmail) v.byUser = derive(v.byEmail); delete v.byEmail; });
  });
  (S.connections || []).forEach((c) => { if (!c.username && c.email) c.username = derive(c.email); delete c.email; });
  if (S.user) {
    if (!S.user.username && S.user.email) S.user.username = derive(S.user.email);
    delete S.user.email; delete S.user.provider; delete S.user.picture;
  }
  (S.goals || []).forEach((g) => { g.supporters = (g.supporters || []).map(conv); g.createdBy = conv(g.createdBy); });
  (S.projects || []).forEach((pr) => {
    pr.agree = (pr.agree || []).map(conv); pr.disagree = (pr.disagree || []).map(conv);
    pr.createdBy = conv(pr.createdBy);
  });
  (S.comments || []).forEach((c) => { c.authorUsername = conv(c.authorUsername);
    c.mentions = (c.mentions || []).map(conv); });
  (S.notifications || []).forEach((n) => { n.toUser = conv(n.toUser); n.fromUser = conv(n.fromUser); });
  delete S.schools; // παλιά τοπικά δεδομένα σχολείων αγνοούνται (διόρθωση: σχόλια, όχι σχολεία)
  (S.messages || []).forEach((m) => {
    if (!m.fromUser && m.fromEmail) m.fromUser = derive(m.fromEmail);
    if (!m.toUser && m.toEmail) m.toUser = derive(m.toEmail);
    delete m.fromEmail; delete m.toEmail;
  });
  (S.recoveries || []).forEach((r) => {
    if (!r.oldUser && r.oldEmail) r.oldUser = derive(r.oldEmail);
    if (!r.newUser && r.newEmail) r.newUser = derive(r.newEmail);
    delete r.oldEmail; delete r.newEmail;
    r.confirmations = (r.confirmations || []).map(conv);
  });
}
function migrate() {
  S.accounts = S.accounts || []; S.messages = S.messages || []; S.recoveries = S.recoveries || [];
  migrateLegacyEmails();
  (S.connections || []).forEach((c) => ensureAccount({ username: c.username, name: c.name, municipality: c.municipality, connected: true }));
  if (S.user) { const before = accountByUsername(S.user.username);
    if (!S.user.photo && before && before.photo) S.user.photo = before.photo;
    ensureAccount(S.user); const a = accountByUsername(S.user.username); if (a) S.user.id = a.id; }
}
function accountByUsername(username) {
  return (S.accounts || []).find((a) => a.username === normUsername(username)) || null;
}
function ensureAccount(u) {
  if (!u || !u.username) return null;
  const username = normUsername(u.username);
  let a = accountByUsername(username);
  if (!a) {
    a = { id: uid(), username, passHash: u.passHash || "", name: u.name || username, municipality: u.municipality || "Αθηναίων",
      knowsNames: u.knowsNames || [], vouches: [], skills: u.skills || [], degrees: u.degrees || [],
      guardianVolunteer: !!(u.guardianVolunteer || u.guardianCandidate),
      guardianCandidate: !!(u.guardianCandidate || u.guardianVolunteer), guardianCandidateTs: Number(u.guardianCandidateTs) || 0,
      coordinatorCandidate: !!u.coordinatorCandidate, coordinatorCandidateTs: Number(u.coordinatorCandidateTs) || 0,
      photo: validPhotoDataUrl(u.photo) ? u.photo : "",
      connected: !!u.connected, ts: Date.now() };
    S.accounts.push(a);
    linkDeclaredKnows(a);
  } else {
    if (u.name) a.name = u.name;
    if (u.passHash && !a.passHash) a.passHash = u.passHash;
    if (u.municipality) a.municipality = u.municipality;
    if (u.knowsNames && u.knowsNames.length) { a.knowsNames = u.knowsNames; linkDeclaredKnows(a); }
    if (u.skills) a.skills = u.skills;
    if (u.degrees) a.degrees = u.degrees;
    if (typeof u.guardianVolunteer === "boolean") { a.guardianVolunteer = u.guardianVolunteer; a.guardianCandidate = u.guardianVolunteer; }
    if (typeof u.guardianCandidate === "boolean") { a.guardianCandidate = u.guardianCandidate; a.guardianVolunteer = u.guardianCandidate; }
    if (u.guardianCandidateTs) a.guardianCandidateTs = Number(u.guardianCandidateTs) || a.guardianCandidateTs || 0;
    if (typeof u.coordinatorCandidate === "boolean") a.coordinatorCandidate = u.coordinatorCandidate;
    if (u.coordinatorCandidateTs) a.coordinatorCandidateTs = Number(u.coordinatorCandidateTs) || a.coordinatorCandidateTs || 0;
    if (typeof u.connected === "boolean") a.connected = u.connected;
    if (typeof u.photo === "string") a.photo = validPhotoDataUrl(u.photo) ? u.photo : "";
  }
  return a;
}
// Όταν κάποιος δηλώνει ποιους ξέρει, δημιουργείται εκκρεμής επιβεβαίωση προς αυτούς.
function linkDeclaredKnows(account) {
  (account.knowsNames || []).forEach((name) => {
    const target = S.accounts.find((a) => a.username !== account.username &&
      String(a.name || "").trim().toLowerCase() === String(name).trim().toLowerCase());
    if (target) requestVouch(account, target);
  });
}
function requestVouch(from, target) {
  target.vouches = target.vouches || [];
  if (!target.vouches.some((v) => v.byUser === from.username)) {
    target.vouches.push({ byUser: from.username, byName: from.name, status: "pending", ts: Date.now() });
  }
}
function confirmedCircle(username) {
  // Επιβεβαιωμένος κύκλος: όσοι επιβεβαίωσαν αυτόν + όσοι επιβεβαίωσε αυτός (αμοιβαία αναγνώριση).
  const me = accountByUsername(username); if (!me) return [];
  const set = new Map();
  (me.vouches || []).filter((v) => v.status === "confirmed")
    .forEach((v) => { const a = accountByUsername(v.byUser); if (a) set.set(a.username, a); });
  S.accounts.forEach((a) => (a.vouches || []).forEach((v) => {
    if (v.byUser === me.username && v.status === "confirmed") set.set(a.username, a);
  }));
  set.delete(me.username);
  return [...set.values()];
}
function trustBadge(account) {
  if (!account) return "";
  const n = confirmedCircle(account.username).length;
  return n > 0
    ? `<span class="badge green">🕸 Επιβεβαιωμένος/η από ${n} του κύκλου</span>`
    : `<span class="badge gray">Χωρίς επιβεβαίωση κύκλου ακόμα</span>`;
}
function syncCurrentAccount() {
  if (S.user) { const a = ensureAccount(S.user); if (a) S.user.id = a.id; }
}

function sanitizeState(st) {
  const seed = seedState();
  if (!st || typeof st !== "object" || Array.isArray(st)) return seed;
  ["connections","goals","projects","comments","notifications","accounts","messages","recoveries","announcements","deliberations"].forEach((k) => {
    if (!Array.isArray(st[k])) st[k] = seed[k] || [];
    st[k] = st[k].filter((x) => x && typeof x === "object");
  });
  if (!st.goals.length) st.goals = seed.goals;
  st.goals.forEach((g) => { if (!Array.isArray(g.supporters)) g.supporters = []; });
  st.projects.forEach((pr) => {
    if (!Array.isArray(pr.agree)) pr.agree = [];
    if (!Array.isArray(pr.disagree)) pr.disagree = [];
    pr.cost = Number(pr.cost) || 0; pr.perPerson = Number(pr.perPerson) || 1;
    if (!PROJECT_FREQUENCIES.includes(pr.frequency)) pr.frequency = "εφάπαξ";
    pr.attachments = sanitizeAttachments(pr.attachments);
    pr.editedAt = Number(pr.editedAt) || 0;
    pr.editCount = Math.max(0, Math.floor(Number(pr.editCount) || 0));
    pr.proposedChange = sanitizeProposedChange(pr.proposedChange);
    if (!pr.proposedChange) delete pr.proposedChange;
  });
  // Migration: παλιά state χωρίς rememberMe -> μένεις συνδεδεμένος/η (όπως πριν).
  st.rememberMe = typeof st.rememberMe === "boolean" ? st.rememberMe : true;
  st.accounts.forEach((a) => {
    a.username = normUsername(a.username || a.email || "");
    a.name = String(a.name || a.username || "Πολίτης");
    if (!Array.isArray(a.knowsNames)) a.knowsNames = [];
    if (!Array.isArray(a.vouches)) a.vouches = [];
    if (!Array.isArray(a.skills)) a.skills = [];
    if (!Array.isArray(a.degrees)) a.degrees = [];
    a.guardianCandidate = !!(a.guardianCandidate || a.guardianVolunteer);
    a.guardianVolunteer = a.guardianCandidate;
    a.guardianCandidateTs = Number(a.guardianCandidateTs) || 0;
    a.coordinatorCandidate = !!a.coordinatorCandidate;
    a.coordinatorCandidateTs = Number(a.coordinatorCandidateTs) || 0;
    a.photo = validPhotoDataUrl(a.photo) ? a.photo : "";
  });
  st.accounts = st.accounts.filter((a) => a.username);
  delete st.schools; // migration: παλιά σχολεία αγνοούνται χωρίς crash
  st.comments = st.comments
    .map((c) => ({ id: String(c.id || uid()), goalId: String(c.goalId || ""),
      projectId: c.projectId ? String(c.projectId) : null,
      text: String(c.text || ""), authorName: String(c.authorName || "Πολίτης"),
      authorUsername: normUsername(c.authorUsername || ""),
      mentions: [...new Set((Array.isArray(c.mentions) ? c.mentions : [])
        .map((u) => normUsername(u)).filter(Boolean))],
      ts: Number(c.ts) || Date.now() }))
    .filter((c) => c.goalId && c.text.trim())
    .sort((a, b) => a.ts - b.ts);
  // Παλιά σχόλια χωρίς mentions: βρες @username από το κείμενο.
  st.comments.forEach((c) => {
    if (!c.mentions.length) c.mentions = parseMentionUsernames(c.text, st.accounts);
  });
  const hadNotifications = Array.isArray(st.notifications) && st.notifications.length > 0;
  st.notifications = (st.notifications || [])
    .map((n) => ({ id: String(n.id || uid()), toUser: normUsername(n.toUser || ""),
      commentId: String(n.commentId || ""), goalId: String(n.goalId || ""),
      projectId: n.projectId ? String(n.projectId) : null,
      fromUser: normUsername(n.fromUser || ""), fromName: String(n.fromName || "Πολίτης"),
      text: String(n.text || ""), ts: Number(n.ts) || Date.now(), read: !!n.read }))
    .filter((n) => n.toUser && n.commentId)
    .sort((a, b) => b.ts - a.ts);
  if (!hadNotifications) {
    // Migration: ειδοποιήσεις για παλιές αναφορές που δεν είχαν καταγραφεί.
    st.comments.forEach((c) => (c.mentions || []).forEach((u) => {
      if (u !== c.authorUsername && !st.notifications.some((n) => n.commentId === c.id && n.toUser === u))
        st.notifications.push({ id: uid(), toUser: u, commentId: c.id, goalId: c.goalId,
          projectId: c.projectId || null, fromUser: c.authorUsername,
          fromName: c.authorName, text: c.text, ts: c.ts, read: false });
    }));
    st.notifications.sort((a, b) => b.ts - a.ts);
  }
  st.announcements = st.announcements
    .map((a) => ({ id: String(a.id || uid()), title: String(a.title || ""),
      text: String(a.text || ""), authorName: String(a.authorName || "Moderator"),
      authorUsername: normUsername(a.authorUsername || ""), ts: Number(a.ts) || Date.now() }))
    .filter((a) => a.text.trim())
    .sort((a, b) => b.ts - a.ts);
  st.deliberations = st.deliberations
    .map((d) => ({ id: String(d.id || uid()), projectId: String(d.projectId || ""),
      text: String(d.text || ""), authorName: String(d.authorName || "Πολίτης"),
      authorUsername: normUsername(d.authorUsername || ""), ts: Number(d.ts) || Date.now() }))
    .filter((d) => d.projectId && d.text.trim())
    .sort((a, b) => a.ts - b.ts);
  st.lastReadMessages = Number(st.lastReadMessages) || 0;
  if (st.user && typeof st.user === "object") {
    st.user.username = normUsername(st.user.username || st.user.email || "");
    st.user.name = String(st.user.name || st.user.username || "Πολίτης");
    st.user.photo = validPhotoDataUrl(st.user.photo) ? st.user.photo : "";
    if (!st.user.username) st.user = null;
  } else st.user = null;
  return st;
}
function loadState() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) return sanitizeState(JSON.parse(raw));
  } catch (e) { /* χαλασμένο state -> καθαρή αρχή, ποτέ λευκή οθόνη */ }
  return seedState();
}
function save() {
  syncCurrentAccount();
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); return true; }
  catch (e) {
    toast("Ο χώρος αποθήκευσης γέμισε (όριο localStorage) — αφαίρεσε μεγάλα συνημμένα έργων, πτυχία ή φωτογραφία και δοκίμασε ξανά.");
    return false;
  }
}
function uid() { return "id-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8); }
function esc(s) {
  return String(s == null ? "" : s).replace(/[&<>"']/g, (c) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

// ---------------- Ταυτότητα: @username δημόσιο, όνομα μόνο σε φίλους ----------------
// Το @username και η φωτογραφία φαίνονται σε όλους. Το πραγματικό όνομα
// φαίνεται μόνο σε εσένα και στον επιβεβαιωμένο κύκλο σου (δίχτυ ασφαλείας:
// αμοιβαία επιβεβαίωση «τον/την ξέρω»). Εσωτερικά τα ονόματα μένουν για
// επιβεβαίωση κύκλου και ανάκτηση με 5 επιβεβαιώσεις — απλώς δεν εμφανίζονται
// σε μη-φίλους.
function validPhotoDataUrl(v) {
  return typeof v === "string" && v.length <= 400000 &&
    /^data:image\/(jpeg|png|webp);base64,/.test(v);
}
function isSelfUsername(username) {
  return !!(S.user && normUsername(username) === S.user.username);
}
function canSeeRealName(username) {
  const u = normUsername(username);
  if (!u) return false;
  if (isSelfUsername(u)) return true;              // εσύ βλέπεις πάντα το δικό σου
  if (!S.user) return false;                       // επισκέπτης: μόνο @username
  // Φίλος = επιβεβαιωμένος κύκλος (confirmedCircle είναι συμμετρικό).
  return confirmedCircle(u).some((a) => a.username === S.user.username);
}
// Δημόσια ετικέτα προσώπου: "@username" ή "@username · Πραγματικό Όνομα" (φίλοι/εσύ).
function personDisplayName(username, fallbackName) {
  const u = normUsername(username);
  if (!u) return String(fallbackName || "Πολίτης");
  const a = accountByUsername(u);
  const real = String((a && a.name) || fallbackName || "").trim();
  if (real && real.toLowerCase() !== u && canSeeRealName(u)) return "@" + u + " · " + real;
  return "@" + u;
}
function personPhoto(username) {
  const u = normUsername(username);
  const a = accountByUsername(u);
  if (a && validPhotoDataUrl(a.photo)) return a.photo;
  if (isSelfUsername(u) && validPhotoDataUrl(S.user.photo)) return S.user.photo;
  return "";
}
// Avatar παντού: φωτογραφία αν υπάρχει, αλλιώς αρχικό του @username.
function personAvatarHtml(username, fallbackName, cls) {
  const u = normUsername(username);
  const photo = personPhoto(u);
  const klass = "person-avatar" + (cls ? " " + cls : "");
  if (photo) return `<img class="${klass}" src="${esc(photo)}" alt="@${esc(u)}" loading="lazy">`;
  const initial = String(u || fallbackName || "?").trim().charAt(0).toUpperCase() || "?";
  return `<span class="${klass} person-avatar-initial" aria-hidden="true">${esc(initial)}</span>`;
}
function personHtml(username, fallbackName, cls) {
  return `<span class="person-line">${personAvatarHtml(username, fallbackName, cls)}<b>${esc(personDisplayName(username, fallbackName))}</b></span>`;
}
function fmtBytes(n) {
  n = Number(n) || 0;
  if (n < 1024) return fmt(n) + " B";
  if (n < 1024 * 1024) return fmt(n / 1024) + " KB";
  return (n / (1024 * 1024)).toFixed(1).replace(".", ",") + " MB";
}
function dataUrlBytes(dataUrl) {
  const s = String(dataUrl || "");
  const i = s.indexOf(",");
  return i < 0 ? 0 : Math.floor((s.length - i - 1) * 3 / 4);
}
function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Δεν διαβάστηκε το αρχείο «" + (file && file.name || "") + "»."));
    reader.readAsDataURL(file);
  });
}
// Συμπίεση εικόνας σε canvas: max διάσταση, JPEG. Χωρίς canvas (παλιός browser)
// κρατά το πρωτότυπο μόνο αν είναι ήδη μικρό.
async function compressImageFile(file, maxDim, quality) {
  const dataUrl = await readFileAsDataUrl(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const im = new Image();
      im.onload = () => resolve(im);
      im.onerror = () => reject(new Error("bad-image"));
      im.src = dataUrl;
    });
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    if (!w0 || !h0) throw new Error("bad-image");
    const scale = Math.min(1, maxDim / Math.max(w0, h0));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(w0 * scale));
    canvas.height = Math.max(1, Math.round(h0 * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no-canvas");
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const out = canvas.toDataURL("image/jpeg", quality || 0.82);
    if (!/^data:image\/jpeg;base64,/.test(out)) throw new Error("no-canvas");
    return out;
  } catch (e) {
    if (e && e.message === "bad-image")
      throw new Error("Το αρχείο «" + file.name + "» δεν είναι έγκυρη εικόνα.");
    return dataUrl;
  }
}
async function processProfilePhotoFile(file) {
  if (!file) throw new Error("Διάλεξε πρώτα φωτογραφία.");
  if (!/^image\//.test(file.type || ""))
    throw new Error("Η φωτογραφία προφίλ πρέπει να είναι εικόνα (JPG/PNG/WebP).");
  if (file.size > PROJECT_IMAGE_RAW_MAX_BYTES)
    throw new Error("Η εικόνα είναι πολύ μεγάλη (" + fmtBytes(file.size) + "). Όριο " +
      fmtBytes(PROJECT_IMAGE_RAW_MAX_BYTES) + " πριν τη συμπίεση.");
  let out = await compressImageFile(file, PROFILE_PHOTO_MAX_DIM, 0.82);
  if (dataUrlBytes(out) > PROFILE_PHOTO_MAX_BYTES)
    out = await compressImageFile(file, 160, 0.7);
  if (!validPhotoDataUrl(out) || dataUrlBytes(out) > PROFILE_PHOTO_MAX_BYTES)
    throw new Error("Η φωτογραφία δεν μπόρεσε να συμπιεστεί αρκετά (όριο " +
      fmtBytes(PROFILE_PHOTO_MAX_BYTES) + " αποθηκευμένη). Δοκίμασε άλλη εικόνα.");
  return out;
}
// Έλεγχος/επεξεργασία συνημμένου έργου: εικόνα (συμπίεση) ή PDF (όριο μεγέθους).
async function processProjectAttachmentFile(file) {
  if (!file) throw new Error("Διάλεξε πρώτα αρχείο.");
  const name = String(file.name || "αρχείο");
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(name);
  const isImage = /^image\//.test(file.type || "");
  if (!isPdf && !isImage)
    throw new Error("Το «" + name + "» δεν γίνεται δεκτό: μόνο φωτογραφίες και PDF ως συνημμένα έργου.");
  if (isPdf) {
    if (file.size > PROJECT_PDF_MAX_BYTES)
      throw new Error("Το PDF «" + name + "» είναι " + fmtBytes(file.size) +
        " — πάνω από το όριο των " + fmtBytes(PROJECT_PDF_MAX_BYTES) +
        " ανά PDF (τοπική αποθήκευση). Μίκρυνέ το ή χώρισέ το.");
    const dataUrl = await readFileAsDataUrl(file);
    if (!/^data:application\/pdf;base64,/.test(dataUrl))
      throw new Error("Το «" + name + "» δεν διαβάστηκε ως PDF.");
    return { id: uid(), name, type: "pdf", mime: "application/pdf",
      size: file.size, dataUrl, ts: Date.now() };
  }
  if (file.size > PROJECT_IMAGE_RAW_MAX_BYTES)
    throw new Error("Η φωτογραφία «" + name + "» είναι " + fmtBytes(file.size) +
      " — πάνω από το όριο των " + fmtBytes(PROJECT_IMAGE_RAW_MAX_BYTES) + " πριν τη συμπίεση.");
  let out = await compressImageFile(file, 1280, 0.82);
  if (dataUrlBytes(out) > PROJECT_IMAGE_STORED_MAX_BYTES)
    out = await compressImageFile(file, 900, 0.72);
  if (dataUrlBytes(out) > PROJECT_IMAGE_STORED_MAX_BYTES)
    throw new Error("Η φωτογραφία «" + name + "» παραμένει πάνω από " +
      fmtBytes(PROJECT_IMAGE_STORED_MAX_BYTES) + " και μετά τη συμπίεση. Δοκίμασε μικρότερη εικόνα.");
  return { id: uid(), name, type: "image", mime: "image/jpeg",
    size: dataUrlBytes(out), dataUrl: out, ts: Date.now() };
}
function attachmentsTotalBytes(list) {
  return (list || []).reduce((sum, a) => sum + dataUrlBytes(a && a.dataUrl), 0);
}
// Επιστρέφει μήνυμα σφάλματος ή "" αν η λίστα συνημμένων είναι εντός ορίων.
function validateAttachments(list) {
  const items = list || [];
  if (items.length > PROJECT_ATTACHMENT_MAX_FILES)
    return "Έως " + PROJECT_ATTACHMENT_MAX_FILES + " συνημμένα ανά έργο (φωτογραφίες + PDF).";
  const total = attachmentsTotalBytes(items);
  if (total > PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)
    return "Τα συνημμένα μαζί είναι " + fmtBytes(total) + " — πάνω από το συνολικό όριο των " +
      fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES) + " ανά έργο (τοπική αποθήκευση). Αφαίρεσε ή μίκρυνε αρχεία.";
  return "";
}
function sanitizeAttachments(list) {
  if (!Array.isArray(list)) return [];
  return list.filter((a) => a && typeof a === "object")
    .slice(0, PROJECT_ATTACHMENT_MAX_FILES)
    .map((a) => {
      const type = a.type === "pdf" ? "pdf" : "image";
      let dataUrl = typeof a.dataUrl === "string" ? a.dataUrl : "";
      const okPrefix = type === "pdf"
        ? /^data:application\/pdf;base64,/ : /^data:image\/(jpeg|png|webp);base64,/;
      if (!okPrefix.test(dataUrl) ||
          dataUrlBytes(dataUrl) > PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES) dataUrl = "";
      return { id: String(a.id || uid()), name: String(a.name || (type === "pdf" ? "αρχείο.pdf" : "φωτογραφία")),
        type, mime: String(a.mime || (type === "pdf" ? "application/pdf" : "image/jpeg")),
        size: Number(a.size) || dataUrlBytes(dataUrl), dataUrl, ts: Number(a.ts) || Date.now() };
    });
}
function attachmentMeta(list) {
  return sanitizeAttachments(list).map((a) => ({ id: a.id, name: a.name, type: a.type,
    mime: a.mime, size: a.size, ts: a.ts }));
}
// Προτεινόμενη (μη εφαρμοσμένη) αλλαγή όρων έργου: μόνο έγκυροι αριθμοί/συχνότητα.
function sanitizeProposedChange(pc) {
  if (!pc || typeof pc !== "object" || Array.isArray(pc)) return null;
  const cost = Number(pc.cost), perPerson = Number(pc.perPerson);
  if (!(cost > 0) || !(perPerson > 0)) return null;
  return { cost, perPerson,
    frequency: PROJECT_FREQUENCIES.includes(pc.frequency) ? pc.frequency : "εφάπαξ",
    ts: Number(pc.ts) || Date.now() };
}
// Μόνο ο προτείνων/ιδιοκτήτης επεξεργάζεται το έργο του — κανείς άλλος, ούτε moderator.
function isProjectOwner(p) {
  return !!(p && S.user && p.createdBy && p.createdBy !== "system" &&
    normUsername(p.createdBy) === S.user.username);
}
// Οι όροι «κλειδώνουν» όταν το κόστος καλύφθηκε ή συμφώνησαν κι άλλοι εκτός ιδιοκτήτη:
// τότε αλλαγή κόστους/συνεισφοράς/συχνότητας δεν εφαρμόζεται σιωπηλά.
function projectTermsLocked(p) {
  if (!p) return false;
  if (projectActive(p)) return true;
  const owner = normUsername(p.createdBy);
  return (p.agree || []).some((u) => normUsername(u) !== owner);
}
// Κοινή λογική επεξεργασίας (τοπική + remote από ledger). Ο καλών έχει ελέγξει
// ότι ο author είναι ο ιδιοκτήτης. Τίτλος/περιγραφή/απόδειξη/συνημμένα αλλάζουν
// πάντα· οι όροι εφαρμόζονται μόνο αν δεν είναι κλειδωμένοι, αλλιώς γίνονται
// proposedChange (ορατή πρόταση, οι ισχύοντες όροι μένουν). Αν οι όροι της
// επεξεργασίας ταυτίζονται με τους ισχύοντες, η πρόταση καθαρίζεται.
function applyProjectEdit(p, fields, ts) {
  const when = Number(ts) || Date.now();
  const cost = Number(fields.cost), perPerson = Number(fields.perPerson);
  const frequency = PROJECT_FREQUENCIES.includes(fields.frequency) ? fields.frequency : p.frequency;
  const termsDiffer = cost !== Number(p.cost) || perPerson !== Number(p.perPerson) ||
    frequency !== p.frequency;
  let termsProposed = false;
  if (termsDiffer && projectTermsLocked(p)) {
    p.proposedChange = { cost, perPerson, frequency, ts: when };
    termsProposed = true;
  } else {
    p.cost = cost; p.perPerson = perPerson; p.frequency = frequency;
    delete p.proposedChange;
  }
  p.title = String(fields.title || p.title);
  p.desc = String(fields.desc || "—");
  p.proof = String(fields.proof || "");
  if (Array.isArray(fields.attachments)) p.attachments = sanitizeAttachments(fields.attachments);
  p.editedAt = when;
  const given = Math.floor(Number(fields.editCount) || 0);
  p.editCount = given > (Number(p.editCount) || 0) ? given : (Number(p.editCount) || 0) + 1;
  return { termsProposed };
}
// Συνημμένα από ledger είναι μόνο μεταδεδομένα: κράτα το τοπικό dataUrl ίδιου id.
function mergeAttachmentMeta(existing, metaList) {
  const byId = new Map(sanitizeAttachments(existing).map((a) => [a.id, a]));
  return sanitizeAttachments(metaList).map((a) => {
    const local = byId.get(a.id);
    return local && local.dataUrl && !a.dataUrl ? { ...a, dataUrl: local.dataUrl } : a;
  });
}
// Συνημμένα έργου στην κάρτα/λεπτομέρεια: thumbnails εικόνων, λίστα PDF με άνοιγμα/λήψη.
function attachmentsHtml(p, detail) {
  const items = sanitizeAttachments(p && p.attachments);
  if (!items.length) return "";
  const images = items.filter((a) => a.type === "image");
  const pdfs = items.filter((a) => a.type === "pdf");
  const imgHtml = images.length ? `<div class="attachment-images${detail ? " detail" : ""}">` +
    images.map((a) => a.dataUrl
      ? `<a class="attachment-thumb" href="${esc(a.dataUrl)}" target="_blank" rel="noopener" title="${esc(a.name)}"><img src="${esc(a.dataUrl)}" alt="${esc(a.name)}" loading="lazy"></a>`
      : `<span class="attachment-thumb attachment-missing" title="${esc(a.name)}">🖼<span>${esc(a.name)}</span></span>`).join("") + "</div>" : "";
  const pdfHtml = pdfs.length ? `<div class="attachment-files">` + pdfs.map((a) => `
    <div class="attachment-file">
      <span class="attachment-file-ico" aria-hidden="true">📄</span>
      <span class="attachment-file-meta"><b>${esc(a.name)}</b><br><span class="small">PDF · ${fmtBytes(a.size)}</span></span>
      ${a.dataUrl
        ? `<span class="attachment-file-actions"><a class="btn secondary small-btn" href="${esc(a.dataUrl)}" target="_blank" rel="noopener">Άνοιγμα</a><a class="btn secondary small-btn" href="${esc(a.dataUrl)}" download="${esc(a.name)}">Λήψη</a></span>`
        : '<span class="small">Το αρχείο είναι στη συσκευή του προτείνοντα</span>'}
    </div>`).join("") + "</div>" : "";
  return `<div class="project-attachments">
    <p class="small attachment-title">📎 Απαραίτητα στοιχεία / συνημμένα (${items.length})</p>
    ${imgHtml}${pdfHtml}</div>`;
}
function stagedAttachmentsHtml(itemsArg, removeAttr) {
  const items = itemsArg || ui.projectAttachments || [];
  const attr = removeAttr || "data-remove-staged";
  if (!items.length) return "";
  return `<div class="staged-attachments">` + items.map((a, i) => `
    <div class="attachment-file">
      ${a.type === "image" && a.dataUrl
        ? `<img class="staged-thumb" src="${esc(a.dataUrl)}" alt="${esc(a.name)}">`
        : '<span class="attachment-file-ico" aria-hidden="true">📄</span>'}
      <span class="attachment-file-meta"><b>${esc(a.name)}</b><br>
      <span class="small">${a.type === "pdf" ? "PDF" : "Φωτογραφία"} · ${fmtBytes(a.size)}</span></span>
      <button type="button" class="btn red small-btn" ${attr}="${i}">Αφαίρεση</button>
    </div>`).join("") +
    `<p class="small">Σύνολο συνημμένων: ${fmtBytes(attachmentsTotalBytes(items))} / ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)}</p></div>`;
}

// ---------------- Αναφορές χρηστών (@username) στα σχόλια ----------------
function parseMentionUsernames(text, accounts) {
  const known = new Set((accounts || S.accounts || []).map((a) => normUsername(a.username)));
  const out = [];
  const re = /(^|[^\w@])@([a-z0-9._-]{3,30})/gi;
  let m;
  while ((m = re.exec(String(text || ""))) !== null) {
    const u = normUsername(m[2]).replace(/[._-]+$/, "");
    if (u && known.has(u) && !out.includes(u)) out.push(u);
  }
  return out;
}
function mentionSuggestions(query) {
  const q = String(query || "").trim().toLowerCase();
  const me = S.user && S.user.username;
  return (S.accounts || [])
    .filter((a) => a.username !== me)
    .filter((a) => !q || a.username.includes(q) ||
      (canSeeRealName(a.username) && String(a.name || "").toLowerCase().includes(q)))
    .sort((a, b) => {
      const rank = (x) => x.username.startsWith(q) ? 0 : 1;
      return rank(a) - rank(b) || a.username.localeCompare(b.username);
    })
    .slice(0, 6);
}
// Κείμενο σχολίου με highlighted, κλικαριστά @username (μόνο γνωστοί χρήστες).
function renderCommentText(c) {
  const mentions = new Set((c.mentions && c.mentions.length)
    ? c.mentions : parseMentionUsernames(c.text));
  return esc(c.text).replace(/(^|[^\w@])@([a-z0-9._-]{3,30})/gi, (whole, pre, raw) => {
    const u = normUsername(raw).replace(/[._-]+$/, "");
    if (!mentions.has(u) || !accountByUsername(u)) return whole;
    const suffix = raw.slice(u.length);
    return `${pre}<button type="button" class="mention-chip" data-mention-user="${esc(u)}" title="Άνοιγμα πολίτη @${esc(u)}">@${esc(u)}</button>${esc(suffix)}`;
  });
}
function notifyMentions(comment) {
  S.notifications = S.notifications || [];
  (comment.mentions || []).forEach((u) => {
    if (u === comment.authorUsername) return;
    if (S.notifications.some((n) => n.commentId === comment.id && n.toUser === u)) return;
    S.notifications.unshift({ id: uid(), toUser: u, commentId: comment.id,
      goalId: comment.goalId, projectId: comment.projectId || null,
      fromUser: comment.authorUsername, fromName: comment.authorName,
      text: comment.text, ts: comment.ts, read: false });
  });
}
function myNotifications() {
  if (!S.user) return [];
  return (S.notifications || []).filter((n) => n.toUser === S.user.username)
    .sort((a, b) => b.ts - a.ts);
}
function unreadMentionCount() {
  return myNotifications().filter((n) => !n.read).length;
}
function bindMentionLinks() {
  document.querySelectorAll("[data-mention-user]").forEach((el) => {
    el.onclick = (e) => {
      e.stopPropagation();
      const u = el.getAttribute("data-mention-user");
      if (S.user && u === S.user.username) { ui.tab = "profile"; ui.goalId = null; ui.projectId = null; }
      else { ui.tab = "messages"; ui.chatWith = u; ui.goalId = null; ui.projectId = null; }
      render(); window.scrollTo(0, 0);
    };
  });
}
// Autocomplete: γράφοντας @ εμφανίζονται προτάσεις χρηστών για επιλογή.
function bindMentionAutocomplete(box) {
  if (!box || box.dataset.mentionBound) return;
  box.dataset.mentionBound = "1";
  const wrap = box.closest(".mention-wrap") || box.parentElement;
  if (!wrap) return;
  let menu = wrap.querySelector(".mention-menu");
  if (!menu) {
    menu = document.createElement("div");
    menu.className = "mention-menu"; menu.hidden = true;
    menu.setAttribute("role", "listbox");
    wrap.appendChild(menu);
  }
  let items = [], active = 0, tokenStart = -1;
  const close = () => { menu.hidden = true; menu.innerHTML = ""; items = []; tokenStart = -1; };
  const paint = () => {
    menu.innerHTML = items.map((a, i) => `
      <button type="button" class="mention-item ${i === active ? "active" : ""}"
        data-mention-pick="${esc(a.username)}" role="option" aria-selected="${i === active}">
        ${personAvatarHtml(a.username, a.name, "mention-avatar")}
        <span><b>${esc(personDisplayName(a.username, a.name))}</b><br><span class="small">Δήμος ${esc(a.municipality || "—")}</span></span>
      </button>`).join("");
    menu.hidden = !items.length;
    menu.querySelectorAll("[data-mention-pick]").forEach((el) => {
      el.onmousedown = (e) => { e.preventDefault(); pick(el.getAttribute("data-mention-pick")); };
    });
  };
  const pick = (username) => {
    if (tokenStart < 0) return close();
    const caret = box.selectionStart == null ? box.value.length : box.selectionStart;
    const before = box.value.slice(0, tokenStart);
    const after = box.value.slice(caret);
    const inserted = "@" + username + " ";
    box.value = before + inserted + after;
    const pos = before.length + inserted.length;
    close(); box.focus();
    try { box.setSelectionRange(pos, pos); } catch (e) {}
    box.dispatchEvent(new Event("input", { bubbles: true }));
  };
  const update = () => {
    const caret = box.selectionStart == null ? box.value.length : box.selectionStart;
    const upto = box.value.slice(0, caret);
    const m = upto.match(/(^|\s)@([a-z0-9._-]*)$/i);
    if (!m) return close();
    tokenStart = caret - m[2].length - 1;
    items = mentionSuggestions(m[2]);
    active = 0;
    if (!items.length) return close();
    paint();
  };
  box.addEventListener("input", update);
  box.addEventListener("click", update);
  box.addEventListener("keydown", (e) => {
    if (menu.hidden || !items.length) return;
    if (e.key === "ArrowDown") { e.preventDefault(); active = (active + 1) % items.length; paint(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); active = (active - 1 + items.length) % items.length; paint(); }
    else if (e.key === "Enter" || e.key === "Tab") { e.preventDefault(); pick(items[active].username); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
  });
  box.addEventListener("blur", () => setTimeout(close, 150));
}
function fmt(n) { return Math.round(n).toLocaleString("el-GR"); }
function fmtPct(p) {
  if (p === 0) return "0%";
  if (p < 0.01) return p.toFixed(4).replace(".", ",") + "%";
  if (p < 1) return p.toFixed(2).replace(".", ",") + "%";
  return p.toFixed(1).replace(".", ",") + "%";
}
function toast(msg) {
  const t = document.getElementById("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast._h);
  toast._h = setTimeout(() => { t.hidden = true; }, 3400);
}
function isModerator() {
  if (!S.user) return false;
  return MODERATOR_USERNAMES.includes(normUsername(S.user.username)) ||
    MODERATOR_NAMES.includes(String(S.user.name || "").trim().toLowerCase());
}
function connectedCount() { return (S.connections || []).length; }

// ---------------- Local-first ledger & sync (Open Agora v2) ----------------
let syncState = { busy: false, error: "", lastOk: 0 };
function ledgerStatus() {
  return window.CCLedger ? CCLedger.status()
    : { serverUrl: "", pending: 0, total: 0, online: navigator.onLine !== false };
}
function syncLabel() {
  const st = ledgerStatus();
  if (!st.serverUrl) return "📱 Τοπικά σε αυτή τη συσκευή" +
    (st.pending ? ` · ${st.pending} υπογεγραμμένες εγγραφές περιμένουν server` : "");
  if (!st.online) return `🔴 Offline · ${st.pending} εγγραφές περιμένουν`;
  if (syncState.busy) return "🔄 Συγχρονισμός…";
  if (syncState.error) return `⚠ Sync: ${syncState.error} · ${st.pending} περιμένουν`;
  return st.pending ? `🟡 ${st.pending} εγγραφές περιμένουν sync`
    : "🟢 Συγχρονισμένο με τον κοινό server";
}
// Υπογράφει την ενέργεια στο τοπικό ledger και προσπαθεί sync. Ποτέ δεν μπλοκάρει το UI.
function recordAction(type, payload) {
  if (!S.user || !window.CCLedger) return;
  CCLedger.record(S.user.username, type, payload)
    .then(() => { renderHeader(); return syncNow(); })
    .catch(() => { /* χωρίς WebCrypto η εφαρμογή συνεχίζει τοπικά */ });
}
function ensureMyKeys() {
  if (!S.user || !window.CCLedger) return Promise.resolve(null);
  return CCLedger.ensureKeys(S.user.username).then((keys) => {
    S.user.publicKey = keys.publicKeyJwk;
    const a = accountByUsername(S.user.username);
    if (a) a.publicKey = keys.publicKeyJwk;
    save();
    return keys;
  }).catch(() => null);
}
// Εφαρμογή επαληθευμένης εγγραφής από άλλον πολίτη στην τοπική εικόνα.
function applyRemoteRecord(rec) {
  const pl = rec.payload || {};
  const author = normUsername(rec.author);
  if (rec.type === "identity" || rec.type === "connection") {
    const a = ensureAccount({ username: author, name: pl.name || author,
      municipality: pl.municipality || "Αθηναίων", connected: !!pl.connected,
      photo: typeof pl.photo === "string" ? pl.photo : undefined });
    if (a && rec.authorPublicKey) a.publicKey = rec.authorPublicKey;
    if (rec.type === "connection") {
      if (pl.connected) upsertConnection({ username: author, name: pl.name || author, municipality: pl.municipality || "Αθηναίων" });
      else removeConnection(author);
    }
  } else if (rec.type === "goal" && pl.id && !S.goals.some((g) => g.id === pl.id)) {
    S.goals.push({ id: pl.id, title: String(pl.title || ""), desc: String(pl.desc || "—"),
      supporters: [author], createdBy: author, ts: rec.timestamp });
  } else if (rec.type === "goal_support") {
    const g = S.goals.find((x) => x.id === pl.goalId);
    if (g) {
      g.supporters = g.supporters.filter((u) => u !== author);
      if (pl.supporting) g.supporters.push(author);
    }
  } else if (rec.type === "project" && pl.id && !S.projects.some((x) => x.id === pl.id)) {
    S.projects.unshift({ id: pl.id, goalId: pl.goalId, title: String(pl.title || ""),
      desc: String(pl.desc || "—"), proof: String(pl.proof || ""), cost: Number(pl.cost) || 0,
      perPerson: Number(pl.perPerson) || 1, frequency: String(pl.frequency || "εφάπαξ"),
      agree: [author], disagree: [], createdBy: author, ts: rec.timestamp,
      // Τα ίδια τα αρχεία μένουν τοπικά (dataURL)· στο ledger ταξιδεύουν μόνο μεταδεδομένα.
      attachments: sanitizeAttachments(Array.isArray(pl.attachments) ? pl.attachments : []) });
  } else if (rec.type === "project_edit") {
    // Επεξεργασία δεκτή ΜΟΝΟ από τον προτείνοντα/ιδιοκτήτη — moderator και
    // τρίτοι αγνοούνται, ακόμα κι αν ο server δέχτηκε την εγγραφή.
    const pr = S.projects.find((x) => x.id === (pl.projectId || pl.id));
    if (!pr || !pr.createdBy || pr.createdBy === "system" ||
        author !== normUsername(pr.createdBy)) return;
    const editedAt = Number(pl.editedAt) || Number(rec.timestamp) || Date.now();
    // Ίδια/παλιότερη επεξεργασία (replay): μην ξαναμετράς editCount.
    if (pr.editedAt && editedAt <= pr.editedAt &&
        (Math.floor(Number(pl.editCount) || 0) <= (Number(pr.editCount) || 0))) return;
    const title = String(pl.title || "").trim();
    const cost = Number(pl.cost), perPerson = Number(pl.perPerson);
    if (!title || !(cost > 0) || !(perPerson > 0)) return;
    applyProjectEdit(pr, { title, desc: String(pl.desc || "—"), proof: String(pl.proof || ""),
      cost, perPerson,
      frequency: PROJECT_FREQUENCIES.includes(pl.frequency) ? pl.frequency : pr.frequency,
      editCount: pl.editCount,
      // Μόνο μεταδεδομένα ταξιδεύουν· τοπικά dataUrl ίδιων id διατηρούνται.
      attachments: Array.isArray(pl.attachments)
        ? mergeAttachmentMeta(pr.attachments, pl.attachments) : undefined }, editedAt);
  } else if (rec.type === "project_vote") {
    const pr = S.projects.find((x) => x.id === pl.projectId);
    if (pr && (pl.vote === "agree" || pl.vote === "disagree")) {
      pr.agree = pr.agree.filter((u) => u !== author);
      pr.disagree = pr.disagree.filter((u) => u !== author);
      pr[pl.vote].push(author);
    }
  } else if (rec.type === "announcement") {
    // Ανακοινώσεις μόνο από moderator — ακόμα κι αν ο server τις δεχόταν.
    if (!MODERATOR_USERNAMES.includes(author)) return;
    if (pl.id && !S.announcements.some((a) => a.id === pl.id))
      S.announcements.unshift({ id: pl.id, title: String(pl.title || ""), text: String(pl.text || ""),
        authorName: String(pl.authorName || author), authorUsername: author, ts: rec.timestamp });
  } else if (rec.type === "vouch_request" || rec.type === "vouch_confirm") {
    const from = ensureAccount({ username: author, name: pl.fromName || author });
    const target = ensureAccount({ username: normUsername(pl.targetUsername || ""), name: pl.targetName || pl.targetUsername });
    if (from && target && from.username !== target.username) {
      requestVouch(from, target);
      if (rec.type === "vouch_confirm") {
        const v = (target.vouches || []).find((x) => x.byUser === author);
        if (v) v.status = "confirmed";
      }
    }
  } else if (rec.type === "comment" && pl.id && pl.goalId && String(pl.text || "").trim() &&
             !S.comments.some((x) => x.id === pl.id)) {
    const comment = { id: pl.id, goalId: pl.goalId,
      projectId: pl.projectId ? String(pl.projectId) : null,
      text: String(pl.text), authorName: String(pl.authorName || author),
      authorUsername: author,
      mentions: [...new Set((Array.isArray(pl.mentions) ? pl.mentions : [])
        .map((u) => normUsername(u)).filter(Boolean))],
      ts: rec.timestamp };
    if (!comment.mentions.length) comment.mentions = parseMentionUsernames(comment.text);
    S.comments.push(comment);
    S.comments.sort((a, b) => a.ts - b.ts);
    notifyMentions(comment); // αν αναφέρθηκες, βλέπεις ειδοποίηση + badge
  } else if (rec.type === "candidacy" && (pl.role === "guardian" || pl.role === "coordinator")) {
    const a = ensureAccount({ username: author, name: pl.name || author,
      municipality: pl.municipality || "Αθηναίων",
      photo: typeof pl.photo === "string" ? pl.photo : undefined,
      skills: Array.isArray(pl.skills) ? pl.skills.map(String).slice(0, 30) : undefined,
      degrees: Array.isArray(pl.degreeNames) ? pl.degreeNames.map((n) => ({ name: String(n), size: 0 })) : undefined });
    if (a) {
      const on = !!pl.candidate;
      if (pl.role === "guardian") { a.guardianCandidate = on; a.guardianVolunteer = on; a.guardianCandidateTs = on ? rec.timestamp : 0; }
      else { a.coordinatorCandidate = on; a.coordinatorCandidateTs = on ? rec.timestamp : 0; }
      if (S.user && S.user.username === author) {
        S.user.guardianCandidate = a.guardianCandidate; S.user.guardianVolunteer = a.guardianCandidate;
        S.user.coordinatorCandidate = a.coordinatorCandidate;
      }
    }
  } else if (rec.type === "deliberation" && pl.id && pl.projectId && String(pl.text || "").trim() &&
             !S.deliberations.some((x) => x.id === pl.id)) {
    S.deliberations.push({ id: pl.id, projectId: pl.projectId, text: String(pl.text),
      authorName: String(pl.authorName || author), authorUsername: author, ts: rec.timestamp });
    S.deliberations.sort((a, b) => a.ts - b.ts);
  } else if (rec.type === "profile_photo") {
    const a = ensureAccount({ username: author, name: pl.name || author,
      photo: typeof pl.photo === "string" ? pl.photo : "" });
    if (a && S.user && S.user.username === author) S.user.photo = a.photo;
  }
  // Παλιές εγγραφές type "school" αγνοούνται: δεν είναι σχολεία, είναι σχόλια.
}
async function syncNow(manual) {
  if (!window.CCLedger || syncState.busy) return;
  const st = ledgerStatus();
  if (!st.serverUrl) { if (manual) toast("Όρισε πρώτα διεύθυνση κοινού server."); return; }
  if (!st.online) { if (manual) toast("Offline — οι εγγραφές θα φύγουν όταν επανέλθει το internet."); renderHeader(); return; }
  syncState.busy = true; syncState.error = ""; renderHeader();
  try {
    const r = await CCLedger.sync();
    (r.received || []).forEach(applyRemoteRecord);
    syncState.lastOk = Date.now();
    if (r.received && r.received.length) { save(); render(); }
    else renderHeader();
    if (manual) toast(`Sync ολοκληρώθηκε: στάλθηκαν ${r.sent}, ήρθαν ${(r.received || []).length} νέες εγγραφές.`);
  } catch (e) {
    syncState.error = "ο server δεν απάντησε";
    if (manual) toast("Ο κοινός server δεν απάντησε. Τα δεδομένα σου είναι ασφαλή στο κινητό.");
    renderHeader();
  } finally { syncState.busy = false; renderHeader(); }
}
window.addEventListener("online", () => syncNow());
window.addEventListener("offline", () => renderHeader());
function municipalityStats() {
  const byName = {};
  (S.connections || []).forEach((c) => { byName[c.municipality] = (byName[c.municipality] || 0) + 1; });
  return MUNICIPALITIES.map(([name, pop, lat, lon]) => {
    const denom = Math.round(pop * AGE_FACTOR);
    const connected = byName[name] || 0;
    return { name, pop, lat, lon, denom, connected, pct: denom ? connected / denom * 100 : 0,
             guardians: Math.ceil(denom / 100) };
  });
}
function projectCovered(p) { return p.agree.length * p.perPerson; }
function projectActive(p) { return projectCovered(p) >= p.cost; }
function guardiansNeeded(totalEuros) { return Math.max(1, Math.ceil(totalEuros / 100)); }

// ---------------- Σύνδεση ----------------
function setUser(u) {
  S.user = u;
  if (u.connected) upsertConnection(u);
  save(); render();
}
function upsertConnection(u) {
  const i = S.connections.findIndex((c) => c.username === u.username);
  const rec = { username: u.username, name: u.name, municipality: u.municipality, ts: Date.now() };
  if (i >= 0) S.connections[i] = rec; else S.connections.push(rec);
}
function removeConnection(username) {
  S.connections = S.connections.filter((c) => c.username !== username);
}
function municipalityOptions(selected) {
  return MUNICIPALITIES.map(([name]) =>
    `<option value="${esc(name)}" ${name === selected ? "selected" : ""}>Δήμος ${esc(name)}</option>`).join("");
}
// «Να με θυμάσαι»: με rememberMe μένεις συνδεδεμένος/η σε αυτή τη συσκευή.
// Χωρίς αυτό, η σύνδεση ζει μόνο όσο η καρτέλα/εφαρμογή (sessionStorage marker):
// σε νέα εκκίνηση χωρίς marker γίνεται αποσύνδεση. Ο κωδικός ΔΕΝ αποθηκεύεται
// ποτέ σε καθαρή μορφή από την εφαρμογή — μόνο τοπικό hash για έλεγχο.
function markSessionActive() {
  try { sessionStorage.setItem(SESSION_KEY, "1"); } catch (e) {}
}
function clearSessionMarker() {
  try { sessionStorage.removeItem(SESSION_KEY); } catch (e) {}
}
function sessionMarkerActive() {
  try { return sessionStorage.getItem(SESSION_KEY) === "1"; } catch (e) { return false; }
}
function enforceRememberMe() {
  if (S.user && S.rememberMe === false && !sessionMarkerActive()) {
    S.user = null;
    save();
  }
}
function authCard() {
  if (S.user) return "";
  // Πραγματική <form> με name/autocomplete, ώστε το Chrome/Android να μπορεί
  // να προτείνει αποθήκευση κωδικού (password manager του browser).
  return `
  <section class="card">
    <h2>Σύνδεση</h2>
    <p class="muted">Μόνο <b>πραγματικό όνομα, username και κωδικός</b> — χωρίς email. Η σύνδεση είναι <b>χωρίς πληρωμή</b>. Το <b>@username</b> και η φωτογραφία σου φαίνονται σε όλους· το πραγματικό σου όνομα μόνο στον επιβεβαιωμένο κύκλο σου.</p>
    <form id="loginForm" method="post" action="#" autocomplete="on">
    <label for="loginName">Πραγματικό όνομα</label>
    <input id="loginName" name="name" type="text" autocomplete="name" placeholder="Το δικό σου όνομα, όπως σε ξέρουν">
    <label for="loginUsername">Username</label>
    <input id="loginUsername" name="username" type="text" autocomplete="username" autocapitalize="none" placeholder="π.χ. catscene13">
    <label for="loginPassword">Κωδικός</label>
    <input id="loginPassword" name="password" type="password" autocomplete="current-password" placeholder="Ο κωδικός σου">
    <label class="remember-row" for="loginRemember">
      <input id="loginRemember" name="remember" type="checkbox" checked>
      <span><b>Να με θυμάσαι / Μείνε συνδεδεμένος σε αυτή τη συσκευή</b><br>
      <span class="small">Αν το αφήσεις τσεκαρισμένο, μένεις συνδεδεμένος/η σε αυτή τη συσκευή. Αν το ξετσεκάρεις, θα αποσυνδεθείς όταν κλείσει η εφαρμογή/καρτέλα.</span></span>
    </label>
    <p class="small">🔐 Το Chrome/Android μπορεί να σου προτείνει να <b>αποθηκεύσει τον κωδικό</b> στον διαχειριστή κωδικών του browser — δέξου το για να συμπληρώνεται αυτόματα την επόμενη φορά. Η εφαρμογή <b>δεν αποθηκεύει ποτέ τον κωδικό σου σε καθαρή μορφή</b>, μόνο ένα τοπικό hash για έλεγχο σε αυτή τη συσκευή.</p>
    <label for="loginKnows">Ποιους ξέρεις στην πλατφόρμα; (δίχτυ ασφαλείας)</label>
    <textarea id="loginKnows" name="knows" rows="2" placeholder="Ονόματα, ένα σε κάθε γραμμή ή με κόμμα"></textarea>
    <p class="small">🕸 Δίχτυ ασφαλείας: δηλώνεις ποιους ξέρεις, εκείνοι επιβεβαιώνουν. Έτσι οι ψεύτικες ταυτότητες μένουν απομονωμένες.</p>
    <label for="loginMuni">Δήμος κατοικίας</label>
    <select id="loginMuni" name="municipality">${municipalityOptions("Αθηναίων")}</select>
    <button class="btn" id="loginBtn" type="submit">Δημιουργία λογαριασμού / Σύνδεση</button>
    </form>
    <p class="small">Local-first: ο λογαριασμός και το ιδιωτικό σου κλειδί μένουν σε αυτή τη συσκευή· οι ενέργειές σου υπογράφονται και συγχρονίζονται μόνο αν ορίσεις κοινό server. Ξέχασες τον κωδικό; Φτιάξε νέο λογαριασμό και ανάκτησε το ιστορικό σου με 5 επιβεβαιώσεις από τον κύκλο σου — το παλιό account διαγράφεται μετά την ανάκτηση.</p>
  </section>`;
}
function bindAuth() {
  const form = document.getElementById("loginForm");
  if (!form) return;
  form.onsubmit = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    const name = document.getElementById("loginName").value.trim();
    const username = normUsername(document.getElementById("loginUsername").value);
    const password = document.getElementById("loginPassword").value;
    const municipality = document.getElementById("loginMuni").value;
    if (!name) return toast("Βάλε το πραγματικό σου όνομα.");
    if (!/^[a-z0-9._-]{3,30}$/.test(username)) return toast("Username: 3-30 χαρακτήρες, λατινικά γράμματα, αριθμοί, . _ -");
    if (!password || password.length < 4) return toast("Βάλε κωδικό τουλάχιστον 4 χαρακτήρων.");
    const hash = passHash(username, password);
    const existing = accountByUsername(username);
    if (existing && existing.passHash && existing.passHash !== hash)
      return toast("Λάθος κωδικός για αυτό το username. Αν τον ξέχασες, φτιάξε νέο λογαριασμό και ανάκτησε το ιστορικό με 5 επιβεβαιώσεις από τον κύκλο σου.");
    const knowsNames = document.getElementById("loginKnows").value
      .split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
    const rememberEl = document.getElementById("loginRemember");
    S.rememberMe = rememberEl ? !!rememberEl.checked : true;
    // Credential για τον password manager του browser (Chrome/Android):
    // φτιάχνεται από την ίδια τη φόρμα πριν φύγει από το DOM, αποθηκεύεται
    // μόνο μετά από επιτυχή σύνδεση. Ο κωδικός δεν κρατιέται πουθενά αλλού.
    let passwordCredential = null;
    try {
      if (window.PasswordCredential && navigator.credentials && navigator.credentials.store)
        passwordCredential = new PasswordCredential(form);
    } catch (err) { passwordCredential = null; }
    const wasExisting = !!existing;
    setUser({ name, username, passHash: hash, municipality, knowsNames,
              connected: !!(existing && existing.connected),
              skills: existing ? existing.skills : [], degrees: existing ? existing.degrees : [],
              guardianVolunteer: !!(existing && (existing.guardianVolunteer || existing.guardianCandidate)),
              guardianCandidate: !!(existing && (existing.guardianCandidate || existing.guardianVolunteer)),
              guardianCandidateTs: existing ? existing.guardianCandidateTs || 0 : 0,
              coordinatorCandidate: !!(existing && existing.coordinatorCandidate),
              coordinatorCandidateTs: existing ? existing.coordinatorCandidateTs || 0 : 0,
              photo: existing ? existing.photo || "" : "" });
    markSessionActive();
    if (passwordCredential) {
      try {
        const stored = navigator.credentials.store(passwordCredential);
        if (stored && stored.catch) stored.catch(() => {});
      } catch (err) { /* ο browser μπορεί να μην υποστηρίζει/να αρνηθεί */ }
    }
    ensureMyKeys().then(() => {
      if (!wasExisting) recordAction("identity", { name, username, municipality, photo: S.user.photo || "" });
      else syncNow();
    });
    toast(existing ? "Καλώς ήρθες ξανά, " + name + "!" : "Καλώς ήρθες, " + name + "!");
  };
}


// ---------------- Υποψηφιότητες & πυραμίδα διαβούλευσης ----------------
// Φύλακας: 1 ανά 100, έως 100€. Coordinator: βάσει αξιοπιστίας/ικανότητας.
// Οι coordinators προκύπτουν πριν από κάθε εκτέλεση έργου, με ομάδες των 10
// που εκλέγουν 1-2 εκπροσώπους, ξανά ομάδες των 10, μέχρι τελικούς 10-20.
function candidates(role) {
  const key = role === "guardian" ? "guardianCandidate" : "coordinatorCandidate";
  const tsKey = key + "Ts";
  return (S.accounts || []).filter((a) => a[key])
    .sort((a, b) => (a[tsKey] || 0) - (b[tsKey] || 0));
}
function isCandidate(role, username) {
  const a = accountByUsername(username || (S.user && S.user.username));
  if (!a) return false;
  return role === "guardian" ? !!(a.guardianCandidate || a.guardianVolunteer) : !!a.coordinatorCandidate;
}
function toggleCandidacy(role) {
  if (!S.user) { toast("Συνδέσου πρώτα για αίτημα υποψηφιότητας."); goSignIn(); return; }
  const me = S.user;
  const acc = ensureAccount(me);
  const on = !isCandidate(role, me.username);
  const ts = on ? Date.now() : 0;
  if (role === "guardian") {
    acc.guardianCandidate = on; acc.guardianVolunteer = on; acc.guardianCandidateTs = ts;
    me.guardianCandidate = on; me.guardianVolunteer = on; me.guardianCandidateTs = ts;
  } else {
    acc.coordinatorCandidate = on; acc.coordinatorCandidateTs = ts;
    me.coordinatorCandidate = on; me.coordinatorCandidateTs = ts;
  }
  save(); render();
  recordAction("candidacy", { role, candidate: on, name: me.name, municipality: me.municipality,
    skills: me.skills || [], degreeNames: (me.degrees || []).map((d) => d.name) });
  const label = role === "guardian" ? "φύλακας" : "coordinator";
  toast(on ? `Το αίτημα υποψηφιότητάς σου για ${label} καταγράφηκε και υπογράφηκε.`
           : `Απέσυρες την υποψηφιότητά σου για ${label}.`);
}
function bindCandidacyButtons() {
  document.querySelectorAll("[data-candidacy]").forEach((el) => {
    el.onclick = () => toggleCandidacy(el.getAttribute("data-candidacy"));
  });
  document.querySelectorAll("[data-open-coordinators]").forEach((el) => {
    el.onclick = () => { ui.tab = "coordinators"; ui.goalId = null; render(); window.scrollTo(0, 0); };
  });
}
function candidateItem(a, role) {
  const skills = (a.skills || []).map((s) => `<span class="chip">${esc(s)}</span>`).join("");
  const degrees = (a.degrees || []).map((d) => `<span class="chip">🎓 ${esc(d.name)}</span>`).join("");
  const ts = role === "guardian" ? a.guardianCandidateTs : a.coordinatorCandidateTs;
  const mine = S.user && S.user.username === a.username;
  return `
  <div class="candidate-item">
    <div class="row">${personHtml(a.username, a.name)}${mine ? ' <span class="badge green">Εσύ</span>' : ""}
      <span class="small">Δήμος ${esc(a.municipality || "—")}</span></div>
    <p class="small">${trustBadge(a)}${ts ? ` · υποψήφιος/α από ${esc(fmtDate(ts))}` : ""}</p>
    ${skills || degrees ? `<div class="chip-row">${skills}${degrees}</div>`
      : '<p class="small">Χωρίς δηλωμένες ικανότητες/πτυχία ακόμα.</p>'}
  </div>`;
}
function candidacyRoleBlock(role) {
  const list = candidates(role);
  const mine = S.user && isCandidate(role, S.user.username);
  const isG = role === "guardian";
  return `
  <div class="candidacy-block">
    <div class="row"><h4>${isG ? "🛡 Φύλακας" : "🧭 Coordinator"}</h4>
      <span class="badge ${mine ? "green" : "gray"}">${mine ? "✓ Υποψήφιος/α" : "Δεν έχω δηλώσει"}</span></div>
    <p class="small">${isG
      ? "1 φύλακας ανά 100 ανθρώπους, κρατά έως <b>100€</b> (για μεγαλύτερα ποσά ορίζονται περισσότεροι φύλακες). Η ομάδα διαλέγει ποιον εμπιστεύεται· ο φύλακας μπορεί να είναι το φυσικό κέντρο για τα γερόντια της γειτονιάς."
      : "Μόνο συντονίζει, δεν κρατά χρήματα και δεν έχει βέτο. Προκύπτει πριν από κάθε εκτέλεση έργου μέσα από ομάδες των 10, βάσει <b>αξιοπιστίας και ικανότητας</b> — γι' αυτό πτυχία και ικανότητες του προφίλ φαίνονται στην υποψηφιότητα."}</p>
    ${S.user
      ? `<button type="button" class="btn ${mine ? "secondary" : ""}" data-candidacy="${role}">
           ${mine ? `Απόσυρση υποψηφιότητας για ${isG ? "φύλακας" : "coordinator"}`
                  : `Αίτημα υποψηφιότητας για ${isG ? "φύλακας" : "coordinator"}`}</button>`
      : `<div class="sign-in-callout"><p><b>Για αίτημα υποψηφιότητας χρειάζεται σύνδεση.</b><br>
           Πραγματικό όνομα, username και κωδικός — χωρίς email.</p>
           <button type="button" class="btn" data-signin-btn>Σύνδεση</button></div>`}
    <h5 class="cand-list-title">Υποψήφιοι ${isG ? "φύλακες" : "coordinators"} (${fmt(list.length)})</h5>
    ${list.length ? list.map((a) => candidateItem(a, role)).join("")
      : `<div class="empty"><div class="empty-ico">${isG ? "🛡" : "🧭"}</div>
         <p>Κανένας υποψήφιος ακόμα.<br>Γίνε ο/η πρώτος/η με το κουμπί παραπάνω.</p></div>`}
  </div>`;
}
function candidacyCard() {
  return `
  <section class="card" id="candidacySection">
    <h3>✋ Υποψηφιότητες</h3>
    <p class="muted">Εδώ κάνεις <b>αίτημα υποψηφιότητας για φύλακας</b> και
    <b>αίτημα υποψηφιότητας για coordinator</b>. Κάθε αίτημα υπογράφεται από το κινητό σου.</p>
    ${candidacyRoleBlock("guardian")}
    <hr class="sep">
    ${candidacyRoleBlock("coordinator")}
    <button type="button" class="btn secondary" data-open-coordinators>🧭 Άνοιξε τον χώρο των coordinators</button>
  </section>`;
}
// Πυραμίδα: ομάδες των 10 -> 1 εκπρόσωπος/ομάδα (παράδειγμα) -> ξανά ομάδες
// των 10 -> ... -> τελικοί 10-20. Με 2 εκπροσώπους/ομάδα προστίθεται περίπου
// ένα επίπεδο.
function pyramidLevels(n) {
  const rows = [];
  let current = Math.max(0, Math.round(n));
  let level = 0;
  while (current > 20 && level < 12) {
    const groups = Math.ceil(current / 10);
    rows.push({ level: ++level, people: current, groups, reps: groups });
    current = groups;
  }
  return { rows, final: current };
}
function pyramidHtml(n, title) {
  const { rows, final } = pyramidLevels(n);
  if (!n) return `<p class="small">${esc(title)}: κανένας συνδεδεμένος ακόμα σε αυτή τη συσκευή.</p>`;
  const body = rows.map((r) => `
    <div class="pyr-row">
      <span class="pyr-level">Επίπεδο ${r.level}</span>
      <span>${fmt(r.people)} άτομα → <b>${fmt(r.groups)} ομάδες των 10</b> → ${fmt(r.reps)} εκπρόσωποι</span>
    </div>`).join("");
  return `
  <div class="pyramid">
    <p class="small"><b>${esc(title)}</b> — παράδειγμα με 1 εκπρόσωπο ανά ομάδα
    (η πρώτη ομάδα μπορεί να εκλέξει 1 ή 2, αν χρειαστεί):</p>
    ${body}
    <div class="pyr-row final"><span class="pyr-level">Τελικοί</span>
      <span><b>${fmt(final)} coordinators</b> για τις τελικές σκέψεις πριν την εκτέλεση</span></div>
  </div>`;
}
function viewCoordinators() {
  const coordCandidates = candidates("coordinator");
  const guardianCandidates = candidates("guardian");
  const activeProjects = S.projects.filter(projectActive);
  return `
  <button type="button" class="back-link" id="backFromCoordinators">← Πίσω</button>
  <section class="card">
    <h2>🧭 Χώρος coordinators</h2>
    <p class="muted">Οι coordinators <b>προκύπτουν πριν από κάθε εκτέλεση έργου</b>,
    για τις τελικές σκέψεις και τις απαραίτητες αλλαγές πριν από κάθε έργο.
    Μόνο συντονίζουν: <b>δεν κρατούν χρήματα και δεν έχουν βέτο</b> — έργο που
    κάλυψε το κόστος του από όσους συμφωνούν δεν ακυρώνεται.</p>
    <div class="steps">
      <div class="step"><span class="step-num">1</span><p>Δημιουργούνται <b>ομάδες των 10 ατόμων</b> — όσες ομάδες χρειάζονται. Η πλατφόρμα λέει ποια 10 άτομα είναι μαζί σε κάθε ομάδα.</p></div>
      <div class="step"><span class="step-num">2</span><p>Κάθε ομάδα συζητά ξεχωριστά <b>με όποια πλατφόρμα τη βολεύει</b> και εκλέγει <b>1 ή 2 coordinators/εκπροσώπους</b> (αν χρειαστεί), βάσει αξιοπιστίας και ικανότητας.</p></div>
      <div class="step"><span class="step-num">3</span><p>Οι εκπρόσωποι μαζεύονται ξανά σε <b>ομάδες των 10</b> και εκλέγουν 1 coordinator. Αυτό συνεχίζεται επίπεδο-επίπεδο.</p></div>
      <div class="step"><span class="step-num">4</span><p>Στο τέλος μένουν οι <b>τελικοί 10 με 20 coordinators</b>, που κάνουν τις τελικές σκέψεις και προτείνουν απαραίτητες αλλαγές πριν την εκτέλεση. Δεν είναι μόνιμοι· αξιολογούνται διαρκώς.</p></div>
    </div>
    <p class="small">👂 <b>Moderator:</b> μπορεί να ακούσει/διαβάσει τη συνομιλία των τελικών
    coordinators, αλλά <b>δεν ψηφίζει</b> αν δεν τον έχουν ψηφίσει μέχρι τους τελικούς 10.
    Ο moderator μόνο ανεβάζει ανακοινώσεις και δεν διαγράφει έργα ή στόχους.</p>
  </section>
  <section class="card">
    <h3>🔺 Η πυραμίδα με αριθμούς</h3>
    ${pyramidHtml(DENOMINATOR, "Ελλάδα 15+ (" + fmt(DENOMINATOR) + ")")}
    <hr class="sep">
    ${pyramidHtml(connectedCount(), "Συνδεδεμένοι τώρα σε αυτή τη συσκευή (" + fmt(connectedCount()) + ")")}
    <p class="small">Για Ελλάδα 15+: ${fmt(DENOMINATOR)} → ~${fmt(Math.ceil(DENOMINATOR / 10))} ομάδες των 10
    → ~${fmt(Math.ceil(DENOMINATOR / 100))} → ~${fmt(Math.ceil(DENOMINATOR / 1000))}
    → ~${fmt(Math.ceil(DENOMINATOR / 10000))} → ~${fmt(Math.ceil(DENOMINATOR / 100000))}
    → τελικοί 10-20 coordinators.</p>
  </section>
  ${candidacyCard()}
  <section class="card">
    <h3>🛠 Έργα έτοιμα για εκτέλεση (${fmt(activeProjects.length)})</h3>
    ${activeProjects.length
      ? `<p class="muted">Αυτά τα έργα κάλυψαν το κόστος τους. Άνοιξέ τα για τη
         <b>διαβούλευση coordinators πριν την εκτέλεση</b>:</p>` +
        activeProjects.map((p) => `<div class="list-item"><span><b>${esc(p.title)}</b><br>
          <span class="small">${fmt(projectCovered(p))}€ καλύφθηκαν · ${p.agree.length} συμφωνούν</span></span>
          <button type="button" class="btn secondary small-btn" data-open-project-deliberation="${esc(p.id)}">Διαβούλευση</button></div>`).join("")
      : '<div class="empty"><div class="empty-ico">🛠</div><p>Κανένα έργο δεν έχει καλύψει ακόμα το κόστος του.<br>Μόλις καλυφθεί, εδώ θα ξεκινά η διαβούλευση πριν την εκτέλεση.</p></div>'}
    <p class="small">Υποψήφιοι coordinators: ${fmt(coordCandidates.length)} · Υποψήφιοι φύλακες: ${fmt(guardianCandidates.length)}</p>
  </section>`;
}
function bindCoordinators() {
  bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const back = document.getElementById("backFromCoordinators");
  if (back) back.onclick = () => { ui.tab = "home"; render(); window.scrollTo(0, 0); };
  document.querySelectorAll("[data-open-project-deliberation]").forEach((el) => {
    el.onclick = () => {
      ui.tab = "projects"; ui.projectId = null; ui.goalId = null; render();
      const sec = document.getElementById("deliberation-" + el.getAttribute("data-open-project-deliberation"));
      if (sec) requestAnimationFrame(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
    };
  });
}
function deliberationSection(p) {
  if (!projectActive(p)) return "";
  const notes = (S.deliberations || []).filter((d) => d.projectId === p.id);
  const me = S.user;
  const myRole = me && isCandidate("coordinator", me.username)
    ? ' <span class="badge">Υποψήφιος/α coordinator</span>' : "";
  return `
  <div class="deliberation" id="deliberation-${esc(p.id)}">
    <h4>🧭 Διαβούλευση coordinators πριν την εκτέλεση</h4>
    <p class="small">Το κόστος καλύφθηκε από όσους συμφωνούν. Πριν την εκτέλεση,
    οι coordinators προκύπτουν από <b>ομάδες των 10</b> (${fmt(p.agree.length)} συμφωνούντες
    σε αυτό το έργο) για τελικές σκέψεις και απαραίτητες αλλαγές.
    Η διαβούλευση <b>προτείνει</b> αλλαγές — <b>κανένα βέτο</b>: δεν ακυρώνει το έργο.</p>
    ${pyramidHtml(Math.max(p.agree.length, 1), "Πυραμίδα για τους συμφωνούντες αυτού του έργου")}
    <p class="small">👂 Ο moderator μπορεί να ακούσει/διαβάσει τη συνομιλία των τελικών
    coordinators, αλλά <b>δεν ψηφίζει</b> αν δεν εκλεγεί μέχρι τους τελικούς 10.
    Γι' αυτό εδώ δεν υπάρχει κουμπί ψήφου moderator.</p>
    <div class="deliberation-notes">
    ${notes.length ? notes.map((d) => `
      <div class="comment-item">
        <div class="comment-head">${personHtml(d.authorUsername, d.authorName)}${isCandidate("coordinator", d.authorUsername) ? ' <span class="badge">Υποψήφιος/α coordinator</span>' : ""}
        <span class="small">${esc(fmtDate(d.ts))}</span></div>
        <p class="comment-text">${renderCommentText(d)}</p>
      </div>`).join("")
      : '<p class="small">Καμία τελική σκέψη/αλλαγή ακόμα. Οι ομάδες των 10 συζητούν με όποια πλατφόρμα τις βολεύει· εδώ καταγράφονται οι τελικές σκέψεις.</p>'}
    </div>
    ${me ? `
    <label for="deliberationText-${esc(p.id)}">Τελική σκέψη / απαραίτητη αλλαγή, @${esc(me.username)}${myRole}</label>
    <textarea id="deliberationText-${esc(p.id)}" rows="3" maxlength="1000"
      placeholder="Τι πρέπει να προσέξουμε ή να αλλάξουμε πριν την εκτέλεση;"></textarea>
    <p class="form-error" id="deliberationError-${esc(p.id)}" role="alert" hidden></p>
    <button type="button" class="btn secondary" data-deliberation-btn="${esc(p.id)}">Καταγραφή τελικής σκέψης</button>`
    : `<div class="sign-in-callout"><p><b>Για να συμμετέχεις στη διαβούλευση χρειάζεται σύνδεση.</b><br>
         Πραγματικό όνομα, username και κωδικός — χωρίς email.</p>
         <button type="button" class="btn" data-signin-btn>Σύνδεση</button></div>`}
    <button type="button" class="btn secondary" data-open-coordinators>🧭 Χώρος coordinators & υποψηφιότητες</button>
  </div>`;
}

// ---------------- Αρχική ----------------
function fmtDate(ts) {
  try {
    return new Date(ts).toLocaleString("el-GR",
      { day: "numeric", month: "long", year: "numeric", hour: "2-digit", minute: "2-digit" });
  } catch (e) { return ""; }
}
function announcementsCard() {
  const list = [...(S.announcements || [])].sort((a, b) => b.ts - a.ts);
  if (!list.length && !isModerator()) return ""; // χωρίς θόρυβο όταν δεν υπάρχει ανακοίνωση
  const items = list.length ? list.map((a) => `
    <article class="rule announcement">
      ${a.title ? `<b>${esc(a.title)}</b><br>` : ""}${esc(a.text).replace(/\n/g, "<br>")}
      <div class="small ann-meta">📣 ${personHtml(a.authorUsername, a.authorName, "person-avatar-sm")} (Moderator) · ${esc(fmtDate(a.ts))}</div>
    </article>`).join("")
    : '<div class="empty"><div class="empty-ico">📣</div><p>Καμία ανακοίνωση ακόμα.<br>Όταν ο moderator ανεβάσει μήνυμα, θα εμφανιστεί εδώ για όλους.</p></div>';
  const form = isModerator() ? `
    <label for="announcementTitle">Τίτλος ανακοίνωσης (προαιρετικός)</label>
    <input id="announcementTitle" type="text" placeholder="π.χ. Ξεκινάμε">
    <label for="announcementText">Μήνυμα προς όλους</label>
    <textarea id="announcementText" rows="3" placeholder="Γράψε το μήνυμα που θα εμφανίζεται σε όλους στην Αρχική"></textarea>
    <button class="btn" id="postAnnouncementBtn">📣 Ανάρτηση ανακοίνωσης</button>
    <p class="small">Μόνο ο moderator ανεβάζει ανακοινώσεις. Ο moderator δεν διαγράφει έργα ή στόχους.</p>` : "";
  return `
  <section class="card">
    <h2>📣 Ανακοινώσεις</h2>
    ${items}
    ${form}
  </section>`;
}
function viewHome() {
  const count = connectedCount();
  const pct = count / DENOMINATOR * 100;
  const me = S.user;
  const myMuni = me ? municipalityStats().find((m) => m.name === me.municipality) : null;
  let connectBlock = "";
  if (!me) {
    connectBlock = `<p class="muted">Συνδέσου πρώτα (παρακάτω) και μετά πάτα «Συνδέομαι» για να μετρήσεις.</p>`;
  } else if (!me.connected) {
    connectBlock = `
      <label for="connectMuni">Ο δήμος σου</label>
      <select id="connectMuni">${municipalityOptions(me.municipality)}</select>
      <button class="btn green" id="connectBtn">Συνδέομαι — χωρίς πληρωμή</button>
      <p class="small">Δηλώνεις δέσμευση συντονισμού. Κανένα χρήμα δεν κινείται τώρα· το έργο ξεκινά όταν συνδεθεί το 100%.</p>`;
  } else {
    connectBlock = `
      <p class="muted">✅ Είσαι συνδεδεμένος/η στον Δήμο ${esc(me.municipality)}${myMuni ? ` (${fmtPct(myMuni.pct)} του δήμου)` : ""}. Μοίρασε το QR για να έρθουν οι επόμενοι.</p>
      <button class="btn secondary" id="disconnectBtn">Αποσύνδεση από τον μετρητή</button>`;
  }
  return `
  <section class="card hero">
    <span class="eyebrow"><span class="dot"></span>Ζωντανός μετρητής συντονισμού</span>
    <h2>🇬🇷 Ελλάδα 15+ — πόσοι συνδεθήκαμε;</h2>
    <div class="counter-num">${fmt(count)}</div>
    <div class="counter-of">από ${fmt(DENOMINATOR)} κατοίκους 15+ · <b>${fmtPct(pct)}</b></div>
    <div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.min(100, pct).toFixed(2)}" aria-label="Ποσοστό σύνδεσης Ελλάδας 15+"><div style="width:${Math.min(100, pct)}%"></div></div>
    <div class="hero-stats">
      <div class="hero-stat"><span class="hs-num">${fmt(count)}</span><span class="hs-label">Συνδεδεμένοι</span></div>
      <div class="hero-stat"><span class="hs-num">${fmt(Math.max(0, DENOMINATOR - count))}</span><span class="hs-label">Μένουν για 100%</span></div>
      <div class="hero-stat"><span class="hs-num">${fmt(Math.ceil(DENOMINATOR / 100))}</span><span class="hs-label">Φύλακες συνολικά</span></div>
    </div>
    ${connectBlock}
    <p class="small sync-line">${esc(syncLabel())}</p>
  </section>
  ${announcementsCard()}
  ${authCard()}
  <section class="card">
    <h3>🧭 Φύλακες & coordinators</h3>
    <p class="muted">Αίτημα υποψηφιότητας για <b>φύλακας</b> (1 ανά 100, έως 100€) ή
    <b>coordinator</b> γίνεται στο Προφίλ σου (πάτα το avatar πάνω· οι Ρυθμίσεις είναι μέσα στο Προφίλ). Οι coordinators προκύπτουν πριν
    από κάθε εκτέλεση έργου, από ομάδες των 10 μέχρι τους τελικούς 10-20.</p>
    <p class="small">Υποψήφιοι φύλακες: ${fmt(candidates("guardian").length)} ·
    Υποψήφιοι coordinators: ${fmt(candidates("coordinator").length)}</p>
    <div class="btn-row">
      <button type="button" class="btn secondary" id="homeCandidacyBtn">✋ Υποψηφιότητες</button>
      <button type="button" class="btn" data-open-coordinators>Χώρος coordinators</button>
    </div>
  </section>
  <details class="card fold">
    <summary>Πώς δουλεύει — ο μηχανισμός</summary>
    <div class="steps">
      <div class="step"><span class="step-num">1</span><p><b>Στόχος</b> = η κατεύθυνση (π.χ. εξάλειψη της πείνας). Μαζεύει υποστήριξη, σχόλια πολιτών και ιδέες.</p></div>
      <div class="step"><span class="step-num">2</span><p><b>Έργο</b> = το συγκεκριμένο βήμα με κόστος. Πατάς «Συμφωνώ / Δεν συμφωνώ»· πληρώνουν μόνο όσοι συμφωνούν, όλοι το ίδιο ποσό, και το έργο ενεργοποιείται όταν καλυφθεί το κόστος — χωρίς πλειοψηφία και χωρίς βέτο.</p></div>
      <div class="step"><span class="step-num">3</span><p><b>Ομάδες 100:</b> κάθε ομάδα διαλέγει φύλακα που κρατά μέχρι <b>100€</b>. Για μεγαλύτερα ποσά μπαίνουν περισσότεροι φύλακες — το όριο δεν αλλάζει ποτέ.</p></div>
      <div class="step"><span class="step-num">4</span><p><b>Coordinators</b> (1/1.000 → 1/1.000.000) μόνο συντονίζουν: δεν κρατούν χρήματα και δεν ακυρώνουν έργα. Ιδέες από κάτω, ~10 τελικοί, διαρκώς αξιολογούμενοι.</p></div>
    </div>
    <p class="small">Είμαστε πολίτες, όχι οργάνωση: αυτόνομες οντότητες που λειτουργούν συνεργατικά.
    Τα δεδομένα μένουν στο κινητό σου και υπογράφονται από αυτό· ο κοινός server είναι απλός πίνακας.</p>
  </details>
  <section class="card qr-card" aria-label="Μοίρασε την εφαρμογή με QR">
    <h3>📲 Μοίρασε την εφαρμογή</h3>
    <div class="qr-wrap">
    <p class="muted">Δείξε αυτό το QR — όποιος το σκανάρει ανοίγει την εφαρμογή.</p>
    <div class="qr-frame"><img class="qr-img" src="site-qr.png" width="264" height="264" alt="QR code για το https://catscene13.neocities.org/"></div>
    <div class="url-box" id="appUrl">${SITE_URL}</div>
    <div class="btn-row">
      <button class="btn secondary" id="copyUrlBtn">Αντιγραφή συνδέσμου</button>
      <button class="btn" id="shareBtn">Μοιράσου</button>
    </div>
    </div>
  </section>`;
}
function bindHome() {
  bindAuth(); bindCandidacyButtons();
  const homeCandidacyBtn = document.getElementById("homeCandidacyBtn");
  if (homeCandidacyBtn) homeCandidacyBtn.onclick = () => {
    ui.tab = "profile"; render();
    const sec = document.getElementById("candidacySection");
    if (sec) requestAnimationFrame(() => sec.scrollIntoView({ behavior: "smooth", block: "start" }));
  };
  const postAnnouncementBtn = document.getElementById("postAnnouncementBtn");
  if (postAnnouncementBtn) postAnnouncementBtn.onclick = () => {
    if (!isModerator()) return toast("Μόνο ο moderator ανεβάζει ανακοινώσεις.");
    const title = document.getElementById("announcementTitle").value.trim();
    const text = document.getElementById("announcementText").value.trim();
    if (!text) return toast("Γράψε πρώτα το μήνυμα της ανακοίνωσης.");
    S.announcements = S.announcements || [];
    const ann = { id: uid(), title, text,
      authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
    S.announcements.unshift(ann);
    save(); render();
    recordAction("announcement", { id: ann.id, title, text, authorName: S.user.name });
    toast("Η ανακοίνωση αναρτήθηκε στην Αρχική για όλους. 📣");
  };
  const url = SITE_URL; // σταθερό site, εκτυπωμένο QR — κανένα πεδίο για συμπλήρωση
  const copyBtn = document.getElementById("copyUrlBtn");
  if (copyBtn) copyBtn.onclick = async () => {
    try { await navigator.clipboard.writeText(url); toast("Ο σύνδεσμος αντιγράφηκε."); }
    catch (e) { toast(url); }
  };
  const shareBtn = document.getElementById("shareBtn");
  if (shareBtn) shareBtn.onclick = async () => {
    if (navigator.share) {
      try { await navigator.share({ title: "Collective Coordination", text: "Συνδέσου για το 100% της Ελλάδας — πρώτα ο συντονισμός.", url }); } catch (e) {}
    } else if (copyBtn) copyBtn.onclick();
  };
  const connectBtn = document.getElementById("connectBtn");
  if (connectBtn) connectBtn.onclick = () => {
    S.user.municipality = document.getElementById("connectMuni").value;
    S.user.connected = true;
    upsertConnection(S.user); save(); render();
    recordAction("connection", { name: S.user.name, municipality: S.user.municipality, connected: true });
    toast("Συνδέθηκες! Είσαι μέσα στον μετρητή. 🎉");
  };
  const disconnectBtn = document.getElementById("disconnectBtn");
  if (disconnectBtn) disconnectBtn.onclick = () => {
    S.user.connected = false;
    removeConnection(S.user.username); save(); render();
    recordAction("connection", { name: S.user.name, municipality: S.user.municipality, connected: false });
    toast("Αποσυνδέθηκες από τον μετρητή.");
  };
}


// ---------------- Virality / agreement-prediction ranking ----------------
// Transparent model (no paid promotion, no hidden manipulation): every reel
// shows "why you see this" from its top contributing signals.
// Score(item, user) = sum_i w_i * f_i / sum_i w_i(available), f_i in [0,1]:
//   affinity   .22  token overlap with goals/projects the user supported,
//                    agreed with or commented on (+ own comment on the item)
//   circle     .18  share of the confirmed circle supporting/agreeing/commenting
//   momentum   .14  virality velocity: recent comments (exp decay, tau=7d)
//                    + supporters/agree per day of age, log-normalised
//   popularity .12  log1p(supporters+agree), normalised by the feed maximum
//   discussion .08  recent comment activity, exp decay (tau=14d)
//   locality   .08  share of supporters/agree from the user's own area
//   skills     .06  token overlap of user skills/degrees with item text
//   lowCost    .05  1/(1+perPerson): cheaper per person -> likelier agreement
//                    (goals: mean of their projects; no projects -> neutral .5)
//   freshness  .04  exp(-ageDays/30)
//   explore    .03  UCB-style novelty 1/sqrt(1+n) + deterministic daily hash
//                    jitter, so the feed is not always the same order
// Cold start (new/guest user): affinity/circle/skills/locality are
// unavailable and their weights are dropped + renormalised, so ranking falls
// back to momentum/popularity/discussion/freshness/exploration.
// Already supported/agreed items are multiplied by 0.35 and disagreed
// projects by 0.1, so discovery of new items comes first. Ties break by
// newest first, then id, for a stable deterministic order.
const VIRALITY_WEIGHTS = { affinity: 0.22, circle: 0.18, momentum: 0.14,
  popularity: 0.12, discussion: 0.08, locality: 0.08, skills: 0.06,
  lowCost: 0.05, freshness: 0.04, explore: 0.03 };
const VIRALITY_REASONS = { affinity: "μοιάζει με όσα υποστήριξες", circle: "φίλοι σου το υποστηρίζουν",
  momentum: "ανεβαίνει γρήγορα", popularity: "πολλοί το υποστηρίζουν",
  discussion: "συζητιέται τώρα", locality: "κοντά σου",
  skills: "ταιριάζει στις ικανότητές σου", lowCost: "μικρή συνεισφορά",
  freshness: "φρέσκο", explore: "για να δεις κάτι νέο",
  already: "το υποστηρίζεις ήδη" };
function virTokens(text) {
  return new Set(String(text || "").toLowerCase().normalize("NFD")
    .replace(/[̀-ͯ]/g, "").split(/[^a-zα-ω0-9]+/i)
    .filter((w) => w.length > 2));
}
function virOverlap(a, b) {
  if (!a.size || !b.size) return 0;
  let hit = 0; a.forEach((w) => { if (b.has(w)) hit++; });
  return hit / Math.sqrt(a.size * b.size); // cosine-like, in [0,1]
}
function virHash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
}
function virUserProfile() {
  const me = S.user;
  if (!me) return null;
  const liked = new Set();
  S.goals.forEach((g) => { if (g.supporters.includes(me.username))
    virTokens(g.title + " " + g.desc).forEach((w) => liked.add(w)); });
  S.projects.forEach((p) => { if (p.agree.includes(me.username))
    virTokens(p.title + " " + p.desc).forEach((w) => liked.add(w)); });
  S.comments.forEach((c) => { if (c.authorUsername === me.username) {
    const g = S.goals.find((x) => x.id === c.goalId);
    if (g) virTokens(g.title + " " + g.desc).forEach((w) => liked.add(w)); } });
  const skillTokens = new Set();
  (me.skills || []).concat((me.degrees || []).map((d) => d.name || d))
    .forEach((s) => virTokens(s).forEach((w) => skillTokens.add(w)));
  return { me, liked, skillTokens,
    circle: new Set(confirmedCircle(me.username).map((a) => a.username)),
    area: me.municipality || "" };
}
function virScore(kind, item, prof, maxPop, now) {
  const isGoal = kind === "goal";
  const projects = isGoal ? S.projects.filter((p) => p.goalId === item.id) : [item];
  const comments = S.comments.filter((c) => isGoal
    ? c.goalId === item.id : c.projectId === item.id);
  const backers = isGoal ? item.supporters : item.agree;
  const ageDays = Math.max(0.04, (now - (item.ts || now)) / 86400000);
  const recent = (tau) => comments.reduce((s, c) =>
    s + Math.exp(-Math.max(0, now - c.ts) / (tau * 86400000)), 0);
  const textTokens = virTokens(item.title + " " + item.desc);
  const f = {}, avail = {};
  const set = (k, v, ok) => { f[k] = Math.max(0, Math.min(1, v)); avail[k] = ok !== false; };
  set("popularity", Math.log1p(backers.length +
    (isGoal ? projects.reduce((s, p) => s + p.agree.length, 0) : 0)) / maxPop);
  set("momentum", Math.min(1, (recent(7) + Math.log1p(backers.length / ageDays)) / 3));
  set("discussion", Math.min(1, recent(14) / 3));
  set("freshness", Math.exp(-ageDays / 30));
  const perPerson = isGoal
    ? (projects.length ? projects.reduce((s, p) => s + (p.perPerson || 1), 0) / projects.length : null)
    : (item.perPerson || 1);
  set("lowCost", perPerson == null ? 0.5 : 1 / (1 + perPerson));
  const day = new Date(now).toISOString().slice(0, 10);
  set("explore", 0.6 / Math.sqrt(1 + backers.length + comments.length) +
    0.4 * virHash((prof ? prof.me.username : "guest") + "|" + item.id + "|" + day));
  if (prof) {
    const ownComment = comments.some((c) => c.authorUsername === prof.me.username);
    set("affinity", Math.max(virOverlap(prof.liked, textTokens), ownComment ? 0.8 : 0),
      prof.liked.size > 0 || ownComment);
    const circleHits = new Set();
    backers.concat(comments.map((c) => c.authorUsername))
      .forEach((u) => { if (prof.circle.has(u)) circleHits.add(u); });
    set("circle", prof.circle.size ? circleHits.size / prof.circle.size : 0,
      prof.circle.size > 0);
    const local = backers.filter((u) => { const a = accountByUsername(u);
      return a && prof.area && a.municipality === prof.area; }).length;
    set("locality", backers.length ? local / backers.length : 0,
      !!prof.area && backers.length > 0);
    set("skills", virOverlap(prof.skillTokens, textTokens), prof.skillTokens.size > 0);
  } else {
    ["affinity", "circle", "locality", "skills"].forEach((k) => set(k, 0, false));
  }
  let num = 0, den = 0; const contrib = [];
  Object.keys(VIRALITY_WEIGHTS).forEach((k) => {
    if (!avail[k]) return;
    num += VIRALITY_WEIGHTS[k] * f[k]; den += VIRALITY_WEIGHTS[k];
    contrib.push([k, VIRALITY_WEIGHTS[k] * f[k], f[k]]);
  });
  let score = den ? num / den : 0;
  let already = false;
  if (prof && backers.includes(prof.me.username)) { score *= 0.35; already = true; }
  if (prof && !isGoal && item.disagree.includes(prof.me.username)) score *= 0.1;
  contrib.sort((a, b) => b[1] - a[1]);
  const reasons = contrib.filter((c) => c[2] >= 0.25 && VIRALITY_REASONS[c[0]])
    .slice(0, 3).map((c) => VIRALITY_REASONS[c[0]]);
  if (already) reasons.unshift(VIRALITY_REASONS.already);
  return { item, score, reasons: [...new Set(reasons)].slice(0, 3), features: f };
}
function virRank(kind, items) {
  const now = Date.now();
  const prof = virUserProfile();
  const pops = items.map((it) => Math.log1p((kind === "goal" ? it.supporters : it.agree).length));
  const maxPop = Math.max(1, ...pops);
  return items.map((it) => virScore(kind, it, prof, maxPop, now))
    .sort((a, b) => b.score - a.score || (b.item.ts || 0) - (a.item.ts || 0) ||
      String(a.item.id).localeCompare(String(b.item.id)));
}
function rankedGoals() { return virRank("goal", S.goals); }
function rankedProjects(list) { return virRank("project", list || S.projects); }
function whyHtml(ranked) {
  if (!ranked || !ranked.reasons.length) return "";
  return `<p class="why-line">✨ ${"Γιατί το βλέπεις"}: ${ranked.reasons.map(esc).join(" · ")}</p>`;
}

// ---------------- Στόχοι (reels) ----------------
// Οι στόχοι εμφανίζονται σε κάθετη ροή πλήρους οθόνης, σαν reels:
// ένα reel = ένας στόχος, swipe/scroll-snap ανάμεσα. Κουμπί Σχόλια ->
// ΜΟΝΟ σχόλια κάτω από τον στόχο. Κουμπί Έργα -> ΜΟΝΟ τα έργα του στόχου.
// Κάθε έργο έχει δικό του comment space.
function goalTag(g) {
  return g.id === "g-spread" ? '<span class="badge">1ος στόχος</span>'
    : g.id === "g-hunger" ? '<span class="badge green">1ος κοινωνικός</span>' : "";
}
function openGoal(goalId, view) {
  ui.goalId = goalId;
  ui.projectId = null;
  ui.goalView = view === "comments" ? "comments" : "projects";
  ui.goalFocus = ui.goalView === "comments" ? "comments" : null;
  const i = rankedGoals().findIndex((r) => r.item.id === goalId);
  if (i >= 0) ui.reelIndex = i;
  render();
  window.scrollTo(0, 0);
}
function openProjectComments(projectId) {
  const p = S.projects.find((x) => x.id === projectId);
  if (!p) { toast("Το έργο δεν βρέθηκε."); return; }
  ui.projectReturn = { tab: ui.tab, goalId: ui.goalId, goalView: ui.goalView };
  ui.projectId = projectId;
  ui.goalId = p.goalId;
  render(); window.scrollTo(0, 0);
}
function goSignIn() {
  ui.tab = "home"; ui.goalId = null; ui.projectId = null; ui.goalFocus = null;
  render(); window.scrollTo(0, 0);
  toast("Συνδέσου εδώ με όνομα, username και κωδικό — χωρίς email.");
}
function toggleGoalSupport(goalId) {
  if (!S.user) { toast("Για υποστήριξη χρειάζεται σύνδεση πρώτα."); goSignIn(); return false; }
  const g = S.goals.find((x) => x.id === goalId);
  if (!g) { toast("Ο στόχος δεν βρέθηκε."); return false; }
  const i = g.supporters.indexOf(S.user.username);
  if (i >= 0) g.supporters.splice(i, 1); else g.supporters.push(S.user.username);
  save(); render();
  recordAction("goal_support", { goalId: g.id, supporting: i < 0 });
  toast(i < 0 ? "Υποστηρίζεις αυτόν τον στόχο ✓" : "Αφαίρεσες την υποστήριξή σου.");
  return true;
}
function goalReel(ranked, idx) {
  const g = ranked.item;
  const projects = S.projects.filter((p) => p.goalId === g.id);
  const comments = S.comments.filter((c) => c.goalId === g.id && !c.projectId);
  const supporting = !!(S.user && g.supporters.includes(S.user.username));
  return `
  <article class="reel-card reel-tone-${idx % 4}" data-reel-goal="${esc(g.id)}" aria-label="Στόχος: ${esc(g.title)}">
    <div class="reel-top">
      <span class="reel-count">${idx + 1} / ${S.goals.length}</span>
      ${goalTag(g)}
    </div>
    <div class="reel-body">
      <div class="reel-eyebrow">🎯 Στόχος</div>
      <h2 class="reel-title">${esc(g.title)}</h2>
      <p class="reel-desc">${esc(g.desc)}</p>
      <div class="goal-meta reel-meta">
        <span class="meta-chip">👥 ${fmt(g.supporters.length)} υποστηρικτές</span>
        <span class="meta-chip">🛠 ${projects.length} έργα</span>
        <span class="meta-chip">💬 ${comments.length} σχόλια</span>
      </div>
      ${whyHtml(ranked)}
    </div>
    <div class="reel-actions">
      <button type="button" class="btn reel-btn ${supporting ? "secondary" : "green"}" data-reel-support="${esc(g.id)}">${supporting ? "✓ Υποστηρίζεις" : "Υποστήριξη"}</button>
      <button type="button" class="btn secondary reel-btn" data-reel-comments="${esc(g.id)}">💬 Σχόλια</button>
      <button type="button" class="btn secondary reel-btn" data-reel-projects="${esc(g.id)}">🛠 Έργα</button>
    </div>
    ${idx < S.goals.length - 1 ? '<div class="reel-swipe-hint" aria-hidden="true">⌄ σύρε για επόμενο στόχο</div>' : ""}
  </article>`;
}
function proposeGoalSheet() {
  if (!ui.proposeGoalOpen) return "";
  return `
  <section class="card propose-goal-sheet" id="proposeGoalSheet">
    <div class="row"><h3>Πρότεινε νέο στόχο</h3>
      <button type="button" class="btn secondary small-btn" id="closeProposeGoalBtn">Κλείσιμο</button></div>
    ${S.user ? `
    <label for="goalTitle">Τίτλος στόχου</label>
    <input id="goalTitle" type="text" placeholder="π.χ. Καθαρό νερό για όλους">
    <label for="goalDesc">Περιγραφή</label>
    <textarea id="goalDesc" rows="3" placeholder="Τι θέλουμε να πετύχουμε και γιατί;"></textarea>
    <p class="form-error" id="goalError" role="alert" hidden></p>
    <button type="button" class="btn" id="addGoalBtn">Πρόταση στόχου</button>`
    : `<p class="muted">Για να προτείνεις στόχο χρειάζεται σύνδεση με πραγματικό όνομα, username και κωδικό — χωρίς email.</p>
    <button type="button" class="btn" id="goalSignInBtn">Σύνδεση</button>`}
  </section>`;
}
function viewGoals() {
  if (ui.goalId) return viewGoalDetail(ui.goalId);
  return `
  <div class="reels-head">
    <div>
      <h2>🎯 Στόχοι</h2>
      <p class="small">Σύρε πάνω-κάτω. Η σειρά προβλέπει τι είναι πιο πιθανό να συμφωνήσεις — χωρίς πληρωμένη προώθηση. Σχόλια = μόνο σχόλια στόχου · Έργα = μόνο έργα.</p>
    </div>
    <button type="button" class="reel-add-btn" id="openProposeGoalBtn" aria-label="Πρότεινε νέο στόχο" title="Πρότεινε νέο στόχο">+</button>
  </div>
  ${proposeGoalSheet()}
  <div class="reels-feed" id="reelsFeed" aria-label="Στόχοι σε μορφή reels">
    ${rankedGoals().map(goalReel).join("")}
  </div>`;
}
// Κοινό comment space για στόχο ή έργο, με mentions @username.
function commentsSection(opts) {
  const me = S.user;
  const comments = opts.comments;
  return `
  <section class="card" id="${opts.sectionId}">
    <h3>${opts.title}</h3>
    <p class="muted">${opts.subtitle}</p>
    <div id="${opts.listId}">
    ${comments.length ? comments.map((c) => `
      <div class="comment-item" id="comment-${esc(c.id)}">
        <div class="comment-head">${personHtml(c.authorUsername, c.authorName)}<span class="small">${new Date(c.ts).toLocaleString("el-GR")}</span></div>
        <p class="comment-text">${renderCommentText(c)}</p>
      </div>`).join("") : `<div class="empty"><div class="empty-ico">💬</div><p>${opts.emptyText}</p></div>`}
    </div>
    <hr class="sep">
    ${me ? `
    <label for="${opts.textId}">Το σχόλιό σου, @${esc(me.username)}</label>
    <div class="mention-wrap">
      <textarea id="${opts.textId}" rows="3" maxlength="1000" placeholder="${opts.placeholder}"></textarea>
    </div>
    <p class="small mention-hint">Γράψε <b>@</b> για να αναφέρεις άλλον πολίτη, όπως στα social media.</p>
    <p class="form-error" id="${opts.errorId}" role="alert" hidden></p>
    <button type="button" class="btn secondary" id="${opts.buttonId}">Δημοσίευση σχολίου</button>`
    : `<div class="sign-in-callout"><p><b>Για να σχολιάσεις χρειάζεται σύνδεση.</b><br>Δεν είσαι συνδεδεμένος/η σε αυτή τη συσκευή. Συνδέσου με πραγματικό όνομα, username και κωδικό — χωρίς email — και ξαναγύρνα εδώ.</p>
       <button type="button" class="btn" data-signin-btn>Σύνδεση για σχόλιο</button></div>`}
  </section>`;
}
function goalComments(goalId) {
  return S.comments.filter((c) => c.goalId === goalId && !c.projectId);
}
function projectComments(projectId) {
  return S.comments.filter((c) => c.projectId === projectId);
}
function viewGoalDetail(goalId) {
  const g = S.goals.find((x) => x.id === goalId);
  if (!g) { ui.goalId = null; ui.projectId = null; return viewGoals(); }
  if (ui.projectId) return viewProjectDetail(ui.projectId);
  const projects = S.projects.filter((p) => p.goalId === g.id);
  const comments = goalComments(g.id);
  const me = S.user;
  const supporting = me && g.supporters.includes(me.username);
  const view = ui.goalView === "comments" ? "comments" : "projects";
  const body = view === "comments"
    ? commentsSection({
        sectionId: "commentsSection", listId: "commentsList",
        title: "💬 Σχόλια πολιτών",
        subtitle: "Μόνο τα σχόλια κάτω από αυτόν τον στόχο, ορατά σε όλους. Κάθε σχόλιο υπογράφεται από το κινητό του πολίτη.",
        comments,
        emptyText: "Κανένα σχόλιο ακόμα σε αυτόν τον στόχο.<br>Γράψε το πρώτο.",
        textId: "commentText", errorId: "commentError", buttonId: "addCommentBtn",
        placeholder: "Γράψε τη σκέψη ή την ιδέα σου για αυτόν τον στόχο… (@ για αναφορά πολίτη)"
      })
    : `
  <section class="card" id="goalProjectsSection">
    <h3>🛠 Έργα αυτού του στόχου</h3>
    ${projects.length ? rankedProjects(projects).map((r) => projectCard(r.item, { why: r })).join("") : '<div class="empty"><div class="empty-ico">🛠</div><p>Κανένα έργο ακόμα.<br>Πρότεινε το πρώτο παρακάτω ή από την καρτέλα Έργα.</p></div>'}
  </section>
  ${proposeProjectCard(g.id)}`;
  return `
  <button type="button" class="back-link" id="backGoals">← Πίσω στα reels στόχων</button>
  <section class="card">
    <div class="row"><h2>${esc(g.title)}</h2>${goalTag(g)}</div>
    <p class="muted">${esc(g.desc)}</p>
    <p class="small">👥 ${fmt(g.supporters.length)} υποστηρικτές · 🛠 ${projects.length} έργα · 💬 ${comments.length} σχόλια</p>
    ${me ? `<button type="button" class="btn ${supporting ? "secondary" : "green"}" id="supportBtn">${supporting ? "✓ Υποστηρίζεις αυτόν τον στόχο" : "Υποστηρίζω αυτόν τον στόχο"}</button>`
         : `<div class="sign-in-callout"><p><b>Δεν είσαι συνδεδεμένος/η σε αυτή τη συσκευή.</b><br>Για υποστήριξη και σχόλια χρειάζεται σύνδεση με πραγματικό όνομα, username και κωδικό — χωρίς email.</p>
            <button type="button" class="btn" data-signin-btn>Σύνδεση</button></div>`}
    <div class="goal-view-tabs" role="tablist" aria-label="Σχόλια ή έργα στόχου">
      <button type="button" role="tab" aria-selected="${view === "comments"}" class="goal-view-tab ${view === "comments" ? "on" : ""}" data-goal-view="comments">💬 Σχόλια (${comments.length})</button>
      <button type="button" role="tab" aria-selected="${view === "projects"}" class="goal-view-tab ${view === "projects" ? "on" : ""}" data-goal-view="projects">🛠 Έργα (${projects.length})</button>
    </div>
  </section>
  ${body}`;
}
function viewProjectDetail(projectId) {
  const p = S.projects.find((x) => x.id === projectId);
  if (!p) { ui.projectId = null; return viewGoalDetail(ui.goalId); }
  const comments = projectComments(p.id);
  return `
  <button type="button" class="back-link" id="backProject">← Πίσω</button>
  ${projectCard(p, { detail: true })}
  ${commentsSection({
    sectionId: "projectCommentsSection", listId: "projectCommentsList",
    title: "💬 Σχόλια αυτού του έργου",
    subtitle: "Δικό του comment space: μόνο σχόλια για αυτό το έργο, ορατά σε όλους και υπογεγραμμένα από το κινητό κάθε πολίτη.",
    comments,
    emptyText: "Κανένα σχόλιο ακόμα σε αυτό το έργο.<br>Γράψε το πρώτο.",
    textId: "projectCommentText", errorId: "projectCommentError",
    buttonId: "addProjectCommentBtn",
    placeholder: "Γράψε για αυτό το έργο… (@ για αναφορά πολίτη)"
  })}`;
}
function publishComment({ goalId, projectId, boxId, errorId }) {
  const err = document.getElementById(errorId);
  const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
  try {
    if (!S.user) return fail("Για να σχολιάσεις χρειάζεται σύνδεση πρώτα.");
    const box = document.getElementById(boxId);
    const text = box ? box.value.trim() : "";
    if (!text) { fail("Γράψε πρώτα το σχόλιό σου."); if (box) box.focus(); return; }
    if (!goalId) return fail("Άνοιξε πρώτα έναν στόχο ή έργο για να σχολιάσεις.");
    const comment = { id: uid(), goalId, projectId: projectId || null, text,
      mentions: parseMentionUsernames(text),
      authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
    S.comments.push(comment);
    notifyMentions(comment);
    save(); render();
    recordAction("comment", { id: comment.id, goalId: comment.goalId,
      projectId: comment.projectId, text: comment.text,
      mentions: comment.mentions, authorName: comment.authorName });
    const named = comment.mentions.filter((u) => u !== S.user.username);
    toast(named.length
      ? `Το σχόλιό σου δημοσιεύτηκε και αναφέρθηκαν: ${named.map((u) => "@" + u).join(", ")} 💬`
      : "Το σχόλιό σου δημοσιεύτηκε! 💬");
    const item = document.getElementById("comment-" + comment.id);
    if (item) item.scrollIntoView({ behavior: "smooth", block: "center" });
  } catch (e) { fail("Το σχόλιο δεν δημοσιεύτηκε. Δοκίμασε ξανά."); }
}
function bindGoals() {
  // Reels feed: θυμόμαστε σε ποιο reel είμαστε για να μη χάνεται η θέση σε render.
  const feed = document.getElementById("reelsFeed");
  if (feed) {
    const restore = () => {
      const h = feed.clientHeight;
      if (h > 0 && ui.reelIndex > 0) feed.scrollTop = ui.reelIndex * h;
    };
    requestAnimationFrame(restore);
    let ticking = false;
    feed.addEventListener("scroll", () => {
      if (ticking) return; ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        const h = feed.clientHeight;
        if (h > 0) ui.reelIndex = Math.max(0, Math.min(S.goals.length - 1, Math.round(feed.scrollTop / h)));
      });
    }, { passive: true });
  }
  document.querySelectorAll("[data-reel-goal]").forEach((el) => {
    el.onclick = (e) => {
      if (e.target.closest("button")) return;
      openGoal(el.getAttribute("data-reel-goal"));
    };
  });
  document.querySelectorAll("[data-reel-support]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); toggleGoalSupport(el.getAttribute("data-reel-support")); };
  });
  document.querySelectorAll("[data-reel-comments]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openGoal(el.getAttribute("data-reel-comments"), "comments"); };
  });
  document.querySelectorAll("[data-reel-projects]").forEach((el) => {
    el.onclick = (e) => { e.stopPropagation(); openGoal(el.getAttribute("data-reel-projects"), "projects"); };
  });
  const openPropose = document.getElementById("openProposeGoalBtn");
  if (openPropose) openPropose.onclick = () => {
    ui.proposeGoalOpen = !ui.proposeGoalOpen; render();
    const sheet = document.getElementById("proposeGoalSheet");
    if (sheet) sheet.scrollIntoView({ behavior: "smooth", block: "start" });
    const t = document.getElementById("goalTitle");
    if (t) t.focus();
  };
  const closePropose = document.getElementById("closeProposeGoalBtn");
  if (closePropose) closePropose.onclick = () => { ui.proposeGoalOpen = false; render(); };
  const goalSignIn = document.getElementById("goalSignInBtn");
  if (goalSignIn) goalSignIn.onclick = goSignIn;
  const addGoal = document.getElementById("addGoalBtn");
  if (addGoal) addGoal.onclick = () => {
    const err = document.getElementById("goalError");
    const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
    try {
      if (!S.user) return fail("Συνδέσου πρώτα για να προτείνεις στόχο.");
      const title = document.getElementById("goalTitle").value.trim();
      const desc = document.getElementById("goalDesc").value.trim();
      if (!title) return fail("Βάλε τίτλο στόχου.");
      const goal = { id: uid(), title, desc: desc || "—", supporters: [S.user.username], createdBy: S.user.username, ts: Date.now() };
      S.goals.push(goal);
      ui.proposeGoalOpen = false;
      ui.reelIndex = S.goals.length - 1;
      save(); render();
      recordAction("goal", { id: goal.id, title: goal.title, desc: goal.desc });
      toast("Ο στόχος προτάθηκε! 🎯");
    } catch (e) { fail("Δεν δημοσιεύτηκε ο στόχος. Δοκίμασε ξανά."); }
  };
  const back = document.getElementById("backGoals");
  if (back) back.onclick = () => { ui.goalId = null; ui.projectId = null; ui.goalFocus = null; render(); };
  const backProject = document.getElementById("backProject");
  if (backProject) backProject.onclick = () => {
    const ret = ui.projectReturn || {};
    ui.projectId = null;
    if (ret.tab && ret.tab !== "goals") { ui.tab = ret.tab; ui.goalId = null; }
    else { ui.tab = "goals"; ui.goalView = ret.goalView || "projects"; }
    render(); window.scrollTo(0, 0);
  };
  document.querySelectorAll("[data-goal-view]").forEach((el) => {
    el.onclick = () => {
      ui.goalView = el.getAttribute("data-goal-view") === "comments" ? "comments" : "projects";
      ui.projectId = null; render(); window.scrollTo(0, 0);
    };
  });
  const support = document.getElementById("supportBtn");
  if (support) support.onclick = () => toggleGoalSupport(ui.goalId);
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const addComment = document.getElementById("addCommentBtn");
  if (addComment) addComment.onclick = () =>
    publishComment({ goalId: ui.goalId, projectId: null, boxId: "commentText", errorId: "commentError" });
  const addProjectComment = document.getElementById("addProjectCommentBtn");
  if (addProjectComment) addProjectComment.onclick = () => {
    const proj = S.projects.find((x) => x.id === ui.projectId);
    publishComment({ goalId: proj ? proj.goalId : ui.goalId, projectId: ui.projectId,
      boxId: "projectCommentText", errorId: "projectCommentError" });
  };
  ["commentText", "projectCommentText"].forEach((id) => {
    const box = document.getElementById(id);
    if (!box) return;
    bindMentionAutocomplete(box);
    box.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
        const btn = document.getElementById(id === "commentText" ? "addCommentBtn" : "addProjectCommentBtn");
        if (btn) btn.click();
      }
    });
  });
  bindMentionLinks();
  if (ui.goalFocus === "comments") {
    ui.goalFocus = null;
    const section = document.getElementById("commentsSection");
    const commentBox = document.getElementById("commentText");
    if (section) requestAnimationFrame(() => {
      section.scrollIntoView({ behavior: "smooth", block: "start" });
      if (commentBox) setTimeout(() => commentBox.focus({ preventScroll: true }), 350);
    });
  }
  bindProjects();
}

// ---------------- Έργα ----------------
// Φόρμα επεξεργασίας: μόνο για τον προτείνοντα/ιδιοκτήτη (isProjectOwner).
// Ξεχωριστή staged κατάσταση συνημμένων (ui.editAttachments), ώστε η φόρμα
// πρότασης νέου έργου να μην επηρεάζεται.
function projectEditForm(p) {
  const locked = projectTermsLocked(p);
  const freqOptions = PROJECT_FREQUENCIES.map((f) =>
    `<option value="${esc(f)}" ${f === p.frequency ? "selected" : ""}>${esc(f)}</option>`).join("");
  return `
  <div class="project-edit-form" id="editForm-${esc(p.id)}">
    <h4>✏️ Επεξεργασία έργου</h4>
    <p class="small">Μόνο εσύ, που πρότεινες το έργο, μπορείς να το επεξεργαστείς — κανείς άλλος, ούτε ο moderator.</p>
    ${locked ? `<p class="small proposed-change-note">⚠️ Το έργο έχει ήδη συμφωνίες από άλλους${projectActive(p) ? " και έχει καλύψει το κόστος του" : ""}. Τίτλος, περιγραφή, απόδειξη και συνημμένα αλλάζουν κανονικά, αλλά αλλαγή σε <b>κόστος / συνεισφορά / συχνότητα</b> <b>δεν θα εφαρμοστεί σιωπηλά</b>: θα καταγραφεί ως <b>προτεινόμενη αλλαγή όρων</b> και θα ισχύουν ακόμη οι τωρινοί όροι (${fmt(p.cost)}€ · ${fmt(p.perPerson)}€ ${esc(p.frequency)}).</p>` : ""}
    <label for="editTitle-${esc(p.id)}">Τίτλος έργου</label>
    <input id="editTitle-${esc(p.id)}" type="text" value="${esc(p.title)}">
    <label for="editDesc-${esc(p.id)}">Περιγραφή — τι, πού, ποιος εκτελεί</label>
    <textarea id="editDesc-${esc(p.id)}" rows="3">${esc(p.desc)}</textarea>
    <label for="editProof-${esc(p.id)}">Πώς αποδεικνύεται (κείμενο)</label>
    <textarea id="editProof-${esc(p.id)}" rows="2" placeholder="π.χ. φωτογραφίες παράδοσης, αποδείξεις αγοράς και υπογραφές παραλαβής">${esc(p.proof || "")}</textarea>
    <label for="editCost-${esc(p.id)}">Συνολικό κόστος (€)</label>
    <input id="editCost-${esc(p.id)}" type="number" min="1" step="any" value="${esc(p.cost)}">
    <label for="editPer-${esc(p.id)}">Συνεισφορά ανά συμφωνούντα (€)</label>
    <input id="editPer-${esc(p.id)}" type="number" min="0.1" step="any" value="${esc(p.perPerson)}">
    <label for="editFreq-${esc(p.id)}">Συχνότητα</label>
    <select id="editFreq-${esc(p.id)}">${freqOptions}</select>
    <label for="editAttachments-${esc(p.id)}">📎 Φωτογραφίες & αρχεία PDF — απαραίτητα στοιχεία έργου</label>
    <input id="editAttachments-${esc(p.id)}" type="file" accept="image/*,.pdf,application/pdf" multiple data-edit-attachments="${esc(p.id)}">
    <p class="small">Έως ${PROJECT_ATTACHMENT_MAX_FILES} αρχεία. Οι φωτογραφίες συμπιέζονται αυτόματα·
    κάθε PDF έως ${fmtBytes(PROJECT_PDF_MAX_BYTES)}, σύνολο συνημμένων έως ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)}
    (αποθηκεύονται τοπικά σε αυτή τη συσκευή).</p>
    <div id="editAttachmentsPreview-${esc(p.id)}">${stagedAttachmentsHtml(ui.editAttachments, "data-remove-edit-staged")}</div>
    <p class="form-error" id="editError-${esc(p.id)}" role="alert" ${ui.editError || ui.editAttachmentError ? "" : "hidden"}>${esc(ui.editError || ui.editAttachmentError || "")}</p>
    <div class="btn-row">
      <button type="button" class="btn" data-save-project-edit="${esc(p.id)}">Αποθήκευση αλλαγών</button>
      <button type="button" class="btn secondary" data-cancel-project-edit="${esc(p.id)}">Ακύρωση</button>
    </div>
  </div>`;
}
function projectCard(p, opts) {
  opts = opts || {};
  const covered = projectCovered(p);
  const active = projectActive(p);
  const pct = Math.min(100, p.cost ? covered / p.cost * 100 : 0);
  const me = S.user;
  const myVote = me ? (p.agree.includes(me.username) ? "agree" : p.disagree.includes(me.username) ? "disagree" : null) : null;
  const goal = S.goals.find((g) => g.id === p.goalId);
  return `
  <div class="card" style="margin-bottom:12px">
    <div class="row"><h3>${esc(p.title)}</h3>
      ${active ? '<span class="badge green">ΕΝΕΡΓΟΠΟΙΗΘΗΚΕ</span>' : '<span class="badge gray">Συγκεντρώνει συμφωνίες</span>'}
    </div>
    <p class="muted">${esc(p.desc)}</p>
    ${p.proof ? `<p class="small">🧾 Πώς αποδεικνύεται: ${esc(p.proof)}</p>` : ""}
    ${opts.why ? whyHtml(opts.why) : ""}
    ${p.createdBy && p.createdBy !== "system" ? `<p class="small">Πρότεινε: ${personHtml(p.createdBy)}</p>` : ""}
    ${p.editedAt ? `<p class="small edited-marker">✏️ Επεξεργάστηκε ${esc(fmtDate(p.editedAt))}${p.editCount > 1 ? ` (${fmt(p.editCount)} φορές)` : ""}</p>` : ""}
    ${p.proposedChange ? `<p class="small proposed-change-note">⚠️ <b>Προτεινόμενη αλλαγή όρων (δεν έχει εφαρμοστεί):</b> κόστος <b>${fmt(p.proposedChange.cost)}€</b>, συνεισφορά <b>${fmt(p.proposedChange.perPerson)}€ ${esc(p.proposedChange.frequency)}</b>${p.proposedChange.ts ? ` · προτάθηκε ${esc(fmtDate(p.proposedChange.ts))}` : ""}. <b>Ισχύουν ακόμη οι αρχικοί όροι</b> (${fmt(p.cost)}€ · ${fmt(p.perPerson)}€ ${esc(p.frequency)}) — η αλλαγή δεν εφαρμόστηκε σιωπηλά, γιατί άλλοι έχουν ήδη συμφωνήσει${projectActive(p) ? " και το κόστος έχει καλυφθεί" : ""}.</p>` : ""}
    ${attachmentsHtml(p, opts.detail)}
    <p class="small">🎯 Στόχος: ${esc(goal ? goal.title : "—")} · Κόστος: <b>${fmt(p.cost)}€</b> ·
      Συνεισφορά: <b>${fmt(p.perPerson)}€ ${esc(p.frequency)}</b> ίδια για όλους ·
      Χρειάζονται ${fmt(Math.ceil(p.cost / p.perPerson))} συμφωνούντες</p>
    <div class="progress"><div style="width:${pct}%"></div></div>
    <p class="small">Καλύφθηκαν <b>${fmt(covered)}€</b> από ${fmt(p.cost)}€ (${fmtPct(pct)}) ·
      👍 ${p.agree.length} συμφωνούν · 👎 ${p.disagree.length} διαφωνούν ·
      Φύλακες για το ποσό: ${guardiansNeeded(covered)} (έως 100€ ο καθένας)</p>
    ${active ? '<p class="small">✅ Το κόστος καλύφθηκε από όσους συμφωνούν — το έργο εκτελείται. Κανείς, ούτε coordinator ούτε moderator, δεν μπορεί να το ακυρώσει.</p>' : ""}
    ${deliberationSection(p)}
    ${me ? `
    <div class="vote-row">
      <button class="vote-btn agree ${myVote === "agree" ? "on" : ""}" data-vote="agree" data-project="${esc(p.id)}">Συμφωνώ · ${fmt(p.perPerson)}€</button>
      <button class="vote-btn disagree ${myVote === "disagree" ? "on" : ""}" data-vote="disagree" data-project="${esc(p.id)}">Δεν συμφωνώ</button>
    </div>` : '<p class="small">Συνδέσου από την Αρχική για να ψηφίσεις.</p>'}
    ${opts.detail ? "" : `<button type="button" class="btn secondary" data-open-project-comments="${esc(p.id)}">💬 Σχόλια έργου (${projectComments(p.id).length})</button>`}
    ${isProjectOwner(p)
      ? (ui.editingProjectId === p.id ? projectEditForm(p)
         : `<button type="button" class="btn secondary" data-edit-project="${esc(p.id)}">✏️ Επεξεργασία έργου</button>`)
      : ""}
  </div>`;
}
function proposeProjectCard(fixedGoalId) {
  const goalSelect = fixedGoalId
    ? `<input type="hidden" id="projGoal" value="${esc(fixedGoalId)}">`
    : `<label for="projGoal">Στόχος</label>
       <select id="projGoal">${S.goals.map((g) => `<option value="${esc(g.id)}">${esc(g.title)}</option>`).join("")}</select>`;
  return `
  <section class="card">
    <h3>Πρότεινε έργο</h3>
    <p class="small">Ιδέες από κάτω: οποιοσδήποτε πολίτης προτείνει. Η συνεισφορά είναι ίδια για όλους· το ποσό και η συχνότητα τα ορίζει το έργο, χωρίς ανώτατο όριο.</p>
    ${goalSelect}
    <label for="projTitle">Τίτλος έργου</label>
    <input id="projTitle" type="text" placeholder="π.χ. 500 γεύματα στον Δήμο μας">
    <label for="projDesc">Περιγραφή — τι, πού, ποιος εκτελεί</label>
    <textarea id="projDesc" rows="3"></textarea>
    <label for="projProof">Πώς αποδεικνύεται (κείμενο)</label>
    <textarea id="projProof" rows="2" placeholder="π.χ. φωτογραφίες παράδοσης, αποδείξεις αγοράς και υπογραφές παραλαβής"></textarea>
    <label for="projCost">Συνολικό κόστος (€)</label>
    <input id="projCost" type="number" min="1" step="any" placeholder="1000">
    <label for="projPer">Συνεισφορά ανά συμφωνούντα (€)</label>
    <input id="projPer" type="number" min="0.1" step="any" placeholder="1">
    <label for="projFreq">Συχνότητα</label>
    <select id="projFreq">
      <option>εφάπαξ</option><option>τον μήνα</option><option>τον χρόνο</option>
    </select>
    <label for="projAttachments">📎 Φωτογραφίες & αρχεία PDF — απαραίτητα στοιχεία έργου</label>
    <input id="projAttachments" type="file" accept="image/*,.pdf,application/pdf" multiple>
    <p class="small">Έως ${PROJECT_ATTACHMENT_MAX_FILES} αρχεία. Οι φωτογραφίες συμπιέζονται αυτόματα·
    κάθε PDF έως ${fmtBytes(PROJECT_PDF_MAX_BYTES)}, σύνολο συνημμένων έως ${fmtBytes(PROJECT_ATTACHMENTS_TOTAL_MAX_BYTES)}
    (αποθηκεύονται τοπικά σε αυτή τη συσκευή).</p>
    <div id="projAttachmentsPreview">${stagedAttachmentsHtml()}</div>
    <p class="form-error" id="projAttachmentError" role="alert" ${ui.projectAttachmentError ? "" : "hidden"}>${esc(ui.projectAttachmentError || "")}</p>
    <button class="btn" id="addProjectBtn">Πρόταση έργου</button>
    ${S.user ? "" : '<p class="small">Συνδέσου πρώτα από την Αρχική για να προτείνεις.</p>'}
  </section>`;
}
function viewProjects() {
  if (ui.projectId) return viewProjectDetail(ui.projectId);
  return `
  <section class="card">
    <h2>🛠 Έργα</h2>
    <p class="muted">Πριν από κάθε έργο πατάς «Συμφωνώ» ή «Δεν συμφωνώ». Πληρώνουν μόνο όσοι συμφωνούν, όλοι το ίδιο, και το έργο ενεργοποιείται μόλις καλυφθεί το κόστος του — χωρίς πλειοψηφία, χωρίς βέτο από coordinators.</p>
  </section>
  ${S.projects.length ? rankedProjects().map((r) => projectCard(r.item, { why: r })).join("") : '<section class="card"><div class="empty"><div class="empty-ico">🛠</div><p>Κανένα έργο ακόμα.<br>Πρότεινε το πρώτο έργο παρακάτω — οι ιδέες έρχονται από κάτω.</p></div></section>'}
  ${proposeProjectCard(null)}`;
}
function bindProjects() {
  bindCandidacyButtons(); bindMentionLinks();
  document.querySelectorAll("[data-open-project-comments]").forEach((el) => {
    el.onclick = () => openProjectComments(el.getAttribute("data-open-project-comments"));
  });
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  // ---- Επεξεργασία έργου: μόνο ο προτείνων/ιδιοκτήτης ----
  const closeProjectEdit = () => {
    ui.editingProjectId = null; ui.editAttachments = [];
    ui.editAttachmentError = ""; ui.editError = "";
  };
  document.querySelectorAll("[data-edit-project]").forEach((el) => {
    el.onclick = () => {
      const p = S.projects.find((x) => x.id === el.getAttribute("data-edit-project"));
      if (!p || !isProjectOwner(p)) return toast("Μόνο όποιος πρότεινε το έργο μπορεί να το επεξεργαστεί.");
      ui.editingProjectId = p.id;
      ui.editAttachments = sanitizeAttachments(p.attachments).map((a) => ({ ...a }));
      ui.editAttachmentError = ""; ui.editError = "";
      render();
      const form = document.getElementById("editForm-" + p.id);
      if (form) form.scrollIntoView({ behavior: "smooth", block: "start" });
      const t = document.getElementById("editTitle-" + p.id);
      if (t) t.focus({ preventScroll: true });
    };
  });
  document.querySelectorAll("[data-cancel-project-edit]").forEach((el) => {
    el.onclick = () => { closeProjectEdit(); render(); };
  });
  // Συνημμένα επεξεργασίας: ξεχωριστή staged λίστα, ίδια όρια/επεξεργασία αρχείων.
  const paintEditStaged = (projectId) => {
    const box = document.getElementById("editAttachmentsPreview-" + projectId);
    if (box) box.innerHTML = stagedAttachmentsHtml(ui.editAttachments, "data-remove-edit-staged");
    document.querySelectorAll("[data-remove-edit-staged]").forEach((el) => {
      el.onclick = () => {
        ui.editAttachments.splice(Number(el.getAttribute("data-remove-edit-staged")), 1);
        ui.editAttachmentError = validateAttachments(ui.editAttachments);
        const err = document.getElementById("editError-" + projectId);
        if (err) { err.textContent = ui.editAttachmentError; err.hidden = !ui.editAttachmentError; }
        paintEditStaged(projectId);
      };
    });
  };
  if (ui.editingProjectId) paintEditStaged(ui.editingProjectId);
  document.querySelectorAll("[data-edit-attachments]").forEach((input) => {
    input.onchange = async () => {
      const projectId = input.getAttribute("data-edit-attachments");
      const files = [...(input.files || [])];
      const errors = [];
      for (const file of files) {
        try {
          if ((ui.editAttachments || []).length >= PROJECT_ATTACHMENT_MAX_FILES)
            throw new Error("Έως " + PROJECT_ATTACHMENT_MAX_FILES + " συνημμένα ανά έργο (φωτογραφίες + PDF).");
          const att = await processProjectAttachmentFile(file);
          const err = validateAttachments([...ui.editAttachments, att]);
          if (err) throw new Error(err);
          ui.editAttachments.push(att);
        } catch (e) { errors.push(e && e.message ? e.message : "Το αρχείο δεν έγινε δεκτό."); }
      }
      input.value = "";
      paintEditStaged(projectId);
      ui.editAttachmentError = errors.join(" ");
      const err = document.getElementById("editError-" + projectId);
      if (err) { err.textContent = ui.editAttachmentError; err.hidden = !ui.editAttachmentError; }
      if (ui.editAttachmentError) toast(ui.editAttachmentError);
      else if (files.length) toast("Τα συνημμένα προστέθηκαν στο έργο. 📎");
    };
  });
  document.querySelectorAll("[data-save-project-edit]").forEach((el) => {
    el.onclick = () => {
      const projectId = el.getAttribute("data-save-project-edit");
      const p = S.projects.find((x) => x.id === projectId);
      const err = document.getElementById("editError-" + projectId);
      const fail = (msg) => {
        ui.editError = msg;
        if (err) { err.textContent = msg; err.hidden = false; }
        toast(msg);
      };
      if (!p) return fail("Το έργο δεν βρέθηκε.");
      if (!isProjectOwner(p))
        return fail("Μόνο όποιος πρότεινε το έργο μπορεί να το επεξεργαστεί — ούτε ο moderator.");
      const title = document.getElementById("editTitle-" + projectId).value.trim();
      const desc = document.getElementById("editDesc-" + projectId).value.trim();
      const proof = document.getElementById("editProof-" + projectId).value.trim();
      const cost = parseFloat(document.getElementById("editCost-" + projectId).value);
      const perPerson = parseFloat(document.getElementById("editPer-" + projectId).value);
      const frequency = document.getElementById("editFreq-" + projectId).value;
      if (!title) return fail("Βάλε τίτλο έργου.");
      if (!(cost > 0)) return fail("Βάλε συνολικό κόστος μεγαλύτερο από 0.");
      if (!(perPerson > 0)) return fail("Βάλε συνεισφορά ανά άτομο μεγαλύτερη από 0.");
      if (!PROJECT_FREQUENCIES.includes(frequency)) return fail("Διάλεξε συχνότητα: εφάπαξ, τον μήνα ή τον χρόνο.");
      const attachments = sanitizeAttachments(ui.editAttachments || []);
      const attError = validateAttachments(attachments);
      if (attError) { ui.editAttachmentError = attError; return fail(attError); }
      const backup = JSON.parse(JSON.stringify(p));
      const result = applyProjectEdit(p,
        { title, desc: desc || "—", proof, cost, perPerson, frequency, attachments },
        Date.now());
      if (!save()) { // quota: καμία μισή επεξεργασία, η φόρμα μένει ανοιχτή
        const i = S.projects.findIndex((x) => x.id === projectId);
        if (i >= 0) S.projects[i] = backup;
        return fail("Δεν χωράει στην τοπική αποθήκευση (όριο localStorage). Αφαίρεσε ή μίκρυνε συνημμένα και ξαναδοκίμασε — οι αλλαγές δεν αποθηκεύτηκαν.");
      }
      const saved = S.projects.find((x) => x.id === projectId);
      closeProjectEdit();
      render();
      recordAction("project_edit", { projectId, title: saved.title, desc: saved.desc,
        proof: saved.proof, cost, perPerson, frequency,
        attachments: attachmentMeta(saved.attachments),
        editedAt: saved.editedAt, editCount: saved.editCount,
        proposedChange: saved.proposedChange || null });
      toast(result.termsProposed
        ? "Το έργο ενημερώθηκε. Η αλλαγή όρων καταγράφηκε ως προτεινόμενη (δεν εφαρμόστηκε) — ισχύουν ακόμη οι αρχικοί όροι. ✏️"
        : "Το έργο ενημερώθηκε! ✏️");
    };
  });
  document.querySelectorAll("[data-deliberation-btn]").forEach((el) => {
    el.onclick = () => {
      const projectId = el.getAttribute("data-deliberation-btn");
      const err = document.getElementById("deliberationError-" + projectId);
      const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
      try {
        if (!S.user) return fail("Για τη διαβούλευση χρειάζεται σύνδεση πρώτα.");
        const box = document.getElementById("deliberationText-" + projectId);
        const text = box ? box.value.trim() : "";
        if (!text) { fail("Γράψε πρώτα την τελική σκέψη ή αλλαγή."); if (box) box.focus(); return; }
        const note = { id: uid(), projectId, text,
          authorName: S.user.name, authorUsername: S.user.username, ts: Date.now() };
        S.deliberations = S.deliberations || [];
        S.deliberations.push(note);
        save(); render();
        recordAction("deliberation", { id: note.id, projectId, text, authorName: note.authorName });
        toast("Η τελική σκέψη καταγράφηκε στη διαβούλευση. 🧭");
        const sec = document.getElementById("deliberation-" + projectId);
        if (sec) sec.scrollIntoView({ behavior: "smooth", block: "start" });
      } catch (e) { fail("Δεν καταγράφηκε. Δοκίμασε ξανά."); }
    };
  });
  document.querySelectorAll("[data-vote]").forEach((el) => {
    el.onclick = () => {
      if (!S.user) return toast("Συνδέσου πρώτα.");
      const p = S.projects.find((x) => x.id === el.getAttribute("data-project"));
      const vote = el.getAttribute("data-vote");
      const username = S.user.username;
      const wasActive = projectActive(p);
      p.agree = p.agree.filter((e) => e !== username);
      p.disagree = p.disagree.filter((e) => e !== username);
      p[vote].push(username);
      save(); render();
      recordAction("project_vote", { projectId: p.id, vote });
      if (!wasActive && projectActive(p)) toast("🎉 Το έργο ενεργοποιήθηκε — καλύφθηκε το κόστος!");
      else toast(vote === "agree" ? "Συμφώνησες. Η συνεισφορά σου μετράει μόνο αν καλυφθεί το κόστος." : "Καταγράφηκε η διαφωνία σου — δεν πληρώνεις και δεν μπλοκάρεις τους άλλους.");
    };
  });
  // Συνημμένα έργου: επιλογή πολλαπλών εικόνων/PDF, προεπισκόπηση, όρια με καθαρό σφάλμα.
  const showAttachmentError = (msg) => {
    ui.projectAttachmentError = msg || "";
    const err = document.getElementById("projAttachmentError");
    if (err) { err.textContent = ui.projectAttachmentError; err.hidden = !ui.projectAttachmentError; }
    if (msg) toast(msg);
  };
  const paintStaged = () => {
    const box = document.getElementById("projAttachmentsPreview");
    if (box) box.innerHTML = stagedAttachmentsHtml();
    document.querySelectorAll("[data-remove-staged]").forEach((el) => {
      el.onclick = () => {
        ui.projectAttachments.splice(Number(el.getAttribute("data-remove-staged")), 1);
        showAttachmentError(validateAttachments(ui.projectAttachments));
        paintStaged();
      };
    });
  };
  paintStaged();
  const attachInput = document.getElementById("projAttachments");
  if (attachInput) attachInput.onchange = async () => {
    const files = [...(attachInput.files || [])];
    const errors = [];
    for (const file of files) {
      try {
        if ((ui.projectAttachments || []).length >= PROJECT_ATTACHMENT_MAX_FILES)
          throw new Error("Έως " + PROJECT_ATTACHMENT_MAX_FILES + " συνημμένα ανά έργο (φωτογραφίες + PDF).");
        const att = await processProjectAttachmentFile(file);
        const err = validateAttachments([...ui.projectAttachments, att]);
        if (err) throw new Error(err);
        ui.projectAttachments.push(att);
      } catch (e) { errors.push(e && e.message ? e.message : "Το αρχείο δεν έγινε δεκτό."); }
    }
    attachInput.value = "";
    paintStaged();
    showAttachmentError(errors.join(" "));
    if (!errors.length && files.length)
      toast("Τα συνημμένα προστέθηκαν στο έργο. 📎");
  };
  const addProject = document.getElementById("addProjectBtn");
  if (addProject) addProject.onclick = () => {
    if (!S.user) return toast("Συνδέσου πρώτα από την Αρχική.");
    const title = document.getElementById("projTitle").value.trim();
    const desc = document.getElementById("projDesc").value.trim();
    const proofEl = document.getElementById("projProof");
    const proof = proofEl ? proofEl.value.trim() : "";
    const cost = parseFloat(document.getElementById("projCost").value);
    const perPerson = parseFloat(document.getElementById("projPer").value);
    const frequency = document.getElementById("projFreq").value;
    const goalId = document.getElementById("projGoal").value;
    if (!title) return toast("Βάλε τίτλο έργου.");
    if (!(cost > 0)) return toast("Βάλε συνολικό κόστος μεγαλύτερο από 0.");
    if (!(perPerson > 0)) return toast("Βάλε συνεισφορά ανά άτομο μεγαλύτερη από 0.");
    const attachments = sanitizeAttachments(ui.projectAttachments || []);
    const attError = validateAttachments(attachments);
    if (attError) { showAttachmentError(attError); return; }
    const proj = { id: uid(), goalId, title, desc: desc || "—", proof, cost, perPerson,
      frequency, agree: [S.user.username], disagree: [], createdBy: S.user.username,
      attachments, ts: Date.now() };
    S.projects.unshift(proj);
    if (!save()) { // quota: το έργο δεν κρατιέται μισό, τα συνημμένα μένουν για διόρθωση
      S.projects = S.projects.filter((x) => x.id !== proj.id);
      showAttachmentError("Δεν χωράει στην τοπική αποθήκευση (όριο localStorage). Αφαίρεσε ή μίκρυνε συνημμένα και ξαναδοκίμασε — το έργο δεν δημοσιεύτηκε.");
      return;
    }
    ui.projectAttachments = []; ui.projectAttachmentError = "";
    render();
    recordAction("project", { id: proj.id, goalId, title, desc: proj.desc, proof: proj.proof, cost, perPerson, frequency,
      attachments: attachmentMeta(attachments) });
    toast("Το έργο προτάθηκε και συμφωνείς πρώτος/η! 🛠");
  };
}

// ---------------- Χάρτης ----------------
// Σχηματικό περίγραμμα Ελλάδας σε συντεταγμένες [lon, lat]
const GREECE_OUTLINE = [
  [19.4,40.7],[20.0,40.2],[20.6,39.7],[20.7,39.0],[21.0,38.9],[21.4,38.4],[21.7,38.0],
  [22.0,37.9],[22.4,37.6],[22.9,37.5],[23.0,37.0],[22.9,36.7],[22.5,36.6],[22.4,37.0],
  [22.1,37.2],[21.7,37.2],[21.4,37.5],[21.2,37.9],[21.1,38.3],[20.7,38.9],[20.4,39.3],
  [20.0,39.7],[19.9,40.4],[20.5,40.8],[21.0,40.9],[21.7,41.0],[22.4,41.3],[23.0,41.4],
  [23.8,41.4],[24.6,41.4],[25.3,41.7],[26.0,41.7],[26.6,41.5],[26.3,41.0],[25.9,40.9],
  [25.0,40.7],[24.4,40.9],[23.9,40.6],[23.5,40.2],[23.9,39.9],[23.3,39.6],[23.0,39.2],
  [23.2,38.9],[23.6,38.5],[24.0,38.2],[23.9,37.9],[23.7,37.8],[23.4,38.1],[23.0,38.3],
  [22.9,38.6],[22.6,38.9],[22.9,39.3],[22.4,39.6],[22.0,40.0],[21.9,40.5],[21.4,40.8],
  [20.9,40.9],[20.4,41.0],[19.4,40.7]
];
const CRETE_OUTLINE = [
  [23.5,35.6],[24.2,35.7],[25.0,35.6],[25.8,35.5],[26.3,35.3],[26.2,35.0],
  [25.2,34.9],[24.3,35.1],[23.6,35.3],[23.5,35.6]
];
function lonLatToXY(lon, lat, w, h) {
  const minLon = 19.2, maxLon = 29.7, minLat = 34.7, maxLat = 41.9;
  const x = (lon - minLon) / (maxLon - minLon) * w;
  const y = h - (lat - minLat) / (maxLat - minLat) * h;
  return [x, y];
}
function outlinePath(points, w, h) {
  return points.map(([lon, lat], i) => {
    const [x, y] = lonLatToXY(lon, lat, w, h);
    return (i === 0 ? "M" : "L") + x.toFixed(1) + "," + y.toFixed(1);
  }).join(" ") + " Z";
}
function viewMap() {
  const stats = municipalityStats();
  const w = 400, h = 380;
  const pins = stats.map((m) => {
    const [x, y] = lonLatToXY(m.lon, m.lat, w, h);
    const r = 3 + Math.min(9, Math.sqrt(m.pop) / 90);
    const fill = m.pct >= 50 ? "#0aa37e" : m.pct >= 10 ? "#e8a10c" : m.connected > 0 ? "#0b5cad" : "#b9c9da";
    return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r.toFixed(1)}" fill="${fill}" fill-opacity="0.85" stroke="#ffffff" stroke-width="0.7"><title>Δήμος ${esc(m.name)}: ${fmt(m.connected)} / ${fmt(m.denom)} (${fmtPct(m.pct)})</title></circle>`;
  }).join("");
  const q = ui.mapSearch.trim().toLowerCase();
  const list = stats
    .filter((m) => !q || m.name.toLowerCase().includes(q))
    .sort((a, b) => b.pct - a.pct || b.pop - a.pop)
    .slice(0, 60);
  const totalGuardians = Math.ceil(DENOMINATOR / 100);
  return `
  <section class="card">
    <h2>🗺 Χάρτης συνδεσιμότητας</h2>
    <p class="muted">Κάθε δήμος βλέπει το δικό του 100%. Φύλακες συνολικά: <b>${fmt(totalGuardians)}</b> (1 ανά 100 κατοίκους 15+, ανάλογα με τους κατοίκους κάθε δήμου).</p>
    <div class="map-shell">
    <svg class="map-svg" viewBox="0 0 ${w} ${h}" role="img" aria-label="Χάρτης Ελλάδας με ποσοστά σύνδεσης ανά δήμο">
      <defs><linearGradient id="mapLand" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="#d9ebfa"/><stop offset="1" stop-color="#d7f0e6"/>
      </linearGradient></defs>
      <path d="${outlinePath(GREECE_OUTLINE, w, h)}" fill="url(#mapLand)" stroke="#0b5cad" stroke-width="1.5" stroke-linejoin="round"/>
      <path d="${outlinePath(CRETE_OUTLINE, w, h)}" fill="url(#mapLand)" stroke="#0b5cad" stroke-width="1.5" stroke-linejoin="round"/>
      ${pins}
    </svg>
    </div>
    <div class="map-legend"><span class="meta-chip">🔵 Ξεκίνησε</span><span class="meta-chip">🟡 10%+</span><span class="meta-chip">🟢 50%+</span><span class="meta-chip">⚪ Κανείς ακόμα</span></div>
    <p class="small">Σχηματικός χάρτης· πάτα μια κουκκίδα για λεπτομέρειες ανά δήμο.</p>
  </section>
  <section class="card">
    <h3>Δήμοι και ποσοστό σύνδεσης</h3>
    <input id="mapSearch" type="search" placeholder="Αναζήτηση δήμου…" value="${esc(ui.mapSearch)}">
    ${list.map((m) => `
      <div class="list-item">
        <span>Δήμος ${esc(m.name)}<br>
          <span class="small">${fmt(m.connected)} / ${fmt(m.denom)} συνδεδεμένοι · ${fmt(m.guardians)} φύλακες</span></span>
        <span class="pct">${fmtPct(m.pct)}</span>
      </div>`).join("") || '<p class="muted">Δεν βρέθηκε δήμος.</p>'}
    <p class="small">Ο παρονομαστής ανά δήμο είναι εκτίμηση κατοίκων 15+ (πληθυσμός 2021 × 87,2%).</p>
  </section>`;
}
function bindMap() {
  const input = document.getElementById("mapSearch");
  if (!input) return;
  input.oninput = () => {
    ui.mapSearch = input.value;
    const pos = input.selectionStart;
    render();
    const again = document.getElementById("mapSearch");
    if (again) { again.focus(); again.setSelectionRange(pos, pos); }
  };
}

// ---------------- Προφίλ ----------------
function settingsCard() {
  const st = ledgerStatus();
  const pub = S.user && S.user.publicKey;
  return `
  <section class="card" id="settingsSection">
    <h3>Ρυθμίσεις — κοινός server & sync</h3>
    <p class="muted">Local-first: τα δεδομένα ζουν στο κινητό σου και κάθε ενέργεια
    <b>υπογράφεται</b> από αυτό. Με κοινό server, οι υπογεγραμμένες εγγραφές
    συγχρονίζονται ώστε ο μετρητής, οι στόχοι, τα έργα και οι ανακοινώσεις να
    είναι ίδια για όλους. Χωρίς server η εφαρμογή δουλεύει πλήρως τοπικά.</p>
    <p class="small"><b>${esc(syncLabel())}</b><br>
    Εγγραφές στο τοπικό ledger: ${fmt(st.total)} · περιμένουν: ${fmt(st.pending)}
    ${pub ? `<br>Δημόσιο κλειδί: <span class="mono">${esc(pub.x.slice(0, 18))}…</span> (το ιδιωτικό δεν φεύγει από τη συσκευή)` : ""}</p>
    <label for="serverUrlInput">Διεύθυνση κοινού server</label>
    <input id="serverUrlInput" type="url" inputmode="url" autocapitalize="none"
      placeholder="https://sync.example.gr" value="${esc(st.serverUrl)}">
    <div class="btn-row">
      <button class="btn secondary" id="saveServerBtn">Αποθήκευση server</button>
      <button class="btn" id="syncNowBtn">Συγχρονισμός τώρα</button>
    </div>
    <p class="small">Κενό = τοπική λειτουργία. Ο server δεν κρατά κωδικούς, email ή χρήματα
    και δεν μπορεί να πλαστογραφήσει εγγραφή σου.</p>
  </section>`;
}
function bindSettings() {
  const saveBtn = document.getElementById("saveServerBtn");
  if (saveBtn) saveBtn.onclick = () => {
    const url = document.getElementById("serverUrlInput").value.trim();
    if (url && !/^https?:\/\//i.test(url)) return toast("Η διεύθυνση πρέπει να ξεκινά με https://");
    if (window.CCLedger) CCLedger.setServerUrl(url);
    render();
    toast(url ? "Ο κοινός server ορίστηκε." : "Τοπική λειτουργία — χωρίς server.");
    if (url) syncNow(true);
  };
  const syncBtn = document.getElementById("syncNowBtn");
  if (syncBtn) syncBtn.onclick = () => syncNow(true);
}
function viewProfile() {
  const me = S.user;
  if (!me) {
    return `<section class="card"><h2>👤 Προφίλ</h2>
      <p class="muted">Συνδέσου για προφίλ με φωτογραφία, @username, πτυχία και ικανότητες.
      Οι Ρυθμίσεις βρίσκονται μέσα στο Προφίλ.</p></section>
      ${authCard()}
      ${candidacyCard()}
      ${settingsCard()}`;
  }
  const stats = municipalityStats().find((m) => m.name === me.municipality);
  const groupNo = stats ? Math.floor(Math.max(0, stats.connected - 1) / 100) + 1 : 1;
  const mod = isModerator();
  return `
  <section class="card" id="profileSection">
    <div class="profile-head">
      ${personAvatarHtml(me.username, me.name, "person-avatar-xl")}
      <div class="profile-head-meta">
        <div class="row"><h2>@${esc(me.username)}</h2>
        ${mod ? '<span class="badge">Moderator</span>' : ""}</div>
        <p class="muted">${esc(me.name)} · τοπικός λογαριασμός, χωρίς email<br>
        Δήμος ${esc(me.municipality)} · ${me.connected ? "✅ συνδεδεμένος/η στον μετρητή" : "⏳ όχι ακόμα στον μετρητή (Αρχική → Συνδέομαι)"}</p>
        <p>${trustBadge(accountByUsername(me.username))}</p>
      </div>
    </div>
    <p class="small">👁 Το <b>@username</b> και η φωτογραφία σου φαίνονται σε όλους (σχόλια, mentions,
    λίστες, υποψηφιότητες, μηνύματα). Το <b>πραγματικό σου όνομα</b> φαίνεται μόνο σε εσένα και
    στον επιβεβαιωμένο κύκλο σου — οι υπόλοιποι βλέπουν μόνο @${esc(me.username)} και φωτογραφία.</p>
    <label for="profilePhotoFile">Φωτογραφία προφίλ</label>
    <div class="profile-photo-row">
      ${personAvatarHtml(me.username, me.name, "person-avatar-lg")}
      <div class="profile-photo-actions">
        <input id="profilePhotoFile" type="file" accept="image/*">
        <p class="small">Συμπιέζεται αυτόματα (έως ${PROFILE_PHOTO_MAX_DIM}px) και αποθηκεύεται τοπικά.</p>
        ${me.photo ? '<button type="button" class="btn red small-btn" id="removePhotoBtn">Αφαίρεση φωτογραφίας</button>' : ""}
      </div>
    </div>
    <p class="form-error" id="profilePhotoError" role="alert" hidden></p>
    <hr class="sep">
    <label for="profileUsername">Username (δημόσιο, φανερό σε όλους)</label>
    <input id="profileUsername" type="text" autocomplete="username" autocapitalize="none"
      value="${esc(me.username)}" placeholder="π.χ. catscene13">
    <label for="profileName">Πραγματικό όνομα (μόνο για φίλους / επιβεβαιωμένο κύκλο)</label>
    <input id="profileName" type="text" autocomplete="name" value="${esc(me.name)}">
    <label for="profilePasswordConfirm">Κωδικός (μόνο αν αλλάξεις username)</label>
    <input id="profilePasswordConfirm" type="password" autocomplete="current-password"
      placeholder="Ο τωρινός σου κωδικός">
    <p class="form-error" id="profileIdentityError" role="alert" hidden></p>
    <button class="btn secondary" id="saveIdentityBtn">Αποθήκευση username & ονόματος</button>
    <hr class="sep">
    <label for="profileMuni">Αλλαγή δήμου</label>
    <select id="profileMuni">${municipalityOptions(me.municipality)}</select>
    <button class="btn secondary" id="saveMuniBtn">Αποθήκευση δήμου</button>
  </section>
  <section class="card">
    <h3>👥 Η ομάδα μου των 100</h3>
    <p class="muted">Ομάδα #${fmt(groupNo)} στον Δήμο ${esc(me.municipality)}${stats ? ` · ${fmt(stats.connected)} συνδεδεμένοι στον δήμο (${fmtPct(stats.pct)})` : ""}.
    Κάθε ομάδα διαλέγει τον φύλακα που εμπιστεύεται — κρατά μέχρι 100€ και μπορεί να είναι το φυσικό κέντρο για τα γερόντια της γειτονιάς.
    Οι coordinators μόνο συντονίζουν, με βάση αξιοπιστία και ικανότητα, και προκύπτουν
    πριν από κάθε εκτέλεση έργου από ομάδες των 10 μέχρι τους τελικούς 10-20.</p>
  </section>
  ${candidacyCard()}
  <section class="card">
    <h3>🧩 Ικανότητες</h3>
    <p class="small">Η κοινότητα ξέρει ποιος μπορεί να βοηθήσει πού.</p>
    <div>${(me.skills || []).map((s, i) =>
      `<span class="chip">${esc(s)}<button data-del-skill="${i}" aria-label="Αφαίρεση">✕</button></span>`).join("") || '<span class="muted">Καμία ικανότητα ακόμα.</span>'}</div>
    <input id="skillInput" type="text" placeholder="π.χ. μαγειρική, ηλεκτρολόγος, μετάφραση">
    <button class="btn secondary" id="addSkillBtn">Προσθήκη ικανότητας</button>
  </section>
  <section class="card">
    <h3>🎓 Πτυχία</h3>
    <p class="small">Ανέβασε πτυχία/πιστοποιήσεις (PDF ή εικόνα). Αποθηκεύονται τοπικά σε αυτή τη συσκευή σε αυτή την έκδοση.</p>
    ${(me.degrees || []).map((d, i) => `
      <div class="list-item"><span>📄 ${esc(d.name)}<br><span class="small">${fmt(d.size / 1024)} KB</span></span>
      <span>${d.dataUrl ? `<a href="${d.dataUrl}" download="${esc(d.name)}" style="color:var(--gold);font-weight:700">Λήψη</a> ` : ""}
      <button class="btn red small-btn" data-del-degree="${i}">Αφαίρεση</button></span></div>`).join("") || '<p class="muted">Κανένα πτυχίο ακόμα.</p>'}
    <input id="degreeFile" type="file" accept=".pdf,image/*">
    <button class="btn secondary" id="addDegreeBtn">Ανέβασμα πτυχίου</button>
  </section>
  ${circleCard(me)}
  ${settingsCard()}
  ${recoveryCard(me)}
  ${mod ? `
  <section class="card">
    <h3>🛡 Moderator</h3>
    <p class="muted">Εποπτεία αναφορών και περιεχομένου και ανακοινώσεις προς όλους στην Αρχική, χωρίς διαγραφή έργων ή στόχων.
    <b>Όριο:</b> ο moderator δεν έχει ικανότητα να διαγράψει έργα ή στόχους, και έργο που κάλυψε το κόστος του από όσους συμφωνούν δεν ακυρώνεται ούτε από moderator ούτε από coordinators.</p>
    <p class="small">Τοπικά δεδομένα: ${fmt(S.connections.length)} συνδέσεις · ${S.goals.length} στόχοι · ${S.projects.length} έργα · ${S.comments.length} σχόλια</p>
  </section>` : ""}
  <section class="card">
    <button class="btn red" id="logoutBtn">Αποσύνδεση λογαριασμού</button>
    <p class="small">Η αποσύνδεση λογαριασμού δεν σε βγάζει από τον μετρητή· για αυτό υπάρχει το κουμπί στην Αρχική.</p>
  </section>`;
}
// Αλλαγή δημόσιου username: μεταφέρονται όλες οι αναφορές (σχόλια, mentions,
// μηνύματα, ψήφοι, υποψηφιότητες, κύκλος, ανάκτηση). Χρειάζεται ο κωδικός,
// γιατί το τοπικό hash κωδικού δένεται με το username.
function renameUsername(oldUser, newUser, password) {
  const acc = accountByUsername(oldUser);
  if (!acc || !S.user || S.user.username !== oldUser) return "Δεν βρέθηκε ο λογαριασμός σου.";
  if (!/^[a-z0-9._-]{3,30}$/.test(newUser))
    return "Username: 3-30 χαρακτήρες, λατινικά γράμματα, αριθμοί, . _ -";
  if (newUser === oldUser) return "";
  if (accountByUsername(newUser)) return "Το @" + newUser + " χρησιμοποιείται ήδη από άλλον πολίτη.";
  if (acc.passHash && passHash(oldUser, password) !== acc.passHash)
    return "Για αλλαγή username βάλε τον τωρινό σου κωδικό.";
  const swap = (u) => u === oldUser ? newUser : u;
  acc.username = newUser;
  if (acc.passHash) acc.passHash = passHash(newUser, password);
  S.user.username = newUser;
  if (S.user.passHash) S.user.passHash = acc.passHash;
  (S.connections || []).forEach((c) => { c.username = swap(c.username); });
  (S.goals || []).forEach((g) => { g.supporters = (g.supporters || []).map(swap); g.createdBy = swap(g.createdBy); });
  (S.projects || []).forEach((pr) => {
    pr.agree = (pr.agree || []).map(swap); pr.disagree = (pr.disagree || []).map(swap);
    pr.createdBy = swap(pr.createdBy);
  });
  (S.comments || []).forEach((c) => { c.authorUsername = swap(c.authorUsername);
    c.mentions = [...new Set((c.mentions || []).map(swap))]; });
  (S.notifications || []).forEach((n) => { n.toUser = swap(n.toUser); n.fromUser = swap(n.fromUser); });
  (S.messages || []).forEach((m) => { m.fromUser = swap(m.fromUser); m.toUser = swap(m.toUser); });
  (S.recoveries || []).forEach((r) => { r.oldUser = swap(r.oldUser); r.newUser = swap(r.newUser);
    r.confirmations = (r.confirmations || []).map(swap); });
  (S.announcements || []).forEach((a) => { a.authorUsername = swap(a.authorUsername); });
  (S.deliberations || []).forEach((d) => { d.authorUsername = swap(d.authorUsername); });
  (S.accounts || []).forEach((a) => (a.vouches || []).forEach((v) => { v.byUser = swap(v.byUser); }));
  if (ui.chatWith === oldUser) ui.chatWith = newUser;
  return "";
}
function bindProfile() {
  bindAuth(); bindSettings(); bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const me = S.user;
  if (!me) return;
  const saveMuni = document.getElementById("saveMuniBtn");
  if (saveMuni) saveMuni.onclick = () => {
    me.municipality = document.getElementById("profileMuni").value;
    if (me.connected) upsertConnection(me);
    save(); render(); toast("Ο δήμος ενημερώθηκε.");
  };
  // Φωτογραφία προφίλ: ανέβασμα -> συμπίεση -> avatar παντού· αφαίρεση.
  const photoError = (msg) => {
    const err = document.getElementById("profilePhotoError");
    if (err) { err.textContent = msg || ""; err.hidden = !msg; }
    if (msg) toast(msg);
  };
  const photoInput = document.getElementById("profilePhotoFile");
  if (photoInput) photoInput.onchange = async () => {
    const file = photoInput.files && photoInput.files[0];
    if (!file) return;
    const oldPhoto = me.photo || "";
    try {
      const photo = await processProfilePhotoFile(file);
      me.photo = photo;
      if (!save()) { me.photo = oldPhoto; save();
        photoError("Η φωτογραφία δεν χωράει στην τοπική αποθήκευση (όριο localStorage). Αφαίρεσε μεγάλα συνημμένα/πτυχία και δοκίμασε ξανά.");
        render(); return; }
      render();
      recordAction("profile_photo", { name: me.name, photo });
      toast("Η φωτογραφία προφίλ ενημερώθηκε. 📸");
    } catch (e) {
      photoError(e && e.message ? e.message : "Η φωτογραφία δεν ανέβηκε. Δοκίμασε άλλη εικόνα.");
    } finally { photoInput.value = ""; }
  };
  const removePhoto = document.getElementById("removePhotoBtn");
  if (removePhoto) removePhoto.onclick = () => {
    me.photo = ""; save(); render();
    recordAction("profile_photo", { name: me.name, photo: "" });
    toast("Η φωτογραφία προφίλ αφαιρέθηκε.");
  };
  // Username (δημόσιο) & πραγματικό όνομα (μόνο φίλοι).
  const saveIdentity = document.getElementById("saveIdentityBtn");
  if (saveIdentity) saveIdentity.onclick = () => {
    const err = document.getElementById("profileIdentityError");
    const fail = (msg) => { if (err) { err.textContent = msg; err.hidden = false; } toast(msg); };
    const newUsername = normUsername(document.getElementById("profileUsername").value);
    const newName = document.getElementById("profileName").value.trim();
    const password = document.getElementById("profilePasswordConfirm").value;
    if (!newName) return fail("Βάλε το πραγματικό σου όνομα (φαίνεται μόνο στον επιβεβαιωμένο κύκλο σου).");
    const renameError = renameUsername(me.username, newUsername, password);
    if (renameError) return fail(renameError);
    me.name = newName;
    if (!save()) return fail("Δεν αποθηκεύτηκε: γέμισε η τοπική αποθήκευση.");
    render();
    recordAction("identity", { name: me.name, username: me.username,
      municipality: me.municipality, photo: me.photo || "" });
    toast("Το προφίλ ενημερώθηκε: δημόσια φαίνεσαι ως @" + me.username + ".");
  };
  bindCandidacyButtons();
  document.querySelectorAll("[data-signin-btn]").forEach((el) => { el.onclick = goSignIn; });
  const addSkill = document.getElementById("addSkillBtn");
  if (addSkill) addSkill.onclick = () => {
    const v = document.getElementById("skillInput").value.trim();
    if (!v) return toast("Γράψε μια ικανότητα.");
    me.skills = me.skills || [];
    if (!me.skills.includes(v)) me.skills.push(v);
    save(); render();
  };
  document.querySelectorAll("[data-del-skill]").forEach((el) => {
    el.onclick = () => { me.skills.splice(Number(el.getAttribute("data-del-skill")), 1); save(); render(); };
  });
  const addDegree = document.getElementById("addDegreeBtn");
  if (addDegree) addDegree.onclick = () => {
    const input = document.getElementById("degreeFile");
    const file = input.files && input.files[0];
    if (!file) return toast("Διάλεξε πρώτα αρχείο πτυχίου.");
    const record = { name: file.name, size: file.size, type: file.type, dataUrl: "" };
    const finish = () => {
      me.degrees = me.degrees || [];
      me.degrees.push(record);
      save(); render(); toast("Το πτυχίο προστέθηκε στο προφίλ. 🎓");
    };
    if (file.size <= 1500000) {
      const reader = new FileReader();
      reader.onload = () => { record.dataUrl = reader.result; finish(); };
      reader.onerror = finish;
      reader.readAsDataURL(file);
    } else {
      finish();
      toast("Μεγάλο αρχείο: κρατήθηκε μόνο το όνομα (τοπικό όριο).");
    }
  };
  document.querySelectorAll("[data-del-degree]").forEach((el) => {
    el.onclick = () => { me.degrees.splice(Number(el.getAttribute("data-del-degree")), 1); save(); render(); };
  });
  bindCircle(me); bindRecovery(me); bindSettings();
  const logout = document.getElementById("logoutBtn");
  if (logout) logout.onclick = () => {
    S.user = null; clearSessionMarker(); save(); render(); toast("Αποσυνδέθηκες.");
  };
}


// ---------------- Δίχτυ ασφαλείας / κύκλος ----------------
function circleCard(me) {
  const myAcc = accountByUsername(me.username);
  const circle = confirmedCircle(me.username);
  const pendingForMe = (myAcc && myAcc.vouches || []).filter((v) => v.status === "pending");
  return `
  <section class="card">
    <h3>🕸 Ο κύκλος μου — δίχτυ ασφαλείας</h3>
    <p class="muted">Δηλώνεις ποιους ξέρεις με το πραγματικό τους όνομα· εκείνοι επιβεβαιώνουν «ναι, τον/την ξέρω».
    Όσοι περισσότεροι του κύκλου σε επιβεβαιώνουν, τόσο πιο δύσκολο να προσποιηθεί κάποιος εσένα.</p>
    <p>${trustBadge(myAcc)}</p>
    ${circle.length ? `<p class="small">Επιβεβαιωμένος κύκλος (φίλοι — βλέπουν το πραγματικό σου όνομα, κι εσύ το δικό τους): ${circle.map((a) => esc(personDisplayName(a.username, a.name))).join(", ")}</p>` : ""}
    ${pendingForMe.length ? `<h4>Περιμένουν την επιβεβαίωσή σου</h4>` + pendingForMe.map((v) => `
      <div class="list-item"><span>${personHtml(v.byUser, v.byName)} λέει ότι σε ξέρει<br><span class="small">Το πραγματικό όνομα θα φανεί μετά την επιβεβαίωση.</span></span>
      <span><button class="btn green small-btn" data-confirm-vouch="${esc(v.byUser)}">Ναι, τον/την ξέρω</button>
      <button class="btn red small-btn" data-reject-vouch="${esc(v.byUser)}">Όχι</button></span></div>`).join("") : ""}
    <label for="knowsInput">Ξέρω επίσης… (ονόματα, ένα σε κάθε γραμμή)</label>
    <textarea id="knowsInput" rows="2" placeholder="π.χ. Μαρία Παπαδοπούλου">${esc((me.knowsNames || []).join("\n"))}</textarea>
    <button class="btn secondary" id="saveKnowsBtn">Αποθήκευση κύκλου</button>
  </section>`;
}
function bindCircle(me) {
  const saveKnows = document.getElementById("saveKnowsBtn");
  if (saveKnows) saveKnows.onclick = () => {
    me.knowsNames = document.getElementById("knowsInput").value
      .split(/[\n,]/).map((x) => x.trim()).filter(Boolean);
    const acc = ensureAccount(me); linkDeclaredKnows(acc);
    save(); render(); toast("Ο κύκλος σου αποθηκεύτηκε. Όσοι βρεθούν θα κληθούν να επιβεβαιώσουν.");
  };
  document.querySelectorAll("[data-confirm-vouch]").forEach((el) => {
    el.onclick = () => {
      const acc = accountByUsername(me.username);
      const v = (acc.vouches || []).find((x) => x.byUser === el.getAttribute("data-confirm-vouch"));
      if (v) v.status = "confirmed";
      save(); render();
      if (v) recordAction("vouch_confirm", { targetUsername: v.byUser, targetName: v.byName, fromName: me.name });
      toast("Επιβεβαιώθηκε. Το δίχτυ μεγαλώνει. 🕸");
    };
  });
  document.querySelectorAll("[data-reject-vouch]").forEach((el) => {
    el.onclick = () => {
      const acc = accountByUsername(me.username);
      acc.vouches = (acc.vouches || []).filter((x) => x.byUser !== el.getAttribute("data-reject-vouch"));
      save(); render();
    };
  });
}

// ---------------- Ανάκτηση λογαριασμού ----------------
function recoveryCard(me) {
  const others = S.accounts.filter((a) => a.username !== me.username);
  const myRequests = S.recoveries.filter((r) => r.newUser === me.username && r.status === "pending");
  const toConfirm = S.recoveries.filter((r) => r.status === "pending" &&
    r.newUser !== me.username && r.oldUser !== me.username &&
    !r.confirmations.includes(me.username) &&
    confirmedCircle(r.oldUser).some((a) => a.username === me.username));
  return `
  <section class="card">
    <h3>🔑 Ανάκτηση παλιού λογαριασμού</h3>
    <p class="muted">Ξέχασες τον κωδικό σου; Φτιάξε νέο λογαριασμό και ζήτα ανάκτηση του παλιού.
    Χρειάζονται <b>${RECOVERY_THRESHOLD} επιβεβαιώσεις</b> από τον επιβεβαιωμένο κύκλο του παλιού λογαριασμού.
    Τότε μεταφέρονται ιστορικό και συζητήσεις στον νέο και ο παλιός διαγράφεται.</p>
    ${myRequests.map((r) => {
      const old = accountByUsername(r.oldUser);
      return `<div class="rule">Ανάκτηση του <b>${esc(personDisplayName(r.oldUser, old && old.name))}</b>:
        <b>${r.confirmations.length}/${RECOVERY_THRESHOLD}</b> επιβεβαιώσεις
        <div class="progress"><div style="width:${Math.min(100, r.confirmations.length / RECOVERY_THRESHOLD * 100)}%"></div></div></div>`;
    }).join("")}
    ${toConfirm.map((r) => {
      const old = accountByUsername(r.oldUser); const neu = accountByUsername(r.newUser);
      return `<div class="list-item"><span>${personHtml(r.newUser, neu && neu.name)} ζητά ανάκτηση του
        <b>${esc(personDisplayName(r.oldUser, old && old.name))}</b> (${r.confirmations.length}/${RECOVERY_THRESHOLD})</span>
        <button class="btn green small-btn" data-confirm-recovery="${esc(r.id)}">Επιβεβαιώνω, είναι αυτός/ή</button></div>`;
    }).join("")}
    ${others.length ? `
    <label for="recoverOld">Παλιός λογαριασμός μου</label>
    <select id="recoverOld">${others.map((a) =>
      `<option value="${esc(a.username)}">${esc(personDisplayName(a.username, a.name))} — κύκλος ${confirmedCircle(a.username).length}</option>`).join("")}</select>
    <button class="btn secondary" id="requestRecoveryBtn">Αίτημα ανάκτησης</button>`
    : '<p class="small">Δεν υπάρχει άλλος λογαριασμός σε αυτή τη συσκευή ακόμα.</p>'}
  </section>`;
}
function completeRecovery(r) {
  const oldUser = r.oldUser, newUser = r.newUser;
  const old = accountByUsername(oldUser); const neu = accountByUsername(newUser);
  if (!old || !neu) return;
  // Μεταφορά ιστορικού
  S.goals.forEach((g) => { g.supporters = g.supporters.map((e) => e === oldUser ? newUser : e);
    if (g.createdBy === oldUser) g.createdBy = newUser; });
  S.projects.forEach((p) => {
    p.agree = [...new Set(p.agree.map((e) => e === oldUser ? newUser : e))];
    p.disagree = [...new Set(p.disagree.map((e) => e === oldUser ? newUser : e))];
    if (p.createdBy === oldUser) p.createdBy = newUser;
  });
  S.comments.forEach((c) => { if (c.authorUsername === oldUser) { c.authorUsername = newUser; c.authorName = neu.name; }
    c.mentions = [...new Set((c.mentions || []).map((u) => u === oldUser ? newUser : u))]; });
  (S.notifications || []).forEach((n) => {
    if (n.toUser === oldUser) n.toUser = newUser;
    if (n.fromUser === oldUser) { n.fromUser = newUser; n.fromName = neu.name; }
  });
  (S.deliberations || []).forEach((d) => { if (d.authorUsername === oldUser) { d.authorUsername = newUser; d.authorName = neu.name; } });
  S.messages.forEach((m) => {
    if (m.fromUser === oldUser) m.fromUser = newUser;
    if (m.toUser === oldUser) m.toUser = newUser;
  });
  S.accounts.forEach((a) => (a.vouches || []).forEach((v) => {
    if (v.byUser === oldUser) { v.byUser = newUser; v.byName = neu.name; }
  }));
  neu.vouches = [...(neu.vouches || []),
    ...(old.vouches || []).filter((v) => v.byUser !== newUser &&
      !(neu.vouches || []).some((x) => x.byUser === v.byUser))];
  if (!neu.photo && old.photo) neu.photo = old.photo;
  neu.skills = [...new Set([...(neu.skills || []), ...(old.skills || [])])];
  neu.degrees = [...(neu.degrees || []), ...(old.degrees || [])];
  neu.knowsNames = [...new Set([...(neu.knowsNames || []), ...(old.knowsNames || [])])];
  neu.guardianCandidate = !!(neu.guardianCandidate || neu.guardianVolunteer || old.guardianCandidate || old.guardianVolunteer);
  neu.guardianVolunteer = neu.guardianCandidate;
  neu.guardianCandidateTs = neu.guardianCandidateTs || old.guardianCandidateTs || 0;
  neu.coordinatorCandidate = !!(neu.coordinatorCandidate || old.coordinatorCandidate);
  neu.coordinatorCandidateTs = neu.coordinatorCandidateTs || old.coordinatorCandidateTs || 0;
  if (old.connected) { neu.connected = true; neu.municipality = old.municipality; }
  removeConnection(oldUser);
  if (neu.connected) upsertConnection(neu);
  if (S.user && S.user.username === newUser) {
    S.user = { ...S.user, municipality: neu.municipality, connected: neu.connected,
      skills: neu.skills, degrees: neu.degrees, guardianVolunteer: neu.guardianVolunteer,
      guardianCandidate: neu.guardianCandidate, guardianCandidateTs: neu.guardianCandidateTs,
      coordinatorCandidate: neu.coordinatorCandidate, coordinatorCandidateTs: neu.coordinatorCandidateTs,
      photo: neu.photo || "", knowsNames: neu.knowsNames };
  }
  S.accounts = S.accounts.filter((a) => a.username !== oldUser); // ο παλιός διαγράφεται
  r.status = "completed"; r.completedTs = Date.now();
}
function bindRecovery(me) {
  const req = document.getElementById("requestRecoveryBtn");
  if (req) req.onclick = () => {
    const oldUser = document.getElementById("recoverOld").value;
    if (S.recoveries.some((r) => r.oldUser === oldUser && r.newUser === me.username && r.status === "pending"))
      return toast("Υπάρχει ήδη εκκρεμές αίτημα ανάκτησης.");
    S.recoveries.push({ id: uid(), oldUser, newUser: me.username, confirmations: [], status: "pending", ts: Date.now() });
    save(); render();
    toast(`Το αίτημα στάλθηκε στον κύκλο του παλιού λογαριασμού. Χρειάζονται ${RECOVERY_THRESHOLD} επιβεβαιώσεις.`);
  };
  document.querySelectorAll("[data-confirm-recovery]").forEach((el) => {
    el.onclick = () => {
      const r = S.recoveries.find((x) => x.id === el.getAttribute("data-confirm-recovery"));
      if (!r || r.status !== "pending") return;
      if (!confirmedCircle(r.oldUser).some((a) => a.username === me.username))
        return toast("Μόνο ο επιβεβαιωμένος κύκλος του παλιού λογαριασμού μπορεί να επιβεβαιώσει.");
      if (!r.confirmations.includes(me.username)) r.confirmations.push(me.username);
      if (r.confirmations.length >= RECOVERY_THRESHOLD) {
        completeRecovery(r); save(); render();
        toast("🎉 Ανάκτηση ολοκληρώθηκε: ιστορικό και συζητήσεις μεταφέρθηκαν, ο παλιός λογαριασμός διαγράφηκε.");
      } else {
        save(); render();
        toast(`Επιβεβαιώθηκε (${r.confirmations.length}/${RECOVERY_THRESHOLD}).`);
      }
    };
  });
}

// ---------------- Ιδιωτικά μηνύματα ----------------
function conversationsFor(username) {
  const map = new Map();
  S.messages.filter((m) => m.fromUser === username || m.toUser === username)
    .sort((a, b) => a.ts - b.ts)
    .forEach((m) => {
      const other = m.fromUser === username ? m.toUser : m.fromUser;
      if (!map.has(other)) map.set(other, []);
      map.get(other).push(m);
    });
  return [...map.entries()].map(([other, msgs]) => ({ other, msgs, last: msgs[msgs.length - 1] }))
    .sort((a, b) => b.last.ts - a.last.ts);
}
function viewMessages() {
  const me = S.user;
  if (!me) return `<section class="card"><h2>💬 Μηνύματα</h2>
    <p class="muted">Συνδέσου πρώτα από την Αρχική για ιδιωτικά μηνύματα.</p></section>${authCard()}`;
  if (ui.chatWith) return viewChat(ui.chatWith);
  const convs = conversationsFor(me.username);
  const citizens = S.accounts.filter((a) => a.username !== me.username);
  return `
  ${notificationsCard()}
  <section class="card">
    <h2>💬 Ιδιωτικά μηνύματα</h2>
    <p class="muted">Συζητήσεις 1-προς-1 με πολίτες. Οι συζητήσεις ανήκουν στο ιστορικό σου και ανακτώνται με τον κύκλο σου.</p>
    ${convs.length ? convs.map((c) => {
      const a = accountByUsername(c.other);
      return `<div class="list-item chat-row" data-chat="${esc(c.other)}">
        <span>${personHtml(c.other, a && a.name)}<br>
        <span class="small">${c.last.fromUser === me.username ? "Εσύ: " : ""}${esc(c.last.text.slice(0, 60))}</span></span>
        <span class="small">${new Date(c.last.ts).toLocaleDateString("el-GR")}</span></div>`;
    }).join("") : '<p class="muted">Καμία συζήτηση ακόμα. Ξεκίνα μία από τη λίστα πολιτών παρακάτω.</p>'}
  </section>
  <section class="card">
    <h3>🕸 Πολίτες & δίχτυ ασφαλείας</h3>
    <p class="small">Πάτα «Τον/την ξέρω» για όσους γνωρίζεις πραγματικά — θα κληθούν να το επιβεβαιώσουν.</p>
    ${citizens.length ? citizens.map((a) => {
      const myVouch = (a.vouches || []).find((v) => v.byUser === me.username);
      return `<div class="list-item"><span>${personHtml(a.username, a.name)} · Δήμος ${esc(a.municipality)}<br>${trustBadge(a)}</span>
      <span class="btn-col">
        <button class="btn secondary small-btn" data-chat="${esc(a.username)}">💬 Μήνυμα</button>
        ${myVouch
          ? `<span class="small">${myVouch.status === "confirmed" ? "✓ Τον/την ξέρεις" : "⏳ Περιμένει επιβεβαίωση"}</span>`
          : `<button class="btn green small-btn" data-know="${esc(a.username)}">Τον/την ξέρω</button>`}
      </span></div>`;
    }).join("") : '<p class="muted">Κανένας άλλος πολίτης σε αυτή τη συσκευή ακόμα. Μοίρασε το QR από την Αρχική!</p>'}
  </section>`;
}
function viewChat(otherUser) {
  const me = S.user;
  const a = accountByUsername(otherUser);
  const msgs = S.messages
    .filter((m) => (m.fromUser === me.username && m.toUser === otherUser) ||
                   (m.fromUser === otherUser && m.toUser === me.username))
    .sort((x, y) => x.ts - y.ts);
  return `
  <button class="back-link" id="backChats">← Μηνύματα</button>
  <section class="card">
    <h3>${personHtml(otherUser, a && a.name, "person-avatar-lg")}</h3>
    <p>${trustBadge(a)}</p>
    <div class="chat-box">
      ${msgs.length ? msgs.map((m) => `
        <div class="msg ${m.fromUser === me.username ? "mine" : "theirs"}">${esc(m.text)}
          <div class="msg-time">${new Date(m.ts).toLocaleString("el-GR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}</div>
        </div>`).join("") : '<p class="muted">Καμία ανταλλαγή ακόμα. Πες ένα γεια!</p>'}
    </div>
    <label for="msgInput">Μήνυμα</label>
    <textarea id="msgInput" rows="2" placeholder="Γράψε ιδιωτικό μήνυμα…"></textarea>
    <button class="btn" id="sendMsgBtn">Αποστολή</button>
    <p class="small">Τοπικά δεδομένα σε αυτή την έκδοση· με backend τα μηνύματα θα φτάνουν σε πραγματικό χρόνο.</p>
  </section>`;
}
function bindMessages() {
  bindAuth(); bindMentionLinks();
  document.querySelectorAll("[data-notification]").forEach((el) => {
    el.onclick = () => {
      const n = (S.notifications || []).find((x) => x.id === el.getAttribute("data-notification"));
      if (!n) return;
      n.read = true; save();
      if (n.projectId) { ui.tab = "projects"; openProjectComments(n.projectId); }
      else { ui.tab = "goals"; openGoal(n.goalId, "comments"); }
      const item = document.getElementById("comment-" + n.commentId);
      if (item) requestAnimationFrame(() =>
        item.scrollIntoView({ behavior: "smooth", block: "center" }));
    };
  });
  const markRead = document.getElementById("markMentionsReadBtn");
  if (markRead) markRead.onclick = () => {
    myNotifications().forEach((n) => { n.read = true; });
    save(); render(); toast("Οι ειδοποιήσεις σημειώθηκαν ως διαβασμένες.");
  };
  document.querySelectorAll("[data-chat]").forEach((el) => {
    el.onclick = () => { ui.chatWith = el.getAttribute("data-chat"); render(); window.scrollTo(0, 0); };
  });
  document.querySelectorAll("[data-know]").forEach((el) => {
    el.onclick = () => {
      const target = accountByUsername(el.getAttribute("data-know"));
      const meAcc = ensureAccount(S.user);
      if (target && meAcc) { requestVouch(meAcc, target); save(); render();
        recordAction("vouch_request", { targetUsername: target.username, targetName: target.name, fromName: meAcc.name });
        toast("Στάλθηκε: ο/η @" + target.username + " θα κληθεί να επιβεβαιώσει ότι σε ξέρει."); }
    };
  });
  const back = document.getElementById("backChats");
  if (back) back.onclick = () => { ui.chatWith = null; render(); };
  const send = document.getElementById("sendMsgBtn");
  if (send) send.onclick = () => {
    const text = document.getElementById("msgInput").value.trim();
    if (!text) return toast("Γράψε ένα μήνυμα πρώτα.");
    S.messages.push({ id: uid(), fromUser: S.user.username, toUser: ui.chatWith, text, ts: Date.now() });
    save(); render();
  };
}

// ---------------- Render / πλοήγηση ----------------
function unreadCount() {
  if (!S.user) return 0;
  return S.messages.filter((m) => m.toUser === S.user.username &&
    m.ts > (S.lastReadMessages || 0)).length + unreadMentionCount();
}
function notificationsCard() {
  const list = myNotifications();
  if (!list.length) return "";
  const unread = list.filter((n) => !n.read).length;
  return `
  <section class="card" id="notificationsSection">
    <div class="row"><h3>🔔 Ειδοποιήσεις αναφορών</h3>
      ${unread ? `<span class="badge">${unread} νέες</span>` : ""}</div>
    <p class="small">Όταν κάποιος σε αναφέρει με <b>@${esc(S.user.username)}</b> σε σχόλιο, εμφανίζεται εδώ.</p>
    ${list.slice(0, 20).map((n) => {
      const goal = S.goals.find((g) => g.id === n.goalId);
      const proj = n.projectId ? S.projects.find((p) => p.id === n.projectId) : null;
      const where = proj ? `έργο «${proj.title}»` : goal ? `στόχο «${goal.title}»` : "σχόλιο";
      return `<div class="list-item notification-item ${n.read ? "" : "unread"}" data-notification="${esc(n.id)}" role="button" tabindex="0">
        <span>${n.read ? "💬" : "🔔"} ${personHtml(n.fromUser, n.fromName)} σε ανέφερε σε ${esc(where)}<br>
        <span class="small">${esc(String(n.text).slice(0, 90))}</span></span>
        <span class="small">${new Date(n.ts).toLocaleDateString("el-GR")}</span></div>`;
    }).join("")}
    ${unread ? '<button type="button" class="btn secondary" id="markMentionsReadBtn">Σημείωση όλων ως διαβασμένων</button>' : ""}
  </section>`;
}
function renderHeader() {
  const el = document.getElementById("headerUser");
  const badge = document.getElementById("msgBadge");
  const avatar = document.getElementById("headerAvatar");
  const unread = unreadCount();
  if (badge) { badge.hidden = !unread; badge.textContent = unread > 9 ? "9+" : String(unread); }
  if (avatar) avatar.innerHTML = S.user
    ? personAvatarHtml(S.user.username, S.user.name, "person-avatar-header")
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="3.6"/><path d="M5 20c1.4-3.4 4-5 7-5s5.6 1.6 7 5"/></svg>';
  document.querySelectorAll("[data-tab]").forEach((t) => {
    const tab = t.getAttribute("data-tab");
    t.classList.toggle("active", tab === ui.tab);
    if (t.classList.contains("header-action"))
      t.classList.toggle("on", tab === ui.tab);
  });
  if (!el) return;
  el.innerHTML = S.user
    ? `<span class="header-name">@${esc(S.user.username)}</span>` +
      (isModerator() ? '<span class="badge">Moderator</span>' : "")
    : "";
}
function render() {
  try { renderInner(); }
  catch (err) { showFatalError(err); }
}
function renderInner() {
  if (document.body) document.body.classList.toggle("reels-mode", ui.tab === "goals" && !ui.goalId);
  if (ui.tab === "messages" && S.user) { S.lastReadMessages = Date.now(); save(); }
  renderHeader();
  const app = document.getElementById("app");
  if (ui.tab === "home") { app.innerHTML = viewHome(); bindHome(); }
  else if (ui.tab === "goals") { app.innerHTML = viewGoals(); bindGoals(); }
  else if (ui.tab === "projects") { app.innerHTML = viewProjects(); if (ui.projectId) bindGoals(); else bindProjects(); }
  else if (ui.tab === "map") { app.innerHTML = viewMap(); bindMap(); }
  else if (ui.tab === "messages") { app.innerHTML = viewMessages(); bindMessages(); }
  else if (ui.tab === "profile") { app.innerHTML = viewProfile(); bindProfile(); }
  else if (ui.tab === "coordinators") { app.innerHTML = viewCoordinators(); bindCoordinators(); }
}
document.querySelectorAll("[data-tab]").forEach((t) => {
  t.onclick = () => {
    ui.tab = t.getAttribute("data-tab");
    if (ui.tab !== "goals") ui.goalId = null;
    ui.projectId = null;
    render(); window.scrollTo(0, 0);
  };
});

// PWA: service worker για offline + εγκατάσταση
if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  window.addEventListener("load", () => {
    let refreshing = false;
    navigator.serviceWorker.addEventListener("controllerchange", () => {
      if (refreshing) return; refreshing = true; location.reload();
    });
    navigator.serviceWorker.register("sw.js?v=15", { updateViaCache: "none" })
      .then((reg) => reg.update()).catch(() => {});
  });
}
let installPrompt = null;
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault();
  installPrompt = e;
  toast("Μπορείς να εγκαταστήσεις την εφαρμογή: μενού Chrome ⋮ → «Προσθήκη στην αρχική οθόνη».");
});

function showFatalError(err) {
  const appEl = document.getElementById("app");
  if (!appEl) return;
  appEl.innerHTML =
    '<section class="card"><h2>Κάτι κόλλησε στην εκκίνηση</h2>' +
    '<p>Τα τοπικά δεδομένα αυτής της συσκευής ίσως είναι παλιά ή χαλασμένα. ' +
    'Πάτα «Επαναφορά» για να καθαρίσουν και να ξαναφορτώσει η εφαρμογή από την αρχή.</p>' +
    '<button class="btn" id="fatalResetBtn">Επαναφορά</button>' +
    '<p class="small">' + esc(err && err.message ? err.message : String(err || "")) + '</p></section>';
  const b = document.getElementById("fatalResetBtn");
  if (b) b.onclick = function () {
    try { localStorage.removeItem(LS_KEY); } catch (e) {}
    const done = function () { location.reload(); };
    try {
      const jobs = [];
      if ("caches" in window) jobs.push(caches.keys().then((ks) => Promise.all(ks.map((k) => caches.delete(k)))));
      if ("serviceWorker" in navigator) jobs.push(navigator.serviceWorker.getRegistrations()
        .then((rs) => Promise.all(rs.map((r) => r.unregister()))));
      Promise.all(jobs).then(done, done);
    } catch (e) { done(); }
  };
}
function boot() {
  try {
    enforceRememberMe(); // χωρίς «να με θυμάσαι» και χωρίς session marker -> αποσύνδεση
    migrate();
    render();
    ensureMyKeys().then(() => syncNow());
  } catch (err) {
    try { S = seedState(); render(); }
    catch (err2) { showFatalError(err); }
  }
}
boot();
