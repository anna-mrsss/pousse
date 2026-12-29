/* =====================================================================
   comptes.js : ton compte, la synchronisation entre tes appareils, et
   tes amis. Firebase garde quatre sortes de fiches :
   - comptes/moi : toutes mes données (moi seule peux les lire)
   - profils/moi : seulement ce que je partage avec mes amis
   - codes/K7M2PQ : à qui appartient ce code d'ami
   - liens/lui_moi : une demande d'ami, ou une amitié
   ===================================================================== */
const nuage = { actif: !!FIREBASE.apiKey, charge: false, moi: null, pret: false, etat: '', liens: [], profils: {}, luLe: 0 };
let auth, db, arrets = [], minuteur, enVol = false, encore = false, dernierProfil = '';
const fiche = (coll, id) => db.collection(coll).doc(id);

// ================================================================ Démarrer
const chargerScript = (src) => new Promise((ok, non) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = non; document.head.append(s); });
async function brancher() {
  if (!nuage.actif) return;
  try {
    if (!window.firebase) for (const f of ['app', 'auth', 'firestore']) await chargerScript(`js/firebase/firebase-${f}-compat.js`);
    firebase.initializeApp(FIREBASE); auth = firebase.auth(); db = firebase.firestore();
    auth.languageCode = 'fr';
    auth.onAuthStateChanged(connexion);
  } catch (e) { nuage.charge = true; nuage.etat = "Firebase ne répond pas. Vérifie js/config.js."; rafraichirDoux(); }
}
// Appelée par Firebase quand on se connecte ou se déconnecte
function connexion(u) {
  arrets.forEach((f) => f()); arrets = [];
  Object.assign(nuage, { charge: true, moi: u, pret: false, liens: [], profils: {}, luLe: 0, etat: u ? 'Connexion...' : '' }); dernierProfil = '';
  if (u) {
    // Les données d'un autre compte ne doivent jamais se mélanger aux miennes
    if (D.uid && D.uid !== u.uid) D = donneesVides();
    D.uid = u.uid; memoriser(); ecrireLocal();
    // Firebase nous prévient dès que mes données changent sur un autre appareil
    arrets.push(fiche('comptes', u.uid).onSnapshot({ includeMetadataChanges: true }, recevoir, panne));
    arrets.push(db.collection('liens').where('membres', 'array-contains', u.uid).onSnapshot((s) => { nuage.liens = s.docs.map((d) => ({ id: d.id, ...d.data() })); nuage.luLe = 0; if (route[0].startsWith('ami')) lireAmis(); rafraichirDoux(); }, panne));
  }
  rafraichirDoux();
}
function panne(e) {
  nuage.etat = e.code === 'permission-denied' ? 'Firebase refuse l\'accès. Vérifie que les règles sont bien publiées.' : 'Hors ligne, tout partira plus tard.';
  rafraichirDoux();
}

// ================================================================ Synchroniser
function recevoir(s) {
  if (s.metadata.fromCache) { if (!navigator.onLine) nuage.etat = 'Hors ligne, tout partira plus tard.'; return; }
  if (!s.exists && nuage.pret) { auth.signOut(); return; }    // le compte a été supprimé sur un autre appareil
  const premiere = !nuage.pret; nuage.pret = true;
  if (s.exists) integrer(JSON.parse(s.data().json));
  if (!s.exists || premiere || enNuage(D) !== s.data().json) envoyerBientot(0); else nuage.etat = 'À jour';
}
// Mélange les données reçues avec celles d'ici (voir fusion dans donnees.js)
function integrer(recu) {
  const avant = enNuage(D), uid = D.uid; D = { ...fusion(D, recu), uid };
  memoriser(); ecrireLocal();
  if (enNuage(D) !== avant) rafraichirDoux();
}
// On attend un peu, pour envoyer plusieurs changements d'un coup
function envoyerBientot(delai = 1200) {
  if (!nuage.moi || !nuage.pret) return;
  clearTimeout(minuteur); minuteur = setTimeout(envoyer, delai);
}
async function envoyer() {
  if (!nuage.moi || !nuage.pret) return false;
  if (enVol) { encore = true; return false; }
  if (!navigator.onLine) { nuage.etat = 'Hors ligne, tout partira plus tard.'; return false; }
  enVol = true; let ok = false; const u = nuage.moi.uid;
  try {
    // Transaction : si un autre appareil écrit en même temps, Firebase recommence avec les deux versions
    const f = await db.runTransaction(async (t) => {
      const s = await t.get(fiche('comptes', u)), vieux = s.exists ? s.data().json : null, neuf = vieux ? fusion(D, JSON.parse(vieux)) : fusion(D, D), json = enNuage(neuf);
      if (json !== vieux) t.set(fiche('comptes', u), { json, maj: firebase.firestore.FieldValue.serverTimestamp() });
      return neuf;
    });
    if (nuage.moi && nuage.moi.uid === u) { integrer(f); await publier(); nuage.etat = 'À jour'; ok = true; }
  } catch (e) { panne(e); }
  enVol = false;
  if (encore) { encore = false; envoyerBientot(300); }
  const n = $('etat-sync'); if (n) n.textContent = nuage.etat;
  return ok;
}

// ================================================================ Ce que voient mes amis
const LETTRES = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';    // sans I, L, O, 0 ni 1 : on les confond
const nouveauCode = () => Array.from(crypto.getRandomValues(new Uint32Array(6)), (n) => LETTRES[n % LETTRES.length]).join('');
function monProfil() {
  const p = D.partage, now = new Date(), a = anneeScolaire(now), an = secondes({ de: debutAnnee(a) }), r = {};
  if (p.heures) Object.assign(r, { sem: +debutSemaine(now), semaine: secondes({ de: debutSemaine(now) }), a, annee: an });
  if (p.ile) r.ile = { n: D.departIle + a - 2026, h: Math.round(an / 360) / 10 };
  if (p.jardins) r.jardins = D.jardins.map((j) => ({ nom: j.nom, n: j.n, total: Math.round(secondes({ j: j.id }) / 360) / 10, arbres: j.matieres.map((m) => ({ h: Math.round(secondes({ j: j.id, m: m.id }) / 360) / 10, p: m.p, place: m.place || null })), achats: (j.achats || []).map(({ nom, x, y }) => ({ nom, x, y })) }));
  return r;
}
async function publier() {
  const u = nuage.moi.uid, pseudo = D.pseudo || 'Sans nom';
  for (let i = 0; !D.code && i < 5; i++) {      // mon code d'ami, tiré une seule fois
    const c = nouveauCode();
    if (!(await fiche('codes', c).get()).exists) { await fiche('codes', c).set({ uid: u, pseudo }); D.code = c; sauver(); }
  }
  const json = JSON.stringify(monProfil()), tout = pseudo + json;
  if (tout === dernierProfil) return;
  await fiche('profils', u).set({ pseudo, json });
  if (D.code) await fiche('codes', D.code).set({ uid: u, pseudo });
  dernierProfil = tout;
}
// Ce qui vient d'un ami est vérifié morceau par morceau avant d'être dessiné
function lireProfil(data) {
  const nb = (v, min, max) => Math.min(max, Math.max(min, Number(v) || 0)), ent = (v, min, max) => Math.round(nb(v, min, max)), liste = (l, max) => (Array.isArray(l) ? l.slice(0, max) : []);
  let r = {}; try { r = JSON.parse(data.json) || {}; } catch (e) { /* fiche abîmée : on montre juste le nom */ }
  const ici = +debutSemaine(new Date());
  return {
    pseudo: String(data.pseudo || 'Sans nom').slice(0, 24),
    heures: r.annee === undefined ? null : { semaine: Math.abs(nb(r.sem, 0, 9e12) - ici) < 864e5 ? nb(r.semaine, 0, 604800) : 0, annee: nb(r.annee, 0, 31622400) },
    ile: r.ile ? { n: ent(r.ile.n, -99999, 99999), h: nb(r.ile.h, 0, 8784) } : null,
    jardins: r.jardins ? liste(r.jardins, 60).filter(Boolean).map((j) => ({ nom: String(j.nom || 'Jardin').slice(0, 40), n: ent(j.n, 1, 99999), total: nb(j.total, 0, 99999), arbres: liste(j.arbres, 8).filter(Boolean).map((t) => ({ h: nb(t.h, 0, 99999), p: ent(t.p, 0, 7), place: t.place ? { x: nb(t.place.x, 45, 345), y: nb(t.place.y, 450, 694) } : null })), achats: liste(j.achats, 100).filter((a) => a && BOUTIQUE.some((b) => b[0] === a.nom)).map((a) => ({ nom: a.nom, x: nb(a.x, 45, 345), y: nb(a.y, 450, 694) })) })) : null
  };
}

// ================================================================ Les amis
const autre = (l) => (l.de === nuage.moi.uid ? l.vers : l.de);
const mesAmis = () => nuage.liens.filter((l) => l.etat === 'ami');
const demandesRecues = () => (nuage.moi ? nuage.liens.filter((l) => l.etat === 'demande' && l.vers === nuage.moi.uid) : []);
// Relit les fiches des amis, au plus une fois par minute
async function lireAmis() {
  if (!nuage.moi || Date.now() - nuage.luLe < 60000) return;
  nuage.luLe = Date.now(); const u = nuage.moi.uid;
  await Promise.all(mesAmis().map(async (l) => { const a = autre(l); try { const s = await fiche('profils', a).get(); if (s.exists && nuage.moi && nuage.moi.uid === u) nuage.profils[a] = lireProfil(s.data()); } catch (e) { /* on réessaiera */ } }));
  rafraichirDoux();
}
async function demanderAmi(texte) {
  const code = texte.toUpperCase().replace(/POUSSE/, '').replace(/[^A-Z0-9]/g, ''), u = nuage.moi.uid;
  if (code.length !== 6) return dire('Un code ressemble à POUSSE-K7M2PQ.');
  if (code === D.code) return dire("C'est ton code à toi !");
  try {
    const s = await fiche('codes', code).get(); if (!s.exists) return dire('Je ne trouve pas ce code. Vérifie les lettres.');
    const { uid, pseudo } = s.data(), deja = nuage.liens.find((l) => autre(l) === uid);
    if (deja && deja.etat === 'ami') return dire('Vous êtes déjà amis.');
    if (deja && deja.vers === u) return accepterAmi(deja.id);
    if (deja) return dire('Ta demande est déjà partie.');
    await fiche('liens', u < uid ? u + '_' + uid : uid + '_' + u).set({ membres: [u, uid].sort(), de: u, vers: uid, etat: 'demande', nomDe: D.pseudo || 'Sans nom', nomVers: String(pseudo).slice(0, 24) });
    dire('Demande envoyée à ' + pseudo + ' !'); const c = $('code-ami'); if (c) c.value = '';
  } catch (e) { dire(erreurClaire(e)); }
}
async function accepterAmi(id) { try { await fiche('liens', id).update({ etat: 'ami' }); dire('Vous êtes amis !'); } catch (e) { dire(erreurClaire(e)); } }
async function retirerAmi(id) { try { await fiche('liens', id).delete(); } catch (e) { dire(erreurClaire(e)); } }

// ================================================================ Se connecter
const erreurClaire = (e) => ({
  'auth/email-already-in-use': 'Cette adresse a déjà un compte. Choisis « Me connecter ».', 'auth/invalid-email': "Cette adresse mail n'est pas valide.",
  'auth/weak-password': 'Ce mot de passe est trop court ou trop simple.', 'auth/password-does-not-meet-requirements': 'Ce mot de passe est trop simple.',
  'auth/invalid-credential': 'Adresse ou mot de passe incorrect.', 'auth/invalid-login-credentials': 'Adresse ou mot de passe incorrect.', 'auth/wrong-password': 'Mot de passe incorrect.', 'auth/user-not-found': 'Adresse ou mot de passe incorrect.',
  'auth/too-many-requests': 'Trop d\'essais. Attends quelques minutes.', 'auth/network-request-failed': 'Pas de connexion internet.', unavailable: 'Pas de connexion internet.',
  'auth/operation-not-allowed': 'La connexion par mail n\'est pas activée dans Firebase (étape 2 du guide).', 'permission-denied': 'Firebase refuse l\'accès. Vérifie que les règles sont bien publiées.'
})[e.code] || 'Ça n\'a pas marché. Réessaie dans un instant.';

const formulaires = {
  async creer(f) {
    const pseudo = f.pseudo.value.trim().slice(0, 24); if (!pseudo) throw { message: 'Choisis un prénom ou un pseudo.' };
    if (f.mdp.value.length < 8) throw { message: 'Mets au moins 8 caractères.' };
    D.pseudo = pseudo; sauver();
    await auth.createUserWithEmailAndPassword(f.mail.value.trim(), f.mdp.value);
    dire('Bienvenue ' + pseudo + ' !');
  },
  async entrer(f) { await auth.signInWithEmailAndPassword(f.mail.value.trim(), f.mdp.value); dire('Te revoilà !'); },
  async oubli(f) { await auth.sendPasswordResetEmail(f.mail.value.trim()).catch((e) => { if (e.code !== 'auth/user-not-found') throw e; }); dire('Si cette adresse a un compte, un mail arrive. Regarde aussi les indésirables.'); etat.connexion = 'entrer'; afficher(); },
  async pseudo(f) { const p = f.pseudo.value.trim().slice(0, 24); if (!p) return; D.pseudo = p; sauver(); f.pseudo.blur(); dire("C'est changé."); },
  async ami(f) { await demanderAmi(f.code.value); },
  async supprimer(f) {
    const u = nuage.moi, id = u.uid;
    await u.reauthenticateWithCredential(firebase.auth.EmailAuthProvider.credential(u.email, f.mdp.value));
    clearTimeout(minuteur); nuage.pret = false; arrets.forEach((x) => x()); arrets = [];
    for (const l of nuage.liens) await fiche('liens', l.id).delete();
    if (D.code) await fiche('codes', D.code).delete();
    await fiche('profils', id).delete(); await fiche('comptes', id).delete();
    Object.assign(D, { uid: null, code: null }); memoriser(); ecrireLocal();
    await u.delete(); ouvrir(null); afficher(); dire('Compte supprimé. Tes heures restent sur cet appareil.');
  }
};
document.addEventListener('submit', async (e) => {
  e.preventDefault(); const f = e.target, quoi = formulaires[f.dataset.form]; if (!quoi) return;
  const b = f.querySelector('button[type=submit]'); b.disabled = true;
  try { await quoi(f.elements); } catch (x) { dire(x.code ? erreurClaire(x) : x.message || erreurClaire(x)); }
  b.disabled = false;
});
async function quitter(el) {
  // On envoie d'abord ce qui n'est pas encore parti, pour ne rien perdre
  clearTimeout(minuteur);
  if (!el.dataset.sur && !(await envoyer())) { el.dataset.sur = 1; dire("Tout n'est pas encore envoyé. Touche encore pour te déconnecter quand même."); return; }
  await auth.signOut(); D = donneesVides(); memoriser(); ecrireLocal(); location.hash = 'jardins'; afficher(); dire('À bientôt !');
}
addEventListener('online', () => envoyerBientot(500));

// ================================================================ Les écrans
const pasBranche = `<section class="bloc vide">${'<h2>Les comptes ne sont pas encore branchés</h2>'}<p>Il reste à relier l'app à ta base Firebase. Le guide FIREBASE.md explique tout, étape par étape.</p></section>`;
function blocConnexion() {
  if (!nuage.actif) return pasBranche;
  if (!nuage.charge) return '<section class="bloc vide"><p>Connexion...</p></section>';
  const v = etat.connexion || 'creer', mail = '<label class="etiquette">Ton adresse mail<input class="champ" type="email" name="mail" id="mail" autocomplete="email" required></label>';
  const mdp = (t, a) => `<label class="etiquette">${t}<input class="champ" type="password" name="mdp" id="mdp" autocomplete="${a}" required></label>`;
  return `<section class="bloc"><h2>${{ creer: 'Créer mon compte', entrer: 'Me connecter', oubli: 'Mot de passe oublié' }[v]}</h2>
    ${v === 'creer' ? '<p>Tes heures seront les mêmes sur ton téléphone et ton ordinateur. Celles que tu as déjà sont gardées.</p>' : ''}
    <form data-form="${v}">${v === 'creer' ? `<label class="etiquette">Ton prénom ou pseudo<input class="champ" type="text" name="pseudo" id="pseudo" maxlength="24" autocomplete="nickname" value="${propre(D.pseudo)}" required></label>` : ''}${mail}${v === 'creer' ? mdp('Un mot de passe, 8 caractères au moins', 'new-password') : v === 'entrer' ? mdp('Ton mot de passe', 'current-password') : ''}
    <button type="submit" class="btn large">${{ creer: 'Créer mon compte', entrer: 'Me connecter', oubli: 'Recevoir un mail' }[v]}</button></form>
    <div class="puces">${[['creer', "Je n'ai pas de compte"], ['entrer', "J'ai déjà un compte"], ['oubli', 'Mot de passe oublié']].filter(([k]) => k !== v).map(([k, n]) => `<button class="puce" data-act="connexion" data-v="${k}">${n}</button>`).join('')}</div></section>`;
}
const vueCompte = () => `<div class="page"><div class="entete"><h1>Mon compte</h1><a class="btn doux" href="#reglages">Retour</a></div><div class="deux">${!nuage.moi ? blocConnexion() : `
  <section class="bloc"><h2>${propre(D.pseudo || 'Bonjour')}</h2><p>${propre(nuage.moi.email || '')}<br><small id="etat-sync" role="status">${nuage.etat}</small></p>
  <form data-form="pseudo"><label class="etiquette">Mon prénom ou pseudo<input class="champ" type="text" name="pseudo" id="pseudo" maxlength="24" value="${propre(D.pseudo)}" required></label><button type="submit" class="btn doux large">Changer</button></form></section>
  <section class="bloc"><h2>Quitter</h2><p>Tes heures restent dans ton compte. Elles seront enlevées de cet appareil.</p><button class="btn doux" data-act="quitter">Me déconnecter</button><button class="btn rouge" data-act="suppr-compte">Supprimer mon compte</button></section>`}</div></div>`;
const boiteSupprCompte = () => boite('Supprimer mon compte', `<p>Ton compte, tes amis et ta sauvegarde en ligne seront effacés pour toujours. Tes heures resteront seulement sur cet appareil.</p><form data-form="supprimer"><label class="etiquette">Ton mot de passe<input type="password" class="champ" name="mdp" id="mdp" autocomplete="current-password" required></label><button type="submit" class="btn rouge large">Supprimer pour toujours</button></form>`);

const jardinAmi = (j) => { const g = hasard.jardin(j.n, j.arbres, j.total, j.achats); return sceneJardin({ matieres: j.arbres.map(() => ({ nom: '' })), achats: j.achats }, g).replace(/<button.*?<\/button>/g, ''); };
const ileAmi = (i) => sceneIle(2026, i.h, i.n).html;
const bande = (html, c) => `<span class="apercu"><span class="scene" data-cadrage="${c}">${html}</span></span>`;
function vueAmis() {
  const tete = '<div class="entete"><h1>Mes amis</h1></div>';
  if (!nuage.moi) return `<div class="page">${tete}<p>Pour voir les jardins de tes amis, il faut un compte.</p><div class="deux">${blocConnexion()}</div></div>`;
  lireAmis();
  const recues = demandesRecues(), envoyees = nuage.liens.filter((l) => l.etat === 'demande' && l.de === nuage.moi.uid), amis = mesAmis();
  return `<div class="page">${tete}${rappel()}
    ${recues.length ? `<section class="bloc rose"><h2>On veut t'ajouter !</h2>${recues.map((l) => `<div class="ligne" style="flex-wrap:wrap"><span class="pousse">${propre(l.nomDe)}</span><button class="btn" data-act="accepter" data-id="${propre(l.id)}">Accepter</button><button class="btn doux" data-act="refuser" data-id="${propre(l.id)}">Refuser</button></div>`).join('')}</section>` : ''}
    ${amis.length ? `<div class="grille">${amis.map((l) => { const u = autre(l), p = nuage.profils[u]; return `<a class="carte carte-jardin" href="#ami-${propre(u)}">${p && p.jardins && p.jardins.length ? bande(jardinAmi(p.jardins[p.jardins.length - 1]), 0.62) : p && p.ile ? bande(ileAmi(p.ile), 0.585) : '<span class="apercu" style="background:var(--vert-clair)"></span>'}<span class="legende"><span>${propre(p ? p.pseudo : l.de === u ? l.nomDe : l.nomVers)}</span><small>${p ? (p.heures ? duree(p.heures.semaine) + ' cette semaine' : '') : 'Chargement...'}</small></span></a>`; }).join('')}</div>` : ''}
    <div class="deux"><section class="bloc"><h2>Ajouter un ami</h2><form data-form="ami"><label class="etiquette">Son code<input class="champ" type="text" name="code" id="code-ami" maxlength="20" autocapitalize="characters" autocomplete="off" placeholder="POUSSE-K7M2PQ" required></label><button type="submit" class="btn large">Envoyer ma demande</button></form>
    ${envoyees.map((l) => `<div class="ligne"><small class="pousse">En attente : ${propre(l.nomVers)}</small><button class="puce" data-act="refuser" data-id="${propre(l.id)}">Annuler</button></div>`).join('')}</section>
    <section class="bloc"><h2>Mon code</h2>${D.code ? `<p style="font-size:26px">POUSSE-${propre(D.code)}</p><button class="btn doux" data-act="copier-code">Copier mon code</button>` : '<p>Il arrive dans un instant.</p>'}</section>
    <section class="bloc"><h2>Ce que mes amis voient</h2><div class="puces">${[['jardins', 'Mes jardins'], ['heures', 'Mes heures'], ['ile', 'Mon île']].map(([k, n]) => `<button class="puce${D.partage[k] ? ' oui' : ''}" data-act="partage" data-k="${k}" aria-pressed="${!!D.partage[k]}">${n}</button>`).join('')}</div><small>Ton adresse mail et tes objectifs ne sont jamais montrés.</small></section></div></div>`;
}
function vueAmi(u) {
  const l = nuage.moi && mesAmis().find((x) => autre(x) === u), p = nuage.profils[u];
  if (!l) return vueAmis();
  lireAmis(); if (!p) return '<div class="page"><p>Chargement...</p></div>';
  const vide = !p.heures && !p.ile && !(p.jardins && p.jardins.length);
  return `<div class="page"><div class="entete"><h1>${propre(p.pseudo)}</h1><a class="btn doux" href="#amis">Retour</a></div>
    ${p.heures ? `<div class="tuiles"><div class="tuile">Cette semaine<b>${duree(p.heures.semaine)}</b></div><div class="tuile">Cette année<b>${duree(p.heures.annee)}</b></div></div>` : ''}
    ${vide ? '<p>Rien à voir pour le moment.</p>' : `<div class="grille grands">${(p.jardins || []).map((j) => `<div class="carte carte-jardin">${bande(jardinAmi(j), 0.62)}<span class="legende"><span>${propre(j.nom)}</span>${p.heures ? `<small>${duree(j.total * 3600)}</small>` : ''}</span></div>`).join('')}${p.ile ? `<div class="carte carte-jardin">${bande(ileAmi(p.ile), 0.585)}<span class="legende"><span>Son île</span></span></div>` : ''}</div>`}
    <button class="btn rouge" style="align-self:flex-start" data-act="retirer-ami" data-id="${propre(l.id)}">Retirer de mes amis</button></div>`;
}
