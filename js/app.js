/* Vinarija Mišić — zajednički JS
   - jezik: srpski tekst je u HTML-u, EN/RO u atributima data-en / data-ro
   - vez: krstić ornamenti se generišu iz pravila (data-vez)
   - boce: SVG boce vina i rakija iz WINES / RAKIJE */
(function () {
  'use strict';
  const d = document, html = d.documentElement;
  html.classList.add('js');
  const qa = (s, r) => Array.from((r || d).querySelectorAll(s));
  const q = (s, r) => (r || d).querySelector(s);
  const params = new URLSearchParams(location.search);
  const SHOT = params.has('shot');
  const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (SHOT || REDUCE) html.classList.add('no-anim');
  if (SHOT) html.classList.add('shot-mode');
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  const langHooks = [];
  let LANG = 'sr';
  const T = o => (o && (o[LANG] || o.sr)) || '';

  /* =================== VEZ =================== */
  function rosette(R) {
    const sq = Math.round(R * 0.62), ring = Math.round(R * 0.55), st = [];
    const inside = (x, y) => Math.abs(x) + Math.abs(y) <= R || Math.max(Math.abs(x), Math.abs(y)) <= sq;
    for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) {
      if (!inside(x, y)) continue;
      const ax = Math.abs(x), ay = Math.abs(y), m = ax + ay, c = Math.max(ax, ay);
      const edge = !inside(x + 1, y) || !inside(x - 1, y) || !inside(x, y + 1) || !inside(x, y - 1);
      let k = null;
      if (edge) k = 'g';
      else if (m <= 1) k = 'r';
      else if (m === ring) k = 'r';
      else if (ax === ay && c >= 2 && c <= sq - 2) k = 'g';
      else if ((x === 0 || y === 0) && m >= ring + 2 && m <= R - 2) k = 'g';
      if (k) st.push({ x: x + R, y: y + R, k, o: m * 1000 + Math.round((Math.atan2(y, x) + Math.PI) * 100) });
    }
    return { w: 2 * R + 1, h: 2 * R + 1, st };
  }
  function band(w, h, v, edge) {
    const st = [], cy = (h - 1) / 2, P = h - 1, r = P / 2, hr = Math.floor(r / 2), cx = (w - 1) / 2;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const rel = x - cx;
      let dx = ((rel % P) + P) % P; if (dx > r) dx -= P;
      const dy = y - cy, ax = Math.abs(dx), ay = Math.abs(dy), m = ax + ay, pi = Math.round((rel - dx) / P);
      let k = null;
      switch (v) {
        case 1: k = m === r ? 'g' : (m === r - 2 && (dx === 0 || dy === 0)) ? 'r' : null; break;
        case 2: k = m === r ? 'g' : m === r - 2 ? 'r' : null; break;
        case 3: k = (m <= r - 1 && m % 2 === (r - 1) % 2) ? (pi % 2 ? 'r' : 'g') : null; break;
        case 4: k = dy === ax - hr ? 'g' : dy === hr - ax ? 'r' : null; break;
        case 5: k = ((ax === 0 && ay <= r - 1) || (ay === 0 && ax <= r - 1)) ? (m === 0 ? 'r' : 'g') : (ax === ay && ax === r - 1) ? 'r' : null; break;
        default: k = m === r ? 'g' : m === 0 ? 'r' : null;
      }
      if (!k && edge && (y === 0 || y === h - 1) && x % 2 === 0) k = 'f';
      if (k) st.push({ x, y, k, o: Math.abs(rel) * 100 + y });
    }
    return { w, h, st };
  }
  function vezSVG(p, cell) {
    const pad = cell * 0.17, f = n => +n.toFixed(2);
    let s = '';
    p.st.sort((a, b) => a.o - b.o).forEach((t, i) => {
      const x0 = t.x * cell, y0 = t.y * cell, a = f(x0 + pad), b = f(y0 + pad), c = f(x0 + cell - pad), e = f(y0 + cell - pad);
      s += `<path class="st ${t.k}" style="--i:${i}" d="M${a} ${b}L${c} ${e}M${c} ${b}L${a} ${e}"/>`;
    });
    return `<svg viewBox="0 0 ${f(p.w * cell)} ${f(p.h * cell)}" style="--sw:${f(cell * 0.2)}" aria-hidden="true" focusable="false">${s}</svg>`;
  }
  function makeVez(el) {
    const ds = el.dataset, cell = +ds.cell || 6;
    const p = ds.vez === 'rosette' ? rosette(+ds.r || 7) : band(+ds.w || 41, +ds.h || 9, +ds.v || 0, ds.edge !== undefined);
    el.innerHTML = vezSVG(p, cell);
    if (ds.step) el.style.setProperty('--step', ds.step + 'ms');
    else el.style.setProperty('--step', Math.max(2, Math.round(1100 / p.st.length)) + 'ms');
  }
  /* pravi vez (fotografije konca) svuda osim sitnih elemenata: logo i placeholderi ostaju vektorski */
  const realVez = el => {
    const ds = el.dataset;
    el.classList.add('real');
    if (ds.vez === 'rosette') {
      el.classList.add('rose');
      el.innerHTML = '<img src="img/vez/rozeta.webp" alt="" draggable="false">';
    } else {
      el.classList.add('band-r');
      el.style.aspectRatio = (+ds.w || 41) + ' / ' + (+ds.h || 9);
      el.innerHTML = '';
    }
  };
  qa('[data-vez]').forEach(el => (el.closest('.logo') || el.closest('.ph-art')) ? makeVez(el) : realVez(el));

  /* =================== PEŠKIR KOJI SE ODMOTAVA =================== */
  const loom = q('.loom-track');
  if (loom) {
    const towel = q('.towel', loom), marks = qa('.gm', towel);
    const ys = marks.map(m => parseFloat(m.style.getPropertyValue('--y')) / 100);
    let raf = 0;
    const upd = () => {
      raf = 0;
      let p;
      if (html.classList.contains('no-anim')) p = 1;
      else if (innerWidth > 900) {
        const r = loom.getBoundingClientRect(), span = r.height - innerHeight;
        p = span > 0 ? -r.top / (span * 0.82) : 1;
      } else {
        const r = towel.getBoundingClientRect();
        p = (innerHeight * 0.82 - r.top) / (r.height * 0.95);
      }
      p = Math.max(0.035, Math.min(1, p));
      towel.style.setProperty('--p', p.toFixed(4));
      marks.forEach((m, i) => m.classList.toggle('on', p >= ys[i] + 0.03));
    };
    const req = () => { if (!raf) raf = requestAnimationFrame(upd); };
    addEventListener('scroll', req, { passive: true });
    addEventListener('resize', req);
    upd();
  }


  /* =================== JEDAN DAN U RAJCU =================== */
  const day = q('.day-grid');
  if (day) {
    const stage = q('.day-stage', day), imgs = qa('.day-img', stage), ticks = qa('.day-ticks li', stage);
    const steps = qa('.dstep', day), sun = q('.sun', stage);
    const clockT = q('.day-clock b', stage), clockL = q('.day-clock span', stage);
    let cur = -1;
    const setStep = i => {
      if (i === cur) return; cur = i;
      steps.forEach((s, k) => s.classList.toggle('on', k === i));
      imgs.forEach((m, k) => m.classList.toggle('on', k === i));
      ticks.forEach((t, k) => { t.classList.toggle('on', k === i); t.classList.toggle('past', k < i); });
      stage.dataset.phase = i;
      clockT.textContent = steps[i].dataset.time;
      clockL.textContent = q('.dstep-phase', steps[i]).textContent;
      /* sunce ide lukom od istoka ka zapadu; poslednji korak je mesec visoko na nebu */
      const night = i === steps.length - 1;
      const t = night ? 0.62 : i / (steps.length - 2);
      const a = Math.PI - t * Math.PI;
      sun.setAttribute('transform', `translate(${(100 + 90 * Math.cos(a)).toFixed(1)} ${(104 - 90 * Math.sin(a)).toFixed(1)})`);
      stage.classList.toggle('night', night);
    };
    setStep(0);
    langHooks.push(() => { const i = cur; cur = -1; setStep(i); });
    if ('IntersectionObserver' in window) {
      const dio = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) setStep(steps.indexOf(e.target)); }),
        { rootMargin: '-48% 0px -48% 0px' });
      steps.forEach(s => dio.observe(s));
    }
  }

  /* =================== JEZIK =================== */
  const tNodes = qa('[data-en],[data-ro]');
  tNodes.forEach(n => { n._sr = n.innerHTML; });
  const altNodes = qa('[data-alt-en]');
  altNodes.forEach(n => { n._sr = n.getAttribute('alt'); });
  function setLang(l) {
    if (!['sr', 'en', 'ro'].includes(l)) l = 'sr';
    LANG = l;
    tNodes.forEach(n => {
      const t = l === 'sr' ? null : n.getAttribute('data-' + l);
      n.innerHTML = t == null ? n._sr : t;
    });
    altNodes.forEach(n => n.setAttribute('alt', l === 'sr' ? n._sr : (n.getAttribute('data-alt-' + l) || n._sr)));
    html.lang = l === 'sr' ? 'sr-Latn' : l;
    qa('[data-lang]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.lang === l)));
    store.set('mis-lang', l);
    langHooks.forEach(fn => fn(l));
  }
  qa('[data-lang]').forEach(b => b.addEventListener('click', () => setLang(b.dataset.lang)));

  /* =================== HEADER =================== */
  const head = q('.site-head');
  const onScroll = () => head && head.classList.toggle('is-solid', scrollY > 40 || d.body.classList.contains('solid-head'));
  addEventListener('scroll', onScroll, { passive: true }); onScroll();
  const burger = q('.burger');
  if (burger) burger.addEventListener('click', () => {
    const open = !html.classList.contains('menu-open');
    html.classList.toggle('menu-open', open);
    burger.setAttribute('aria-expanded', String(open));
    q('.mnav').setAttribute('aria-hidden', String(!open));
    if (open) { const v = q('.mnav-vez'); v.classList.remove('go'); void v.offsetWidth; v.classList.add('go'); }
  });
  qa('.mnav a').forEach(a => a.addEventListener('click', () => html.classList.remove('menu-open')));
  addEventListener('keydown', e => { if (e.key === 'Escape') html.classList.remove('menu-open'); });

  /* =================== FOTOGRAFIJE (placeholder) =================== */
  qa('.shot').forEach(fig => {
    const img = q('img', fig);
    const empty = () => {
      if (fig.classList.contains('empty')) return;
      fig.classList.add('empty');
      const file = img ? img.getAttribute('src').split('/').pop().replace(/\.(jpe?g|webp|png)$/i, '') + '.jpg / .webp' : '';
      const art = d.createElement('div');
      art.className = 'ph-art';
      art.innerHTML = `<span class="vez" data-vez="rosette" data-r="6" data-cell="5"></span><b>${fig.dataset.ph || ''}</b><small>img/foto/${file}</small>`;
      fig.appendChild(art);
      makeVez(q('.vez', art));
    };
    if (!img) return empty();
    /* ako slika ne postoji, probaj ista imena sa drugom ekstenzijom (.jpg → .webp → .png) */
    const base = img.getAttribute('src').replace(/\.(jpe?g|webp|png)$/i, '');
    const exts = ['.webp', '.jpg', '.png'].filter(e => !img.getAttribute('src').toLowerCase().endsWith(e));
    const fail = () => { const e = exts.shift(); if (e) img.src = base + e; else empty(); };
    img.addEventListener('error', fail);
    if (img.complete && img.naturalWidth === 0) fail();
  });

  /* =================== BOCE =================== */
  let uid = 0;
  const GLASS = {
    red: ['#140608', '#3c1218', '#24090d'],
    white: ['#1c220c', '#56632a', '#2c3514'],
    rose: ['#3a1410', '#a5523e', '#5c2219']
  };
  function rosetteMini(cx, cy, cell, color) {
    const p = rosette(3); let s = '';
    p.st.forEach(t => {
      const x0 = cx - (p.w * cell) / 2 + t.x * cell, y0 = cy + t.y * cell, pd = cell * .18;
      s += `<path d="M${(x0 + pd).toFixed(2)} ${(y0 + pd).toFixed(2)}l${(cell - 2 * pd).toFixed(2)} ${(cell - 2 * pd).toFixed(2)}m0 -${(cell - 2 * pd).toFixed(2)}l-${(cell - 2 * pd).toFixed(2)} ${(cell - 2 * pd).toFixed(2)}" stroke="${t.k === 'r' ? '#a42a38' : color}"/>`;
    });
    return `<g fill="none" stroke-width="${(cell * .22).toFixed(2)}" stroke-linecap="round">${s}</g>`;
  }
  function bottleSVG(w) {
    const id = 'b' + (++uid);
    if (w.kind === 'rakija') return flaskSVG(w, id);
    const g = GLASS[w.glass], dark = w.label === 'dark';
    const lb = dark ? '#17100c' : '#ece2cd', lt = dark ? '#e4c690' : '#2a1c14', lg = dark ? '#c9a46c' : '#9a7a48';
    const lines = w.lab.map((t, i) => `<text x="60" y="${292 + i * 10}" font-family="Jost,sans-serif" font-size="6.6" letter-spacing="1.3" fill="${lt}" text-anchor="middle">${t}</text>`).join('');
    return `<svg viewBox="0 0 120 400" aria-hidden="true" focusable="false">
<defs>
<linearGradient id="${id}g" x1="0" x2="1"><stop offset="0" stop-color="${g[2]}"/><stop offset=".26" stop-color="${g[1]}"/><stop offset=".55" stop-color="${g[0]}"/><stop offset=".88" stop-color="${g[2]}"/><stop offset="1" stop-color="${g[0]}"/></linearGradient>
<linearGradient id="${id}c" x1="0" x2="1"><stop offset="0" stop-color="#5d4526"/><stop offset=".35" stop-color="#ead39e"/><stop offset=".62" stop-color="#b28d53"/><stop offset="1" stop-color="#4e3a20"/></linearGradient>
<linearGradient id="${id}l" x1="0" x2="1"><stop offset="0" stop-color="#000" stop-opacity=".32"/><stop offset=".18" stop-color="#000" stop-opacity="0"/><stop offset=".82" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient>
</defs>
<path d="M50 8h20v104c0 26 34 34 34 66v202a12 12 0 0 1-12 12H28a12 12 0 0 1-12-12V178c0-32 34-40 34-66z" fill="url(#${id}g)"/>
<path d="M49.5 6h21v66h-21z" fill="url(#${id}c)"/>
<path d="M49.5 64h21" stroke="#2c1f10" stroke-opacity=".45"/>
<rect x="16" y="208" width="88" height="122" fill="${lb}"/>
<rect x="21" y="213" width="78" height="112" fill="none" stroke="${lg}" stroke-width=".6"/>
${rosetteMini(60, 222, 2.6, lg)}
<text x="60" y="254" font-family="Jost,sans-serif" font-size="5" letter-spacing="2" fill="${lt}" text-anchor="middle" opacity=".75">VINARIJA</text>
<text x="60" y="273" font-family="Cormorant Garamond,serif" font-size="18" letter-spacing="2.4" fill="${lt}" text-anchor="middle">MIŠIĆ</text>
<path d="M44 281h32" stroke="${lg}" stroke-width=".6"/>
${lines}
<text x="60" y="318" font-family="Jost,sans-serif" font-size="4.2" letter-spacing="1.6" fill="${lt}" text-anchor="middle" opacity=".7">RAJAČKE PIMNICE</text>
<rect x="16" y="208" width="88" height="122" fill="url(#${id}l)"/>
<path d="M27 192v178" stroke="#fff" stroke-opacity=".13" stroke-width="5" stroke-linecap="round"/>
<path d="M97 200v160" stroke="#fff" stroke-opacity=".05" stroke-width="3" stroke-linecap="round"/>
<path d="M55 118c-2 24-24 34-28 60" stroke="#fff" stroke-opacity=".12" stroke-width="3" fill="none" stroke-linecap="round"/>
</svg>`;
  }
  function flaskSVG(w, id) {
    const shape = 'M52 34h16v66c0 18 22 26 22 50v220a10 10 0 0 1-10 10H40a10 10 0 0 1-10-10V150c0-24 22-32 22-50z';
    return `<svg viewBox="0 0 120 400" aria-hidden="true" focusable="false">
<defs>
<clipPath id="${id}k"><path d="${shape}"/></clipPath>
<linearGradient id="${id}q" x1="0" x2="1"><stop offset="0" stop-color="${w.color}" stop-opacity=".95"/><stop offset=".35" stop-color="${w.color}" stop-opacity=".55"/><stop offset=".7" stop-color="${w.color}" stop-opacity=".8"/><stop offset="1" stop-color="${w.color}" stop-opacity="1"/></linearGradient>
<linearGradient id="${id}h" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".3" stop-color="#fff" stop-opacity=".04"/><stop offset=".85" stop-color="#fff" stop-opacity=".02"/><stop offset="1" stop-color="#fff" stop-opacity=".18"/></linearGradient>
</defs>
<path d="${shape}" fill="#d9d2c0" fill-opacity=".06"/>
<g clip-path="url(#${id}k)"><rect x="20" y="138" width="80" height="250" fill="url(#${id}q)"/><rect x="20" y="138" width="80" height="2" fill="#fff" fill-opacity=".35"/></g>
<path d="${shape}" fill="url(#${id}h)" stroke="#efe5d3" stroke-opacity=".28" stroke-width="1"/>
<rect x="51" y="12" width="18" height="26" rx="2" fill="#8a6440"/>
<path d="M51 30h18" stroke="#c9a46c" stroke-width="2"/>
<path d="M60 31l-6 16M60 31l7 15" stroke="#c9a46c" stroke-width="1"/>
<rect x="34" y="236" width="52" height="88" fill="#ece2cd"/>
<rect x="37" y="239" width="46" height="82" fill="none" stroke="#9a7a48" stroke-width=".5"/>
${rosetteMini(60, 245, 1.8, '#9a7a48')}
<text x="60" y="280" font-family="Cormorant Garamond,serif" font-size="11.5" letter-spacing="1.6" fill="#2a1c14" text-anchor="middle">MIŠIĆ</text>
${w.lab.map((t, i) => `<text x="60" y="${293 + i * 8}" font-family="Jost,sans-serif" font-size="4.6" letter-spacing="1" fill="#2a1c14" text-anchor="middle">${t}</text>`).join('')}
<path d="M38 150v214" stroke="#fff" stroke-opacity=".16" stroke-width="3" stroke-linecap="round"/>
</svg>`;
  }

  const WINES = [
    { id: 'gamay', kind: 'red', glass: 'red', label: 'cream', lab: ['GAMAY'],
      name: { sr: 'Gamay', en: 'Gamay', ro: 'Gamay' },
      type: { sr: 'Crveno vino', en: 'Red wine', ro: 'Vin roșu' },
      note: { sr: 'Lagano, živo crveno vino sa mirisom višnje i maline i mekim taninima. Vino za duga sedenja u pimnici, kada se razgovor ne žuri.', en: 'A light, lively red with notes of sour cherry and raspberry and soft tannins. A wine for long evenings in the cellar, when no one is in a hurry.', ro: 'Un roșu ușor și viu, cu note de vișină și zmeură și taninuri moi. Un vin pentru serile lungi în pivniță, când nimeni nu se grăbește.' },
      pair: { sr: 'Suvomesnato, pečena piletina, blagi sirevi', en: 'Cured meats, roast chicken, mild cheeses', ro: 'Mezeluri, pui la cuptor, brânzeturi fine' },
      temp: '14–16 °C' },
    { id: 'cabernet', kind: 'red', glass: 'red', label: 'dark', lab: ['CABERNET', 'SAUVIGNON'],
      name: { sr: 'Cabernet Sauvignon', en: 'Cabernet Sauvignon', ro: 'Cabernet Sauvignon' },
      type: { sr: 'Crveno vino', en: 'Red wine', ro: 'Vin roșu' },
      note: { sr: 'Puno i strukturirano, sa tonovima crne ribizle, šljive i blagog bilja. Krajinsko sunce u čaši – vino koje traži dobar zalogaj.', en: 'Full and structured, with blackcurrant, plum and a hint of herbs. Krajina sunshine in a glass – a wine that asks for a good meal.', ro: 'Plin și structurat, cu coacăză neagră, prună și o notă de ierburi. Soarele Krajinei în pahar – un vin care cere o masă bună.' },
      pair: { sr: 'Jagnjetina, roštilj, zreli sirevi', en: 'Lamb, grilled meats, aged cheeses', ro: 'Miel, grătar, brânzeturi maturate' },
      temp: '16–18 °C' },
    { id: 'burgundac', kind: 'red', glass: 'red', label: 'cream', lab: ['BURGUNDAC', 'CRNI'],
      name: { sr: 'Burgundac crni', en: 'Pinot Noir (Burgundac)', ro: 'Pinot Noir (Burgundac)' },
      type: { sr: 'Crveno vino', en: 'Red wine', ro: 'Vin roșu' },
      note: { sr: 'Elegantan i svilenkast, sa crvenim bobičastim voćem i zemljanim notama kamene pimnice. Najnežnije od naših crnih vina.', en: 'Elegant and silky, with red berries and the earthy notes of a stone cellar. The most delicate of our reds.', ro: 'Elegant și mătăsos, cu fructe roșii de pădure și note de pământ, ca într-o pivniță de piatră. Cel mai delicat dintre vinurile noastre roșii.' },
      pair: { sr: 'Pečurke, patka, ćuretina', en: 'Mushrooms, duck, turkey', ro: 'Ciuperci, rață, curcan' },
      temp: '14–16 °C' },
    { id: 'chardonnay', kind: 'white', glass: 'white', label: 'cream', lab: ['CHARDONNAY'],
      name: { sr: 'Šardone', en: 'Chardonnay', ro: 'Chardonnay' },
      type: { sr: 'Belo vino', en: 'White wine', ro: 'Vin alb' },
      note: { sr: 'Zaobljeno i puno, sa žutom jabukom, dinjom i blagom kremastošću. Belo vino za ozbiljan sto.', en: 'Round and full, with yellow apple, melon and a gentle creaminess. A white for a serious table.', ro: 'Rotund și plin, cu măr galben, pepene și o cremozitate delicată. Un vin alb pentru o masă serioasă.' },
      pair: { sr: 'Rečna riba, piletina u sosu, testenine', en: 'River fish, chicken in cream sauce, pasta', ro: 'Pește de râu, pui cu sos, paste' },
      temp: '10–12 °C' },
    { id: 'tamjanika', kind: 'white', glass: 'white', label: 'dark', lab: ['TAMJANIKA'],
      name: { sr: 'Tamjanika', en: 'Tamjanika', ro: 'Tămâioasa (Tamjanika)' },
      type: { sr: 'Belo vino · autohtona sorta', en: 'White wine · indigenous grape', ro: 'Vin alb · soi autohton' },
      note: { sr: 'Naša autohtona i veoma retka sorta. Intenzivno aromatična – muskat, bosiljak, ruža – vino po kome se Krajina pamti.', en: 'Our indigenous and very rare variety. Intensely aromatic – muscat, basil, rose – the wine Krajina is remembered by.', ro: 'Soiul nostru autohton și foarte rar. Intens aromat – muscat, busuioc, trandafir – vinul după care este ținută minte Krajina.' },
      pair: { sr: 'Aperitiv, pita, voćni deserti', en: 'Aperitif, pies, fruit desserts', ro: 'Aperitiv, plăcinte, deserturi cu fructe' },
      temp: '8–10 °C' },
    { id: 'rizling', kind: 'white', glass: 'white', label: 'cream', lab: ['RAJNSKI', 'RIZLING'],
      name: { sr: 'Rajnski rizling', en: 'Riesling', ro: 'Riesling de Rin' },
      type: { sr: 'Belo vino', en: 'White wine', ro: 'Vin alb' },
      note: { sr: 'Sveža kiselost, zelena jabuka i citrus, sa mineralnim tragom krajinskog kamena. Osvežava i otvara apetit.', en: 'Fresh acidity, green apple and citrus, with a mineral trace of Krajina stone. Refreshing and appetising.', ro: 'Aciditate proaspătă, măr verde și citrice, cu o urmă minerală de piatră a Krajinei. Răcoritor și deschide pofta de mâncare.' },
      pair: { sr: 'Riba, kozji sir, salate', en: 'Fish, goat cheese, salads', ro: 'Pește, brânză de capră, salate' },
      temp: '8–10 °C' }
  ];
  const RAKIJE = [
    { id: 'komovica', kind: 'rakija', color: '#e6dfc9', lab: ['KOMOVICA'], feature: true,
      name: { sr: 'Komovica', en: 'Komovica', ro: 'Komovica' },
      note: { sr: 'Rakija od komine našeg grožđa – čista, snažna i iskrena. Osnova iz koje nastaju i naše travarice.', en: 'Brandy distilled from the pomace of our own grapes – clean, strong and honest. The base for our herbal brandies.', ro: 'Rachiu din tescovina strugurilor noștri – curat, puternic și sincer. Baza din care se fac și rachiurile noastre cu ierburi.' } },
    { id: 'kantarion', kind: 'rakija', color: '#b8471c', lab: ['KOMOVICA', 'KANTARION'],
      name: { sr: 'Komovica sa kantarionom', en: 'Komovica with St John’s wort', ro: 'Komovica cu sunătoare' },
      note: { sr: 'Kantarion joj daje zlatnocrvenu boju i blagu, lekovitu gorčinu.', en: 'St John’s wort gives it a golden-red colour and a gentle herbal bitterness.', ro: 'Sunătoarea îi dă o culoare roșu-aurie și o amăreală ușoară, de leac.' } },
    { id: 'orah-med', kind: 'rakija', color: '#6d3f18', lab: ['KOMOVICA', 'ORAH I MED'],
      name: { sr: 'Komovica sa orahom i medom', en: 'Komovica with walnut & honey', ro: 'Komovica cu nucă și miere' },
      note: { sr: 'Tamna i mekana, za kraj večeri uz kaminsku vatru.', en: 'Dark and mellow – for the end of the evening by the fire.', ro: 'Închisă la culoare și catifelată – pentru finalul serii lângă foc.' } },
    { id: 'trave', kind: 'rakija', color: '#9c8a37', lab: ['KOMOVICA', 'TRAVARICA'],
      name: { sr: 'Komovica sa travama', en: 'Komovica with herbs', ro: 'Komovica cu ierburi' },
      note: { sr: 'Mešavina lekovitog i aromatičnog bilja – miris krajinskih livada.', en: 'A blend of medicinal and aromatic herbs – the scent of Krajina meadows.', ro: 'Un amestec de plante medicinale și aromatice – mirosul pajiștilor din Krajina.' } },
    { id: 'dunjevaca', kind: 'rakija', color: '#e0c779', lab: ['DUNJEVAČA'],
      name: { sr: 'Dunjevača', en: 'Quince brandy', ro: 'Rachiu de gutui' },
      note: { sr: 'Mirisna kao dunja ostavljena na ormanu da prezimi.', en: 'Fragrant as a quince left on the wardrobe to see out the winter.', ro: 'Parfumată ca o gutuie lăsată pe dulap peste iarnă.' } },
    { id: 'sljivovica', kind: 'rakija', color: '#d8c28e', lab: ['ŠLJIVOVICA'],
      name: { sr: 'Šljivovica', en: 'Plum brandy', ro: 'Țuică de prune' },
      note: { sr: 'Klasik srpskog stola i prva čašica dobrodošlice.', en: 'A classic of the Serbian table and the first glass of welcome.', ro: 'Un clasic al mesei sârbești și primul păhărel de bun venit.' } },
    { id: 'kajsijevaca', kind: 'rakija', color: '#e2a24a', lab: ['KAJSIJEVAČA'],
      name: { sr: 'Kajsijevača', en: 'Apricot brandy', ro: 'Rachiu de caise' },
      note: { sr: 'Voćna i topla – leto zatvoreno u boci.', en: 'Fruity and warm – summer sealed in a bottle.', ro: 'Fructată și caldă – vara închisă într-o sticlă.' } }
  ];

  /* police sa bocama (početna + vina) */
  qa('[data-shelf]').forEach(shelf => {
    const list = shelf.dataset.shelf === 'rakije' ? RAKIJE : WINES;
    const linkTo = shelf.dataset.link;
    shelf.innerHTML = list.map(w => {
      const tag = linkTo ? 'a' : 'button';
      const attr = linkTo ? `href="${linkTo}#${w.id}"` : `type="button" aria-pressed="false"`;
      return `<${tag} class="bt" data-id="${w.id}" data-kind="${w.kind}" ${attr}><span class="bt-fig">${bottleSVG(w)}</span><span class="bt-name"></span><span class="bt-type"></span></${tag}>`;
    }).join('');
    const names = () => qa('.bt', shelf).forEach(b => {
      const w = list.find(x => x.id === b.dataset.id);
      q('.bt-name', b).textContent = T(w.name);
      q('.bt-type', b).textContent = w.type ? T(w.type) : '';
    });
    names(); langHooks.push(names);
  });

  /* vitrina sa detaljem (vina.html) */
  const vit = q('.vitrina');
  if (vit) {
    const det = q('.wdetail');
    let cur = WINES[0].id;
    const L = {
      pair: { sr: 'Uz', en: 'Pairs with', ro: 'Se potrivește cu' },
      temp: { sr: 'Služiti na', en: 'Serve at', ro: 'Se servește la' },
      buy: { sr: 'Gde', en: 'Where', ro: 'Unde' },
      where: { sr: 'Degustacija i prodaja u pimnici, uz najavu', en: 'Tasting and sales at the cellar, by arrangement', ro: 'Degustare și vânzare la pivniță, cu programare' }
    };
    const render = () => {
      const w = WINES.find(x => x.id === cur);
      det.innerHTML = `<div class="wd-fig">${bottleSVG(w)}</div><div class="wd-txt"><span class="bt-type">${T(w.type)}</span><h3>${T(w.name)}</h3><p>${T(w.note)}</p>
      <dl class="wd-dl"><dt>${T(L.pair)}</dt><dd>${T(w.pair)}</dd><dt>${T(L.temp)}</dt><dd>${w.temp}</dd><dt>${T(L.buy)}</dt><dd>${T(L.where)}</dd></dl></div>`;
      qa('.bt', vit).forEach(b => b.setAttribute('aria-pressed', String(b.dataset.id === cur)));
    };
    vit.addEventListener('click', e => {
      const b = e.target.closest('.bt'); if (!b) return;
      cur = b.dataset.id; render();
      if (innerWidth < 1025) det.scrollIntoView({ behavior: REDUCE ? 'auto' : 'smooth', block: 'center' });
    });
    qa('.tabs button').forEach(t => t.addEventListener('click', () => {
      const f = t.dataset.f;
      qa('.tabs button').forEach(x => x.setAttribute('aria-pressed', String(x === t)));
      let n = 0;
      qa('.bt', vit).forEach(b => { const show = f === 'all' || b.dataset.kind === f; b.classList.toggle('hide', !show); if (show) n++; });
      vit.style.setProperty('--n', n);
      const first = qa('.bt:not(.hide)', vit)[0];
      if (first && !WINES.find(w => w.id === cur && (f === 'all' || w.kind === f))) { cur = first.dataset.id; render(); }
    }));
    const hash = location.hash.slice(1);
    if (WINES.find(w => w.id === hash)) cur = hash;
    render(); langHooks.push(render);
    if (RAKIJE.find(r => r.id === hash)) setTimeout(() => { const el = d.getElementById('r-' + hash); if (el) el.scrollIntoView(); }, 50);
    else if (WINES.find(w => w.id === hash)) setTimeout(() => q('#vitrina').scrollIntoView(), 50);
  }

  /* rakije mreža */
  const raks = q('.raks');
  if (raks) {
    raks.innerHTML = RAKIJE.map(r => `<article class="rak${r.feature ? ' feature' : ''}" id="r-${r.id}" data-rv><div class="rfig">${bottleSVG(r)}</div><div><h4></h4><p></p></div></article>`).join('');
    const names = () => RAKIJE.forEach(r => { const el = d.getElementById('r-' + r.id); q('h4', el).textContent = T(r.name); q('p', el).textContent = T(r.note); });
    names(); langHooks.push(names);
  }

  /* =================== PLANER POSETE =================== */
  const planner = q('.planner');
  if (planner) {
    const out = q('.pl-msg', planner), num = q('output', planner);
    let people = 4;
    const G = {
      hi: { sr: 'Dobar dan, zanima nas poseta Vinariji Mišić u Rajcu.', en: 'Hello, we would like to visit the Mišić winery in Rajac.', ro: 'Bună ziua, am dori să vizităm crama Mišić din Rajac.' },
      want: { sr: 'Želeli bismo:', en: 'We are interested in:', ro: 'Ne-ar interesa:' },
      ppl: { sr: 'Broj osoba:', en: 'Number of guests:', ro: 'Număr de persoane:' },
      date: { sr: 'Okvirni datum: ', en: 'Approximate date: ', ro: 'Data aproximativă: ' },
      none: { sr: 'Izaberite bar jedan doživljaj levo – poruka će se složiti ovde.', en: 'Pick at least one experience – your message will appear here.', ro: 'Alegeți cel puțin o experiență – mesajul va apărea aici.' }
    };
    const build = () => {
      const picked = qa('input:checked', planner).map(i => i.closest('.chip').querySelector('span').textContent.trim());
      if (!picked.length) { out.textContent = T(G.none); return ''; }
      const msg = `${T(G.hi)}\n${T(G.want)}\n${picked.map(p => '· ' + p).join('\n')}\n${T(G.ppl)} ${people}\n${T(G.date)}…`;
      out.textContent = msg;
      return msg;
    };
    const sync = () => {
      num.textContent = people;
      const msg = build();
      const wa = q('[data-wa]', planner);
      wa.href = 'https://wa.me/381644467718' + (msg ? '?text=' + encodeURIComponent(msg) : '');
    };
    planner.addEventListener('change', sync);
    qa('.stepper button', planner).forEach(b => b.addEventListener('click', () => {
      people = Math.min(60, Math.max(1, people + (+b.dataset.d)));
      sync();
    }));
    const copyBtn = q('.pl-copy', planner);
    copyBtn.addEventListener('click', async () => {
      const msg = build(); if (!msg) return;
      const lbl = q('span', copyBtn), old = lbl.innerHTML;
      try { await navigator.clipboard.writeText(msg); lbl.textContent = LANG === 'en' ? 'Copied ✓' : LANG === 'ro' ? 'Copiat ✓' : 'Kopirano ✓'; }
      catch (e) { lbl.textContent = '—'; }
      setTimeout(() => { lbl.innerHTML = old; }, 1800);
    });
    langHooks.push(() => setTimeout(sync));
    sync();
  }

  /* =================== FILM TRAKA =================== */
  const strip = q('.strip');
  if (strip) {
    qa('.film-nav button').forEach(b => b.addEventListener('click', () => {
      const fw = q('.frame', strip).offsetWidth;
      strip.scrollBy({ left: (+b.dataset.d) * fw, behavior: 'smooth' });
    }));
    let down = false, sx = 0, sl = 0;
    strip.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse') return; down = true; sx = e.clientX; sl = strip.scrollLeft; strip.style.scrollSnapType = 'none'; });
    addEventListener('pointerup', () => { if (!down) return; down = false; strip.style.scrollSnapType = ''; });
    strip.addEventListener('pointermove', e => { if (down) strip.scrollLeft = sl - (e.clientX - sx); });
  }

  /* =================== BROJAČI =================== */
  const countUp = el => {
    const end = +el.dataset.count, t0 = performance.now(), dur = 1400;
    if (SHOT || REDUCE) { el.textContent = end; return; }
    const step = t => { const p = Math.min(1, (t - t0) / dur); el.textContent = Math.round(end * (1 - Math.pow(1 - p, 3))); if (p < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  };

  /* =================== REVEAL + VEZ ANIMACIJA =================== */
  const io = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => {
    if (!e.isIntersecting) return;
    const t = e.target;
    if (t.matches('[data-count]')) countUp(t);
    else t.classList.add(t.matches('.vez') ? 'go' : 'in');
    io.unobserve(t);
  }), { rootMargin: '0px 0px -8% 0px', threshold: 0.12 }) : null;
  const watch = el => { if (!io || SHOT || REDUCE) { el.classList.add('in', 'go'); if (el.dataset.count) el.textContent = el.dataset.count; return; } io.observe(el); };

  /* =================== UVOD (samo početna) =================== */
  function runIntro() {
    const intro = q('.intro');
    if (!intro || !html.classList.contains('intro-on')) return false;
    try { sessionStorage.setItem('mis-intro', '1'); } catch (e) {}
    const ros = q('.i-ros', intro), bands = qa('.i-band', intro);
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    at(150, () => ros.classList.add('go'));
    at(700, () => bands.forEach(b => b.classList.add('go')));
    at(1500, () => intro.classList.add('name'));
    const finish = fast => {
      timers.forEach(clearTimeout);
      intro.classList.add('out');
      html.classList.remove('intro-on');
      setTimeout(() => { intro.remove(); startPage(); }, fast ? 300 : 900);
    };
    at(3500, () => finish(false));
    q('.intro-skip', intro).addEventListener('click', () => finish(true));
    return true;
  }

  function startPage() {
    qa('[data-rv], [data-count], .vez[data-anim]').forEach(el => { if (!el.closest('.intro') && !el.closest('.mnav')) watch(el); });
  }

  const saved = params.get('lang') || store.get('mis-lang');
  if (saved && saved !== 'sr') setLang(saved);
  qa('.yr').forEach(y => { y.textContent = new Date().getFullYear(); });
  if (!runIntro()) startPage();
})();
