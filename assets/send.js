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

  /* The relay's confirming (AJAX) endpoint drops attachments, so a message with files goes out twice:
     1. the complete form with its files, as a normal form post. The browser cannot read that answer.
     2. the same details as text through the confirming endpoint. Its answer decides success.
     rows: [[label, value]], files: [{ tag, label, file }], opt.filesRequired: fail when the files post fails
     -> { skipped: [labels of files that did not go out] } */
  async function send(subject, rows, files, opt) {
    const base = () => {
      const fd = new FormData();
      fd.append('_template', 'table');
      fd.append('_captcha', 'false');
      rows.forEach(([k, v]) => { if (v) fd.append(k, v); });
      return fd;
    };
    const title = 'הודעה מהאתר שמיכאל בנה לי: ' + subject;
    const post = async (url, init) => {
      const ctl = new AbortController();
      const timer = setTimeout(() => ctl.abort(), TIMEOUT);
      try { return await fetch(url, Object.assign({ method: 'POST', signal: ctl.signal }, init)); } finally { clearTimeout(timer); }
    };

    const sent = [], skipped = [];
    let filesNote = '';
    if (files && files.length) {
      const withFiles = base();
      withFiles.append('_subject', title + ' (עם הקבצים)');
      let used = 0;
      for (const [i, it] of files.entries()) {
        const f = await shrink(it.file);
        if (used + f.size > BUDGET) { skipped.push(it.label); continue; }
        used += f.size;
        const name = it.tag + '-' + (i + 1) + (ext(f) || '.jpg');
        withFiles.append('attachment' + (i + 1), f, name);
        sent.push(it.label + ' (' + name + ')');
      }
      let delivered = false;
      if (sent.length) {
        try { await post(FILES_ENDPOINT, { mode: 'no-cors', body: withFiles }); delivered = true; } catch (e) { /* reported below */ }
      }
      if (!delivered) {
        if (opt && opt.filesRequired) throw new Error('files');
        files.forEach(it => { if (!skipped.includes(it.label)) skipped.push(it.label); });
        filesNote = 'הקבצים לא נשלחו. צריך לבקש אותם מהלקוח: ' + files.map(it => it.label).join(', ');
      } else {
        filesNote = sent.length + ' קבצים נשלחו במייל נפרד שכותרתו מסתיימת ב"(עם הקבצים)": ' + sent.join(', ') +
          (skipped.length ? '. לא נשלחו כי היו גדולים מדי: ' + skipped.join(', ') : '');
      }
    }

    const fd = base();
    fd.append('_subject', title);
    if (filesNote) fd.append('קבצים', filesNote);
    const r = await post(ENDPOINT, { headers: { Accept: 'application/json' }, body: fd });
    const j = await r.json().catch(() => null);
    if (!r.ok || !j || String(j.success) !== 'true') throw new Error((j && j.message) || 'HTTP ' + r.status);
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
