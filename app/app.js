/* Quote Studio — single-user quotation builder PWA. No build step. */
'use strict';
{
/* ---------------- storage ---------------- */
const DB = {
  open() {
    return this._p || (this._p = new Promise((res, rej) => {
      const r = indexedDB.open('quote-studio', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    }));
  },
  async get(k) {
    const db = await this.open();
    return new Promise((res, rej) => { const q = db.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); });
  },
  async set(k, v) {
    const db = await this.open();
    return new Promise((res, rej) => { const tx = db.transaction('kv', 'readwrite'); tx.objectStore('kv').put(v, k); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); });
  }
};

const S = { settings: null, catalogs: [], quotes: [] };
const clone = o => JSON.parse(JSON.stringify(o));
const uid = p => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const saveTimers = {};
function save(key, now) {
  clearTimeout(saveTimers[key]);
  const run = () => DB.set(key, S[key]).catch(e => toast('Could not save: ' + e.message));
  if (now) return run();
  saveTimers[key] = setTimeout(run, 400);
}

/* ---------------- helpers ---------------- */
const $ = s => document.querySelector(s);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = v => { const n = parseFloat(String(v).replace(/[^0-9.\-]/g, '')); return isFinite(n) ? n : 0; };
const fmt = n => Math.round(n).toLocaleString('en-IN');
const money = n => `${S.settings.currency} ${fmt(n)}`.trim();
const pad = n => String(n).padStart(2, '0');
const todayISO = () => { const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`; };
const parseD = s => { if (!s) return null; const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const fmtD = (s, long) => { const d = typeof s === 'string' ? parseD(s) : s; if (!d) return ''; return d.toLocaleDateString('en-IN', long ? { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' } : { day: 'numeric', month: 'short', year: 'numeric' }); };
const addDays = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
const bg = url => url ? `background-image:url('${url}')` : '';
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 2600); }
function busy(on, text) { $('#busy').hidden = !on; if (text) $('#busyText').textContent = text; }
function ask(msg) { return new Promise(res => sheet(`<h3>${esc(msg)}</h3><button class="btn danger block" data-ok>Yes, continue</button><button class="btn ghost block" data-no>Cancel</button>`, b => { b.querySelector('[data-ok]').onclick = () => { closeSheet(); res(true); }; b.querySelector('[data-no]').onclick = () => { closeSheet(); res(false); }; })); }
function sheet(html, bind) { const w = $('#sheetWrap'); $('#sheet').innerHTML = html; w.hidden = false; w.onclick = e => { if (e.target === w) closeSheet(); }; bind && bind($('#sheet')); }
function closeSheet() { $('#sheetWrap').hidden = true; $('#sheet').innerHTML = ''; }
const ICON = {
  share: '<svg viewBox="0 0 24 24"><path d="M12 3v12M7 8l5-5 5 5M5 13v7h14v-7"/></svg>',
  eye: '<svg viewBox="0 0 24 24"><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  copy: '<svg viewBox="0 0 24 24"><rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/></svg>'
};

/* ---------------- money (single source of truth) ---------------- */
function calc(q) {
  const lines = [];
  if (q.pkg) {
    const price = q.priceOverride != null && q.priceOverride !== '' ? num(q.priceOverride) : num(q.pkg.price);
    lines.push({ desc: `${q.pkg.name} package`, note: catTitle(q), qty: 1, rate: price, amt: price });
  }
  for (const a of q.addons) { const qty = num(a.qty), rate = num(a.rate); if (qty > 0 && rate > 0) lines.push({ desc: a.name, note: a.unit, qty, rate, amt: qty * rate }); }
  for (const c of q.custom) { const qty = num(c.qty), rate = num(c.rate); if (c.desc && qty > 0) lines.push({ desc: c.desc, qty, rate, amt: qty * rate }); }
  const subtotal = lines.reduce((s, l) => s + l.amt, 0);
  let discount = q.discount.type === 'pct' ? Math.round(subtotal * num(q.discount.value) / 100) : num(q.discount.value);
  discount = Math.max(0, Math.min(discount, subtotal));
  const total = subtotal - discount;
  const advPct = num(S.settings.advancePct);
  const advance = Math.round(total * advPct / 100);
  return { lines, subtotal, discount, total, advPct, advance, balance: total - advance };
}
const catOf = q => S.catalogs.find(c => c.id === q.catalogId);
const catTitle = q => catOf(q)?.title || '';
const pkgPhoto = q => { for (const c of S.catalogs) { const p = c.packages.find(p => p.id === q.packageId); if (p) return p.photo; } return null; };
const tplOf = id => TEMPLATES.find(t => t.id === id) || TEMPLATES[0];

/* ---------------- quotes ---------------- */
function nextNo() {
  const y = new Date().getFullYear(), s = S.settings;
  s.seq = s.seq || {}; s.seq[y] = (s.seq[y] || 0) + 1; save('settings', true);
  return `${s.prefix ? s.prefix + '-' : ''}${y}-${String(s.seq[y]).padStart(3, '0')}`;
}
function addonsFrom(cat) { return (cat?.addons || []).map(a => ({ id: a.id, name: a.name, unit: a.unit, rate: a.rate, qty: 0 })); }
function newQuote() {
  const cat = S.catalogs[0];
  const now = new Date().toISOString();
  const q = { id: uid('q'), no: nextNo(), status: 'draft', createdAt: now, updatedAt: now, catalogId: cat?.id || null, tpl: S.settings.defaultTpl || 'sage',
    shootDate: '', location: '', client: { name: '', phone: '', email: '' }, packageId: null, pkg: null, priceOverride: null,
    addons: addonsFrom(cat), custom: [], discount: { type: 'amt', value: 0 }, notes: '', include: { packages: true, terms: true } };
  S.quotes.unshift(q); save('quotes', true);
  return q;
}
function touch(q) { q.updatedAt = new Date().toISOString(); pdfCache.delete(q.id); save('quotes'); }
function waMessage(q) {
  const c = calc(q), s = S.settings, first = (q.client.name || '').split(' ')[0];
  return [`Hi ${first || 'there'},`, '',
    `Thank you for reaching out to ${s.businessName}! Please find your quotation (${q.no}) attached.`, '',
    q.pkg ? `Package: ${q.pkg.name}` : '', q.shootDate ? `Shoot date: ${fmtD(q.shootDate, true)}` : '',
    `Total: ${money(c.total)}`, `Advance to block your date: ${money(c.advance)} (${c.advPct}%)`, '',
    `The quote is valid for ${num(s.validityDays)} days. Let me know if you have any questions!`].filter((l, i, a) => l || a[i - 1]).join('\n');
}

/* ---------------- PDF page templates ---------------- */
function wordmark() {
  const s = S.settings;
  if (s.logo) return `<div class="logo" style="${bg(s.logo)}"></div>`;
  return `<div class="wm"><b>${esc(s.wordmarkTop)}</b><span>${esc(s.wordmarkBottom)}</span></div>`;
}
function featHTML(t) { return String(t || '').split('\n').map(l => l.trim() ? `<div>${esc(l)}</div>` : '<div class="gap"></div>').join(''); }
function termsHTML(cat) {
  const s = S.settings, adv = num(s.advancePct);
  const text = String(s.terms || '').replace(/\{advance\}/g, adv).replace(/\{balance\}/g, 100 - adv);
  let html = '', depth = 0;
  const open = d => { while (depth < d) { html += '<ul>'; depth++; } while (depth > d) { html += '</ul>'; depth--; } };
  for (const raw of text.split('\n')) {
    if (!raw.trim()) continue;
    const m = raw.match(/^(\s*)[-•*]\s+(.*)$/);
    if (m) { open(m[1].length >= 2 ? 2 : 1); html += `<li>${esc(m[2])}</li>`; }
    else { open(0); html += `<p>${esc(raw.trim())}</p>`; }
  }
  open(0);
  html = html.replace(/<\/li><ul>/g, '<ul>').replace(/<\/ul>(?=<li>|<\/ul>|$)/g, '</ul></li>');
  const adds = cat?.addons || [];
  if (adds.length) html += `<ul><li>OPTIONAL ADD-ONS<ol>${adds.map(a => `<li>${esc(a.name)}: ${num(a.rate) > 0 ? `${esc(money(a.rate))} ${esc(a.unit)}` : 'chargeable'}</li>`).join('')}</ol></li></ul>`;
  return html;
}
const varsOf = t => Object.entries({ bg: t.v.bg, ink: t.v.ink, head: t.v.head, muted: t.v.muted, card: t.v.card, ph: t.v.ph, line: t.v.line, tot: t.v.tot, totInk: t.v.totInk, wm: t.v.wm,
  hf: `'${t.v.hf}'`, bf: `'${t.v.bf}'`, hs: t.v.hs, hw: t.v.hw, hsp: t.v.hsp, tt: t.v.tt, r: t.v.r, pr: t.v.pr, bd: t.v.bd }).map(([k, v]) => `--${k}:${v}`).join(';');

function page1(q, t, c, cat) {
  const s = S.settings;
  const issued = new Date(q.createdAt), valid = addDays(issued, num(s.validityDays));
  const contact = [s.phone, s.email, s.instagram].filter(Boolean).map(esc).join('  ·  ');
  const dense = c.lines.length > 6 ? ' dense' : '';
  const table = `<table class="q-tab${dense}"><thead><tr><th>Item</th><th class="n">Qty</th><th class="n">Rate</th><th class="n">Amount</th></tr></thead><tbody>
    ${c.lines.map(l => `<tr><td>${esc(l.desc)}${l.note ? `<small>${esc(l.note)}</small>` : ''}</td><td class="n">${fmt(l.qty)}</td><td class="n">${esc(money(l.rate))}</td><td class="n">${esc(money(l.amt))}</td></tr>`).join('') || '<tr><td colspan="4">No items yet</td></tr>'}
    </tbody></table>`;
  const totals = `<div class="q-tot">
    ${c.discount ? `<div class="l"><span>Subtotal</span><span>${esc(money(c.subtotal))}</span></div><div class="l"><span>Discount${q.discount.type === 'pct' ? ` (${num(q.discount.value)}%)` : ''}</span><span>− ${esc(money(c.discount))}</span></div>` : ''}
    <div class="big"><small>TOTAL</small><span>${esc(money(c.total))}</span></div>
    <div class="l"><span>Advance to block your date (${c.advPct}%)</span><span>${esc(money(c.advance))}</span></div>
    <div class="l"><span>Balance on the day of the shoot</span><span>${esc(money(c.balance))}</span></div></div>
    ${q.notes ? `<div class="q-note">${esc(q.notes)}</div>` : ''}`;
  const who = `<div><small class="k">Prepared for</small><div class="nm">${esc(q.client.name || 'Client')}</div><div>${[q.client.phone, q.client.email].filter(Boolean).map(esc).join(' · ')}</div></div>`;
  const shoot = `<div><small class="k">Shoot</small><div>${q.shootDate ? esc(fmtD(q.shootDate, true)) : 'Date to be confirmed'}</div><div>${esc(q.location)}</div></div>`;
  const qinfo = `<div><small class="k">Quote</small><div>No. ${esc(q.no)}</div><div>Issued ${esc(fmtD(issued))}</div><div>Valid until ${esc(fmtD(valid))}</div></div>`;
  const foot = `<div class="q-foot"><span>${contact}</span><span>${q.include.terms ? 'Terms & conditions overleaf' : ''}</span></div>`;

  if (t.layout === 'hero') {
    return `<div class="pg hero" style="${varsOf(t)}">
      <div class="heroimg" style="${bg(pkgPhoto(q))}">${q.pkg ? `<div class="cap"><div class="hd">${esc(q.pkg.name)}</div><div>${esc(String(q.pkg.features || '').split('\n').filter(x => x.trim()).join(' · '))}</div></div>` : ''}</div>
      <div class="side">
        <div class="q-head"><div><h1 class="hd">Quotation</h1><div class="sub">${esc(cat?.title || '')}</div></div>${wordmark()}</div>
        <div class="q-meta">${who}${qinfo}${shoot}</div>
        ${table}<div class="grow"></div>${totals}${foot}
      </div></div>`;
  }
  const pkgCard = q.pkg ? `<div class="pcard"><div class="photo" style="${bg(pkgPhoto(q))}"></div><div class="nm hd">${esc(q.pkg.name)}</div><div class="feat">${featHTML(q.pkg.features)}</div></div>` : '';
  return `<div class="pg" style="${varsOf(t)}">
    <div class="q-head"><div><h1 class="hd">Quotation</h1><div class="sub">${esc(cat?.title || '')}</div></div>${wordmark()}</div>
    <div class="q-meta">${who}${shoot}${qinfo}</div>
    <div class="q-body${pkgCard ? '' : ' solo'}">${pkgCard}<div>${table}${totals}</div></div>${foot}</div>`;
}
function pagesHTML(q, only1) {
  const t = tplOf(q.tpl), c = calc(q), cat = catOf(q);
  let out = page1(q, t, c, cat);
  if (only1) return out;
  if (q.include.packages && cat && cat.packages.length) {
    const n = Math.min(cat.packages.length, 4);
    out += `<div class="pg" style="${varsOf(t)}"><h2 class="t hd">${esc(cat.title)} Packages</h2>
      <div class="p-grid" style="grid-template-columns:repeat(${n},minmax(0,1fr))">
      ${cat.packages.slice(0, 4).map(p => `<div class="p-col${p.id === q.packageId ? ' on' : ''}"><div class="nm hd">${esc(p.name)}</div>
        <div class="pcard">${p.id === q.packageId ? '<div class="tag">Your package</div>' : ''}<div class="photo" style="${bg(p.photo)}"></div><div class="feat">${featHTML(p.features)}</div><div class="price hd">${esc(money(p.price))}</div></div></div>`).join('')}
      </div></div>`;
  }
  if (q.include.terms) out += `<div class="pg" style="${varsOf(t)}"><h2 class="t hd">Terms &amp; Conditions</h2><div class="terms">${termsHTML(cat)}</div><div class="corner">${wordmark()}</div></div>`;
  return out;
}
// scaled, non-interactive copy of pages inside a container
function mountPreview(container, html, width) {
  const tmp = document.createElement('div'); tmp.innerHTML = html;
  container.innerHTML = '';
  [...tmp.children].forEach(pg => { const w = document.createElement('div'); w.className = 'pv'; w.append(pg); container.append(w); });
  const fit = () => { const w = width || Math.min(container.clientWidth - 32, 1123); const k = w / 1123; container.querySelectorAll('.pv').forEach(pv => { pv.style.width = w + 'px'; pv.style.height = 794 * k + 'px'; pv.firstChild.style.transform = `scale(${k})`; }); };
  fit(); return fit;
}

/* ---------------- PDF build & share ---------------- */
const pdfCache = new Map();
async function buildPDF(q) {
  const host = $('#renderHost');
  host.innerHTML = pagesHTML(q);
  try {
    await Promise.all(['400 20px Cinzel', '600 20px Cinzel', '400 16px Lora', '600 16px Lora', 'italic 400 16px Lora', "400 16px 'Playfair Display'", "600 16px 'Playfair Display'", "italic 400 16px 'Playfair Display'", '300 16px Jost', '400 16px Jost', '500 16px Jost'].map(f => document.fonts.load(f).catch(() => {})));
    await document.fonts.ready;
    await Promise.all([...host.querySelectorAll('[style*="background-image"]')].map(el => new Promise(r => { const m = el.style.backgroundImage.match(/url\(["']?(.*?)["']?\)/); if (!m) return r(); const i = new Image(); i.onload = i.onerror = r; i.src = m[1]; })));
    const { jsPDF } = window.jspdf;
    const pdf = new jsPDF({ orientation: 'landscape', unit: 'pt', format: 'a4', compress: true });
    const W = pdf.internal.pageSize.getWidth(), H = pdf.internal.pageSize.getHeight();
    const pages = [...host.querySelectorAll('.pg')];
    for (let i = 0; i < pages.length; i++) {
      busy(true, `Preparing PDF… page ${i + 1} of ${pages.length}`);
      const canvas = await html2canvas(pages[i], { scale: 2, backgroundColor: tplOf(q.tpl).v.bg, logging: false, x: 0, y: 0, scrollX: 0, scrollY: 0, windowWidth: 1123, windowHeight: 794 });
      if (i) pdf.addPage();
      pdf.addImage(canvas.toDataURL('image/jpeg', 0.9), 'JPEG', 0, 0, W, H, undefined, 'FAST');
      canvas.width = canvas.height = 0;
    }
    pdf.setProperties({ title: `Quotation ${q.no}`, author: S.settings.businessName });
    const name = `Quotation-${(q.client.name || 'Client').replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}-${q.no}.pdf`;
    return new File([pdf.output('blob')], name, { type: 'application/pdf' });
  } finally { host.innerHTML = ''; busy(false); }
}
function download(file) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function copyText(t) { try { await navigator.clipboard.writeText(t); toast('Message copied — paste it in WhatsApp'); } catch { toast('Could not copy'); } }
async function sharePDF(q) {
  let file = pdfCache.get(q.id);
  if (!file) {
    busy(true, 'Preparing PDF…');
    try { file = await buildPDF(q); pdfCache.set(q.id, file); }
    catch (e) { console.error(e); busy(false); return toast('PDF failed: ' + e.message); }
  }
  const canShare = navigator.canShare && navigator.canShare({ files: [file] });
  const phone = String(q.client.phone || '').replace(/\D/g, '');
  const wa = phone ? `https://wa.me/${phone.length === 10 ? '91' + phone : phone}?text=${encodeURIComponent(waMessage(q))}` : '';
  let framed = false; try { framed = window.top !== window; } catch { framed = true; }
  sheet(`<h3>Your PDF is ready</h3><p>${esc(file.name)} · ${(file.size / 1024 / 1024).toFixed(1)} MB</p>
    ${framed ? '<p style="background:#f3e7d6;color:#7a5530;padding:10px;border-radius:10px">You\'re trying the app inside Claude, which blocks saving files. Use Preview all pages to see the PDF. Saving and sharing work in the installed app.</p>' : ''}
    ${canShare ? `<button class="btn block" data-share>${ICON.share}Share PDF (WhatsApp, Mail, AirDrop)</button>` : ''}
    <button class="btn ${canShare ? 'soft' : ''} block" data-dl>Save PDF</button>
    <button class="btn soft block" data-copy>${ICON.copy}Copy WhatsApp message</button>
    ${wa ? `<a class="btn soft block" href="${esc(wa)}" target="_blank" rel="noopener">Open chat with ${esc(q.client.name || 'client')}</a>` : ''}
    <button class="btn ghost block" data-x>Done</button>`, b => {
    const sent = () => { if (q.status === 'draft') { q.status = 'sent'; touch(q); } };
    b.querySelector('[data-share]')?.addEventListener('click', async () => {
      try { await navigator.share({ files: [file], title: file.name }); sent(); toast('Shared'); }
      catch (e) { if (e.name !== 'AbortError') toast('Share failed: ' + e.message); }
    });
    b.querySelector('[data-dl]').onclick = () => { download(file); sent(); };
    b.querySelector('[data-copy]').onclick = () => copyText(waMessage(q));
    b.querySelector('[data-x]').onclick = () => { closeSheet(); route(); };
  });
}
let fitModal = null;
function preview(q) {
  $('#modalTitle').textContent = `Preview · ${q.no}`;
  $('#modal').hidden = false;
  fitModal = mountPreview($('#modalBody'), pagesHTML(q));
}
$('#modalClose').onclick = () => { $('#modal').hidden = true; $('#modalBody').innerHTML = ''; fitModal = null; };
window.addEventListener('resize', () => fitModal && fitModal());

/* ---------------- image resize ---------------- */
function readImage(file, max = 1200) {
  return new Promise((res, rej) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
      c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      res(c.toDataURL(file.type === 'image/png' && max < 600 ? 'image/png' : 'image/jpeg', 0.85));
    };
    img.onerror = () => rej(new Error('Could not read that image'));
    img.src = url;
  });
}

/* ---------------- views ---------------- */
const main = $('#main');
function chrome(title, { back, act } = {}) {
  $('#title').textContent = title;
  const b = $('#back'); b.style.visibility = back ? 'visible' : 'hidden'; b.onclick = () => location.hash = back;
  $('#topAct').innerHTML = act || '';
}
function setTab(t) { document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === t)); }

let query = '', filter = 'all';
function viewQuotes() {
  chrome('Quotes'); setTab('quotes');
  const now = new Date(), ym = `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
  const month = S.quotes.filter(q => q.createdAt.slice(0, 7) === ym);
  const quoted = month.reduce((s, q) => s + calc(q).total, 0);
  const booked = S.quotes.filter(q => q.status === 'confirmed' && (q.shootDate || q.createdAt).slice(0, 7) >= ym).reduce((s, q) => s + calc(q).total, 0);
  const open = S.quotes.filter(q => q.status === 'sent').length;
  const hr = now.getHours(), greet = hr < 12 ? 'Good morning' : hr < 17 ? 'Good afternoon' : 'Good evening';
  const ql = query.toLowerCase();
  const list = S.quotes.filter(q => (filter === 'all' || q.status === filter) && (!ql || [q.client.name, q.client.phone, q.no, q.pkg?.name].join(' ').toLowerCase().includes(ql)));
  main.innerHTML = `<div class="hello"><div><h2>${greet}</h2><p>${esc(S.settings.businessName)} · ${now.toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</p></div><a class="btn" href="#new">+ New quote</a></div>
    <div class="stats"><div class="stat"><small>Quoted this month</small><b>${esc(money(quoted))}</b></div><div class="stat dark"><small>Confirmed bookings</small><b>${esc(money(booked))}</b></div><div class="stat"><small>Awaiting reply</small><b>${open}</b></div></div>
    ${S.quotes.length ? `<input class="search" id="search" type="search" placeholder="Search name, phone, package or quote no." value="${esc(query)}">
    <div class="chips">${['all', 'draft', 'sent', 'confirmed'].map(f => `<button class="chip ${filter === f ? 'on' : ''}" data-f="${f}">${f[0].toUpperCase() + f.slice(1)} · ${f === 'all' ? S.quotes.length : S.quotes.filter(q => q.status === f).length}</button>`).join('')}</div>` : ''}
    ${S.quotes.length ? '' : `<div class="card empty"><h2>No quotes yet</h2><p>Pick a package, type the client's name and send a beautiful PDF in under a minute.</p><a class="btn" href="#new">Make your first quote</a></div>`}
    <div class="qlist">${list.map(q => { const c = calc(q); return `<button class="qitem" data-open="${q.id}"><span class="th" style="${bg(pkgPhoto(q))}"></span>
      <b>${esc(q.client.name || 'Untitled client')}</b><span class="amt">${esc(money(c.total))}</span>
      <span class="sub">${esc(q.pkg?.name || 'Custom')}${q.shootDate ? ' · ' + esc(fmtD(q.shootDate)) : ''} · ${esc(q.no)}</span><span class="badge ${q.status}">${q.status}</span></button>`; }).join('')}</div>
    ${S.quotes.length && !list.length ? '<p class="empty">No quotes match.</p>' : ''}`;
  const s = $('#search'); if (s) s.oninput = () => { query = s.value; const pos = s.selectionStart; viewQuotes(); const n = $('#search'); n.focus(); n.setSelectionRange(pos, pos); };
  main.querySelectorAll('[data-f]').forEach(b => b.onclick = () => { filter = b.dataset.f; viewQuotes(); });
  main.querySelectorAll('[data-open]').forEach(el => el.onclick = () => location.hash = 'quote/' + el.dataset.open);
}

function tplPicker(q, cur, attr) {
  return TEMPLATES.map(t => `<button class="tpl ${t.id === cur ? 'on' : ''}" ${attr}="${t.id}"><div class="pv" data-thumb="${t.id}"></div><b>${esc(t.name)}</b><span>${esc(t.note)}</span></button>`).join('');
}
function fillThumbs(root, q) {
  root.querySelectorAll('[data-thumb]').forEach(el => {
    const t = el.dataset.thumb; const w = el.parentNode.clientWidth - 12 || 156;
    const k = w / 1123; el.style.width = w + 'px'; el.style.height = 794 * k + 'px';
    el.innerHTML = pagesHTML({ ...q, tpl: t }, true); el.firstChild.style.transform = `scale(${k})`;
  });
}
function sampleQuote() {
  const cat = S.catalogs[0], p = cat?.packages[1] || cat?.packages[0];
  return { id: 'sample', no: 'AP-0000-000', status: 'draft', createdAt: new Date().toISOString(), catalogId: cat?.id, tpl: 'sage', shootDate: todayISO(), location: 'Hyderabad',
    client: { name: 'Client Name', phone: '', email: '' }, packageId: p?.id || null, pkg: p ? { name: p.name, features: p.features, price: p.price } : null, priceOverride: null,
    addons: [], custom: [], discount: { type: 'amt', value: 0 }, notes: '', include: { packages: true, terms: true } };
}

function viewQuote(id) {
  const q = S.quotes.find(x => x.id === id);
  if (!q) return location.hash = 'quotes';
  q.tpl = q.tpl || 'sage';
  chrome(q.no, { back: 'quotes', act: `<button class="link" id="more" aria-label="More">•••</button>` });
  setTab('quotes');
  const cat = catOf(q);
  main.innerHTML = `<div class="editor"><div>
    <section class="card"><div class="sec-h"><span class="n">1</span>Package</div>
      ${S.catalogs.length > 1 ? `<div class="cats">${S.catalogs.map(c => `<button class="chip ${c.id === q.catalogId ? 'on' : ''}" data-cat="${c.id}">${esc(c.title)}</button>`).join('')}</div>` : ''}
      <div class="pkgs">${(cat?.packages || []).map(p => `<button class="pkg ${p.id === q.packageId ? 'on' : ''}" data-pkg="${p.id}"><div class="ph" style="${bg(p.photo)}"></div><b>${esc(p.name)}</b><span>${esc(money(p.price))}</span></button>`).join('')}
        <button class="pkg ${!q.packageId ? 'on' : ''}" data-pkg=""><div class="ph"></div><b>Custom</b><span>Line items only</span></button></div>
      ${q.pkg ? `<label class="f" style="margin-top:12px">Special price for this client (optional)<input data-b="priceOverride" data-num value="${q.priceOverride ?? ''}" inputmode="numeric" placeholder="Usual price ${esc(money(q.pkg.price))}"></label>` : ''}
    </section>

    <section class="card"><div class="sec-h"><span class="n">2</span>Client & shoot</div><div class="grid2">
      <label class="f">Name<input data-b="client.name" value="${esc(q.client.name)}" placeholder="Customer name" autocomplete="off" autocapitalize="words" enterkeyhint="next"></label>
      <label class="f">Phone / WhatsApp<input data-b="client.phone" value="${esc(q.client.phone)}" type="tel" inputmode="tel" placeholder="98480 12345"></label>
      <label class="f">Shoot date<input data-b="shootDate" value="${esc(q.shootDate)}" type="date"></label>
      <label class="f">Location<input data-b="location" value="${esc(q.location)}" placeholder="Studio, outdoor or home"></label>
    </div></section>

    <section class="card"><div class="sec-h"><span class="n">3</span>Add-ons</div>
      ${q.addons.map((a, i) => `<div class="addon"><div><div class="nm">${esc(a.name)}</div><div class="rt">${esc(S.settings.currency)}<input data-b="addons.${i}.rate" data-num value="${a.rate}" inputmode="numeric" aria-label="Rate"> ${esc(a.unit)}</div></div>
        <div class="step"><button data-step="${i}" data-d="-1" aria-label="Less">−</button><input data-b="addons.${i}.qty" data-num value="${a.qty}" inputmode="numeric" aria-label="Quantity"><button data-step="${i}" data-d="1" aria-label="More">+</button></div></div>`).join('') || '<p class="muted">No add-ons for this shoot type. Add them in Packages.</p>'}
    </section>

    <section class="card"><div class="sec-h"><span class="n">4</span>Design</div>
      <div class="tpls" id="tpls">${tplPicker(q, q.tpl, 'data-tpl')}</div>
    </section>

    <details class="card" ${q.custom.length || q.discount.value || q.notes ? 'open' : ''}><summary>Discount, extra items & notes</summary><div class="in">
      <div class="row"><div class="seg"><button data-dt="amt" class="${q.discount.type === 'amt' ? 'on' : ''}">${esc(S.settings.currency)}</button><button data-dt="pct" class="${q.discount.type === 'pct' ? 'on' : ''}">%</button></div>
      <input style="flex:1;width:auto" data-b="discount.value" data-num value="${q.discount.value || ''}" inputmode="decimal" placeholder="Discount"></div>
      <p class="muted" style="margin:16px 0 8px">Extra items</p>
      ${q.custom.map((c, i) => `<div class="cline"><input data-b="custom.${i}.desc" value="${esc(c.desc)}" placeholder="e.g. Drone coverage"><input data-b="custom.${i}.qty" data-num value="${c.qty}" inputmode="numeric" aria-label="Qty"><input data-b="custom.${i}.rate" data-num value="${c.rate || ''}" inputmode="numeric" placeholder="Rate"><button class="x" data-delc="${i}" aria-label="Remove">×</button></div>`).join('')}
      <button class="btn soft small" id="addc">+ Add item</button>
      <label class="f" style="margin-top:16px">Note printed on the quote<input data-b="notes" value="${esc(q.notes)}" placeholder="e.g. Includes 2 outfit changes"></label>
    </div></details>

    <details class="card"><summary>More options</summary><div class="in">
      <label class="toggle">Include packages page<input type="checkbox" data-inc="packages" ${q.include.packages ? 'checked' : ''}></label>
      <label class="toggle">Include terms & conditions<input type="checkbox" data-inc="terms" ${q.include.terms ? 'checked' : ''}></label>
      <div class="grid2" style="margin-top:8px">
        <label class="f">Email (optional)<input data-b="client.email" value="${esc(q.client.email)}" type="email" inputmode="email"></label>
        <label class="f">Status<select data-b="status">${['draft', 'sent', 'confirmed'].map(s => `<option ${q.status === s ? 'selected' : ''} value="${s}">${s[0].toUpperCase() + s.slice(1)}</option>`).join('')}</select></label>
      </div>
    </div></details>
  </div>
  <aside class="side"><div class="live" id="live" title="Open full preview"></div><div class="sum" id="sum"></div>
    <div class="actions"><button class="btn block" id="share">${ICON.share}Share PDF</button><button class="btn soft block" id="prev">${ICON.eye}Preview all pages</button></div></aside></div>
  <div class="mini"><button class="link" id="prev2">Preview</button><div><small>Total</small><b id="miniTot"></b></div><button class="btn" id="share2">Share PDF</button></div>`;

  const live = $('#live');
  const renderLive = () => { if (getComputedStyle(live).display === 'none') return; mountPreview(live, pagesHTML(q, true), live.clientWidth || 380); };
  const liveLater = debounce(renderLive, 250);
  const renderSum = () => { const c = calc(q); $('#sum').innerHTML = `${c.discount ? `<div class="l"><span>Subtotal</span><span>${esc(money(c.subtotal))}</span></div><div class="l"><span>Discount</span><span>− ${esc(money(c.discount))}</span></div>` : ''}
    <div class="l tot"><span>Total</span><span>${esc(money(c.total))}</span></div><div class="l"><span>Advance ${c.advPct}%</span><span>${esc(money(c.advance))}</span></div><div class="l"><span>Balance on shoot day</span><span>${esc(money(c.balance))}</span></div>`;
    $('#miniTot').textContent = money(c.total); liveLater(); };
  renderSum(); renderLive();
  requestAnimationFrame(() => fillThumbs($('#tpls'), q));
  const thumbsLater = debounce(() => fillThumbs($('#tpls'), q), 600);

  main.querySelectorAll('[data-b]').forEach(el => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', () => {
    const path = el.dataset.b.split('.'); let o = q; while (path.length > 1) o = o[path.shift()];
    let v = el.value;
    if (el.dataset.num !== undefined) v = el.dataset.b === 'priceOverride' && v.trim() === '' ? null : num(v);
    o[path[0]] = v; touch(q); renderSum(); thumbsLater();
  }));
  main.querySelectorAll('[data-step]').forEach(b => b.onclick = () => {
    const a = q.addons[b.dataset.step]; a.qty = Math.max(0, num(a.qty) + num(b.dataset.d));
    b.parentNode.querySelector('input').value = a.qty; touch(q); renderSum();
  });
  main.querySelectorAll('[data-pkg]').forEach(b => b.onclick = () => {
    const p = cat?.packages.find(p => p.id === b.dataset.pkg);
    q.packageId = p ? p.id : null; q.pkg = p ? { name: p.name, features: p.features, price: p.price } : null; q.priceOverride = null;
    touch(q); const y = scrollY; viewQuote(id); scrollTo(0, y);
  });
  main.querySelectorAll('[data-cat]').forEach(b => b.onclick = () => { const c = S.catalogs.find(c => c.id === b.dataset.cat); q.catalogId = c.id; q.packageId = null; q.pkg = null; q.addons = addonsFrom(c); touch(q); viewQuote(id); });
  main.querySelectorAll('[data-tpl]').forEach(b => b.onclick = () => { q.tpl = b.dataset.tpl; touch(q); main.querySelectorAll('[data-tpl]').forEach(x => x.classList.toggle('on', x === b)); renderLive(); toast(`Design: ${tplOf(q.tpl).name}`); });
  const rerender = () => { const y = scrollY; viewQuote(id); scrollTo(0, y); };
  $('#addc').onclick = () => { q.custom.push({ desc: '', qty: 1, rate: 0 }); touch(q); rerender(); main.querySelector(`[data-b="custom.${q.custom.length - 1}.desc"]`)?.focus(); };
  main.querySelectorAll('[data-delc]').forEach(b => b.onclick = () => { q.custom.splice(+b.dataset.delc, 1); touch(q); rerender(); });
  main.querySelectorAll('[data-dt]').forEach(b => b.onclick = () => { q.discount.type = b.dataset.dt; touch(q); rerender(); });
  main.querySelectorAll('[data-inc]').forEach(b => b.onchange = () => { q.include[b.dataset.inc] = b.checked; touch(q); });
  $('#share').onclick = $('#share2').onclick = () => sharePDF(q);
  $('#prev').onclick = $('#prev2').onclick = live.onclick = () => preview(q);
  $('#more').onclick = () => sheet(`<h3>${esc(q.no)}</h3><button class="btn soft block" data-conf>Mark as confirmed</button><button class="btn soft block" data-dup>Duplicate as new quote</button><button class="btn danger block" data-del>Delete quote</button><button class="btn ghost block" data-x>Close</button>`, b => {
    b.querySelector('[data-conf]').onclick = () => { q.status = 'confirmed'; touch(q); closeSheet(); toast('Marked as confirmed'); rerender(); };
    b.querySelector('[data-dup]').onclick = () => { const n = clone(q); Object.assign(n, { id: uid('q'), no: nextNo(), status: 'draft', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }); n.client = { name: '', phone: '', email: '' }; n.shootDate = ''; S.quotes.unshift(n); save('quotes', true); closeSheet(); location.hash = 'quote/' + n.id; };
    b.querySelector('[data-del]').onclick = async () => { closeSheet(); if (await ask(`Delete ${q.no}?`)) { S.quotes = S.quotes.filter(x => x !== q); save('quotes', true); location.hash = 'quotes'; } };
    b.querySelector('[data-x]').onclick = closeSheet;
  });
}

function viewCatalogs() {
  chrome('Packages'); setTab('catalog');
  main.innerHTML = `<p class="muted">Each shoot type has its own packages, add-ons and packages page. Changes here don't alter quotes you've already sent.</p>
    <div class="qlist">${S.catalogs.map(c => `<button class="qitem" data-cat="${c.id}"><span class="th" style="${bg(c.packages.find(p => p.photo)?.photo)}"></span><b>${esc(c.title)}</b><span class="amt">›</span><span class="sub">${c.packages.length} packages · ${c.addons.length} add-ons</span></button>`).join('')}</div>
    <button class="btn soft block" id="addcat" style="margin-top:14px">+ New shoot type</button>`;
  main.querySelectorAll('[data-cat]').forEach(el => el.onclick = () => location.hash = 'catalog/' + el.dataset.cat);
  $('#addcat').onclick = () => { const c = { id: uid('cat'), title: 'New shoot type', packages: [{ id: uid('pkg'), name: 'Classic', photo: null, price: 0, features: '' }], addons: [] }; S.catalogs.push(c); save('catalogs', true); location.hash = 'catalog/' + c.id; };
}

function viewCatalog(id) {
  const c = S.catalogs.find(x => x.id === id);
  if (!c) return location.hash = 'catalog';
  chrome(c.title, { back: 'catalog' }); setTab('catalog');
  main.innerHTML = `<section class="card"><label class="f">Shoot type (prints as "… Packages")<input data-c="title" value="${esc(c.title)}"></label></section>
    <section class="card"><h2>Packages</h2><p class="muted" style="margin-top:-6px">One feature per line. Leave an empty line to add a gap, like your Canva layout. Up to 4 packages show on the packages page.</p>
    ${c.packages.map((p, i) => `<div class="pedit"><label class="ph" style="${bg(p.photo)}"><span>${p.photo ? 'Change photo' : 'Add photo'}</span><input type="file" accept="image/*" data-photo="${i}"></label>
      <div class="grid2" style="grid-template-columns:1fr">
        <div class="row"><label class="f" style="flex:2">Name<input data-p="${i}.name" value="${esc(p.name)}"></label><label class="f" style="flex:1">Price<input data-p="${i}.price" data-num value="${p.price}" inputmode="numeric"></label></div>
        <label class="f">Features<textarea data-p="${i}.features">${esc(p.features)}</textarea></label>
        <div class="row">${i ? `<button class="btn soft small" data-up="${i}">Move left</button>` : ''}${p.photo ? `<button class="btn soft small" data-rmph="${i}">Remove photo</button>` : ''}<button class="btn danger small" data-delp="${i}">Delete</button></div>
      </div></div>`).join('')}
    <button class="btn soft block" id="addp" style="margin-top:14px">+ Add package</button></section>
    <section class="card"><h2>Add-ons</h2><p class="muted" style="margin-top:-6px">A rate of 0 prints as "chargeable" in the terms.</p>
    ${c.addons.map((a, i) => `<div class="arow"><input data-a="${i}.name" value="${esc(a.name)}" placeholder="Name"><input class="u" data-a="${i}.unit" value="${esc(a.unit)}" placeholder="per image"><input data-a="${i}.rate" data-num value="${a.rate}" inputmode="numeric" placeholder="Rate"><button class="link" data-dela="${i}" aria-label="Remove" style="color:var(--danger)">×</button></div>`).join('')}
    <button class="btn soft small" id="adda">+ Add add-on</button></section>
    ${S.catalogs.length > 1 ? '<button class="btn danger block" id="delcat">Delete this shoot type</button>' : ''}`;
  const bind = (attr, arr) => main.querySelectorAll(`[data-${attr}]`).forEach(el => el.oninput = () => {
    const [i, k] = el.dataset[attr].split('.'); arr()[i][k] = el.dataset.num !== undefined ? num(el.value) : el.value; save('catalogs');
  });
  bind('p', () => c.packages); bind('a', () => c.addons);
  main.querySelector('[data-c]').oninput = e => { c.title = e.target.value; $('#title').textContent = c.title; save('catalogs'); };
  main.querySelectorAll('[data-photo]').forEach(el => el.onchange = async () => {
    const f = el.files[0]; if (!f) return; busy(true, 'Saving photo…');
    try { c.packages[el.dataset.photo].photo = await readImage(f); await save('catalogs', true); } catch (e) { toast(e.message); }
    busy(false); viewCatalog(id);
  });
  main.querySelectorAll('[data-rmph]').forEach(b => b.onclick = () => { c.packages[b.dataset.rmph].photo = null; save('catalogs', true); viewCatalog(id); });
  main.querySelectorAll('[data-up]').forEach(b => b.onclick = () => { const i = +b.dataset.up; [c.packages[i - 1], c.packages[i]] = [c.packages[i], c.packages[i - 1]]; save('catalogs', true); viewCatalog(id); });
  main.querySelectorAll('[data-delp]').forEach(b => b.onclick = async () => { if (await ask(`Delete package "${c.packages[b.dataset.delp].name}"?`)) { c.packages.splice(+b.dataset.delp, 1); save('catalogs', true); viewCatalog(id); } });
  main.querySelectorAll('[data-dela]').forEach(b => b.onclick = () => { c.addons.splice(+b.dataset.dela, 1); save('catalogs', true); viewCatalog(id); });
  $('#addp').onclick = () => { c.packages.push({ id: uid('pkg'), name: 'New package', photo: null, price: 0, features: '' }); save('catalogs', true); viewCatalog(id); };
  $('#adda').onclick = () => { c.addons.push({ id: uid('add'), name: '', unit: 'per item', rate: 0 }); save('catalogs', true); viewCatalog(id); };
  const dc = $('#delcat'); if (dc) dc.onclick = async () => { if (await ask(`Delete "${c.title}" and its packages?`)) { S.catalogs = S.catalogs.filter(x => x !== c); save('catalogs', true); location.hash = 'catalog'; } };
}

function viewSettings() {
  chrome('Settings'); setTab('settings');
  const s = S.settings;
  const f = (k, label, extra = '') => `<label class="f">${label}<input data-s="${k}" value="${esc(s[k])}" ${extra}></label>`;
  main.innerHTML = `<section class="card"><h2>Default design</h2><p class="muted" style="margin-top:-6px">New quotes start with this design. You can change it on any quote.</p>
      <div class="tgrid" id="tgrid">${tplPicker(null, s.defaultTpl || 'sage', 'data-dtpl')}</div></section>
    <section class="card"><h2>Business</h2><div class="grid2">
      ${f('businessName', 'Business name')}${f('phone', 'Phone (printed on quote)', 'type="tel"')}${f('email', 'Email', 'type="email"')}${f('instagram', 'Instagram / website')}
    </div></section>
    <section class="card"><h2>Wordmark</h2><div class="grid2">${f('wordmarkTop', 'Large text')}${f('wordmarkBottom', 'Small text')}</div>
      <div class="row" style="margin-top:12px"><label class="btn soft small" style="position:relative">${s.logo ? 'Change logo image' : 'Use a logo image instead'}<input type="file" accept="image/*" id="logo" style="position:absolute;inset:0;opacity:0"></label>${s.logo ? '<button class="btn danger small" id="rmlogo">Remove logo</button>' : ''}</div>
      <p class="muted">A transparent PNG works best. Without one, the text above is used.</p></section>
    <section class="card"><h2>Quote defaults</h2><div class="grid2">
      ${f('advancePct', 'Advance to block date (%)', 'inputmode="numeric" data-num')}${f('validityDays', 'Quote valid for (days)', 'inputmode="numeric" data-num')}
      ${f('prefix', 'Quote number prefix')}${f('currency', 'Currency label (Rs. or ₹)')}
    </div></section>
    <section class="card"><h2>Terms & conditions</h2><p class="muted" style="margin-top:-6px">Start a line with "- " for a bullet, two spaces + "- " for a sub-bullet. {advance} and {balance} fill in the percentages. Add-ons are listed automatically.</p>
      <textarea data-s="terms" style="min-height:240px">${esc(s.terms)}</textarea></section>
    <section class="card"><h2>Backup & other devices</h2><p class="muted" style="margin-top:-6px">Quotes live on this device only. To move them to your iPad or Mac, export a backup here and import it there (AirDrop works well).</p>
      <div class="row"><button class="btn" id="exp">Export backup</button><label class="btn soft" style="position:relative">Import backup<input type="file" accept="application/json,.json" id="imp" style="position:absolute;inset:0;opacity:0"></label></div></section>
    <p class="muted" style="text-align:center">Quote Studio v0.2 · works offline</p>`;
  const sq = sampleQuote();
  requestAnimationFrame(() => fillThumbs($('#tgrid'), sq));
  main.querySelectorAll('[data-dtpl]').forEach(b => b.onclick = () => { s.defaultTpl = b.dataset.dtpl; save('settings', true); main.querySelectorAll('[data-dtpl]').forEach(x => x.classList.toggle('on', x === b)); toast(`New quotes will use ${tplOf(s.defaultTpl).name}`); });
  main.querySelectorAll('[data-s]').forEach(el => el.oninput = () => { s[el.dataset.s] = el.dataset.num !== undefined ? num(el.value) : el.value; pdfCache.clear(); save('settings'); });
  $('#logo').onchange = async e => { const fl = e.target.files[0]; if (!fl) return; try { s.logo = await readImage(fl, 500); await save('settings', true); } catch (er) { toast(er.message); } viewSettings(); };
  const rl = $('#rmlogo'); if (rl) rl.onclick = () => { s.logo = null; save('settings', true); viewSettings(); };
  $('#exp').onclick = async () => {
    const file = new File([JSON.stringify({ app: 'quote-studio', version: 1, exportedAt: new Date().toISOString(), settings: S.settings, catalogs: S.catalogs, quotes: S.quotes })], `quote-studio-backup-${todayISO()}.json`, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file] }); } catch (er) { if (er.name !== 'AbortError') download(file); } }
    else download(file);
  };
  $('#imp').onchange = async e => {
    const fl = e.target.files[0]; if (!fl) return;
    try {
      const d = JSON.parse(await fl.text());
      if (d.app !== 'quote-studio') throw new Error('Not a Quote Studio backup');
      if (!(await ask(`Replace everything on this device with the backup (${d.quotes.length} quotes)?`))) return;
      Object.assign(S, { settings: d.settings, catalogs: d.catalogs, quotes: d.quotes });
      await Promise.all(['settings', 'catalogs', 'quotes'].map(k => save(k, true)));
      toast('Backup imported'); location.hash = 'quotes';
    } catch (er) { toast('Import failed: ' + er.message); }
  };
}

/* ---------------- router & boot ---------------- */
function route() {
  const h = location.hash.slice(1) || 'quotes';
  closeSheet(); if (!$('#modal').hidden) $('#modalClose').click();
  window.scrollTo(0, 0);
  if (h === 'new') { const q = newQuote(); history.replaceState(null, '', '#quote/' + q.id); return viewQuote(q.id); }
  const [v, id] = h.split('/');
  if (v === 'quote') return viewQuote(id);
  if (v === 'catalog') return id ? viewCatalog(id) : viewCatalogs();
  if (v === 'settings') return viewSettings();
  viewQuotes();
}

async function boot() {
  try {
    const [s, c, q] = await Promise.all(['settings', 'catalogs', 'quotes'].map(k => DB.get(k)));
    S.settings = s || clone(SEED.settings); S.catalogs = c || clone(SEED.catalogs); S.quotes = q || [];
    if (!s) await Promise.all(['settings', 'catalogs', 'quotes'].map(k => save(k, true)));
  } catch (e) {
    S.settings = clone(SEED.settings); S.catalogs = clone(SEED.catalogs); S.quotes = [];
    toast('Storage unavailable — changes will not be kept');
  }
  navigator.storage?.persist?.().catch(() => {});
  window.addEventListener('hashchange', route);
  route();
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
}
window.QS = { S, calc, pagesHTML, buildPDF, TEMPLATES }; // for tests
boot();
}
