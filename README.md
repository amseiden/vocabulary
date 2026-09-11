# La Bible · Vocabulaire — Ghid complet de instalare

Acest ghid e scris pentru cineva **fără cunoștințe de web development**. Îți spune fiecare clic și fiecare comandă. Termenii de interfață și comenzile sunt lăsate în **engleză**, fiindcă Mac-ul și site-urile tale sunt în engleză — caută exact cuvintele îngroșate.

> **Ce vei obține:** un site public (linkul tău `https://ceva.netlify.app`) unde **oricine** poate vedea și învăța vocabularul, iar **doar tu** (cu o parolă) poți adăuga cuvinte noi — traduse automat de un AI gratuit.

---

## 0. Cum funcționează (harta rapidă)

Trei servicii gratuite lucrează împreună:

| Serviciu | Ce face | Analogie |
|---|---|---|
| **Supabase** | baza de date (unde stau cuvintele) | dulapul cu fișe |
| **Groq** | AI-ul care generează traducerile | traducătorul |
| **Netlify** | găzduiește site-ul + partea securizată | clădirea + recepția cu parolă |
| **GitHub** | păstrează codul și istoricul modificărilor | biblioteca cu versiuni |

Fluxul pe care îl vei folosi mereu: **modifici codul → îl trimiți pe GitHub → Netlify publică automat.**

---

## 1. Pregătește conturile (toate gratuite)

Fă-ți cont pe fiecare (poți folosi „Sign in with Google/GitHub" ca să fie rapid):

1. **GitHub** → https://github.com
2. **Supabase** → https://supabase.com
3. **Groq** → https://console.groq.com
4. **Netlify** → https://netlify.com (loghează-te cu contul GitHub — e mai simplu mai târziu)

---

## 2. Baza de date (Supabase)

1. Intră pe https://supabase.com și apasă **New project**.
2. Alege un nume (ex. `labible`), o **Database Password** (notează-o undeva) și o **Region** apropiată de tine (ex. `Central EU`). Apasă **Create new project** și așteaptă ~1 minut.
3. În stânga, deschide **SQL Editor** → apasă **+ New query**.
4. Deschide fișierul `db/schema.sql` din proiect (cu TextEdit sau orice editor), **copiază tot**, lipește în editorul Supabase și apasă **Run** (sau `Cmd`+`Enter`). Trebuie să scrie *Success*.
5. Din nou **+ New query** → deschide `db/seed.sql`, copiază tot, lipește, **Run**. Asta încarcă cele **94 de cuvinte** de pornire.
6. Verifică: în stânga **Table Editor** → tabelul `words` → trebuie să vezi cuvintele.
7. Ia cheile: în stânga jos **Project Settings** (roata dințată) → **API** (sau **API Keys**). Notează trei lucruri:
   - **Project URL** — arată ca `https://abcdxyz.supabase.co`
   - cheia **anon** / **public** (sau **Publishable**) — asta e **publică**, e ok să fie văzută
   - cheia **service_role** / **secret** — asta e **SECRETĂ**, nu o pune niciodată în cod

> Dacă vezi și chei „noi" (Publishable/Secret) și „vechi" (anon/service_role), oricare pereche merge: una publică + una secretă.

---

## 3. AI-ul de traducere (Groq)

1. Intră pe https://console.groq.com
2. În meniu → **API Keys** → **Create API Key** → dă-i un nume (ex. `labible`) → **Submit**.
3. **Copiază cheia acum** și pune-o undeva temporar (Notes) — nu o mai vezi a doua oară.

---

## 4. Pune codul pe GitHub — calea SIMPLĂ (fără Terminal)

Vom folosi aplicația **GitHub Desktop** (cu ferestre și butoane, fără comenzi).

1. Descarcă **GitHub Desktop** de la https://desktop.github.com → deschide `.zip`-ul descărcat → trage aplicația în **Applications** → deschide-o și loghează-te cu contul GitHub.
2. Dezarhivează proiectul (`labible-vocab.zip`) făcând dublu-clic pe el. Vei avea un folder `labible-vocab`. Reține unde e (ex. în **Downloads**).
3. În GitHub Desktop: meniul de sus **File** → **Add local repository…** → **Choose…** → alege folderul `labible-vocab` → **Add repository**.
   - Dacă apare mesajul *"This directory does not appear to be a Git repository"*, apasă butonul **create a repository** din același mesaj → apoi **Create repository**.
4. Sus vei vedea toate fișierele ca „modificări". Jos-stânga, la **Summary**, scrie ceva (ex. `Prima versiune`) și apasă **Commit to main**.
5. Sus apasă **Publish repository**.
   - **Debifează** „Keep this code private" DOAR dacă vrei ca oricine să vadă codul (nu datele — codul nu conține secrete). Poți lăsa **privat**, e ok.
   - Apasă **Publish repository**.

Gata — codul e pe GitHub. (Fișierul cu secrete `.env` și `config.js` sunt ignorate automat, deci nu pleacă nimic secret.)

> **Alternativă în Terminal** (doar dacă preferi): deschide **Terminal** (`Cmd`+`Space`, scrie `Terminal`, Enter), apoi:
> ```bash
> cd ~/Downloads/labible-vocab
> git init
> git add .
> git commit -m "Prima versiune"
> git branch -M main
> git remote add origin https://github.com/NUMELE-TAU/labible-vocab.git
> git push -u origin main
> ```
> (Creează întâi un repo gol pe GitHub cu **New repository**, apoi înlocuiește `NUMELE-TAU`.)

---

## 5. Publică site-ul (Netlify) + secretele

1. Intră pe https://netlify.com, logat cu GitHub.
2. Apasă **Add new site** → **Import an existing project**.
3. **Deploy with GitHub** → dacă cere, **Authorize** / **Configure** accesul la repo-uri → alege repo-ul `labible-vocab`.
4. La pagina de setări (**Build settings**) nu schimba nimic — sunt citite automat din `netlify.toml`:
   - **Build command**: `node scripts/gen-config.mjs`
   - **Publish directory**: `.`
5. Înainte de deploy, apasă **Add environment variables** (sau lasă deploy-ul să pice o dată și adaugă-le apoi la **Site configuration → Environment variables → Add a variable**). Adaugă EXACT aceste nume și valorile tale:

   | Key (numele) | Value (valoarea) |
   |---|---|
   | `SUPABASE_URL` | Project URL de la Supabase |
   | `SUPABASE_ANON_KEY` | cheia **anon/public** |
   | `SUPABASE_SERVICE_KEY` | cheia **service_role** (secretă) |
   | `GROQ_API_KEY` | cheia de la Groq |
   | `ADMIN_PASSWORD` | o parolă inventată de tine (cu ea vei adăuga cuvinte) |
   | `GROQ_MODEL` | `llama-3.3-70b-versatile` *(opțional)* |

6. Apasă **Deploy site** (sau **Deploys → Trigger deploy → Deploy site** dacă ai adăugat variabilele după primul deploy — e nevoie ca deploy-ul să le „prindă").
7. Când scrie **Published**, apasă pe linkul de sus (ex. `https://random-name-123.netlify.app`). Poți schimba numele din **Site configuration → Change site name**.

---

## 6. Cum folosești aplicația

- **Oricine** deschide linkul: vede lista, caută, filtrează (★ / capitol), folosește modul **Cartes** (cartonașe).
- **Tu, ca să adaugi**: apasă **🔒** (dreapta-sus) → scrie `ADMIN_PASSWORD` (parola pusă la Netlify) → apare butonul **＋ Ajouter**.
  - În **＋ Ajouter**: scrie **Chapitre** (ex. `20`) și **Mots** (câte unul pe linie) → **Générer les traductions** (Groq traduce) → verifici → **Enregistrer**.
  - Cuvintele apar imediat în listă. Duplicatele nu se dublează — li se adaugă doar noua referință.

---

## 7. Cum faci modificări și upgrade-uri (de fiecare dată)

Ori de câte ori vrei să schimbi ceva (design, o funcție nouă etc.):

**Calea simplă (GitHub Desktop):**
1. Modifică fișierele în folderul `labible-vocab` (sau cere-mi mie să le modific și înlocuiește fișierele).
2. Deschide **GitHub Desktop** → vei vedea modificările → scrie un **Summary** → **Commit to main** → **Push origin**.
3. Netlify publică **automat** în ~1 minut. Reîncarcă site-ul.

**Test local înainte de publicare (opțional, avansat):** vezi secțiunea 9.

---

## 8. Depanare (probleme frecvente)

- **Site-ul zice „Configuration Supabase manquante".** Lipsesc `SUPABASE_URL`/`SUPABASE_ANON_KEY` la Netlify, sau ai adăugat variabilele DUPĂ deploy fără să redeployezi. Mergi la **Deploys → Trigger deploy → Deploy site**.
- **La „Générer" zice „Mot de passe incorrect".** Parola introdusă în 🔒 nu e egală cu `ADMIN_PASSWORD` de la Netlify. Verifică-le (fără spații în plus).
- **La „Générer" apare o eroare de la Groq.** Cheia `GROQ_API_KEY` e greșită/expirată, sau modelul nu mai există — pune `GROQ_MODEL=llama-3.3-70b-versatile`.
- **Nu se salvează („Échec de l'enregistrement").** Verifică `SUPABASE_SERVICE_KEY` (cheia service_role) și că ai rulat `db/schema.sql` în Supabase.
- **Lista e goală.** Ai rulat `db/seed.sql`? Verifică în Supabase → **Table Editor → words**.
- **GitHub Desktop nu vede folderul ca repo.** Folosește linkul **create a repository** din mesaj, apoi **Create repository**.

---

## 9. (Opțional) Test local pe Mac — pentru cine vrea să încerce înainte de a publica

Asta cere câteva unelte în **Terminal** (`Cmd`+`Space` → scrie `Terminal` → Enter).

1. **Homebrew** (managerul de pachete pentru Mac) — dacă nu-l ai, rulează comanda oficială de pe https://brew.sh, apoi:
   ```bash
   brew install node git
   ```
2. **Netlify CLI**:
   ```bash
   npm install -g netlify-cli
   ```
3. Intră în folderul proiectului și creează fișierul de variabile locale:
   ```bash
   cd ~/Downloads/labible-vocab
   cp .env.example .env
   open -e .env            # completează valorile, salvează (Cmd+S), închide
   ```
4. Pornește serverul local (site + funcții + generează `config.js` din `.env`):
   ```bash
   netlify dev
   ```
   Se deschide o adresă locală (ex. `http://localhost:8888`). Testează acolo. `Ctrl`+`C` oprește.

> Notă: fără `netlify dev`, dacă deschizi `index.html` direct în browser, partea de „Ajouter" nu funcționează (are nevoie de funcții). Pentru un test static rapid poți face `cp config.example.js config.js` și completa valorile publice — dar tot fără adăugare.

---

## 10. Structura proiectului (ce e fiecare fișier)

```
index.html                 pagina (interfața)
config.example.js          model de config pentru test local static
config.js                  generat automat la build (NU se pune pe GitHub)
scripts/gen-config.mjs     scrie config.js din variabilele de mediu
netlify/functions/api.js   partea securizată: cheamă Groq + scrie în Supabase (verifică parola)
netlify.toml               setările Netlify (build, funcții, Node 20)
db/schema.sql              creează tabelul + regula de „citire publică"
db/seed.sql                cele 94 de cuvinte inițiale
.env.example               model pentru secretele locale (copiezi în .env)
.gitignore                 spune ce să NU trimită pe GitHub (secrete)
package.json / .nvmrc      setări tehnice (versiune Node etc.)
```

---

## 11. Glosar (termeni pe scurt)

- **Repository (repo):** folderul proiectului urmărit de Git/GitHub.
- **Commit:** o „poză" salvată a modificărilor, cu o descriere.
- **Push:** trimiterea commit-urilor pe GitHub.
- **Deploy:** publicarea site-ului (Netlify o face automat la fiecare push).
- **Environment variable:** o setare secretă/config ținută în afara codului (la Netlify).
- **anon key:** cheie publică Supabase (doar citire, sigură de expus).
- **service_role key:** cheie secretă Supabase (scriere) — doar în Netlify.
- **serverless function:** un mic program pe server (Netlify) care ține secretele și face treaba sensibilă.

---

### Securitate — pe scurt
Nu pune niciodată cheile **service_role**, **Groq** sau **parola** în cod sau pe GitHub. Ele stau doar în **Netlify → Environment variables** (și, pentru test local, în `.env`, care e ignorat de git). Dacă bănuiești că o cheie s-a scurs, regenereaz-o din serviciul respectiv și actualizeaz-o în Netlify.

Dacă te blochezi la orice pas, spune-mi exact la ce pas ești și ce mesaj vezi — te scot din impas.
