# Open Agora v2 — κοινός sync server

Μικρός Node server **χωρίς εξαρτήσεις** (μόνο Node.js ≥ 18). Είναι κοινός
πίνακας, όχι ιδιοκτήτης: δέχεται υπογεγραμμένες εγγραφές από τα κινητά των
πολιτών, επαληθεύει τις υπογραφές, τις αποθηκεύει **append-only** και τις
σερβίρει σε όλους. Δεν μπορεί να πλαστογραφήσει εγγραφή — αν αλλάξει έστω ένα
γράμμα, η υπογραφή σπάει. Οποιοσδήποτε μπορεί να στήσει αντίγραφο (mirror).

## Εκτέλεση τοπικά

```bash
cd server
node server.js            # http://localhost:8787
PORT=9000 node server.js  # άλλη θύρα
```

## API

| Route | Τι κάνει |
|---|---|
| `GET /health` | κατάσταση + μετρητής |
| `GET /counter` | συνδεδεμένοι (μοναδικοί συγγραφείς `connection`), παρονομαστής 9.044.676 |
| `GET /records?since=<seq>` | εγγραφές μετά το `seq` (για sync λήψης) |
| `POST /sync` `{records:[...]}` | αποστολή υπογεγραμμένων εγγραφών → `{accepted, rejected, seq}` |

Εγγραφή: `{id, type, payload, author, authorPublicKey (JWK P-256), timestamp, signature}`.
Η υπογραφή είναι ECDSA P-256 / SHA-256 πάνω στο canonical JSON των υπόλοιπων πεδίων.
Τύποι: `identity, connection, goal, goal_support, project, project_vote,
announcement, vouch_request, vouch_confirm, comment, candidacy, deliberation`.
Ανακοινώσεις δέχεται μόνο από moderator (`catscene13`).
Διπλότυπα id γίνονται δεκτά idempotent, δεν διπλογράφονται.

Τα δεδομένα μένουν στο `data/records.jsonl` (μία εγγραφή ανά γραμμή, append-only).
Backup = αντιγραφή αυτού του αρχείου. Mirror = τρέχεις τον ίδιο server με το ίδιο αρχείο.

## Ανέβασμα live (φθηνό VPS ~5€/μήνα)

1. Πάρε μικρό VPS (π.χ. Hetzner CX22 / οποιοδήποτε Linux) και domain ή subdomain,
   π.χ. `sync.example.gr` → IP του VPS.
2. Εγκατάστησε Node 20+ και αντίγραψε τον φάκελο `server/`.
3. Τρέξε μόνιμα με systemd ή pm2:
   ```bash
   cd server && PORT=8787 node server.js
   ```
4. Βάλε HTTPS μπροστά με Caddy (αυτόματο Let's Encrypt, 2 γραμμές):
   ```
   sync.example.gr {
       reverse_proxy localhost:8787
   }
   ```
   HTTPS είναι απαραίτητο: η PWA σερβίρεται από https και ο browser μπλοκάρει
   http sync (mixed content).
5. Στην εφαρμογή: Προφίλ/Ρυθμίσεις (γρανάζι πάνω δεξιά) → «Κοινός server» →
   βάλε `https://sync.example.gr` → Αποθήκευση → Συγχρονισμός τώρα.

Εναλλακτικά χωρίς VPS: οποιοδήποτε hosting που τρέχει Node (Render, Railway,
Fly.io κ.λπ.) με start command `node server/server.js` και persistent disk για
το `data/records.jsonl` (αλλιώς οι εγγραφές χάνονται σε restart — τα κινητά τις
ξαναστέλνουν από το outbox τους, αλλά όσες έχουν ήδη γίνει accepted δεν ξαναφεύγουν).

## Τι ΔΕΝ κάνει ο server

- Δεν κρατά κωδικούς, email ή χρήματα. Χρήματα μένουν στους φύλακες (≤100€).
- Δεν διαγράφει εγγραφές, έργα ή στόχους.
- Ιδιωτικά μηνύματα δεν περνούν από εδώ σε αυτή την έκδοση (μένουν τοπικά).
