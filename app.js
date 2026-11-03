// Cahier de textes – page élève (lecture seule).
// Rien n'est envoyé nulle part : le site lit seulement devoirs.json.
// Le cours choisi est mémorisé sur l'appareil (localStorage), jamais transmis.
"use strict";

const CLE_COURS = "cdt-cours";
const JOUR_MS = 86400000;

function el(tag, attrs = {}, texte) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v);
  if (texte !== undefined) e.textContent = texte; // jamais innerHTML : pas d'injection possible
  return e;
}

function aujourdHui() {
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function parseDate(s) {
  const [a, m, j] = (s || "").split("-").map(Number);
  return a ? new Date(a, m - 1, j) : null;
}

function joliDate(s) {
  const d = parseDate(s);
  if (!d) return "";
  return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" });
}

function lienSur(url) {
  try {
    const u = new URL(url, location.href);
    return u.protocol === "https:" || u.origin === location.origin ? u.href : null;
  } catch { return null; }
}

function lireCoursMemo() {
  try { return localStorage.getItem(CLE_COURS) || "tous"; } catch { return "tous"; }
}
function memoCours(id) {
  try { localStorage.setItem(CLE_COURS, id); } catch { /* navigation privée : sans importance */ }
}

function carte(dv, nomCours, afficherCours) {
  const c = el("article", { class: "card" });
  const meta = el("div", { class: "meta" });
  const pour = parseDate(dv.pour);
  if (pour) {
    const jours = Math.round((pour - aujourdHui()) / JOUR_MS);
    const etiquette = jours === 0 ? "Pour aujourd'hui" : jours === 1 ? "Pour demain" : "Pour " + joliDate(dv.pour);
    meta.append(el("span", { class: "pour" + (jours >= 0 && jours <= 1 ? " urgent" : "") }, etiquette));
  }
  if (afficherCours && nomCours) meta.append(el("span", {}, nomCours));
  if (dv.donneLe) meta.append(el("span", {}, "Donné le " + joliDate(dv.donneLe)));
  c.append(meta, el("h3", {}, dv.titre || "Devoir"));
  if (dv.consigne) c.append(el("p", { class: "consigne" }, dv.consigne));
  const liens = (dv.liens || []).map(l => ({ texte: l.texte || l.url, url: lienSur(l.url) })).filter(l => l.url);
  if (liens.length) {
    const ul = el("ul", { class: "liens" });
    for (const l of liens) {
      const li = el("li");
      li.append(el("a", { href: l.url, target: "_blank", rel: "noopener noreferrer" }, l.texte));
      ul.append(li);
    }
    c.append(ul);
  }
  return c;
}

function afficher(data, coursChoisi) {
  const nomDe = Object.fromEntries((data.cours || []).map(c => [c.id, c.nom]));
  const tous = coursChoisi === "tous";
  const liste = (data.devoirs || []).filter(d => tous || d.cours === coursChoisi);
  const auj = aujourdHui();
  const aFaire = liste.filter(d => !parseDate(d.pour) || parseDate(d.pour) >= auj)
    .sort((a, b) => (a.pour || "9").localeCompare(b.pour || "9"));
  const passes = liste.filter(d => parseDate(d.pour) && parseDate(d.pour) < auj)
    .sort((a, b) => b.pour.localeCompare(a.pour));

  for (const [id, items, vide] of [["aFaire", aFaire, "Rien à faire pour l'instant 🎸"], ["passes", passes, "Aucun devoir passé."]]) {
    const zone = document.getElementById(id);
    zone.replaceChildren();
    if (!items.length) zone.append(el("p", { class: "empty" }, vide));
    for (const d of items) zone.append(carte(d, nomDe[d.cours], tous));
  }
}

function boutons(data, actif, onChange) {
  const nav = document.getElementById("chips");
  nav.replaceChildren();
  const opts = [{ id: "tous", nom: "Tous mes cours" }, ...(data.cours || [])];
  for (const o of opts) {
    const b = el("button", { class: "chip", type: "button", "aria-pressed": String(o.id === actif) }, o.nom);
    b.addEventListener("click", () => onChange(o.id));
    nav.append(b);
  }
}

async function demarrer() {
  let data;
  try {
    const r = await fetch("devoirs.json", { cache: "no-store" });
    data = await r.json();
  } catch {
    document.getElementById("aFaire").append(el("p", { class: "empty" }, "Impossible de charger les devoirs. Réessaie plus tard."));
    return;
  }
  document.getElementById("titre").textContent = data.titre || "Cahier de textes";
  document.title = data.titre || "Cahier de textes";
  document.getElementById("sousTitre").textContent = data.sousTitre || "";
  if (data.majLe) document.getElementById("maj").textContent = "Mis à jour le " + joliDate(data.majLe) + ".";

  let actif = lireCoursMemo();
  if (actif !== "tous" && !(data.cours || []).some(c => c.id === actif)) actif = "tous";
  const changer = id => { actif = id; memoCours(id); boutons(data, actif, changer); afficher(data, actif); };
  changer(actif);
}

demarrer();
