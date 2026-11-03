// Cahier de textes – espace prof.
// Tout se passe dans le navigateur : rien n'est envoyé à un serveur.
// Le brouillon est gardé sur l'appareil du prof (localStorage).
"use strict";

const CLE_BROUILLON = "cdt-brouillon-prof";
const $ = id => document.getElementById(id);
let data = null;

// ---------- utilitaires ----------
function el(tag, attrs = {}, texte) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (texte !== undefined) e.textContent = texte;
  return e;
}
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const aujourdhui = () => iso(new Date());
const nouvelId = () => "d" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const joli = s => s ? new Date(s + "T12:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) : "—";
function statut(msg) { $("status").textContent = msg; setTimeout(() => { if ($("status").textContent === msg) $("status").textContent = ""; }, 4000); }

function sauver() {
  try { localStorage.setItem(CLE_BROUILLON, JSON.stringify(data)); } catch { /* sans importance */ }
}
function valide(d) {
  return d && Array.isArray(d.cours) && Array.isArray(d.devoirs);
}

// ---------- vigilance données personnelles ----------
// Détecte ce qui ressemble à des coordonnées. Ne remplace pas ta vigilance pour les prénoms !
const MOTIFS = [
  [/[^\s@]+@[^\s@]+\.[a-z]{2,}/i, "une adresse e-mail"],
  [/(?:\+33|0)\s*[1-9](?:[\s.-]*\d{2}){4}/, "un numéro de téléphone"],
  [/\b\d{1,4}\s*(?:bis|ter)?\s*,?\s*(?:rue|avenue|av\.|boulevard|bd|chemin|allée|impasse|place)\b/i, "une adresse postale"],
];
function verifierTexte(t) {
  for (const [re, quoi] of MOTIFS) if (re.test(t)) return quoi;
  return null;
}

// ---------- formulaire ----------
function remplirSelectCours() {
  const s = $("f-cours"); const val = s.value;
  s.replaceChildren(...data.cours.map(c => el("option", { value: c.id }, c.nom)));
  if (val && data.cours.some(c => c.id === val)) s.value = val;
}

function ligneLien(l = { texte: "", url: "" }) {
  const row = el("div", { class: "lien-row" });
  const t = el("input", { placeholder: "Texte du lien", maxlength: "80" }); t.value = l.texte || "";
  const u = el("input", { placeholder: "https://…", type: "url", inputmode: "url" }); u.value = l.url || "";
  const x = el("button", { type: "button", class: "btn danger", "aria-label": "Retirer ce lien" }, "✕");
  x.addEventListener("click", () => row.remove());
  row.append(t, u, x);
  $("f-liens").append(row);
}

function viderFormulaire() {
  $("form").reset();
  $("f-id").value = "";
  $("f-donne").value = aujourdhui();
  $("f-liens").replaceChildren();
  $("alerte").textContent = "";
  $("enregistrer").textContent = "Ajouter le devoir";
  $("annuler").hidden = true;
  remplirSelectCours();
}

function editer(dv) {
  $("f-id").value = dv.id;
  $("f-cours").value = dv.cours;
  $("f-donne").value = dv.donneLe || "";
  $("f-pour").value = dv.pour || "";
  $("f-titre").value = dv.titre || "";
  $("f-consigne").value = dv.consigne || "";
  $("f-liens").replaceChildren();
  (dv.liens || []).forEach(ligneLien);
  $("enregistrer").textContent = "Enregistrer la modification";
  $("annuler").hidden = false;
  $("form").scrollIntoView({ behavior: "smooth" });
}

$("form").addEventListener("submit", e => {
  e.preventDefault();
  $("alerte").textContent = "";
  const liens = [];
  for (const row of $("f-liens").children) {
    const [t, u] = row.querySelectorAll("input");
    const url = u.value.trim();
    if (!url) continue;
    let ok = false;
    try { ok = new URL(url).protocol === "https:"; } catch { ok = false; }
    if (!ok) { $("alerte").textContent = "Le lien « " + url + " » doit commencer par https://"; return; }
    liens.push({ texte: t.value.trim() || url, url });
  }
  const dv = {
    id: $("f-id").value || nouvelId(),
    cours: $("f-cours").value,
    donneLe: $("f-donne").value,
    pour: $("f-pour").value,
    titre: $("f-titre").value.trim(),
    consigne: $("f-consigne").value.trim(),
    liens,
  };
  const pb = verifierTexte(dv.titre + "\n" + dv.consigne + "\n" + liens.map(l => l.texte).join(" "));
  if (pb) { $("alerte").textContent = `Ton texte semble contenir ${pb}. Retire-le : ce site est public.`; return; }
  const i = data.devoirs.findIndex(d => d.id === dv.id);
  if (i >= 0) data.devoirs[i] = dv; else data.devoirs.push(dv);
  data.majLe = aujourdhui();
  sauver(); viderFormulaire(); afficherListe();
  statut(i >= 0 ? "Devoir modifié. Pense à publier." : "Devoir ajouté. Pense à publier.");
});
$("add-lien").addEventListener("click", () => ligneLien());
$("annuler").addEventListener("click", viderFormulaire);

// ---------- liste ----------
function afficherListe() {
  const nomDe = Object.fromEntries(data.cours.map(c => [c.id, c.nom]));
  const zone = $("liste"); zone.replaceChildren();
  const tri = [...data.devoirs].sort((a, b) => (b.pour || b.donneLe || "").localeCompare(a.pour || a.donneLe || ""));
  if (!tri.length) zone.append(el("p", { class: "empty" }, "Aucun devoir."));
  for (const dv of tri) {
    const c = el("article", { class: "card" });
    const meta = el("div", { class: "meta" });
    meta.append(el("span", { class: "pour" }, "Pour " + joli(dv.pour)), el("span", {}, nomDe[dv.cours] || "Cours supprimé"));
    const b = el("div", { class: "btns" });
    const m = el("button", { type: "button", class: "btn ghost" }, "Modifier");
    m.addEventListener("click", () => editer(dv));
    const s = el("button", { type: "button", class: "btn danger" }, "Supprimer");
    s.addEventListener("click", () => {
      if (!confirm("Supprimer « " + dv.titre + " » ?")) return;
      data.devoirs = data.devoirs.filter(d => d.id !== dv.id);
      data.majLe = aujourdhui(); sauver(); afficherListe(); statut("Supprimé. Pense à publier.");
    });
    b.append(m, s);
    c.append(meta, el("h3", {}, dv.titre), b);
    zone.append(c);
  }
}

// Minimisation : on ne garde pas d'historique inutile en ligne
$("nettoyer").addEventListener("click", () => {
  const limite = iso(new Date(Date.now() - 28 * 86400000));
  const avant = data.devoirs.length;
  data.devoirs = data.devoirs.filter(d => (d.pour || d.donneLe || "9") >= limite);
  const n = avant - data.devoirs.length;
  if (n) { data.majLe = aujourdhui(); sauver(); afficherListe(); }
  statut(n ? `${n} ancien(s) devoir(s) supprimé(s). Pense à publier.` : "Rien à nettoyer.");
});

// ---------- réglages ----------
function afficherReglages() {
  $("r-titre").value = data.titre || "";
  $("r-sous").value = data.sousTitre || "";
  const zone = $("r-cours"); zone.replaceChildren();
  for (const c of data.cours) {
    const row = el("div", { class: "lien-row cours-row" });
    const i = el("input", { maxlength: "60" }); i.value = c.nom;
    i.addEventListener("change", () => { c.nom = i.value.trim() || c.nom; sauver(); remplirSelectCours(); afficherListe(); });
    const x = el("button", { type: "button", class: "btn danger", "aria-label": "Supprimer ce cours" }, "✕");
    x.addEventListener("click", () => {
      const n = data.devoirs.filter(d => d.cours === c.id).length;
      if (!confirm(`Supprimer le cours « ${c.nom} »${n ? ` et ses ${n} devoir(s)` : ""} ?`)) return;
      data.cours = data.cours.filter(k => k.id !== c.id);
      data.devoirs = data.devoirs.filter(d => d.cours !== c.id);
      sauver(); toutAfficher();
    });
    row.append(i, x); zone.append(row);
  }
}
$("r-titre").addEventListener("change", e => { data.titre = e.target.value.trim(); sauver(); });
$("r-sous").addEventListener("change", e => { data.sousTitre = e.target.value.trim(); sauver(); });
$("add-cours").addEventListener("click", () => {
  const nom = prompt("Nom du cours (ex. FM cycle 1 – mercredi 14h)");
  if (!nom || !nom.trim()) return;
  if (verifierTexte(nom)) { alert("Ce nom semble contenir une coordonnée personnelle."); return; }
  data.cours.push({ id: "c" + Date.now().toString(36), nom: nom.trim() });
  sauver(); toutAfficher();
});

// ---------- publication ----------
function contenu() { return JSON.stringify(data, null, 2) + "\n"; }
$("telecharger").addEventListener("click", () => {
  const a = el("a", { class: "invisible", href: URL.createObjectURL(new Blob([contenu()], { type: "application/json" })), download: "devoirs.json" });
  document.body.append(a); a.click(); a.remove();
  statut("Fichier téléchargé.");
});
$("copier").addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(contenu()); statut("Contenu copié : colle-le dans GitHub."); }
  catch { statut("Copie impossible sur cet appareil : utilise « Télécharger »."); }
});
// Lien direct vers l'éditeur GitHub, déduit de l'adresse du site (pseudo.github.io/depot/)
(function lienGithub() {
  const m = location.hostname.match(/^([^.]+)\.github\.io$/);
  const depot = location.pathname.split("/").filter(Boolean)[0];
  if (!m || !depot) return;
  const a = $("github");
  a.href = `https://github.com/${m[1]}/${depot}/edit/main/devoirs.json`;
  a.hidden = false;
})();

// ---------- chargement ----------
async function enLigne() {
  const r = await fetch("devoirs.json", { cache: "no-store" });
  const d = await r.json();
  if (!valide(d)) throw new Error("format");
  return d;
}
$("recharger").addEventListener("click", async () => {
  if (!confirm("Remplacer ton brouillon par la version en ligne ?")) return;
  try { data = await enLigne(); sauver(); toutAfficher(); statut("Version en ligne chargée."); }
  catch { statut("Impossible de charger la version en ligne."); }
});
$("importer").addEventListener("change", async e => {
  const f = e.target.files[0]; if (!f) return;
  try {
    const d = JSON.parse(await f.text());
    if (!valide(d)) throw new Error();
    data = d; sauver(); toutAfficher(); statut("Fichier importé.");
  } catch { statut("Ce fichier n'est pas un devoirs.json valide."); }
  e.target.value = "";
});

function toutAfficher() { remplirSelectCours(); viderFormulaire(); afficherListe(); afficherReglages(); }

(async function demarrer() {
  try { const b = JSON.parse(localStorage.getItem(CLE_BROUILLON)); if (valide(b)) data = b; } catch { /* rien */ }
  if (!data) {
    try { data = await enLigne(); }
    catch { data = { titre: "Cahier de textes", sousTitre: "", majLe: aujourdhui(), cours: [{ id: "c1", nom: "Mon cours" }], devoirs: [] }; }
  }
  toutAfficher();
})();

// ---------- dictée vocale ----------
// Seule la voix du prof est concernée. Chrome/Android : reconnaissance via les serveurs de Google ; Safari : via Apple.
(function dicteeVocale() {
  const bouton = $("micro"), zone = $("transcription");

  function remplir(texte) {
    const r = Dictee.analyser(texte, data.cours);
    const poser = (id, v) => { if (!v) return; const e = $(id); e.value = v; e.classList.add("rempli"); setTimeout(() => e.classList.remove("rempli"), 2500); };
    poser("f-cours", r.cours); poser("f-pour", r.pour); poser("f-titre", r.titre); poser("f-consigne", r.consigne);
    if (!$("f-donne").value) $("f-donne").value = aujourdhui();
    const manque = [];
    if (!r.cours) manque.push("le cours");
    if (!r.pour) manque.push("la date");
    statut(manque.length ? `Vérifie ${manque.join(" et ")}, puis valide.` : "Relis puis clique sur « Ajouter le devoir ».");
    $("f-titre").scrollIntoView({ behavior: "smooth", block: "center" });
  }

  // Solution universelle : texte dicté avec le micro du clavier
  $("analyser").addEventListener("click", () => {
    const t = $("dictee-texte").value.trim();
    if (!t) { statut("Dicte ou écris d'abord le devoir dans la case."); return; }
    remplir(t);
    $("dictee-texte").value = "";
  });

  const Reco = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Reco) { bouton.hidden = true; return; }

  const MESSAGES = {
    "not-allowed": "Micro refusé. Autorise le micro pour ce site dans les réglages du navigateur — ou utilise la case ci-dessous.",
    "service-not-allowed": "La dictée n'est pas disponible ici (navigateur intégré à une appli, ou dictée/Siri désactivé). Ouvre la page dans Chrome ou Safari — ou utilise la case ci-dessous.",
    "audio-capture": "Aucun micro détecté.",
    "network": "La dictée a besoin d'internet : vérifie ta connexion.",
    "no-speech": "Je n'ai rien entendu, réessaie.",
    "language-not-supported": "Le français n'est pas disponible pour la dictée sur cet appareil.",
    "aborted": "Dictée annulée.",
  };
  const ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  let reco = null, final = "", actif = false, erreur = false;

  function arreter() { actif = false; bouton.classList.remove("ecoute"); bouton.textContent = "🎤 Dicter le devoir"; }

  bouton.addEventListener("click", () => {
    if (actif) { try { reco.stop(); } catch { arreter(); } return; }
    final = ""; erreur = false;
    try {
      reco = new Reco();
      reco.lang = "fr-FR";
      reco.continuous = !ios;      // Safari iOS gère mal le mode continu
      reco.interimResults = true;
      reco.onstart = () => { zone.textContent = "J'écoute… parle maintenant."; };
      reco.onresult = e => {
        let provisoire = "";
        final = "";
        for (let i = 0; i < e.results.length; i++) {
          if (e.results[i].isFinal) final += e.results[i][0].transcript + " ";
          else provisoire += e.results[i][0].transcript;
        }
        zone.textContent = (final + provisoire).trim() || "J'écoute…";
        reco._dernier = (final + provisoire).trim();
      };
      reco.onerror = e => { erreur = true; zone.textContent = MESSAGES[e.error] || ("Dictée impossible (" + e.error + ") — utilise la case ci-dessous."); };
      reco.onend = () => {
        arreter();
        const texte = (final.trim() || reco._dernier || "").trim();
        if (texte) { zone.textContent = "« " + texte + " »"; remplir(texte); }
        else if (!erreur) zone.textContent = "Je n'ai rien entendu. Réessaie, ou utilise la case ci-dessous.";
      };
      reco.start();
      actif = true;
      bouton.classList.add("ecoute"); bouton.textContent = "⏹ Terminer la dictée";
      zone.textContent = "Démarrage du micro…";
    } catch (err) {
      arreter();
      zone.textContent = "Dictée impossible sur ce navigateur (" + (err.message || err) + ") — utilise la case ci-dessous.";
    }
  });
})();
