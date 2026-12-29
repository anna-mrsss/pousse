/* =====================================================================
   ecrans.js : une fonction par écran. Chacune rend le texte HTML à afficher.
   Les boutons portent data-act="..." : ce qu'ils font est écrit dans app.js.
   ===================================================================== */

// Ce que l'écran retient pendant que l'app est ouverte (pas sauvegardé)
const etat = { choix: null, bouge: false, periode: 'semaine', rayon: null, annee: null, form: null, fin: null, connexion: '' };

// Les petites icônes au trait
const IC = {
  jardins: '<path d="M12 21V11M12 14C7 14 5 11 5 7c4 0 7 2 7 7zM12 11c0-4 3-7 7-7 0 5-3 7-7 7z"/>',
  objectifs: '<circle cx="12" cy="12" r="9"/><path d="M8 12.5l3 3 5.5-6.5"/>',
  ile: '<path d="M3 18c2-1.6 4-1.6 6 0s4 1.6 6 0 4-1.6 6 0M6 14c1-4 3-6 6-6s5 2 6 6M12 8V3l5 2-5 1.5"/>',
  amis: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-4 3-6 6.5-6s6.5 2 6.5 6M16 5a3.5 3.5 0 0 1 0 6.5M17.5 14.5c2.5.7 4 2.6 4 5.5"/>',
  stats: '<path d="M5 20v-7M12 20V5M19 20v-10"/>',
  boutique: '<path d="M4 9h16l-1.5 11h-13zM8 9a4 4 0 0 1 8 0"/>',
  reglages: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  crayon: '<path d="M4 20l1-4L16 5l3 3L8 19z"/>', plein: '<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5"/>', palette: '<path d="M12 3a9 9 0 1 0 0 18c2 0 2-1.500 1.5-3s1-2.5 2.5-2.5H18a3 3 0 0 0 3-3C21 7 17 3 12 3z"/><path d="M7.5 12h.01M10 7.5h.01M15 8h.01"/>',
  croix: '<path d="M6 6l12 12M18 6L6 18"/>', coche: '<path d="M5 13l5 5L20 7"/>'
};
const ic = (n) => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[n]}</svg>`;
const point = (c) => `<span class="point" style="background:${propre(c)}"></span>`;

const PAGES = [['jardins', 'Jardins'], ['objectifs', 'Objectifs'], ['ile', 'Mon île'], ['amis', 'Amis'], ['stats', 'Stats'], ['boutique', 'Boutique']];
const vueMenu = (ici) => PAGES.map(([p, nom]) => `<a href="#${p}" class="${p === ici || (p === 'amis' && ici === 'ami') ? 'ici' : ''}" ${p === ici ? 'aria-current="page"' : ''}>${ic(p)}${nom}${p === 'amis' && demandesRecues().length ? `<span class="bulle">${demandesRecues().length}</span>` : ''}</a>`).join('');

// Le rappel « séance en cours », visible sur toutes les pages
const rappel = () => {
  if (!D.encours) return '';
  const m = matiereDe(jardinDe(D.encours.j), D.encours.m);
  return m ? `<a class="btn mer" href="#revision-${D.encours.j}-${m.id}">${propre(m.nom)} : <span data-temps></span></a>` : '';
};

// ---------------------------------------------------------------- Mes jardins
function vueJardins() {
  const entete = `<div class="entete"><h1>Mes jardins</h1><a class="icone-btn" href="#reglages" aria-label="Réglages">${ic('reglages')}</a></div>`;
  if (!D.jardins.length) {
    return `<div class="page">${entete}<div class="bloc vide">${vignetteArbre('sakura', 3, 190)}<h2>Plante ton premier jardin</h2><p>Un jardin, c'est un projet, par exemple « DS de janvier ». Chaque matière y a son arbre, et il pousse quand tu révises.</p><button class="btn" data-act="nouveau-jardin">Planter un jardin</button></div></div>`;
  }
  const an = secondes({ de: debutAnnee(anneeScolaire(new Date())) });
  return `<div class="page">${entete}${rappel()}<div class="grille">`
    + D.jardins.map((j) => `<a class="carte carte-jardin" href="#jardin-${j.id}"><span class="apercu"><span class="scene" data-cadrage="0.62">${sceneJardin(j, fabriqueJardin(j)).replace(/<button.*?<\/button>/g, '')}</span></span><span class="legende"><span>${propre(j.nom)}</span><small>${duree(secondes({ j: j.id }))}</small></span></a>`).join('')
    + `<a class="carte carte-jardin" href="#ile"><span class="apercu"><span class="scene" data-cadrage="0.585">${sceneIle(anneeScolaire(new Date()), an / 3600).html}</span></span><span class="legende"><span>Mon île</span><small>${duree(an)} cette année</small></span></a>`
    + `<button class="nouveau" data-act="nouveau-jardin">Planter un jardin surprise</button></div></div>`;
}

// ---------------------------------------------------------------- Un jardin
// Les boutons pour choisir une matière. « bouton » fabrique un bouton ou un lien selon l'écran.
const choixMatiere = (j, choisie, bouton) => j.matieres.length < 2 ? '' : `<div class="puces defile" role="group" aria-label="Choisir la matière">${j.matieres.map((m, i) => bouton(m, i, `class="puce${i === choisie ? ' oui' : ''}"`, point(m.c) + propre(m.nom))).join('')}</div>`;
function vueJardin(id) {
  const j = jardinDe(id);
  if (!j) return vueJardins();
  const g = fabriqueJardin(j);
  let c = etat.choix;
  if (!c || !(c.type === 'arbre' ? j.matieres : j.achats || [])[c.i]) c = etat.choix = j.matieres.length ? { type: 'arbre', i: 0 } : null;
  let panneau;
  if (!c) panneau = `<p>Ce jardin n'a pas encore de matière.</p><button class="btn" data-act="modifier-jardin" data-j="${j.id}">Ajouter une matière</button>`;
  else if (c.type === 'arbre') {
    const m = j.matieres[c.i], h = secondes({ j: j.id, m: m.id });
    panneau = `<div class="ligne">${point(m.c)}<h2 class="pousse">${propre(m.nom)}</h2><small>${ARBRES[hasard.espece(j.n, m.p)][0]}</small></div>
      <p>${etat.bouge ? "Touche l'endroit où tu veux le planter." : duree(h) + ', ' + suiteArbre(h / 3600)}</p>
      <div class="ligne"><button class="btn doux pousse" data-act="bouger">${etat.bouge ? 'Annuler' : 'Déplacer'}</button><a class="btn pousse" href="#revision-${j.id}-${m.id}">Réviser</a></div>`;
  } else {
    const a = j.achats[c.i], b = BOUTIQUE.find((x) => x[0] === a.nom) || ['', 'Objet'];
    panneau = `<h2>${b[1]}</h2><p>${etat.bouge ? "Touche l'endroit où tu veux le poser." : 'Il vient de la boutique.'}</p>
      <div class="ligne"><button class="btn doux pousse" data-act="bouger">${etat.bouge ? "C'est bien là" : 'Déplacer'}</button><button class="btn doux pousse" data-act="rendre">Rendre (+${a.prix})</button></div>`;
  }
  // En haut du panneau : toutes les matières du jardin, pour passer de l'une à l'autre
  if (!etat.bouge) panneau = choixMatiere(j, c && c.type === 'arbre' ? c.i : -1, (m, i, classe, texte) => `<button ${classe} data-act="choisir" data-type="arbre" data-i="${i}">${texte}</button>`) + panneau;
  return `<div class="vue${etat.bouge ? ' bouge' : ''}"><div class="cadre"><div class="scene">${sceneJardin(j, g, c)}</div></div>
    <div class="interface"><header><div class="entete"><a class="pilule" href="#jardins">Mes jardins</a><button class="pilule" data-act="modifier-jardin" data-j="${j.id}">Modifier</button></div>
    <div class="titre-scene"><h1>${propre(j.nom)}</h1><p>${g.saison}, ${duree(secondes({ j: j.id }))} de travail</p></div></header>
    <div class="panneau">${panneau}</div></div></div>`;
}

// ---------------------------------------------------------------- Révision en cours
function vueRevision(jid, mid) {
  const j = jardinDe(jid), m = matiereDe(j, mid);
  if (!m) return vueJardins();
  const moi = D.encours && D.encours.j === jid && D.encours.m === mid, libre = D.chrono.mode === 'libre';
  return `<div class="vue"><div class="cadre"><div class="scene"><img class="fond" src="img/pre.webp" alt=""><div id="arbre"></div></div></div>
    <div class="interface"><header><div class="entete"><a class="pilule" href="#jardin-${jid}">Jardin</a><div class="ligne"><button class="icone-btn" data-act="personnaliser" aria-label="Personnaliser le chrono">${ic('palette')}</button><button class="icone-btn" data-act="concentration" aria-label="Mode concentration, plein écran">${ic('plein')}</button></div></div>
    <div class="chrono">${chronoRond()}<div class="temps"><div class="chiffres" data-chiffres></div><div data-phase></div></div></div></header>
    <div class="panneau">${moi ? '' : choixMatiere(j, j.matieres.indexOf(m), (x, i, classe, texte) => `<a ${classe} href="#revision-${jid}-${x.id}">${texte}</a>`)}<div class="ligne">${point(m.c)}<h2 class="pousse">${propre(m.nom)}</h2><small>${ARBRES[hasard.espece(j.n, m.p)][0]}</small></div><p id="suite"></p>
    ${moi ? '' : `<div class="puces"><button class="puce${libre ? ' oui' : ''}" data-act="mode" data-v="libre">Libre</button><button class="puce${libre ? '' : ' oui'}" data-act="mode" data-v="pauses">25 min / 5 min</button></div>`}
    <div class="ligne"><button class="btn pousse" data-act="go" data-j="${jid}" data-m="${mid}">${moi ? (D.encours.depart ? 'Pause' : 'Reprendre') : 'Démarrer'}</button>${moi ? '<button class="btn doux pousse" data-act="terminer">Terminer</button>' : ''}</div></div></div></div>`;
}

// ---------------------------------------------------------------- Objectifs
function vueObjectifs() {
  const auj = debutJour(new Date()), fait = secondes({ de: debutSemaine(new Date()) }) / 3600;
  // On montre ce qui reste à faire, et ce qui a été fait aujourd'hui
  const liste = D.objectifs.filter((o) => !o.fait || o.fait >= +auj), nb = liste.filter((o) => o.fait).length;
  return `<div class="page"><div class="entete"><h1>Mes objectifs</h1><button class="btn" data-act="nouvel-objectif">Ajouter</button></div>${rappel()}<div class="deux">
    <section class="bloc rose"><div class="ligne"><p class="pousse">Cette semaine<br>${duree(fait * 3600)} sur ${D.semaine} h</p><button class="choix-rond" data-act="semaine" data-v="-1" aria-label="Enlever une heure">−</button><button class="choix-rond" data-act="semaine" data-v="1" aria-label="Ajouter une heure">+</button></div>
    <div class="barre"><i style="width:${Math.min(100, fait / D.semaine * 100)}%"></i></div><p>${fait >= D.semaine ? 'Objectif de la semaine atteint, bravo !' : 'Encore ' + duree(Math.ceil((D.semaine - fait) * 60) * 60) + ' pour y arriver.'}</p></section>
    <section class="bloc"><h2>Aujourd'hui${liste.length ? `, ${nb} sur ${liste.length} fait${nb > 1 ? 's' : ''}` : ''}</h2>`
    + (liste.length ? liste.map((o) => {
      const m = matiereDe(jardinDe(o.j), o.m) || { nom: 'Matière supprimée', c: '#b9a9c2' };
      return `<div class="ligne"><button class="coche" style="border-color:${propre(m.c)};${o.fait ? 'background:' + propre(m.c) : ''}" data-act="cocher" data-id="${o.id}" aria-pressed="${!!o.fait}" aria-label="Objectif fait : ${propre(o.quoi)}">${o.fait ? ic('coche') : ''}</button><div class="pousse"><div class="${o.fait ? 'fait' : ''}">${propre(o.quoi)}</div><small>${propre(m.nom)}, ${o.min} min</small></div>${o.fait || !m.id ? '' : `<a class="pilule" style="background:var(--vert-clair)" href="#revision-${o.j}-${o.m}">Y aller</a>`}<button class="icone-btn" style="background:none" data-act="suppr-objectif" data-id="${o.id}" aria-label="Supprimer : ${propre(o.quoi)}">${ic('croix')}</button></div>`;
    }).join('') : `<p>Choisis un petit objectif de 10 à 25 minutes. Chaque objectif fait rapporte 5 pièces.</p>`)
    + '</section></div></div>';
}

// ---------------------------------------------------------------- Mon île
function vueIle() {
  const ici = anneeScolaire(new Date()), a = etat.annee || ici, s = secondes({ de: debutAnnee(a), a: debutAnnee(a + 1) }), h = s / 3600, { g, html } = sceneIle(a, h);
  const P = hasard.paliers(), i = P.findIndex(([x]) => h < x), avant = i > 0 ? P[i - 1][0] : 0;
  const mois = Array.from({ length: 12 }, (_, k) => secondes({ de: new Date(a, 8 + k, 1), a: new Date(a, 9 + k, 1) })), max = Math.max(3600, ...mois);
  const annees = [...new Set(D.seances.map((x) => anneeScolaire(new Date(x.debut))).concat(ici))].sort();
  return `<div class="vue"><div class="cadre"><div class="scene">${html}</div></div><div class="interface${g.nuit ? ' blanc' : ''}"><header>
    ${annees.length > 1 ? `<div class="puces" style="margin-bottom:10px;color:var(--encre)">${annees.map((y) => `<button class="puce${y === a ? ' oui' : ''}" data-act="annee" data-v="${y}">${y}-${y + 1}</button>`).join('')}</div>` : ''}
    <h1 style="font-size:24px">Mon île ${a}-${a + 1}</h1><div class="gros">${duree(s)}</div><p>de révision, tout compris</p></header>
    <div class="panneau" style="color:var(--encre)"><div class="jours" style="gap:5px">${mois.map((v, k) => `<div class="${a === ici && (8 + k) % 12 === new Date().getMonth() ? 'ici' : ''}" title="${duree(v)}"><i style="height:${Math.max(3, v / max * 40)}px;border-radius:4px 4px 2px 2px"></i>${'SONDJFMAMJJA'[k]}</div>`).join('')}</div>
    <p>${i < 0 ? 'Ton île est complète !' : 'Encore ' + duree(Math.ceil((P[i][0] - h) * 60) * 60) + ' avant ' + P[i][1]}</p><div class="barre"><i style="background:var(--mer);width:${i < 0 ? 100 : (h - avant) / (P[i][0] - avant) * 100}%"></i></div></div></div></div>`;
}

// ---------------------------------------------------------------- Statistiques
function vueStats() {
  const now = new Date(), sem = debutSemaine(now), an = anneeScolaire(now);
  // On compare au même moment de la semaine (ou du mois) d'avant, pour que ce soit juste
  const ecart = (x, y, quoi) => (x === 0 && y === 0 ? 'Prête à commencer ?' : Math.abs(x - y) < 60 ? 'Pareil ' + quoi : duree(Math.abs(x - y)) + (x > y ? ' de plus ' : ' de moins ') + quoi + ', au même moment');
  const s1 = secondes({ de: sem }), s0 = secondes({ de: ajouteJours(sem, -7), a: new Date(+now - 7 * 864e5) });
  const finMois0 = Math.min(+new Date(now.getFullYear(), now.getMonth() - 1, now.getDate(), now.getHours(), now.getMinutes()), +debutMois(now));
  const m1 = secondes({ de: debutMois(now) }), m0 = secondes({ de: debutMois(now, -1), a: finMois0 });
  const jours = Array.from({ length: 7 }, (_, k) => { const d = ajouteJours(now, k - 6); return [d, secondes({ de: debutJour(d), a: ajouteJours(debutJour(d), 1) })]; }), max = Math.max(1800, ...jours.map((x) => x[1]));
  const de = { semaine: sem, mois: debutMois(now), annee: debutAnnee(an), tout: 0 }[etat.periode];
  const par = {};
  D.seances.forEach((x) => { if (x.debut < +de) return; const m = matiereDe(jardinDe(x.j), x.m) || x, k = m.nom || 'Autre'; par[k] = par[k] || { s: 0, c: m.c || '#b9a9c2' }; par[k].s += x.sec; });
  const mat = Object.entries(par).sort((a, b) => b[1].s - a[1].s), top = mat.length ? mat[0][1].s : 1;
  return `<div class="page"><div class="entete"><h1>Mes statistiques</h1><button class="btn doux" data-act="ajout-main">Ajouter du temps à la main</button></div>${rappel()}
    <div class="tuiles"><div class="tuile">Cette semaine<b>${duree(s1)}</b><small>${ecart(s1, s0, 'que la semaine dernière')}</small></div>
    <div class="tuile">Ce mois-ci<b>${duree(m1)}</b><small>${ecart(m1, m0, 'que le mois dernier')}</small></div>
    <div class="tuile">Cette année<b>${duree(secondes({ de: debutAnnee(an) }))}</b><small>depuis septembre</small></div>
    <div class="tuile">Mes pièces<b class="piece">${pieces()}</b><small>1 toutes les 5 minutes</small></div></div>
    <div class="deux"><section class="bloc"><h2>Les 7 derniers jours</h2><div class="jours">${jours.map(([d, v], k) => `<div class="${k === 6 ? 'ici' : ''}"><span>${v ? duree(v) : ''}</span><i style="height:${Math.max(3, v / max * 120)}px"></i>${d.toLocaleDateString('fr-FR', { weekday: 'short' })}</div>`).join('')}</div></section>
    <section class="bloc"><h2>Par matière</h2><div class="puces">${[['semaine', 'Semaine'], ['mois', 'Mois'], ['annee', 'Année'], ['tout', 'Tout']].map(([v, n]) => `<button class="puce${etat.periode === v ? ' oui' : ''}" data-act="periode" data-v="${v}">${n}</button>`).join('')}</div>
    ${mat.length ? mat.map(([n, x]) => `<div><div class="ligne" style="justify-content:space-between"><span>${propre(n)}</span><span>${duree(x.s)}</span></div><div class="barre"><i style="background:${propre(x.c)};width:${x.s / top * 100}%"></i></div></div>`).join('') : '<p>Rien sur cette période. Lance un chrono et ça se remplira tout seul.</p>'}</section>
    <section class="bloc rose"><h2>Ton cerveau cette semaine</h2>${s1 ? `<p>${FAITS[0](s1)[0].replace('Pendant cette séance', 'En ' + duree(s1) + ' de révision')}</p>` : '<p>Révise un peu, et je te dirai ce que ton cerveau a dépensé.</p>'}<p>${FAITS[1 + sem.getDate() % (FAITS.length - 1)]()[0]}</p><small>Sources : <a href="${FAITS[0](1)[2]}" target="_blank" rel="noopener">${FAITS[0](1)[1]}</a>, <a href="${FAITS[1 + sem.getDate() % (FAITS.length - 1)]()[2]}" target="_blank" rel="noopener">${FAITS[1 + sem.getDate() % (FAITS.length - 1)]()[1]}</a></small></section>
    <section class="bloc"><h2>Dernières séances</h2>${D.seances.length ? [...D.seances].sort((a, b) => b.debut - a.debut).slice(0, 8).map((x) => { const m = matiereDe(jardinDe(x.j), x.m) || x; return `<div class="ligne">${point(m.c || '#b9a9c2')}<div class="pousse">${propre(m.nom || 'Autre')}<br><small>${new Date(x.debut).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })}</small></div><span>${duree(x.sec)}</span><button class="icone-btn" style="background:none" data-act="suppr-seance" data-id="${x.id}" aria-label="Supprimer cette séance">${ic('croix')}</button></div>`; }).join('') : "<p>Aucune séance pour l'instant.</p>"}</section></div></div>`;
}

// ---------------------------------------------------------------- Boutique
function vueBoutique() {
  const p = pieces();
  if (!jardinDe(etat.rayon)) etat.rayon = D.jardins.length ? D.jardins[D.jardins.length - 1].id : null;
  return `<div class="page"><div class="entete"><h1>Boutique</h1><span class="piece" style="font-size:24px">${p}</span></div>
    <p>Tu gagnes 1 pièce toutes les 5 minutes de révision, et 5 par objectif fait.</p>
    ${D.jardins.length ? `<div class="etiquette">Pour quel jardin ?<div class="puces">${D.jardins.map((j) => `<button class="puce${j.id === etat.rayon ? ' oui' : ''}" data-act="rayon" data-v="${j.id}">${propre(j.nom)}</button>`).join('')}</div></div>` : '<p>Plante d\'abord un jardin, tu pourras ensuite le décorer.</p>'}
    <div class="rayon">${BOUTIQUE.map(([n, nom, prix]) => `<div class="article">${vignette(n, 96)}<div>${nom}</div><button class="btn ${p >= prix ? '' : 'doux'} large" data-act="acheter" data-n="${n}" ${p >= prix && etat.rayon ? '' : 'disabled'} aria-label="Acheter ${nom}, ${prix} pièces"><span class="piece">${prix}</span></button></div>`).join('')}</div></div>`;
}

// ---------------------------------------------------------------- Réglages
const vueReglages = () => `<div class="page"><div class="entete"><h1>Réglages</h1><a class="btn doux" href="#jardins">Retour</a></div><div class="deux">
  <section class="bloc"><h2>Mon chrono</h2><p>Change sa couleur, son contour et ses décorations.</p><button class="btn" data-act="personnaliser">Personnaliser</button></section>
  <section class="bloc"><h2>Mon compte</h2><p>${nuage.moi ? 'Tes heures sont les mêmes sur tous tes appareils.' : 'Retrouve tes heures sur ton téléphone et ton ordinateur, et ajoute tes amis.'}</p><a class="btn" href="#compte">${nuage.moi ? 'Voir mon compte' : 'Créer un compte ou me connecter'}</a></section>
  <section class="bloc"><h2>Ma copie de secours</h2><p>Garde une copie de tes données où tu veux. Si tu la recolles, elle s'ajoute à ce qui est déjà là.</p><div class="ligne" style="flex-wrap:wrap"><button class="btn" data-act="exporter">Copier mes données</button><button class="btn doux" data-act="importer">Coller des données</button></div></section>
  ${nuage.moi ? '' : '<section class="bloc"><h2>Tout effacer</h2><p>Supprime tes jardins, tes heures et tes objectifs de cet appareil.</p><button class="btn rouge" data-act="effacer">Tout effacer</button></section>'}</div></div>`;

// ================================================================ Les fenêtres
const boite = (titre, contenu) => `<div class="voile" data-act="voile"><div class="boite" role="dialog" aria-modal="true" aria-label="${propre(titre)}"><div class="ligne"><h2 class="pousse" style="font-size:25px">${propre(titre)}</h2><button class="icone-btn" data-act="fermer" aria-label="Fermer">${ic('croix')}</button></div>${contenu}</div></div>`;

// Créer ou modifier un jardin
function boiteJardin() {
  const f = etat.form, noms = f.matieres.map((m) => m.nom.toLowerCase());
  return boite(f.id ? 'Modifier le jardin' : 'Un nouveau jardin', `<label>Son nom<input type="text" id="nom" data-champ="nom" maxlength="40" value="${propre(f.nom)}" placeholder="DS de janvier"></label>
    <div class="etiquette">Ses matières, 8 au plus<div class="puces">${f.matieres.map((m, i) => `<button class="puce oui" data-act="f-retire" data-i="${i}" aria-label="Retirer ${propre(m.nom)}">${point(m.c)}${propre(m.nom)} ×</button>`).join('')}${f.matieres.length < 8 ? PROPOSEES.filter((n) => !noms.includes(n.toLowerCase())).map((n) => `<button class="puce" data-act="f-ajoute" data-v="${n}">+ ${n}</button>`).join('') : ''}</div></div>
    ${f.matieres.length < 8 ? `<div class="ligne"><input type="text" id="autre" class="champ" data-champ="autre" maxlength="30" value="${propre(f.autre || '')}" placeholder="Une autre matière" aria-label="Une autre matière"><button class="btn doux" data-act="f-ajoute">Ajouter</button></div>` : ''}
    ${f.id ? '' : '<p><small>Le paysage, la saison, la maison et les arbres sont tirés au hasard.</small></p>'}
    <button class="btn large" data-act="f-valide">${f.id ? 'Enregistrer' : 'Planter'}</button>${f.id ? '<button class="btn rouge large" data-act="suppr-jardin">Supprimer ce jardin</button>' : ''}`);
}

// Ajouter un objectif, ou du temps à la main (presque le même formulaire)
function boiteChoix() {
  const f = etat.form, j = jardinDe(f.j), obj = f.type === 'objectif';
  return boite(obj ? 'Nouvel objectif' : 'Ajouter du temps', `${D.jardins.length > 1 ? `<div class="etiquette">Quel jardin ?<div class="puces">${D.jardins.map((x) => `<button class="puce${x.id === f.j ? ' oui' : ''}" data-act="f-set" data-k="j" data-v="${x.id}">${propre(x.nom)}</button>`).join('')}</div></div>` : ''}
    <div class="etiquette">Quelle matière ?<div class="puces">${j.matieres.map((m) => `<button class="puce${m.id === f.m ? ' oui' : ''}" data-act="f-set" data-k="m" data-v="${m.id}">${point(m.c)}${propre(m.nom)}</button>`).join('')}</div></div>
    ${obj ? `<label>Que veux-tu faire ?<input type="text" id="quoi" data-champ="quoi" maxlength="80" value="${propre(f.quoi)}" placeholder="Refaire l'exercice 2"></label>
    <div class="etiquette">Combien de temps ?<div class="puces">${[10, 15, 20, 25].map((n) => `<button class="puce${n === f.min ? ' oui' : ''}" data-act="f-set" data-k="min" data-v="${n}">${n} min</button>`).join('')}</div></div>`
    : `<label>Combien de minutes ?<input type="number" id="min" data-champ="min" min="1" max="960" inputmode="numeric" value="${propre(f.min)}"></label><label>Quel jour ?<input type="date" id="jour" data-champ="jour" max="${isoJour(new Date())}" value="${propre(f.jour)}"></label>`}
    <button class="btn large" data-act="f-choix-valide">Ajouter</button>`);
}
const isoJour = (d) => d.getFullYear() + '-' + deux(d.getMonth() + 1) + '-' + deux(d.getDate());

// Fin de séance : on vérifie la durée, puis on fête ça
const boiteFin = () => boite('Séance terminée', `<p>${etat.fin.max > 180 ? "C'est long ! Tu as vraiment travaillé tout ce temps ? Corrige si tu avais oublié le chrono." : "Si tu avais oublié le chrono, tu peux corriger."}</p>
  <div class="ligne" style="justify-content:center;gap:20px"><button class="icone-btn" data-act="fin-min" data-v="-5" aria-label="5 minutes de moins">−5</button><span class="gros">${duree(etat.fin.min * 60)}</span><button class="icone-btn" data-act="fin-min" data-v="5" aria-label="5 minutes de plus">+5</button></div>
  <button class="btn large" data-act="fin-valide">Enregistrer</button><button class="btn doux large" data-act="fin-jeter">Ne pas compter cette séance</button>`);
function boiteBravo(b) {
  const [fait, source, lien] = b.fait;
  return boite('Bravo !', `<div style="text-align:center">${vignetteArbre(b.esp, b.etape, 170)}<p style="font-size:20px">+ ${duree(b.sec)} en ${propre(b.nom)}</p><p>${b.grandi ? ['', 'Ton arbre a grandi !', 'Ton arbre est adulte !', 'Ton arbre est tout en fleurs !', 'Tes fruits sont mûrs !'][b.etape] : b.suite}</p>${b.pieces ? `<p class="piece">+ ${b.pieces}</p>` : ''}</div>
    ${b.objectifs.length ? `<div class="etiquette">Tu as fini un objectif ?${b.objectifs.map((o) => { const x = D.objectifs.find((y) => y.id === o); return `<div class="ligne"><button class="coche" style="border-color:var(--rose);${x.fait ? 'background:var(--rose-clair)' : ''}" data-act="cocher-bravo" data-id="${x.id}" aria-pressed="${!!x.fait}" aria-label="${propre(x.quoi)}">${x.fait ? ic('coche') : ''}</button><span style="font-size:16px">${propre(x.quoi)}</span></div>`; }).join('')}</div>` : ''}
    <div class="bloc rose"><p>${fait}</p><small>Source : <a href="${lien}" target="_blank" rel="noopener">${source}</a></small></div><button class="btn large" data-act="fermer">Continuer</button>`);
}

// Personnaliser le chrono
function boiteChrono() {
  const rangee = (titre, cle, liste, f) => `<div class="etiquette">${titre}<div class="puces">${liste.map((x, i) => `<button class="choix-rond${D.chrono[cle] === i ? ' oui' : ''}" data-act="ch" data-k="${cle}" data-v="${i}" aria-pressed="${D.chrono[cle] === i}" aria-label="${x[0]}"><svg width="34" height="34" viewBox="-17 -17 34 34">${f(x, i)}</svg></button>`).join('')}</div></div>`;
  const rien = '<path d="M-9 9L9 -9" stroke="#75667f" stroke-width="2.500"/>';
  return boite('Mon chrono', `<div style="width:190px;margin:0 auto;position:relative">${chronoRond()}<div class="temps" style="font-size:36px">25:00</div></div>`
    + rangee('Couleur', 'couleur', CH_COULEURS, (x) => `<circle r="16" fill="${x[1]}"/>`)
    + rangee('Contour', 'contour', CH_CONTOURS, (x, i) => (i ? `<circle r="12" fill="none" stroke="${x[1]}" stroke-width="5"/>` : rien))
    + rangee('Décorations', 'deco', CH_DECOS, (x, i) => (i ? `<path d="${x[1]}" fill="${x[2]}"/>` : rien)) + '<button class="btn large" data-act="fermer">C\'est parfait</button>');
}
