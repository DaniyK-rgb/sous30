/* Sous 30 — interface.
   Les données viennent de deals.json : en local, c'est server.py qui le fabrique à la demande en relevant
   la boutique Steam France ; en ligne, c'est un fichier régénéré toutes les 30 minutes. */
(() => {
  'use strict';

  /* Langue : ?lang=fr ou ?lang=en dans l'adresse, sinon le dernier choix, sinon la langue du navigateur.
     Le français est écrit dans la page ; l'anglais vient des attributs data-en* et des appels L('fr', 'en'). */
  const LANG_KEY = 'sous30:langue';
  const LANG = (() => {
    const known = value => value === 'fr' || value === 'en';
    const asked = new URLSearchParams(location.search).get('lang');
    let saved = '';
    try { saved = localStorage.getItem(LANG_KEY) || ''; } catch { /* mémoire du navigateur indisponible */ }
    if (known(asked)) { try { localStorage.setItem(LANG_KEY, asked); } catch { /* idem */ } return asked; }
    if (known(saved)) return saved;
    return (navigator.language || 'fr').toLowerCase().startsWith('fr') ? 'fr' : 'en';
  })();
  const EN = LANG === 'en';
  const L = (fr, en) => (EN ? en : fr);
  const LOCALE = EN ? 'en-GB' : 'fr-FR';

  const CDN = 'https://shared.fastly.steamstatic.com/store_item_assets/';
  const BATCH = 24;             // jeux ajoutés à chaque chargement
  const AUTO = 120;             // jeux chargés tout seuls avant le bouton « Voir plus de jeux »
  const HOT_FIRST = 12;         // affiches visibles au départ dans « Les plus chaudes du moment »
  const VOTES = [50, 500, 5000]; // choix du nombre minimum d'avis
  const VISIBLE_GENRES = 14;    // genres affichés avant « + de genres »
  const MAX_PRICE = 30;
  const STORE = 'https://store.steampowered.com/';
  // Genres proposés : identifiants de tags Steam et leur nom français, tel que Steam l'affiche.
  const GENRES = new Map([[19, 'Action'], [21, 'Aventure'], [122, 'RPG'], [9, 'Stratégie'], [599, 'Simulation'],
    [492, 'Indépendant'], [597, 'Casual'], [1662, 'Survie'], [1667, 'Horreur'], [1664, 'Casse-tête'],
    [1625, 'Plateforme'], [1663, 'FPS'], [1774, 'Tir'], [1695, 'Monde ouvert'],
    [1716, 'Roguelike'], [12472, 'Gestion'], [1643, 'Construction'],
    [4328, 'Construction de villes'], [699, 'Course'], [701, 'Sport'], [1743, 'Combat'], [1628, 'Metroidvania'],
    [3799, 'Roman graphique'], [1698, 'Pointer et cliquer'], [1645, 'Défense de tours'],
    [3942, 'Science-fiction'], [1684, 'Fantasy'], [4085, 'Anime'], [3964, 'Graphismes pixel'], [3810, 'Bac à sable']]);
  if (EN) {
    for (const [id, name] of [[21, 'Adventure'], [9, 'Strategy'], [492, 'Indie'], [1662, 'Survival'], [1667, 'Horror'],
      [1664, 'Puzzle'], [1625, 'Platformer'], [1774, 'Shooter'], [1695, 'Open World'],
      [12472, 'Management'], [1643, 'Building'], [4328, 'City Builder'], [699, 'Racing'],
      [701, 'Sports'], [1743, 'Fighting'], [3799, 'Visual Novel'], [1698, 'Point & Click'], [1645, 'Tower Defense'],
      [3942, 'Sci-fi'], [3964, 'Pixel Graphics'], [3810, 'Sandbox']]) GENRES.set(id, name);
  }
  // Appréciations des avis : Steam les donne en français ; voici leur équivalent anglais.
  const REVIEW_EN = { 'extrêmement positives': 'Overwhelmingly Positive', 'très positives': 'Very Positive',
    'positives': 'Positive', 'plutôt positives': 'Mostly Positive', 'moyennes': 'Mixed',
    'plutôt négatives': 'Mostly Negative', 'négatives': 'Negative', 'très négatives': 'Very Negative',
    'extrêmement négatives': 'Overwhelmingly Negative' };
  const PLATS = [['w', 'WIN'], ['m', 'MAC'], ['l', 'LINUX'], ['d', 'DECK']];
  const BUCKETS = [10, 20, 30, 40, 50, 60, 70, 80, 90];   // tranches de réduction du graphique

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  // Version anglaise : on remplace les textes de la page avant de garder des références vers ses éléments.
  if (EN) {
    document.documentElement.lang = 'en';
    document.title = 'Sous 30 — every Steam deal under €30';
    for (const el of $$('[data-en-html]')) el.innerHTML = el.dataset.enHtml;
    for (const el of $$('[data-en]')) el.textContent = el.dataset.en;
    for (const name of ['aria-label', 'title', 'placeholder']) {
      for (const el of $$(`[data-en-${name}]`)) el.setAttribute(name, el.getAttribute(`data-en-${name}`));
    }
  }
  const els = {
    live: $('#live'), liveText: $('#liveText'), spot: $('#spot'), embers: $('#embers'),
    sCount: $('#sCount'), sMax: $('#sMax'), sMedian: $('#sMedian'), sUnder5: $('#sUnder5'),
    bars: $('#bars'), ticker: $('#ticker'), hot: $('#hot'), rail: $('#rail'),
    q: $('#q'), price: $('#price'), priceMin: $('#priceMin'), priceOut: $('#priceOut'), disc: $('#disc'), discOut: $('#discOut'),
    sortBox: $('#sortBox'), sortBtn: $('#sortBtn'), sortMenu: $('#sortMenu'), genres: $('#genres'), count: $('#count'), progress: $('#progress'), reset: $('#reset'),
    grid: $('#grid'), more: $('#more'), moreBtn: $('#moreBtn'), moreText: $('#moreText'), hotMore: $('#hotMore'), hotLess: $('#hotLess'), empty: $('#empty'), fail: $('#fail'), failText: $('#failText'),
    barAnchor: $('#barAnchor'), footTime: $('#footTime'), deals: $('#offres'),
    emptyTitle: $('#emptyTitle'), emptyText: $('#emptyText'), favChip: $('#favChip'), filtersBtn: $('#filtersBtn'), newChip: $('#newChip'), newCount: $('#newCount'), favCount: $('#favCount'),
    accountBtn: $('#accountBtn'), accountAvatar: $('#accountAvatar'), accountLabel: $('#accountLabel'),
    menu: $('#accountMenu'), menuName: $('#menuName'), menuFavs: $('#menuFavs'), menuFavCount: $('#menuFavCount'), menuWish: $('#menuWish'), menuWishCount: $('#menuWishCount'),
    wishes: $('#wishes'), wishList: $('#wishList'),
    games: $('#gamesMenu'), gamesBtn: $('#gamesBtn'), gamesQ: $('#gamesQ'), gamesList: $('#gamesList'), gamesHint: $('#gamesHint'), contact: $('#contact'),
    menuLogout: $('#menuLogout'), menuAlerts: $('#menuAlerts'), menuDelete: $('#menuDelete'),
    auth: $('#auth'), authTitle: $('#authTitle'), authHint: $('#authHint'), authForm: $('#authForm'),
    authSwitch: $('#authSwitch'), authLost: $('#authLost'), authSocial: $('#authSocial'), authNote: $('#authNote'),
    authName: $('#authName'), authPass: $('#authPass'),
    authPass2: $('#authPass2'), authConfirmRow: $('#authConfirmRow'), authPeek: $('#authPeek'),
    authError: $('#authError'), authSubmit: $('#authSubmit'), authClose: $('#authClose'), toast: $('#toast'),
  };
  const EMPTY_DEFAULT = { title: els.emptyTitle.textContent, text: els.emptyText.textContent };

  const state = {
    all: [], received: 0, total: 0, done: false, version: 0, updatedAt: 0, stats: null,
    q: '', minPrice: 0, maxPrice: MAX_PRICE, minDisc: 0, minRev: 0, minVotes: 0, plats: new Set(), modes: new Set(), genres: new Set(), sorts: ['pop'],
    onlyFavs: false, onlyNew: false, newCount: 0,
    view: [], shown: 0, limit: AUTO,
  };

  /* ------------------------------------------------------------------ outils */
  const fmtEur = new Intl.NumberFormat(EN ? 'en-IE' : 'fr-FR', { style: 'currency', currency: 'EUR' });
  const fmtInt = new Intl.NumberFormat(LOCALE);
  const eur = cents => fmtEur.format(cents / 100);
  const int = n => fmtInt.format(Math.round(n));
  const pct = n => `−${Math.round(n)}${L(' %', '%')}`;
  const cap = s => (s ? s[0].toUpperCase() + s.slice(1) : '');
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const fold = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const debounce = (fn, ms) => { let t; return (...args) => { clearTimeout(t); t = setTimeout(fn, ms, ...args); }; };

  /* Couleur thermique d'une réduction : bleu à −10 %, blanc-jaune au-delà de −90 %. */
  const STOPS = [[0, 75, 87, 255], [.17, 139, 61, 255], [.34, 212, 47, 166], [.52, 255, 74, 79],
    [.7, 255, 138, 28], [.86, 255, 210, 46], [1, 255, 243, 191]];
  const heatCache = new Map();
  function heat(discount) {
    const d = Math.round(Math.max(0, Math.min(100, discount)));
    let found = heatCache.get(d);
    if (found) return found;
    const t = Math.max(0, Math.min(1, (d - 10) / 82));
    let i = 1;
    while (i < STOPS.length - 1 && STOPS[i][0] < t) i++;
    const a = STOPS[i - 1], b = STOPS[i], k = (t - a[0]) / (b[0] - a[0]);
    const rgb = [1, 2, 3].map(j => Math.round(a[j] + (b[j] - a[j]) * k));
    const lin = rgb.map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
    const luminance = .2126 * lin[0] + .7152 * lin[1] + .0722 * lin[2];
    found = { c: `rgb(${rgb.join(' ')})`, ink: luminance > .2 ? '#1c0b02' : '#ffffff' };
    heatCache.set(d, found);
    return found;
  }

  /* Borne basse de Wilson : classe « 97 % sur 12 000 avis » devant « 100 % sur 9 avis ». */
  function wilson(score, votes) {
    if (!votes) return 0;
    const z = 1.96, p = score / 100;
    return (p + z * z / (2 * votes) - z * Math.sqrt((p * (1 - p) + z * z / (4 * votes)) / votes)) / (1 + z * z / votes);
  }

  function adopt(item, index) {
    item.x = index;                       // rang de popularité (ordre de Steam)
    item.q = fold(item.t);                // titre simplifié pour la recherche
    item.w = wilson(item.s, item.n);      // qualité des avis
    item.e = item.o - item.f;             // économie en centimes
    return item;
  }

  const storeURL = item => `${STORE}${item.u || `app/${item.a}`}/`;
  const art = (item, name) => (!name ? '' : name.startsWith('http') ? name
    : `${CDN}steam/apps/${item.a}/${name}${item.ts ? `?t=${item.ts}` : ''}`);

  /* Temps restant avant la fin de l'offre : « encore 3 j », « encore 5 h ». */
  function timeLeft(item) {
    if (!item.z) return null;
    const hours = (item.z * 1000 - Date.now()) / 36e5;
    if (hours <= 0) return null;
    if (hours < 1) return { text: L('moins d’1 h', 'under 1 h'), soon: true };
    if (hours < 48) return { text: L(`encore ${Math.floor(hours)} h`, `${Math.floor(hours)} h left`), soon: hours < 24 };
    return { text: L(`encore ${Math.floor(hours / 24)} j`, `${Math.floor(hours / 24)} d left`), soon: false };
  }

  /* ------------------------------------------------------------------ gabarits */
  function artImg(item) {
    const sources = [];
    const capsule = art(item, item.i);
    if (item.h) sources.push(art(item, item.h));
    else if (/\/[0-9a-f]{40}\/capsule_231x87\.jpg/.test(capsule)) sources.push(capsule.replace('capsule_231x87.jpg', 'capsule_231x87_2x.jpg'));
    if (capsule) sources.push(capsule);
    else sources.push(`${CDN}steam/apps/${item.a}/header.jpg`);      // ancienne adresse Steam : dernier recours
    return `<img class="card__art" src="${esc(sources[0])}" data-next="${esc(sources.slice(1).join('|'))}" alt="" loading="lazy" decoding="async" width="460" height="215">`;
  }

  function cardHTML(item, i, mode) {
    const h = heat(item.d);
    const final = item.f ? eur(item.f) : L('Gratuit', 'Free');
    const grade = EN ? REVIEW_EN[String(item.l).toLowerCase()] || item.l : cap(item.l);
    const review = item.c
      ? `<span class="rev rev--${item.c}" title="${int(item.n)} ${L('évaluations', 'reviews')}"><i></i>${item.s}${L(' %', '%')}<em>${esc(grade)}</em></span>`
      : `<span class="rev rev--none">${L('Pas encore assez d’avis', 'Not enough reviews yet')}</span>`;
    const plats = PLATS.filter(([key]) => item.p.includes(key)).map(([, label]) => `<span>${label}</span>`).join('');
    const left = timeLeft(item);
    const ends = (left ? `<span class="card__ends${left.soon ? ' is-soon' : ''}">${left.text}</span>` : '')
      + (item.isNew ? `<span class="card__new">${L('Nouveau', 'New')}</span>` : '');
    const label = L(`${item.t} : ${final} au lieu de ${eur(item.o)}, réduction de ${item.d} %${left ? `, ${left.text}` : ''}. Voir la fiche.`,
      `${item.t}: ${final} instead of ${eur(item.o)}, ${item.d}% off${left ? `, ${left.text}` : ''}. See details.`);
    const fav = account.favs.has(item.a);
    // Un clic ouvre la fiche ; le lien Steam reste là pour le clic molette. Le cœur est un bouton à part, posé par-dessus.
    // Prix le plus bas connu (k) : présent seulement si le prix a déjà bougé depuis le début du suivi.
    const low = item.k ? (item.f <= item.k ? L('au plus bas', 'lowest yet') : `min ${eur(item.k)}`) : '';
    return `<article class="card${low ? ' card--low' : ''}${mode ? ` card--${mode}` : ''}${item.d >= 85 ? ' card--blaze' : ''}"`
      + ` style="--heat:${h.c};--ink-on:${h.ink};--k:${(item.d / 100).toFixed(2)};--i:${i}"><div class="card__in">`
      + `<a class="card__link" href="${esc(storeURL(item))}" target="_blank" rel="noopener" data-open="${item.a}" aria-expanded="false" title="${esc(item.t)}" aria-label="${esc(label)}">`
      + `<span class="card__top"><span class="card__media">${artImg(item)}</span>${ends}<span class="card__pct">−${item.d}<small>%</small></span></span>`
      + `<span class="card__body"><span class="card__title">${esc(item.t)}</span>${review}`
      + `<span class="card__foot"><span class="price"><s>${eur(item.o)}</s><b>${final}</b></span><span class="plats">${plats}</span></span></span></a>`
      + `<button type="button" class="card__fav" data-fav="${item.a}" aria-pressed="${fav}" aria-label="${esc(favLabel(item.t, fav))}">${HEART}</button>`
      + `<button type="button" class="card__share" data-share="${item.a}" title="${L('Partager', 'Share')}" aria-label="${L('Partager', 'Share')} ${esc(item.t)}">${SHARE}</button>`
      + `<button type="button" class="card__hist${item.k && item.f <= item.k ? ' is-best' : ''}" data-hist="${item.a}" title="${L('Historique des prix', 'Price history')}" aria-label="${L('Historique des prix de', 'Price history of')} ${esc(item.t)}">${CHART}${low ? `<span>${low}</span>` : ''}</button>`
      + '<span class="card__sheen"></span></div></article>';
  }

  function posterHTML(item, i) {
    const h = heat(item.d);
    const label = L(`Numéro ${i + 1} : ${item.t}, ${eur(item.f)} au lieu de ${eur(item.o)}, réduction de ${item.d} %. Voir la fiche.`,
      `Number ${i + 1}: ${item.t}, ${eur(item.f)} instead of ${eur(item.o)}, ${item.d}% off. See details.`);
    return `<a class="poster" href="${esc(storeURL(item))}" target="_blank" rel="noopener" data-open="${item.a}" aria-expanded="false" title="${esc(item.t)}" aria-label="${esc(label)}"`
      + ` style="--heat:${h.c};--ink-on:${h.ink};--i:${i}"><span class="poster__in">`
      + `<img src="${esc(art(item, item.v))}" alt="" decoding="async">`
      + `<span class="poster__shade"></span><span class="poster__rank">${i + 1}</span><span class="poster__pct">${pct(item.d)}</span>`
      + `<span class="poster__info"><strong>${esc(item.t)}</strong><span class="price"><s>${eur(item.o)}</s><b>${eur(item.f)}</b></span></span>`
      + '<span class="poster__holo"></span></span></a>';
  }

  /* ------------------------------------------------------------------ filtres et tri */
  const sorters = {
    pop: null,   // l'ordre reçu est déjà celui de Steam (popularité)
    hot: list => list.sort((a, b) => b.d - a.d || b.w - a.w || a.x - b.x),
    cheap: list => list.sort((a, b) => a.f - b.f || b.d - a.d || a.x - b.x),
    dear: list => list.sort((a, b) => b.f - a.f || a.x - b.x),
    save: list => list.sort((a, b) => b.e - a.e || a.x - b.x),
    rated: list => list.sort((a, b) => b.w - a.w || a.x - b.x),
    recent: list => list.sort((a, b) => b.y - a.y || a.x - b.x),
    soon: list => list.sort((a, b) => (a.z || Infinity) - (b.z || Infinity) || a.x - b.x),
  };

  // Tri à plusieurs critères : chaque jeu reçoit son rang pour chaque critère choisi,
  // puis on classe par rang moyen. « Populaires + Mieux notées » met devant les jeux bien placés sur les deux.
  const SORT_NAMES = { pop: ['Populaires', 'Popular'], hot: ['Plus fortes réductions', 'Biggest discounts'],
    cheap: ['Moins chères', 'Cheapest'], dear: ['Plus chères', 'Most expensive'], save: ['Plus grosses économies', 'Biggest savings'],
    rated: ['Mieux notées', 'Best rated'], soon: ['Se terminent bientôt', 'Ending soon'], recent: ['Sorties récentes', 'Recent releases'] };
  const popOnly = () => state.sorts.length === 1 && state.sorts[0] === 'pop';

  function sortView(out) {
    if (popOnly()) return;
    if (state.sorts.length === 1) { sorters[state.sorts[0]](out); return; }
    for (const item of out) item.r = 0;
    for (const key of state.sorts) {
      const list = out.slice();
      if (sorters[key]) sorters[key](list);
      list.forEach((item, rank) => { item.r += rank; });
    }
    out.sort((a, b) => a.r - b.r || a.x - b.x);
  }

  function paintSort() {
    const names = state.sorts.map(key => L(...SORT_NAMES[key]));
    els.sortBtn.textContent = names.length > 2 ? `${names[0]} + ${names.length - 1}` : names.join(' + ');
    els.sortBtn.title = names.join(' + ');
    for (const option of $$('[data-sort]', els.sortMenu)) option.setAttribute('aria-pressed', state.sorts.includes(option.dataset.sort));
  }

  function openSortMenu(open) {
    els.sortMenu.hidden = !open;
    els.sortBtn.setAttribute('aria-expanded', open);
  }

  const isFiltered = () => Boolean(state.q || state.minPrice || state.maxPrice < MAX_PRICE || state.minDisc || state.minRev || state.minVotes
    || state.plats.size || state.modes.size || state.genres.size || state.onlyFavs || state.onlyNew);

  /* ------------------------------------------------------------------ filtres dans l'adresse, partage */
  const URL_KEYS = ['q', 'prixmin', 'prix', 'mode', 'promo', 'avis', 'votes', 'tri', 'plat', 'genre', 'page'];

  // Les filtres en cours, sous la forme qu'ils prennent dans l'adresse (les favoris, personnels, n'y vont pas).
  function filterParams() {
    const params = new URLSearchParams();
    if (state.q) params.set('q', state.q);
    if (state.minPrice) params.set('prixmin', state.minPrice);
    if (state.maxPrice < MAX_PRICE) params.set('prix', state.maxPrice);
    if (state.minDisc) params.set('promo', state.minDisc);
    if (state.minRev) params.set('avis', state.minRev);
    if (state.minVotes) params.set('votes', state.minVotes);
    if (!popOnly()) params.set('tri', state.sorts.join(','));
    if (state.modes.size) params.set('mode', [...state.modes].join(''));
    if (state.plats.size) params.set('plat', [...state.plats].join(''));
    if (state.genres.size) params.set('genre', [...state.genres].join(','));
    return params;
  }

  // On ne touche qu'à nos propres réglages : le reste de l'adresse (retour d'une connexion…) est conservé.
  function writeURL() {
    const url = new URL(location.href);
    for (const key of URL_KEYS) url.searchParams.delete(key);
    for (const [key, value] of filterParams()) url.searchParams.set(key, value);
    try { history.replaceState(history.state, '', url); } catch { /* adresse figée : tant pis */ }
  }

  function readURL() {
    const params = new URLSearchParams(location.search);
    const num = (key, min, max, fallback) => {
      const n = parseInt(params.get(key), 10);
      return n >= min && n <= max ? n : fallback;
    };
    state.q = (params.get('q') || '').trim().slice(0, 80);
    state.maxPrice = num('prix', 1, MAX_PRICE, MAX_PRICE);
    state.minPrice = num('prixmin', 0, state.maxPrice - 1, 0);
    state.minDisc = Math.round(num('promo', 0, 90, 0) / 5) * 5;
    state.minRev = [70, 85, 95].includes(+params.get('avis')) ? +params.get('avis') : 0;
    state.minVotes = VOTES.includes(+params.get('votes')) ? +params.get('votes') : 0;
    const asked = [...new Set((params.get('tri') || '').split(','))].filter(key => Object.hasOwn(sorters, key));
    if (asked.length) state.sorts = asked;
    for (const key of params.get('plat') || '') if ('mld'.includes(key)) state.plats.add(key);
    for (const key of params.get('mode') || '') if ('smc'.includes(key)) state.modes.add(key);
    for (const id of (params.get('genre') || '').split(',')) {
      if (GENRES.has(+id)) state.genres.add(+id);
      // anciens liens : « Coop » et « Multijoueur » étaient des genres, ce sont maintenant des modes de jeu
      else if (+id === 1685) state.modes.add('c');
      else if (+id === 3859) state.modes.add('m');
    }

    els.q.value = state.q;
    els.price.value = state.maxPrice;
    els.priceMin.value = state.minPrice;
    els.disc.value = state.minDisc;
    $(`#rev${state.minRev}`).checked = true;
    paintSort();
    paintVotes();
    $$('[data-mode]').forEach(chip => chip.setAttribute('aria-pressed', state.modes.has(chip.dataset.mode)));
    $$('[data-plat]').forEach(chip => chip.setAttribute('aria-pressed', state.plats.has(chip.dataset.plat)));
  }

  const paintVotes = () => $$('[data-votes]').forEach(chip => chip.setAttribute('aria-pressed', +chip.dataset.votes === state.minVotes));

  // Sur téléphone : la feuille de partage du système. Ailleurs : le lien est copié.
  async function share(text, url) {
    if (navigator.share && matchMedia('(pointer: coarse)').matches) {
      try { await navigator.share({ title: 'Sous 30', text, url }); } catch { /* partage annulé */ }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast(L('Lien copié. Colle-le où tu veux.', 'Link copied. Paste it anywhere.'));
    } catch {
      toast(L('Copie impossible ici : copie l’adresse en haut du navigateur.', 'Couldn’t copy here: copy the address from the top of your browser.'));
    }
  }

  function shareGame(appid) {
    const item = state.all.find(entry => entry.a === appid);
    if (!item) return;
    const params = new URLSearchParams({ q: item.t });
    share(L(`${item.t} à ${eur(item.f)} au lieu de ${eur(item.o)} (−${item.d} %) sur Steam`,
      `${item.t} for ${eur(item.f)} instead of ${eur(item.o)} (−${item.d}%) on Steam`), `${HOME}?${params}`);
  }

  function shareFilters() {
    const query = filterParams().toString();
    const shown = state.view.length;
    const from = state.minPrice, to = state.maxPrice;
    share(L(`${int(shown)} promo${shown > 1 ? 's' : ''} Steam ${from ? `entre ${from} et ${to}` : `à moins de ${to}`} €`,
      `${int(shown)} Steam deal${shown > 1 ? 's' : ''} ${from ? `from €${from} to €${to}` : `under €${to}`}`), HOME + (query ? `?${query}` : ''));
  }

  function applyFilters() {
    const minCents = state.minPrice * 100, maxCents = state.maxPrice * 100;
    const words = state.q ? fold(state.q).split(/\s+/).filter(Boolean) : [];
    const genres = [...state.genres], plats = [...state.plats], modes = [...state.modes];
    const out = [];
    for (const item of state.all) {
      if (item.f < minCents || item.f > maxCents || item.d < state.minDisc) continue;
      if (state.onlyFavs && !account.favs.has(item.a)) continue;
      if (state.onlyNew && !item.isNew) continue;
      if (state.minRev && (!item.n || item.s < state.minRev)) continue;
      if (state.minVotes && item.n < state.minVotes) continue;
      if (modes.length && !modes.every(m => (item.m || '').includes(m))) continue;
      if (plats.length && !plats.every(p => item.p.includes(p))) continue;
      if (genres.length && !genres.every(g => item.g.includes(g))) continue;
      if (words.length && !words.every(w => item.q.includes(w))) continue;
      out.push(item);
    }
    sortView(out);
    state.view = out;
  }

  /* ------------------------------------------------------------------ grille qui se déroule
     Les jeux arrivent par lots quand on approche du bas. Les cartes loin de l'écran sont vidées,
     leur place reste réservée, et elles se remplissent à nouveau quand on revient. */
  const cardItem = new WeakMap();

  function restCard(card, height) {
    if (card.classList.contains('is-rest') || card.contains(document.activeElement)) return;
    card.style.height = `${height}px`;
    card.classList.add('is-rest');
    card.classList.remove('card--intro');
    card.innerHTML = '';
  }

  function wakeCard(card) {
    if (!card.classList.contains('is-rest')) return;
    const box = document.createElement('template');
    box.innerHTML = cardHTML(cardItem.get(card), 0, '');
    card.replaceChildren(...box.content.firstChild.childNodes);
    card.classList.remove('is-rest');
    card.style.height = '';
    if (card.classList.contains('is-open')) {       // sa fiche est restée ouverte : on la relie au nouveau lien
      fiche.link = $('[data-open]', card);
      fiche.link.setAttribute('aria-expanded', 'true');
    }
  }

  const near = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, boundingClientRect } of entries) {
      if (!target.isConnected) continue;
      if (isIntersecting) wakeCard(target); else restCard(target, boundingClientRect.height);
    }
  }, { rootMargin: '2400px 0px' });

  function addCards(count, mode = '') {
    const items = state.view.slice(state.shown, state.shown + count);
    const box = document.createElement('template');
    box.innerHTML = items.map((item, i) => cardHTML(item, i, mode)).join('');
    [...box.content.children].forEach((card, i) => { cardItem.set(card, items[i]); near.observe(card); });
    els.grid.append(box.content);
    state.shown += items.length;
  }

  // keep : même nombre de jeux affichés et fiche ouverte conservée (nouveau relevé) ; sinon la liste repart du début.
  function renderGrid({ quick = false, keep = false } = {}) {
    const reopen = keep && fiche.from === 'grid' ? fiche.id : 0;
    if (fiche.from === 'grid' && !keep) closeFiche();
    const count = keep ? Math.max(BATCH, state.shown) : BATCH;
    if (!keep) state.limit = AUTO;
    near.disconnect();
    state.shown = 0;
    els.grid.innerHTML = '';
    addCards(count, quick ? '' : 'intro');
    if (reopen) {
      const link = $(`[data-open="${reopen}"]`, els.grid);
      if (link) { fiche.link = link; placeFiche(); } else closeFiche();
    }
    paintMore();
  }

  function paintMore() {
    const total = state.view.length, left = total - state.shown;
    els.more.hidden = total <= BATCH;
    els.moreBtn.hidden = left <= 0 || state.shown < state.limit;
    els.moreText.textContent = left > 0
      ? L(`${int(state.shown)} jeux affichés sur ${int(total)}`, `${int(state.shown)} of ${int(total)} games shown`)
      : L('Tu as tout vu.', 'That’s everything.');
    tail.unobserve(els.more);          // réarme l'observateur : il se redéclenche si le bas est encore proche
    if (left > 0 && els.moreBtn.hidden) tail.observe(els.more);
  }

  const tail = new IntersectionObserver(entries => {
    if (!entries.at(-1).isIntersecting || state.shown >= state.limit || state.shown >= state.view.length) return;
    addCards(BATCH);
    paintMore();
  }, { rootMargin: '1200px 0px' });

  els.moreBtn.addEventListener('click', () => {
    const last = state.shown;
    state.limit = state.shown + AUTO;
    addCards(BATCH);
    paintMore();
    $$('.card', els.grid)[last]?.querySelector('[data-open]')?.focus({ preventScroll: true });
  });

  // Fenêtre redimensionnée : les places réservées prennent la hauteur actuelle d'une carte, la fiche se replace.
  let gridWidth = 0;
  new ResizeObserver(([entry]) => {
    const width = Math.round(entry.contentRect.width);
    if (width === gridWidth) return;
    gridWidth = width;
    const live = $('.card:not(.is-rest)', els.grid);
    if (live) for (const card of $$('.card.is-rest', els.grid)) card.style.height = `${live.offsetHeight}px`;
    if (fiche.from) placeFiche();
  }).observe(els.grid);

  /* Après un changement de filtre, on revient au début de la liste si on était plus bas. */
  function snapToList() {
    const top = els.barAnchor.getBoundingClientRect().top;
    if (top < 0) window.scrollTo({ top: window.scrollY + top - 4, behavior: 'instant' });
  }

  function refresh({ quick = false, keep = false, snap = true } = {}) {
    applyFilters();
    renderGrid({ quick, keep });
    syncUI();
    writeURL();
    if (snap) snapToList();
  }

  function syncUI() {
    const shown = state.view.length, total = state.all.length, filtered = isFiltered();
    // Catalogue en cours de chargement : le fichier de démarrage donne déjà le vrai nombre d'offres.
    const all = !state.done && state.stats ? state.stats.count : total, count = filtered ? shown : all;
    if (!total) els.count.textContent = L('Relevé des offres…', 'Fetching deals…');
    else if (!shown) els.count.textContent = state.done ? L('Aucune offre', 'No deals') : L('Recherche dans tout le catalogue…', 'Searching the whole catalogue…');
    else els.count.innerHTML = `<b>${int(count)}</b> ${L('offre', 'deal')}${count > 1 ? 's' : ''}${filtered ? ` ${L('sur', 'of')} ${int(all)}` : ''}`;
    els.reset.hidden = !filtered;
    els.filtersBtn.classList.toggle('is-active', state.minPrice > 0 || state.maxPrice < MAX_PRICE || state.minDisc > 0 || state.minRev > 0 || !popOnly());
    els.empty.hidden = !(total && !shown && state.done);
    if (state.onlyFavs && !shown) {
      els.emptyTitle.textContent = account.favs.size ? L('Aucun favori en promo ici.', 'No favourite on sale here.') : L('Pas encore de favori.', 'No favourites yet.');
      els.emptyText.textContent = account.favs.size
        ? L('Aucun de tes jeux favoris ne correspond à ces filtres en ce moment. Ils reviendront ici à leur prochaine promo.',
          'None of your favourite games match these filters right now. They will be back here on their next sale.')
        : L('Touche le cœur d’une carte pour ajouter un jeu à tes favoris.', 'Tap the heart on a card to add a game to your favourites.');
    } else {
      els.emptyTitle.textContent = EMPTY_DEFAULT.title;
      els.emptyText.textContent = EMPTY_DEFAULT.text;
    }
    els.progress.hidden = state.done || !total;
    const ratio = state.total ? Math.min(1, total / state.total) : 0;
    els.progress.style.setProperty('--p', ratio.toFixed(3));
    els.progress.setAttribute('aria-valuenow', Math.round(ratio * 100));
  }

  /* ------------------------------------------------------------------ chiffres et graphique */
  const tweens = new WeakMap();
  function setNumber(el, value, format) {
    const previous = tweens.get(el);
    const from = previous ? previous.value : 0;
    if (previous) cancelAnimationFrame(previous.raf);
    const record = { value, raf: 0 };
    tweens.set(el, record);
    if (from === value || reduceMotion.matches) { el.textContent = format(value); return; }
    const start = performance.now();
    const step = now => {
      const p = Math.min(1, (now - start) / 800);
      el.textContent = format(from + (value - from) * (1 - (1 - p) ** 4));
      if (p < 1) record.raf = requestAnimationFrame(step);
    };
    record.raf = requestAnimationFrame(step);
  }

  function updateStats() {
    const all = state.all;
    if (!all.length) return;
    if (!state.done && state.stats) return paintStats(state.stats);
    let max = 0, under5 = 0;
    const prices = new Array(all.length), buckets = new Array(BUCKETS.length).fill(0);
    for (let i = 0; i < all.length; i++) {
      const item = all[i];
      if (item.d > max) max = item.d;
      if (item.f < 500) under5++;
      prices[i] = item.f;
      buckets[Math.min(BUCKETS.length - 1, Math.max(0, Math.floor(item.d / 10) - 1))]++;
    }
    prices.sort((a, b) => a - b);
    paintStats({ count: all.length, max, median: prices[prices.length >> 1], under5, buckets });
  }

  function paintStats({ count, max, median, under5, buckets }) {
    setNumber(els.sCount, count, int);
    setNumber(els.sMax, max, pct);
    setNumber(els.sMedian, median, v => eur(Math.round(v)));
    setNumber(els.sUnder5, under5, int);

    const top = Math.max(...buckets, 1);
    $$('.tbar', els.bars).forEach((bar, i) => {
      const from = BUCKETS[i], to = i === BUCKETS.length - 1 ? 100 : from + 9;
      bar.style.setProperty('--h', (buckets[i] / top).toFixed(4));
      bar.querySelector('b').textContent = int(buckets[i]);
      bar.setAttribute('aria-label', L(`Réductions de ${from} à ${to} % : ${int(buckets[i])} offres. Filtrer à partir de ${from} %.`,
        `Discounts from ${from} to ${to}%: ${int(buckets[i])} deals. Filter from ${from}% up.`));
    });
  }

  function buildBars() {
    els.bars.innerHTML = BUCKETS.map(min => `<button type="button" class="tbar" data-min="${min}" style="--heat:${heat(min + 5).c}">`
      + `<span class="tbar__col"><b>—</b><i></i></span><span class="tbar__x">−${min}</span></button>`).join('');
  }

  /* ------------------------------------------------------------------ commandes */
  function paintDials() {
    const low = +els.priceMin.value, price = +els.price.value, disc = +els.disc.value;
    const track = els.price.parentElement;
    track.style.setProperty('--a', (low / MAX_PRICE).toFixed(4));
    track.style.setProperty('--b', (price / MAX_PRICE).toFixed(4));
    els.priceMin.style.zIndex = low > MAX_PRICE / 2 ? 2 : 1;      // poignées côte à côte à droite : celle du minimum reste attrapable
    els.priceOut.textContent = L(`${low} – ${price} €`, `€${low} – €${price}`);
    els.disc.style.setProperty('--p', (disc / els.disc.max).toFixed(4));
    els.disc.style.setProperty('--glow', heat(Math.max(10, disc)).c);
    els.discOut.textContent = disc ? pct(disc) : L('toutes', 'any');
    $$('.tbar', els.bars).forEach(bar => {
      const min = +bar.dataset.min;
      bar.classList.toggle('is-cold', min + 10 <= disc);
      bar.classList.toggle('is-edge', disc > 0 && min <= disc && disc < min + 10);
    });
  }

  function setMinDisc(value) {
    state.minDisc = value;
    els.disc.value = value;
    paintDials();
    refresh({ snap: false });
  }

  function resetFilters() {
    Object.assign(state, { q: '', minPrice: 0, maxPrice: MAX_PRICE, minDisc: 0, minRev: 0, minVotes: 0, onlyFavs: false, onlyNew: false });
    state.plats.clear();
    state.modes.clear();
    state.genres.clear();
    els.q.value = '';
    els.price.value = MAX_PRICE;
    els.priceMin.value = 0;
    els.disc.value = 0;
    $('#rev0').checked = true;
    $$('.chip[aria-pressed="true"]', els.deals).forEach(chip => chip.setAttribute('aria-pressed', 'false'));
    paintDials();
    refresh();
  }

  function buildChips() {
    const counts = new Map();
    for (const item of state.all) for (const g of item.g) counts.set(g, (counts.get(g) || 0) + 1);
    const list = [...GENRES.keys()].filter(id => counts.get(id)).sort((a, b) => counts.get(b) - counts.get(a));
    const open = els.genres.classList.contains('is-open');
    const extra = list.length - VISIBLE_GENRES;
    els.genres.innerHTML = list.map((id, i) => `<button type="button" class="chip${i >= VISIBLE_GENRES ? ' chip--extra' : ''}" data-genre="${id}"`
      + ` aria-pressed="${state.genres.has(id)}">${esc(GENRES.get(id))}<small>${int(counts.get(id))}</small></button>`).join('')
      + (extra > 0 ? `<button type="button" class="chip chip--more" data-more="${extra}" aria-expanded="${open}">${open ? L('Moins de genres', 'Fewer genres') : `+ ${extra} genres`}</button>` : '');
  }

  function bindControls() {
    const quickRefresh = (() => {
      let raf = 0;
      return () => { if (!raf) raf = requestAnimationFrame(() => { raf = 0; refresh({ quick: true }); }); };
    })();

    els.q.addEventListener('input', debounce(() => { state.q = els.q.value.trim(); refresh({ quick: true }); }, 140));
    els.q.addEventListener('keydown', e => {
      if (e.key === 'Escape' && els.q.value) { els.q.value = ''; state.q = ''; refresh({ quick: true }); }
    });
    // Budget : deux poignées sur la même ligne, toujours séparées d'au moins 1 €.
    const onBudget = () => {
      state.minPrice = +els.priceMin.value;
      state.maxPrice = +els.price.value;
      paintDials();
      quickRefresh();
    };
    els.priceMin.addEventListener('input', () => { els.priceMin.value = Math.min(+els.priceMin.value, +els.price.value - 1); onBudget(); });
    els.price.addEventListener('input', () => { els.price.value = Math.max(+els.price.value, +els.priceMin.value + 1); onBudget(); });
    els.disc.addEventListener('input', () => { state.minDisc = +els.disc.value; paintDials(); quickRefresh(); });
    $('#rev').addEventListener('change', e => { state.minRev = +e.target.value; refresh(); });
    // Tri : le menu reste ouvert pendant qu'on coche, et se ferme en cliquant ailleurs ou avec Échap.
    els.sortBtn.addEventListener('click', () => openSortMenu(els.sortMenu.hidden));
    els.sortMenu.addEventListener('click', e => {
      const option = e.target.closest('[data-sort]');
      if (!option) return;
      const key = option.dataset.sort;
      const on = state.sorts.includes(key);
      const opposite = { cheap: 'dear', dear: 'cheap' }[key];       // ces deux-là s'annulent : l'un remplace l'autre
      state.sorts = on ? state.sorts.filter(k => k !== key) : [...state.sorts.filter(k => k !== opposite), key];
      if (!state.sorts.length) state.sorts = ['pop'];
      paintSort();
      refresh();
    });
    document.addEventListener('click', e => { if (!els.sortMenu.hidden && !els.sortBox.contains(e.target)) openSortMenu(false); });
    addEventListener('keydown', e => { if (e.key === 'Escape' && !els.sortMenu.hidden) { openSortMenu(false); els.sortBtn.focus(); } });

    els.genres.addEventListener('click', e => {
      const chip = e.target.closest('.chip');
      if (!chip) return;
      if (chip.dataset.more) {
        const open = els.genres.classList.toggle('is-open');
        chip.setAttribute('aria-expanded', open);
        chip.textContent = open ? L('Moins de genres', 'Fewer genres') : `+ ${chip.dataset.more} genres`;
        return;
      }
      const id = +chip.dataset.genre, on = !state.genres.has(id);
      state.genres[on ? 'add' : 'delete'](id);
      chip.setAttribute('aria-pressed', on);
      refresh();
    });

    $$('[data-mode]').forEach(chip => chip.addEventListener('click', () => {
      const key = chip.dataset.mode, on = !state.modes.has(key);
      state.modes[on ? 'add' : 'delete'](key);
      chip.setAttribute('aria-pressed', on);
      refresh();
    }));

    $$('[data-votes]').forEach(chip => chip.addEventListener('click', () => {
      const votes = +chip.dataset.votes;
      state.minVotes = state.minVotes === votes ? 0 : votes;       // un second clic retire le réglage
      paintVotes();
      refresh();
    }));

    $$('[data-plat]').forEach(chip => chip.addEventListener('click', () => {
      const key = chip.dataset.plat, on = !state.plats.has(key);
      state.plats[on ? 'add' : 'delete'](key);
      chip.setAttribute('aria-pressed', on);
      refresh();
    }));

    // Un clic sur une colonne du graphique fixe la réduction minimale, puis montre la liste.
    els.bars.addEventListener('click', e => {
      const bar = e.target.closest('.tbar');
      if (!bar) return;
      const min = +bar.dataset.min;
      setMinDisc(state.minDisc === min ? 0 : min);
      els.deals.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
    });

    // Téléphone : les réglages (budget, réduction, avis, tri) se rangent derrière le bouton « Filtres ».
    els.filtersBtn.addEventListener('click', () => {
      const open = $('.bar').classList.toggle('is-open');
      els.filtersBtn.setAttribute('aria-expanded', open);
    });
    els.reset.addEventListener('click', resetFilters);
    els.newChip.addEventListener('click', () => {
      state.onlyNew = !state.onlyNew;
      els.newChip.setAttribute('aria-pressed', state.onlyNew);
      refresh({ snap: false });
    });
    $('#shareBtn').addEventListener('click', shareFilters);
    $('#resetEmpty').addEventListener('click', resetFilters);
    $('#retry').addEventListener('click', load);

    els.hotMore.addEventListener('click', moreHot);
    els.hotLess.addEventListener('click', () => {
      renderHot();
      els.hot.scrollIntoView({ behavior: 'instant', block: 'start' });
      els.hotMore.focus({ preventScroll: true });
    });

    const slide = dir => els.rail.scrollBy({ left: dir * els.rail.clientWidth * .8, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
    $('#railPrev').addEventListener('click', () => slide(-1));
    $('#railNext').addEventListener('click', () => slide(1));

    // « / » place le curseur dans la recherche
    addEventListener('keydown', e => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey) return;
      if (els.auth.open || els.wishes.open || els.contact.open || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement.tagName)) return;
      e.preventDefault();
      els.q.focus();
    });
  }

  /* ------------------------------------------------------------------ sélection et bandeau */
  // Candidats, du meilleur au moins bon : grosse réduction, très bons avis, beaucoup d'avis. Ceux déjà affichés sont écartés.
  function hotPicks() {
    const score = item => (item.d / 100) ** 2 * item.w * Math.log10(item.n + 10);
    const there = new Set($$('[data-open]', els.rail).map(link => +link.dataset.open));
    return state.all.filter(item => item.v && item.d >= 50 && item.s >= 85 && item.n >= 2000 && !there.has(item.a))
      .sort((a, b) => score(b) - score(a));
  }

  function renderHot() {
    if (fiche.from === 'rail') closeFiche();
    els.rail.innerHTML = '';
    els.rail.classList.remove('is-open');
    els.hot.classList.remove('is-open');
    const picks = hotPicks();
    els.hot.hidden = picks.length < 4;
    els.rail.innerHTML = picks.slice(0, HOT_FIRST).map(posterHTML).join('');
    els.rail.scrollLeft = 0;
    els.hotMore.hidden = picks.length <= HOT_FIRST;
    els.hotLess.hidden = true;
  }

  function moreHot() {
    const picks = hotPicks(), start = $$('.poster', els.rail).length;
    if (fiche.from === 'rail') closeFiche();
    els.rail.classList.add('is-open');
    els.hot.classList.add('is-open');
    els.rail.insertAdjacentHTML('beforeend', picks.slice(0, BATCH).map((item, i) => posterHTML(item, start + i)).join(''));
    for (const poster of $$('.poster', els.rail).slice(start)) poster.style.setProperty('--i', 0);
    els.hotMore.hidden = picks.length <= BATCH;
    els.hotLess.hidden = false;
  }

  function renderTicker() {
    const picks = state.all.filter(item => item.d >= 75 && item.n >= 1500)
      .sort((a, b) => b.d - a.d || b.n - a.n).slice(0, 26);
    if (picks.length < 6) { els.ticker.parentElement.hidden = true; return; }
    // Chaque jeu est un bouton : le bandeau s'arrête au survol, un clic ouvre la fiche du jeu.
    const row = copy => picks.map(item => `<button type="button" class="tick" data-go="${item.a}" style="--heat:${heat(item.d).c}"${copy ? ' tabindex="-1" aria-hidden="true"' : ''}><b>${pct(item.d)}</b>${esc(item.t)}<i>${eur(item.f)}</i></button>`).join('');
    els.ticker.innerHTML = row(false) + row(true);   // deux fois, pour une boucle sans raccord
    els.ticker.style.setProperty('--dur', `${picks.length * 4.2}s`);
    els.ticker.parentElement.hidden = false;
  }

  function updateLive() {
    if (!state.done && !state.stats) {
      els.live.dataset.state = 'loading';
      els.liveText.textContent = L(`Relevé en cours · ${int(state.all.length)} / ${int(state.total)} offres`,
        `Fetching · ${int(state.all.length)} / ${int(state.total)} deals`);
      return;
    }
    const when = new Date(state.updatedAt);
    const sameDay = when.toDateString() === new Date().toDateString();
    const time = when.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
    const day = when.toLocaleDateString(LOCALE, { day: 'numeric', month: 'long' });
    const stamp = sameDay ? L(`à ${time}`, `at ${time}`) : L(`le ${day} à ${time}`, `on ${day} at ${time}`);
    els.live.dataset.state = 'live';
    els.liveText.textContent = L(`Prix Steam relevés ${stamp}`, `Steam prices checked ${stamp}`);
    els.footTime.textContent = ` ${stamp}`;
  }

  /* ------------------------------------------------------------------ chargement */
  function showFailure(message) {
    els.live.dataset.state = 'error';
    els.liveText.textContent = L('Relevé impossible', 'Prices unavailable');
    els.failText.textContent = message;
    els.fail.hidden = false;
    els.grid.innerHTML = '';
    els.count.textContent = '';
    els.progress.hidden = true;
  }

  /* Nouveautés : les promos apparues depuis la dernière visite.
     Le navigateur garde deux listes de jeux : celle de la visite précédente (le repère) et celle de la visite en cours.
     Après quelques heures d'absence, la liste en cours devient le nouveau repère. */
  const SEEN_KEY = 'sous30:vus';
  const VISIT_GAP = 3 * 3600 * 1000;
  function markNew() {
    const ids = state.all.map(item => item.a), now = Date.now();
    let record = null;
    try { record = JSON.parse(localStorage.getItem(SEEN_KEY)); } catch { /* mémoire du navigateur indisponible */ }
    const valid = record && Array.isArray(record.base) && Array.isArray(record.cur);
    let base = ids, baseAt = now;                         // première visite : rien n'est « nouveau »
    if (valid && now - record.curAt > VISIT_GAP) { base = record.cur; baseAt = record.curAt; }
    else if (valid) { base = record.base; baseAt = record.baseAt; }
    try { localStorage.setItem(SEEN_KEY, JSON.stringify({ base, baseAt, cur: ids, curAt: now })); } catch { /* idem */ }

    const known = new Set(base);
    let count = 0;
    for (const item of state.all) { item.isNew = !known.has(item.a); if (item.isNew) count++; }
    state.newCount = count;
    if (!count) state.onlyNew = false;
    els.newChip.hidden = !count;
    els.newChip.setAttribute('aria-pressed', state.onlyNew);
    els.newCount.textContent = int(count);
    const since = new Date(baseAt).toLocaleString(LOCALE, { dateStyle: 'short', timeStyle: 'short' });
    els.newChip.title = L(`Promos apparues depuis ta dernière visite (${since})`, `Deals that appeared since your last visit (${since})`);
    return count;
  }

  function ingest(data) {
    // deals.json arrive après debut.json : même relevé, on ne garde que la suite ; relevé plus récent, on repart de zéro.
    if (data.reset || (state.version && data.v !== state.version)) { state.all = []; state.received = 0; }
    else if (data.done && state.stats) data.items = data.items.slice(state.received);
    const started = els.rail.querySelector('a');      // sélection déjà affichée depuis le fichier de démarrage
    state.version = data.v;
    const first = state.all.length === 0;
    const now = Date.now() / 1000;
    for (const item of data.items) {
      if (item.z && item.z <= now) continue;      // offre terminée depuis le relevé : on ne l'affiche plus
      state.all.push(adopt(item, state.all.length));
    }
    state.received += data.items.length;
    Object.assign(state, { total: data.total, done: data.done, updatedAt: data.updatedAt, stats: data.stats || null });
    if (!state.all.length) return;

    updateStats();
    updateLive();
    const fresh = state.done ? markNew() : 0;
    if (first) {
      buildChips();
      refresh({ snap: false });
    } else if (popOnly() && els.grid.querySelector('.card')) {
      applyFilters();          // les nouvelles offres s'ajoutent à la suite : les cartes affichées ne bougent pas
      syncUI();
      if (fresh || state.shown < BATCH) renderGrid({ quick: true, keep: true });
      else paintMore();
    } else {
      refresh({ quick: true, keep: true, snap: false });
    }
    if (state.done) {
      if (!first) buildChips();
    }
    if ((state.done || state.stats) && !started) {
      renderHot();
      renderTicker();
    }
    paintFavs();
  }

  let loading = false;
  async function load() {
    if (loading) return;
    if (location.protocol === 'file:') {
      showFailure('Ce site a besoin de son petit serveur local pour relever les prix. Lancer « demarrer.bat » (ou « python server.py »), puis ouvrir http://localhost:5173.');
      return;
    }
    loading = true;
    els.fail.hidden = true;
    const local = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
    let failures = 0;
    try {
      // En ligne : un petit fichier avec les jeux populaires affiche le site tout de suite, deals.json apporte la suite.
      if (!state.all.length) {
        try {
          const head = await fetch('debut.json', { cache: 'no-cache' });
          if (head.ok) {
            ingest(await head.json());
            await new Promise(resolve => requestAnimationFrame(() => setTimeout(resolve)));      // le temps d'afficher
          }
        } catch { /* sans lui, le catalogue complet suffit */ }
      }
      for (;;) {
        let data;
        try {
          // Adresse relative : le site fonctionne aussi dans un sous-dossier (GitHub Pages).
          const response = await fetch(`deals.json?from=${state.received}&v=${state.version}`, { cache: 'no-cache' });
          if (!response.ok) throw new Error(`HTTP ${response.status}`);
          data = await response.json();
        } catch (error) {
          if (++failures > 3) {
            if (!state.all.length) {
              showFailure(local
                ? 'Le serveur local ne répond pas. Vérifier qu’il est toujours lancé, puis réessayer.'
                : L('Les offres n’ont pas pu être chargées. Réessayer dans un instant.', 'The deals couldn’t be loaded. Try again in a moment.'));
            }
            return;
          }
          await sleep(1000 * failures);
          continue;
        }
        failures = 0;
        if (data.error && !data.loaded) {
          showFailure(L(`${data.error} Les offres reviendront dès que la boutique sera joignable.`,
            'Steam isn’t responding right now. Deals will be back as soon as the store is reachable.'));
          return;
        }
        ingest(data);
        if (data.done) return;
        await sleep(650);
      }
    } finally {
      loading = false;
    }
  }

  /* ------------------------------------------------------------------ comptes et favoris
     Le site n'a pas de serveur : chaque compte vit dans le navigateur du visiteur (localStorage)
     et n'existe que sur son appareil. Le mot de passe n'est jamais gardé tel quel : on ne conserve
     que son empreinte (PBKDF2), recalculée à chaque connexion. */
  const ACCOUNTS_KEY = 'sous30:comptes';
  const SESSION_KEY = 'sous30:session';
  const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  let authSignup = false;      // la fenêtre est-elle en mode « créer un compte » ?
  let authNew = false;         // … ou en mode « choisir un nouveau mot de passe » ?

  /* Comptes en ligne : actifs seulement si config.js contient l'adresse et la clé publique du projet Supabase.
     Sinon tout ce qui suit reste en sommeil et les comptes vivent dans le navigateur. */
  const CONFIG = window.SOUS30 || {};
  const ONLINE = Boolean(CONFIG.supabaseUrl && CONFIG.supabaseKey);
  const PROVIDERS = (CONFIG.providers || []).map(name => String(name).toLowerCase());
  const SUPABASE_JS = 'lib/supabase-2.119.0.js';      // rangé avec le site : aucun serveur tiers ne peut le modifier
  const HOME = location.origin + location.pathname;      // adresse où revenir après une connexion
  let cloud = null, cloudReady = null, favTimer = 0;

  function startCloud() {
    cloudReady = new Promise((resolve, reject) => {
      const script = document.createElement('script');
      script.src = SUPABASE_JS;
      script.onload = resolve;
      script.onerror = () => reject(new Error(L('Le service de comptes est injoignable. Réessaie dans un instant.', 'The account service can’t be reached. Try again in a moment.')));
      document.head.append(script);
    }).then(() => {
      cloud = window.supabase.createClient(CONFIG.supabaseUrl, CONFIG.supabaseKey);
      cloud.auth.onAuthStateChange((event, session) => {
        applyCloudUser(session ? session.user : null);
        if (event === 'PASSWORD_RECOVERY') openAuth('', true);     // retour depuis l'e-mail « mot de passe oublié »
      });
    });
    cloudReady.catch(() => {});
  }

  function applyCloudUser(user) {
    if (!user) {
      if (!account.id) return;
      const wasFiltered = state.onlyFavs;
      Object.assign(account, { id: '', name: '', favs: new Set(), targets: new Map(), alerts: false });
      paintAccount();
      if (wasFiltered) refresh({ snap: false });
      return;
    }
    const meta = user.user_metadata || {};
    const name = (meta.custom_claims && meta.custom_claims.global_name) || meta.full_name || meta.name
      || meta.user_name || (user.email || '').split('@')[0] || L('Mon compte', 'My account');
    // Même compte déjà chargé : on garde les favoris en mémoire, plus récents que ceux du serveur.
    const favs = account.id === user.id ? account.favs : new Set(Array.isArray(meta.favs) ? meta.favs : []);
    const targets = account.id === user.id ? account.targets : readTargets(meta.targets);
    const alerts = account.id === user.id ? account.alerts : meta.alerts === true;
    // Les alertes sont écrites dans la langue du site : on la range avec le compte si elle a changé.
    if (alerts && account.id !== user.id && meta.lang !== LANG && cloud) cloud.auth.updateUser({ data: { lang: LANG } });
    Object.assign(account, { id: user.id, name, favs, targets, alerts });
    paintAccount();
  }

  function cloudMessage(error) {
    const text = String((error && error.message) || '');
    if (/invalid login credentials/i.test(text)) return L('E-mail ou mot de passe incorrect.', 'Wrong email or password.');
    if (/already (been )?registered/i.test(text)) return L('Cet e-mail a déjà un compte. Connecte-toi.', 'This email already has an account. Sign in instead.');
    if (/email not confirmed/i.test(text)) return L('Ton e-mail n’est pas encore confirmé : clique sur le lien reçu par e-mail.', 'Your email isn’t confirmed yet: click the link we emailed you.');
    if ((error && error.status === 429) || /rate limit/i.test(text)) return L('Trop de demandes pour le moment. Réessaie dans quelques minutes.', 'Too many requests right now. Try again in a few minutes.');
    if (/should be different/i.test(text)) return L('Choisis un mot de passe différent de l’ancien.', 'Choose a password different from the old one.');
    return L(`Ça n’a pas marché : ${text || 'erreur inconnue'}.`, `That didn’t work: ${text || 'unknown error'}.`);
  }

  async function cloudSignUp(email, password) {
    const { data, error } = await cloud.auth.signUp({ email, password, options: { emailRedirectTo: HOME } });
    if (error) throw new Error(cloudMessage(error));
    // Supabase répond sans erreur pour un e-mail déjà inscrit, mais avec une liste d'identités vide.
    if (data.user && data.user.identities && data.user.identities.length === 0) throw new Error(L('Cet e-mail a déjà un compte. Connecte-toi.', 'This email already has an account. Sign in instead.'));
    if (!data.session) return 'confirm';      // un e-mail de confirmation vient d'être envoyé
    applyCloudUser(data.user);
    return 'ok';
  }

  async function cloudSignIn(email, password) {
    const { data, error } = await cloud.auth.signInWithPassword({ email, password });
    if (error) throw new Error(cloudMessage(error));
    applyCloudUser(data.user);
    return 'ok';
  }

  async function cloudNewPassword(password) {
    const { error } = await cloud.auth.updateUser({ password });
    if (error) throw new Error(cloudMessage(error));
    return 'ok';
  }
  const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
  const CHART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4v16h18"/><path d="M7 8h4v5h4v3h5"/></svg>';
  const SHARE = '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/></svg>';
  const USER_ICON ='<svg viewBox="0 0 24 24"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>';
  const account = { id: '', name: '', favs: new Set(), targets: new Map(), alerts: false };   // compte connecté (id vide : personne)
  let pendingFav = 0;                                      // jeu à mettre en favori une fois connecté
  let pendingTarget = null;                                // … et le prix demandé pour lui

  /* Prix cibles : { numéro du jeu : [prix en centimes, titre, heure de la demande] }, rangés avec les favoris du compte.
     Le titre sert à nommer le jeu dans la liste de souhaits quand il n'est plus en promo ;
     l'heure permet au robot d'écrire une fois si le jeu est déjà à ce prix (voir alertes.py). */
  const TARGET_MIN = 50, TARGET_MAX = MAX_PRICE * 100 - 1, TARGET_LIMIT = 50;
  function readTargets(raw) {
    const out = new Map();
    if (!raw || typeof raw !== 'object') return out;
    for (const [key, value] of Object.entries(raw).slice(0, TARGET_LIMIT)) {
      if (!Array.isArray(value) || !/^\d{1,9}$/.test(key)) continue;
      if (Number.isInteger(value[0]) && value[0] >= TARGET_MIN && value[0] <= TARGET_MAX) out.set(+key, { p: value[0], t: String(value[1] || '').slice(0, 40), s: Number.isInteger(value[2]) ? value[2] : 0 });
    }
    return out;
  }
  const packTargets = () => Object.fromEntries([...account.targets].map(([id, { p, t, s }]) => [id, [p, t, s]]));

  const vault = {
    all() {
      try {
        const data = JSON.parse(localStorage.getItem(ACCOUNTS_KEY));
        return data && typeof data === 'object' && !Array.isArray(data) ? data : {};
      } catch { return {}; }
    },
    save(all) {
      try { localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(all)); return true; } catch { return false; }
    },
    session() {
      try { return localStorage.getItem(SESSION_KEY) || ''; } catch { return ''; }
    },
    setSession(id) {
      try {
        if (id) localStorage.setItem(SESSION_KEY, id); else localStorage.removeItem(SESSION_KEY);
      } catch { /* stockage indisponible : la session ne sera simplement pas mémorisée */ }
    },
  };
  const slot = id => `u:${id}`;   // préfixe : aucun pseudo ne peut heurter une propriété interne des objets

  const toBase64 = buffer => btoa(String.fromCharCode(...new Uint8Array(buffer)));
  const fromBase64 = text => Uint8Array.from(atob(text), ch => ch.charCodeAt(0));
  async function fingerprint(password, salt) {
    const material = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
    return toBase64(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: 150000 }, material, 256));
  }

  async function signUp(email, password) {
    if (ONLINE) return cloudSignUp(email, password);
    const id = email.toLowerCase(), all = vault.all();
    if (all[slot(id)]) throw new Error(L('Cet e-mail a déjà un compte sur cet appareil. Connecte-toi.', 'This email already has an account on this device. Sign in instead.'));
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const name = email.split('@')[0];      // nom affiché : la partie avant le @
    all[slot(id)] = { name, salt: toBase64(salt), hash: await fingerprint(password, salt), favs: [], created: Date.now() };
    if (!vault.save(all)) throw new Error(L('Ce navigateur refuse d’enregistrer des données : impossible de créer un compte ici.', 'This browser refuses to store data: an account can’t be created here.'));
    openSession(id, all[slot(id)]);
  }

  async function signIn(name, password) {
    if (ONLINE) return cloudSignIn(name, password);
    const id = name.toLowerCase(), found = vault.all()[slot(id)];
    if (!found) throw new Error(L(`Aucun compte « ${name} » sur cet appareil. Les comptes ne sont pas partagés entre appareils : crée-le avec « Pas encore de compte ? ».`,
      `No “${name}” account on this device. Accounts aren’t shared between devices: create it with “No account yet?”.`));
    if (await fingerprint(password, fromBase64(found.salt)) !== found.hash) throw new Error(L('Mot de passe incorrect.', 'Wrong password.'));
    openSession(id, found);
  }

  function openSession(id, record) {
    Object.assign(account, { id, name: record.name, favs: new Set(record.favs || []) });
    vault.setSession(id);
    paintAccount();
  }

  function closeSession() {
    const wasFiltered = state.onlyFavs;
    Object.assign(account, { id: '', name: '', favs: new Set(), targets: new Map(), alerts: false });
    if (ONLINE && cloud) cloud.auth.signOut();
    else vault.setSession('');
    paintAccount();
    if (wasFiltered) refresh({ snap: false });
  }

  function restoreSession() {
    if (ONLINE) {              // la session en ligne arrive toute seule dès que le service a répondu
      startCloud();
      paintAccount();
      return;
    }
    const id = vault.session();
    const record = id && vault.all()[slot(id)];
    if (record) Object.assign(account, { id, name: record.name, favs: new Set(record.favs || []) });
    paintAccount();
  }

  function saveFavs() {
    if (ONLINE) {              // en ligne : les favoris sont rangés avec le compte, après une courte pause
      clearTimeout(favTimer);
      favTimer = setTimeout(() => { if (cloud && account.id) cloud.auth.updateUser({ data: { favs: [...account.favs], targets: packTargets() } }); }, 700);
      return;
    }
    const all = vault.all();
    if (!all[slot(account.id)]) return;
    all[slot(account.id)].favs = [...account.favs];
    vault.save(all);
  }

  // Alertes : un e-mail quand un favori revient en promo. Rien n'est envoyé sans ce réglage.
  async function toggleAlerts() {
    if (!cloud || !account.id) return;
    const wanted = !account.alerts;
    account.alerts = wanted;
    paintAccount();
    const { error } = await cloud.auth.updateUser({ data: { alerts: wanted, lang: LANG } });
    if (error) {
      account.alerts = !wanted;
      paintAccount();
      return toast(L('Le réglage n’a pas pu être enregistré. Réessaie dans un instant.', 'The setting couldn’t be saved. Try again in a moment.'));
    }
    toast(wanted ? L('C’est noté : tu recevras un e-mail quand un favori revient en promo ou atteint ton prix.', 'Got it: you’ll get an email when a favourite is back on sale or reaches your price.')
      : L('Alertes par e-mail arrêtées.', 'Email alerts turned off.'));
  }

  function favLabel(title, on) {
    return on ? L(`Retirer ${title} des favoris`, `Remove ${title} from favourites`) : L(`Ajouter ${title} aux favoris`, `Add ${title} to favourites`);
  }

  // Met à jour les cœurs affichés et le nombre de favoris actuellement en promo.
  function paintFavs() {
    const onSale = account.favs.size ? state.all.reduce((n, item) => n + (account.favs.has(item.a) ? 1 : 0), 0) : 0;
    els.favCount.textContent = onSale;
    els.menuFavCount.textContent = onSale;
    els.menuWishCount.textContent = account.favs.size;
    paintFicheFav();
    paintWishes();
    for (const button of $$('.card__fav', els.grid)) {
      const on = account.favs.has(+button.dataset.fav);
      button.setAttribute('aria-pressed', on);
      button.setAttribute('aria-label', favLabel(button.previousElementSibling.title, on));
    }
  }

  function paintAccount() {
    const on = Boolean(account.id);
    els.accountLabel.textContent = on ? account.name : L('Connexion', 'Sign in');
    if (on) els.accountAvatar.textContent = Array.from(account.name)[0].toUpperCase();
    else els.accountAvatar.innerHTML = USER_ICON;
    els.accountBtn.setAttribute('aria-label', on ? L(`Compte de ${account.name} : ouvrir le menu`, `${account.name}’s account: open the menu`) : L('Se connecter ou créer un compte', 'Sign in or create an account'));
    els.menuName.textContent = account.name;
    els.menuDelete.hidden = ONLINE;      // un compte en ligne ne peut pas être supprimé depuis le site
    els.menuAlerts.hidden = !ONLINE;     // les alertes partent par e-mail : il faut un compte en ligne
    els.menuAlerts.setAttribute('aria-pressed', account.alerts);
    els.menuAlerts.lastElementChild.textContent = account.alerts ? L('Oui', 'Yes') : L('Non', 'No');
    els.favChip.hidden = !on;
    if (!on) { state.onlyFavs = false; els.favChip.setAttribute('aria-pressed', 'false'); }
    paintFavs();
  }

  function toggleFav(appid, button) {
    if (!account.id) {
      pendingFav = appid;
      openAuth(L('Connecte-toi pour garder ce jeu dans tes favoris.', 'Sign in to keep this game in your favourites.'));
      return;
    }
    const on = !account.favs.has(appid);
    account.favs[on ? 'add' : 'delete'](appid);
    if (!on) account.targets.delete(appid);
    saveFavs();
    paintFavs();
    if (on) {
      button.classList.add('is-pop');
      button.addEventListener('animationend', () => button.classList.remove('is-pop'), { once: true });
    } else if (state.onlyFavs) {
      refresh({ quick: true, keep: true, snap: false });
    }
  }

  /* ------------------------------------------------------------------ prix cible et liste de souhaits
     Le même petit formulaire sert dans la fiche d'un jeu et dans la liste de souhaits. */
  const gameById = id => state.all.find(entry => entry.a === id);

  function wishFormHTML(id) {
    const item = gameById(id), title = item ? item.t : (account.targets.get(id) || {}).t || '';
    const example = item ? Math.max(1, Math.floor(item.f * .75 / 100)) : 5;
    return `<form class="wish" data-wish="${id}" novalidate><label><span>${L('Me prévenir à', 'Alert me at')}</span>`
      + `<input type="text" inputmode="decimal" autocomplete="off" maxlength="5" placeholder="${L('ex.', 'e.g.')} ${example}" aria-label="${L('Prix demandé en euros pour', 'Target price in euros for')} ${esc(title)}"><span>€</span></label>`
      + `<button type="submit" class="wish__ok"></button><button type="button" class="wish__off" data-untarget="${id}">${L('Retirer le prix', 'Remove price')}</button>`
      + '<p role="status"></p></form>';
  }

  // Met les formulaires à jour, sans effacer ce que la personne est en train d'écrire.
  function paintWishes() {
    for (const form of $$('[data-wish]')) {
      const target = account.targets.get(+form.dataset.wish);
      const key = `${target ? target.p : 0}|${account.alerts}|${Boolean(account.id)}`;
      if (form.dataset.key === key) continue;
      form.dataset.key = key;
      if (target) $('input', form).value = (target.p / 100).toFixed(target.p % 100 ? 2 : 0).replace('.', L(',', '.'));
      else if (form.dataset.had) $('input', form).value = '';
      form.dataset.had = target ? '1' : '';
      $('.wish__ok', form).textContent = target ? L('Changer', 'Change') : L('Me prévenir', 'Alert me');
      $('.wish__off', form).hidden = !target;
      wishSay(form, !account.id ? L('Par e-mail. Il faut un compte.', 'By email. You need an account.')
        : target && account.alerts ? L(`Tu recevras un e-mail à ${eur(target.p)} ou moins.`, `You’ll get an email at ${eur(target.p)} or less.`)
          : target ? L('Tes alertes par e-mail sont coupées. Clique sur « Changer » pour les remettre.', 'Your email alerts are off. Click “Change” to turn them back on.')
            : account.alerts ? L('Par e-mail, quand le jeu arrive à ce prix.', 'By email, when the game reaches this price.')
              : L('Par e-mail. Ça active aussi les alertes de tous tes favoris.', 'By email. This also turns on alerts for all your favourites.'));
    }
  }

  function wishSay(form, message, bad = false) {
    const line = $('p', form);
    line.textContent = message;
    line.classList.toggle('is-bad', bad);
  }

  function submitWish(form) {
    const id = +form.dataset.wish, text = $('input', form).value.trim();
    const cents = /^\d{1,2}([.,]\d{1,2})?$/.test(text) ? Math.round(parseFloat(text.replace(',', '.')) * 100) : 0;
    if (cents < TARGET_MIN || cents > TARGET_MAX) {
      $('input', form).focus();
      return wishSay(form, L('Écris un prix entre 0,50 et 29,99.', 'Type a price between 0.50 and 29.99.'), true);
    }
    if (!account.id) {
      openAuth(L('Connecte-toi pour être prévenu à ce prix.', 'Sign in to be alerted at this price.'));
      pendingTarget = { id, cents };
      return;
    }
    saveTarget(id, cents);
  }

  async function saveTarget(id, cents) {
    const item = gameById(id), old = account.targets.get(id);
    const tell = (message, bad) => {
      const forms = $$(`[data-wish="${id}"]`);
      if (forms.length) forms.forEach(form => wishSay(form, message, bad)); else toast(message);
    };
    if (!old && account.targets.size >= TARGET_LIMIT) {
      return tell(L(`Tu as déjà ${TARGET_LIMIT} prix cibles. Retires-en un d’abord.`, `You already have ${TARGET_LIMIT} target prices. Remove one first.`), true);
    }
    const before = { favs: new Set(account.favs), targets: new Map(account.targets), alerts: account.alerts }, owner = account.id;
    account.favs.add(id);
    account.targets.set(id, { p: cents, t: (item ? item.t : old ? old.t : '').slice(0, 40), s: Math.floor(Date.now() / 1000) });
    account.alerts = true;             // demander un prix, c'est demander l'e-mail : le formulaire le dit avant le clic
    clearTimeout(favTimer);
    paintAccount();
    const { error } = await cloud.auth.updateUser({ data: { favs: [...account.favs], targets: packTargets(), alerts: true, lang: LANG } });
    if (account.id !== owner) return;
    if (error) {
      Object.assign(account, before);
      paintAccount();
      return tell(L('Le prix n’a pas pu être enregistré. Réessaie dans un instant.', 'The price couldn’t be saved. Try again in a moment.'), true);
    }
    tell(item && item.f <= cents
      ? L(`Il est déjà à ${eur(item.f)} ! Tu recevras un e-mail d’ici 30 minutes environ.`, `It’s already ${eur(item.f)}! You’ll get an email within about 30 minutes.`)
      : L(`C’est noté : tu recevras un e-mail à ${eur(cents)} ou moins.`, `Got it: you’ll get an email at ${eur(cents)} or less.`));
  }

  // La liste : les jeux en promo d'abord, puis ceux qui n'y sont plus mais dont on connaît le nom.
  function renderWishes() {
    const rows = [], away = [];
    let unnamed = 0;
    for (const id of account.favs) {
      const item = gameById(id), target = account.targets.get(id);
      if (item) rows.push({ id, title: item.t, item, hit: target && item.f <= target.p });
      else if (target && target.t) away.push({ id, title: target.t });
      else unnamed++;
    }
    rows.sort((a, b) => Boolean(b.hit) - Boolean(a.hit) || a.title.localeCompare(b.title));
    els.wishList.innerHTML = [...rows, ...away].map(({ id, title, item, hit }) => `<li><div class="wishes__row">`
      + `<a href="${esc(item ? storeURL(item) : `${STORE}app/${id}/`)}" target="_blank" rel="noopener">${esc(title)}</a>`
      + `<span class="wishes__price${hit ? ' is-hit' : ''}">${item ? `${eur(item.f)} <small>${pct(item.d)}</small>` : L('hors promo', 'not on sale')}</span>`
      + `<button type="button" class="wishes__del" data-unwish="${id}" title="${L('Retirer de la liste', 'Remove from the list')}" aria-label="${L('Retirer de la liste :', 'Remove from the list:')} ${esc(title)}">×</button></div>`
      + `${ONLINE ? wishFormHTML(id) : ''}</li>`).join('')
      + (unnamed ? `<li class="wishes__more">${L(`${unnamed} autre${unnamed > 1 ? 's' : ''} favori${unnamed > 1 ? 's' : ''} hors promo en ce moment.`, `${unnamed} more favourite${unnamed > 1 ? 's' : ''} not on sale right now.`)}</li>` : '')
      + (account.favs.size ? '' : `<li class="wishes__more">${L('Ta liste est vide. Ouvre un jeu et écris ton prix, ou touche son cœur.', 'Your list is empty. Open a game and type your price, or tap its heart.')}</li>`);
    paintWishes();
  }

  function bindWishes() {
    els.menuWish.addEventListener('click', () => { els.menu.hidePopover(); renderWishes(); els.wishes.showModal(); });
    $('#wishClose').addEventListener('click', () => els.wishes.close());
    els.wishes.addEventListener('click', e => {
      const gone = e.target.closest('[data-unwish]');
      if (gone) { toggleFav(+gone.dataset.unwish, gone); renderWishes(); $('#wishClose').focus(); return; }
      if (e.target !== els.wishes) return;         // clic à côté de la fenêtre : on la ferme
      const box = els.wishes.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) els.wishes.close();
    });
    document.addEventListener('submit', e => {
      const form = e.target.closest('[data-wish]');
      if (form) { e.preventDefault(); submitWish(form); }
    });
    document.addEventListener('click', e => {
      const off = e.target.closest('[data-untarget]');
      if (!off) return;
      account.targets.delete(+off.dataset.untarget);
      $('input', off.form).focus();
      saveFavs();
      paintWishes();
    });
  }

  /* ------------------------------------------------------------------ menu des jeux
     Tous les jeux en promo, les plus populaires d'abord, avec une recherche. La liste se remplit
     par paquets pendant qu'on la fait défiler. Un clic ouvre la fiche du jeu dans la grille. */
  const GAMES_STEP = 60;
  const games = { sorted: null, size: -1, list: [], shown: 0 };

  function gamesSource() {
    if (games.size !== state.all.length) {
      games.sorted = [...state.all].sort((a, b) => (b.n || 0) - (a.n || 0) || a.t.localeCompare(b.t));
      games.size = state.all.length;
    }
    return games.sorted;
  }

  function moreGames() {
    const next = games.list.slice(games.shown, games.shown + GAMES_STEP);
    els.gamesList.insertAdjacentHTML('beforeend', next.map(item =>
      `<li><button type="button" data-go="${item.a}"><span>${esc(item.t)}</span><small>${item.f ? eur(item.f) : L('Gratuit', 'Free')}</small></button></li>`).join(''));
    games.shown += next.length;
  }

  function paintGames() {
    const words = fold(els.gamesQ.value.trim()).split(/\s+/).filter(Boolean);
    const all = gamesSource();
    games.list = words.length ? all.filter(item => words.every(word => item.q.includes(word))) : all;
    games.shown = 0;
    els.gamesList.innerHTML = '';
    els.gamesList.scrollTop = 0;
    moreGames();
    const count = games.list.length;
    els.gamesHint.textContent = !state.all.length ? L('Chargement des jeux…', 'Loading games…')
      : !count ? L('Aucun jeu en promo ne correspond.', 'No game on sale matches.')
      : words.length ? L(`${int(count)} jeu${count > 1 ? 'x' : ''} trouvé${count > 1 ? 's' : ''}`, `${int(count)} game${count > 1 ? 's' : ''} found`)
      : L(`${int(count)} jeux en promo, les plus populaires d’abord`, `${int(count)} games on sale, most popular first`)
        + (state.done ? '' : L(' (chargement en cours)', ' (still loading)'));
  }

  // Ouvre la fiche d'un jeu : les filtres sont remis à zéro, la recherche prend son nom et il passe en tête.
  function goToGame(appid) {
    const item = state.all.find(entry => entry.a === appid);
    if (!item) return;
    Object.assign(state, { q: item.t, minPrice: 0, maxPrice: MAX_PRICE, minDisc: 0, minRev: 0, minVotes: 0, onlyFavs: false, onlyNew: false });
    state.plats.clear();
    state.modes.clear();
    state.genres.clear();
    els.q.value = item.t;
    els.price.value = MAX_PRICE;
    els.priceMin.value = 0;
    els.disc.value = 0;
    $('#rev0').checked = true;
    $$('.chip[aria-pressed="true"]', els.deals).forEach(chip => chip.setAttribute('aria-pressed', 'false'));
    els.favChip.setAttribute('aria-pressed', 'false');
    paintDials();
    applyFilters();
    const at = state.view.indexOf(item);
    if (at !== 0) { if (at > 0) state.view.splice(at, 1); state.view.unshift(item); }
    renderGrid({ quick: true });
    syncUI();
    writeURL();
    const link = $(`[data-open="${appid}"]`, els.grid);
    if (!link) return;
    link.closest('.card').scrollIntoView({ behavior: 'instant', block: 'center' });
    openFiche(appid, link);
  }

  function bindTicker() {
    els.ticker.addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (go) goToGame(+go.dataset.go);
    });
  }

  function bindGames() {
    const narrow = matchMedia('(max-width: 560px)');
    els.games.addEventListener('beforetoggle', e => {
      if (e.newState !== 'open') return;
      if (!narrow.matches) {
        const box = els.gamesBtn.getBoundingClientRect();
        els.games.style.top = `${Math.round(box.bottom + 8)}px`;
        els.games.style.left = `${Math.round(box.left)}px`;
      } else els.games.style.top = els.games.style.left = '';
      paintGames();
    });
    els.games.addEventListener('toggle', e => {
      const open = e.newState === 'open';
      els.gamesBtn.setAttribute('aria-expanded', open);
      if (open && matchMedia('(hover: hover)').matches) els.gamesQ.focus();
    });
    els.gamesQ.addEventListener('input', debounce(paintGames, 120));
    els.gamesList.addEventListener('scroll', () => {
      const list = els.gamesList;
      if (games.shown < games.list.length && list.scrollTop + list.clientHeight > list.scrollHeight - 300) moreGames();
    }, { passive: true });
    els.games.addEventListener('click', e => {
      const go = e.target.closest('[data-go]');
      if (!go) return;
      els.games.hidePopover();
      goToGame(+go.dataset.go);
    });
    // Flèches du clavier : de la recherche à la liste, puis d'un jeu à l'autre.
    els.games.addEventListener('keydown', e => {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      const buttons = $$('[data-go]', els.gamesList);
      if (!buttons.length) return;
      const at = buttons.indexOf(document.activeElement);
      e.preventDefault();
      if (e.key === 'ArrowDown') {
        if (at === buttons.length - 2 && games.shown < games.list.length) moreGames();
        (at < 0 ? buttons[0] : $$('[data-go]', els.gamesList)[at + 1] || buttons[at]).focus();
      } else if (at <= 0) els.gamesQ.focus();
      else buttons[at - 1].focus();
    });
  }

  /* ------------------------------------------------------------------ « Nous contacter »
     Le message est rangé chez Supabase (une table où l'on peut seulement écrire) ;
     le robot de publication l'envoie ensuite par e-mail à l'équipe (contact.py). */
  function bindContact() {
    const form = $('#contactForm'), say = $('#contactSay'), send = $('#contactSend');
    let openedAt = 0;
    const tell = (text, info = false) => { say.className = info ? 'auth__error is-info' : 'auth__error'; say.textContent = text; };
    const open = () => { tell(''); openedAt = Date.now(); els.contact.showModal(); };
    $('#contactBtn').addEventListener('click', open);
    $('#contactClose').addEventListener('click', () => els.contact.close());
    els.contact.addEventListener('click', e => {
      if (e.target !== els.contact) return;           // clic à côté de la fenêtre : on la ferme
      const box = els.contact.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) els.contact.close();
    });
    if (location.hash === '#contact') {               // lien « Nous contacter » des autres pages
      history.replaceState(null, '', location.pathname + location.search);
      open();
    }
    const sent = () => { form.reset(); tell(L('Message envoyé ! On te répond par e-mail dès que possible.', 'Message sent! We’ll reply by email as soon as we can.'), true); };
    form.addEventListener('submit', async e => {
      e.preventDefault();
      const name = $('#cName').value.trim(), email = $('#cEmail').value.trim();
      const topic = $('#cTopic').value, message = $('#cMsg').value.trim();
      if (!name) return tell(L('Indique ton nom ou ton pseudo.', 'Enter your name or nickname.'));
      if (email.length > 120 || !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return tell(L('Cette adresse e-mail ne semble pas valide.', 'This email address doesn’t look valid.'));
      if (!topic) return tell(L('Choisis le sujet de ta demande.', 'Choose what your message is about.'));
      if (message.length < 10) return tell(L('Ton message est un peu court : 10 caractères minimum.', 'Your message is a bit short: 10 characters minimum.'));
      if ($('#cTrap').value || Date.now() - openedAt < 2500) return sent();    // rempli par un robot : rien ne part
      if (!ONLINE) return tell(L('Le formulaire est indisponible. Écris-nous à contact.sous30@gmail.com.', 'The form is unavailable. Write to us at contact.sous30@gmail.com.'));
      send.disabled = true;
      tell(L('Envoi…', 'Sending…'), true);
      try {
        if (!cloudReady) startCloud();
        await cloudReady;
        const { error } = await cloud.from('contact_messages').insert({ name, email, topic, message, lang: EN ? 'en' : 'fr' });
        if (error) throw error;
        sent();
      } catch (error) {
        tell(/trop de messages/.test(error && error.message || '')
          ? L('Trop de messages en peu de temps. Réessaie dans une heure.', 'Too many messages in a short time. Try again in an hour.')
          : L('L’envoi n’a pas marché. Réessaie dans un instant, ou écris-nous à contact.sous30@gmail.com.', 'Sending failed. Try again in a moment, or write to us at contact.sous30@gmail.com.'));
      } finally {
        send.disabled = false;
      }
    });
  }

  function showFavs(on) {
    state.onlyFavs = on;
    els.favChip.setAttribute('aria-pressed', on);
    refresh({ snap: false });
    if (on) els.deals.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'start' });
  }

  let toastTimer = 0;
  function toast(message) {
    els.toast.textContent = message;
    els.toast.classList.add('is-on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('is-on'), 3400);
  }

  // Message sous les champs : une erreur (rouge) ou une simple information (gris clair).
  function authSay(message, info = false) {
    els.authError.textContent = message;
    els.authError.classList.toggle('is-info', info);
  }

  // renew : choix d'un nouveau mot de passe, après le lien reçu par e-mail (comptes en ligne seulement)
  function setAuthMode(signup, renew = false) {
    authSignup = signup;
    authNew = renew;
    els.auth.classList.toggle('auth--new', renew);
    els.authTitle.textContent = renew ? L('Nouveau mot de passe', 'New password') : signup ? L('Inscription', 'Sign up') : L('Connexion', 'Sign in');
    els.authSubmit.textContent = renew ? L('Enregistrer', 'Save') : signup ? L('Créer mon compte', 'Create my account') : L('Se connecter', 'Sign in');
    els.authSwitch.textContent = signup ? L('Déjà un compte ?', 'Already have an account?') : L('Pas encore de compte ?', 'No account yet?');
    els.authLost.hidden = signup;
    els.authConfirmRow.hidden = !(signup || renew);
    els.authPass.autocomplete = signup || renew ? 'new-password' : 'current-password';
    authSay('');
  }

  function showPassword(show) {
    els.authPass.type = els.authPass2.type = show ? 'text' : 'password';
    els.authPeek.setAttribute('aria-pressed', show);
    els.authPeek.setAttribute('aria-label', show ? L('Cacher le mot de passe', 'Hide password') : L('Afficher le mot de passe', 'Show password'));
  }

  function openAuth(hint, renew = false) {
    if (els.auth.open) return;
    els.authForm.reset();
    showPassword(false);
    // Comptes locaux : s'il n'y en a aucun sur cet appareil, on propose directement l'inscription.
    setAuthMode(!renew && !ONLINE && Object.keys(vault.all()).length === 0, renew);
    els.authHint.textContent = hint || '';
    els.authHint.hidden = !hint;
    els.auth.showModal();
    els.authName.focus();
  }

  /* ------------------------------------------------------------------ historique des prix
     historique/N.json (N = numéro du jeu modulo 256) contient une ligne par changement :
     [jour depuis 1970, prix en centimes (0 = hors promo), prix normal]. Voir historique.py. */
  const dayDate = day => new Date(day * 864e5);
  const dayText = (day, opts = { day: 'numeric', month: 'long', year: 'numeric' }) => dayDate(day).toLocaleDateString(LOCALE, { ...opts, timeZone: 'UTC' });

  async function loadHistory(item, box) {
    let html = `<p class="histo__note">${L('L’historique de ce jeu n’est pas disponible pour le moment.', 'This game’s history isn’t available right now.')}</p>`;
    try {
      const response = await fetch(`historique/${item.a % 256}.json`, { cache: 'no-cache' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const rows = (await response.json()).jeux[item.a];
      if (rows) html = historyHTML(rows);
    } catch { /* réseau coupé ou fichier absent : message ci-dessus */ }
    if (box.isConnected) box.innerHTML = html;       // un autre jeu a pu être ouvert entre-temps
  }

  function historyHTML(rows) {
    const today = Math.floor(Date.now() / 864e5), start = rows[0][0];
    const sales = rows.filter(row => row[1]);
    const best = sales.reduce((a, b) => (b[1] < a[1] ? b : a));
    const short = { day: 'numeric', month: 'short', year: 'numeric' };
    const stat = (label, value, extra) => `<div><dt>${label}</dt><dd>${value}</dd><small>${extra}</small></div>`;
    const stats = `<dl class="histo__stats">${stat(L('Plus bas relevé', 'Lowest recorded'), eur(best[1]), L(`le ${dayText(best[0], short)}`, `on ${dayText(best[0], short)}`))}`
      + `${stat(L('Suivi depuis', 'Tracked since'), dayText(start, { day: 'numeric', month: 'short' }), dayText(start, { year: 'numeric' }))}</dl>`;
    if (rows.length < 2) {
      return `${stats}<p class="histo__first">${L('Le prix n’a pas encore changé. La courbe apparaîtra au prochain changement.', 'The price hasn’t changed yet. The chart will appear at the next change.')}</p>`;
    }
    const list = [...rows].reverse().map(([day, price, normal]) => `<li><span>${dayText(day)}</span>${price
      ? `<b>${eur(price)}</b><em>${pct((1 - price / normal) * 100)}</em>`
      : `<i>${L('fin de la promo', 'sale ended')}</i>`}</li>`).join('');
    return `${stats}${historyChart(rows, today)}<ul class="histo__list">${list}</ul><p class="histo__note">${L('Seules les promos à moins de 30 € sont suivies.', 'Only deals under €30 are tracked.')}</p>`;
  }

  // Courbe en marches : un prix reste valable jusqu'au changement suivant. Hors promo : trait pointillé au prix normal.
  function historyChart(rows, today) {
    const W = 440, H = 170, left = 46, right = 10, top = 12, bottom = 24;
    const first = rows[0][0], span = Math.max(1, today + 1 - first);
    const max = Math.max(...rows.map(row => Math.max(row[1], row[2]))) * 1.06;
    const x = day => left + (day - first) / span * (W - left - right);
    const y = cents => top + (1 - cents / max) * (H - top - bottom);
    let steps = '', dots = '', previous = null;
    rows.forEach(([day, price, normal], i) => {
      const end = i + 1 < rows.length ? rows[i + 1][0] : today + 1;
      const level = y(price || normal);
      if (previous !== null) steps += `<path class="histo__rise" d="M${x(day).toFixed(1)} ${previous.toFixed(1)}V${level.toFixed(1)}"/>`;
      steps += `<path class="${price ? 'histo__line' : 'histo__off'}" d="M${x(day).toFixed(1)} ${level.toFixed(1)}H${x(end).toFixed(1)}"/>`;
      dots += `<circle cx="${x(day).toFixed(1)}" cy="${level.toFixed(1)}" r="4" class="${price ? '' : 'is-off'}"><title>${dayText(day)} : ${price ? eur(price) : L('hors promo', 'off sale')}</title></circle>`;
      previous = level;
    });
    const ticks = [0, max / 2.12, max / 1.06].map(value => `<path class="histo__grid" d="M${left} ${y(value).toFixed(1)}H${W - right}"/><text x="${left - 8}" y="${(y(value) + 3.5).toFixed(1)}" text-anchor="end">${L(`${Math.round(value / 100)}\u00a0€`, `€${Math.round(value / 100)}`)}</text>`).join('');
    const short = { day: 'numeric', month: 'short' };
    return `<svg class="histo__chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${L('Évolution du prix', 'Price over time')}">${ticks}${steps}${dots}`
      + `<text x="${left}" y="${H - 5}">${dayText(first, short)}</text><text x="${W - right}" y="${H - 5}" text-anchor="end">${L('aujourd’hui', 'today')}</text></svg>`;
  }

  /* ------------------------------------------------------------------ fiche d'un jeu
     Un seul panneau pour tout le site : il se glisse sous la rangée du jeu cliqué. */
  const fiche = { box: null, id: 0, from: '', link: null };
  const MODES = { s: ['Solo', 'Solo'], m: ['Multijoueur', 'Multiplayer'], c: ['Coop', 'Co-op'] };
  const SYSTEMS = { w: 'Windows', m: 'macOS', l: 'Linux', d: 'Steam Deck' };

  function ficheHTML(item) {
    const grade = EN ? REVIEW_EN[String(item.l).toLowerCase()] || item.l : cap(item.l);
    const left = timeLeft(item);
    const row = (label, value) => (value ? `<div><dt>${label}</dt><dd>${value}</dd></div>` : '');
    const names = (letters, map) => [...(letters || '')].map(key => map[key]).filter(Boolean);
    const genres = item.g.map(id => GENRES.get(id)).filter(Boolean);
    const end = item.z ? new Date(item.z * 1000).toLocaleString(LOCALE, { day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit' }) : '';
    return `<button type="button" class="fiche__close" data-close aria-label="${L('Fermer la fiche', 'Close details')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>`
      + `<div class="fiche__art">${artImg(item)}</div>`
      + `<div class="fiche__main"><h3>${esc(item.t)}</h3>`
      + `<p class="fiche__price"><span class="fiche__pct">${pct(item.d)}</span><b>${item.f ? eur(item.f) : L('Gratuit', 'Free')}</b><s>${eur(item.o)}</s><em>${L('tu économises', 'you save')} ${eur(item.e)}</em></p>`
      + `<div class="fiche__acts"><a class="btn" href="${esc(storeURL(item))}" target="_blank" rel="noopener">${L('Voir sur Steam', 'View on Steam')}</a>`
      + `<button type="button" class="fiche__act fiche__fav" data-fav="${item.a}">${HEART}<span></span></button>`
      + `<button type="button" class="fiche__act" data-share="${item.a}">${SHARE}<span>${L('Partager', 'Share')}</span></button></div>${ONLINE ? wishFormHTML(item.a) : ''}`
      + `<dl class="fiche__facts">${row(L('Avis', 'Reviews'), item.c ? `${esc(grade)} · ${item.s}${L(' %', '%')} ${L('sur', 'of')} ${int(item.n)}` : L('Pas encore assez d’avis', 'Not enough reviews yet'))}`
      + row(L('Fin de la promo', 'Sale ends'), left && `${end} (${left.text})`)
      + row(L('Sortie', 'Released'), item.y > 0 && dayText(item.y))
      + row(L('Genres', 'Genres'), genres.join(', '))
      + row(L('Se joue en', 'Play modes'), names(item.m, MODES).map(pair => L(...pair)).join(', '))
      + row(L('Compatible', 'Runs on'), names(item.p, SYSTEMS).join(', ')) + '</dl></div>'
      + `<div class="fiche__histo histo"><h4>${L('Historique des prix', 'Price history')}</h4><div data-histo aria-live="polite"><p class="histo__note">${L('Chargement…', 'Loading…')}</p></div></div>`;
  }

  // Sous la dernière carte de la même rangée, ou sous le carrousel s'il est replié.
  function placeFiche() {
    const { box, link } = fiche;
    box.remove();
    const cell = link.closest('.card') || link;
    if (fiche.from === 'rail' && !els.rail.classList.contains('is-open')) els.rail.after(box);
    else {
      let last = cell;
      while (last.nextElementSibling && Math.abs(last.nextElementSibling.offsetTop - cell.offsetTop) < 4) last = last.nextElementSibling;
      last.after(box);
    }
    cell.classList.add('is-open');
    link.setAttribute('aria-expanded', 'true');
  }

  function openFiche(appid, link) {
    const item = state.all.find(entry => entry.a === appid);
    if (!item) return;
    closeFiche();
    const box = document.createElement('section');
    box.className = 'fiche';
    box.tabIndex = -1;
    box.setAttribute('aria-label', item.t);
    box.style.setProperty('--heat', heat(item.d).c);
    box.style.setProperty('--ink-on', heat(item.d).ink);
    box.innerHTML = ficheHTML(item);
    Object.assign(fiche, { box, id: appid, from: els.rail.contains(link) ? 'rail' : 'grid', link });
    placeFiche();
    paintFicheFav();
    paintWishes();
    box.focus({ preventScroll: true });
    box.scrollIntoView({ behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'nearest' });
    loadHistory(item, $('[data-histo]', box));
  }

  function closeFiche({ focus = false } = {}) {
    if (!fiche.from) return;
    const { box, link } = fiche;
    box.remove();
    (link.closest('.card') || link).classList.remove('is-open');
    link.setAttribute('aria-expanded', 'false');
    Object.assign(fiche, { box: null, id: 0, from: '', link: null });
    if (focus && link.isConnected) link.focus({ preventScroll: true });
  }

  function paintFicheFav() {
    const button = fiche.box && $('.fiche__fav', fiche.box);
    if (!button) return;
    const on = account.favs.has(fiche.id);
    button.setAttribute('aria-pressed', on);
    $('span', button).textContent = on ? L('Dans tes favoris', 'In your favourites') : L('Ajouter aux favoris', 'Add to favourites');
  }

  function bindFiche() {
    document.addEventListener('click', e => {
      if (fiche.box && fiche.box.contains(e.target)) {
        const fav = e.target.closest('[data-fav]'), shared = e.target.closest('[data-share]');
        if (e.target.closest('[data-close]')) closeFiche({ focus: true });
        else if (fav) toggleFav(+fav.dataset.fav, fav);
        else if (shared) shareGame(+shared.dataset.share);
        return;
      }
      const link = e.target.closest('[data-open]');
      if (!link || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;     // nouvel onglet demandé : lien Steam normal
      e.preventDefault();
      if (fiche.link === link) closeFiche({ focus: true }); else openFiche(+link.dataset.open, link);
    });
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && fiche.from && els.sortMenu.hidden && !els.auth.open && !els.wishes.open && !els.contact.open && !els.games.matches(':popover-open') && e.target !== els.q) closeFiche({ focus: true });
    });
  }

  function bindAccount() {
    els.accountBtn.addEventListener('click', () => { if (account.id) els.menu.togglePopover(); else openAuth(); });
    els.menuFavs.addEventListener('click', () => { els.menu.hidePopover(); showFavs(true); });
    els.menuLogout.addEventListener('click', () => {
      const name = account.name;
      els.menu.hidePopover();
      closeSession();
      toast(L(`À bientôt, ${name} !`, `See you soon, ${name}!`));
    });
    els.menuDelete.addEventListener('click', () => {
      if (!els.menuDelete.dataset.armed) {          // premier clic : on demande confirmation
        els.menuDelete.dataset.armed = '1';
        els.menuDelete.textContent = L('Confirmer la suppression', 'Confirm deletion');
        return;
      }
      const all = vault.all();
      delete all[slot(account.id)];
      vault.save(all);
      els.menu.hidePopover();
      closeSession();
      toast(L('Compte supprimé de cet appareil.', 'Account removed from this device.'));
    });
    els.menu.addEventListener('toggle', () => {
      delete els.menuDelete.dataset.armed;
      els.menuDelete.textContent = L('Supprimer ce compte', 'Delete this account');
    });
    els.favChip.addEventListener('click', () => showFavs(!state.onlyFavs));
    els.menuAlerts.addEventListener('click', toggleAlerts);

    els.grid.addEventListener('click', e => {
      const button = e.target.closest('.card__fav');
      if (button) return toggleFav(+button.dataset.fav, button);
      const shareButton = e.target.closest('.card__share');
      if (shareButton) return shareGame(+shareButton.dataset.share);
      const histButton = e.target.closest('.card__hist');
      if (histButton) openFiche(+histButton.dataset.hist, $('[data-open]', histButton.closest('.card')));
    });

    els.authSwitch.addEventListener('click', () => { setAuthMode(!authSignup); els.authName.focus(); });
    if (ONLINE) els.authNote.textContent = L('Ton compte et tes favoris sont enregistrés en ligne : tu les retrouves sur tous tes appareils.',
      'Your account and favourites are stored online: you’ll find them on all your devices.');

    els.authLost.addEventListener('click', async () => {
      if (!ONLINE) {     // sans serveur, impossible d'envoyer un e-mail de récupération : on le dit clairement
        return authSay(L('Ton compte est enregistré sur cet appareil : son mot de passe ne peut pas être retrouvé. Tu peux créer un nouveau compte avec « Pas encore de compte ? ».',
          'Your account is stored on this device: its password can’t be recovered. You can create a new account with “No account yet?”.'), true);
      }
      const email = els.authName.value.trim();
      if (!EMAIL_RULE.test(email)) return authSay(L('Écris d’abord ton adresse e-mail dans le premier champ, puis reclique ici.', 'Type your email address in the first field first, then click here again.'));
      try {
        await cloudReady;
        const { error } = await cloud.auth.resetPasswordForEmail(email, { redirectTo: HOME });
        if (error) throw new Error(cloudMessage(error));
        authSay(L('Si un compte existe pour cette adresse, un e-mail vient de partir avec un lien pour choisir un nouveau mot de passe.',
          'If an account exists for this address, an email is on its way with a link to choose a new password.'), true);
      } catch (error) {
        authSay(error.message);
      }
    });

    // Facebook, Google, Apple, Discord : seuls les réseaux listés dans config.js sont branchés.
    els.authSocial.addEventListener('click', async e => {
      const button = e.target.closest('[data-social]');
      if (!button) return;
      const provider = button.dataset.social.toLowerCase();
      if (!ONLINE || !PROVIDERS.includes(provider)) {
        return authSay(L(`La connexion avec ${button.dataset.social} n’est pas encore activée. Utilise ton e-mail pour l’instant.`,
          `Signing in with ${button.dataset.social} isn’t available yet. Use your email for now.`), true);
      }
      try {
        await cloudReady;
        const { error } = await cloud.auth.signInWithOAuth({ provider, options: { redirectTo: HOME } });
        if (error) throw new Error(cloudMessage(error));     // sinon le navigateur part vers la page du réseau
      } catch (error) {
        authSay(error.message);
      }
    });
    els.authClose.addEventListener('click', () => els.auth.close());
    els.auth.addEventListener('close', () => { pendingFav = 0; pendingTarget = null; });
    els.auth.addEventListener('click', e => {       // clic à côté de la fenêtre : on la ferme
      if (e.target !== els.auth) return;
      const box = els.auth.getBoundingClientRect();
      if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom) els.auth.close();
    });
    els.authPeek.addEventListener('click', () => showPassword(els.authPass.type === 'password'));

    els.authForm.addEventListener('submit', async e => {
      e.preventDefault();
      const signup = authSignup, renew = authNew;
      const name = els.authName.value.trim(), password = els.authPass.value;
      const fail = message => authSay(message);
      // Il faut un e-mail, sauf pour se connecter à un compte local créé avec un ancien pseudo.
      if (!renew && (signup || ONLINE ? !EMAIL_RULE.test(name) : !name)) return fail(L('Écris ton adresse e-mail, par exemple prenom@exemple.fr.', 'Type your email address, for example name@example.com.'));
      // 8 caractères pour un nouveau mot de passe ; un ancien, plus court, permet toujours de se connecter.
      if ((signup || renew) && password.length < 8) return fail(L('Le mot de passe doit faire au moins 8 caractères.', 'The password must be at least 8 characters long.'));
      if (!password) return fail(L('Écris ton mot de passe.', 'Type your password.'));
      if ((signup || renew) && password !== els.authPass2.value) return fail(L('Les deux mots de passe ne sont pas identiques.', 'The two passwords don’t match.'));
      if (!ONLINE && (!window.crypto || !crypto.subtle)) return fail(L('Ce navigateur ne peut pas protéger un mot de passe sur cette page. Ouvre le site par son adresse en https.', 'This browser can’t protect a password on this page. Open the site through its https address.'));
      els.authSubmit.disabled = true;
      let outcome;
      try {
        if (ONLINE) await cloudReady;
        outcome = await (renew ? cloudNewPassword(password) : signup ? signUp(name, password) : signIn(name, password));
      } catch (error) {
        return fail(error.message);
      } finally {
        els.authSubmit.disabled = false;
      }
      if (outcome === 'confirm') {
        return authSay(L('Presque fini : ouvre l’e-mail que tu viens de recevoir et clique sur le lien pour activer ton compte.',
          'Almost done: open the email you just received and click the link to activate your account.'), true);
      }
      if (pendingFav) { account.favs.add(pendingFav); saveFavs(); paintFavs(); }
      if (pendingTarget) saveTarget(pendingTarget.id, pendingTarget.cents);
      els.auth.close();
      toast(renew ? L('Ton nouveau mot de passe est enregistré.', 'Your new password is saved.')
        : signup ? L(`Bienvenue, ${account.name} ! Ton compte est créé.`, `Welcome, ${account.name}! Your account is ready.`)
          : L(`Te revoilà, ${account.name} !`, `Welcome back, ${account.name}!`));
    });
  }

  /* ------------------------------------------------------------------ effets */
  // Images : fondu à l'arrivée ; en cas d'échec, on essaie le visuel de secours suivant.
  document.addEventListener('load', e => {
    if (e.target instanceof HTMLImageElement) e.target.classList.add('is-loaded');
  }, true);
  document.addEventListener('error', e => {
    const img = e.target;
    if (!(img instanceof HTMLImageElement)) return;
    const next = (img.dataset.next || '').split('|').filter(Boolean);
    if (!next.length) return;
    img.dataset.next = next.slice(1).join('|');
    img.src = next[0];
  }, true);

  // Inclinaison 3D + position du reflet sur l'élément survolé.
  function bindTilt(root, selector, maxDeg) {
    let active = null, pointer = null, raf = 0;
    const release = () => {
      if (!active) return;
      active.classList.remove('is-live');
      active.style.removeProperty('--rx');
      active.style.removeProperty('--ry');
      active = null;
    };
    const apply = () => {
      raf = 0;
      if (!active || !pointer) return;
      const box = active.getBoundingClientRect();
      const x = Math.min(1, Math.max(0, (pointer.clientX - box.left) / box.width));
      const y = Math.min(1, Math.max(0, (pointer.clientY - box.top) / box.height));
      active.style.setProperty('--px', `${(x * 100).toFixed(1)}%`);
      active.style.setProperty('--py', `${(y * 100).toFixed(1)}%`);
      active.style.setProperty('--ry', `${((x - .5) * 2 * maxDeg).toFixed(2)}deg`);
      active.style.setProperty('--rx', `${((.5 - y) * 2 * maxDeg).toFixed(2)}deg`);
    };
    root.addEventListener('pointermove', e => {
      if (e.pointerType === 'touch' || reduceMotion.matches) return;
      const target = e.target.closest(selector);
      if (target !== active) {
        release();
        active = target;
        if (active) active.classList.add('is-live');
      }
      pointer = e;
      if (active && !raf) raf = requestAnimationFrame(apply);
    });
    root.addEventListener('pointerleave', release);
  }

  // Point chaud qui suit le curseur, avec un léger retard.
  function bindSpot() {
    let tx = 0, ty = 0, cx = 0, cy = 0, raf = 0, started = false;
    const tick = () => {
      cx += (tx - cx) * .12;
      cy += (ty - cy) * .12;
      els.spot.style.transform = `translate3d(${cx.toFixed(1)}px, ${cy.toFixed(1)}px, 0)`;
      raf = Math.abs(tx - cx) + Math.abs(ty - cy) > .5 ? requestAnimationFrame(tick) : 0;
    };
    addEventListener('pointermove', e => {
      if (e.pointerType === 'touch') return;
      tx = e.clientX;
      ty = e.clientY;
      if (!started) { started = true; cx = tx; cy = ty; els.spot.classList.add('is-on'); }
      if (!raf) raf = requestAnimationFrame(tick);
    }, { passive: true });
  }

  function lightEmbers() {
    const colors = ['#ffd22e', '#ff8a1c', '#ff4a4f', '#fff3bf'];
    const count = innerWidth < 720 ? 12 : 26;
    const rnd = (min, max) => min + Math.random() * (max - min);
    els.embers.innerHTML = Array.from({ length: count }, () => `<i style="--x:${rnd(0, 100).toFixed(1)}%;--s:${rnd(2, 6).toFixed(1)}px;`
      + `--c:${colors[Math.floor(Math.random() * colors.length)]};--t:${rnd(7, 16).toFixed(1)}s;--delay:${(-rnd(0, 16)).toFixed(1)}s;`
      + `--dx:${rnd(-70, 70).toFixed(0)}px"></i>`).join('');
  }

  // Les animations des zones sorties de l'écran sont suspendues (voir styles.css).
  function pauseOffscreen() {
    const watch = new IntersectionObserver(entries => {
      for (const entry of entries) entry.target.toggleAttribute('data-offscreen', !entry.isIntersecting);
    }, { rootMargin: '120px' });
    [$('.hero'), $('.ticker'), els.hot].forEach(el => watch.observe(el));
  }

  /* ------------------------------------------------------------------ démarrage */
  buildBars();
  readURL();
  els.grid.innerHTML = '<div class="ghost"></div>'.repeat(12);
  els.rail.innerHTML = '<div class="poster poster--ghost"><span class="poster__in"></span></div>'.repeat(8);
  paintDials();
  bindControls();
  bindAccount();
  bindFiche();
  bindWishes();
  bindGames();
  bindTicker();
  bindContact();
  // Bouton de langue : il propose l'autre langue, retient le choix et recharge la page.
  {
    const other = EN ? 'fr' : 'en', button = $('#langBtn');
    button.textContent = other.toUpperCase();
    button.setAttribute('aria-label', EN ? 'Passer en français' : 'Switch to English');
    button.title = EN ? 'Version française' : 'English version';
    button.addEventListener('click', () => {
      try { localStorage.setItem(LANG_KEY, other); } catch { /* le choix passera par l'adresse */ }
      const url = new URL(location.href);
      url.searchParams.set('lang', other);
      location.assign(url);
    });
  }
  restoreSession();
  // Bouton « Tip me » : affiché seulement si config.js donne l'adresse de la page de dons.
  if (/^https:\/\//.test(CONFIG.tipUrl || '')) {
    $('#tipBtn').href = $('#tipLink').href = CONFIG.tipUrl;
    $('#tipBtn').hidden = $('#tipFoot').hidden = false;
  }
  bindTilt(els.grid, '.card', 7);
  bindTilt(els.rail, '.poster', 12);
  bindSpot();
  if (!reduceMotion.matches) lightEmbers();
  pauseOffscreen();
  load();
})();
