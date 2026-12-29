/* =====================================================================
   hasard.js : fabrique les jardins et les îles « au hasard ».
   Astuce : on ne garde pas tout le dessin en mémoire, juste un numéro.
   À partir de ce numéro, le code retrouve toujours le même jardin.
   Toutes les scènes sont dessinées dans un rectangle de 390 x 844.
   ===================================================================== */
class Hasard {
  // Un « dé » : avec le même numéro, il donne toujours la même suite de tirages
  de(n) { let a = n * 7919 + 13; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // Prépare un dessin de la planche : (x, y) = son pied, k = sa taille
  objet(nom, x, y, k, anim, teinte) {
    const m = ATLAS.m[nom], px = (v) => v.toFixed(1) + 'px';
    return { nom, src: ATLAS.src, y, l: px(x - m[2] * k / 2), t: px(y - m[3] * k), w: px(m[2] * k), h: px(m[3] * k), il: px(-m[0] * k), it: px(-m[1] * k), iw: px(ATLAS.w * k), anim: anim || 'none', filtre: teinte ? 'hue-rotate(' + teinte + 'deg)' : 'none' };
  }
  arbre(esp, etape, x, y, k, teinte) {
    const kk = k * [1.7, 1.35, 1, 1, 1][etape], px = (v) => v.toFixed(1) + 'px';
    return { nom: esp, src: ARBRES[esp][1], y, l: px(x - 150 * kk), t: px(y - 326 * kk), w: px(300 * kk), h: px(340 * kk), il: px(-300 * etape * kk), it: '0px', iw: px(1500 * kk), anim: 'none', filtre: 'hue-rotate(' + teinte + 'deg)' };
  }
  // Quel arbre pousse à la place i du jardin n ? On avance dans la liste,
  // donc les mêmes arbres ne reviennent pas tout le temps.
  espece(n, i) { const E = Object.keys(ARBRES); return E[(n * 6 + i) % E.length]; }
  // L'âge de l'arbre selon les heures : 0 pousse, 1 petit, 2 adulte, 3 fleurs, 4 fruits
  etape(h) { return h < 5 ? 0 : h < 10 ? 1 : h < 20 ? 2 : h < 30 ? 3 : 4; }

  // Fabrique un jardin.
  //   n        : le numéro du jardin (le même numéro donne toujours le même jardin)
  //   matieres : [{ h: heures travaillées, p: numéro de place (0 à 7), place: {x, y} si on l'a déplacé }]
  //   total    : heures travaillées dans tout le jardin (fait arriver les surprises)
  //   achats   : [{ nom, x, y }] ce qui vient de la boutique
  jardin(n, matieres, total, achats) {
    let r = this.de(n); const int = (a, b) => Math.floor(a + r() * (b - a + 1)), un = (l) => l[int(0, l.length - 1)];
    const melange = (l) => l.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    const saison = (n + Math.floor(n / 4)) % 4, decor = int(0, 5), items = [], pose = [];
    // La maison : 15 modèles, 3 endroits
    const cote = int(0, 2), hx = [95, 195, 295][cote];
    const C = cote === 1 ? [195, 202, 184, 158, 166, 188, 193] : [95, 119, 144, 152, 161, 185, 190], Y = [0, 50, 110, 180, 260, 340, 440];
    const chemin = (y) => { const d = Math.max(0, y - 424); let i = 0; while (i < 5 && d > Y[i + 1]) i++; const c = C[i] + (C[i + 1] - C[i]) * (d - Y[i]) / (Y[i + 1] - Y[i]); return cote === 2 ? 390 - c : c; };
    items.push(this.objet(['m_rouge', 'm_theiere', 'm_moulin', 'm_livres', 'm_cabane', 'm_cubes', 'm_yourte', 'm_fusee', 'm_bleue', 'm_champi', 'm_arbre', 'm_roulotte', 'm_verte', 'm_courge', 'm_serre'][(n * 4) % 15], hx, 430, 0.88, null, int(-20, 20)));
    // Cherche la place la plus libre, sans toucher le chemin ni la maison
    const place = (y0, y1, marge, rayon, bord, grand) => {
      let best = null;
      for (let i = 0; i < 90; i++) {
        const x = bord + r() * (390 - 2 * bord), y = y0 + r() * (y1 - y0);
        if (Math.abs(x - chemin(y)) < marge || (y < 478 && Math.abs(x - hx) < 88) || (grand && y < 580 && Math.abs(x - hx) < 84)) continue;
        let s = 400;
        pose.forEach((p) => { s = Math.min(s, Math.hypot(x - p.x, (y - p.y) * 1.3) - p.r); if (!grand && p.arbre && p.y > y && p.y - y < 125 && Math.abs(p.x - x) < 52) s -= 70; });
        if (!best || s > best.s) best = { x, y, s };
      }
      best = best || { x: 200, y: 600 }; pose.push({ x: best.x, y: best.y, r: rayon, arbre: grand }); return best;
    };
    const taille = (y) => 0.8 + 0.35 * (y - 450) / 240;
    // On réserve 8 places d'arbres dès le départ : ajouter une matière ne déplace rien
    const r8 = this.de(n + 9000), rDecor = r; r = r8;
    const places = Array.from({ length: 8 }, () => place(478, 690, 46, 8, 52, true));
    r = rDecor;
    const arbres = matieres.map((mat, i) => {
      const esp = this.espece(n, mat.p), q = mat.place || places[mat.p], etape = this.etape(mat.h), k = 0.5 * taille(q.y);
      const a = this.arbre(esp, etape, q.x, q.y, k, Math.floor(this.de(n * 97 + mat.p)() * 29) - 14);
      a.i = i; a.x = q.x; a.etape = etape; a.haut = [60, 130, 290, 290, 290][etape] * k; items.push(a); return a;
    });
    // ajoute(...) calcule toujours la place, mais ne montre le dessin que si on a assez d'heures (seuil)
    const ajoute = (nom, seuil, k, marge, rayon, anim, t) => { const p = place(455, 694, marge, rayon, 34, false); if (total >= seuil) items.push(this.objet(nom, p.x, p.y, k * taille(p.y), anim, t)); };
    const dureeA = () => (5 + r() * 6).toFixed(1) + 's', retard = () => '-' + (r() * 6).toFixed(1) + 's';
    const bouge = (k) => k + ' ' + dureeA() + ' ease-in-out ' + retard() + ' infinite';
    // Les décors : un au hasard à 2 h, la ruche à 6 h, la mare à 15 h
    const D = melange(['d_puits', 'd_banc', 'd_tente', 'd_lanterne', 'd_telescope', 'd_livres', 'd_hamac', 'd_feu', saison === 3 ? 'd_neige' : 'd_fontaine', saison === 3 ? 'd_neige' : 'd_epouvantail']);
    ajoute('d_mare', 15, 0.66, 82, 22); ajoute(D[0], 2, 0.66, 58, 22); ajoute('d_ruche', 6, 0.66, 58, 22);
    // Les animaux : un à 4 h, un à 25 h, et peut-être un invité rare à 18 h (les chats sont à la boutique)
    const MOUV = { a_grenouille: 'saute', a_lapin: 'saute', a_chien: 'marche', a_canard: 'marche', a_escargot: 'marche', a_herisson: 'marche', a_roux: 'dandine', a_gris: 'dandine', a_nain: 'dandine', a_dragon: 'dandine', a_fantome: 'flotte', a_cubescargot: 'marche', a_cuberobot: 'saute', a_cubeherisson: 'marche', d_portail: 'none', d_archecubes: 'none', d_cristaux: 'none', a_renard: 'marche', a_ecureuil: 'saute', a_hibou: 'dandine', a_pingouin: 'dandine', a_panda: 'dandine', a_mouton: 'marche', a_axolotl: 'dandine', a_tortue: 'marche', a_coccinelle: 'marche', a_licorne: 'dandine', a_cubechat: 'marche', a_cubechouette: 'saute', a_cubedragon: 'marche', a_cubetortue: 'marche', a_cubenuage: 'flotte' };
    const betes = melange(['a_chien', 'a_lapin', 'a_canard', 'a_herisson', 'a_nain', 'a_renard', 'a_ecureuil', 'a_hibou', 'a_panda', 'a_mouton'].concat(saison === 3 ? ['a_pingouin', 'a_pingouin'] : ['a_axolotl', 'a_tortue', 'a_coccinelle']).concat(saison === 3 ? [] : ['a_grenouille', 'a_escargot'])).slice(0, 2);
    const rares = ['a_cubechat', 'a_dragon', 'a_cubechouette', 'a_licorne', 'a_cuberobot', 'd_portail', 'a_cubedragon', 'a_fantome', 'a_cubetortue', 'd_archecubes', 'a_cubeherisson', 'd_cristaux', 'a_cubescargot', 'a_cubenuage'], rare = n % 5 ? rares[(n * 3) % 14] : null;
    betes.concat(rare ? [rare] : []).forEach((b, i) => ajoute(b, [4, 25, 18][i], 0.6, 44, 18, MOUV[b] === 'none' ? null : bouge(MOUV[b])));
    // Buissons et fleurs de la saison
    const B = [['b_hortensia', 'b_roses', 'b_boule'], ['b_hortensia', 'b_roses', 'b_boule'], ['b_dore', 'b_houx', 'b_boule'], ['b_houx', 'b_boule']][saison], b2 = melange(B);
    for (let i = 0; i < 3; i++) ajoute(b2[i % 2], [0, 3, 8][i], 0.6, 48, 14, null, saison === 3 ? 0 : int(-30, 30));
    const F = melange([['f_tulipes', 'f_marguerite', 'f_perce'], ['f_tournesol', 'f_lavande', 'f_coquelicot', 'f_marguerite'], ['f_champi', 'f_citrouille', 'f_tournesol'], ['f_perce']][saison]);
    if (r() < 0.2) F[0] = 'f_cube';
    for (let i = 0; i < 9; i++) ajoute(F[i % Math.min(2, F.length)], Math.max(0, i - 2) * 1.5, 0.52, 36, 8);
    (achats || []).forEach((a) => items.push(this.objet(a.nom, a.x, a.y, 0.62 * taille(a.y), MOUV[a.nom] && MOUV[a.nom] !== 'none' ? MOUV[a.nom] + ' 7s ease-in-out infinite' : null)));
    items.sort((a, b) => a.y - b.y);
    const ciel = [];
    if (r() < 0.75) ciel.push(this.objet('a_oiseau', 195, int(190, 300), 0.6, 'vole ' + int(14, 24) + 's linear -' + int(0, 12) + 's infinite'));
    if (saison < 2) ciel.push(this.objet('a_papillon', int(80, 300), int(520, 640), 0.55, 'papillonne ' + int(9, 15) + 's ease-in-out infinite'));
    if (r() < 0.4 && total >= 30) ciel.push(this.objet(un(['c_ballon', 'c_dirigeable']), int(110, 280), int(270, 300), 0.6, bouge('flotte')));
    // Ce qui tombe du ciel : pétales, pollen, feuilles ou neige
    const T = [['#f7c3d2', 7, 6], ['#f7d873', 4, 4], ['#d98a4a', 9, 6], ['#ffffff', 6, 6]][saison];
    const pluie = Array.from({ length: saison === 1 ? 6 : 12 }, (_, i) => ({ l: int(4, 380) + 'px', w: T[1] + 'px', h: T[2] + 'px', c: T[0], anim: 'tombe ' + int(9, 17) + 's linear -' + int(0, 16) + 's infinite' }));
    return { fond: FONDS[saison][decor], chemin: CHEMINS[cote === 1 ? 1 : 0], miroir: cote === 2 ? 'scaleX(-1)' : 'none', items, arbres, ciel, pluie, rare: total >= 18 ? rare : null, saison: ['Printemps', 'Été', 'Automne', 'Hiver'][saison] };
  }
  // L'île grandit avec TOUTES les heures de l'année, toutes matières confondues
  paliers() { return [[1, 'la première maison'], [10, 'un arbre'], [25, 'un lieu surprise'], [45, 'un deuxième lieu surprise'], [70, 'une nouvelle maison'], [100, 'encore une maison'], [135, 'un grand monument'], [175, 'la maison du haut'], [220, 'un arbre'], [270, 'les animaux marins'], [330, 'la fête finale']]; }
  ile(n, heures) {
    const nb = this.paliers().filter(([h]) => heures >= h).length, age = heures < 10 ? 0 : heures < 270 ? 1 : 2;
    const r = this.de(n + 500), int = (a, b) => Math.floor(a + r() * (b - a + 1)), un = (l) => l[int(0, l.length - 1)];
    const melange = (l) => l.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((v) => v[1]);
    const mer = n % 6, terre = (n * 3 + 1) % 8, bouge = (k, a, b) => k + ' ' + int(a, b) + 's ease-in-out -' + int(0, 6) + 's infinite';
    const M = melange(['i_maison1', 'i_maison2', 'i_maison3', 'i_maison4', 'i_maison5']), S = melange(['i_phare', 'i_tour', 'i_roue', 'm_moulin', 'm_yourte', 'm_arbre', 'm_cabane', 'd_fontaine', 'i_observatoire', 'i_cubetour', 'i_chateau', 'm_champi', 'm_theiere', 'm_fusee', 'm_livres', 'm_courge'].concat(terre === 2 ? ['i_igloo', 'i_igloo'] : terre < 5 ? ['i_palmier', 'i_palmier'] : []));
    const E = Object.keys(ARBRES), A = (i) => E[(n * 5 + i) % E.length], dos = [456, 474, 456, 456, 458, 470, 482, 456][terre], items = [];
    // Tirés une fois pour toutes : ils ne changent pas quand l'île grandit
    const habitant = un(['a_dragon', 'a_cuberobot', 'a_nain', 'a_lapin', 'a_chien', 'a_cubescargot', 'a_fantome', 'a_grenouille', 'a_licorne', 'a_cubechat', 'a_cubedragon', 'a_panda', 'a_axolotl', 'a_pingouin', 'a_cubechouette', 'a_renard']), voiles = melange(['s_voilier1', 's_voilier2', 's_voilier3']), marins = melange(['s_baleine', 's_tortue', 's_poulpe', 's_dauphin', 's_sousmarin', 's_serpent', 's_meduse', 's_crabe', 's_narval', 's_cubebaleine']);
    const plan = [['m', 196, 506], ['a', 276, 505], ['s', 112, 502], ['s', 318, 508], ['m', 238, 530], ['m', 150, 532], ['s', 160, dos], ['m', 232, dos], ['a', 70, 520]].slice(0, Math.max(1, nb));
    let im = 0, is = 0, ia = 0;
    plan.forEach(([q, x, y]) => {
      const loin = y < 480 ? 0.78 : 1;
      if (q === 'a') items.push(this.arbre(A(ia++), age ? 3 : 0, x, y, 0.27, int(-14, 14)));
      else { const o = q === 'm' ? M[im++] : S[is++]; items.push(this.objet(o, x, y, (q === 'm' ? 0.72 : /^m_/.test(o) ? 0.44 : 0.6) * loin, null, int(-15, 15))); }
    });
    if (age) items.push(this.objet(habitant, 196, 548, 0.42, bouge('saute', 5, 8)));
    if (!age) items.push(this.arbre(A(0), 0, 276, 508, 0.34, 0));
    items.sort((a, b) => a.y - b.y);
    const eau = marins.slice(0, [0, 1, 3][age]).map((s, i) => this.objet(s, [200, 72, 322][i], [664, 652, 646][i], s === 's_serpent' ? 0.62 : 0.68, bouge('nage', 7, 12)));
    if (age) eau.push(this.objet(voiles[0], 42, 596, 0.8, bouge('nage', 8, 13)));
    if (age > 1) eau.push(this.objet(voiles[1], 352, 590, 0.7, bouge('nage', 8, 13)));
    const ciel = heures >= 330 ? [this.objet(mer === 2 ? 'c_etoile' : ['c_ballon', 'a_cubenuage', 'c_dirigeable', 'a_oiseau', 'c_ballon'][n % 5], int(80, 210), 322, 0.72, bouge('flotte', 6, 9))] : [];
    const brume = (age === 0 ? [[-40, 400, 260, 80], [170, 420, 260, 80], [20, 505, 350, 80]] : heures < 70 ? [[-50, 395, 200, 60], [260, 540, 190, 50]] : []).map((b) => ({ l: b[0] + 'px', t: b[1] + 'px', w: b[2] + 'px', h: b[3] + 'px' }));
    return { mer: MERS[mer], terre: ILES[terre], items: eau.concat(items), ciel, brume, nuit: mer === 2, nom: ['Île verte', 'Île volcan', 'Île de neige', 'Île de sable', 'Île en cubes', 'Île tortue', 'Île de cristal', 'Île gâteau'][terre] };
  }
}
const hasard = new Hasard();
