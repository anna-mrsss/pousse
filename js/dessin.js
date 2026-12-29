/* =====================================================================
   dessin.js : transforme les jardins, l'île et le chrono en images.
   ===================================================================== */

// Un dessin découpé dans une planche (voir images.js)
const dessin = (o) => `<div class="dessin" style="left:${o.l};top:${o.t};width:${o.w};height:${o.h};animation:${o.anim}"><img src="${o.src}" alt="" style="left:${o.il};top:${o.it};width:${o.iw};filter:${o.filtre}"></div>`;

// Une petite image seule, pour la boutique ou une liste
function vignette(nom, taille) {
  const m = ATLAS.m[nom], k = taille / Math.max(m[2], m[3]), o = hasard.objet(nom, taille / 2, taille - (taille - m[3] * k) / 2, k);
  return `<span class="vignette" style="width:${taille}px;height:${taille}px">${dessin(o)}</span>`;
}
function vignetteArbre(esp, etape, taille) {
  // Les pousses sont petites : on réduit la hauteur pour ne pas laisser un grand vide
  const haut = taille * [0.32, 0.6, 1, 1, 1][etape], o = hasard.arbre(esp, etape, taille / 2, haut - taille * 0.03, taille / 340, 0);
  return `<span class="vignette" style="width:${taille}px;height:${haut}px">${dessin(o)}</span>`;
}

// Une abeille qui vient butiner, puis repart en laissant tomber du pollen
const abeille = (x, y, w, s, d) => `<i class="pollen" style="left:${x + w * 0.4}px;top:${y + w * 0.7}px;animation-duration:${s}s;animation-delay:${d}s"></i><i class="pollen" style="left:${x + w * 0.65}px;top:${y + w * 0.65}px;animation-duration:${s}s;animation-delay:${d + 0.4}s"></i><img class="abeille" src="img/abeille.png" alt="" style="left:${x}px;top:${y}px;width:${w}px;animation-duration:${s}s;animation-delay:${d}s">`;

// ---- Un jardin entier ----
function fabriqueJardin(j) {
  return hasard.jardin(j.n, j.matieres.map((m) => ({ h: secondes({ j: j.id, m: m.id }) / 3600, p: m.p, place: m.place })), secondes({ j: j.id }) / 3600, j.achats);
}
function sceneJardin(j, g, choix) {
  const fleuris = g.arbres.filter((a) => a.etape === 3).slice(0, 2);
  return `<img class="fond" src="${g.fond}" alt=""><img class="chemin" src="${g.chemin}" alt="" style="transform:${g.miroir}">`
    + `<button class="sol" data-act="sol" aria-label="Le sol du jardin"></button>`
    + g.items.map(dessin).join('')
    + g.arbres.map((a, i) => zone('arbre', i, a.x, a.y, Math.max(48, a.haut), j.matieres[i].nom, choix)).join('')
    + (j.achats || []).map((a, i) => zone('achat', i, a.x, a.y, 50, (BOUTIQUE.find((b) => b[0] === a.nom) || ['', 'Objet'])[1], choix)).join('')
    + fleuris.map((a, i) => abeille(a.x - 18, a.y - a.haut * 0.75, 36, 15 + i * 4, -i * 6)).join('')
    + g.ciel.map(dessin).join('')
    + g.pluie.map((p) => `<i class="pluie" style="left:${p.l};width:${p.w};height:${p.h};background:${p.c};animation:${p.anim}"></i>`).join('');
}
// La zone invisible qu'on touche pour choisir un arbre ou un objet
const zone = (type, i, x, y, h, nom, choix) => `<button class="zone${choix && choix.type === type && choix.i === i ? ' choisie' : ''}" data-act="choisir" data-type="${type}" data-i="${i}" aria-label="${propre(nom)}" style="left:${x - 30}px;top:${y - h}px;height:${h + 4}px"></button>`;

// ---- L'île de l'année ----
function sceneIle(annee, heures, n = D.departIle + annee - 2026) {
  const g = hasard.ile(n, heures);
  return { g, html: `<img class="fond" src="${g.mer}" alt=""><img class="terre" src="${g.terre}" alt="">` + g.items.map(dessin).join('') + g.ciel.map(dessin).join('') + g.brume.map((b) => `<i class="brume" style="left:${b.l};top:${b.t};width:${b.w};height:${b.h}"></i>`).join('') };
}

// ---- Le chrono personnalisé ----
const CH_COULEURS = [['Rose', '#ee7fa8', '#fbdde7'], ['Bleu', '#5fa8dc', '#d8eaf7'], ['Vert', '#6dbb7c', '#dbf0df'], ['Violet', '#9c86e0', '#e6dffa'], ['Jaune', '#f0b93a', '#fbecc8'], ['Corail', '#ef8468', '#fbdfd7']];
const CH_CONTOURS = [['Sans contour', 'transparent'], ['Prune', '#40304a'], ['Doré', '#c98f1c'], ['Rouge', '#d9535a'], ['Bleu', '#2f6fa8'], ['Vert', '#3f8a55']];
// Étoile et fleur sont calculées en tournant autour du centre
const tourne = (n, r) => Array.from({ length: n }, (_, i) => { const a = -Math.PI / 2 + i / n * 2 * Math.PI, d = r(i / n * 2 * Math.PI, i); return (i ? 'L' : 'M') + (Math.cos(a) * d).toFixed(1) + ' ' + (Math.sin(a) * d).toFixed(1); }).join('') + 'Z';
const CH_DECOS = [['Aucune', '', ''], ['Étoiles', tourne(10, (a, i) => (i % 2 ? 5.5 : 12)), '#f2b21f'], ['Cœurs', 'M0 11C-18 -1 -9 -14 0 -6C9 -14 18 -1 0 11Z', '#e2506f'], ['Feuilles', 'M0 -13C11 -6 11 6 0 13C-11 6 -11 -6 0 -13Z', '#3f9a5a'], ['Fleurs', tourne(60, (a) => 5.5 + 7 * Math.pow(Math.abs(Math.sin(a * 2.5)), 0.7)), '#f7a8c4'], ['Lunes', 'M4 -12A12 12 0 1 0 4 12A9.5 9.5 0 1 1 4 -12Z', '#7f8fd0']];
const motif = (x, y, k, rot) => { const d = CH_DECOS[D.chrono.deco]; return d[1] ? `<path d="${d[1]}" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${rot}) scale(${k})" fill="${d[2]}" stroke="#fff" stroke-width="2" stroke-linejoin="round"/>` : ''; };

function chronoRond() {
  const c = CH_COULEURS[D.chrono.couleur], k = CH_CONTOURS[D.chrono.contour][1];
  return `<svg class="rond" viewBox="-143 -143 286 286" aria-hidden="true"><circle r="112" fill="#fffdf8" stroke="${c[2]}" stroke-width="20"/><circle id="anneau" r="112" fill="none" stroke="${c[1]}" stroke-width="20" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 2000" transform="rotate(-90)"/><circle r="124" fill="none" stroke="${k}" stroke-width="4"/><circle r="100" fill="none" stroke="${k}" stroke-width="4"/>`
    + [0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = i * Math.PI / 4; return motif(Math.sin(a) * 112, -Math.cos(a) * 112, i % 2 ? 0.8 : 1.15, i * 45); }).join('') + '</svg>';
}
// En mode concentration, l'anneau fait le tour de tout l'écran
function chronoEcran(W, H) {
  const c = CH_COULEURS[D.chrono.couleur], k = CH_CONTOURS[D.chrono.contour][1], m = 34, r = Math.min(84, H / 4), x2 = W - m, y2 = H - m;
  const piste = `M${W / 2} ${m}H${x2 - r}A${r} ${r} 0 0 1 ${x2} ${m + r}V${y2 - r}A${r} ${r} 0 0 1 ${x2 - r} ${y2}H${m + r}A${r} ${r} 0 0 1 ${m} ${y2 - r}V${m + r}A${r} ${r} 0 0 1 ${m + r} ${m}Z`;
  const q = r * (1 - Math.SQRT1_2), P = [[W / 2, m], [W * 0.68, m], [W * 0.32, m], [W / 2, y2], [W * 0.68, y2], [W * 0.32, y2], [m, H / 2], [x2, H / 2], [x2 - q, m + q], [m + q, m + q], [x2 - q, y2 - q], [m + q, y2 - q]];
  return `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" aria-hidden="true"><rect width="${W}" height="${H}" fill="${c[2]}"/><path d="${piste}" fill="#fffdf8" stroke="#fff" stroke-width="24"/><path id="anneau2" d="${piste}" fill="none" stroke="${c[1]}" stroke-width="24" stroke-linecap="round" pathLength="1000" stroke-dasharray="0 2000"/><rect x="${m - 15}" y="${m - 15}" width="${W - 2 * m + 30}" height="${H - 2 * m + 30}" rx="${r + 15}" fill="none" stroke="${k}" stroke-width="5"/><rect x="${m + 15}" y="${m + 15}" width="${W - 2 * m - 30}" height="${H - 2 * m - 30}" rx="${r - 15}" fill="none" stroke="${k}" stroke-width="5"/>`
    + P.map(([x, y], i) => motif(x, y, i % 3 ? 1.35 : 1.7, i * 25 % 40 - 20)).join('') + '</svg>';
}
