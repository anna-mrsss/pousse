/* =====================================================================
   app.js : fait vivre l'app. Il choisit l'écran à montrer, fait tourner
   le chrono et répond quand on touche un bouton.
   ===================================================================== */
const $ = (id) => document.getElementById(id);
const app = $('app'), fenetre = $('fenetre'), focus = $('focus');
let route = [''], contenuFenetre = null, verrou = null, son = null, dernierePhase = null;

// ================================================================ Afficher
// L'adresse après le # dit quel écran montrer : #jardins, #jardin-abc, #revision-abc-def...
function afficher() {
  route = (location.hash.slice(1) || 'jardins').split('-');
  const [p, a, b] = route;
  const vue = { jardins: vueJardins, jardin: () => vueJardin(a), revision: () => vueRevision(a, b), objectifs: vueObjectifs, ile: vueIle, stats: vueStats, boutique: vueBoutique, reglages: vueReglages, compte: vueCompte, amis: vueAmis, ami: () => vueAmi(a) }[p] || vueJardins;
  app.innerHTML = vue();
  const sansMenu = (p === 'jardin' && jardinDe(a)) || (p === 'revision' && matiereDe(jardinDe(a), b));
  document.body.className = sansMenu ? 'sans-menu' : 'avec-menu';
  $('menu').innerHTML = vueMenu(p);
  ajuster(); battre();
}
// Agrandit chaque scène (390 x 844) pour remplir son cadre
function ajuster() {
  document.querySelectorAll('.scene').forEach((s) => {
    const cadre = s.parentElement, W = cadre.clientWidth, H = cadre.clientHeight;
    if (s.dataset.cadrage) {               // petite carte : on montre juste une bande
      const k = W / 390; s.style.transform = `translate(0, ${H / 2 - 844 * k * s.dataset.cadrage}px) scale(${k})`; return;
    }
    const k = Math.max(W / 390, H / 844);  // grand écran : on cale en bas, le ciel peut dépasser
    s.style.transform = `translate(${(W - 390 * k) / 2}px, ${H - 844 * k}px) scale(${k})`;
    s.dataset.k = k;
  });
  arbreVu = '';
  // La matière choisie reste visible quand la liste défile
  document.querySelectorAll('.defile .oui').forEach((e) => { e.parentElement.scrollLeft = e.offsetLeft - e.parentElement.offsetLeft - 40; });
}
// Redessine quand des nouvelles arrivent d'internet, sauf si on est en train d'écrire
function rafraichirDoux() {
  if (contenuFenetre || (document.activeElement && document.activeElement.matches('#app input'))) return;
  const y = scrollY; afficher(); scrollTo(0, y); dessinerFocus();
}
function ouvrir(f) { contenuFenetre = f; fenetre.innerHTML = f ? f() : ''; }
function rafraichirFenetre() {
  // On redessine la fenêtre sans perdre la place dans la page
  const h = fenetre.querySelector('.boite'), y = h ? h.scrollTop : 0;
  fenetre.innerHTML = contenuFenetre ? contenuFenetre() : '';
  const n = fenetre.querySelector('.boite'); if (n) n.scrollTop = y;
}
let finMessage;
function dire(t) { const m = $('message'); m.textContent = t; m.className = 'visible'; clearTimeout(finMessage); finMessage = setTimeout(() => (m.className = ''), 3500); }

// ================================================================ Le chrono
// Appelée deux fois par seconde. Le temps est calculé avec l'horloge de
// l'appareil : même si l'écran s'éteint ou si on ferme l'app, il reste juste.
let arbreVu = '';
function battre() {
  const [p, jid, mid] = route, e = ecoule(), enc = D.encours;
  document.querySelectorAll('[data-temps]').forEach((x) => (x.textContent = horloge(travaille())));
  // Que doit afficher le chrono ?
  let texte = horloge(e), part = 1, phase = enc ? (enc.depart ? 'Au travail' : 'En pause') : 'Prête ?', pause = false;
  if ((enc ? enc.mode : D.chrono.mode) === 'pauses') {
    const t = e % 1800; pause = t >= 1500;
    const reste = pause ? 1800 - t : 1500 - t;
    texte = horloge(Math.ceil(reste)); part = reste / (pause ? 300 : 1500);
    if (pause && enc.depart) phase = 'Pause !';
  } else if (enc) part = (e % 3600) / 3600;       // en mode libre, un tour = une heure
  if (enc && enc.depart) {
    if (dernierePhase !== null && dernierePhase !== pause) { biper(); dire(pause ? '25 minutes de faites ! Prends 5 minutes de pause.' : 'La pause est finie, on y retourne ?'); }
    dernierePhase = pause;
  }
  const autre = p === 'revision' && enc && (enc.j !== jid || enc.m !== mid);
  if (autre) { texte = '00:00'; phase = 'Une autre séance tourne'; part = 1; }
  document.querySelectorAll('[data-chiffres]').forEach((x) => { x.textContent = texte; x.classList.toggle('long', texte.length > 5); });
  document.querySelectorAll('[data-phase]').forEach((x) => (x.textContent = phase));
  ['anneau', 'anneau2'].forEach((i) => { const x = $(i); if (x) x.setAttribute('stroke-dasharray', Math.max(1, part * 1000) + ' 2000'); });
  // L'arbre qui pousse pendant la révision
  const j = p === 'revision' && jardinDe(jid), m = matiereDe(j, mid);
  if (m && $('arbre')) {
    const h = (secondes({ j: jid, m: mid }) + (enc && !autre ? travaille() : 0)) / 3600, et = hasard.etape(h), cle = et + '/' + innerWidth + 'x' + innerHeight;
    $('suite').textContent = duree(h * 3600) + ', ' + suiteArbre(h);
    if (cle !== arbreVu) {
      // Sur un petit écran, l'arbre rapetisse pour ne pas cacher le chrono
      const s = app.querySelector('.scene'), k0 = Number(s.dataset.k), cadre = s.parentElement.getBoundingClientRect(), bureau = innerWidth >= 900;
      const haut = bureau ? 0 : app.querySelector('.chrono').getBoundingClientRect().bottom + 6, bas = bureau ? cadre.bottom - 90 : app.querySelector('.panneau').getBoundingClientRect().top - 14;
      const pied = 844 - (cadre.bottom - bas) / k0, place = (bas - Math.max(haut, cadre.top + 20)) / k0, k = Math.max(0.35, Math.min(1.25, place / 318));
      const o = hasard.arbre(hasard.espece(j.n, m.p), et, 195, Math.min(pied, 760), k, Math.floor(hasard.de(j.n * 97 + m.p)() * 29) - 14);
      $('arbre').innerHTML = dessin(o) + (et === 3 ? abeille(180, Math.min(pied, 760) - 210 * k, 46 * k + 8, 14, 0) : '');
      arbreVu = cle;
    }
  }
}
setInterval(battre, 500);

function demarrer(j, m) {
  if (D.encours && (D.encours.j !== j || D.encours.m !== m)) { dire("Termine d'abord ta séance en cours."); location.hash = `revision-${D.encours.j}-${D.encours.m}`; return; }
  if (!D.encours) { D.encours = { id: nouvelId(), j, m, cumul: 0, depart: Date.now(), mode: D.chrono.mode }; dernierePhase = null; }
  else if (D.encours.depart) { D.encours.cumul = ecoule(); D.encours.depart = null; }
  else D.encours.depart = Date.now();
  preparerSon(); garderAllume(); sauver();
}
function terminer() {
  if (!D.encours) return;
  D.encours.cumul = ecoule(); D.encours.depart = null; sauver(); garderAllume(); fermerFocus();
  const min = Math.floor(travaille() / 60);
  afficher();
  if (min < 1) { D.encours = null; sauver(); afficher(); dire("Moins d'une minute, je ne la compte pas."); return; }
  etat.fin = { max: min, min };
  ouvrir(boiteFin);
}
function enregistrerFin() {
  // La séance a peut-être déjà été terminée sur un autre appareil
  if (!D.encours || !matiereDe(jardinDe(D.encours.j), D.encours.m)) { ouvrir(null); afficher(); dire('Cette séance est déjà terminée sur un autre appareil.'); return; }
  const { j: jid, m: mid, } = D.encours, j = jardinDe(jid), m = matiereDe(j, mid), sec = etat.fin.min === etat.fin.max ? Math.floor(travaille()) : etat.fin.min * 60;
  const avantP = pieces(), avantE = hasard.etape(secondes({ j: jid, m: mid }) / 3600);
  // Même numéro que la séance en cours : terminée sur deux appareils, elle ne compte qu'une fois
  D.seances.push({ id: D.encours.id || nouvelId(), j: jid, m: mid, nom: m.nom, c: m.c, debut: Date.now() - Math.floor(ecoule()) * 1000, sec });
  D.encours = null; sauver();
  const h = secondes({ j: jid, m: mid }) / 3600, et = hasard.etape(h);
  const bravo = { esp: hasard.espece(j.n, m.p), etape: et, grandi: et > avantE, sec, nom: m.nom, pieces: pieces() - avantP, suite: 'Il en est à ' + duree(h * 3600) + ', ' + suiteArbre(h), fait: FAITS[D.seances.length % FAITS.length](sec), objectifs: D.objectifs.filter((o) => !o.fait && o.j === jid && o.m === mid).map((o) => o.id) };
  afficher(); ouvrir(() => boiteBravo(bravo));
}

// Un petit « ding » à la fin des 25 minutes (seulement si l'app est ouverte)
function preparerSon() { try { son = son || new (window.AudioContext || window.webkitAudioContext)(); son.resume(); } catch (e) { /* pas de son, tant pis */ } }
function biper() {
  if (!son) return;
  [0, 0.25].forEach((t, i) => { const o = son.createOscillator(), g = son.createGain(); o.frequency.value = i ? 880 : 660; g.gain.setValueAtTime(0.18, son.currentTime + t); g.gain.exponentialRampToValueAtTime(0.001, son.currentTime + t + 0.7); o.connect(g).connect(son.destination); o.start(son.currentTime + t); o.stop(son.currentTime + t + 0.7); });
}
// Empêche l'écran de s'éteindre pendant une séance (si l'appareil le permet)
async function garderAllume() {
  try {
    if (D.encours && D.encours.depart && document.visibilityState === 'visible') { if (!verrou) { verrou = await navigator.wakeLock.request('screen'); verrou.addEventListener('release', () => (verrou = null)); } }
    else if (verrou) await verrou.release();
  } catch (e) { verrou = null; }
}

// ================================================================ Le mode concentration
let boutonsFocus = true;
function dessinerFocus() {
  if (focus.hidden) return;
  // Téléphone tenu debout : on tourne le dessin, il suffit de coucher le téléphone
  const debout = innerHeight > innerWidth, W = debout ? innerHeight : innerWidth, H = debout ? innerWidth : innerHeight;
  const t = Math.min(W * 0.23, H * 0.5), enc = D.encours;
  focus.innerHTML = `<div class="plein" style="width:${W}px;height:${H}px;${debout ? `transform:translateX(${H}px) rotate(90deg)` : ''}">${chronoEcran(W, H)}<button class="toucher" data-act="focus-touche" aria-label="Afficher ou cacher les boutons"><span data-phase style="font-size:22px"></span><span data-chiffres style="font-size:${t}px;line-height:1.05"></span></button>${boutonsFocus || !enc || !enc.depart ? `<div class="actions"><button class="btn" data-act="go" data-j="${route[1]}" data-m="${route[2]}">${enc ? (enc.depart ? 'Pause' : 'Reprendre') : 'Démarrer'}</button><button class="btn doux" data-act="focus-ferme">Quitter</button></div>` : ''}</div>`;
  battre();
  // Avec les heures, le nombre est plus long : on le réduit
  const c = focus.querySelector('[data-chiffres]'); if (c && c.textContent.length > 5) c.style.fontSize = Math.min(t, W * 0.17) + 'px';
}
function fermerFocus() {
  if (focus.hidden) return;
  focus.hidden = true; focus.innerHTML = '';
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
}

// ================================================================ Les actions des boutons
const jardinIci = () => jardinDe(route[1]);
const formChoix = (type) => { const j = D.jardins[D.jardins.length - 1]; etat.form = { type, j: j.id, m: (j.matieres[0] || {}).id, quoi: '', min: 25, jour: isoJour(new Date()) }; ouvrir(boiteChoix); };
const sansMatiere = () => { if (D.jardins.some((j) => j.matieres.length)) return false; dire("Plante d'abord un jardin avec une matière."); location.hash = 'jardins'; return true; };

const actions = {
  // --- jardins ---
  'nouveau-jardin'() { etat.form = { nom: '', matieres: [], autre: '' }; ouvrir(boiteJardin); },
  'modifier-jardin'(d) { const j = jardinDe(d.j); etat.form = { id: j.id, nom: j.nom, matieres: j.matieres.map((m) => ({ ...m })), autre: '' }; ouvrir(boiteJardin); },
  'f-ajoute'(d) {
    const f = etat.form, nom = (d.v || f.autre || '').trim();
    if (!nom || f.matieres.length >= 8 || f.matieres.some((m) => m.nom.toLowerCase() === nom.toLowerCase())) return;
    // Chaque matière prend la première place d'arbre libre : elle garde son arbre pour toujours
    let p = 0; while (f.matieres.some((m) => m.p === p)) p++;
    f.matieres.push({ id: nouvelId() + p, nom, c: COULEURS[p], p }); if (!d.v) f.autre = '';
    rafraichirFenetre();
  },
  'f-retire'(d) {
    const f = etat.form, m = f.matieres[d.i], s = f.id ? secondes({ j: f.id, m: m.id }) : 0;
    if (s && f.sur !== m.id) { f.sur = m.id; dire(`${m.nom} a ${duree(s)} de travail. Touche encore pour retirer son arbre.`); return; }
    f.matieres.splice(d.i, 1); rafraichirFenetre();
  },
  'f-valide'() {
    const f = etat.form; if ((f.autre || '').trim()) actions['f-ajoute']({});
    if (!f.matieres.length) return dire('Choisis au moins une matière.');
    const nom = f.nom.trim() || 'Mon jardin';
    if (f.id) {
      const j = jardinDe(f.id); if (!j) { ouvrir(null); afficher(); return dire('Ce jardin a été supprimé sur un autre appareil.'); }
      j.nom = nom; j.matieres = f.matieres;
      if (D.encours && D.encours.j === j.id && !matiereDe(j, D.encours.m)) D.encours = null;
      sauver(); ouvrir(null); afficher();
    } else {
      const j = { id: nouvelId(), nom, n: D.depart + D.numero++, matieres: f.matieres, achats: [] };
      D.jardins.push(j); etat.choix = null; sauver(); ouvrir(null); location.hash = 'jardin-' + j.id;
    }
  },
  'suppr-jardin'() {
    const f = etat.form;
    if (!f.surJardin) { f.surJardin = true; dire('Touche encore une fois pour supprimer ce jardin. Ses heures resteront dans ton île.'); return; }
    D.jardins = D.jardins.filter((j) => j.id !== f.id); D.objectifs = D.objectifs.filter((o) => o.j !== f.id || o.fait);
    if (D.encours && D.encours.j === f.id) D.encours = null;
    sauver(); ouvrir(null); location.hash = 'jardins'; afficher();
  },
  choisir(d) { etat.choix = { type: d.type, i: Number(d.i) }; etat.bouge = false; afficher(); },
  bouger() { etat.bouge = !etat.bouge; afficher(); },
  sol(d, e) {
    if (!etat.bouge) return;
    const j = jardinIci(), c = etat.choix, x = Math.max(45, Math.min(345, e.offsetX)), y = Math.max(450, Math.min(694, e.offsetY));
    if (c.type === 'arbre') { j.matieres[c.i].place = { x, y }; etat.bouge = false; } else Object.assign(j.achats[c.i], { x, y });
    sauver(); afficher();
  },
  // --- chrono ---
  go(d) { demarrer(d.j, d.m); boutonsFocus = false; afficher(); dessinerFocus(); },
  terminer,
  mode(d) { D.chrono.mode = d.v; sauver(); afficher(); },
  'fin-min'(d) { const f = etat.fin; f.min = Math.max(1, Math.min(f.max, f.min + Number(d.v))); rafraichirFenetre(); },
  'fin-valide': enregistrerFin,
  'fin-jeter'() { D.encours = null; sauver(); ouvrir(null); afficher(); },
  personnaliser() { ouvrir(boiteChrono); },
  ch(d) { D.chrono[d.k] = Number(d.v); sauver(); rafraichirFenetre(); afficher(); },
  concentration() { focus.hidden = false; boutonsFocus = true; dessinerFocus(); if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {}); },
  'focus-touche'() { boutonsFocus = !boutonsFocus; dessinerFocus(); },
  'focus-ferme': fermerFocus,
  // --- objectifs et temps à la main ---
  semaine(d) { D.semaine = Math.max(1, Math.min(80, D.semaine + Number(d.v))); sauver(); afficher(); },
  'nouvel-objectif'() { if (!sansMatiere()) formChoix('objectif'); },
  'ajout-main'() { if (!sansMatiere()) formChoix('temps'); },
  'f-set'(d) { const f = etat.form; f[d.k] = d.k === 'min' ? Number(d.v) : d.v; if (d.k === 'j') f.m = (jardinDe(d.v).matieres[0] || {}).id; rafraichirFenetre(); },
  'f-choix-valide'() {
    const f = etat.form, m = matiereDe(jardinDe(f.j), f.m); if (!m) return dire('Choisis une matière.');
    if (f.type === 'objectif') D.objectifs.push({ id: nouvelId(), j: f.j, m: f.m, quoi: f.quoi.trim() || 'Travailler : ' + m.nom, min: f.min, fait: null });
    else {
      const min = Math.floor(Number(f.min)), [a, b, c] = String(f.jour).split('-').map(Number), quand = +new Date(a, b - 1, c, 12);
      if (!(min >= 1 && min <= 960)) return dire('Mets un nombre de minutes entre 1 et 960.');
      if (!(quand <= +ajouteJours(debutJour(new Date()), 1))) return dire("Choisis un jour passé ou aujourd'hui.");
      D.seances.push({ id: nouvelId(), j: f.j, m: f.m, nom: m.nom, c: m.c, debut: Math.min(quand, Date.now()), sec: min * 60 });
      dire(duree(min * 60) + ' ajoutées en ' + m.nom);
    }
    sauver(); ouvrir(null); afficher();
  },
  cocher(d) { const o = D.objectifs.find((x) => x.id === d.id); o.fait = o.fait ? null : Date.now(); sauver(); afficher(); },
  'cocher-bravo'(d) { actions.cocher(d); rafraichirFenetre(); },
  'suppr-objectif'(d) { D.objectifs = D.objectifs.filter((o) => o.id !== d.id); sauver(); afficher(); },
  'suppr-seance'(d, e, el) {
    if (!el.dataset.sur) { el.dataset.sur = 1; dire('Touche encore une fois pour supprimer cette séance.'); return; }
    D.seances = D.seances.filter((s) => s.id !== d.id); sauver(); afficher();
  },
  // --- stats, île, boutique ---
  periode(d) { etat.periode = d.v; afficher(); },
  annee(d) { etat.annee = Number(d.v); afficher(); },
  rayon(d) { etat.rayon = d.v; afficher(); },
  acheter(d) {
    const a = BOUTIQUE.find((b) => b[0] === d.n), j = jardinDe(etat.rayon); if (!a || !j || pieces() < a[2]) return;
    j.achats = j.achats || []; j.achats.push({ nom: a[0], prix: a[2], x: 195, y: 640 });
    etat.choix = { type: 'achat', i: j.achats.length - 1 }; etat.bouge = true; etat.garde = true; sauver(); location.hash = 'jardin-' + j.id;
  },
  rendre() { const j = jardinIci(); j.achats.splice(etat.choix.i, 1); etat.choix = null; etat.bouge = false; sauver(); afficher(); },
  // --- sauvegarde ---
  exporter() {
    const t = JSON.stringify(D), montrer = () => ouvrir(() => boite('Mes données', `<p>Copie tout ce texte, puis colle-le sur ton autre appareil.</p><textarea readonly aria-label="Mes données">${propre(t)}</textarea>`));
    navigator.clipboard ? navigator.clipboard.writeText(t).then(() => dire('Copié ! Colle-le sur ton autre appareil.'), montrer) : montrer();
  },
  importer() { etat.form = { texte: '' }; ouvrir(() => boite('Coller des données', '<p>Ces données vont s\'ajouter à celles de cet appareil.</p><textarea id="texte" data-champ="texte" aria-label="Colle tes données ici"></textarea><button class="btn large" data-act="importe">Ajouter</button>')); },
  importe() {
    try {
      const n = JSON.parse(etat.form.texte);
      if (n.v !== 1 || !['jardins', 'seances', 'objectifs'].every((k) => Array.isArray(n[k]))) throw 0;
      const uid = D.uid; D = { ...fusion(D, n), uid }; memoriser(); ecrireLocal(); envoyerBientot(); ouvrir(null); location.hash = 'jardins'; afficher(); dire('Tes données sont là !');
    } catch (e) { dire("Ce texte n'est pas une sauvegarde de Pousse. Recopie-le en entier."); }
  },
  effacer(d, e, el) {
    if (!el.dataset.sur) { el.dataset.sur = 1; el.textContent = 'Oui, tout effacer'; dire('Touche encore une fois. On ne pourra pas revenir en arrière.'); return; }
    D = donneesVides(); memoriser(); ecrireLocal(); location.hash = 'jardins'; afficher();
  },
  // --- compte et amis (le travail est dans comptes.js) ---
  connexion(d) { etat.connexion = d.v; afficher(); },
  quitter(d, e, el) { quitter(el); },
  'suppr-compte'() { ouvrir(boiteSupprCompte); },
  accepter(d) { accepterAmi(d.id); },
  refuser(d) { retirerAmi(d.id); },
  'retirer-ami'(d, e, el) { if (!el.dataset.sur) { el.dataset.sur = 1; dire('Touche encore une fois pour retirer cet ami.'); return; } location.hash = 'amis'; retirerAmi(d.id); },
  partage(d) { D.partage = { ...D.partage, [d.k]: !D.partage[d.k] }; sauver(); afficher(); },
  'copier-code'() { navigator.clipboard ? navigator.clipboard.writeText('POUSSE-' + D.code).then(() => dire('Copié ! Envoie-le à tes amis.'), () => dire('Recopie-le à la main.')) : dire('Recopie-le à la main.'); },
  fermer() { if (contenuFenetre === boiteFin) return enregistrerFin(); ouvrir(null); afficher(); },
  voile(d, e, el) { if (e.target === el) actions.fermer(); }
};

// Un seul écouteur pour tous les boutons : on regarde leur data-act
document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (el && actions[el.dataset.act] && !(el.dataset.act === 'voile' && e.target !== el)) actions[el.dataset.act](el.dataset, e, el);
});
document.addEventListener('input', (e) => { const c = e.target.dataset.champ; if (c && etat.form) etat.form[c] = e.target.value; });
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') { if (!focus.hidden) fermerFocus(); else if (contenuFenetre) actions.fermer(); }
  if (e.key === 'Enter' && e.target.id === 'autre') actions['f-ajoute']({});
});
addEventListener('hashchange', () => { if (!etat.garde) { etat.choix = null; etat.bouge = false; } etat.garde = false; etat.annee = null; ouvrir(null); fermerFocus(); scrollTo(0, 0); afficher(); });
let redim; addEventListener('resize', () => { clearTimeout(redim); redim = setTimeout(() => { ajuster(); battre(); dessinerFocus(); }, 80); });
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') { battre(); garderAllume(); envoyerBientot(); } });
// Si l'app est ouverte dans deux onglets, ils se mettent d'accord
addEventListener('storage', (e) => { if (e.key === CLE) { charger(); afficher(); } });

// ================================================================ C'est parti !
charger();
afficher();
brancher();
if (!sauvegardeOK) dire('Ton navigateur bloque la sauvegarde : tes heures seront perdues en fermant.');
// Permet d'ouvrir l'app sans internet (voir sw.js)
if ('serviceWorker' in navigator && location.protocol === 'https:' && window === window.top) navigator.serviceWorker.register('sw.js').catch(() => {});
