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

  /* The relay's confirming (AJAX) endpoint drops attachments, and its form endpoint, which keeps them,
     can take about a minute and gives the browser no readable answer. So a message with files goes out twice:
     1. the details as text through the confirming endpoint. Its answer decides success.
     2. the same details with the files, as a normal form post, while the visitor sees a progress line.
     rows: [[label, value]], files: [{ tag, label, file }]
     opt.filesRequired: fail when the files post fails; opt.onStage(text): progress line for the button
     -> { skipped: [labels of files that did not go out] } */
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

    /* any number of files: they are packed into as many emails as needed, each under the relay's 10MB */
    const sent = [], skipped = [], batches = [];
    if (files && files.length) {
      let cur = null, used = 0;
      for (const [i, it] of files.entries()) {
        const f = await shrink(it.file);
        if (f.size > BUDGET) { skipped.push(it.label + ' (' + it.file.name + ')'); continue; }
        if (!cur || used + f.size > BUDGET) { cur = []; used = 0; batches.push(cur); }
        used += f.size;
        const name = it.tag + '-' + (i + 1) + (ext(f) || '.jpg');
        cur.push([f, name]);
        sent.push(it.label + ' (' + name + ')');
      }
    }
    const part = k => batches.length > 1 ? ' (עם הקבצים, חלק ' + (k + 1) + ' מתוך ' + batches.length + ')' : ' (עם הקבצים)';

    const fd = base();
    fd.append('_subject', title);
    if (files && files.length) {
      fd.append('קבצים', (sent.length ? sent.length + ' קבצים מגיעים ב' + (batches.length > 1 ? '־' + batches.length + ' מיילים נפרדים' : 'מייל נפרד') + ', שהכותרת שלהם מסתיימת ב"(עם הקבצים)": ' + sent.join(', ') + '. אם משהו לא הגיע תוך כמה דקות, צריך לבקש את הקבצים מהלקוח.' : '') +
        (skipped.length ? ' לא נשלחו כי כל אחד מהם גדול מ־9MB: ' + skipped.join(', ') + '.' : ''));
    }
    const r = await post(ENDPOINT, { headers: { Accept: 'application/json' }, body: fd }, TIMEOUT);
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || String(j.success) !== 'true') throw new Error((j && j.message) || 'HTTP ' + r.status);

    if (batches.length) {
      if (opt.onStage) opt.onStage('הפרטים נשלחו. מעלים את הקבצים, זה יכול לקחת דקה או שתיים…');
      const results = await Promise.all(batches.map((items, k) => {
        const wf = base();
        wf.append('_subject', title + part(k));
        items.forEach(([f, name], n) => wf.append('attachment' + (n + 1), f, name));
        return post(FILES_ENDPOINT, { mode: 'no-cors', body: wf }, FILES_TIMEOUT).then(() => true, () => false);
      }));
      if (results.includes(false)) {
        if (opt.filesRequired) throw new Error('files');
        batches.forEach((items, k) => { if (!results[k]) items.forEach(x => skipped.push(x[1])); });
      }
    }
    return { skipped };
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

  return { send, whatsapp, fail };
})();
