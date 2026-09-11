// Génère config.js à partir des variables d'environnement (build Netlify ou `netlify dev`).
// La clé "anon" et l'URL Supabase sont publiques — pas de secret ici.
import { writeFileSync } from "node:fs";

const url  = process.env.SUPABASE_URL || "";
const anon = process.env.SUPABASE_ANON_KEY || "";

const js =
`window.LABIBLE_CONFIG = {
  SUPABASE_URL: ${JSON.stringify(url)},
  SUPABASE_ANON_KEY: ${JSON.stringify(anon)},
  API_BASE: "/.netlify/functions"
};
`;
writeFileSync("config.js", js);
console.log("config.js généré" + (url ? "" : " (SUPABASE_URL vide — vérifie tes variables d'environnement)"));
