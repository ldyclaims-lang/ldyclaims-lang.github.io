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
    lenis = new window.Lenis({ lerp: 0.115, anchors: { offset: -(hdrH() + 12) } });
    lenis.on('scroll', ST.update);
    gsap.ticker.add(t => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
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
  function skyline(path) {
    let d = '', x = -60, seed = 11;
    const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    while (x < 1340) {
      const w = 26 + rnd() * 46, h = 34 + rnd() * 120;
      d += `M${x.toFixed(0)} 300v${(-h).toFixed(0)}h${w.toFixed(0)}v${h.toFixed(0)}Z`;
      x += w + 6 + rnd() * 20;
    }
    path.setAttribute('d', d);
  }
  function buildFilm(P, loop) {
    const W = `#${P}-world`;
    const q = sel => [].concat(sel).map(x => x[0] === '.' ? `${W} ${x}` : x.replace(/#f-/g, `#${P}-`));
    const world = $(W), skyG = $(`#${P}-sky`), amount = $(`#${P}-amount`);
    const dash = { strokeDasharray: 1, strokeDashoffset: 1 };
    const C = '50% 50%';
    const camX = c => 300 - c;

    gsap.set(world, { x: camX(1730), opacity: 1 });
    gsap.set(skyG, { x: camX(1730) * 0.3 });
    gsap.set(q('#f-mine'), { x: 1640, y: 300, opacity: 1 });
    gsap.set(q('#f-other'), { x: 2180, y: 300, opacity: 1 });
    gsap.set(q(['#f-dent', '#f-th1', '#f-th2', '#f-th3', '#f-folder-back', '.f-tick', '#f-bld-lines path', '#f-card-tick']), dash);
    gsap.set(q(['#f-th1', '#f-th2', '#f-folder']), { opacity: 1 });
    gsap.set(q('#f-burst'), { x: 1746, y: 262, scale: 0, opacity: 1, transformOrigin: C });
    gsap.set(q('#f-finder'), { x: 1700, y: 258, scale: 1.5, opacity: 0, transformOrigin: C });
    gsap.set(q('#f-photo'), { x: 1700, y: 258, scale: 0, rotation: -8, opacity: 1, transformOrigin: C });
    gsap.set(q('#f-folder-back'), { fillOpacity: 0 });
    gsap.set(q('#f-folder-front'), { opacity: 0, y: 24 });
    gsap.set(q(['#f-doc2', '#f-doc3']), { opacity: 0, y: -80 });
    gsap.set(q('#f-dana'), { scale: 0, transformOrigin: C });
    gsap.set(q(['#f-cap3', '#f-bld text', '#f-wins rect']), { opacity: 0 });
    gsap.set(q('#f-env'), { x: 1130, y: 250, opacity: 0, transformOrigin: C });
    gsap.set(q('#f-bub1'), { x: 1014, y: 214, scale: 0, opacity: 1, transformOrigin: '70% 100%' });
    gsap.set(q('#f-bub2'), { x: 902, y: 232, scale: 0, opacity: 1, transformOrigin: '30% 100%' });
    gsap.set(q('#f-stamp'), { x: 800, y: 150, scale: 2.6, rotation: -12, opacity: 0, transformOrigin: C });
    gsap.set(q('#f-coins'), { opacity: 1 });
    gsap.set(q('.f-coin'), { x: 680, y: 300, opacity: 0 });
    gsap.set(q('#f-sparks'), { opacity: 0, scale: 0.55, transformOrigin: C });
    gsap.set(q('#f-card'), { opacity: 0, scale: 0.72, transformOrigin: C });
    gsap.set(q('#f-flash'), { opacity: 0 });
    const count = { v: 0 };
    const paint = () => { amount.textContent = '₪' + fmtN.format(Math.round(count.v)); };
    paint();

    const tl = gsap.timeline({ paused: true, repeat: loop ? -1 : 0, repeatDelay: 0.25, defaults: { ease: EASE } });
    const cam = (c, dur, at) => tl
      .to(world, { x: camX(c), duration: dur, ease: 'power2.inOut' }, at)
      .to(skyG, { x: camX(c) * 0.3, duration: dur, ease: 'power2.inOut' }, at);
    const draw = (t, dur, at) => tl.to(q(t), { strokeDashoffset: 0, duration: dur, ease: 'power2.inOut' }, at);

    // 1 — the accident
    tl.addLabel('s0', 0);
    if (loop) tl.fromTo(world, { opacity: 0 }, { opacity: 1, duration: 0.5, ease: 'none' }, 0);
    tl.to(q('#f-other'), { x: 1850, duration: 1.15, ease: 'power2.in' }, 0.25)
      .to(q('#f-burst'), { scale: 1.25, duration: 0.22, ease: 'power4.out' }, 1.4)
      .to(q('#f-burst'), { opacity: 0, scale: 1.7, duration: 0.35, ease: 'power1.in' }, 1.62)
      .to(q('#f-mine'), { x: 1612, rotation: -2.5, duration: 0.16, ease: 'power3.out', transformOrigin: '50% 100%' }, 1.4)
      .to(q('#f-mine'), { x: 1624, rotation: 0, duration: 0.9, ease: 'elastic.out(1,.45)' }, 1.56)
      .to(q('#f-other'), { x: 1866, duration: 0.5, ease: 'power2.out' }, 1.4)
      .to(world, { keyframes: { y: [0, -7, 5, -3, 0] }, duration: 0.45, ease: 'none' }, 1.4)
      .to(q('#f-flash'), { opacity: 0.35, duration: 0.05, ease: 'none' }, 1.4)
      .to(q('#f-flash'), { opacity: 0, duration: 0.3, ease: 'none' }, 1.45);
    draw('#f-dent', 0.4, 1.55);
    tl.to(q('#f-other'), { opacity: 0.25, x: 1905, duration: 0.9, ease: 'power2.inOut' }, 2.0);

    // 2 — photographing the damage
    tl.addLabel('s1', 2.7);
    cam(1694, 0.9, 2.7);
    tl.to(q('#f-finder'), { opacity: 1, scale: 1, duration: 0.55, ease: 'back.out(1.6)' }, 2.8)
      .to(q('#f-finder circle'), { opacity: 0.2, repeat: 3, yoyo: true, duration: 0.14, ease: 'none' }, 3.1)
      .to(q('#f-flash'), { opacity: 0.9, duration: 0.06, ease: 'none' }, 3.6)
      .to(q('#f-flash'), { opacity: 0, duration: 0.5, ease: 'power2.out' }, 3.66)
      .to(q('#f-photo'), { scale: 1, y: 236, duration: 0.55, ease: 'back.out(2)' }, 3.66)
      .to(q('#f-finder'), { opacity: 0, scale: 0.9, duration: 0.3 }, 3.9);

    // 3 — Dana opens the case file
    tl.addLabel('s2', 4.7);
    cam(1226, 1.5, 4.7);
    draw('#f-th1', 1.25, 4.75);
    tl.to(q('#f-photo'), { x: 1200, rotation: 6, duration: 1.4, ease: 'power2.inOut' }, 4.75)
      .to(q('#f-photo'), { keyframes: { y: [236, 150, 126] }, duration: 1.4, ease: 'power1.inOut' }, 4.75);
    draw('#f-folder-back', 0.9, 5.2);
    tl.to(q('#f-folder-back'), { fillOpacity: 1, duration: 0.3 }, 5.9)
      .to(q('#f-folder-front'), { opacity: 1, y: 0, duration: 0.55, ease: 'back.out(1.4)' }, 6.0)
      .to(q('#f-photo'), { y: 236, scale: 0.8, rotation: 0, duration: 0.45, ease: 'power2.in' }, 6.3)
      .to(q('#f-photo'), { opacity: 0, duration: 0.1 }, 6.68)
      .to(q('#f-doc2'), { opacity: 1, y: 0, duration: 0.55, ease: 'back.out(1.3)' }, 6.45)
      .to(q('#f-doc3'), { opacity: 1, y: 0, duration: 0.55, ease: 'back.out(1.3)' }, 6.6)
      .to(q('#f-dana'), { scale: 1, duration: 0.7, ease: 'back.out(2.2)' }, 6.7)
      .to(q('.f-tick'), { strokeDashoffset: 0, duration: 0.3, stagger: 0.2, ease: 'power2.out' }, 7.0)
      .to(q('#f-cap3'), { opacity: 1, duration: 0.4 }, 7.1);

    // 4 — with the insurer
    tl.addLabel('s3', 8.2);
    cam(884, 1.5, 8.2);
    draw('#f-th2', 1.3, 8.25);
    tl.to(q('#f-env'), { opacity: 1, duration: 0.15 }, 8.25)
      .to(q('#f-env'), { x: 800, duration: 1.35, ease: 'power2.inOut' }, 8.25)
      .to(q('#f-env'), { keyframes: { y: [250, 262, 300] }, duration: 1.35, ease: 'power1.inOut' }, 8.25)
      .to(q('#f-env'), { opacity: 0, scale: 0.4, duration: 0.2 }, 9.6)
      .to(q('#f-bld-lines path'), { strokeDashoffset: 0, duration: 0.8, stagger: 0.15, ease: 'power2.inOut' }, 8.6)
      .to(q('#f-bld text'), { opacity: 1, duration: 0.4 }, 9.5)
      .to(q('#f-wins rect'), { opacity: 1, duration: 0.2, stagger: 0.07 }, 9.65)
      .to(q('#f-bub1'), { scale: 1, duration: 0.4, ease: 'back.out(2.2)' }, 9.8)
      .to(q('#f-bub2'), { scale: 1, duration: 0.4, ease: 'back.out(2.2)' }, 10.3)
      .to(q('#f-bub2 circle'), { y: -4, duration: 0.2, stagger: 0.09, repeat: 3, yoyo: true, ease: 'sine.inOut' }, 10.6)
      .to(q('#f-bub1'), { scale: 1.12, duration: 0.18, repeat: 1, yoyo: true, ease: 'sine.inOut' }, 10.9)
      .to(q(['#f-bub1', '#f-bub2']), { scale: 0, duration: 0.3, ease: 'back.in(2)' }, 11.45)
      .to(q('#f-stamp'), { opacity: 1, scale: 1, duration: 0.28, ease: 'power4.in' }, 11.5)
      .to(q('#f-bld'), { keyframes: { y: [0, 4, -2, 0] }, duration: 0.3, ease: 'none' }, 11.78);

    // 5 — payment received
    tl.addLabel('s4', 12.5);
    cam(372, 1.5, 12.5);
    draw('#f-th3', 1.2, 12.55);
    tl.to(q('.f-coin'), { opacity: 1, duration: 0.1, stagger: 0.17 }, 12.9)
      .to(q('.f-coin'), { x: 404, duration: 1, stagger: 0.17, ease: 'power1.inOut' }, 12.9)
      .to(q('.f-coin'), { keyframes: { y: [300, 268, 236] }, duration: 1, stagger: 0.17, ease: 'power1.inOut' }, 12.9)
      .to(q('.f-coin'), { opacity: 0, duration: 0.12, stagger: 0.17 }, 13.8)
      .to(q('#f-card'), { opacity: 1, duration: 0.3, ease: 'none' }, 13.7)
      .to(q('#f-card'), { scale: 1, duration: 0.8, ease: 'back.out(1.7)' }, 13.7);
    draw('#f-card-tick', 0.4, 14.2);
    tl.to(q('#f-sparks'), { opacity: 1, scale: 1.12, duration: 0.5, ease: 'power3.out' }, 14.15)
      .to(q('#f-sparks'), { opacity: 0, scale: 1.3, duration: 0.6, ease: 'power1.in' }, 14.65)
      .fromTo(count, { v: 0 }, { v: 40000, duration: 1.5, ease: 'power2.out', onUpdate: paint }, 14.1);
    if (loop) tl.to(world, { opacity: 0, duration: 0.6, ease: 'none' }, 18.3);
    else tl.to({}, { duration: 0.1 }, 16.4);

    return { tl, paint, starts: ['s0', 's1', 's2', 's3', 's4'].map(l => tl.labels[l]), ends: [2.65, 4.65, 8.15, 12.45, 18.2] };
  }
  const sceneAt = (f) => { const t = f.tl.time(); let i = 0; f.starts.forEach((s, k) => { if (t >= s - 0.02) i = k; }); return i; };

  function heroFilm() {
    const root = $('#film');
    if (!root) return;
    skyline($('#f-skyline'));
    if (!gsap) { root.classList.add('film--ready'); return; }
    const f = buildFilm('f', true), tl = f.tl;
    const chips = $$('.film__steps button', root);
    const toggle = $('.film__toggle', root);
    let shown = -1;
    const mark = () => {
      const i = sceneAt(f);
      if (i === shown) return;
      shown = i;
      chips.forEach((b, k) => {
        b.classList.toggle('is-on', k === i);
        b.classList.toggle('is-done', k < i);
        if (k === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
    };
    tl.eventCallback('onUpdate', () => { mark(); f.paint(); });
    let userPaused = false, visible = true;
    const sync = () => { if (motion) (userPaused || !visible || document.hidden) ? tl.pause() : tl.play(); };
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
    if (motion) tl.play(0); else { tl.pause(f.ends[4]); mark(); f.paint(); }
  }
  heroFilm();

  /* the journey as pinned cinema: scroll position is the playhead */
  function cinema() {
    const sec = $('#journey'), host = $('.journey__stage'), src = $('.film__svg');
    if (!sec || !host || !src || !gsap || !ST || !motion) return false;
    host.innerHTML = src.outerHTML
      .replace(/id="f-/g, 'id="j-')
      .replace(/id="(car|clip-dana|glow|film-t|film-d)"/g, 'id="j-$1"')
      .replace(/#(car|clip-dana|glow)\b/g, '#j-$1')
      .replace('role="img" aria-labelledby="film-t film-d"', 'aria-hidden="true"');
    skyline($('#j-skyline'));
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
    const labels = ['המשך לפרטי האירוע', 'המשך למסמכים ולרכב', 'המשך לאישור ולייפוי כוח', 'אישור והמשך לייפוי כוח'];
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
      const limit = Number(input.dataset.limit) || 1;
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
            const dt = new DataTransfer();
            [...input.files].forEach((f, k) => { if (k !== i) dt.items.add(f); });
            input.files = dt.files;
            render();
            setError(box, check(box));
            input.focus();
          });
          li.append(name, rm);
          list.append(li);
        });
      };
      input.addEventListener('change', () => {
        let msg = '';
        if (input.files.length > limit) {
          const dt = new DataTransfer();
          [...input.files].slice(0, limit).forEach(f => dt.items.add(f));
          input.files = dt.files;
          msg = `אפשר לצרף עד ${limit} קבצים. שמרנו את ${limit} הראשונים.`;
        }
        render();
        setError(box, msg || check(box));
      });
      form.addEventListener('reset', () => setTimeout(render));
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
      show(Math.min(Math.max(0, saved.step | 0), 2), false);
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
      $('span', nextBtn).textContent = labels[i];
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

    function advance() {
      if (!validateStep(step)) return;
      if (step < panels.length - 1) { show(step + 1); save(); return; }
      // Same end state as the previous site: nothing is sent from this page;
      // the visitor continues to the power-of-attorney step.
      clearDraft();
      show(0, false);
      location.assign('power-of-attorney.html');
    }
    form.addEventListener('submit', e => { e.preventDefault(); advance(); });
    backBtn.addEventListener('click', () => show(step - 1));

    applyConditions();
    show(0, false);
    restore();
  }
})();
