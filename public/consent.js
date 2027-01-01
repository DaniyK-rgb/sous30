/* Bandeau cookies et Google Analytics (version 2.4.5).
   - Rien de Google n'est chargé tant que le visiteur n'a pas cliqué « Accepter » (règle de la CNIL).
   - « Refuser » est aussi simple qu'« Accepter », et le choix se change avec le lien « Cookies » en bas de page.
   - Le choix est gardé 6 mois, puis on redemande.
   - Sans identifiant gaId dans config.js, ce fichier ne fait rien. */
(() => {
  'use strict';
  const ID = (window.SOUS30 && window.SOUS30.gaId) || '';
  if (!/^G-[A-Z0-9]{4,16}$/.test(ID)) return;

  const KEY = 'sous30-cookies';
  const SIX_MONTHS = 182 * 24 * 3600 * 1000;
  const en = () => document.documentElement.lang === 'en';
  const T = (fr, eng) => (en() ? eng : fr);

  function read() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY));
      if (v && (v.c === 'oui' || v.c === 'non') && Date.now() - v.t < SIX_MONTHS) return v.c;
    } catch { /* mémoire du navigateur indisponible */ }
    return '';
  }
  function save(c) {
    try { localStorage.setItem(KEY, JSON.stringify({ c, t: Date.now() })); } catch { /* idem */ }
  }

  let loaded = false;
  function loadGA() {
    if (loaded) return;
    loaded = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function gtag() { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    const s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
  }

  // Retrait du consentement : on efface les cookies de Google Analytics (_ga, _ga_XXXX).
  function wipe() {
    const host = location.hostname;
    const domains = ['', host, '.' + host, '.' + host.replace(/^www\./, '')];
    for (const part of document.cookie.split(';')) {
      const name = part.split('=')[0].trim();
      if (!/^_ga/.test(name)) continue;
      for (const d of domains) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/${d ? '; domain=' + d : ''}`;
      }
    }
  }

  let box = null;
  function show() {
    if (box) { box.hidden = false; box.querySelector('button').focus(); return; }
    const privacy = en() ? 'privacy.html' : 'confidentialite.html';
    box = document.createElement('section');
    box.className = 'cookies';
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-live', 'polite');
    box.setAttribute('aria-label', T('Cookies de mesure d’audience', 'Audience measurement cookies'));
    box.innerHTML = `
      <p class="cookies__text">${T(
        'On aimerait mesurer la fréquentation du site avec <b>Google Analytics</b>, qui dépose des cookies. Pas de publicité. Tu peux refuser : le site marche pareil.',
        'We would like to measure site traffic with <b>Google Analytics</b>, which sets cookies. No ads. You can say no: the site works the same.')}
        <a href="${privacy}">${T('En savoir plus', 'Learn more')}</a></p>
      <div class="cookies__btns">
        <button type="button" class="cookies__btn" data-c="non">${T('Refuser', 'Decline')}</button>
        <button type="button" class="cookies__btn" data-c="oui">${T('Accepter', 'Accept')}</button>
      </div>`;
    box.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-c]');
      if (!b) return;
      const was = read();
      save(b.dataset.c);
      box.hidden = true;
      if (b.dataset.c === 'oui') loadGA();
      else if (was === 'oui' || loaded) { wipe(); location.reload(); }
    });
    document.body.appendChild(box);
  }

  function addFooterLink() {
    const foot = document.querySelector('footer');
    if (!foot || document.getElementById('cookiesLink')) return;
    const p = document.createElement('p');
    const a = document.createElement('button');
    a.type = 'button';
    a.id = 'cookiesLink';
    a.className = 'cookies__link';
    a.textContent = T('Gérer les cookies', 'Manage cookies');
    a.addEventListener('click', show);
    p.appendChild(a);
    // Depuis la 2.4.9, le bas de page a des colonnes : le lien va dans « Informations » s'il existe.
    const info = foot.querySelectorAll('.foot__col')[1];
    if (info) info.insertBefore(a, info.querySelector('p')); else foot.appendChild(p);
  }

  function start() {
    addFooterLink();
    const c = read();
    if (c === 'oui') loadGA();
    else if (c === '') show();
  }
  // Ce fichier est chargé en « defer » après app.js : la page est lue et déjà dans la bonne langue.
  // (Avant la 2.5.0, on attendait toutes les images : une seule image bloquée et le bandeau n'apparaissait pas.)
  start();
})();
