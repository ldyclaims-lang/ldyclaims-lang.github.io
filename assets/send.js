/* Delivers a filled form to the LDY inbox by email (through the FormSubmit relay).
   send() resolves only when the relay confirms; anything else rejects, and the page
   then offers WhatsApp so a lead is never dropped silently. */
window.LDYSend = (() => {
  'use strict';
  const ENDPOINT = 'https://formsubmit.co/ajax/ldy@outlook.co.il';
  const FILES_ENDPOINT = 'https://formsubmit.co/ldy@outlook.co.il';
  const WHATSAPP = 'https://wa.me/972523741419?text=';
  const BUDGET = 9 * 1024 * 1024; // the relay accepts 10MB of attachments per message
  const TIMEOUT = 60000;
  const FILES_TIMEOUT = 180000;

  const ext = f => (f.name.match(/\.[a-z0-9]{2,5}$/i) || [''])[0].toLowerCase();

  /* phone photos are 3-8MB each: scale them down so several fit in one email */
  async function shrink(file) {
    if (!/^image\//.test(file.type) || file.size < 350 * 1024) return file;
    try {
      const bmp = await createImageBitmap(file);
      const k = Math.min(1, 1800 / Math.max(bmp.width, bmp.height));
      const c = document.createElement('canvas');
      c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
      const x = c.getContext('2d');
      x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
      x.drawImage(bmp, 0, 0, c.width, c.height);
      const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.8));
      if (!blob || blob.size >= file.size) return file;
      return new File([blob], file.name.replace(/\.[a-z0-9]{2,5}$/i, '') + '.jpg', { type: 'image/jpeg' });
    } catch (e) { return file; }
  }

  async function prepare(file) {
    const f = await shrink(file);
    if (f !== file) return f;
    try { return new File([await file.arrayBuffer()], file.name, { type: file.type, lastModified: file.lastModified }); }
    catch (e) { return file; }
  }

  /* One email per submission. Without files it goes through the relay's JSON endpoint. With files it goes
     through the form endpoint (the JSON one drops attachments); its answer page is readable cross-origin,
     so success is confirmed there too. Each post is tried twice. Any number of files: they are packed
     into as many emails as needed, each under the relay's 10MB.
     rows: [[label, value]], files: [{ tag, label, file }]
     opt.filesRequired: fail when the files cannot be delivered; opt.onStage(text): progress line
     -> { skipped: [names of files that did not go out] } */
  async function send(subject, rows, files, opt) {
    opt = opt || {};
    const base = () => {
      const fd = new FormData();
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      rows.forEach(([k, v]) => { if (v) fd.append(k, v); });
      return fd;
    };
    const title = 'הודעה מהאתר שמיכאל בנה לי: ' + subject;
    const post = async (url, init, ms) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), ms);
      try { return await fetch(url, Object.assign({ method: 'POST', signal: ctl.signal }, init)); } finally { clearTimeout(timer); }
    };
    const textOnly = async note => {
      const fd = base();
      fd.append('_subject', title);
      if (note) fd.append('קבצים', note);
      const r = await post(ENDPOINT, { headers: { Accept: 'application/json' }, body: fd }, TIMEOUT);
      const j = await r.json().catch(() => null);
      if (!r.ok || !j || String(j.success) !== 'true') throw new Error((j && j.message) || 'HTTP ' + r.status);
    };
    const withFiles = async fd => {
      const r = await post(FILES_ENDPOINT, { body: fd }, FILES_TIMEOUT);
      const page = await r.text();
      if (!r.ok || !/submitted successfully/i.test(page)) throw new Error('files HTTP ' + r.status);
    };
    const twice = async fn => { try { return await fn(); } catch (e) { return await fn(); } };

    if (!files || !files.length) { await twice(() => textOnly('')); return { skipped: [] }; }

    const tooBig = [], batches = [];
    let cur = null, used = 0, count = 0;
    for (const [i, it] of files.entries()) {
      const f = it.file._ready ? it.file : await prepare(it.file);
      if (f.size > BUDGET) { tooBig.push(it.label + ' (' + it.file.name + ')'); continue; }
      if (!cur || used + f.size > BUDGET) { cur = []; used = 0; batches.push(cur); }
      used += f.size; count++;
      cur.push([f, it.tag + '-' + (i + 1) + (ext(f) || '.jpg'), it.label]);
    }
    const bigNote = tooBig.length ? ' לא צורפו כי כל אחד מהם גדול מ־9MB, צריך לבקש מהלקוח: ' + tooBig.join(', ') + '.' : '';
    const failed = [];
    let why = '';
    for (const [k, items] of batches.entries()) {
      if (opt.onStage) opt.onStage(batches.length > 1 ? 'מעלים את הקבצים, חלק ' + (k + 1) + ' מתוך ' + batches.length + '…' : 'שולחים את הפרטים והקבצים…');
      const build = () => {
        const fd = base();
        fd.append('_subject', title + (batches.length > 1 ? ' (עם הקבצים, חלק ' + (k + 1) + ' מתוך ' + batches.length + ')' : ' (עם הקבצים)'));
        fd.append('קבצים', items.length + ' קבצים מצורפים למייל הזה: ' + items.map(x => x[2] + ' (' + x[1] + ')').join(', ') + '.' +
          (batches.length > 1 ? ' סך הכול ' + count + ' קבצים ב־' + batches.length + ' מיילים.' : '') + bigNote);
        items.forEach(([f, name], n) => fd.append('attachment' + (n + 1), f, name));
        return fd;
      };
      try { await twice(() => withFiles(build())); } catch (e) { why = String((e && (e.name + ': ' + e.message)) || e).slice(0, 120); items.forEach(x => failed.push(x[2] + ' (' + x[1] + ')')); }
    }
    const delivered = count - failed.length;
    if (opt.filesRequired && failed.length) throw new Error('files');
    if (!delivered) {
      // no email with files went out: the details still have to arrive, and say what is missing
      await twice(() => textOnly('הקבצים שהלקוח צירף לא עלו, צריך לבקש אותם ממנו: ' + failed.concat(tooBig).join(', ') + '.' + (why ? ' (פרט טכני למיכאל: ' + why + ')' : '')));
    }
    return { skipped: failed.concat(tooBig) };
  }

  const whatsapp = (title, rows) => WHATSAPP + encodeURIComponent(
    [title].concat(rows.filter(r => r[1]).map(r => r[0] + ': ' + r[1])).join('\n').slice(0, 1500));

  /* a failure notice that keeps the lead: retry stays possible, WhatsApp is one tap */
  function fail(alertEl, text, link) {
    alertEl.textContent = text + ' ';
    const a = document.createElement('a');
    a.href = link; a.target = '_blank'; a.rel = 'noopener'; a.textContent = 'שליחת הפרטים בוואטסאפ';
    alertEl.append(a);
    alertEl.hidden = false;
    alertEl.focus({ preventScroll: true });
    alertEl.scrollIntoView({ block: 'center' });
  }

  return { send, prepare, whatsapp, fail };
})();
