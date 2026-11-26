// LA BIBLE · Vocabulaire — fonction serverless (Netlify)
// Gère : "translate" (Groq) et "save" (upsert Supabase). Protégée par mot de passe.
// Variables d'environnement requises (Netlify → Site settings → Environment variables) :
//   SUPABASE_URL, SUPABASE_SERVICE_KEY, GROQ_API_KEY, ADMIN_PASSWORD
//   GROQ_MODEL (optionnel, défaut: openai/gpt-oss-120b)

const JSON_HEADERS = { "Content-Type": "application/json" };

function stripAcc(s){ return (s||"").normalize("NFD").replace(/[̀-ͯ]/g,""); }
function sortkey(s){ return stripAcc((s||"").toLowerCase().replace(/^[a-zà-ÿ]{1,3}'/,"")); }
function slugify(s){ const x=stripAcc((s||"").toLowerCase()).replace(/[^a-z0-9]+/g,"-").replace(/^-+|-+$/g,""); return x||"x"; }
function chapterOf(r){ if(!r) return null; let m=/(\d+)\s*:/.exec(r); if(!m) m=/(\d+)/.exec(r); return m?parseInt(m[1],10):null; }

function reply(statusCode, obj){ return { statusCode, headers: JSON_HEADERS, body: JSON.stringify(obj) }; }

exports.handler = async (event) => {
  if (event.httpMethod !== "POST") return reply(405, { error: "method_not_allowed" });

  let body;
  try { body = JSON.parse(event.body || "{}"); } catch(e){ return reply(400, { error: "bad_json" }); }

  const { action, password } = body;
  if (!process.env.ADMIN_PASSWORD || password !== process.env.ADMIN_PASSWORD)
    return reply(401, { error: "unauthorized" });

  try {
    if (action === "translate") return await translate(body);
    if (action === "save")      return await save(body);
    return reply(400, { error: "unknown_action" });
  } catch (e) {
    return reply(500, { error: "server_error", detail: String(e && e.message || e) });
  }
};

// ---- Groq : générer les traductions ----
async function translate({ chapter, words, book, abbr }) {
  const chap = parseInt(chapter, 10);
  const list = (Array.isArray(words) ? words : []).map(w => String(w).trim()).filter(Boolean);
  if (!chap || !list.length) return reply(400, { error: "missing_input" });
  const bk = (book && String(book).trim()) || "Genèse";
  const ab = (abbr && String(abbr).trim()) || "Gn";

  const model = process.env.GROQ_MODEL || "openai/gpt-oss-120b";
  const sys = "Tu es un lexicographe. Tu remplis un tableau de vocabulaire français de la Bible " +
    "(traduction Segond 21, livre : " + bk + "). Tu réponds uniquement en JSON valide.";
  const user =
    "Pour chaque mot français ci-dessous, rencontré au chapitre " + chap + " du livre « " + bk + " » (Segond 21), produis un objet. " +
    "Réponds avec un objet JSON {\"items\":[ ... ]}, un objet par mot, dans le même ordre, chaque objet ayant EXACTEMENT ces champs :\n" +
    "- fr : le mot, orthographe et accents corrects (garde un préfixe élidé comme l', s', d' s'il existe)\n" +
    "- base : forme du dictionnaire (infinitif pour un verbe ; masculin singulier pour un nom/adjectif)\n" +
    "- cat : catégorie (nom, verbe, adjectif, adverbe, préposition, locution, participe)\n" +
    "- genre : 'm', 'f' ou 'm/f' pour un nom, sinon '—'\n" +
    "- hard : true si forme conjuguée irrégulière ou mot rare, sinon false\n" +
    "- ru : traduction russe (sens principaux, séparés par des virgules)\n" +
    "- ro : traduction roumaine (idem)\n" +
    "- en : traduction anglaise (idem)\n" +
    "IMPORTANT — minuscules : écris fr, base, ru, ro, en entièrement en minuscules (même si le mot saisi commence par une majuscule), SAUF les noms propres (personne, lieu, peuple) qui gardent leur majuscule initiale.\n" +
    "- ref : '" + ab + " " + chap + ":<verset>' si le verset est connu avec certitude, sinon '" + ab + " " + chap + " ?'. N'invente jamais de numéro de verset.\n" +
    "Exemple d'objet : {\"fr\":\"berger\",\"base\":\"berger\",\"cat\":\"nom\",\"genre\":\"m\",\"hard\":false,\"ru\":\"пастух\",\"ro\":\"cioban, păstor\",\"en\":\"shepherd\",\"ref\":\"" + ab + " " + chap + ":2\"}\n\n" +
    "Mots :\n" + list.join("\n");

  const r = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: { "Authorization": "Bearer " + process.env.GROQ_API_KEY, "Content-Type": "application/json" },
    body: JSON.stringify({
      model, temperature: 0.2,
      response_format: { type: "json_object" },
      messages: [ { role: "system", content: sys }, { role: "user", content: user } ]
    })
  });
  if (!r.ok) { const t = await r.text(); return reply(502, { error: "groq_error", detail: t.slice(0,300) }); }
  const data = await r.json();
  let items = [];
  try {
    const parsed = JSON.parse(data.choices[0].message.content);
    items = Array.isArray(parsed) ? parsed : (parsed.items || parsed.words || []);
  } catch(e){ return reply(502, { error: "groq_parse", detail: "réponse illisible" }); }

  const rows = items.filter(o => o && o.fr).map(o => ({
    fr: String(o.fr).trim(), base: String(o.base || o.fr).trim(), cat: String(o.cat||"").trim(),
    genre: (String(o.genre||"—").trim() || "—"), hard: !!o.hard,
    ru: String(o.ru||"").trim(), ro: String(o.ro||"").trim(), en: String(o.en||"").trim(),
    ref: String(o.ref || (ab + " " + chap + " ?")).trim()
  }));
  return reply(200, { rows });
}

// ---- Supabase : enregistrer (upsert) ----
async function save({ rows, book }) {
  if (!Array.isArray(rows) || !rows.length) return reply(400, { error: "no_rows" });
  const bk = (book && String(book).trim()) || "Genèse";
  const base = process.env.SUPABASE_URL.replace(/\/$/,"");
  const key = process.env.SUPABASE_SERVICE_KEY;
  const H = { "apikey": key, "Authorization": "Bearer " + key, "Content-Type": "application/json" };

  // documents à écrire, id/sort/chapter calculés côté serveur
  const docs = rows.filter(o => o && o.fr).map(o => ({
    id: slugify(o.fr), fr: String(o.fr).trim(), base: String(o.base||o.fr).trim(),
    cat: String(o.cat||"").trim(), genre: String(o.genre||"—").trim() || "—", hard: !!o.hard,
    ru: String(o.ru||"").trim(), ro: String(o.ro||"").trim(), en: String(o.en||"").trim(),
    ref: String(o.ref||"").trim(), sort: sortkey(o.fr), chapter: chapterOf(o.ref), book: bk
  }));

  // fusion des références pour les doublons existants (on garde le livre d'origine)
  const ids = docs.map(d => d.id);
  try {
    const q = base + "/rest/v1/words?select=id,ref,chapter,book&id=in.(" + ids.join(",") + ")";
    const er = await fetch(q, { headers: H });
    if (er.ok) {
      const ex = await er.json();
      const map = {}; ex.forEach(x => map[x.id] = x);
      docs.forEach(d => {
        const prev = map[d.id];
        if (prev) {
          if (prev.book) d.book = prev.book;                 // garde le livre d'origine
          if (prev.chapter != null) d.chapter = prev.chapter;
          if (prev.ref) {
            const ch = String(chapterOf(d.ref));
            d.ref = (ch !== "null" && prev.ref.indexOf(ch) < 0) ? (prev.ref + " · " + ch) : prev.ref;
          }
        }
      });
    }
  } catch(e){ /* fusion optionnelle : on continue */ }

  const w = await fetch(base + "/rest/v1/words", {
    method: "POST",
    headers: Object.assign({}, H, { "Prefer": "resolution=merge-duplicates,return=minimal" }),
    body: JSON.stringify(docs)
  });
  if (!w.ok) { const t = await w.text(); return reply(502, { error: "supabase_error", detail: t.slice(0,300) }); }
  return reply(200, { ok: true, count: docs.length });
}
