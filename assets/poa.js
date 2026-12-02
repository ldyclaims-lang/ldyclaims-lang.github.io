/* Power of attorney: validation and signature pad. Nothing is sent anywhere: the site has no backend yet. */
(() => {
  'use strict';
  const form = document.getElementById('poa-form');
  if (!form) return;
  const $ = id => document.getElementById(id);
  const pad = $('sig-pad'), ctx = pad.getContext('2d'), alertEl = $('poa-alert');
  let signed = false, drawing = false, last = null;
  const fit = () => {
    const r = pad.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!r.width) return;
    pad.width = Math.round(r.width * d); pad.height = Math.round(r.height * d);
    ctx.setTransform(d, 0, 0, d, 0, 0);
    ctx.lineWidth = 2.4; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#0B1D33';
    signed = false;
  };
  fit();
  let w = innerWidth;
  addEventListener('resize', () => { if (innerWidth !== w) { w = innerWidth; fit(); } });
  const pos = e => { const r = pad.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  pad.addEventListener('pointerdown', e => { e.preventDefault(); pad.setPointerCapture(e.pointerId); drawing = true; last = pos(e); ctx.beginPath(); ctx.arc(last.x, last.y, 1.2, 0, 7); ctx.fillStyle = '#0B1D33'; ctx.fill(); signed = true; clearErr(pad); });
  pad.addEventListener('pointermove', e => { if (!drawing) return; const p = pos(e); ctx.beginPath(); ctx.moveTo(last.x, last.y); ctx.lineTo(p.x, p.y); ctx.stroke(); last = p; });
  const stop = () => { drawing = false; };
  pad.addEventListener('pointerup', stop); pad.addEventListener('pointercancel', stop);
  $('sig-clear').addEventListener('click', () => { fit(); pad.focus(); });

  const wrap = el => el.closest('.f');
  function clearErr(el) { const f = wrap(el), e = f.querySelector('.err'); if (e) e.remove(); el.removeAttribute('aria-invalid'); }
  function setErr(el, msg) {
    clearErr(el);
    const e = document.createElement('p'); e.className = 'err'; e.id = el.id + '-e'; e.textContent = msg;
    wrap(el).appendChild(e); el.setAttribute('aria-invalid', 'true');
  }
  form.addEventListener('input', e => { if (e.target.matches('input')) clearErr(e.target); });
  form.addEventListener('submit', e => {
    e.preventDefault();
    const bad = [];
    const need = (id, msg, test) => { const el = $(id), v = el.value.trim(); if (!v || (test && !test(v))) { setErr(el, msg); bad.push(el); } else clearErr(el); };
    need('p-fname', 'נא למלא שם פרטי');
    need('p-lname', 'נא למלא שם משפחה');
    need('p-id', 'נא למלא מספר תעודת זהות, 5 עד 9 ספרות', v => /^\d{5,9}$/.test(v));
    need('p-plate', 'נא למלא מספר רישוי, 5 עד 8 ספרות', v => /^\d{5,8}$/.test(v.replace(/[-\s]/g, '')));
    need('p-date', 'נא לבחור תאריך שאינו עתידי', v => new Date(v) <= new Date());
    if (!signed) { setErr(pad, 'נא לחתום בתוך המסגרת'); bad.push(pad); }
    if (bad.length) {
      alertEl.textContent = 'יש ' + bad.length + ' שדות לתיקון לפני השליחה.'; alertEl.hidden = false;
      bad[0].focus();
      return;
    }
    // No backend is connected yet, so nothing is transmitted or stored. Say so plainly.
    form.hidden = true;
    const done = $('poa-done'); done.hidden = false; done.focus();
    done.scrollIntoView({ block: 'center' });
  });
})();
