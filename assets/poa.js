/* Power of attorney: validation, signature pad, and delivery to the LDY inbox (assets/send.js). */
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

  /* files the claim form could not fit into its email */
  try {
    const s = sessionStorage.getItem('ldy-skipped'), n = $('poa-skipped');
    if (s && n) { n.querySelector('span').textContent = s; n.hidden = false; }
  } catch (e) { /* private mode */ }

  const wrap = el => el.closest('.f');
  function clearErr(el) { const f = wrap(el), e = f.querySelector('.err'); if (e) e.remove(); el.removeAttribute('aria-invalid'); }
  function setErr(el, msg) {
    clearErr(el);
    const e = document.createElement('p'); e.className = 'err'; e.id = el.id + '-e'; e.textContent = msg;
    wrap(el).appendChild(e); el.setAttribute('aria-invalid', 'true');
  }
  form.addEventListener('input', e => { if (e.target.matches('input')) clearErr(e.target); });
  let sending = false;
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (sending) return;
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
    const val = id => $(id).value.trim();
    const rows = [
      ['שם מלא', val('p-fname') + ' ' + val('p-lname')],
      ['תעודת זהות', val('p-id')],
      ['מספר רישוי רכב', val('p-plate')],
      ['תאריך האירוע', val('p-date').split('-').reverse().join('.')],
      ['מסמך', 'ייפוי כוח שנחתם באתר LDY. החתימה מצורפת כתמונה.'],
      ['מועד החתימה', new Date().toLocaleString('he-IL')]
    ];
    const btn = form.querySelector('button[type=submit]'), label = btn.querySelector('span'), was = label.textContent;
    sending = true; btn.disabled = true; label.textContent = 'שולחים…'; alertEl.hidden = true;
    try {
      // the pad is transparent: put the signature on white so it reads in any mail client
      const c = document.createElement('canvas'); c.width = pad.width; c.height = pad.height;
      const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(pad, 0, 0);
      const blob = await new Promise(r => c.toBlob(r, 'image/png'));
      if (!blob) throw new Error('signature');
      await window.LDYSend.send('ייפוי כוח חתום, ' + rows[0][1], rows, [{ tag: 'signature', label: 'חתימה', file: new File([blob], 'signature.png', { type: 'image/png' }) }], { filesRequired: true, onStage: () => { label.textContent = 'שולחים את החתימה, עד דקה…'; } });
      try { sessionStorage.removeItem('ldy-skipped'); } catch (er) { /* private mode */ }
      form.hidden = true;
      const done = $('poa-done'); done.hidden = false; done.focus();
      done.scrollIntoView({ block: 'center' });
    } catch (err) {
      window.LDYSend.fail(alertEl, 'השליחה לא הצליחה, והפרטים והחתימה עדיין כאן. אפשר לנסות שוב, או לכתוב לדנה בוואטסאפ ונשלים את החתימה יחד:',
        window.LDYSend.whatsapp('ייפוי הכוח באתר לא נשלח, אשמח לעזרה', rows.slice(0, 1).concat(rows.slice(2, 4))));
    } finally {
      sending = false; btn.disabled = false; label.textContent = was;
    }
  });
})();
