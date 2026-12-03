/* LDY site behaviour. Works without GSAP/Lenis (they only add motion). */
(() => {
  'use strict';
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const html = document.documentElement;
  const motion = html.classList.contains('motion');
  const gsap = window.gsap;
  const ST = window.ScrollTrigger;
  if (!gsap || !ST) html.classList.add('no-gsap'); else gsap.registerPlugin(ST);
  const EASE = 'power3.out';
  let lenis = null;

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- smooth scroll ---------- */
  const hdrH = () => parseFloat(getComputedStyle(html).getPropertyValue('--hdr')) || 64;
  if (motion && window.Lenis && gsap && ST) {
    lenis = new window.Lenis({ lerp: 0.115 });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
  }

  /* ---------- logo intro (once per session) ---------- */
  let introDone = Promise.resolve();
  const intro = $('#intro');
  if (intro && html.classList.contains('intro-on')) {
    if (!gsap) html.classList.remove('intro-on');
    else introDone = new Promise(res => {
      try { sessionStorage.setItem('ldy-intro', '1'); } catch (e) { /* private mode */ }
      if (lenis) lenis.stop();
      const S = sel => $$(sel, intro);
      const fillP = $('.intro__fill', intro), edge = $('.intro__edge', intro), o = { a: 100, b: 100 };
      const draw = () => { fillP.setAttribute('d', `M0 0H100V${o.a}Q50 ${o.b} 0 ${o.a}Z`); edge.setAttribute('d', `M0 ${o.a}Q50 ${o.b} 100 ${o.a}`); };
      const logo = $('.intro__logo', intro), shine = $('.intro__shine', intro);
      gsap.set(edge, { opacity: 0 });
      gsap.set(logo, { opacity: 0, scale: 0.8, filter: 'blur(12px)' });
      gsap.set(shine, { backgroundPosition: '130% 0' });
      const tl = gsap.timeline({
        defaults: { ease: EASE },
        onComplete() { html.classList.remove('intro-on'); intro.remove(); if (lenis) lenis.start(); res(); }
      });
      // the mark settles in, a light passes over it, then it flies to its place in the header as the curtain lifts
      tl.to(logo, { opacity: 1, scale: 1, filter: 'blur(0px)', duration: 0.95, ease: 'expo.out' }, 0.1)
        .to(shine, { backgroundPosition: '-30% 0', duration: 0.9, ease: 'power2.inOut' }, 0.75)
        .to(logo, { scale: 1.05, duration: 1.0, ease: 'none' }, 1.05)
        .add(() => {
          const t = $('.logo__img'), r = t && t.getBoundingClientRect();
          if (!r || !r.width) { gsap.to(logo, { opacity: 0, y: -60, duration: 0.5 }); return; }
          const w = logo.offsetWidth, h = logo.offsetHeight;
          gsap.to(logo, { x: r.left + r.width / 2 - innerWidth / 2, y: r.top + r.height / 2 - innerHeight / 2, scale: r.width / w, duration: 0.85, ease: 'power3.inOut' });
        }, 2.05)
        .to(edge, { opacity: 1, duration: 0.1 }, 2.2)
        .to(o, { b: -12, duration: 0.55, ease: 'power2.in', onUpdate: draw }, 2.2)
        .to(o, { a: 0, duration: 0.9, ease: 'power3.inOut', onUpdate: draw }, 2.25)
        .to(o, { b: 0, duration: 0.3, ease: 'power2.out', onUpdate: draw }, 2.85);
      const skip = () => tl.timeScale(5);
      intro.addEventListener('pointerdown', skip);
      addEventListener('keydown', skip, { once: true });
    });
  }

  /* ---------- curtain transition between sections ---------- */
  const wipe = $('#wipe');
  if (wipe && motion && gsap && lenis) {
    const wf = $('.wipe__fill', wipe), we = $('.wipe__edge', wipe), wcar = $('.wipe__logo', wipe);
    const o = { a: 100, b: 100, c: 100, d: 100 };
    const draw = () => {
      // covered band between the top edge (c, bulge d) and the bottom of the screen while rising; then the band leaves upward
      wf.setAttribute('d', `M0 ${o.a}Q50 ${o.b} 100 ${o.a}V${o.c}Q50 ${o.d} 0 ${o.c}Z`);
      we.setAttribute('d', `M0 ${o.a}Q50 ${o.b} 100 ${o.a}`);
    };
    let busy = false;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href^="#"]');
      if (!a || a.classList.contains('skip') || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const id = a.getAttribute('href').slice(1);
      const target = id === 'top' || !id ? document.body : document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      if (busy) return;
      busy = true;
      const jump = () => {
        lenis.scrollTo(target === document.body ? 0 : target, { offset: target === document.body ? 0 : -(hdrH() + 12), immediate: true, force: true });
        if (ST) ST.update();
        if (id && id !== 'top') history.replaceState(null, '', '#' + id);
      };
      Object.assign(o, { a: 100, b: 100, c: 100, d: 100 }); draw();
      wipe.classList.add('is-on');
      gsap.timeline({ onComplete() { wipe.classList.remove('is-on'); busy = false; } })
        .to(o, { b: 60, duration: 0.25, ease: 'power2.in', onUpdate: draw }, 0)
        .to(o, { a: 0, duration: 0.5, ease: 'power3.inOut', onUpdate: draw }, 0.02)
        .to(o, { b: 0, duration: 0.25, ease: 'power2.out', onUpdate: draw }, 0.3)
        .fromTo(wcar, { opacity: 0, scale: 0.86 }, { opacity: 1, scale: 1, duration: 0.3, ease: 'power2.out' }, 0.22)
        .to(wcar, { opacity: 0, scale: 1.06, duration: 0.25, ease: 'power2.in' }, 0.62)
        .add(jump, 0.56)
        .set(we, { opacity: 0 }, 0.56)
        .to(o, { d: 60, duration: 0.25, ease: 'power2.in', onUpdate: draw }, 0.6)
        .to(o, { c: 0, duration: 0.5, ease: 'power3.inOut', onUpdate: draw }, 0.62)
        .to(o, { d: 0, duration: 0.25, ease: 'power2.out', onUpdate: draw }, 0.9)
        .set(we, { opacity: 1 }, 1.15);
    });
  }

  /* ---------- header + mobile menu ---------- */
  const hdr = $('#hdr');
  const nav = $('#nav');
  const menuBtn = $('.hdr__menu');
  if (hdr && !document.body.classList.contains('page')) {
    const solid = () => hdr.classList.toggle('is-solid', scrollY > 24 || nav.classList.contains('is-open'));
    addEventListener('scroll', solid, { passive: true });
    solid();
    if (menuBtn) {
      const setMenu = open => {
        nav.classList.toggle('is-open', open);
        menuBtn.setAttribute('aria-expanded', open);
        $('use', menuBtn).setAttribute('href', open ? '#i-close' : '#i-menu');
        $('.sr', menuBtn).textContent = open ? 'סגירת התפריט' : 'תפריט';
        if (lenis) open ? lenis.stop() : lenis.start();
        document.body.style.overflow = open ? 'hidden' : '';
        solid();
        updateDock();
      };
      nav.setAttribute('data-lenis-prevent', '');
      menuBtn.addEventListener('click', () => setMenu(!nav.classList.contains('is-open')));
      nav.addEventListener('click', e => { if (e.target.closest('a')) setMenu(false); });
      addEventListener('keydown', e => {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) { setMenu(false); menuBtn.focus(); }
      });
      matchMedia('(min-width:1000px)').addEventListener('change', e => { if (e.matches) setMenu(false); });
    }
  }

  /* ---------- sticky mobile dock ---------- */
  const dock = $('#dock');
  let claimInView = false;
  function updateDock() {
    if (!dock) return;
    dock.classList.toggle('is-on', scrollY > 520 && !claimInView && !(nav && nav.classList.contains('is-open')));
  }
  if (dock) {
    addEventListener('scroll', updateDock, { passive: true });
    const claim = $('#claim');
    if (claim && 'IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { claimInView = e.isIntersecting; updateDock(); }, { rootMargin: '-25% 0px -25% 0px' }).observe(claim);
    }
  }

  /* ---------- the claim film: autoplay in the hero, scroll-driven in the journey ---------- */
  const fmtN = new Intl.NumberFormat('en-US');
  const filmSrc = ($('.film__svg') || {}).outerHTML || '';
  const SVGNS = 'http://www.w3.org/2000/svg';
  const mk = (tag, attrs, parent) => {
    const e = document.createElementNS(SVGNS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    parent.append(e);
    return e;
  };
  const rng = seed => () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  function city(g, seed, x0, x1, hmin, hmax, fill, lit) {
    g.textContent = '';
    const r = rng(seed);
    let d = '', w = '', x = x0;
    while (x < x1) {
      const bw = 26 + r() * 46, h = hmin + r() * (hmax - hmin);
      d += `M${Math.round(x)} 300v${-Math.round(h)}h${Math.round(bw)}v${Math.round(h)}Z`;
      if (lit) for (let wy = 300 - h + 10; wy < 288; wy += 14) for (let wx = x + 6; wx < x + bw - 8; wx += 12) if (r() > 0.6) w += `M${Math.round(wx)} ${Math.round(wy)}h5v7h-5Z`;
      x += bw + 6 + r() * 20;
    }
    mk('path', { d, fill }, g);
    if (lit) mk('path', { d: w, fill: '#FFFFFF', opacity: 0.55 }, g);
  }

  function buildFilm(P, loop) {
    const W = `#${P}-cam`;
    const q = sel => [].concat(sel).flatMap(x => x[0] === '.' ? [`${W} ${x}`, `#${P}-cell ${x}`] : [x.replace(/#f-/g, `#${P}-`)]);
    const el = n => $(`#${P}-${n}`);
    const cam = el('cam'), world = el('world'), far = el('far'), mid = el('mid'), fore = el('fore'), amount = el('amount');
    const C = '50% 50%';
    const dash = { strokeDasharray: 1, strokeDashoffset: 1 };
    const r = rng(7);
    const rr = (a, b) => a + r() * (b - a);

    /* generated scenery and particles */
    city(far, 11, -80, 1000, 40, 150, '#C3DAF0', false);
    city(mid, 29, -140, 1500, 24, 96, '#A5C3E2', true);
    const stars = el('stars'); stars.textContent = '';
    const fill = (name, n, make) => { const g = el(name); g.textContent = ''; return Array.from({ length: n }, (_, i) => make(g, i)); };
    const shards = fill('shards', 18, (g, i) => mk('path', { d: i % 2 ? 'M0-5l4 7-7 1Z' : 'M-4-3h8l-3 7Z', fill: i % 3 ? '#2A4468' : '#C9A24B' }, g));
    const smoke = fill('smoke', 7, g => mk('circle', { r: 11 }, g));
    const CONF = ['#E7C983', '#C9A24B', '#FFFFFF', '#4CC79A', '#F8E6B0'];
    const conf = fill('conf', 34, (g, i) => mk('rect', { x: -3, y: -5, width: 6, height: 10, rx: 1.5, fill: CONF[i % 5] }, g));

    /* camera: pan (c = world x at screen centre), zoom, vertical offset, with parallax layers */
    const camSet = (c, z, y) => {
      const x = 300 - c;
      gsap.set(world, { x, y }); gsap.set(fore, { x: x * 1.5, y }); gsap.set(mid, { x: x * 0.5, y: y * 0.5 }); gsap.set(far, { x: x * 0.2, y: y * 0.2 });
      gsap.set(cam, { svgOrigin: '300 238', scale: z });
    };
    camSet(1764, 0.94, 0);

    gsap.set(q('#f-mine'), { x: 1640, y: 300, opacity: 1 });
    gsap.set(q('#f-other'), { x: 2340, y: 300, opacity: 1 });
    gsap.set(q(['#f-skid', '#f-th1', '#f-th2', '#f-th3', '#f-th1g', '#f-th2g', '#f-th3g', '#f-folder-back', '.f-tick', '#f-bld-lines path', '#f-card-tick']), dash);
    gsap.set(q(['.f-speed', '.f-haz', '#f-dent', '#f-smoke circle', '#f-shards path', '#f-conf rect', '#f-cap3', '#f-bld text', '#f-wins rect', '#f-bld-fill', '.f-pulse', '#f-doc2', '#f-doc3', '#f-folder-front', '#f-env', '#f-card', '#f-rays', '.f-coin', '#f-comet', '#f-flash', '.f-focus']), { opacity: 0 });
    gsap.set(q('#f-dent'), { scale: 0.5, transformOrigin: '100% 50%' });
    gsap.set(q('.f-wheel'), { transformOrigin: C });
    gsap.set(q('#f-ring'), { scale: 0, opacity: 1, transformOrigin: C });
    gsap.set(q('#f-ring2'), { scale: 0, opacity: 1, transformOrigin: C });
    gsap.set(q('#f-burst'), { x: 1748, y: 262, scale: 0, opacity: 1, transformOrigin: C });
    gsap.set(q(['#f-smoke circle']), { x: 1752, y: 272, scale: 0.4, transformOrigin: C });
    gsap.set(q('#f-shards path'), { x: 1748, y: 262, transformOrigin: C });
    gsap.set(q('#f-pics'), { opacity: 1 });
    gsap.set(q('.f-ph'), { x: 1716, y: 246, scale: 0, transformOrigin: C });
    gsap.set(q('#f-cell'), { x: 446, y: 590, rotation: 10, opacity: 1, transformOrigin: C });
    gsap.set(q('#f-folder-back'), { fillOpacity: 0 });
    gsap.set(q('#f-folder-front'), { y: 24 });
    gsap.set(q(['#f-doc2', '#f-doc3']), { y: -80 });
    gsap.set(q('#f-dana'), { scale: 0, transformOrigin: C });
    gsap.set(q('.f-pulse'), { transformOrigin: C });
    gsap.set(q('#f-env'), { x: 1130, y: 250, transformOrigin: C });
    gsap.set(q('#f-bub1'), { x: 1010, y: 212, scale: 0, opacity: 1, transformOrigin: '70% 100%' });
    gsap.set(q('#f-bub2'), { x: 898, y: 230, scale: 0, opacity: 1, transformOrigin: '30% 100%' });
    gsap.set(q('#f-stamp'), { x: 740, y: 208, scale: 3, rotation: -12, opacity: 0, transformOrigin: C });
    gsap.set(q('#f-coins'), { opacity: 1 });
    gsap.set(q('.f-coin'), { x: 680, y: 300 });
    gsap.set(q('#f-rays'), { scale: 0.5, transformOrigin: C });
    gsap.set(q('#f-card'), { scaleX: 0.1, scaleY: 0.7, transformOrigin: C });
    gsap.set(q('#f-conf rect'), { x: 280, y: 196, transformOrigin: C });
    gsap.set(q('#f-bar1'), { y: -27, opacity: 1 });
    gsap.set(q('#f-bar2'), { y: 27, opacity: 1 });
    gsap.set(q('#f-fade'), { opacity: loop ? 1 : 0 });
    const count = { v: 0 };
    const paint = () => { amount.textContent = '₪' + fmtN.format(Math.round(count.v)); };
    paint();

    const tl = gsap.timeline({ paused: true, repeat: loop ? -1 : 0, repeatDelay: 0.2, defaults: { ease: EASE } });
    const camTo = (c, z, y, dur, at, ease = 'power2.inOut') => {
      const x = 300 - c;
      tl.to(world, { x, y, duration: dur, ease }, at).to(fore, { x: x * 1.5, y, duration: dur, ease }, at)
        .to(mid, { x: x * 0.5, y: y * 0.5, duration: dur, ease }, at).to(far, { x: x * 0.2, y: y * 0.2, duration: dur, ease }, at)
        .to(cam, { scale: z, duration: dur, ease }, at);
    };
    const shake = (amp, at, dur = 0.5) => tl.to(cam, { keyframes: { x: [0, -amp, amp * 0.8, -amp * 0.55, amp * 0.3, 0], y: [0, amp * 0.7, -amp * 0.5, amp * 0.3, -amp * 0.15, 0] }, duration: dur, ease: 'none' }, at);
    /* move things along a thread path */
    const along = (els, pathName, dur, at, { ease = 'power2.inOut', stagger = 0, lift = 0 } = {}) => {
      const path = el(pathName), len = path.getTotalLength();
      $$(q(els).join(',')).forEach((node, i) => {
        const o = { p: 0 };
        tl.to(o, { p: 1, duration: dur, ease, onUpdate() { const pt = path.getPointAtLength(o.p * len); gsap.set(node, { x: pt.x, y: pt.y - lift }); } }, at + i * stagger);
      });
    };
    const thread = (n, dur, at) => {
      tl.to(q([`#f-th${n}`, `#f-th${n}g`]), { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, at)
        .to(q('#f-comet'), { opacity: 1, duration: 0.15, ease: 'none' }, at)
        .to(q('#f-comet'), { opacity: 0, duration: 0.25, ease: 'none' }, at + dur - 0.05);
      along('#f-comet', `th${n}`, dur, at);
    };
    const flash = (v, at, out = 0.4) => tl.to(q('#f-flash'), { opacity: v, duration: 0.05, ease: 'none' }, at).to(q('#f-flash'), { opacity: 0, duration: out, ease: 'power2.out' }, at + 0.05);

    /* 1 — stopped at a red light, hit from behind */
    tl.addLabel('s0', 0);
    if (loop) tl.to(q('#f-fade'), { opacity: 0, duration: 0.6, ease: 'none' }, 0);
    tl.to(q('#f-mine .f-body'), { y: -1.2, duration: 0.11, repeat: 11, yoyo: true, ease: 'sine.inOut' }, 0.1)
      .to(q('#f-other'), { x: 2010, duration: 0.85, ease: 'power1.in' }, 0.3)
      .to(q('#f-other .f-wheel'), { rotation: -900, duration: 0.85, ease: 'power1.in' }, 0.3)
      .to(q('.f-speed'), { opacity: 0.8, duration: 0.25, ease: 'none' }, 0.35)
      .to(q('.f-speed'), { opacity: 0, duration: 0.2, ease: 'none' }, 1.1)
      .to(q('#f-other'), { x: 1856, duration: 0.45, ease: 'power1.out' }, 1.15)
      .to(q('#f-other .f-body'), { rotation: 2.5, transformOrigin: '0% 100%', duration: 0.2 }, 1.15)
      .to(q('#f-skid'), { strokeDashoffset: 0, duration: 0.45, ease: 'power1.out' }, 1.15)
      .to(q('#f-bar1'), { y: 0, duration: 0.5 }, 0.9).to(q('#f-bar2'), { y: 0, duration: 0.5 }, 0.9);
    camTo(1748, 1.24, -18, 1.3, 0.3, 'power2.in');
    flash(0.6, 1.6);
    shake(11, 1.6, 0.6);
    tl.to(cam, { scale: 1.36, duration: 0.1, ease: 'power2.out' }, 1.6).to(cam, { scale: 1.2, duration: 0.7, ease: 'power2.out' }, 1.7)
      .to(q('#f-burst'), { scale: 1.3, duration: 0.2, ease: 'power4.out' }, 1.6)
      .to(q('#f-burst'), { opacity: 0, scale: 1.9, duration: 0.35, ease: 'power1.in' }, 1.8)
      .to(q('#f-ring'), { scale: 9, opacity: 0, duration: 0.7, ease: 'power2.out' }, 1.6)
      .to(q('#f-mine'), { x: 1606, rotation: -3, duration: 0.14, ease: 'power3.out', transformOrigin: '50% 100%' }, 1.6)
      .to(q('#f-mine'), { x: 1624, rotation: 0, duration: 1, ease: 'elastic.out(1,.4)' }, 1.74)
      .to(q('#f-mine .f-wheel'), { rotation: -40, duration: 0.5 }, 1.6)
      .to(q('#f-dent'), { opacity: 1, scale: 1, duration: 0.25, ease: 'back.out(3)' }, 1.62)
      .to(q('#f-other'), { x: 1874, duration: 0.6, ease: 'power2.out' }, 1.6)
      .to(q('#f-other .f-body'), { rotation: 0, duration: 0.5, ease: 'elastic.out(1,.5)' }, 1.6)
      .to(q('#f-other .f-beam'), { opacity: 0.25, duration: 0.08, repeat: 5, yoyo: true, ease: 'none' }, 1.62)
      .to(q('.f-haz'), { opacity: 1, duration: 0.24, repeat: 13, yoyo: true, ease: 'steps(1)' }, 2.05);
    shards.forEach(s => {
      const vx = rr(-150, 110), up = rr(30, 120), d = rr(0.7, 1.15);
      tl.to(s, { opacity: 1, duration: 0.01 }, 1.6)
        .to(s, { x: 1748 + vx, rotation: rr(-540, 540), duration: d, ease: 'power1.out' }, 1.6)
        .to(s, { y: 262 - up, duration: d * 0.4, ease: 'power2.out' }, 1.6)
        .to(s, { y: 300, duration: d * 0.6, ease: 'power2.in' }, 1.6 + d * 0.4)
        .to(s, { opacity: 0, duration: 0.3, ease: 'none' }, 1.6 + d);
    });
    smoke.forEach((s, i) => {
      const at = 1.66 + i * 0.13;
      tl.to(s, { opacity: 0.34, duration: 0.25, ease: 'none' }, at)
        .to(s, { x: 1752 + rr(-36, 44), y: rr(150, 205), scale: rr(2, 3.4), duration: 1.7, ease: 'power1.out' }, at)
        .to(s, { opacity: 0, duration: 1.1, ease: 'none' }, at + 0.6);
    });
    tl.to(q('#f-other'), { opacity: 0.35, x: 1930, duration: 0.9, ease: 'power2.inOut' }, 2.2)
      .to(q('#f-bar1'), { y: -27, duration: 0.5 }, 2.4).to(q('#f-bar2'), { y: 27, duration: 0.5 }, 2.4);

    /* 2 — photographing the damage */
    tl.addLabel('s1', 2.9);
    camTo(1672, 1.42, -20, 0.9, 2.9);
    tl.to(q('#f-cell'), { y: 286, rotation: -5, duration: 0.7, ease: 'back.out(1.3)' }, 3.0)
      .to(q('.f-rec'), { opacity: 0.2, duration: 0.2, repeat: 5, yoyo: true, ease: 'none' }, 3.2)
      .fromTo(q('.f-focus'), { scale: 2.2, opacity: 0, transformOrigin: C }, { scale: 1, opacity: 1, duration: 0.45, ease: 'power3.out' }, 3.45)
      .to(q('.f-shut'), { scale: 0.7, transformOrigin: C, duration: 0.1, repeat: 1, yoyo: true, ease: 'none' }, 3.95);
    flash(0.92, 4.02, 0.5);
    [[1668, 208, -11], [1704, 198, 3], [1740, 210, 12]].forEach(([x, y, rot], i) => {
      tl.to($$(`${W} .f-ph`)[i], { x, y, rotation: rot, scale: 1, duration: 0.5, ease: 'back.out(2)' }, 4.08 + i * 0.09);
    });
    tl.to(q('.f-focus'), { opacity: 0, duration: 0.2 }, 4.1)
      .to(q('#f-cell'), { y: 600, rotation: 10, duration: 0.5, ease: 'power2.in' }, 4.55);

    /* 3 — Dana opens the case file */
    tl.addLabel('s2', 5.2);
    camTo(1470, 0.96, 0, 0.8, 5.2, 'power2.in');
    camTo(1228, 1.22, -8, 1.0, 6.0, 'power2.out');
    thread(1, 1.5, 5.25);
    tl.to(q('.f-ph'), { x: 1690, y: 228, rotation: 0, scale: 0.8, duration: 0.3, stagger: 0.08, ease: 'power2.in' }, 5.2);
    along('.f-ph', 'th1', 1.25, 5.5, { stagger: 0.1, lift: 22 });
    tl.to(q('#f-folder-back'), { strokeDashoffset: 0, duration: 0.8, ease: 'power2.inOut' }, 6.2)
      .to(q('#f-folder-back'), { fillOpacity: 1, duration: 0.3 }, 6.85)
      .to(q('#f-folder-front'), { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.4)' }, 6.95)
      .to(q('.f-ph'), { x: 1226, y: 240, scale: 0.5, duration: 0.35, stagger: 0.1, ease: 'power2.in' }, 7.0)
      .to(q('.f-ph'), { opacity: 0, duration: 0.08, stagger: 0.1, ease: 'none' }, 7.3)
      .to(q('#f-folder-front'), { scale: 1.04, transformOrigin: C, duration: 0.12, repeat: 5, yoyo: true, ease: 'sine.inOut' }, 7.3)
      .to(q('#f-doc2'), { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.3)' }, 7.35)
      .to(q('#f-doc3'), { opacity: 1, y: 0, duration: 0.5, ease: 'back.out(1.3)' }, 7.5)
      .to(q('#f-dana'), { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 7.6)
      .fromTo(q('.f-pulse'), { scale: 1, opacity: 0.8 }, { scale: 2.5, opacity: 0, duration: 1, stagger: 0.35, ease: 'power2.out', immediateRender: false }, 7.85)
      .to(q('.f-tick'), { strokeDashoffset: 0, duration: 0.3, stagger: 0.2, ease: 'power2.out' }, 7.9)
      .to(q('#f-cap3'), { opacity: 1, duration: 0.4 }, 8.0);

    /* 4 — with the insurer */
    tl.addLabel('s3', 9.0);
    camTo(1040, 0.96, 0, 0.8, 9.0, 'power2.in');
    camTo(884, 1.12, 0, 0.9, 9.8, 'power2.out');
    thread(2, 1.4, 9.05);
    tl.to(q('#f-env'), { opacity: 1, duration: 0.15 }, 9.05);
    along('#f-env', 'th2', 1.4, 9.05, { lift: 16 });
    tl.to(q('#f-env'), { rotation: -8, duration: 0.35, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 9.05)
      .to(q('#f-env'), { opacity: 0, scale: 0.4, duration: 0.2 }, 10.4)
      .to(q('#f-bld-lines path'), { strokeDashoffset: 0, duration: 0.8, stagger: 0.12, ease: 'power2.inOut' }, 9.5)
      .to(q('#f-bld-fill'), { opacity: 1, duration: 0.5, ease: 'none' }, 10.1)
      .to(q('#f-bld text'), { opacity: 1, duration: 0.4 }, 10.3)
      .to(q('#f-wins rect'), { opacity: 1, duration: 0.18, stagger: { each: 0.05, from: 'end' } }, 10.4)
      .to(q('#f-bub1'), { scale: 1, duration: 0.4, ease: 'back.out(2.2)' }, 10.7)
      .to(q('#f-bub2'), { scale: 1, duration: 0.4, ease: 'back.out(2.2)' }, 11.15)
      .to(q('#f-bub2 circle'), { y: -4, duration: 0.2, stagger: 0.09, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 11.4)
      .to(q('#f-bub1'), { scale: 1.14, duration: 0.18, repeat: 1, yoyo: true, ease: 'sine.inOut' }, 11.85)
      .to(q(['#f-bub1', '#f-bub2']), { scale: 0, duration: 0.3, ease: 'back.in(2)' }, 12.3)
      .to(q('#f-stamp'), { opacity: 1, scale: 1, duration: 0.26, ease: 'power4.in' }, 12.4)
      .to(q('#f-ring2'), { scale: 9, opacity: 0, duration: 0.8, ease: 'power2.out' }, 12.66)
      .to(q('#f-wins rect'), { fill: '#C9A24B', duration: 0.12, repeat: 3, yoyo: true, stagger: 0.02, ease: 'none' }, 12.66)
      .to(q('#f-bld'), { keyframes: { y: [0, 5, -2, 0] }, duration: 0.3, ease: 'none' }, 12.66);
    shake(5, 12.66, 0.4);

    /* 5 — payment received */
    tl.addLabel('s4', 13.4);
    camTo(540, 0.96, 0, 0.7, 13.4, 'power2.in');
    camTo(292, 1.1, 0, 0.9, 14.1, 'power2.out');
    thread(3, 1.2, 13.45);
    tl.to(q('.f-coin'), { opacity: 1, duration: 0.08, stagger: 0.1 }, 13.9);
    along('.f-coin', 'th3', 0.9, 13.9, { stagger: 0.1, ease: 'power1.inOut' });
    tl.to(q('.f-coin'), { rotation: 360, transformOrigin: C, duration: 0.9, stagger: 0.1, ease: 'none' }, 13.9)
      .to(q('.f-coin'), { opacity: 0, scale: 0.4, transformOrigin: C, duration: 0.12, stagger: 0.1 }, 14.76)
      .to(q('#f-rays'), { opacity: 0.11, scale: 1, duration: 0.7 }, 14.7)
      .to(q('#f-rays'), { rotation: 150, duration: 4.4, ease: 'none' }, 14.7)
      .to(q('#f-card'), { opacity: 1, duration: 0.2, ease: 'none' }, 14.7)
      .to(q('#f-card'), { scaleX: 1, scaleY: 1, duration: 0.8, ease: 'back.out(1.8)' }, 14.7)
      .to(q('#f-card-tick'), { strokeDashoffset: 0, duration: 0.4, ease: 'power2.inOut' }, 15.2)
      .fromTo(count, { v: 0 }, { v: 40000, duration: 1.6, ease: 'power2.out', onUpdate: paint }, 15.1);
    flash(0.25, 15.25, 0.5);
    conf.forEach(c => {
      const vx = rr(-210, 210), up = rr(40, 170), d = rr(1.3, 2.1);
      tl.to(c, { opacity: 1, duration: 0.01 }, 15.25)
        .to(c, { x: 280 + vx, rotation: rr(-720, 720), scaleX: rr(0.3, 1), duration: d, ease: 'power1.out' }, 15.25)
        .to(c, { y: 196 - up, duration: d * 0.32, ease: 'power2.out' }, 15.25)
        .to(c, { y: 196 + rr(120, 220), duration: d * 0.68, ease: 'power1.in' }, 15.25 + d * 0.32)
        .to(c, { opacity: 0, duration: 0.35, ease: 'none' }, 15.25 + d - 0.35);
    });
    tl.to(q('#f-card'), { y: -5, duration: 1.1, repeat: 1, yoyo: true, ease: 'sine.inOut' }, 16.6);
    if (loop) tl.to(q('#f-fade'), { opacity: 1, duration: 0.6, ease: 'none' }, 19.1);
    else tl.to({}, { duration: 0.1 }, 17.6);

    return { tl, paint, starts: ['s0', 's1', 's2', 's3', 's4'].map(l => tl.labels[l]), ends: [2.85, 5.15, 8.95, 13.35, 18.8] };
  }
  const sceneAt = (f) => { const t = f.tl.time(); let i = 0; f.starts.forEach((s, k) => { if (t >= s - 0.02) i = k; }); return i; };

  function heroFilm() {
    const root = $('#film');
    if (!root) return;
    if (!gsap) { root.classList.add('film--ready'); return; }
    const f = buildFilm('f', true), tl = f.tl;
    const chips = $$('.film__steps button', root);
    const toggle = $('.film__toggle', root);
    let shown = -1;
    const cap = $('.film__cap', root), stops = $$('#journey .stop__body');
    const caption = i => {
      const st = stops[i];
      if (!cap || !st) return;
      const h = $('h3', st), d = $('p:not(.stop__k):not(.stop__aside)', st);
      $('.film__cap-n', cap).textContent = (i + 1) + ' / 5';
      $('strong', cap).textContent = h ? h.textContent : '';
      $('p > span', cap).textContent = d ? d.textContent : '';
      cap.classList.remove('is-in'); void cap.offsetWidth; cap.classList.add('is-in');
    };
    const mark = () => {
      const i = sceneAt(f);
      if (i === shown) return;
      shown = i;
      caption(i);
      chips.forEach((b, k) => {
        b.classList.toggle('is-on', k === i);
        b.classList.toggle('is-done', k < i);
        if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
    };
    tl.eventCallback('onUpdate', () => { mark(); f.paint(); });
    let userPaused = false, visible = true;
    const sync = () => { if (motion) (userPaused || !visible || document.hidden || html.classList.contains('intro-on')) ? tl.pause() : tl.play(); };
    const setPaused = p => {
      userPaused = p;
      toggle.setAttribute('aria-pressed', p);
      $('use', toggle).setAttribute('href', p ? '#i-play' : '#i-pause');
      $('.sr', toggle).textContent = p ? 'הפעלת ההמחשה' : 'השהיית ההמחשה';
      sync();
    };
    toggle.addEventListener('click', () => setPaused(!userPaused));
    chips.forEach((b, i) => b.addEventListener('click', () => {
      if (motion) { tl.time(f.starts[i] + 0.02); setPaused(false); }
      else { tl.pause(f.ends[i]); mark(); f.paint(); }
    }));
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync(); }, { threshold: 0.15 }).observe(root);
    }
    document.addEventListener('visibilitychange', sync);
    root.classList.add('film--ready');
    if (motion) { tl.pause(0.01); introDone.then(() => { tl.play(0); sync(); }); } else { tl.pause(f.ends[4]); mark(); f.paint(); }
  }
  heroFilm();

  /* the journey as pinned cinema: scroll position is the playhead */
  function cinema() {
    const sec = $('#journey'), host = $('.journey__stage'), src = $('.film__svg');
    if (!sec || !host || !src || !filmSrc || !gsap || !ST || !motion) return false;
    host.innerHTML = filmSrc
      .replace(/id="f-/g, 'id="j-').replace(/#f-/g, '#j-').replace(/id="film-/g, 'id="jfilm-')
      .replace('role="img" aria-labelledby="film-t film-d"', 'aria-hidden="true"');
    const f = buildFilm('j', false);
    sec.classList.add('journey--cine');
    const stops = $$('.stop', sec), num = $('#cine-n'), bar = $('#cine-bar');
    let cur = -1;
    const set = i => {
      if (i === cur) return;
      cur = i;
      stops.forEach((s, k) => { s.classList.toggle('is-cur', k === i); s.classList.add('is-on'); });
      num.textContent = '0' + (i + 1);
    };
    set(0);
    ST.create({
      trigger: sec, start: 'top top', end: '+=460%', pin: true, anticipatePin: 1, scrub: 0.8, animation: f.tl,
      onUpdate: self => { bar.style.transform = `scaleX(${self.progress})`; }
    });
    f.tl.eventCallback('onUpdate', () => { set(sceneAt(f)); f.paint(); });
    return true;
  }
  const cine = cinema();

  /* ---------- scroll choreography ---------- */
  function choreography() {
    if (!gsap || !ST || !motion) return;

    $$('[data-split]').forEach(el => {
      const text = el.textContent.trim();
      el.setAttribute('aria-label', text);
      el.innerHTML = text.split(/\s+/).map(w => `<span class="w" aria-hidden="true"><i>${w}</i></span>`).join(' ');
      const parts = $$('.w>i', el);
      gsap.set(parts, { yPercent: 115 });
      gsap.to(parts, { yPercent: 0, duration: 1, ease: 'power4.out', stagger: 0.07, scrollTrigger: { trigger: el, start: 'top 88%', once: true } });
    });
    $$('[data-reveal]').forEach(el => {
      gsap.to(el, { opacity: 1, y: 0, duration: 0.9, ease: EASE, delay: 0.15, scrollTrigger: { trigger: el, start: 'top 90%', once: true } });
    });
    $$('[data-reveal-group]').forEach(el => {
      gsap.to(el.children, { opacity: 1, y: 0, duration: 0.9, ease: EASE, stagger: 0.09, scrollTrigger: { trigger: el, start: 'top 84%', once: true } });
    });

    // the gold thread through the journey
    const thread = $('.thread');
    if (thread && !cine) {
      gsap.to('.thread__line i', { scaleY: 1, ease: 'none', scrollTrigger: { trigger: thread, start: 'top 62%', end: 'bottom 62%', scrub: 0.5 } });
      const stops = $$('.stop', thread);
      const status = () => {};
      stops.forEach(stop => {
        ST.create({
          trigger: stop, start: 'top 64%',
          onEnter: () => { stop.classList.add('is-on'); const c = $('[data-count]', stop); if (c) countUp(c); status(); },
          onLeaveBack: () => { stop.classList.remove('is-on'); status(); }
        });
      });
    }

    // pinned "how it works"
    const steps = $$('.steps li');
    const sheets = $$('.sheet');
    const setStep = i => {
      steps.forEach((s, k) => s.classList.toggle('is-on', k === i));
      sheets.forEach((s, k) => { s.dataset.pos = k < i ? -1 : k - i; });
    };
    gsap.matchMedia().add('(min-width:1000px)', () => {
      setStep(0);
      const pin = ST.create({
        trigger: '.process', start: 'top top', end: '+=170%', pin: true, anticipatePin: 1,
        onUpdate: self => setStep(Math.min(2, Math.floor(self.progress * 3)))
      });
      return () => { pin.kill(); steps.forEach(s => s.classList.add('is-on')); sheets.forEach(s => delete s.dataset.pos); };
    });
    if (!matchMedia('(min-width:1000px)').matches) steps.forEach(s => s.classList.add('is-on'));

    // magnetic primary actions (mouse only)
    if (matchMedia('(hover:hover) and (pointer:fine)').matches) {
      $$('[data-magnetic]').forEach(btn => {
        const xTo = gsap.quickTo(btn, 'x', { duration: 0.5, ease: 'power3.out' });
        const yTo = gsap.quickTo(btn, 'y', { duration: 0.5, ease: 'power3.out' });
        btn.addEventListener('pointermove', e => {
          const r = btn.getBoundingClientRect();
          xTo((e.clientX - (r.left + r.width / 2)) * 0.28);
          yTo((e.clientY - (r.top + r.height / 2)) * 0.4);
        });
        btn.addEventListener('pointerleave', () => { xTo(0); yTo(0); });
      });
    }

    // velocity marquee
    const row = $('.marq__row');
    if (row) {
      const unit = row.innerHTML;
      row.innerHTML = unit.repeat(6);
      let x = 0, dir = -1, last = scrollY, half = 0;
      const measure = () => { half = row.scrollWidth / 6; };
      measure(); addEventListener('resize', measure);
      gsap.ticker.add(() => {
        const dy = scrollY - last; last = scrollY;
        if (dy) dir = dy > 0 ? -1 : 1;
        x += dir * (0.6 + Math.min(40, Math.abs(dy)) * 0.5);
        if (x <= -half) x += half; if (x > 0) x -= half;
        row.style.transform = `translate3d(${x}px,0,0)`;
      });
    }
    // cursor
    const cur = $('.cur');
    if (cur && matchMedia('(hover:hover) and (pointer:fine)').matches) {
      const cx = gsap.quickTo(cur, 'x', { duration: 0.35, ease: 'power3.out' });
      const cy = gsap.quickTo(cur, 'y', { duration: 0.35, ease: 'power3.out' });
      addEventListener('pointermove', e => { cur.classList.add('is-live'); cx(e.clientX); cy(e.clientY); }, { passive: true });
      document.addEventListener('pointerover', e => {
        const hit = e.target.closest('a,button,label,input,textarea,.rev');
        gsap.to(cur, { scale: hit ? 4.2 : 1, duration: 0.35, ease: 'power3.out' });
      });
      document.documentElement.addEventListener('pointerleave', () => cur.classList.remove('is-live'));
    }

    addEventListener('load', () => ST.refresh());
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => ST.refresh());
  }
  function countUp(el) {
    if (el.dataset.done || !gsap) return;
    el.dataset.done = '1';
    const to = Number(el.dataset.count), o = { v: 0 }, f = new Intl.NumberFormat('en-US');
    gsap.to(o, { v: to, duration: 1.6, ease: 'power2.out', onUpdate: () => { el.textContent = f.format(Math.round(o.v)); } });
  }
  choreography();

  /* ---------- reviews carousel ---------- */
  const track = $('#car-track');
  if (track) {
    const cards = $$('.rev', track);
    const [prev, next] = $$('.car__btn');
    const pos = $('.car__pos');
    const update = () => {
      const b = track.getBoundingClientRect();
      const seen = cards.flatMap((c, i) => {
        const r = c.getBoundingClientRect();
        return r.left >= b.left - 4 && r.right <= b.right + 4 ? [i + 1] : [];
      });
      if (!seen.length) return;
      const a = seen[0], z = seen[seen.length - 1];
      prev.disabled = a === 1;
      next.disabled = z === cards.length;
      pos.textContent = a === z ? `${a} מתוך ${cards.length}` : `${a}–${z} מתוך ${cards.length}`;
    };
    const go = dir => {
      const step = cards[0].getBoundingClientRect().width + 20;
      track.scrollBy({ left: -dir * step, behavior: motion ? 'smooth' : 'auto' });
    };
    prev.addEventListener('click', () => go(-1));
    next.addEventListener('click', () => go(1));
    track.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') { e.preventDefault(); go(1); }
      if (e.key === 'ArrowRight') { e.preventDefault(); go(-1); }
    });
    track.addEventListener('scroll', update, { passive: true });
    if ('ResizeObserver' in window) new ResizeObserver(update).observe(track);
    update();
  }

  /* ---------- FAQ accordion ---------- */
  $$('.acc button').forEach(btn => {
    const panel = document.getElementById(btn.getAttribute('aria-controls'));
    btn.addEventListener('click', () => {
      const open = btn.getAttribute('aria-expanded') !== 'true';
      btn.setAttribute('aria-expanded', open);
      panel.classList.toggle('is-open', open);
      if (ST) setTimeout(() => ST.refresh(), 550);
    });
  });

  /* ---------- claim form ---------- */
  const form = $('#claim-form');

  // ---------- the film: three push-in shots, one per scroll step ----------
  /* one film behind the whole page: accident, Dana, payout, running as one continuous story */
  (function film() {
    const host = $('#bgf'), btn = $('#bgf-toggle'), bank = $('#bank'), live = $('#live');
    if (!host) return;
    const N = 3, k = matchMedia('(max-width:760px)').matches ? 'fm' : 'fd';
    const steps = $$('.story__step'), lines = $$('.story__line');
    const scenes = [$('.bgf__s', host)];
    for (let i = 1; i < N; i++) {
      const d = document.createElement('div'); d.className = 'bgf__s';
      const im = new Image(); im.alt = ''; im.decoding = 'async'; im.dataset.src = 'assets/film/' + k + (i + 1) + '.webp';
      d.appendChild(im); host.appendChild(d); scenes.push(d);
    }
    let paused = false, cur = 0, handing = false, raf = 0;
    const vids = [];
    const can = () => !paused && !document.hidden;
    const mark = i => {
      scenes.forEach((s, n) => s.classList.toggle('is-on', n === i));
      steps.forEach((s, n) => { s.classList.toggle('is-on', n === i); s.classList.toggle('is-done', n < i); if (n !== i) s.style.removeProperty('--p'); });
      lines.forEach((l, n) => l.classList.toggle('is-on', n === i));
      if (bank && i !== 2) bank.classList.remove('is-on');
      if (live) live.dataset.s = i;
    };
    const go = i => {
      const prev = cur, v = vids[i];
      cur = i; handing = false; mark(i);
      if (v) { try { v.currentTime = 0; v.playbackRate = [1.4, 1.2, 1.05][i] || 1; } catch (e) {} if (can()) { const pr = v.play(); if (pr) pr.catch(() => {}); } }
      if (prev !== i) setTimeout(() => { const o = vids[prev]; if (o && cur !== prev) o.pause(); }, 1000);
    };
    const tick = () => {
      raf = can() ? requestAnimationFrame(tick) : 0;
      const v = vids[cur];
      if (!v || !v.duration) return;
      if (steps[cur]) steps[cur].style.setProperty('--p', Math.min(1, v.currentTime / v.duration).toFixed(3));
      if (bank) bank.classList.toggle('is-on', cur === 2 && v.currentTime > 1.1);
      if (!handing && v.currentTime >= v.duration - 0.9) { const n = (cur + 1) % N; if (vids[n]) { handing = true; go(n); } }
    };
    const run = () => { if (can() && !raf) raf = requestAnimationFrame(tick); const v = vids[cur]; if (v && can() && v.paused) { const pr = v.play(); if (pr) pr.catch(() => {}); } };
    const load = i => {
      const im = $('img[data-src]', scenes[i]); if (im) { im.src = im.dataset.src; delete im.dataset.src; }
      const v = document.createElement('video');
      v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('muted', ''); v.preload = 'auto'; v.tabIndex = -1; v.disablePictureInPicture = true;
      v.addEventListener('loadeddata', () => { v.classList.add('is-ready'); if (i === cur) run(); if (i + 1 < N) load(i + 1); }, { once: true });
      v.addEventListener('ended', () => { if (cur === i) go(vids[(i + 1) % N] ? (i + 1) % N : i); });
      fetch('assets/film/' + k + (i + 1) + '.mp4').then(r => r.blob()).then(b => { v.src = URL.createObjectURL(b); scenes[i].appendChild(v); vids[i] = v; }).catch(() => {});
    };
    steps.forEach((s, i) => { const b = $('button', s); if (b) b.addEventListener('click', () => { go(i); run(); }); });
    document.addEventListener('visibilitychange', () => { const v = vids[cur]; if (document.hidden) { if (v) v.pause(); } else run(); });
    if (btn) {
      const paint = () => { btn.classList.toggle('is-paused', paused); $('.sr', btn).textContent = paused ? 'הפעלת הסרטון' : 'השהיית הסרטון'; };
      btn.hidden = false; paint();
      btn.addEventListener('click', () => {
        paused = !paused;
        paint();
        const v = vids[cur];
        if (paused) { if (v) v.pause(); } else run();
      });
    }
    const start = () => setTimeout(() => load(0), 400);
    if (document.readyState === 'complete') start(); else addEventListener('load', start, { once: true });
  })();

  if (form) claimForm();

  function claimForm() {
    const KEY = 'ldy-claim-draft-v1';
    const panels = $$('.fs', form);
    const stepsEl = $$('#prog-steps li');
    const fill = $('#prog-fill');
    const nextBtn = $('#claim-next');
    const backBtn = $('#claim-back');
    const alertEl = $('#form-alert');
    const savedEl = $('#saved');
    const draftEl = $('#draft');
    const labels = ['המשך לפרטי האירוע', 'המשך לצד ג׳ ולמצב הרכב', 'המשך לאישור', 'שליחה והמשך לייפוי כוח'];
    const today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    let step = 0;

    panels.forEach(p => { p.disabled = false; });
    $('#f-date').max = today;

    /* conditional fields */
    const groups = [...new Set($$('[data-shows]', form).map(i => i.name))];
    function applyConditions() {
      groups.forEach(name => {
        const inputs = $$(`input[name="${name}"]`, form);
        const active = (inputs.find(i => i.checked) || {}).dataset?.shows;
        inputs.map(i => i.dataset.shows).filter(Boolean).forEach(key => {
          $$(`[data-cond="${key}"]`, form).forEach(box => {
            const show = key === active;
            box.hidden = !show;
            $$('input,textarea', box).forEach(c => { c.disabled = !show; });
            if (!show) setError(box, '');
          });
        });
      });
    }

    /* inline validation */
    const labelOf = box => {
      const l = $('label, legend', box);
      if (!l) return '';
      const c = l.cloneNode(true);
      $$('.opt, a', c).forEach(n => n.remove());
      return c.textContent.trim().replace(/[?:]$/, '');
    };
    function setError(box, msg) {
      let err = $('.err', box);
      const controls = $$('input,textarea', box);
      box.classList.toggle('is-bad', !!msg);
      if (!msg) {
        if (err) err.remove();
        controls.forEach(c => c.removeAttribute('aria-invalid'));
        return;
      }
      if (!err) {
        err = document.createElement('p');
        err.className = 'err';
        err.id = 'err-' + (controls[0].id || controls[0].name);
        box.append(err);
        controls.forEach(c => {
          const d = (c.getAttribute('aria-describedby') || '').split(' ').filter(Boolean);
          if (!d.includes(err.id)) c.setAttribute('aria-describedby', [...d, err.id].join(' '));
        });
      }
      err.textContent = msg;
      controls.forEach(c => c.setAttribute('aria-invalid', 'true'));
    }
    function check(box) {
      if (box.hidden) return '';
      if (box.classList.contains('seg')) {
        const inputs = $$('input', box);
        if (box.hasAttribute('data-required') && !inputs.some(i => i.checked)) return 'צריך לבחור אחת מהאפשרויות.';
        return '';
      }
      const el = $('input,textarea', box);
      if (!el || el.disabled) return '';
      if (el.type === 'checkbox') return el.required && !el.checked ? 'כדי להמשיך צריך לאשר את שמירת הפרטים.' : '';
      if (el.type === 'file') {
        if ([...el.files].some(f => f.size > 64 * 1024 * 1024)) return 'קובץ אחד גדול מ־64MB. נסו קובץ קטן יותר.';
        return '';
      }
      const v = el.value.trim();
      if (el.required && !v) return 'צריך למלא: ' + labelOf(box) + '.';
      if (!v) return '';
      if (el.name === 'phone') {
        const digits = v.replace(/\D/g, '');
        if (digits.length < 9 || digits.length > 13) return 'מספר הטלפון קצר או ארוך מדי. לדוגמה: 050-123-4567.';
      }
      if (el.type === 'email' && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return 'כתובת האימייל לא תקינה. לדוגמה: name@example.com.';
      if (el.type === 'date' && v > today) return 'תאריך האירוע לא יכול להיות בעתיד.';
      return '';
    }
    const boxesOf = panel => $$('.f', panel);
    function validateStep(i) {
      const bad = [];
      boxesOf(panels[i]).forEach(box => {
        const msg = check(box);
        setError(box, msg);
        if (msg) bad.push(box);
      });
      if (bad.length) {
        alertEl.hidden = false;
        alertEl.textContent = bad.length === 1 ? 'נשאר שדה אחד לתיקון לפני שממשיכים.' : `נשארו ${bad.length} שדות לתיקון לפני שממשיכים.`;
        const first = $('input,textarea', bad[0]);
        first.focus({ preventScroll: true });
        first.scrollIntoView({ block: 'center', behavior: motion ? 'smooth' : 'auto' });
      } else {
        alertEl.hidden = true;
        alertEl.textContent = '';
      }
      return !bad.length;
    }
    form.addEventListener('focusout', e => {
      const box = e.target.closest('.f');
      if (!box || box.classList.contains('seg') || e.target.type === 'file') return;
      setError(box, check(box));
    });
    form.addEventListener('input', e => {
      const box = e.target.closest('.f');
      if (box && box.classList.contains('is-bad') && !check(box)) setError(box, '');
      queueSave();
    });
    form.addEventListener('change', e => {
      if (e.target.matches('[type=radio],[type=checkbox]')) {
        applyConditions();
        const box = e.target.closest('.f');
        if (box) setError(box, check(box));
      }
      queueSave();
    });

    /* file pickers */
    $$('input[type=file]', form).forEach(input => {
      const box = input.closest('.f');
      const list = $('.up__list', box);
      let kept = [];
      const put = list => { kept = list.slice(); const dt = new DataTransfer(); kept.forEach(f => dt.items.add(f)); input.files = dt.files; };
      input._kept = () => kept;
      const render = () => {
        list.innerHTML = '';
        [...input.files].forEach((file, i) => {
          const li = document.createElement('li');
          const name = document.createElement('span');
          name.textContent = file.name;
          const rm = document.createElement('button');
          rm.type = 'button';
          rm.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-close"/></svg>';
          rm.setAttribute('aria-label', 'הסרת הקובץ ' + file.name);
          rm.addEventListener('click', () => {
            put(kept.filter((f, k) => k !== i));
            render();
            setError(box, check(box));
            input.focus();
          });
          li.append(name, rm);
          list.append(li);
        });
      };
      input.addEventListener('change', async () => {
        // a second pick adds to the first instead of replacing it
        const same = (x, y) => x._src === y.name + '|' + y.size + '|' + y.lastModified;
        const picked = [...input.files].filter(f => !f._ready && !kept.some(k => same(k, f)));
        if (!picked.length) { put(kept); render(); return; }
        // read and shrink right away, while the phone still lets the page read the file
        box.classList.add('is-busy');
        const ready = [];
        for (const f of picked) {
          const r = await window.LDYSend.prepare(f);
          const g = new File([r], r.name, { type: r.type, lastModified: f.lastModified });
          g._ready = true; g._src = f.name + '|' + f.size + '|' + f.lastModified;
          ready.push(g);
        }
        box.classList.remove('is-busy');
        kept = kept.concat(ready);
        put(kept);
        render();
        setError(box, check(box));
      });
      form.addEventListener('reset', () => { kept = []; setTimeout(render); });
    });

    /* saved progress (this device only, never files) */
    let saveTimer;
    function queueSave() { clearTimeout(saveTimer); saveTimer = setTimeout(save, 350); }
    function snapshot() {
      const data = {};
      $$('input,textarea', form).forEach(el => {
        if (!el.name || el.type === 'file') return;
        if (el.type === 'radio') { if (el.checked) data[el.name] = el.value; }
        else if (el.type === 'checkbox') { if (el.checked) (data[el.name] = data[el.name] || []).push(el.value); }
        else if (el.value) data[el.name] = el.value;
      });
      return data;
    }
    function save() {
      try {
        const data = snapshot();
        if (!Object.keys(data).length) { localStorage.removeItem(KEY); savedEl.textContent = ''; return; }
        localStorage.setItem(KEY, JSON.stringify({ step, data }));
        savedEl.textContent = 'הפרטים נשמרים במכשיר הזה בלבד, כדי שתוכלו להמשיך מאוחר יותר.';
      } catch (e) { /* private mode: nothing to do */ }
    }
    function restore() {
      let saved;
      try { saved = JSON.parse(localStorage.getItem(KEY)); } catch (e) { return; }
      if (!saved || !saved.data || !Object.keys(saved.data).length) return;
      $$('input,textarea', form).forEach(el => {
        const v = saved.data[el.name];
        if (v === undefined || el.type === 'file') return;
        if (el.type === 'radio') el.checked = el.value === v;
        else if (el.type === 'checkbox') el.checked = Array.isArray(v) && v.includes(el.value);
        else el.value = v;
      });
      applyConditions();
      draftEl.hidden = false;
      show(Math.min(Math.max(0, saved.step | 0), panels.length - 2), false);
    }
    function clearDraft() {
      try { localStorage.removeItem(KEY); } catch (e) { /* ignore */ }
      clearTimeout(saveTimer);
      form.reset();
      $$('.f', form).forEach(b => setError(b, ''));
      applyConditions();
      draftEl.hidden = true;
      savedEl.textContent = '';
      alertEl.hidden = true;
    }
    $('#draft-clear').addEventListener('click', () => { clearDraft(); show(0); });

    /* summary before the power of attorney */
    function summary() {
      const d = snapshot();
      const files = $$('input[type=file]', form).reduce((n, i) => n + (i.disabled ? 0 : i.files.length), 0);
      const yn = v => v === 'yes' ? 'כן' : v === 'no' ? 'לא' : '';
      const rows = [
        ['שם', [d.fname, d.lname].filter(Boolean).join(' ')],
        ['טלפון נייד', d.phone],
        ['אימייל', d.email],
        ['ביטוח', d.insured === 'insured' ? (d.insurer || 'חברת ביטוח') : 'לא מבוטח/ת'],
        ['מועד האירוע', [d.date ? d.date.split('-').reverse().join('.') : '', d.time].filter(Boolean).join(', ')],
        ['תביעת צד ג׳', yn(d.thirdparty)],
        ['הרכב תוקן', yn(d.repaired)],
        ['קבצים שצורפו', files ? String(files) : 'לא צורפו']
      ].filter(r => r[1]);
      const dl = $('#sum');
      dl.innerHTML = '';
      rows.forEach(([k, v]) => {
        const row = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
        dt.textContent = k; dd.textContent = v;
        if (k === 'טלפון נייד' || k === 'אימייל' || k === 'מועד האירוע') dd.dir = 'ltr', dd.style.textAlign = 'end';
        row.append(dt, dd); dl.append(row);
      });
    }

    function show(i, focus = true) {
      step = i;
      panels.forEach((p, k) => { p.hidden = k !== i; });
      stepsEl.forEach((s, k) => {
        s.classList.toggle('is-done', k < i);
        if (k === i) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current');
      });
      fill.style.transform = `scaleX(${(i + 1) / panels.length})`;
      $('span', nextBtn).textContent = i === panels.length - 1 ? 'שליחה והמשך לייפוי כוח' : i === panels.length - 2 ? 'המשך לאישור' : 'המשך';
      const pc = $('#prog-count'); if (pc) pc.textContent = 'שלב ' + (i + 1) + ' מתוך ' + panels.length;
      backBtn.hidden = i === 0;
      alertEl.hidden = true;
      if (i === panels.length - 1) summary();
      if (ST) ST.refresh();
      if (!focus) return;
      const legend = $('legend', panels[i]);
      legend.focus({ preventScroll: true });
      const top = $('.panel').getBoundingClientRect().top;
      if (top < hdrH() || top > innerHeight * 0.6) {
        const y = top + scrollY - hdrH() - 16;
        lenis ? lenis.scrollTo(y) : scrollTo({ top: y, behavior: motion ? 'smooth' : 'auto' });
      }
    }

    /* everything the visitor filled, as labelled rows for the email */
    function payload() {
      const d = snapshot();
      const yn = v => v === 'yes' ? 'כן' : v === 'no' ? 'לא' : '';
      const need = (d.need || []).map(v => v === 'global' ? 'דוח גלובאלי' : 'טוטאלוס').join(', ');
      const rows = [
        ['שם מלא', [d.fname, d.lname].filter(Boolean).join(' ')],
        ['טלפון נייד', d.phone],
        ['email', d.email],
        ['איך הגיע/ה', d.source],
        ['ביטוח', d.insured === 'insured' ? (d.insurer || 'חברת ביטוח') : 'לא מבוטח/ת'],
        ['תיאור האירוע', d.description],
        ['תאריך האירוע', d.date ? d.date.split('-').reverse().join('.') : ''],
        ['שעת האירוע', d.time],
        ['מקום האירוע', d.address],
        ['הפונה נהג/ה ברכב', yn(d.driver)],
        ['תביעת צד ג׳', yn(d.thirdparty)],
        ['מספר רכב פוגע', d.thirdparty === 'yes' ? d.offender_plate : ''],
        ['הרכב תוקן', yn(d.repaired)],
        ['מוסך', d.repaired === 'yes' ? d.garage : ''],
        ['שמאי', d.repaired === 'yes' ? d.assessor : d.assessor_unfixed],
        ['נדרש', d.repaired === 'no' ? need : ''],
        ['אישור שמירת הפרטים', 'אושר']
      ].filter(r => r[1]);
      const tags = { driver_license: ['driver-license', 'רישיון נהג'], license: ['car-license', 'רישיון רכב'], photos: ['scene-photo', 'תמונה ממקום האירוע'], third_license: ['third-party-license', 'רישיון רכב צד ג׳'] };
      const files = [];
      $$('input[type=file]', form).forEach(inp => {
        if (inp.disabled) return;
        const t = tags[inp.name] || ['file', 'קובץ'];
        (inp._kept ? inp._kept() : [...inp.files]).forEach(f => files.push({ tag: t[0], label: t[1], file: f }));
      });
      return { rows, files };
    }

    let sending = false;
    async function advance() {
      if (sending || !validateStep(step)) return;
      if (step < panels.length - 1) { show(step + 1); save(); return; }
      const { rows, files } = payload();
      const label = $('span', nextBtn), was = label.textContent;
      sending = true; nextBtn.disabled = true; backBtn.disabled = true; label.textContent = 'שולחים את הפרטים…';
      alertEl.hidden = true;
      try {
        const res = await window.LDYSend.send('פנייה חדשה, ' + rows[0][1], rows, files, { onStage: t => { label.textContent = t; } });
        try { if (res.skipped.length) sessionStorage.setItem('ldy-skipped', res.skipped.join(', ')); else sessionStorage.removeItem('ldy-skipped'); } catch (e) { /* private mode */ }
        clearDraft();
        show(0, false);
        location.assign('power-of-attorney.html');
      } catch (err) {
        // the details stay in the form and in the saved draft; nothing is lost
        window.LDYSend.fail(alertEl, 'השליחה לא הצליחה, והפרטים עדיין כאן. אפשר לנסות שוב, או לשלוח אותם עכשיו לדנה בוואטסאפ:', window.LDYSend.whatsapp('פנייה חדשה מהאתר (הטופס לא נשלח)', rows));
      } finally {
        sending = false; nextBtn.disabled = false; backBtn.disabled = false; label.textContent = was;
      }
    }
    form.addEventListener('submit', e => { e.preventDefault(); advance(); });
    backBtn.addEventListener('click', () => show(step - 1));

    applyConditions();
    show(0, false);
    restore();
  }
})();

/* insurers: one moving row of large logos on phones */
(function () {
  var ul = document.querySelector('.pres__trust .insurers__list');
  if (!ul || !matchMedia('(max-width:760px)').matches) return;
  [].slice.call(ul.children).forEach(function (li) { var c = li.cloneNode(true); c.setAttribute('aria-hidden', 'true'); ul.appendChild(c); });
  ul.classList.add('is-marq');
})();

/* the presenter leans a little with the pointer */
(function () {
  var f = document.querySelector('.pres__host picture');
  if (!f || !matchMedia('(hover:hover) and (min-width:1000px)').matches || !document.documentElement.classList.contains('motion')) return;
  var q = 0;
  addEventListener('pointermove', function (e) {
    if (q) return; q = requestAnimationFrame(function () { q = 0;
      f.style.setProperty('--mx', ((e.clientX / innerWidth - .5) * 14).toFixed(1) + 'px');
      f.style.setProperty('--my', ((e.clientY / innerHeight - .5) * 8).toFixed(1) + 'px'); });
  }, { passive: true });
})();

/* the transfer counts up when it lands */
(function () {
  var b = document.getElementById('bank'); if (!b || !window.MutationObserver) return;
  var s = b.querySelector('strong'); if (!s) return;
  var end = 40000, raf = 0;
  new MutationObserver(function () {
    cancelAnimationFrame(raf);
    if (!b.classList.contains('is-on') || !document.documentElement.classList.contains('motion')) { s.textContent = '₪40,000'; return; }
    var t0 = performance.now();
    (function step(t) {
      var k = Math.min(1, (t - t0) / 900), e = 1 - Math.pow(1 - k, 3);
      s.textContent = '₪' + Math.round(end * e).toLocaleString('en-US');
      if (k < 1) raf = requestAnimationFrame(step);
    })(t0);
  }).observe(b, { attributes: true, attributeFilter: ['class'] });
})();
