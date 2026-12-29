/* =====================================================================
   donnees.js : tout ce que l'app retient (jardins, heures, objectifs...).
   Les données sont gardées dans le navigateur (localStorage), sur ton
   appareil. Si tu as un compte, comptes.js les envoie aussi en ligne.
   ===================================================================== */
const CLE = 'pousse-v1';

// Les données d'une personne qui ouvre l'app pour la première fois
function donneesVides() {
  return {
    v: 1,
    depart: 1 + Math.floor(Math.random() * 5000),    // ton numéro de hasard : tes amis auront d'autres jardins
    departIle: 1 + Math.floor(Math.random() * 5000),
    numero: 0,          // combien de jardins ont déjà été créés
    jardins: [],        // { id, nom, n, matieres: [{ id, nom, c: couleur, p: numéro de l'arbre, place }], achats: [{ nom, prix, x, y }] }
    seances: [],        // { id, j: jardin, m: matière, nom, c, debut, sec }
    objectifs: [],      // { id, j, m, quoi, min, fait: date ou null }
    semaine: 10,        // objectif d'heures par semaine
    chrono: { couleur: 0, contour: 0, deco: 4, mode: 'libre' },
    encours: null,      // la séance en train de tourner : { id, j, m, cumul, depart, mode }
    pseudo: '', code: null, uid: null,                      // mon compte (voir comptes.js)
    partage: { jardins: true, heures: true, ile: true },    // ce que mes amis voient
    // Pour mélanger deux appareils : quand chaque chose a changé, et ce qui a été supprimé
    cree: Date.now(), majReglages: 0, majEncours: 0, supprimes: {}
  };
}

let D = donneesVides();
let sauvegardeOK = true;

function charger() {
  try {
    const t = localStorage.getItem(CLE);
    if (t) { const lu = JSON.parse(t); D = { ...donneesVides(), ...lu }; if (!lu.cree) D.cree = Math.min(Date.now(), ...D.seances.map((s) => s.debut)); }
  } catch (e) { sauvegardeOK = false; }
  memoriser();
}
function ecrireLocal() { try { localStorage.setItem(CLE, JSON.stringify(D)); } catch (e) { sauvegardeOK = false; } }
function sauver() { noter(); ecrireLocal(); envoyerBientot(); }

// ---- Garder la trace des changements ----
// Avant chaque sauvegarde, on compare avec la photo d'avant : ce qui a
// changé reçoit l'heure du changement, ce qui a disparu va dans « supprimes ».
const LISTES = ['jardins', 'seances', 'objectifs'];
let photo = {};
const sansMaj = ({ maj, ...o }) => JSON.stringify(o);
const reglages = () => JSON.stringify([D.semaine, D.chrono, D.pseudo, D.partage]);
function memoriser() {
  photo = { objets: {}, reglages: reglages(), encours: JSON.stringify(D.encours) };
  LISTES.forEach((k) => D[k].forEach((o) => (photo.objets[o.id] = sansMaj(o))));
}
function noter() {
  const t = Date.now(), avant = photo.objets, ici = new Set();
  LISTES.forEach((k) => D[k].forEach((o) => { ici.add(o.id); if (avant[o.id] !== sansMaj(o)) o.maj = Math.max(t, (o.maj || 0) + 1); }));
  Object.keys(avant).forEach((id) => { if (!ici.has(id)) D.supprimes[id] = t; });
  if (photo.reglages !== reglages()) D.majReglages = Math.max(t, D.majReglages + 1);
  if (photo.encours !== JSON.stringify(D.encours)) D.majEncours = Math.max(t, D.majEncours + 1);
  memoriser();
}

// ---- Mélanger deux appareils ----
// On garde tout ce qui existe d'un côté ou de l'autre. Si la même chose a
// changé des deux côtés, la plus récente gagne. Le résultat ne dépend pas de l'ordre.
function fusion(x, y) {
  const vide = donneesVides(), a = { ...vide, ...x }, b = { ...vide, ...y }, r = { v: 1 };
  // Le compte le plus ancien garde ses numéros de hasard (ses jardins et son île ne changent pas)
  const base = !!a.code !== !!b.code ? (a.code ? a : b) : a.cree <= b.cree ? a : b, neuf = base === a ? b : a;
  Object.assign(r, { depart: base.depart, departIle: base.departIle, cree: base.cree, code: base.code || neuf.code, numero: Math.max(a.numero, b.numero) });
  r.supprimes = { ...a.supprimes };
  Object.entries(b.supprimes).forEach(([id, t]) => (r.supprimes[id] = Math.max(t, r.supprimes[id] || 0)));
  r.supprimes = Object.fromEntries(Object.entries(r.supprimes).sort((p, q) => (p[0] < q[0] ? -1 : 1)));
  LISTES.forEach((k) => {
    const m = {};
    [...a[k], ...b[k]].forEach((o) => { const d = m[o.id], n = o.maj || 0, p = d ? d.maj || 0 : -1; if (!d || n > p || (n === p && sansMaj(o) > sansMaj(d))) m[o.id] = o; });
    r[k] = Object.values(m).filter((o) => !(r.supprimes[o.id] >= (o.maj || 0))).sort((p, q) => (p.id < q.id ? -1 : 1));
  });
  const reg = a.majReglages === b.majReglages ? base : a.majReglages > b.majReglages ? a : b, enc = a.majEncours === b.majEncours ? base : a.majEncours > b.majEncours ? a : b;
  Object.assign(r, { semaine: reg.semaine, chrono: reg.chrono, pseudo: reg.pseudo || a.pseudo || b.pseudo, partage: reg.partage, majReglages: reg.majReglages, encours: enc.encours, majEncours: enc.majEncours });
  const j = r.encours && r.jardins.find((o) => o.id === r.encours.j);
  if (r.encours && !(j && j.matieres.some((o) => o.id === r.encours.m))) r.encours = null;
  return r;
}
// Le texte envoyé en ligne : tout, sauf mon numéro de compte
const enNuage = (d) => { const f = fusion(d, d); return JSON.stringify(f); };
// Un petit nom unique, pour reconnaître chaque jardin, séance...
const nouvelId = () => Date.now().toString(36) + Math.floor(Math.random() * 1296).toString(36);

// ---- Retrouver un jardin, une matière ----
const jardinDe = (id) => D.jardins.find((j) => j.id === id);
const matiereDe = (j, id) => j && j.matieres.find((m) => m.id === id);

// ---- Les dates (toujours à l'heure de l'appareil) ----
const debutJour = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const ajouteJours = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const debutSemaine = (d) => ajouteJours(d, -((d.getDay() + 6) % 7));     // la semaine commence le lundi
const debutMois = (d, n = 0) => new Date(d.getFullYear(), d.getMonth() + n, 1);
const anneeScolaire = (d) => (d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1);  // on change en septembre
const debutAnnee = (a) => new Date(a, 8, 1);

// ---- Compter le temps ----
// Total de secondes, avec un filtre au choix : jardin, matière, date de début, date de fin
function secondes({ j, m, de, a } = {}) {
  let s = 0;
  for (const x of D.seances) {
    if (j && x.j !== j) continue;
    if (m && x.m !== m) continue;
    if (de && x.debut < +de) continue;
    if (a && x.debut >= +a) continue;
    s += x.sec;
  }
  return s;
}
// La séance en cours : temps écoulé, puis temps vraiment travaillé (sans les pauses)
const ecoule = () => (D.encours ? D.encours.cumul + (D.encours.depart ? (Date.now() - D.encours.depart) / 1000 : 0) : 0);
function travaille() {
  if (!D.encours) return 0;
  const e = ecoule();
  if (D.encours.mode !== 'pauses') return e;
  // Mode 25/5 : sur chaque tour de 30 min, seules les 25 premières comptent
  return Math.floor(e / 1800) * 1500 + Math.min(e % 1800, 1500);
}

// ---- Les pièces : 1 toutes les 5 minutes, + 5 par objectif fait (5 objectifs payés par jour au plus) ----
function pieces() {
  const parJour = {};
  D.objectifs.forEach((o) => { if (o.fait) { const k = new Date(o.fait).toDateString(); parJour[k] = (parJour[k] || 0) + 1; } });
  const bonus = Object.values(parJour).reduce((s, n) => s + 5 * Math.min(5, n), 0);
  const achats = D.jardins.reduce((s, j) => s + (j.achats || []).reduce((t, a) => t + a.prix, 0), 0);
  return Math.max(0, Math.floor(secondes() / 300) + bonus - achats);
}

// ---- Écrire joliment ----
// 7500 secondes -> « 2 h 05 »
function duree(sec) {
  const min = Math.floor(sec / 60), h = Math.floor(min / 60), m = min % 60;
  if (!h) return m + ' min';
  return h + ' h' + (m ? ' ' + String(m).padStart(2, '0') : '');
}
const deux = (n) => String(n).padStart(2, '0');
// 3725 secondes -> « 1:02:05 »
function horloge(sec) {
  const t = Math.floor(sec), h = Math.floor(t / 3600);
  return (h ? h + ':' : '') + deux(Math.floor(t / 60) % 60) + ':' + deux(t % 60);
}
// Protège le texte tapé par la personne avant de l'afficher dans la page
const propre = (t) => String(t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---- Ce qui vient après, pour un arbre ----
function suiteArbre(h) {
  const e = [[5, 'le petit arbre'], [10, "l'arbre adulte"], [20, 'les fleurs'], [30, 'les fruits']].find(([n]) => h < n);
  return e ? 'encore ' + duree(Math.ceil((e[0] - h) * 60) * 60) + ' avant ' + e[1] : 'les fruits sont là !';
}

// ---- Les couleurs des matières ----
const COULEURS = ['#e9a93c', '#6aa5dc', '#e57fa3', '#9384d6', '#e38a62', '#73b06f', '#4fb0ae', '#c56b9f'];
const PROPOSEES = ['Algèbre', 'Analyse', 'Chimie', 'Électronique', 'Mécanique', 'Informatique', 'Anglais'];

// ---- La boutique ----
const BOUTIQUE = [
  ['f_cube', 'Fleur en cubes', 8], ['f_tulipes', 'Tulipes', 8], ['f_tournesol', 'Tournesols', 8], ['b_roses', 'Rosier', 15],
  ['b_hortensia', 'Hortensia', 15], ['b_boule', 'Buisson taillé', 15], ['d_banc', 'Banc', 25], ['d_lanterne', 'Lanterne', 25],
  ['d_livres', 'Pile de livres', 30], ['d_feu', 'Feu de camp', 30], ['d_hamac', 'Hamac', 40], ['d_tente', 'Tente', 45],
  ['d_telescope', 'Télescope', 50], ['a_roux', 'Chat roux', 60], ['a_gris', 'Chat gris', 60], ['d_puits', 'Puits', 60],
  ['d_cristaux', 'Cristaux', 70], ['d_fontaine', 'Fontaine', 80], ['d_archecubes', 'Arche en cubes', 90],
  ['d_portail', 'Passage fleuri', 120], ['a_cubechat', 'Chat en cubes', 150]
];

// ---- Des faits vrais sur le cerveau, avec leur source ----
const FAITS = [
  (s) => ['Pendant cette séance, ton cerveau a utilisé environ ' + Math.max(1, Math.round(s / 3600 * 10.8)) + ' kcal. Au repos, il en aurait dépensé presque autant : il ne s\'arrête jamais.', 'Scientific American', 'https://www.scientificamerican.com/article/thinking-hard-calories/'],
  () => ['Ton cerveau pèse environ 2 % de ton corps, mais il prend 20 % de ton énergie au repos.', 'Scientific American', 'https://www.scientificamerican.com/article/thinking-hard-calories/'],
  () => ['Se concentrer ne demande qu\'environ 5 % d\'énergie en plus. Le reste du temps, il travaille déjà beaucoup sans que tu le voies.', 'Quanta Magazine', 'https://www.quantamagazine.org/how-much-energy-does-it-take-to-think-20250604/'],
  () => ['Se tester marche mieux que relire. Une semaine après, des étudiants qui s\'étaient testés se rappelaient 61 % d\'un texte, contre 40 % pour ceux qui l\'avaient relu.', 'Roediger et Karpicke, 2006', 'https://www.eurekalert.org/news-releases/922499'],
  () => ['Cette nuit, ton cerveau va rejouer une partie de ce que tu viens d\'apprendre. C\'est comme ça que les souvenirs se solidifient.', 'Revue scientifique sur le sommeil', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10754334'],
  () => ['Une pause au calme, sans écran, aide à retenir ce que tu viens d\'apprendre. Même quelques minutes comptent.', 'Wamsley, 2019', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC7024394']
];
