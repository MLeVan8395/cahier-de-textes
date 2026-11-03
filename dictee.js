// Cahier de textes – dictée vocale du devoir (page prof).
// Phrase type : « FM cycle 1, pour mardi prochain, lecture de notes, consigne : faire trois séries… »
// Ordre conseillé : cours → « pour » + date → titre → consigne.
"use strict";

const Dictee = (() => {
  const JOURS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MOIS = ["janvier", "fevrier", "mars", "avril", "mai", "juin", "juillet", "aout", "septembre", "octobre", "novembre", "decembre"];
  const NOMBRES = { un: 1, une: 1, premier: 1, deux: 2, trois: 3, quatre: 4, cinq: 5, six: 6, sept: 7, huit: 8, neuf: 9, dix: 10, onze: 11, douze: 12, treize: 13, quatorze: 14, quinze: 15, seize: 16, vingt: 20, trente: 30 };

  const sansAccents = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "");
  const norm = s => sansAccents(s.toLowerCase()).replace(/[^a-z0-9]+/g, " ").trim();
  const nombre = w => /^\d+$/.test(w) ? Number(w) : NOMBRES[w];
  const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const plus = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

  // Cherche une expression de date ; renvoie { date, debut, fin } (positions dans le texte normalisé)
  function trouverDate(t, auj) {
    const essais = [
      [/\bpour (?:aujourd hui|ce soir)\b/, () => auj],
      [/\bpour apres demain\b/, () => plus(auj, 2)],
      [/\bpour demain\b/, () => plus(auj, 1)],
      [/\bpour (?:la semaine prochaine|dans (?:une|1) semaine|dans (?:huit|8) jours)\b/, () => plus(auj, 7)],
      [/\bpour dans (?:quinze|15) jours\b|\bpour dans (?:deux|2) semaines\b/, () => plus(auj, 14)],
      [new RegExp(`\\bpour (?:le )?(${JOURS.join("|")})(?: (?:prochain|qui vient))?\\b`), m => {
        let n = (JOURS.indexOf(m[1]) - auj.getDay() + 7) % 7;
        return plus(auj, n === 0 ? 7 : n);
      }],
      [new RegExp(`\\bpour le (\\d{1,2}|${Object.keys(NOMBRES).join("|")})(?: (${MOIS.join("|")}))?\\b`), m => {
        const j = nombre(m[1]); if (!j || j > 31) return null;
        if (m[2]) {
          const mo = MOIS.indexOf(m[2]);
          let d = new Date(auj.getFullYear(), mo, j);
          if (d < auj) d = new Date(auj.getFullYear() + 1, mo, j);
          return d;
        }
        let d = new Date(auj.getFullYear(), auj.getMonth(), j);
        if (d < auj) d = new Date(auj.getFullYear(), auj.getMonth() + 1, j);
        return d;
      }],
    ];
    for (const [re, f] of essais) {
      const m = t.match(re);
      if (m) { const d = f(m); if (d) return { date: iso(d), debut: m.index, fin: m.index + m[0].length }; }
    }
    return null;
  }

  // Score d'un cours : mots de son nom retrouvés dans le passage
  function choisirCours(passage, cours) {
    const mots = new Set(norm(passage).split(" ").map(w => NOMBRES[w] ? String(NOMBRES[w]) : w));
    let meilleur = null, score = 0;
    for (const c of cours) {
      const toks = norm(c.nom).split(" ").filter(w => w.length > 0);
      const s = toks.filter(w => mots.has(w)).length;
      if (s > score || (s === score && s > 0 && meilleur && toks.length < norm(meilleur.nom).split(" ").length)) { meilleur = c; score = s; }
    }
    return score > 0 ? meilleur : null;
  }

  const majuscule = s => s ? s.charAt(0).toUpperCase() + s.slice(1) : s;
  const nettoyer = s => s.replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, "").replace(/\s{2,}/g, " ");

  // Analyse : renvoie { cours, pour, titre, consigne } (champs manquants = null)
  function analyser(texte, cours, auj = new Date()) {
    auj = new Date(auj.getFullYear(), auj.getMonth(), auj.getDate());
    // Commandes de dictée usuelles
    let brut = " " + texte.trim() + " ";
    brut = brut.replace(/\s(?:à la ligne|nouvelle ligne|retour à la ligne)\s/gi, "\n")
      .replace(/\s(?:virgule)\s/gi, ", ").replace(/\s(?:point)\s/gi, ". ").trim();

    // Repérage de la date sur une version normalisée mais de même longueur (accents retirés seulement)
    const plat = sansAccents(brut.toLowerCase()).replace(/[^a-z0-9\n]/g, " ");
    const d = trouverDate(plat, auj);
    let avant = d ? brut.slice(0, d.debut) : "";
    let apres = d ? brut.slice(d.fin) : brut;

    // Cours : d'abord dans ce qui précède la date, sinon au début de la phrase
    let c = null;
    if (avant) {
      c = choisirCours(avant, cours);
      if (!c) apres = avant + " " + apres; // ce n'était pas un cours : on le garde
    } else {
      const premier = apres.split(/[,.\n]/)[0];
      const mots = premier.trim().split(/\s+/);
      if (mots.length <= 6) { c = choisirCours(premier, cours); if (c) apres = apres.slice(premier.length); }
    }

    // Titre / consigne : mot « consigne » prioritaire, sinon première virgule ou premier point
    apres = nettoyer(apres);
    let titre = "", consigne = "";
    const k = apres.match(/\bconsignes?\s*:?\s*/i);
    if (k) {
      titre = apres.slice(0, k.index).replace(/^titre\s*:?\s*/i, "");
      consigne = apres.slice(k.index + k[0].length);
    } else {
      const s = apres.match(/[,.\n]/);
      if (s && s.index > 0) { titre = apres.slice(0, s.index); consigne = apres.slice(s.index + 1); }
      else { consigne = apres; titre = apres.split(/\s+/).slice(0, 6).join(" ") + (apres.split(/\s+/).length > 6 ? "…" : ""); }
    }
    titre = majuscule(nettoyer(titre.replace(/^titre\s*:?\s*/i, "")));
    consigne = consigne.split("\n").map(l => majuscule(nettoyer(l))).filter(Boolean).join("\n");
    return { cours: c ? c.id : null, pour: d ? d.date : null, titre: titre || null, consigne: consigne || null };
  }

  return { analyser };
})();

if (typeof module !== "undefined") module.exports = Dictee;
