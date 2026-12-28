/* SMART COLLEGE — PAEC Model College For Boys Chashma — front-end (save as public/app.js) */
'use strict';

/* ───────────── state & tiny helpers ───────────── */
const COLLEGE = 'PAEC Model College For Boys Chashma';
const S = { me: null, csrf: '', lk: { classes: [], sections: [], subjects: [], teachers: [] }, key: null, tok: 0, ff: null, alerted: 0 };
const AFTER = { fn: null };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const today = () => new Date().toISOString().slice(0, 10);
const fmtD = s => { if (!s) return ''; const d = new Date(s + 'T00:00:00'); return isNaN(d) ? esc(s) : d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }); };
const rs = n => 'Rs ' + Number(n || 0).toLocaleString('en-US');
const day10 = s => String(s || '').slice(0, 10);
const pairs = a => a.map(x => [x, x]);
const nm = (t, id) => { const x = (S.lk[t] || []).find(r => String(r.id) === String(id)); return x ? x.name : ''; };
const opts = t => (S.lk[t] || []).map(r => [r.id, r.name]);
const BS = 'text-decoration:none;padding:8px 14px;border-radius:11px;color:#fff;font-weight:600;background:linear-gradient(120deg,var(--btn1),var(--btn2))';

let _tt;
function toast(m, bad) {
  const t = $('#toast');
  t.textContent = m;
  t.style.borderLeftColor = bad ? '#ff6b5e' : '';
  t.classList.add('show');
  clearTimeout(_tt);
  _tt = setTimeout(() => t.classList.remove('show'), bad ? 5000 : 3200);
}
const go = async fn => { try { return await fn(); } catch (e) { toast(e.message || 'Something went wrong', 1); } };

/* ───────────── API ───────────── */
async function api(p, m = 'GET', b) {
  const o = { method: m, headers: { Accept: 'application/json' }, credentials: 'same-origin' };
  if (m !== 'GET') {
    o.headers['Content-Type'] = 'application/json';
    o.headers['x-csrf-token'] = S.csrf || '';
    o.body = JSON.stringify(b || {});
  }
  let r;
  try { r = await fetch('/api' + p, o); }
  catch { throw new Error('Cannot reach the server. Check your connection.'); }
  let d = null;
  try { d = await r.json(); } catch { /* empty body */ }
  if (!r.ok) {
    const csrfBad = r.status === 403 && d && d.error === 'Invalid CSRF token';
    if ((r.status === 401 && !['/login', '/me', '/csrf'].includes(p)) || csrfBad) {
      S.me = null;
      showLogin('Session expired. Please sign in again.');
    }
    const e = new Error((d && d.error) || ('Request failed (' + r.status + ')'));
    e.status = r.status;
    throw e;
  }
  return d;
}
async function loadLookups() {
  const l = await api('/lookups');
  S.lk = { classes: l.classes || [], sections: l.sections || [], subjects: l.subjects || [], teachers: l.teachers || [] };
}

/* ───────────── sortable tables ───────────── */
const TB = {};
let _tb = 0;
function table(rows, cols, o = {}) {
  const id = 't' + (++_tb);
  TB[id] = { rows: rows.slice(), cols, o, sort: null };
  return `<div class="tw" data-tb="${id}">${tableInner(id)}</div>`;
}
function tableInner(id) {
  const T = TB[id], { cols, o } = T;
  let rows = T.rows;
  if (T.sort) {
    const c = cols[T.sort.i];
    const key = r => String(c.v(r) ?? '').replace(/<[^>]*>/g, '').trim();
    const num = /^-?[\d.]+$/;
    rows = [...rows].sort((a, b) => {
      const x = key(a), y = key(b);
      const d = num.test(x) && num.test(y) ? parseFloat(x) - parseFloat(y) : x.localeCompare(y, undefined, { numeric: true, sensitivity: 'base' });
      return d * T.sort.dir;
    });
  }
  const head = cols.map((c, i) => `<th data-i="${i}">${esc(c.h)}${T.sort && T.sort.i === i ? (T.sort.dir > 0 ? ' ▲' : ' ▼') : ''}</th>`).join('') + (o.actions ? '<th></th>' : '');
  const span = cols.length + (o.actions ? 1 : 0);
  const body = rows.length
    ? rows.map(r => '<tr>' + cols.map(c => {
        const v = c.v(r);
        return `<td data-label="${esc(c.h)}"${c.wrap ? ' class="wrap"' : ''}>${c.html ? v : esc(v)}</td>`;
      }).join('') + (o.actions ? `<td class="act" data-label="">${o.actions(r)}</td>` : '') + '</tr>').join('')
    : `<tr><td class="empty" colspan="${span}">No records yet.</td></tr>`;
  return `<table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table>`;
}

/* ───────────── dialog forms ───────────── */
function showDlg(html, cls) {
  const d = $('#dlg');
  if (d.open) d.close();
  d.className = cls || '';
  d.innerHTML = html;
  d.showModal();
  return d;
}
function form(title, fields, vals, submit) {
  const d = $('#dlg');
  vals = vals || {};
  if (d.open) d.close();
  d.className = '';
  const fld = ([n, l, t = 'text', x = {}]) => {
    const v = vals[n] ?? x.def ?? '';
    let inp;
    if (t === 'select') {
      inp = `<select name="${n}" id="f_${n}">${x.noblank ? '' : '<option value="">— Select —</option>'}${(x.opts || []).map(([k, lab]) => `<option value="${esc(k)}"${String(k) === String(v) ? ' selected' : ''}>${esc(lab)}</option>`).join('')}</select>`;
    } else if (t === 'textarea') {
      inp = `<textarea name="${n}" id="f_${n}" rows="4">${esc(v)}</textarea>`;
    } else {
      inp = `<input name="${n}" id="f_${n}" type="${t}" value="${esc(t === 'password' ? '' : v)}"${t === 'password' ? ' autocomplete="new-password"' : ''}${t === 'number' ? ' min="0" step="1" inputmode="numeric"' : ''}>`;
    }
    return `<div data-f="${n}"><label for="f_${n}">${esc(l)}</label>${inp}</div>`;
  };
  d.innerHTML = `<form novalidate><h3>${esc(title)}</h3>${fields.map(fld).join('')}<div class="err" role="alert"></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="cancel">Cancel</button><button type="submit" class="pri">Save</button></div></form>`;
  const f = $('form', d);
  f._vals = vals;
  $('.cancel', f).onclick = () => d.close();
  f.onsubmit = async e => {
    e.preventDefault();
    const btn = $('button.pri', f), err = $('.err', f);
    err.textContent = '';
    btn.disabled = true;
    try {
      await submit(Object.fromEntries(new FormData(f)));
      d.close();
      toast('Saved');
      route();
    } catch (x) { err.textContent = x.message; }
    finally { btn.disabled = false; }
  };
  d.showModal();
  const first = $('input:not([type=hidden]),select,textarea', f);
  if (first) first.focus();
  return f;
}
// keeps the Section dropdown in sync with the chosen Class (works in dialogs and filter bars)
function linkClassSection(f) {
  const c = $('[name=class_id]', f), s = $('[name=section_id]', f);
  if (!c || !s) return;
  const blank = s.options[0] ? s.options[0].outerHTML : '<option value="">— Select —</option>';
  const fill = want => {
    const list = (S.lk.sections || []).filter(x => String(x.class_id) === c.value);
    s.innerHTML = blank + list.map(x => `<option value="${x.id}">${esc(x.name)}</option>`).join('');
    if (want != null && list.some(x => String(x.id) === String(want))) s.value = String(want);
  };
  c.addEventListener('change', () => fill(null));
  fill(f._vals && f._vals.section_id);
}

/* ───────────── export / print helpers ───────────── */
function exportXlsx(file, sheet, aoa) {
  if (typeof XLSX === 'undefined') throw new Error('Excel library not loaded. Check your internet connection.');
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const w = Math.max(...aoa.map(r => r.length));
  ws['!cols'] = Array.from({ length: w }, () => ({ wch: 18 }));
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, String(sheet).slice(0, 31));
  XLSX.writeFile(wb, file);
}
function printTable(title, lines, head, body) {
  printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(title)}</title><style>
    @page{size:A4 landscape;margin:10mm}
    body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0}
    h1{text-align:center;font-size:19px;margin:0 0 2px}
    h2{text-align:center;font-size:14px;margin:0 0 8px;letter-spacing:1px}
    .meta{display:flex;justify-content:space-between;font-size:12px;font-weight:bold;margin:3px 0}
    table{width:100%;border-collapse:collapse;font-size:10.5px;margin-top:8px}
    th,td{border:1px solid #000;text-align:left;padding:3px 5px;vertical-align:top;word-break:break-word}
    th{background:#e6e6e6}
    thead{display:table-header-group}
    tr{page-break-inside:avoid}
    .foot{display:flex;justify-content:space-between;font-size:11px;margin-top:10px}
  </style></head><body>
    <h1>${esc(COLLEGE)}</h1><h2>${esc(title)}</h2>
    ${lines.map(l => `<div class="meta"><span>${esc(l)}</span></div>`).join('')}
    <table><thead><tr>${head.map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead>
    <tbody>${body.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="foot"><span>Printed: ${esc(fmtD(today()))}</span><span>Signature: ____________________</span></div>
  </body></html>`);
}

/* ───────────── shared view pieces ───────────── */
const annCards = l => l.length ? l.map(a => `<div class="card ${esc(a.priority)}"><h3>${esc(a.title)}</h3>
  <p><span class="pill">${esc(a.category)}</span> <span class="pill ${esc(a.priority)}">${esc(a.priority)}</span> <small style="color:var(--mut)">${fmtD(a.publish_at)}${a.author ? ' · ' + esc(a.author) : ''}</small></p>
  <p style="white-space:pre-wrap">${esc(a.body)}</p>${a.attachment ? `<p><a href="${esc(a.attachment)}" target="_blank" rel="noopener">Open attachment</a></p>` : ''}</div>`).join('')
  : '<div class="card empty">No announcements right now.</div>';
const blk = (t, l, fn) => `<div class="card"><h3>${t}</h3>${l.length ? l.map(x => `<p>${fn(x)}</p>`).join('') : '<p style="color:var(--mut)">Nothing upcoming.</p>'}</div>`;
const upcoming = d => `<div class="grid">
  ${blk('Upcoming exams', d.exams, e => `<b>${esc(e.name)}</b><br>${fmtD(e.date)}${e.time ? ' · ' + esc(e.time) : ''}${e.subject_id ? ' · ' + esc(nm('subjects', e.subject_id)) : ''}`)}</div>`;
const statusOpts = ['Present', 'Absent', 'Leave'];
const statCards = l => l.map(([label, v]) => `<div class="card stat"><b>${v}</b><span>${label}</span></div>`).join('');

/* ───────────── charts (pure SVG / CSS — no external library) ───────────── */
const PAL = ['var(--btn2)', 'var(--gold)', '#3a86d4', '#9457cf', '#e5564a', '#27a46c'];
const nfmt = n => Number(n || 0).toLocaleString('en-US');
const short = n => {
  n = Number(n || 0);
  const a = Math.abs(n);
  if (a >= 1e6) return (n / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M';
  if (a >= 1e4) return Math.round(n / 1e3) + 'K';
  if (a >= 1e3) return (n / 1e3).toFixed(1).replace(/\.0$/, '') + 'K';
  return String(Math.round(n * 10) / 10);
};
const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))), f = v / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * p; };
const lastMonths = n => {
  let y = +today().slice(0, 4), m = +today().slice(5, 7);
  const out = [];
  for (let i = 0; i < n; i++) { out.unshift(y + '-' + String(m).padStart(2, '0')); m--; if (m < 1) { m = 12; y--; } }
  return out;
};
const monLabel = k => new Date(k + '-01T00:00:00').toLocaleDateString('en-GB', { month: 'short' });
const chartCard = (title, body, sub) => `<div class="card ch"><div class="chh"><h3>${title}</h3>${sub ? `<small>${sub}</small>` : ''}</div>${body}</div>`;
const noData = t => `<div class="empty" style="padding:26px 10px">${t || 'No data yet.'}</div>`;
const legend = (series, row) => `<ul class="lg${row ? ' lgrow' : ''}">${series.map((s, i) => `<li><i style="background:${s.c || PAL[i % PAL.length]}"></i>${esc(s.name || s.label)}</li>`).join('')}</ul>`;

function donut(items, o = {}) {
  const r = 56, C = 2 * Math.PI * r, sw = 22, tot = items.reduce((a, x) => a + x.value, 0);
  let off = 0, segs = '';
  if (!tot) segs = `<circle cx="75" cy="75" r="${r}" fill="none" style="stroke:var(--line)" stroke-width="${sw}"/>`;
  else items.forEach((x, i) => {
    if (!x.value) return;
    const len = x.value / tot * C;
    segs += `<circle class="dn" cx="75" cy="75" r="${r}" fill="none" style="stroke:${x.c || PAL[i % PAL.length]}" stroke-width="${sw}" stroke-dasharray="${len.toFixed(2)} ${(C - len).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}" transform="rotate(-90 75 75)"><title>${esc(x.label)}: ${nfmt(x.value)}</title></circle>`;
    off += len;
  });
  const lg = items.map((x, i) => `<li><i style="background:${x.c || PAL[i % PAL.length]}"></i>${esc(x.label)} <b>${o.money ? esc(rs(x.value)) : nfmt(x.value)}</b></li>`).join('');
  return `<div class="dn-wrap"><svg viewBox="0 0 150 150" class="dn-svg" role="img" aria-label="${esc(o.title || 'chart')}">${segs}
    <text x="75" y="${o.sub ? 74 : 81}" text-anchor="middle" class="dn-c">${esc(o.center ?? '')}</text>${o.sub ? `<text x="75" y="92" text-anchor="middle" class="dn-s">${esc(o.sub)}</text>` : ''}</svg><ul class="lg">${lg}</ul></div>`;
}

function ring(pct, label, th) {
  const r = 48, C = 2 * Math.PI * r, p = pct == null ? 0 : Math.max(0, Math.min(100, pct));
  const c = pct == null ? 'var(--mut)' : (th != null && pct < th ? 'var(--bad)' : 'var(--ok)');
  return `<div class="ringw"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" style="stroke:var(--line)" stroke-width="12"/>
    <circle class="dn" cx="60" cy="60" r="${r}" fill="none" style="stroke:${c}" stroke-width="12" stroke-linecap="round" stroke-dasharray="${(p / 100 * C).toFixed(2)} ${C.toFixed(2)}" transform="rotate(-90 60 60)"/>
    <text x="60" y="68" text-anchor="middle" class="dn-c">${pct == null ? '—' : pct + '%'}</text></svg><span>${esc(label)}</span></div>`;
}

function hbars(items, o = {}) {
  if (!items.length) return noData(o.empty);
  const mx = o.max != null ? o.max : Math.max(1, ...items.map(x => x.value));
  const col = x => x.c || (o.warn != null ? (x.value < o.warn ? 'var(--bad)' : 'var(--ok)') : PAL[0]);
  return `<div class="hb">${items.map(x => `<div class="hbr"><span class="hbl" title="${esc(x.label)}">${esc(x.label)}</span>
    <div class="hbt"><i style="width:${Math.max(2, Math.min(100, x.value / mx * 100))}%;background:${col(x)}"></i>${o.line != null ? `<u style="left:${Math.min(100, o.line / mx * 100)}%"></u>` : ''}</div>
    <b>${esc(x.txt ?? (o.fmt ? o.fmt(x.value) : x.value))}</b></div>`).join('')}</div>`;
}

function lineChart(labels, series, o = {}) {
  const W = 560, H = 220, L = 38, R = 14, T = 14, B = 28, iw = W - L - R, ih = H - T - B;
  const vals = series.flatMap(s => s.data).filter(v => v != null);
  if (!labels.length || !vals.length) return noData(o.empty || 'No data yet.');
  const mx = o.max != null ? o.max : niceMax(Math.max(...vals));
  const x = i => L + (labels.length > 1 ? i * iw / (labels.length - 1) : iw / 2);
  const y = v => T + ih - Math.min(v, mx) / mx * ih;
  const fm = o.fmt || (v => short(v));
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = mx * k / 4, yy = y(v);
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 3.5}" text-anchor="end">${esc(fm(Math.round(v * 10) / 10))}</text>`;
  }
  const step = Math.ceil(labels.length / 7);
  labels.forEach((l, i) => { if (i % step === 0) g += `<text x="${x(i)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`; });
  if (o.line != null) g += `<line class="th" x1="${L}" x2="${W - R}" y1="${y(o.line)}" y2="${y(o.line)}"/><text x="${W - R}" y="${y(o.line) - 4}" text-anchor="end" style="fill:var(--bad)">${esc(o.lineLabel || 'Required')}</text>`;
  series.forEach((s, si) => {
    const c = s.c || PAL[si % PAL.length];
    let d = '', area = '', run = [];
    const flush = () => {
      if (run.length) {
        d += run.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' ';
        if (o.area && run.length > 1) area += 'M' + run[0][0].toFixed(1) + ' ' + (T + ih) + ' ' + run.map(p => 'L' + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ') + ' L' + run[run.length - 1][0].toFixed(1) + ' ' + (T + ih) + ' Z ';
        run = [];
      }
    };
    s.data.forEach((v, i) => { if (v == null) flush(); else run.push([x(i), y(v)]); });
    flush();
    if (area) g += `<path class="ar" d="${area}" style="fill:${c}"/>`;
    if (d) g += `<path class="ln" d="${d}" style="stroke:${c}"/>`;
    s.data.forEach((v, i) => { if (v != null) g += `<circle cx="${x(i)}" cy="${y(v)}" r="3.4" style="fill:var(--card);stroke:${c};stroke-width:2"><title>${esc(labels[i])}: ${esc(fm(v))}${s.name ? ' · ' + esc(s.name) : ''}</title></circle>`; });
  });
  return `<svg class="cs" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${series.length > 1 ? legend(series, 1) : ''}`;
}

function stackBars(labels, series, o = {}) {
  const W = 560, H = 220, L = 38, R = 10, T = 20, B = 28, iw = W - L - R, ih = H - T - B;
  const tot = labels.map((_, i) => series.reduce((a, s) => a + (s.data[i] || 0), 0));
  if (!labels.length || !Math.max(0, ...tot)) return noData(o.empty || 'No data yet.');
  const mx = niceMax(Math.max(...tot)), y = v => T + ih - v / mx * ih, slot = iw / labels.length, bw = Math.min(34, slot * 0.62), step = Math.ceil(labels.length / 8);
  const fm = o.fmt || (v => short(v));
  let g = '';
  for (let k = 0; k <= 4; k++) {
    const v = mx * k / 4, yy = y(v);
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${yy}" y2="${yy}"/><text x="${L - 6}" y="${yy + 3.5}" text-anchor="end">${esc(fm(Math.round(v * 10) / 10))}</text>`;
  }
  labels.forEach((l, i) => {
    const cx = L + slot * i + slot / 2;
    let base = 0;
    series.forEach((s, si) => {
      const v = s.data[i] || 0;
      if (!v) return;
      g += `<rect class="bar-r" x="${(cx - bw / 2).toFixed(1)}" y="${(T + ih - (base + v) / mx * ih).toFixed(1)}" width="${bw.toFixed(1)}" height="${(v / mx * ih).toFixed(1)}" rx="3" style="fill:${s.c || PAL[si % PAL.length]}"><title>${esc(l)} · ${esc(s.name || '')}: ${nfmt(v)}</title></rect>`;
      base += v;
    });
    if (o.vals && tot[i]) g += `<text x="${cx.toFixed(1)}" y="${(y(tot[i]) - 4).toFixed(1)}" text-anchor="middle">${esc(fm(tot[i]))}</text>`;
    if (i % step === 0) g += `<text x="${cx.toFixed(1)}" y="${H - 8}" text-anchor="middle">${esc(l)}</text>`;
  });
  return `<svg class="cs" viewBox="0 0 ${W} ${H}" role="img">${g}</svg>${series.length > 1 ? legend(series, 1) : ''}`;
}

const attTrendCard = (rows, title) => chartCard(title || 'Attendance — last 14 days',
  stackBars(rows.map(r => shortD(r.date)), [
    { name: 'Present', c: 'var(--ok)', data: rows.map(r => r.present) },
    { name: 'Absent', c: 'var(--bad)', data: rows.map(r => r.absent) },
    { name: 'Leave', c: 'var(--mut)', data: rows.map(r => r.leave) }
  ], { empty: 'No attendance marked in the last 14 days.' }), 'Daily records');
const feeMonthlyCard = rows => {
  const ms = lastMonths(6), by = Object.fromEntries((rows || []).map(r => [r.m, r.n]));
  return chartCard('Fee collection — last 6 months', stackBars(ms.map(monLabel), [{ name: 'Collected', c: 'var(--btn2)', data: ms.map(m => by[m] || 0) }], { vals: 1, empty: 'No payments received yet.' }), 'Rs');
};
const feeKindsCard = kinds => chartCard('Recovery: fees vs fines', hbars((kinds || []).map(k => ({
  label: k.kind === 'Fine' ? 'Fines' : 'Fees',
  value: k.charged ? Math.round(1000 * k.paid / k.charged) / 10 : 0,
  txt: `${rs(k.paid)} / ${rs(k.charged)}`,
  c: k.kind === 'Fine' ? 'var(--gold)' : 'var(--btn2)'
})), { max: 100, empty: 'No fees or fines yet.' }), 'collected of charged');
const feeDonutCard = f => chartCard('Fee collection', f.charged ? donut([
  { label: 'Collected', value: f.collected, c: 'var(--ok)' }, { label: 'Outstanding', value: f.outstanding, c: 'var(--bad)' }
], { center: Math.round(100 * f.collected / f.charged) + '%', sub: 'collected', money: 1 }) : noData('No fees added yet.'), `Total ${rs(f.charged)}`);

/* attendance report chart (admin → Reports page) */
function repChart(g, d) {
  const rows = d.rows;
  if (!rows.length) return '';
  if (g === 'daily' || g === 'monthly') {
    const rr = rows.slice(-31);
    return chartCard('Attendance trend', lineChart(rr.map(r => g === 'daily' ? shortD(r.label) : r.label), [{ name: 'Attendance %', c: 'var(--btn2)', data: rr.map(r => r.pct) }],
      { max: 100, line: d.threshold, lineLabel: 'Required ' + d.threshold + '%', area: 1, fmt: v => v + '%' }), `Last ${rr.length} ${g === 'daily' ? 'days' : 'months'}`);
  }
  const rr = rows.filter(r => r.pct != null).sort((a, b) => a.pct - b.pct).slice(0, 25);
  return chartCard('Attendance % comparison', hbars(rr.map(r => ({ label: r.label, value: r.pct })), { max: 100, warn: d.threshold, line: d.threshold, fmt: v => v + '%' }), 'Lowest first · red line = required');
}

/* ───────────── dashboard ───────────── */
const hello = (sub, actions = '') => {
  const h = new Date().getHours(), g = h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening';
  return `<div class="hero"><div><small>${esc(new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }))}</small>
    <h2>${g}, ${esc(S.me.name)}</h2><p>${sub}</p></div></div>`;
};

async function dash() {
  const d = await api('/dashboard');

  if (d.role === 'accounts') {
    const f = d.fees;
    const byClass = chartCard('Outstanding by class', hbars((d.byClass || []).map(r => ({ label: 'Class ' + r.label, value: r.n, c: 'var(--gold)' })), { fmt: rs, empty: 'No outstanding dues. ' }), 'Rs');
    const recent = chartCard('Recent payments', table(d.recent || [], [
      { h: 'Date', v: r => r.paid_at }, { h: 'Student', v: r => r.student }, { h: 'For', v: r => r.title, wrap: 1 }, { h: 'Amount', v: r => r.amount }, { h: 'Method', v: r => r.method || '' }
    ]), 'Last 8');
    return hello('Fee collection overview.', `<a href="#/fees">Open fee records</a>`)
      + `<div class="grid">${statCards([['Total charged', rs(f.charged), ''], ['Collected', rs(f.collected), ''], ['Outstanding', rs(f.outstanding), ''], ['Students with dues', f.defaulters, ''], ['Collected today', rs(f.today), '']])}</div>`
      + `<div class="g2">${feeDonutCard(f)}${feeMonthlyCard(d.monthly)}</div><div class="g2">${byClass}${feeKindsCard(d.kinds)}</div>${recent}`;
  }

  const news = `<h3 class="sect">Latest announcements</h3>${annCards(d.announcements)}`;

  if (d.role === 'principal') return principalDash(d, news);

  if (d.role === 'admin') {
    const t = d.today, f = d.fees, th = S.me.threshold;
    const stats = statCards([['Students', d.counts.students], ['Teachers', d.counts.teachers], ['Classes', d.counts.classes], ['Sections', d.counts.sections]]);
    const pending = d.steps.some(s => !s.done);
    const steps = pending ? `<div class="card"><h3>Getting started</h3>${d.steps.map(s => `<div class="check${s.done ? ' done' : ''}"><span class="dot">${s.done ? '✓' : ''}</span><a href="#/${s.to}">${esc(s.label)}</a></div>`).join('')}</div>` : '';
    const pa = t.present + t.absent;
    const attToday = chartCard("Today's attendance", t.total ? donut([
      { label: 'Present', value: t.present, c: 'var(--ok)' }, { label: 'Absent', value: t.absent, c: 'var(--bad)' }, { label: 'Leave', value: t.leave, c: 'var(--mut)' }
    ], { center: pa ? Math.round(100 * t.present / pa) + '%' : '—', sub: 'present' }) : noData('No attendance marked today yet.'), `${t.total} records`);
    const byClass = chartCard('Attendance by class', hbars((d.byClass || []).filter(r => r.pct != null).map(r => ({ label: 'Class ' + r.label, value: r.pct })),
      { max: 100, warn: th, line: th, fmt: v => v + '%', empty: 'No attendance data yet.' }), 'Last 30 days · red line = required');
    const strength = chartCard('Students per class', d.strength && d.strength.length ? donut(d.strength.map(r => ({ label: 'Class ' + r.label, value: r.n })), { center: d.counts.students, sub: 'students' }) : noData('No students yet.'));
    const low = chartCard('Needs attention', d.lowAtt && d.lowAtt.length
      ? d.lowAtt.map(s => `<div class="ml"><b>${s.id ? stuLink(s.id, s.name) : esc(s.name)}</b><small>${esc(s.class)} – ${esc(s.section)}</small><span class="Absent">${s.pct}%</span></div>`).join('')
      : '<p style="color:var(--mut)">All students are above the required attendance.</p>', `Below ${th}%`);
    AFTER.fn = wireSearch;
    return hello('Here is how the college is doing today.', `<a href="#/students">Students</a><a href="#/fees" class="ghost">Fees</a><a href="#/forms" class="ghost">Forms</a>`)
      + searchCard() + `<div class="grid">${stats}</div>` + steps
      + `<div class="g2">${attToday}${attTrendCard(d.trend)}</div><div class="g2">${byClass}${strength}</div>`
      + `<h3 class="sect">Fees</h3><div class="g3">${feeDonutCard(f)}${feeMonthlyCard(d.feeMonthly)}${feeKindsCard(d.feeKinds)}</div>`
      + `<div class="g2">${low}</div>` + upcoming(d) + news;
  }

  if (d.role === 'teacher') {
    const inc = d.incharge || [], th = S.me.threshold;
    const uniq = new Map();
    d.assignments.forEach(a => uniq.set(a.class + '|' + a.section, a.students));
    inc.forEach(i => uniq.set(i.class + '|' + i.section, i.students));
    const nStud = [...uniq.values()].reduce((a, b) => a + b, 0), pend = inc.filter(i => !i.marked).length;
    const subjList = d.assignments.length
      ? d.assignments.map(a => `<div class="asg"><b>${esc(a.class)} – ${esc(a.section)}</b><span>${esc(a.subject)}</span><small>${a.students} students</small></div>`).join('')
      : '<p style="color:var(--mut)">No subjects assigned yet.</p>';
    const stats = [['My classes', uniq.size], ['Students', nStud], ['Subjects', new Set(d.assignments.map(a => a.subject)).size]];
    if (inc.length) stats.push(['Pending today', pend]);
    const top = inc.length
      ? `<div class="card"><h3>Class attendance today</h3>${inc.map(i => `<div class="asg"><b>${esc(i.class)} – ${esc(i.section)}</b><span>Class incharge</span><small>${i.students} students</small>
          <span class="chip ${i.marked ? 'ok' : 'wait'}">${i.marked ? '✓ Marked today' : 'Pending today'}</span></div>`).join('')}</div>
        <div class="g2">${attTrendCard(d.trend, 'Class attendance — last 14 days')}${chartCard('Attendance % by class', hbars((d.perClass || []).filter(r => r.pct != null).map(r => ({ label: r.label, value: r.pct })),
          { max: 100, warn: th, line: th, fmt: v => v + '%', empty: 'No attendance marked yet.' }), 'Last 30 days')}</div>`
      : `<div class="card"><h3>Attendance and fines</h3><p style="color:var(--mut)">Only the class incharge can mark attendance and impose fines. You can see your classes and subjects here.</p></div>`;
    return hello(inc.length ? (pend ? `You have <b>${pend}</b> class(es) still waiting for today's attendance.` : 'Attendance is marked for all your classes today.') : 'Here are the classes and subjects you teach.')
      + `<div class="grid">${statCards(stats)}</div>` + top + `<div class="card"><h3>Subjects I teach</h3>${subjList}</div>` + upcoming(d) + news;
  }

  /* student */
  const p = d.profile || {}, o = d.overall || {}, th = d.threshold, f = d.fees || { outstanding: 0, count: 0, charged: 0, paid: 0 };
  const dueCard = f.count ? `<div class="card High"><h3>Outstanding fees / fines</h3><p>You have <b>${f.count}</b> unpaid item(s) totalling <b>${rs(f.outstanding)}</b>. <a href="#/my-fees">View details</a></p></div>` : '';
  const formCard = d.pendingForms ? `<div class="card High"><h3>Forms waiting for you</h3><p>You have <b>${d.pendingForms}</b> form(s) to fill. <a href="#/my-forms">Open forms</a></p></div>` : '';
  const cn = { P: 0, A: 0, L: 0 };
  (d.counts || []).forEach(c => { if (c.status === 'Absent') cn.A += c.n; else if (c.status === 'Leave') cn.L += c.n; else cn.P += c.n; });
  const ms = lastMonths(6), by = Object.fromEntries((d.monthly || []).map(r => [r.m, r.pct]));
  const overall = chartCard('Overall attendance', `<div class="dn-wrap">${ring(o.pct == null ? null : o.pct, 'Overall', th)}${o.pct != null && o.pct < th ? `<p class="warn" style="max-width:150px">Below the required ${esc(th)}%</p>` : ''}</div>`, `Required ${th}%`);
  const counts = chartCard('My attendance', cn.P + cn.A + cn.L ? donut([{ label: 'Present', value: cn.P, c: 'var(--ok)' }, { label: 'Absent', value: cn.A, c: 'var(--bad)' }, { label: 'Leave', value: cn.L, c: 'var(--mut)' }], { center: cn.P + cn.A + cn.L, sub: 'classes' }) : noData('No attendance yet.'));
  const fees = chartCard('My fees', f.charged ? donut([{ label: 'Paid', value: f.paid, c: 'var(--ok)' }, { label: 'Outstanding', value: f.outstanding, c: 'var(--bad)' }], { center: Math.round(100 * f.paid / f.charged) + '%', sub: 'paid', money: 1 }) : noData('No fees or fines.'), `Total ${rs(f.charged)}`);
  const trend = chartCard('Monthly attendance %', lineChart(ms.map(monLabel), [{ name: 'Attendance %', c: 'var(--btn2)', data: ms.map(m => by[m] ?? null) }], { max: 100, line: th, lineLabel: 'Required ' + th + '%', area: 1, fmt: v => v + '%', empty: 'No attendance yet.' }), 'Last 6 months');
  const subj = chartCard('My subjects &amp; teachers', d.subjects.length ? d.subjects.map(s => `<div class="ml"><b>${esc(s.name)}</b><small>${esc(s.teacher)}</small></div>`).join('') : noData('No subjects assigned yet.'), `${d.subjects.length} subject${d.subjects.length === 1 ? '' : 's'}`);
  return hello(`Roll no <b>${esc(p.roll_no || '—')}</b> · Class <b>${esc(p.class || '—')}</b> · Section <b>${esc(p.section || '—')}</b> · Class incharge <b>${esc(d.incharge || 'Not assigned yet')}</b>`,
    `<a href="#/my-attendance">My attendance</a><a href="#/my-fees" class="ghost">My fees</a>`)
    + dueCard + formCard + `<div class="g3">${overall}${counts}${fees}</div><div class="g2">${trend}${subj}</div>` + upcoming(d) + news;
}

/* ───────────── list of login details shown after an Excel import ───────────── */
function showCreds(list) {
  if (!list.length) return;
  const head = ['Sr', 'Name', 'Roll No', 'Class', 'Section', 'Username', 'Password'];
  const lines = list.map((s, i) => [i + 1, s.name, s.roll_no, s.class, s.section, s.username, s.password]);
  const d = showDlg(`<h3>${list.length} students imported</h3>
    <p style="color:var(--mut)">These login details were created. Download or print this list now so you can hand it out. The username is the student's last name (a number is added when two students share one).</p>
    <div class="tw" style="max-height:50vh;overflow:auto"><table><thead><tr>${head.slice(1).map(h => `<th>${esc(h)}</th>`).join('')}</tr></thead><tbody>${list.map(s => `<tr>
      <td data-label="Name">${esc(s.name)}</td><td data-label="Roll No">${esc(s.roll_no)}</td><td data-label="Class">${esc(s.class)}</td><td data-label="Section">${esc(s.section)}</td>
      <td data-label="Username"><b>${esc(s.username)}</b></td><td data-label="Password">${esc(s.password)}</td></tr>`).join('')}</tbody></table></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" id="cX">Download Excel</button><button type="button" id="cP">Print</button><button type="button" class="pri cancel">Close</button></div>`, 'wide');
  $('.cancel', d).onclick = () => d.close();
  $('#cX', d).onclick = () => go(async () => exportXlsx('student-logins.xlsx', 'Logins', [[COLLEGE], ['NEW STUDENT LOGIN DETAILS'], [], head, ...lines]));
  $('#cP', d).onclick = () => printTable('NEW STUDENT LOGIN DETAILS', ['Total students: ' + list.length], head, lines);
}

/* ───────────── accounts: students / teachers / fee accounts / all users ───────────── */
const accounts = role => async () => {
  const all = await api('/users');
  const rows = role === 'staff' ? all.filter(u => u.role === 'admin' || u.role === 'accounts' || u.role === 'principal') : role ? all.filter(u => u.role === role) : all;

  const cols = [
    { h: 'Name', v: u => u.name },
    { h: 'Username', v: u => u.username },
    ...(role === 'student' || !role
      ? [
          { h: 'Roll', v: u => u.roll_no || '' },
          {
            h: 'Class / section',
            v: u => u.class_id
              ? nm('classes', u.class_id) + ' – ' + nm('sections', u.section_id)
              : ''
          }
        ]
      : []),
    ...(!role || role === 'staff' ? [{ h: 'Role', v: u => u.role === 'accounts' ? 'fee accounts' : u.role }] : []),
    {
      h: 'Status',
      v: u => u.active
        ? '<span class="ok">Active</span>'
        : '<span class="err">Inactive</span>',
      html: 1
    }
  ];

  AFTER.fn = null;

  const topts = {
    actions: Object.assign(
      u => `
        <button class="sm" data-act="e" data-id="${u.id}">Edit</button>
        <button class="sm" data-act="p" data-id="${u.id}">Reset password</button>
        <button class="sm" data-act="t" data-id="${u.id}">
          ${u.active ? 'Deactivate' : 'Activate'}
        </button>
      `,
      {
        handle: (a, id) => {
          const u = rows.find(x => x.id === id);

          if (a === 't') {
            return go(async () => {
              await api('/users/' + id, 'PUT', {
                ...u,
                active: !u.active
              });
              toast('Updated');
              route();
            });
          }

          if (a === 'p') {
            return form(
              'Reset password for ' + u.name,
              [['password', 'New password (8+ characters)', 'password']],
              {},
              v => api('/users/' + id + '/password', 'POST', v)
            );
          }

          open(u);
        }
      }
    )
  };
  const sfHtml = `<div class="card" id="sflt"><div class="row" style="margin:0">
      <input id="sfq" placeholder="Search by name, roll no or username" style="flex:1;min-width:200px" autocomplete="off">
      <select name="class_id"><option value="">Select class</option>${opts('classes').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
      <select name="section_id"><option value="">All sections</option></select></div>
      <div id="schips" class="chips"></div></div>`;
  const searchHtml = `<div class="card"><div class="row" style="margin:0"><input id="tq" placeholder="Search by name or username" style="flex:1;min-width:200px" autocomplete="off"></div></div>`;
  const t = (role === 'student' || role === 'teacher' || role === 'staff') ? '<div id="slist"></div>' : table(rows, cols, topts);

  const prev = AFTER.fn;

  AFTER.fn = () => {
    if (prev) prev();

    $('#add').onclick = () => open({ role: role === 'staff' ? 'accounts' : (role || 'student') });

    if (role === 'teacher' || role === 'staff') {
      const tq = $('#tq'), slist = $('#slist');
      S.tf = S.tf || {};
      tq.value = S.tf[role] || '';
      const drawList = () => {
        S.tf[role] = tq.value;
        const words = tq.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
        const m = rows.filter(u => words.every(w => (u.name + ' ' + u.username).toLowerCase().includes(w)));
        slist.innerHTML = `<p class="mut" style="margin:0 0 10px"><b>${m.length}</b> of ${rows.length}</p>` + table(m, cols, topts);
      };
      tq.oninput = drawList;
      drawList();
    }

    if (role === 'student') {
      /* class / section / search filter: students are shown only for the chosen class or search */
      S.sf = S.sf || { q: '', c: '', s: '' };
      const flt = $('#sflt'), slist = $('#slist'), sq = $('#sfq');
      const selC = $('[name=class_id]', flt), selS = $('[name=section_id]', flt);
      sq.value = S.sf.q;
      selC.value = S.sf.c;
      flt._vals = { section_id: S.sf.s };
      linkClassSection(flt);
      const secName = id => nm('sections', id);
      const drawStudents = () => {
        const words = sq.value.toLowerCase().trim().split(/\s+/).filter(Boolean), c = selC.value, s = selS.value;
        S.sf = { q: sq.value, c, s };
        const counts = new Map();
        rows.forEach(u => { const k = u.class_id + '|' + u.section_id; counts.set(k, (counts.get(k) || 0) + 1); });
        const keys = [...counts.keys()].sort((a, b) => {
          const [ac, as] = a.split('|'), [bc, bs] = b.split('|');
          return nm('classes', ac).localeCompare(nm('classes', bc), undefined, { numeric: true }) || secName(as).localeCompare(secName(bs), undefined, { numeric: true });
        });
        $('#schips').innerHTML = keys.map(k => {
          const [kc, ks] = k.split('|');
          return `<button type="button" class="${c === kc && s === ks ? 'pri' : ''}" data-c="${kc}" data-s="${ks}">${esc(nm('classes', kc))} – ${esc(secName(ks))}<b>${counts.get(k)}</b></button>`;
        }).join('');
        if (!words.length && !c) {
          slist.innerHTML = '<p class="hint" style="margin:0">Choose a class (and section) above, or search a name / roll no, to see students.</p>';
          return;
        }
        const m = rows.filter(u => (!c || String(u.class_id) === c) && (!s || String(u.section_id) === s) &&
          words.every(w => (u.name + ' ' + u.roll_no + ' ' + u.username).toLowerCase().includes(w)))
          .sort((a, b) => (a.class_id - b.class_id) || (a.section_id - b.section_id) || String(a.roll_no).localeCompare(String(b.roll_no), undefined, { numeric: true }));
        const head = [c ? nm('classes', c) : null, c && s ? secName(s) : null].filter(Boolean).join(' – ');
        slist.innerHTML = `<p class="mut" style="margin:0 0 10px"><b>${m.length}</b> student${m.length === 1 ? '' : 's'}${head ? ' in ' + esc(head) : ''}</p>` + table(m, cols, topts);
      };
      sq.oninput = drawStudents;
      selC.addEventListener('change', drawStudents);
      selS.addEventListener('change', drawStudents);
      $('#schips').onclick = e => {
        const b = e.target.closest('button[data-c]');
        if (!b) return;
        selC.value = b.dataset.c;
        selC.dispatchEvent(new Event('change'));
        selS.value = b.dataset.s;
        drawStudents();
      };
      drawStudents();

      const uploadButton = $('#excelImport');
      const fileInput = $('#excelFile');

      $('#excelTpl').onclick = () => {
        if (typeof XLSX === 'undefined') return toast('Excel library not loaded. Check your internet connection.', 1);
        const ws = XLSX.utils.aoa_to_sheet([
          ['Name', 'Roll No', 'Class', 'Section'],
          ['Ali Khan', '1', '11', 'A']
        ]);
        const wb = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wb, ws, 'Students');
        XLSX.writeFile(wb, 'students-template.xlsx');
      };

      uploadButton.onclick = () => fileInput.click();

      fileInput.onchange = async e => {
        const file = e.target.files[0];

        if (!file) return;

        try {
          if (typeof XLSX === 'undefined') {
            throw new Error('Excel library not loaded. Check your internet connection.');
          }

          if (!file.name.toLowerCase().endsWith('.xlsx')) {
            throw new Error('Please select an Excel .xlsx file.');
          }

          const buffer = await file.arrayBuffer();

          const workbook = XLSX.read(buffer, {
            type: 'array'
          });

          if (!workbook.SheetNames.length) {
            throw new Error('Excel file has no worksheet.');
          }

          const sheet = workbook.Sheets[workbook.SheetNames[0]];

          const raw = XLSX.utils.sheet_to_json(sheet, {
            defval: '',
            raw: false
          });

          const normalize = s =>
            String(s).trim().toLowerCase().replace(/[\s_-]+/g, '');

          const students = raw.map(r => {
            const data = {};

            Object.keys(r).forEach(k => {
              data[normalize(k)] = String(r[k] ?? '').trim();
            });

            return {
              name: data.name || '',
              roll_no: data.rollno || '',
              class_name: data.class || '',
              section_name: data.section || '',
              username: data.username || '',
              password: data.password || ''
            };
          }).filter(r =>
            Object.values(r).some(v => v !== '')
          );

          if (!students.length) {
            throw new Error('No student records found in Excel.');
          }

          const missing = students.findIndex(s =>
            !s.name ||
            !s.roll_no ||
            !s.class_name ||
            !s.section_name
          );

          if (missing !== -1) {
            throw new Error(
              `Excel row ${missing + 2}: Name, Roll No, Class and Section are required.`
            );
          }

          if (students.length > 500) {
            throw new Error('Maximum 500 students can be uploaded at once.');
          }

          const confirmed = confirm(
            `Are you sure you want to import ${students.length} students?`
          );

          if (!confirmed) return;

          const result = await api(
            '/users/import-students',
            'POST',
            { rows: students }
          );

          toast(`${result.imported} students imported successfully.`);
          showCreds(result.created || []);

          route();

        } catch (err) {
          toast(err.message || 'Excel upload failed.', 1);
        } finally {
          e.target.value = '';
        }
      };
    }
  };

  function open(u) {
    const r = u.role;

    const fs = [
      ['name', 'Full name'],
      ['username', 'Username'],
      ...(
        u.id
          ? []
          : [['password', 'Initial password (8+ characters)', 'password']]
      )
    ];

    if (!u.id && (!role || role === 'staff')) {
      fs.unshift([
        'role',
        'Role',
        'select',
        {
          opts: role === 'staff' ? [['accounts', 'Fee accounts'], ['principal', 'Principal'], ['admin', 'Admin']] : [['student', 'Student'], ['teacher', 'Teacher'], ['accounts', 'Fee accounts'], ['principal', 'Principal'], ['admin', 'Admin']],
          noblank: 1
        }
      ]);
    }

    fs.push(
      ['roll_no', 'Roll number'],
      ['class_id', 'Class', 'select', { opts: opts('classes') }],
      ['section_id', 'Section', 'select', { opts: [] }]
    );

    const f = form(
      (u.id ? 'Edit ' : 'Add ') + (r === 'accounts' ? 'fee accounts user' : (r || 'user')),
      fs,
      u,
      v => {
        v.role = u.id
          ? u.role
          : ((role && role !== 'staff') ? role : v.role);

        return api(
          u.id ? '/users/' + u.id : '/users',
          u.id ? 'PUT' : 'POST',
          v
        );
      }
    );

    linkClassSection(f);

    const sync = () => {
      const rr = u.id
        ? u.role
        : ((role && role !== 'staff') ? role : f.querySelector('[name=role]')?.value);

      ['roll_no', 'class_id', 'section_id'].forEach(k => {
        const field = f.querySelector(`[data-f="${k}"]`);

        if (field) {
          field.style.display = rr === 'student' ? '' : 'none';
        }
      });
    };

    f.querySelector('[name=role]')?.addEventListener('change', sync);

    sync();
  }

  return `
    <div class="row">
      <h2>
        ${role === 'student'
          ? 'Students'
          : role === 'teacher'
            ? 'Teachers'
            : role === 'accounts'
              ? 'Fee accounts users'
              : role === 'staff'
                ? 'Staff (admin, principal & fee accounts)'
                : 'User accounts'}
      </h2>

      ${role === 'student' ? `
        <button id="excelTpl">Download template</button>

        <button id="excelImport" class="pri">
          Upload Excel File
        </button>

        <input
          type="file"
          id="excelFile"
          accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
          hidden
        />
      ` : ''}

      <button class="pri" id="add">+ Add</button>
    </div>

    ${role === 'student' ? '<p style="color:var(--mut);margin:-4px 0 14px">Excel columns: Name, Roll No, Class, Section (class and section must already exist). Username (last name, lower case) and password (12345678) are created automatically.</p>' : ''}
    ${role === 'student' ? sfHtml : ''}
    ${role === 'teacher' || role === 'staff' ? searchHtml : ''}
    ${role === 'accounts' ? '<p style="color:var(--mut);margin:-4px 0 14px">These users can sign in and work only on fees: add fees/fines, receive payments, print receipts and export fee records.</p>' : ''}

    <div class="card">${t}</div>
  `;
};

/* ───────────── All accounts: Teachers | Staff | Students, each with its own search ───────────── */
async function allAccounts() {
  const tab = ['teacher', 'staff', 'student'].includes(S.accTab) ? S.accTab : 'teacher';
  const body = await accounts(tab)();
  const labels = [['teacher', 'Teachers'], ['staff', 'Staff'], ['student', 'Students']];
  const tabs = `<div class="tabs" style="margin-top:0">${labels.map(([k, l]) => `<button type="button" data-ac="${k}" class="${tab === k ? 'pri' : ''}">${l}</button>`).join('')}</div>`;
  const inner = AFTER.fn;
  AFTER.fn = () => {
    $$('[data-ac]').forEach(b => b.onclick = () => { S.accTab = b.dataset.ac; route(); });
    if (inner) inner();
  };
  return tabs + body;
}

/* ───────────── generic admin CRUD pages ───────────── */
const crud = (name, title, single, fields, cols, defs, hook) => async () => {
  const rows = await api('/r/' + name);
  const openForm = r => {
    const f = form((r.id ? 'Edit ' : 'Add ') + single, fields(), r.id ? r : (defs ? defs() : {}),
      v => api(r.id ? `/r/${name}/${r.id}` : '/r/' + name, r.id ? 'PUT' : 'POST', v));
    linkClassSection(f);
    if (hook) hook(f, r.id ? r : (defs ? defs() : {}));
    return f;
  };
  const t = table(rows, cols(), {
    actions: Object.assign(
      r => `<button class="sm" data-act="e" data-id="${r.id}">Edit</button> <button class="sm danger" data-act="d" data-id="${r.id}">Delete</button>`,
      {
        handle: (a, id, r) => {
          if (a === 'd') {
            if (!confirm('Delete this ' + single + '?')) return;
            return go(async () => { await api(`/r/${name}/${id}`, 'DELETE'); toast('Deleted'); route(); });
          }
          openForm(r);
        }
      })
  });
  AFTER.fn = () => { $('#add').onclick = () => openForm({}); };
  return `<div class="row"><h2>${title}</h2><button class="pri" id="add">+ Add</button></div><div class="card">${t}</div>`;
};

const CATS = ['General', 'Important', 'Exam', 'Holiday', 'Emergency', 'Function', 'Event', 'Academic', 'Attendance'];
const PRI = ['Low', 'Normal', 'High', 'Urgent'];
const AUD = [['all', 'Everyone'], ['students', 'All students'], ['teachers', 'All teachers'], ['class', 'A class'], ['section', 'A section'], ['subject', 'A subject'], ['teacher', 'One teacher']];

const classesPage = crud('classes', 'Classes', 'class',
  () => [['name', 'Class name (e.g. 11)']],
  () => [{ h: 'Class', v: r => r.name }]);

const sectionsPage = crud('sections', 'Sections', 'section',
  () => [['class_id', 'Class', 'select', { opts: opts('classes') }], ['name', 'Section name (e.g. A)']],
  () => [{ h: 'Class', v: r => nm('classes', r.class_id) }, { h: 'Section', v: r => r.name }]);

const subjectsPage = crud('subjects', 'Subjects', 'subject',
  () => [['name', 'Subject name']],
  () => [{ h: 'Subject', v: r => r.name }]);

const teachingPage = crud('teaching', 'Teacher assignments', 'assignment',
  () => [['teacher_id', 'Teacher', 'select', { opts: opts('teachers') }], ['subject_id', 'Subject', 'select', { opts: opts('subjects') }],
    ['class_id', 'Class', 'select', { opts: opts('classes') }], ['section_id', 'Section', 'select', { opts: [] }]],
  () => [{ h: 'Teacher', v: r => nm('teachers', r.teacher_id) || '#' + r.teacher_id }, { h: 'Subject', v: r => nm('subjects', r.subject_id) },
    { h: 'Class', v: r => nm('classes', r.class_id) }, { h: 'Section', v: r => nm('sections', r.section_id) }]);

const inchargePage = crud('incharge', 'Class incharge', 'class incharge',
  () => [['teacher_id', 'Teacher', 'select', { opts: opts('teachers') }], ['class_id', 'Class', 'select', { opts: opts('classes') }], ['section_id', 'Section', 'select', { opts: [] }]],
  () => [{ h: 'Class', v: r => nm('classes', r.class_id) }, { h: 'Section', v: r => nm('sections', r.section_id) }, { h: 'Incharge teacher', v: r => nm('teachers', r.teacher_id) || '#' + r.teacher_id }]);

const examsPage = crud('exams', 'Exams', 'exam',
  () => [['name', 'Exam name'], ['class_id', 'Class', 'select', { opts: opts('classes') }], ['section_id', 'Section (blank = all)', 'select', { opts: [] }],
    ['subject_id', 'Subject (blank = all)', 'select', { opts: opts('subjects') }], ['date', 'Date', 'date'], ['time', 'Time', 'time'], ['room', 'Room'], ['instructions', 'Instructions', 'textarea']],
  () => [{ h: 'Exam', v: r => r.name }, { h: 'Class', v: r => nm('classes', r.class_id) }, { h: 'Section', v: r => r.section_id ? nm('sections', r.section_id) : 'All' },
    { h: 'Subject', v: r => r.subject_id ? nm('subjects', r.subject_id) : 'All' }, { h: 'Date', v: r => r.date }, { h: 'Time', v: r => r.time || '' }, { h: 'Room', v: r => r.room || '' }]);

const annAdmin = crud('announcements', 'Announcements', 'announcement',
  () => [['title', 'Title'], ['body', 'Message', 'textarea'], ['category', 'Category', 'select', { opts: pairs(CATS), noblank: 1 }],
    ['priority', 'Priority', 'select', { opts: pairs(PRI), noblank: 1 }], ['audience', 'Audience', 'select', { opts: AUD, noblank: 1 }],
    ['target_id', 'Target', 'select', { opts: [] }], ['publish_at', 'Publish on', 'date'], ['expires_at', 'Expires on (optional)', 'date'],
    ['attachment', 'Attachment link (optional, https://…)', 'url']],
  () => [{ h: 'Title', v: r => r.title }, { h: 'Category', v: r => r.category }, { h: 'Priority', html: 1, v: r => `<span class="pill ${esc(r.priority)}">${esc(r.priority)}</span>` },
    { h: 'Audience', v: r => (AUD.find(a => a[0] === r.audience) || [0, r.audience])[1] }, { h: 'Publish', v: r => r.publish_at }, { h: 'Expires', v: r => r.expires_at || '—' }],
  () => ({ category: 'General', priority: 'Normal', audience: 'all', publish_at: today() }),
  (f, r) => {
    const a = $('[name=audience]', f), t = $('[name=target_id]', f), box = $('[data-f=target_id]', f);
    const fill = want => {
      const map = {
        class: opts('classes'),
        section: S.lk.sections.map(s => [s.id, nm('classes', s.class_id) + ' – ' + s.name]),
        subject: opts('subjects'),
        teacher: opts('teachers')
      };
      const list = Object.prototype.hasOwnProperty.call(map, a.value) ? map[a.value] : null;
      box.style.display = list ? '' : 'none';
      t.innerHTML = '<option value="">— Select —</option>' + (list || []).map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('');
      if (want != null && list) t.value = String(want);
    };
    a.addEventListener('change', () => fill(null));
    fill(r.target_id);
  });

/* ───────────── announcements feed (teacher / student) ───────────── */
async function feedPage() {
  const f = await api('/feed');
  return `<div class="row"><h2>Announcements</h2></div>${annCards(f.announcements)}`;
}

/* ───────────── teacher: mark attendance ───────────── */
async function markSingle() {
  const as = await api('/teacher/assignments');
  if (!as.length) return `<div class="row"><h2>Mark attendance</h2></div><div class="card empty">Attendance can only be marked by the class incharge. You are not assigned as a class incharge of any class.</div>`;
  const OPTS = ['Present', 'Absent', 'Leave'];

  AFTER.fn = () => {
    const ros = $('#ros');
    const setV = (row, v) => {
      row.dataset.v = v;
      $$('.att-seg button', row).forEach(b => {
        const on = b.dataset.v === v;
        b.classList.toggle('on', on);
        b.setAttribute('aria-pressed', on ? 'true' : 'false');
      });
    };
    const sum = () => {
      const rows = $$('.att-row', ros), c = { Present: 0, Absent: 0, Leave: 0 };
      rows.forEach(r => { c[r.dataset.v]++; });
      const el = $('#attSum');
      if (el) el.innerHTML = `<span class="Present">Present ${c.Present}</span> <span class="Absent">Absent ${c.Absent}</span> <span class="Leave">Leave ${c.Leave}</span> <small>· Total ${rows.length}</small>`;
    };

    $('#ld').onclick = () => go(async () => {
      const a = as[+$('#asg').value], date = $('#dt').value;
      if (!date) return toast('Pick a date', 1);
      const q = new URLSearchParams({ class_id: a.class_id, section_id: a.section_id, subject_id: a.subject_id, date });
      const rows = await api('/roster?' + q);
      if (!rows.length) { ros.innerHTML = '<div class="card empty">No active students in this section.</div>'; return; }

      ros.innerHTML = `<div class="card att-wrap">
        <div class="att-head">
          <div class="att-sum" id="attSum"></div>
          <div class="row" style="margin:0"><button type="button" id="allP">Mark all present</button><button type="button" class="pri att-save">Save attendance</button></div>
        </div>
        <div class="att-list">${rows.map(r => {
          const st = OPTS.includes(r.status) ? r.status : 'Present';
          return `<div class="att-row" data-sid="${r.id}" data-v="${st}">
            <span class="att-roll">${esc(r.roll_no)}</span>
            <span class="att-name">${esc(r.name)}</span>
            <div class="att-seg" role="group" aria-label="Attendance for ${esc(r.name)}">${OPTS.map(o => `<button type="button" data-v="${o}" class="${o === st ? 'on' : ''}" aria-pressed="${o === st}">${o}</button>`).join('')}</div>
          </div>`;
        }).join('')}</div>
        <div class="att-foot"><button type="button" class="pri att-save">Save attendance</button></div>
      </div>`;
      sum();

      ros.onclick = e => {
        const b = e.target.closest('.att-seg button');
        if (!b) return;
        setV(b.closest('.att-row'), b.dataset.v);
        sum();
      };
      $('#allP').onclick = () => { $$('.att-row', ros).forEach(r => setV(r, 'Present')); sum(); };
      $$('.att-save', ros).forEach(btn => btn.onclick = () => go(async () => {
        const records = $$('.att-row', ros).map(r => ({ student_id: +r.dataset.sid, status: r.dataset.v }));
        $$('.att-save', ros).forEach(x => { x.disabled = true; });
        try {
          await api('/attendance', 'POST', { class_id: a.class_id, section_id: a.section_id, subject_id: a.subject_id, date, records });
          toast('Attendance saved for ' + records.length + ' students');
        } finally {
          $$('.att-save', ros).forEach(x => { x.disabled = false; });
        }
      }));
    });
  };

  return `<style>
    .att-head{display:flex;gap:12px;flex-wrap:wrap;align-items:center;justify-content:space-between;margin-bottom:12px}
    .att-sum{display:flex;gap:6px;flex-wrap:wrap;align-items:center;color:var(--mut);font-size:13px}
    .att-list{display:flex;flex-direction:column;gap:2px}
    .att-row{display:flex;align-items:center;gap:14px;padding:10px 12px;border-radius:12px;transition:background .15s}
    .att-row:hover{background:var(--soft)}
    .att-roll{flex:none;width:90px;color:var(--mut);font-weight:600;font-variant-numeric:tabular-nums}
    .att-name{flex:1;min-width:0;font-weight:500}
    .att-seg{display:flex;gap:6px;flex:none}
    .att-seg button{min-width:96px;padding:8px 14px;font-weight:600;background:var(--soft);transform:none!important;box-shadow:none!important}
    .att-seg button.on{color:#fff;border-color:transparent}
    .att-seg button.on[data-v=Present]{background:var(--ok)}
    .att-seg button.on[data-v=Absent]{background:var(--bad)}
    .att-seg button.on[data-v=Leave]{background:var(--mut)}
    [data-theme=dark] .att-seg button.on{color:#06201a}
    .att-foot{display:flex;justify-content:flex-end;margin-top:14px}
    @media(max-width:800px){
      .att-row{flex-wrap:wrap;gap:8px 12px;padding:12px 6px}
      .att-roll{width:auto}
      .att-name{flex:1 1 50%}
      .att-seg{flex:1 1 100%}
      .att-seg button{flex:1;min-width:0;padding:11px 6px}
      .att-foot button,.att-head .row{width:100%}
      .att-head .row button{flex:1}
    }
  </style>
  <div class="row"><h2>Mark attendance</h2></div><div class="card"><div class="row" style="margin:0">
    <select id="asg">${as.map((a, i) => `<option value="${i}">${esc(a.class)} – ${esc(a.section)} · ${esc(a.subject)} (${a.students})</option>`).join('')}</select>
    <input type="date" id="dt" value="${today()}" max="${today()}"><button class="pri" id="ld">Load students</button></div></div><div id="ros"></div>`;
}

/* ───────────── teacher: update attendance for several days at once (type P / A / L in a sheet) ───────────── */
function markMulti(as) {
  const MAP = { P: 'Present', A: 'Absent', L: 'Leave' };
  let students = [], dates = [], vals = {}, orig = {}, ids = null, sel = null;
  const dirty = () => Object.keys(vals).some(k => vals[k] !== (orig[k] || ''));
  S.markDirty = dirty;
  const weekAgo = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const wd = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });

  AFTER.fn = () => {
    const box = $('#mbox');
    const cell = (r, c) => box.querySelector(`.mc[data-r="${r}"][data-c="${c}"]`);
    const focus = t => { if (t) { t.focus(); t.select(); } return !!t; };

    const sum = () => {
      let P = 0, A = 0, L = 0;
      dates.forEach((d, c) => {
        let p = 0, a = 0, l = 0;
        students.forEach(s => { const v = vals[s.id + '|' + d]; if (v === 'P') p++; else if (v === 'A') a++; else if (v === 'L') l++; });
        const td = box.querySelector(`[data-sum="${c}"]`);
        if (td) td.innerHTML = `<b class="Present">${p}</b>/<b class="Absent">${a}</b>/<b class="Leave">${l}</b>`;
        P += p; A += a; L += l;
      });
      const tot = students.length * dates.length, el = $('#mSum');
      if (el) el.innerHTML = `<span class="Present">P ${P}</span> <span class="Absent">A ${A}</span> <span class="Leave">L ${L}</span> <small>· Empty ${tot - P - A - L} of ${tot} boxes</small>`;
    };

    const draw = () => {
      const head = `<tr><th class="s1">Roll</th><th class="s2">Student</th>${dates.map((d, c) =>
        `<th class="dh"><b>${esc(shortD(d))}</b><small>${esc(wd(d))}</small><span class="dt"><button type="button" class="sm" data-fc="${c}" title="Fill the empty boxes of this day with P">P</button><button type="button" class="sm danger" data-rc="${c}" title="Remove this day from the sheet">×</button></span></th>`).join('')}</tr>`;
      const body = students.map((s, r) => `<tr><td class="s1">${esc(s.roll_no)}</td><td class="s2">${esc(s.name)}</td>${dates.map((d, c) => {
        const k = s.id + '|' + d, v = vals[k] || '';
        return `<td><input class="mc ${v}${v !== (orig[k] || '') ? ' chg' : ''}" data-r="${r}" data-c="${c}" data-k="${esc(k)}" value="${v}" maxlength="2" autocomplete="off" autocapitalize="characters" aria-label="${esc(s.name)} ${esc(d)}"></td>`;
      }).join('')}</tr>`).join('');
      const foot = `<tr class="ft"><td class="s1"></td><td class="s2">P / A / L</td>${dates.map((d, c) => `<td data-sum="${c}"></td>`).join('')}</tr>`;
      box.innerHTML = `<div class="card"><h3>${esc(sel.class)} – ${esc(sel.section)} · ${esc(sel.subject)} <small style="color:var(--mut)">(${students.length} students, ${dates.length} days)</small></h3>
        <div class="mhead"><div id="mSum"></div><div class="row" style="margin:0"><button type="button" id="mFillAll">Fill all empty boxes with P</button><button type="button" class="pri m-save">Save attendance</button></div></div>
        <div class="mw"><table class="mg"><thead>${head}</thead><tbody>${body}${foot}</tbody></table></div>
        <p class="hint">Type <b>P</b> (present), <b>A</b> (absent) or <b>L</b> (leave). Gold outline = not saved yet. Empty boxes are skipped, and existing marks are never deleted. The footer shows P / A / L counts of each day.</p>
        <div class="row" style="justify-content:flex-end;margin:14px 0 0"><button type="button" class="pri m-save">Save attendance</button></div></div>`;
      sum();
    };

    const setV = (el, v) => {
      const k = el.dataset.k;
      if (v) vals[k] = v; else delete vals[k];
      el.classList.remove('P', 'A', 'L');
      if (v) el.classList.add(v);
      el.classList.toggle('chg', v !== (orig[k] || ''));
      sum();
    };
    const advance = el => {
      let r = +el.dataset.r, c = +el.dataset.c;
      if ($('#mDir').value === 'down') { r++; if (r >= students.length) { r = 0; c++; } }
      else { c++; if (c >= dates.length) { c = 0; r++; } }
      focus(cell(r, c));
    };

    box.oninput = e => {
      const el = e.target;
      if (!el.classList.contains('mc')) return;
      const v = el.value.toUpperCase().replace(/[^PAL]/g, '').slice(-1);
      el.value = v;
      setV(el, v);
      if (v) advance(el);
    };
    box.onfocusin = e => { if (e.target.classList.contains('mc')) e.target.select(); };
    box.onkeydown = e => {
      const el = e.target;
      if (!el.classList.contains('mc')) return;
      const r = +el.dataset.r, c = +el.dataset.c, k = e.key;
      let t = null;
      if (k === 'ArrowRight') t = cell(r, c + 1);
      else if (k === 'ArrowLeft') t = cell(r, c - 1);
      else if (k === 'ArrowDown' || k === 'Enter') t = cell(r + 1, c);
      else if (k === 'ArrowUp') t = cell(r - 1, c);
      else if (k === 'Backspace' && !el.value) t = cell(r, c - 1);
      if (t) { e.preventDefault(); focus(t); }
    };
    box.onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.fc != null) {
        const d = dates[+b.dataset.fc];
        students.forEach(s => { const k = s.id + '|' + d; if (!vals[k]) vals[k] = 'P'; });
        draw();
      } else if (b.dataset.rc != null) {
        if (dates.length <= 1) return toast('At least one day is needed.', 1);
        dates.splice(+b.dataset.rc, 1);
        draw();
      } else if (b.id === 'mFillAll') {
        students.forEach(s => dates.forEach(d => { const k = s.id + '|' + d; if (!vals[k]) vals[k] = 'P'; }));
        draw();
      } else if (b.classList.contains('m-save')) save();
    };

    const save = () => go(async () => {
      const entries = [];
      students.forEach(s => dates.forEach(d => {
        const k = s.id + '|' + d, v = vals[k];
        if (v && v !== (orig[k] || '')) entries.push({ student_id: s.id, date: d, status: MAP[v] });
      }));
      if (!entries.length) return toast('Nothing new to save.');
      const btns = $$('button', box);
      btns.forEach(x => { x.disabled = true; });
      try {
        await api('/attendance/bulk', 'POST', { ...ids, entries });
        entries.forEach(en => { const k = en.student_id + '|' + en.date; orig[k] = vals[k]; });
        toast('Attendance saved: ' + entries.length + ' entries');
        draw();
      } finally { $$('button', box).forEach(x => { x.disabled = false; }); }
    });

    $('#mOpen').onclick = () => go(async () => {
      if (dirty() && !confirm('You have unsaved changes. Open a new sheet anyway?')) return;
      const a = as[+$('#masg').value], from = $('#mf').value, to = $('#mt').value;
      if (!from || !to) throw new Error('Select both the From and To date.');
      if (from > to) throw new Error('"From" date must not be after "To" date.');
      if (to > today()) throw new Error('Future dates cannot be marked.');
      const skip = $('#mSun').checked, ds = [];
      for (let t = new Date(from + 'T12:00:00'), end = new Date(to + 'T12:00:00'); t <= end; t.setDate(t.getDate() + 1)) {
        if (skip && (t.getDay() === 0 || t.getDay() === 6)) continue;
        ds.push(t.toLocaleDateString('en-CA'));
      }
      if (!ds.length) throw new Error('There are no school days in this range.');
      if (ds.length > 31) throw new Error('Please choose at most 31 days at a time.');
      const q2 = { class_id: a.class_id, section_id: a.section_id, subject_id: a.subject_id };
      const [roster, info] = await Promise.all([
        api('/roster?' + new URLSearchParams({ ...q2, date: today() })),
        api('/attendance-sheet?' + new URLSearchParams({ ...q2, from, to }))
      ]);
      if (!roster.length) { students = []; box.innerHTML = '<div class="card empty">No active students in this section.</div>'; return; }
      ids = q2; sel = a; students = roster; dates = ds; vals = {}; orig = {};
      info.rows.forEach(r => { const v = CODE[r.status] || ''; if (v) { const k = r.student_id + '|' + r.date; orig[k] = v; vals[k] = v; } });
      draw();
    });
  };

  return `<div class="card"><div class="row" style="margin:0">
      <select id="masg">${as.map((a, i) => `<option value="${i}">${esc(a.class)} – ${esc(a.section)} · ${esc(a.subject)} (${a.students})</option>`).join('')}</select>
      <span style="color:var(--mut);font-size:13px">From</span><input type="date" id="mf" value="${weekAgo}" max="${today()}">
      <span style="color:var(--mut);font-size:13px">To</span><input type="date" id="mt" value="${today()}" max="${today()}">
      <label style="display:flex;gap:6px;align-items:center;margin:0;font-weight:500"><input type="checkbox" id="mSun" checked> Skip Saturdays &amp; Sundays</label>
      <select id="mDir" title="Where the cursor goes after you type a letter"><option value="across">After typing: next day</option><option value="down">After typing: next student</option></select>
      <button class="pri" id="mOpen">Open sheet</button></div>
    <p class="hint">Choose the dates (up to 31 days), open the sheet, then type P, A or L for each student. Press × on a day to remove it (for example a holiday).</p></div><div id="mbox"></div>`;
}

async function markPage() {
  S.markDirty = null;
  const as = await api('/teacher/assignments');
  if (!as.length) return markSingle();
  const multi = S.markMode === 'multi';
  const body = multi ? markMulti(as) : await markSingle();
  const tabs = `<div class="tabs"><button type="button" data-mm="single" class="${multi ? '' : 'pri'}">Mark one day</button><button type="button" data-mm="multi" class="${multi ? 'pri' : ''}">Update multiple days (P / A / L)</button></div>`;
  const inner = AFTER.fn;
  AFTER.fn = () => {
    $$('[data-mm]').forEach(b => b.onclick = () => {
      if (b.dataset.mm === (S.markMode || 'single')) return;
      if (S.markDirty && S.markDirty() && !confirm('You have unsaved changes in the sheet. Leave without saving?')) return;
      S.markMode = b.dataset.mm;
      route();
    });
    if (inner) inner();
  };
  return body.replace('</h2></div>', '</h2></div>' + tabs);
}

/* ───────────── admin: attendance records ───────────── */
async function attAll() {
  AFTER.fn = () => {
    const flt = $('#flt');
    linkClassSection(flt);
    const load = () => go(async () => {
      const p = new URLSearchParams();
      $$('[name]', flt).forEach(x => { if (x.value) p.set(x.name, x.value); });
      const rows = await api('/attendance?' + p);
      $('#res').innerHTML = `<div class="card">${table(rows, [
        { h: 'Date', v: r => r.date }, { h: 'Student', v: r => r.student }, { h: 'Class', v: r => r.class + ' / ' + r.section }, { h: 'Subject', v: r => r.subject },
        { h: 'Teacher', v: r => r.teacher || '' },
        { h: 'Status', html: 1, v: r => `<select data-att="${r.id}" class="${r.status}">${statusOpts.map(s => `<option${s === r.status ? ' selected' : ''}>${s}</option>`).join('')}</select>` }
      ], {
        actions: Object.assign(r => `<button class="sm danger" data-act="d" data-id="${r.id}">Delete</button>`, {
          handle: (a, id) => {
            if (!confirm('Delete this attendance record?')) return;
            go(async () => { await api('/attendance/' + id, 'DELETE'); toast('Deleted'); load(); });
          }
        })
      })}</div>${rows.length >= 500 ? '<p style="color:var(--mut)">Showing the latest 500 records. Use filters to narrow down.</p>' : ''}`;
    });
    $('#res').onchange = e => {
      const s = e.target.closest('select[data-att]');
      if (s) go(async () => { await api('/attendance/' + s.dataset.att, 'PUT', { status: s.value }); s.className = s.value; toast('Updated'); });
    };
    $('#go').onclick = load;
    load();
  };
  return `<div class="row"><h2>Attendance records</h2></div><div class="card" id="flt"><div class="row" style="margin:0">
    <select name="class_id"><option value="">All classes</option>${opts('classes').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
    <select name="section_id"><option value="">All sections</option></select>
    <select name="subject_id"><option value="">All subjects</option>${opts('subjects').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
    <span style="color:var(--mut);font-size:13px">From</span><input type="date" name="from"><span style="color:var(--mut);font-size:13px">To</span><input type="date" name="to">
    <button class="pri" id="go">Load</button></div></div><div id="res"></div>`;
}

/* ───────────── admin: attendance (student search + subject-wise view, plus the old all-records view) ───────────── */
async function attAdmin() {
  const tab = S.attTab || 'student';
  const body = tab === 'all' ? await attAll() : await attStudents();
  const tabs = `<div class="tabs"><button type="button" data-at="student" class="${tab === 'student' ? 'pri' : ''}">Student search</button><button type="button" data-at="all" class="${tab === 'all' ? 'pri' : ''}">All records (filters)</button></div>`;
  const inner = AFTER.fn;
  AFTER.fn = () => {
    $$('[data-at]').forEach(b => b.onclick = () => { S.attTab = b.dataset.at; route(); });
    if (inner) inner();
  };
  return body.replace('</h2></div>', '</h2></div>' + tabs);
}

async function attStudents() {
  const studs = await api('/fees/students');
  const th = S.me.threshold;
  const wd = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });

  AFTER.fn = () => {
    const pick = $('#spick'), box = $('#sbox'), res = $('#sres');
    let cur = null, summary = [], det = null;
    linkClassSection(pick);

    const results = () => {
      const t = $('#sq').value.toLowerCase().trim().split(/\s+/).filter(Boolean), c = $('[name=class_id]', pick).value, s = $('[name=section_id]', pick).value;
      if (!t.length && !c) return null;
      return studs.filter(x => (!c || String(x.class_id) === c) && (!s || String(x.section_id) === s) &&
        t.every(w => x.name.toLowerCase().includes(w) || String(x.roll_no).toLowerCase().includes(w))).slice(0, 40);
    };
    const drawResults = () => {
      const r = results();
      if (r === null) { res.innerHTML = '<p class="hint" style="margin:0">Type a name or a roll number (either one works), or choose a class.</p>'; return; }
      res.innerHTML = r.length
        ? `<div class="sl">${r.map(x => `<button type="button" class="sr" data-sid="${x.id}"><b>${esc(x.roll_no)}</b><span>${esc(x.name)}</span><small>${esc(nm('classes', x.class_id))} – ${esc(nm('sections', x.section_id))}</small></button>`).join('')}</div>${r.length >= 40 ? '<p class="hint">Showing the first 40 matches. Type more to narrow down.</p>' : ''}`
        : '<p class="hint" style="margin:0">No student found.</p>';
    };
    const choose = x => { cur = x; pick.style.display = 'none'; loadSummary(); };

    const loadSummary = () => go(async () => {
      summary = await api('/attendance/summary?student_id=' + cur.id);
      det = null;
      drawSummary();
    });

    const drawSummary = () => {
      const sum = k => summary.reduce((a, s) => a + (s[k] || 0), 0);
      const P = sum('present'), A = sum('absent'), L = sum('leave'), pct = P + A ? Math.round(1000 * P / (P + A)) / 10 : null;
      const rows = summary.map(s => ({ ...s, id: s.subject_id }));
      box.innerHTML = `<div class="card"><div class="row" style="margin:0"><div style="flex:1"><h3 style="margin:0">${esc(cur.name)}</h3>
          <p style="margin:2px 0 0;color:var(--mut)">Roll no <b>${esc(cur.roll_no)}</b> · Class <b>${esc(nm('classes', cur.class_id))}</b> · Section <b>${esc(nm('sections', cur.section_id))}</b></p></div>
          <button type="button" id="sChange">Change student</button></div></div>
        <div class="g3">${chartCard('Overall attendance', `<div class="dn-wrap">${ring(pct, 'Overall', th)}</div>`, `Required ${th}%`)}
          ${chartCard('Summary', P + A + L ? donut([{ label: 'Present', value: P, c: 'var(--ok)' }, { label: 'Absent', value: A, c: 'var(--bad)' }, { label: 'Leave', value: L, c: 'var(--mut)' }], { center: P + A + L, sub: 'classes' }) : noData('No attendance marked yet.'))}
          ${chartCard('Attendance %', hbars(summary.filter(s => s.pct != null).map(s => ({ label: s.subject, value: s.pct })), { max: 100, warn: th, line: th, fmt: v => v + '%', empty: 'No attendance marked yet.' }), 'red line = required')}</div>
        <div class="card"><h3>Daily attendance <small style="color:var(--mut);font-weight:400">· press Open to see and edit every day</small></h3>${table(rows, [
          { h: 'Record', v: s => s.subject }, { h: 'Class incharge', v: s => s.teacher || '—' }, { h: 'Marked', v: s => s.total },
          { h: 'Present', v: s => s.present }, { h: 'Absent', v: s => s.absent }, { h: 'Leave', v: s => s.leave },
          { h: 'Attendance', html: 1, v: s => `<b class="${s.pct == null ? 'Leave' : s.pct < th ? 'Absent' : 'Present'}">${s.pct == null ? '—' : s.pct + '%'}</b>` }
        ], {
          actions: Object.assign(s => `<button class="sm pri" data-act="o" data-id="${s.id}">Open</button>`, { handle: (a, id, s) => openSub(s) })
        })}</div>`;
    };

    const openSub = s => go(async () => {
      const rows = await api('/attendance?' + new URLSearchParams({ student_id: cur.id, subject_id: s.subject_id }));
      det = { s, rows, f: 'all', from: '', to: '' };
      drawDet();
    });

    const drawDet = () => {
      const inRange = det.rows.filter(r => (!det.from || r.date >= det.from) && (!det.to || r.date <= det.to));
      const kind = r => r.status === 'Late' ? 'Present' : r.status;
      const cnt = { Present: 0, Absent: 0, Leave: 0 };
      inRange.forEach(r => { cnt[kind(r)]++; });
      const list = inRange.filter(r => det.f === 'all' || kind(r) === det.f);
      const fb = (k, l, n) => `<button type="button" data-f="${k}" class="${det.f === k ? 'pri' : ''}">${l} (${n})</button>`;
      box.innerHTML = `<div class="card"><div class="row" style="margin:0 0 8px"><button type="button" id="dBack">← Back</button>
          <div style="flex:1"><h3 style="margin:0">${esc(det.s.subject)}</h3><small style="color:var(--mut)">${esc(cur.name)} · Roll ${esc(cur.roll_no)}${det.s.teacher ? ' · ' + esc(det.s.teacher) : ''}</small></div></div>
        <div class="row">${fb('all', 'All', inRange.length)}${fb('Present', 'Present', cnt.Present)}${fb('Absent', 'Absent', cnt.Absent)}${fb('Leave', 'Leave', cnt.Leave)}
          <span style="flex:1"></span><span class="mut">From</span><input type="date" id="dfrom" value="${det.from}"><span class="mut">To</span><input type="date" id="dto" value="${det.to}"></div>
        ${list.length ? `<div class="tw"><table><thead><tr><th>Date</th><th>Day</th><th>Marked by</th><th>Status (click to change)</th><th></th></tr></thead><tbody>${list.map(r => `<tr>
          <td data-label="Date">${esc(fmtD(r.date))}</td><td data-label="Day">${esc(wd(r.date))}</td><td data-label="Marked by">${esc(r.teacher || '')}</td>
          <td data-label="Status"><div class="segb" data-id="${r.id}">${['Present', 'Absent', 'Leave'].map(v => `<button type="button" data-v="${v}" class="${kind(r) === v ? 'on' : ''}">${v}</button>`).join('')}</div></td>
          <td class="act" data-label=""><button type="button" class="sm danger" data-del="${r.id}">Delete</button></td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">No records for this filter.</div>'}
        ${det.rows.length >= 500 ? '<p class="hint">Showing the latest 500 records. Use the date filter to narrow down.</p>' : ''}</div>`;
    };

    box.onclick = e => {
      const b = e.target.closest('button');
      if (!b || !det && !b.id) return;
      if (b.id === 'sChange') { cur = null; box.innerHTML = ''; pick.style.display = ''; $('#sq').focus(); return; }
      if (b.id === 'dBack') { loadSummary(); return; }
      if (b.dataset.f && det) { det.f = b.dataset.f; drawDet(); return; }
      if (b.dataset.del && det) {
        const id = +b.dataset.del;
        if (!confirm('Delete this attendance record?')) return;
        go(async () => { await api('/attendance/' + id, 'DELETE'); det.rows = det.rows.filter(x => x.id !== id); toast('Deleted'); drawDet(); });
        return;
      }
      if (b.dataset.v && det) {
        const id = +b.closest('.segb').dataset.id, r = det.rows.find(x => x.id === id), v = b.dataset.v;
        if (!r || (r.status === v) || (r.status === 'Late' && v === 'Present')) return;
        go(async () => {
          $$('button', b.closest('.segb')).forEach(x => { x.disabled = true; });
          try { await api('/attendance/' + id, 'PUT', { status: v }); r.status = v; toast('Updated'); }
          finally { drawDet(); }
        });
      }
    };
    box.onchange = e => {
      if (!det) return;
      if (e.target.id === 'dfrom') { det.from = e.target.value; drawDet(); }
      else if (e.target.id === 'dto') { det.to = e.target.value; drawDet(); }
    };

    res.onclick = e => {
      const b = e.target.closest('[data-sid]');
      if (b) choose(studs.find(x => String(x.id) === b.dataset.sid));
    };
    $('#sq').oninput = drawResults;
    $('#sq').onkeydown = e => {
      if (e.key !== 'Enter') return;
      const r = results();
      if (r && r.length === 1) choose(r[0]);
    };
    $('[name=class_id]', pick).addEventListener('change', drawResults);
    $('[name=section_id]', pick).addEventListener('change', drawResults);
    drawResults();
    $('#sq').focus();
  };

  return `<div class="row"><h2>Attendance records</h2></div>
    <div class="card" id="spick"><div class="row" style="margin:0">
      <input id="sq" placeholder="Search by student name or roll number" style="flex:1;min-width:220px" autocomplete="off">
      <select name="class_id"><option value="">All classes</option>${opts('classes').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
      <select name="section_id"><option value="">All sections</option></select></div>
      <div id="sres" style="margin-top:12px"></div></div><div id="sbox"></div>`;
}

/* ───────────── admin: reports ───────────── */
async function reportsPage() {
  const LBL = { daily: 'Date', monthly: 'Month', subject: 'Subject', class: 'Class / section', student: 'Student' };
  AFTER.fn = () => {
    const load = () => go(async () => {
      const g = $('#grp').value, p = new URLSearchParams({ group: g });
      if ($('#from').value) p.set('from', $('#from').value);
      if ($('#to').value) p.set('to', $('#to').value);
      const d = await api('/reports/attendance?' + p);
      $('#res').innerHTML = repChart(g, d) + `<div class="card">${table(d.rows, [
        { h: LBL[g], v: r => r.label }, { h: 'Total', v: r => r.total }, { h: 'Present', v: r => r.present }, { h: 'Absent', v: r => r.absent },
        { h: 'Leave', v: r => r.leave },
        { h: 'Attendance %', html: 1, v: r => r.pct == null ? '—' : `<span class="${r.pct < d.threshold ? 'err' : 'ok'}">${r.pct}%</span>` }
      ])}</div><p style="color:var(--mut)">Leave is excused and not counted. Red = below ${esc(d.threshold)}%.</p>`;
    });
    $('#go').onclick = load;
    load();
  };
  return `<div class="row"><h2>Attendance reports</h2></div><div class="card"><div class="row" style="margin:0">
    <select id="grp"><option value="daily">Daily</option><option value="monthly">Monthly</option><option value="class">By class / section</option><option value="student">By student</option></select>
    <span style="color:var(--mut);font-size:13px">From</span><input type="date" id="from"><span style="color:var(--mut);font-size:13px">To</span><input type="date" id="to">
    <button class="pri" id="go">Show report</button></div></div><div id="res"></div>`;
}

/* ───────────── student: my attendance ───────────── */
async function myAtt() {
  const rows = await api('/my/attendance');
  const th = S.me.threshold;
  const cnt = { P: 0, A: 0, L: 0 }, byMon = {};
  rows.forEach(r => {
    const m = r.date.slice(0, 7), mo = (byMon[m] = byMon[m] || { p: 0, a: 0 });
    if (r.status === 'Absent') { cnt.A++; mo.a++; }
    else if (r.status === 'Leave') cnt.L++;
    else { cnt.P++; mo.p++; }
  });
  const pct = (p, a) => p + a ? Math.round(1000 * p / (p + a)) / 10 : null;
  const ms = lastMonths(6);
  const wd = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short' });
  const ring1 = chartCard('Overall attendance', `<div class="dn-wrap">${ring(pct(cnt.P, cnt.A), 'Overall', th)}</div>`, `Required ${th}%`);
  const don = chartCard('Status summary', rows.length ? donut([{ label: 'Present', value: cnt.P, c: 'var(--ok)' }, { label: 'Absent', value: cnt.A, c: 'var(--bad)' }, { label: 'Leave', value: cnt.L, c: 'var(--mut)' }], { center: rows.length, sub: 'days' }) : noData('No attendance yet.'));
  const line = chartCard('Monthly attendance %', lineChart(ms.map(monLabel), [{ name: 'Attendance %', c: 'var(--btn2)', data: ms.map(m => byMon[m] ? pct(byMon[m].p, byMon[m].a) : null) }],
    { max: 100, line: th, lineLabel: 'Required ' + th + '%', area: 1, fmt: v => v + '%', empty: 'No attendance yet.' }), 'Last 6 months');
  return `<div class="row"><h2>My attendance</h2></div>
    <div class="g2">${ring1}${don}</div><div class="g2">${line}</div>
    <div class="card"><h3>Daily record <small style="color:var(--mut)">(latest 300 days)</small></h3>${table(rows, [
    { h: 'Date', v: r => r.date }, { h: 'Day', v: r => wd(r.date) }, { h: 'Status', html: 1, v: r => `<span class="${esc(r.status)}">${esc(r.status)}</span>` }
  ])}</div>`;
}

/* ───────────── notifications ───────────── */
async function notifPage() {
  const n = await api('/notifications');
  AFTER.fn = () => {
    const all = $('#readAll');
    if (all) all.onclick = () => go(async () => { await api('/notifications/read-all', 'POST'); route(); });
    $$('[data-read]').forEach(b => b.onclick = () => go(async () => { await api('/notifications/' + b.dataset.read + '/read', 'POST'); route(); }));
  };
  const unread = n.some(x => !x.read_at);
  return `<div class="row"><h2>Notifications</h2>${unread ? '<button id="readAll">Mark all as read</button>' : ''}</div>` +
    (n.length ? n.map(x => `<div class="card${x.read_at ? '' : ' unread'}"><h3>${esc(x.title)}</h3><p><span class="pill">${esc(x.category || 'General')}</span> <small style="color:var(--mut)">${esc(x.created_at)}</small></p>
      ${x.body ? `<p style="white-space:pre-wrap">${esc(x.body)}</p>` : ''}${x.read_at ? '' : `<button class="sm" data-read="${x.id}">Mark as read</button>`}</div>`).join('')
      : '<div class="card empty">No notifications.</div>');
}

/* ───────────── settings & audit ───────────── */
async function settingsPage() {
  const s = await api('/settings');
  AFTER.fn = () => {
    $('#sf').onsubmit = e => { e.preventDefault(); go(async () => { await api('/settings', 'PUT', { attendance_threshold: $('#th').value }); toast('Saved'); }); };
  };
  return `<div class="row"><h2>Settings</h2></div><div class="card"><form id="sf"><label for="th">Minimum attendance % (students below this are flagged)</label>
    <input id="th" type="number" min="0" max="100" value="${esc(s.attendance_threshold)}" style="max-width:160px"><div style="margin-top:14px"><button class="pri">Save</button></div></form></div>`;
}
async function auditPage() {
  const rows = await api('/audit');
  return `<div class="row"><h2>Audit log</h2></div><div class="card">${table(rows, [
    { h: 'When', v: r => r.at }, { h: 'User', v: r => r.username || '—' }, { h: 'Action', v: r => r.action }, { h: 'Detail', v: r => r.detail || '', wrap: 1 }
  ])}</div>`;
}

/* ───────────── print attendance sheets (admin + teacher) ───────────── */
const CODE = { Present: 'P', Absent: 'A', Leave: 'L', Late: 'P' }; // an old "Late" row (if any) counts as present
const BLANK = 10;     // empty date columns on the hand-written blank sheet
const PER_PAGE = 15;  // date columns per printed page in the record (more dates => more pages)
const shortD = s => new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });

/* Fallback for an OLD server without /attendance-sheet: scans the chosen days with the existing /roster endpoint
   (status is null on days where nothing was marked). Slow, so the range is limited. */
async function recordFallback(ids, from, to) {
  const days = [];
  for (let t = new Date(from + 'T00:00:00'), end = new Date(to + 'T00:00:00'); t <= end; t.setDate(t.getDate() + 1)) days.push(t.toLocaleDateString('en-CA'));
  if (days.length > 93) throw new Error('The server is not updated yet, so the range can be at most 93 days. Update server.js or choose a shorter range.');
  const got = [];
  for (let i = 0; i < days.length; i += 8) {
    const part = await Promise.all(days.slice(i, i + 8).map(d =>
      api('/roster?' + new URLSearchParams({ ...ids, date: d })).then(rows => ({ d, rows }))));
    got.push(...part);
  }
  const marked = got.filter(g => g.rows.some(r => r.status));
  const rows = [];
  marked.forEach(g => g.rows.forEach(r => { if (r.status) rows.push({ student_id: r.id, date: g.d, status: r.status }); }));
  return { dates: marked.map(g => g.d), rows, teacher: null };
}

/* gathers students (roll order), teacher name and, for "record", the marked dates inside [from, to] */
async function sheetData(sel, mode, range) {
  const ids = { class_id: sel.class_id, section_id: sel.section_id, subject_id: sel.subject_id };
  const roster = await api('/roster?' + new URLSearchParams({ ...ids, date: today() }));
  const students = roster.map(r => ({ id: r.id, roll_no: r.roll_no, name: r.name }));
  if (!students.length) throw new Error('No active students found in this class/section.');

  let info = null;
  if (mode === 'record') {
    try { info = await api('/attendance-sheet?' + new URLSearchParams({ ...ids, from: range.from, to: range.to })); }
    catch (e) { if (e.status === 404) info = await recordFallback(ids, range.from, range.to); else throw e; }
  }

  let teacher = info && info.teacher ? info.teacher : S.me.name;
  if (!(info && info.teacher) && S.me.role !== 'teacher') {
    const t = (await api('/r/teaching')).find(x => String(x.class_id) === String(sel.class_id) && String(x.section_id) === String(sel.section_id) && String(x.subject_id) === String(sel.subject_id));
    teacher = t ? (nm('teachers', t.teacher_id) || '—') : '— (not assigned)';
  }

  let dates;
  if (mode === 'record') {
    if (!info.dates.length) throw new Error('No attendance was marked between these dates for this class/subject.');
    dates = info.dates;
    const marks = {};
    info.rows.forEach(r => { (marks[r.student_id] = marks[r.student_id] || {})[r.date] = CODE[r.status] || ''; });
    students.forEach(s => {
      const m = marks[s.id] || {};
      s.cells = dates.map(d => m[d] || '');
    });
  } else {
    dates = Array(BLANK).fill('');
    students.forEach(s => { s.cells = Array(BLANK).fill(''); });
  }
  return { students, teacher, dates, sel, mode, range };
}

const sheetTitle = mode => mode === 'record' ? 'ATTENDANCE RECORD' : 'ATTENDANCE SHEET';
const sheetFile = d => `${d.mode === 'record' ? 'attendance-record' : 'attendance-sheet'}_${d.sel.cls}-${d.sel.sec}_${d.sel.subj}`.replace(/[^\w.-]+/g, '_') + '.xlsx';
const legendText = mode => mode === 'record' ? 'P = Present   A = Absent   L = Leave' : 'Write: P = Present   A = Absent   L = Leave';
const periodText = d => d.mode === 'record' ? `Period: ${fmtD(d.range.from)} to ${fmtD(d.range.to)}` : '';

/* ---- Excel (.xlsx): every date in one sheet ---- */
function toExcel(d) {
  if (typeof XLSX === 'undefined') throw new Error('Excel library not loaded. Check your internet connection.');
  const W = 3 + d.dates.length;
  const pad = a => a.concat(Array(Math.max(0, W - a.length)).fill(''));
  const aoa = [
    pad([COLLEGE]),
    pad([sheetTitle(d.mode)]),
    pad([`Class: ${d.sel.cls}     Section: ${d.sel.sec}     Subject: ${d.sel.subj}`]),
    pad([`Teacher: ${d.teacher}${d.mode === 'record' ? '     ' + periodText(d) : ''}`]),
    Array(W).fill(''),
    ['Sr. No', 'Roll No', 'Student Name', ...d.dates.map(x => (x ? shortD(x) : ''))],
    ...d.students.map((s, i) => [i + 1, s.roll_no, s.name, ...s.cells]),
    Array(W).fill(''),
    pad([legendText(d.mode)]),
    pad(['Teacher Signature: ____________________'])
  ];
  const ws = XLSX.utils.aoa_to_sheet(aoa);
  const last = aoa.length;
  ws['!merges'] = [0, 1, 2, 3, last - 2, last - 1].map(r => ({ s: { r, c: 0 }, e: { r, c: Math.max(W - 1, 4) } }));
  ws['!cols'] = [{ wch: 7 }, { wch: 9 }, { wch: 30 }, ...Array(d.dates.length).fill({ wch: 8 })];
  ws['!margins'] = { left: 0.4, right: 0.4, top: 0.5, bottom: 0.5, header: 0.3, footer: 0.3 };
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Attendance');
  XLSX.writeFile(wb, sheetFile(d));
}

/* ---- browser print (A4 landscape). Many dates are split into several pages, names repeat on each ---- */
function printHtml(d) {
  const per = d.mode === 'record' ? PER_PAGE : BLANK;
  const chunks = [];
  for (let i = 0; i < d.dates.length; i += per) chunks.push([i, Math.min(i + per, d.dates.length)]);
  const pages = chunks.map(([a, b], pi) => {
    const head = d.dates.slice(a, b).map(x => `<th class="d">${x ? esc(shortD(x)) : ''}</th>`).join('');
    const body = d.students.map((s, i) =>
      `<tr><td>${i + 1}</td><td>${esc(s.roll_no)}</td><td class="n">${esc(s.name)}</td>${s.cells.slice(a, b).map(c => `<td>${esc(c)}</td>`).join('')}</tr>`).join('');
    const pg = chunks.length > 1 ? ` (Page ${pi + 1} of ${chunks.length})` : '';
    return `<section class="pg">
      <h1>${esc(COLLEGE)}</h1><h2>${sheetTitle(d.mode)}${pg}</h2>
      <div class="meta"><span>Class: ${esc(d.sel.cls)} &nbsp;&nbsp; Section: ${esc(d.sel.sec)}</span><span>Subject: ${esc(d.sel.subj)}</span></div>
      <div class="meta"><span>Teacher: ${esc(d.teacher)}</span><span>${d.mode === 'record' ? esc(periodText(d)) : 'Printed: ' + fmtD(today())}</span></div>
      <table><colgroup><col style="width:9mm"><col style="width:16mm"><col style="width:58mm">${'<col>'.repeat(b - a)}</colgroup>
        <thead><tr><th>Sr.</th><th>Roll No</th><th>Student Name</th>${head}</tr></thead><tbody>${body}</tbody></table>
      <div class="foot"><span>${esc(legendText(d.mode))}</span><span>Teacher Signature: ____________________</span></div>
    </section>`;
  }).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(sheetTitle(d.mode))}</title><style>
    @page{size:A4 landscape;margin:10mm}
    body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0}
    .pg{page-break-after:always}
    .pg:last-child{page-break-after:auto}
    h1{text-align:center;font-size:19px;margin:0 0 2px}
    h2{text-align:center;font-size:14px;margin:0 0 8px;letter-spacing:1px}
    .meta{display:flex;justify-content:space-between;font-size:12px;font-weight:bold;margin:3px 0}
    table{width:100%;border-collapse:collapse;table-layout:fixed;font-size:11px;margin-top:6px}
    th,td{border:1px solid #000;text-align:center;height:7.5mm;padding:0 3px;overflow:hidden}
    th{background:#e6e6e6}
    th.d{height:11mm}
    td.n{text-align:left;white-space:nowrap}
    thead{display:table-header-group}
    tr{page-break-inside:avoid}
    .foot{display:flex;justify-content:space-between;font-size:11px;margin-top:10px}
  </style></head><body>${pages}</body></html>`;
}
function printDoc(html) {
  const f = document.createElement('iframe');
  f.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0';
  document.body.appendChild(f);
  const w = f.contentWindow;
  w.document.open(); w.document.write(html); w.document.close();
  w.onafterprint = () => f.remove();
  setTimeout(() => { w.focus(); w.print(); }, 300);
}

/* ---- page ---- */
async function printPage() {
  const isT = S.me.role === 'teacher';
  let as = [];
  if (isT) {
    as = await api('/teacher/assignments');
    if (!as.length) return `<div class="row"><h2>Print attendance</h2></div><div class="card empty">Attendance can only be marked by the class incharge. You are not assigned as a class incharge of any class.</div>`;
  }

  AFTER.fn = () => {
    const box = $('#pbox');
    if (!isT) linkClassSection(box);
    const pick = () => {
      if (isT) {
        const a = as[+$('#asg').value];
        return { class_id: a.class_id, section_id: a.section_id, subject_id: a.subject_id, cls: a.class, sec: a.section, subj: a.subject };
      }
      const c = $('[name=class_id]', box).value, s = $('[name=section_id]', box).value;
      if (!c || !s) throw new Error('Select class and section first.');
      return { class_id: c, section_id: s, cls: nm('classes', c), sec: nm('sections', s), subj: 'Daily Attendance' };
    };
    $$('[data-pr]', box).forEach(b => b.onclick = () => go(async () => {
      const [mode, out] = b.dataset.pr.split('-');
      const sel = pick();
      let range = null;
      if (mode === 'record') {
        const from = $('#rf').value, to = $('#rt').value;
        if (!from || !to) throw new Error('Select both the From and To date.');
        if (from > to) throw new Error('"From" date must not be after "To" date.');
        range = { from, to };
      }
      b.disabled = true;
      try {
        const d = await sheetData(sel, mode, range);
        if (out === 'print') printDoc(printHtml(d)); else toExcel(d);
      } finally { b.disabled = false; }
    }));
  };

  const chooser = isT
    ? `<select id="asg">${as.map((a, i) => `<option value="${i}">${esc(a.class)} – ${esc(a.section)} · ${esc(a.subject)} (${a.students})</option>`).join('')}</select>`
    : `<select name="class_id"><option value="">— Class —</option>${opts('classes').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
       <select name="section_id"><option value="">— Section —</option></select>`;

  return `<div class="row"><h2>Print attendance</h2></div>
  <div class="card" id="pbox">
    <div class="row" style="margin:0 0 16px">${chooser}</div>
    <h3>Attendance Sheet <small style="color:var(--mut)">(blank, 10 empty date columns, for hard-copy marking)</small></h3>
    <div class="row" style="margin:0 0 20px"><button class="pri" data-pr="sheet-print">Print Attendance Sheet</button><button data-pr="sheet-excel">Download Excel</button></div>
    <h3>Attendance Record <small style="color:var(--mut)">(filled from the system, only days attendance was marked)</small></h3>
    <div class="row" style="margin:0 0 10px"><span style="color:var(--mut);font-size:13px">From</span><input type="date" id="rf" value="${today().slice(0, 8)}01" max="${today()}"><span style="color:var(--mut);font-size:13px">To</span><input type="date" id="rt" value="${today()}" max="${today()}"></div>
    <div class="row" style="margin:0"><button class="pri" data-pr="record-print">Print Attendance Record</button><button data-pr="record-excel">Download Excel</button></div>
  </div>`;
}

/* ═════════════════════════ FEES & FINES ═════════════════════════ */
const feeStatus = r => r.balance <= 0 ? 'Paid' : r.paid > 0 ? 'Partial' : 'Unpaid';
const feeStatusHtml = r => { const s = feeStatus(r); return `<span class="${s === 'Paid' ? 'Present' : s === 'Partial' ? 'Late' : 'Absent'}">${s}</span>`; };
const kindPill = k => `<span class="pill ${k === 'Fine' ? 'High' : ''}">${esc(k)}</span>`;

function receiptHtml(r, p) {
  return `<!doctype html><html><head><meta charset="utf-8"><title>Fee receipt</title><style>
    @page{size:A5 landscape;margin:10mm}
    body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0}
    .box{border:2px solid #000;padding:14px 18px}
    h1{text-align:center;font-size:18px;margin:0}h2{text-align:center;font-size:13px;letter-spacing:2px;margin:4px 0 12px}
    .r{display:flex;justify-content:space-between;font-size:13px;margin:6px 0}
    table{width:100%;border-collapse:collapse;margin:10px 0;font-size:13px}
    th,td{border:1px solid #000;padding:6px 8px;text-align:left}th{background:#e6e6e6}
    .sig{display:flex;justify-content:space-between;margin-top:34px;font-size:12px}
  </style></head><body><div class="box">
    <h1>${esc(COLLEGE)}</h1><h2>FEE RECEIPT</h2>
    <div class="r"><span>Receipt No: <b>RCP-${esc(p.id)}</b></span><span>Date: <b>${esc(fmtD(p.paid_at))}</b></span></div>
    <div class="r"><span>Student: <b>${esc(r.student)}</b></span><span>Roll No: <b>${esc(r.roll_no)}</b></span><span>Class: <b>${esc(r.class)} – ${esc(r.section)}</b></span></div>
    <table><thead><tr><th>Description</th><th>Type</th><th>Method</th><th>Amount received</th></tr></thead>
    <tbody><tr><td>${esc(r.title)}</td><td>${esc(r.kind)}</td><td>${esc(p.method || '')}</td><td><b>${esc(rs(p.amount))}</b></td></tr></tbody></table>
    <div class="r"><span>Total: ${esc(rs(r.amount))}</span><span>Paid so far: ${esc(rs(r.paid))}</span><span>Balance: ${esc(rs(r.balance))}</span></div>
    <div class="sig"><span>Received by: ${esc(p.receiver || '')}</span><span>Signature / Stamp: ____________________</span></div>
  </div></body></html>`;
}

async function histDlg(r) {
  const p = await api('/fees/' + r.id + '/payments');
  const d = showDlg(`<h3>${esc(r.title)} — ${esc(r.student)}</h3>
    <p>${kindPill(r.kind)} Amount <b>${rs(r.amount)}</b> · Paid <b>${rs(r.paid)}</b> · Balance <b>${rs(r.balance)}</b>${r.note ? '<br><small style="color:var(--mut)">' + esc(r.note) + '</small>' : ''}</p>
    ${p.length ? `<div class="tw"><table><thead><tr><th>Date</th><th>Amount</th><th>Method</th><th>Received by</th><th></th></tr></thead><tbody>${p.map((x, i) =>
      `<tr><td data-label="Date">${esc(fmtD(x.paid_at))}</td><td data-label="Amount">${esc(rs(x.amount))}</td><td data-label="Method">${esc(x.method || '')}</td><td data-label="Received by">${esc(x.receiver || '')}</td>
      <td class="act" data-label=""><button type="button" class="sm" data-rc="${i}">Print receipt</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="empty">No payments received yet.</p>'}
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="cancel">Close</button></div>`);
  $('.cancel', d).onclick = () => d.close();
  $$('[data-rc]', d).forEach(b => b.onclick = () => printDoc(receiptHtml(r, p[+b.dataset.rc])));
}

async function feesPage() {
  const staff = await api('/fees/students');
  S.ff = S.ff || { class_id: '', section_id: '', kind: '', status: '', q: '' };
  let rows = [];

  const filtered = () => {
    const t = (S.ff.q || '').toLowerCase().trim();
    return rows.filter(r => !t || (r.student + ' ' + r.roll_no + ' ' + r.title).toLowerCase().includes(t));
  };
  const cols = [
    { h: 'Date', v: r => day10(r.created_at) },
    { h: 'Student', v: r => r.student },
    { h: 'Roll', v: r => r.roll_no },
    { h: 'Class', v: r => r.class + ' – ' + r.section },
    { h: 'Type', html: 1, v: r => kindPill(r.kind) },
    { h: 'Title', v: r => r.title, wrap: 1 },
    { h: 'Amount', v: r => r.amount },
    { h: 'Paid', v: r => r.paid },
    { h: 'Balance', v: r => r.balance },
    { h: 'Due', v: r => r.due_date || '' },
    { h: 'Status', html: 1, v: r => feeStatusHtml(r) },
    { h: 'Added by', v: r => r.by_name || '' }
  ];
  const actions = Object.assign(
    r => `${r.balance > 0 ? `<button class="sm pri" data-act="pay" data-id="${r.id}">Receive</button> ` : ''}<button class="sm" data-act="h" data-id="${r.id}">History</button>
      <button class="sm" data-act="e" data-id="${r.id}">Edit</button>${r.paid === 0 ? ` <button class="sm danger" data-act="d" data-id="${r.id}">Delete</button>` : ''}`,
    {
      handle: (a, id, r) => {
        if (a === 'pay') return form(`Receive payment · ${r.student} · ${r.title}`,
          [['amount', `Amount (Rs) — balance ${rs(r.balance)}`, 'number'], ['paid_at', 'Date', 'date'],
            ['method', 'Method', 'select', { opts: pairs(['Cash', 'Bank deposit', 'Online', 'Cheque']), noblank: 1 }], ['note', 'Note (optional)']],
          { amount: r.balance, paid_at: today(), method: 'Cash' }, v => api(`/fees/${r.id}/pay`, 'POST', v));
        if (a === 'h') return go(() => histDlg(r));
        if (a === 'e') return form(`Edit · ${r.student}`,
          [['title', 'Title'], ['amount', 'Amount (Rs)', 'number'], ['due_date', 'Due date (optional)', 'date'], ['note', 'Note (optional)', 'textarea']],
          r, v => api(`/fees/${r.id}`, 'PUT', v));
        if (a === 'd') {
          if (!confirm(`Delete "${r.title}" for ${r.student}?`)) return;
          return go(async () => { await api(`/fees/${r.id}`, 'DELETE'); toast('Deleted'); route(); });
        }
      }
    });

  const addFee = bulk => {
    const fs = [['class_id', 'Class', 'select', { opts: opts('classes') }],
      ['section_id', bulk ? 'Section (blank = whole class)' : 'Section', 'select', { opts: [] }]];
    if (!bulk) fs.push(['student_id', 'Student', 'select', { opts: [] }]);
    fs.push(['kind', 'Type', 'select', { opts: pairs(['Fee', 'Fine']), noblank: 1 }], ['title', 'Title (e.g. Tuition fee – March)'], ['amount', 'Amount (Rs)', 'number'],
      ['due_date', 'Due date (optional)', 'date'], ['note', 'Note (optional)', 'textarea']);
    const f = form(bulk ? 'Add fee / fine to a whole class or section' : 'Add fee / fine for a student', fs, { kind: 'Fee' }, v => {
      if (bulk && !confirm('This will be added for EVERY active student in the selection. Continue?')) throw new Error('Cancelled — nothing was added.');
      return api(bulk ? '/fees/bulk' : '/fees', 'POST', v);
    });
    linkClassSection(f);
    if (!bulk) {
      const c = $('[name=class_id]', f), s = $('[name=section_id]', f), st = $('[name=student_id]', f);
      const fill = () => {
        const l = !c.value ? [] : staff.filter(x => String(x.class_id) === c.value && (!s.value || String(x.section_id) === s.value));
        st.innerHTML = '<option value="">— Select —</option>' + l.map(x => `<option value="${x.id}">${esc(x.roll_no)} – ${esc(x.name)}</option>`).join('');
      };
      c.addEventListener('change', fill);
      s.addEventListener('change', fill);
      fill();
    }
  };

  AFTER.fn = () => {
    const flt = $('#flt');
    $('[name=class_id]', flt).value = S.ff.class_id || '';
    flt._vals = { section_id: S.ff.section_id };
    linkClassSection(flt);
    ['kind', 'status', 'q'].forEach(k => { $('[name=' + k + ']', flt).value = S.ff[k] || ''; });

    const render = () => {
      const v = filtered();
      const sum = v.reduce((a, r) => ({ a: a.a + r.amount, p: a.p + r.paid, b: a.b + r.balance }), { a: 0, p: 0, b: 0 });
      const stc = { Paid: 0, Partial: 0, Unpaid: 0 };
      v.forEach(r => { stc[feeStatus(r)]++; });
      $('#res').innerHTML = (v.length ? `<div class="g2">
        ${chartCard('Collection', sum.a ? donut([{ label: 'Collected', value: sum.p, c: 'var(--ok)' }, { label: 'Outstanding', value: sum.b, c: 'var(--bad)' }], { center: Math.round(100 * sum.p / sum.a) + '%', sub: 'collected', money: 1 }) : noData('Nothing to show.'), 'Current filter')}
        ${chartCard('Records by status', donut([{ label: 'Paid', value: stc.Paid, c: 'var(--ok)' }, { label: 'Partial', value: stc.Partial, c: 'var(--gold)' }, { label: 'Unpaid', value: stc.Unpaid, c: 'var(--bad)' }], { center: v.length, sub: 'records' }), 'Current filter')}</div>` : '') + `<div class="card"><p style="margin:0 0 10px"><b>${v.length}</b> records · Amount <b>${rs(sum.a)}</b> · Paid <b class="Present">${rs(sum.p)}</b> · Balance <b class="Absent">${rs(sum.b)}</b></p>${table(v, cols, { actions })}</div>`;
    };
    const load = () => go(async () => {
      $$('[name]', flt).forEach(x => { S.ff[x.name] = x.value; });
      const p = new URLSearchParams();
      ['class_id', 'section_id', 'kind', 'status'].forEach(k => { if (S.ff[k]) p.set(k, S.ff[k]); });
      rows = await api('/fees?' + p);
      render();
    });
    $('#go').onclick = load;
    $('[name=q]', flt).oninput = e => { S.ff.q = e.target.value; render(); };
    $('#add').onclick = () => addFee(false);
    $('#bulk').onclick = () => addFee(true);
    $('#xl').onclick = () => go(async () => {
      const v = filtered();
      if (!v.length) throw new Error('Nothing to export. Load records first.');
      exportXlsx('fee-records.xlsx', 'Fees', [[COLLEGE], ['FEE & FINE RECORDS'], [], feeHead, ...v.map(feeLine)]);
    });
    $('#pr').onclick = () => go(async () => {
      const v = filtered();
      if (!v.length) throw new Error('Nothing to print. Load records first.');
      printTable('FEE & FINE RECORDS', [`Records: ${v.length} · Balance: ${rs(v.reduce((a, r) => a + r.balance, 0))}`], feeHead, v.map(feeLine));
    });
    load();
  };
  const feeHead = ['Sr', 'Date', 'Student', 'Roll', 'Class', 'Type', 'Title', 'Amount', 'Paid', 'Balance', 'Due', 'Status', 'Added by'];
  const feeLine = (r, i) => [i + 1, day10(r.created_at), r.student, r.roll_no, r.class + ' – ' + r.section, r.kind, r.title, r.amount, r.paid, r.balance, r.due_date || '', feeStatus(r), r.by_name || ''];

  return `<div class="row"><h2>Fees &amp; fines</h2><button class="pri" id="add">+ Fee / Fine</button><button id="bulk">Bulk for class</button><button id="xl">Excel</button><button id="pr">Print</button></div>
  <div class="card" id="flt"><div class="row" style="margin:0">
    <select name="class_id"><option value="">All classes</option>${opts('classes').map(([i, n]) => `<option value="${i}">${esc(n)}</option>`).join('')}</select>
    <select name="section_id"><option value="">All sections</option></select>
    <select name="kind"><option value="">Fee &amp; Fine</option><option value="Fee">Fees only</option><option value="Fine">Fines only</option></select>
    <select name="status"><option value="">All status</option><option value="open">Outstanding</option><option value="paid">Paid</option></select>
    <input name="q" placeholder="Search name / roll / title" style="min-width:180px">
    <button class="pri" id="go">Load</button></div></div><div id="res"></div>`;
}

/* ───────────── teacher: fines (class incharge) ───────────── */
async function finesPage() {
  const [inc, studs, fines] = await Promise.all([api('/incharge'), api('/incharge/students'), api('/fines')]);
  if (!inc.length) return `<div class="row"><h2>Fines</h2></div><div class="card empty">You are not assigned as a class incharge yet. Please ask the administrator.</div>`;

  AFTER.fn = () => {
    $('#add').onclick = () => {
      const f = form('Impose a fine', [
        ['sec', 'Class / section', 'select', { opts: inc.map(i => [i.class_id + '-' + i.section_id, i.class + ' – ' + i.section]), noblank: 1 }],
        ['student_id', 'Student', 'select', { opts: [] }],
        ['title', 'Fine for (e.g. Late arrival, Uniform)'],
        ['amount', 'Amount (Rs)', 'number'],
        ['note', 'Remarks (optional)', 'textarea']
      ], {}, v => api('/fines', 'POST', { student_id: v.student_id, title: v.title, amount: v.amount, note: v.note }));
      const sec = $('[name=sec]', f), st = $('[name=student_id]', f);
      const fill = () => {
        const [c, s] = sec.value.split('-');
        st.innerHTML = '<option value="">— Select —</option>' + studs.filter(x => String(x.class_id) === c && String(x.section_id) === s)
          .map(x => `<option value="${x.id}">${esc(x.roll_no)} – ${esc(x.name)}</option>`).join('');
      };
      sec.addEventListener('change', fill);
      fill();
    };
  };

  const t = table(fines, [
    { h: 'Date', v: r => day10(r.created_at) }, { h: 'Student', v: r => r.student }, { h: 'Roll', v: r => r.roll_no }, { h: 'Class', v: r => r.class + ' – ' + r.section },
    { h: 'Fine for', v: r => r.title, wrap: 1 }, { h: 'Amount', v: r => r.amount }, { h: 'Paid', v: r => r.paid }, { h: 'Balance', v: r => r.balance },
    { h: 'Status', html: 1, v: r => feeStatusHtml(r) }, { h: 'Imposed by', v: r => r.by_name || '' }
  ], {
    actions: Object.assign(r => r.paid === 0 && r.created_by === S.me.id ? `<button class="sm danger" data-act="d" data-id="${r.id}">Remove</button>` : '', {
      handle: (a, id, r) => {
        if (!confirm(`Remove the fine "${r.title}" for ${r.student}?`)) return;
        go(async () => { await api('/fines/' + id, 'DELETE'); toast('Removed'); route(); });
      }
    })
  });
  return `<div class="row"><h2>Fines</h2><button class="pri" id="add">+ Impose fine</button></div>
    <p style="color:var(--mut);margin:-4px 0 14px">You are class incharge of: <b>${inc.map(i => esc(i.class) + ' – ' + esc(i.section)).join(', ')}</b>. The student is notified and the fee office collects the fine.</p>
    <div class="card">${t}</div>`;
}

/* ───────────── student: my fees ───────────── */
async function myFeesPage() {
  const d = await api('/my/fees');
  const out = d.charges.reduce((a, c) => a + Math.max(0, c.balance), 0), paid = d.charges.reduce((a, c) => a + c.paid, 0);
  const t = table(d.charges, [
    { h: 'Type', html: 1, v: r => kindPill(r.kind) }, { h: 'Title', v: r => r.title, wrap: 1 }, { h: 'Amount', v: r => r.amount }, { h: 'Paid', v: r => r.paid },
    { h: 'Balance', v: r => r.balance }, { h: 'Due', v: r => r.due_date || '' }, { h: 'Status', html: 1, v: r => feeStatusHtml(r) }, { h: 'Added', v: r => day10(r.created_at) }
  ]);
  const p = table(d.payments, [{ h: 'Date', v: r => r.paid_at }, { h: 'For', v: r => r.title, wrap: 1 }, { h: 'Amount', v: r => r.amount }, { h: 'Method', v: r => r.method || '' }]);
  return `<div class="row"><h2>My fees</h2></div>
    <div class="grid">${statCards([['Outstanding', rs(out), ''], ['Total paid', rs(paid), '']])}</div>
    <div class="g2">${chartCard('Paid vs outstanding', (out + paid) ? donut([{ label: 'Paid', value: paid, c: 'var(--ok)' }, { label: 'Outstanding', value: out, c: 'var(--bad)' }], { center: Math.round(100 * paid / (out + paid)) + '%', sub: 'paid', money: 1 }) : noData('No fees or fines.'))}
    ${chartCard('Fees vs fines', hbars(['Fee', 'Fine'].map(k => { const c = d.charges.filter(x => x.kind === k), t = c.reduce((a, x) => a + x.amount, 0), p = c.reduce((a, x) => a + x.paid, 0); return { label: k === 'Fine' ? 'Fines' : 'Fees', value: t ? Math.round(1000 * p / t) / 10 : 0, txt: rs(p) + ' / ' + rs(t), c: k === 'Fine' ? 'var(--gold)' : 'var(--btn2)' }; }), { max: 100 }), 'paid of total')}</div>
    <div class="card"><h3>Fees &amp; fines</h3>${t}</div>
    <div class="card"><h3>Payments received</h3>${p}</div>`;
}

/* ═════════════════════════ FORMS (admission / custom) ═════════════════════════ */
const FT = [['text', 'Short text'], ['textarea', 'Long text'], ['number', 'Number'], ['date', 'Date'], ['select', 'Dropdown (choices)'], ['cnic', 'CNIC / B-Form'], ['phone', 'Phone number'], ['email', 'Email']];
const PRESETS = [
  ['student_name', 'Student Name', 'text', 1],
  ['father_name', "Father's Name", 'text', 1],
  ['cnic', 'CNIC / B-Form No', 'cnic', 1],
  ['dob', 'Date of Birth', 'date', 1],
  ['board_reg', 'Board Registration No', 'text', 0],
  ['roll_no', 'College Roll No', 'text', 0],
  ['matric_roll', 'Matric Roll No', 'text', 0],
  ['matric_marks', 'Matric Marks Obtained', 'number', 0],
  ['phone', 'Student Mobile No', 'phone', 0],
  ['guardian_phone', 'Guardian Contact No', 'phone', 1],
  ['email', 'Email Address', 'email', 0],
  ['address', 'Residential Address', 'textarea', 1],
  ['group', 'Subject Group', 'select', 1, ['Pre-Medical', 'Pre-Engineering', 'ICS', 'Commerce', 'Arts']]
];

function openBuilder(fm) {
  const edit = !!(fm && fm.id), locked = edit && fm.responses > 0, sent = edit && fm.status !== 'Draft';
  let n = 0;
  const nid = () => 'q' + Date.now().toString(36) + (++n);
  const fields = ((fm && fm.fields) || []).map(f => ({ ...f, options: (f.options || []).join(', ') }));
  const row = (f, i) => `<div class="fb-row" data-i="${i}">
    <span class="fb-n">${i + 1}</span>
    <input data-k="label" value="${esc(f.label)}" placeholder="Field title">
    <select data-k="type">${FT.map(([k, l]) => `<option value="${k}"${f.type === k ? ' selected' : ''}>${l}</option>`).join('')}</select>
    <label class="fb-r"><input type="checkbox" data-k="required"${f.required ? ' checked' : ''}> Required</label>
    <span class="fb-ops"><button type="button" class="sm" data-m="up" title="Move up">↑</button><button type="button" class="sm" data-m="dn" title="Move down">↓</button><button type="button" class="sm danger" data-m="rm" title="Remove">✕</button></span>
    ${f.type === 'select' ? `<input class="fb-o" data-k="options" value="${esc(f.options)}" placeholder="Choices separated by comma, e.g. Pre-Medical, ICS, Commerce">` : ''}
  </div>`;

  const d = showDlg(`<form novalidate><h3>${edit ? 'Edit form' : 'Create form'}</h3>
    <div><label>Form title</label><input name="title" value="${esc(fm ? fm.title : '')}" placeholder="e.g. Board Admission Form 2026"></div>
    <div><label>Instructions / description (optional)</label><textarea name="description" rows="3">${esc(fm ? fm.description || '' : '')}</textarea></div>
    <div class="two"><div><label>Send to class</label><select name="class_id"${sent ? ' disabled' : ''}><option value="">— Select —</option>${opts('classes').map(([i, nme]) => `<option value="${i}"${fm && String(fm.class_id) === String(i) ? ' selected' : ''}>${esc(nme)}</option>`).join('')}</select></div>
    <div><label>Section</label><select name="section_id"${sent ? ' disabled' : ''}><option value="">All sections</option></select></div></div>
    <div><label>Last date to fill (optional)</label><input type="date" name="deadline" value="${esc(fm ? fm.deadline || '' : '')}"></div>
    <h4>Form fields</h4>
    ${locked ? '<p class="warn">Students have already submitted this form, so its fields are locked. Create a new form for different fields.</p>' : ''}
    <div id="fbBox"></div>
    ${locked ? '' : `<select id="fbAdd"><option value="">+ Add a field…</option>${PRESETS.map(p => `<option value="${p[0]}">${esc(p[1])}</option>`).join('')}<option value="custom">Custom field (your own title)</option></select>`}
    <div class="err" role="alert"></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="cancel">Cancel</button>
      <button type="submit" id="saveD">${sent ? 'Save changes' : 'Save as draft'}</button>${sent ? '' : '<button type="button" class="pri" id="saveP">Save &amp; send to students</button>'}</div></form>`, 'wide');

  const f = $('form', d), box = $('#fbBox', d), err = $('.err', d);
  f._vals = { section_id: fm && fm.section_id };
  linkClassSection(f);
  const draw = () => {
    box.innerHTML = fields.map(row).join('') || '<p style="color:var(--mut)">No fields yet. Add fields from the list below.</p>';
  };
  draw();
  if (locked) { box.style.pointerEvents = 'none'; box.style.opacity = '.6'; }

  const upd = e => {
    const r = e.target.closest('.fb-row'), k = e.target.dataset.k;
    if (!r || !k) return;
    fields[+r.dataset.i][k] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    if (k === 'type' && e.type === 'change') draw();
  };
  box.addEventListener('input', upd);
  box.addEventListener('change', upd);
  box.addEventListener('click', e => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const i = +b.closest('.fb-row').dataset.i, m = b.dataset.m;
    if (m === 'rm') fields.splice(i, 1);
    else {
      const j = m === 'up' ? i - 1 : i + 1;
      if (j < 0 || j >= fields.length) return;
      [fields[i], fields[j]] = [fields[j], fields[i]];
    }
    draw();
  });
  const add = $('#fbAdd', d);
  if (add) add.onchange = e => {
    const v = e.target.value;
    e.target.value = '';
    if (!v) return;
    if (v === 'custom') fields.push({ id: nid(), key: null, label: '', type: 'text', required: false, options: '' });
    else {
      const p = PRESETS.find(x => x[0] === v);
      fields.push({ id: nid(), key: p[0], label: p[1], type: p[2], required: !!p[3], options: (p[4] || []).join(', ') });
    }
    draw();
    box.lastElementChild && box.lastElementChild.scrollIntoView({ block: 'nearest' });
  };

  $('.cancel', d).onclick = () => d.close();
  const save = async publish => {
    err.textContent = '';
    const btns = $$('button', d);
    btns.forEach(b => { b.disabled = true; });
    try {
      const body = {
        title: $('[name=title]', f).value, description: $('[name=description]', f).value,
        class_id: $('[name=class_id]', f).value, section_id: $('[name=section_id]', f).value, deadline: $('[name=deadline]', f).value,
        fields: fields.map(({ id, key, label, type, required, options }) => ({ id, key, label, type, required, options }))
      };
      const r = edit ? await api('/forms/' + fm.id, 'PUT', body) : await api('/forms', 'POST', body);
      if (publish) {
        const id = edit ? fm.id : r.id;
        const pr = await api(`/forms/${id}/publish`, 'POST');
        toast(`Form sent to ${pr.sent} students`);
      } else toast('Saved');
      d.close();
      route();
    } catch (x) { err.textContent = x.message; }
    finally { btns.forEach(b => { b.disabled = false; }); }
  };
  f.onsubmit = e => { e.preventDefault(); save(false); };
  const sp = $('#saveP', d);
  if (sp) sp.onclick = () => save(true);
}

async function formsAdmin() {
  const rows = await api('/forms');
  const pill = s => `<span class="pill ${s === 'Published' ? '' : s === 'Closed' ? 'Urgent' : 'High'}">${s === 'Published' ? 'Sent' : s}</span>`;
  AFTER.fn = () => { $('#add').onclick = () => openBuilder(null); };
  const t = table(rows, [
    { h: 'Form', v: r => r.title, wrap: 1 },
    { h: 'Class', v: r => r.class + (r.section ? ' – ' + r.section : ' (all sections)') },
    { h: 'Status', html: 1, v: r => pill(r.status) },
    { h: 'Last date', v: r => r.deadline || '—' },
    { h: 'Submitted', v: r => `${r.responses} / ${r.targets}` },
    { h: 'Fields', v: r => r.fields.length }
  ], {
    actions: Object.assign(r => `<button class="sm" data-act="r" data-id="${r.id}">Responses</button> <button class="sm" data-act="e" data-id="${r.id}">Edit</button>
      ${r.status === 'Draft' ? `<button class="sm pri" data-act="s" data-id="${r.id}">Send</button>` : r.status === 'Published' ? `<button class="sm" data-act="c" data-id="${r.id}">Close</button>` : `<button class="sm" data-act="o" data-id="${r.id}">Reopen</button>`}
      <button class="sm danger" data-act="d" data-id="${r.id}">Delete</button>`, {
      handle: (a, id, r) => {
        if (a === 'r') { location.hash = '#/form-responses?id=' + id; return; }
        if (a === 'e') return openBuilder(r);
        if (a === 's' || a === 'o') {
          if (!confirm(a === 's' ? `Send "${r.title}" to ${r.targets} students now? They will get a popup and a notification.` : 'Reopen this form so students can fill it again?')) return;
          return go(async () => { const x = await api(`/forms/${id}/publish`, 'POST'); toast(a === 's' ? `Sent to ${x.sent} students` : 'Reopened'); route(); });
        }
        if (a === 'c') return go(async () => { await api(`/forms/${id}/close`, 'POST'); toast('Form closed'); route(); });
        if (a === 'd') {
          if (!confirm(`Delete "${r.title}" and all ${r.responses} submitted response(s)? This cannot be undone.`)) return;
          return go(async () => { await api('/forms/' + id, 'DELETE'); toast('Deleted'); route(); });
        }
      }
    })
  });
  return `<div class="row"><h2>Admission forms</h2><button class="pri" id="add">+ Create form</button></div>
    <p style="color:var(--mut);margin:-4px 0 14px">Build a form (name, father name, CNIC, date of birth, board registration no and more), send it to a class, and collect the answers here. Download as Excel or print / save as PDF.</p>
    <div class="card">${t}</div>`;
}

function studentFormHtml(F, r) {
  const rowsH = F.fields.map((f, i) => `<tr><td class="q">${i + 1}. ${esc(f.label)}</td><td>${esc(r.data ? r.data[f.id] ?? '' : '')}</td></tr>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><title>${esc(F.title)}</title><style>
    @page{size:A4 portrait;margin:14mm}
    body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0}
    .box{border:2px solid #000;padding:16px 20px}
    h1{text-align:center;font-size:20px;margin:0}h2{text-align:center;font-size:15px;margin:6px 0 2px;letter-spacing:1px}
    .sub{text-align:center;font-size:12px;margin-bottom:12px}
    .meta{display:flex;justify-content:space-between;font-size:12.5px;font-weight:bold;margin:4px 0}
    table{width:100%;border-collapse:collapse;margin-top:12px;font-size:13px}
    td{border:1px solid #000;padding:8px 10px;vertical-align:top;min-height:26px}
    td.q{width:42%;background:#f0f0f0;font-weight:bold}
    .sig{display:flex;justify-content:space-between;margin-top:50px;font-size:12.5px}
  </style></head><body><div class="box">
    <h1>${esc(COLLEGE)}</h1><h2>${esc(F.title.toUpperCase())}</h2>
    <div class="sub">${esc(F.description || '')}</div>
    <div class="meta"><span>Student: ${esc(r.name)}</span><span>Roll No: ${esc(r.roll_no)}</span><span>Class: ${esc(r.class)} – ${esc(r.section)}</span></div>
    <div class="meta"><span>Submitted: ${esc(r.submitted_at || '')}</span><span>Printed: ${esc(fmtD(today()))}</span></div>
    <table><tbody>${rowsH}</tbody></table>
    <div class="sig"><span>Student signature: ____________________</span><span>Parent / guardian: ____________________</span><span>Principal: ____________________</span></div>
  </div></body></html>`;
}

async function formResponses() {
  const id = new URLSearchParams(location.hash.split('?')[1] || '').get('id');
  if (!id) return `<div class="card empty">No form selected. <a href="#/forms">Back to forms</a></div>`;
  const d = await api('/forms/' + encodeURIComponent(id) + '/responses'), F = d.form, R = d.rows;
  const val = (r, f) => r.data ? String(r.data[f.id] ?? '') : '';
  const head = ['Roll No', 'Student', 'Class / Section', 'Status', ...F.fields.map(f => f.label), 'Submitted at'];
  const line = r => [r.roll_no, r.name, r.class + ' – ' + r.section, r.data ? 'Submitted' : 'Pending', ...F.fields.map(f => val(r, f)), r.submitted_at || ''];
  let fl = 'all';
  const view = () => R.filter(r => fl === 'all' || (fl === 'sub' ? r.data : !r.data));
  const sub = R.filter(r => r.data).length;
  const info = `Class: ${F.class}${F.section ? ' – ' + F.section : ' (all sections)'}`;

  const cols = [
    { h: 'Roll', v: r => r.roll_no }, { h: 'Student', v: r => r.name }, { h: 'Class', v: r => r.class + ' – ' + r.section },
    { h: 'Status', html: 1, v: r => r.data ? '<span class="ok">Submitted</span>' : '<span class="err">Pending</span>' },
    ...F.fields.map(f => ({ h: f.label, v: r => val(r, f), wrap: 1 })),
    { h: 'Submitted at', v: r => r.submitted_at || '' }
  ];
  const actions = Object.assign(r => r.data ? `<button class="sm" data-act="p" data-id="${r.id}">Print form</button> <button class="sm danger" data-act="d" data-id="${r.id}">Delete</button>` : '', {
    handle: (a, sid, r) => {
      if (a === 'p') return printDoc(studentFormHtml(F, r));
      if (a === 'd') {
        if (!confirm(`Delete ${r.name}'s response? The student will be able to fill the form again.`)) return;
        go(async () => { await api(`/forms/${id}/responses/${sid}`, 'DELETE'); toast('Deleted'); route(); });
      }
    }
  });

  AFTER.fn = () => {
    const render = () => { $('#res').innerHTML = `<div class="card">${table(view(), cols, { actions })}</div>`; };
    $('#fl').onchange = e => { fl = e.target.value; render(); };
    $('#xl').onclick = () => go(async () => {
      exportXlsx(`form_${F.title}`.replace(/[^\w.-]+/g, '_') + '.xlsx', 'Responses', [[COLLEGE], [F.title], [info], [], ['Sr', ...head], ...view().map((r, i) => [i + 1, ...line(r)])]);
    });
    $('#pr').onclick = () => go(async () => {
      printTable(F.title, [info, `${sub} of ${R.length} students submitted`], ['Sr', ...head], view().map((r, i) => [i + 1, ...line(r)]));
    });
    render();
  };
  const bySec = {};
  R.forEach(r => { const k = 'Section ' + r.section; (bySec[k] = bySec[k] || { s: 0, n: 0 }); bySec[k].n++; if (r.data) bySec[k].s++; });
  const charts = `<div class="g2">${chartCard('Submission status', donut([{ label: 'Submitted', value: sub, c: 'var(--ok)' }, { label: 'Pending', value: R.length - sub, c: 'var(--bad)' }], { center: R.length ? Math.round(100 * sub / R.length) + '%' : '—', sub: 'submitted' }))}
    ${chartCard('Submitted by section', hbars(Object.keys(bySec).sort().map(k => ({ label: k, value: Math.round(100 * bySec[k].s / bySec[k].n), txt: bySec[k].s + ' / ' + bySec[k].n })), { max: 100, empty: 'No students.' }))}</div>`;
  return `<div class="row"><h2>${esc(F.title)}</h2><a class="btn" href="#/forms" style="text-decoration:none;padding:8px 14px;border:1px solid var(--line);border-radius:11px;color:var(--ink)">← Back</a></div>
    ${charts}<div class="card"><div class="row" style="margin:0"><span style="flex:1"><b>${esc(info)}</b> · <b class="ok">${sub}</b> of <b>${R.length}</b> submitted${F.deadline ? ' · Last date ' + fmtD(F.deadline) : ''}</span>
      <select id="fl"><option value="all">All students</option><option value="sub">Submitted only</option><option value="pen">Pending only</option></select>
      <button class="pri" id="xl">Download Excel</button><button id="pr">Print / Save as PDF</button></div></div><div id="res"></div>`;
}

/* ───────────── student: forms ───────────── */
function openFill(fm) {
  const ro = !fm.open;
  const prof = S.me.student || {};
  const pre = f => {
    if (fm.data && fm.data[f.id] != null) return fm.data[f.id];
    if (f.key === 'student_name') return S.me.name;
    if (f.key === 'roll_no') return prof.roll_no || '';
    return '';
  };
  const inp = (f, i) => {
    const v = pre(f), dis = ro ? ' disabled' : '', nme = `name="${f.id}" id="q_${f.id}"`;
    if (f.type === 'textarea') return `<textarea ${nme} rows="3"${dis}>${esc(v)}</textarea>`;
    if (f.type === 'select') return `<select ${nme}${dis}><option value="">— Select —</option>${f.options.map(o => `<option${o === v ? ' selected' : ''}>${esc(o)}</option>`).join('')}</select>`;
    const type = { number: 'number', date: 'date', phone: 'tel', email: 'email' }[f.type] || 'text';
    const extra = f.type === 'cnic' ? ' inputmode="numeric" maxlength="15" placeholder="12345-1234567-1"' : f.type === 'phone' ? ' placeholder="03XX-XXXXXXX"' : '';
    return `<input ${nme} type="${type}" value="${esc(v)}"${extra}${dis}>`;
  };
  const d = showDlg(`<form novalidate>
    <div class="fhead"><div class="fh1">${esc(COLLEGE)}</div><h3>${esc(fm.title)}</h3>${fm.description ? `<p style="white-space:pre-wrap;color:var(--ink2)">${esc(fm.description)}</p>` : ''}
    <small style="color:var(--mut)">${fm.deadline ? 'Last date: ' + fmtD(fm.deadline) : ''}${ro ? ' · This form is closed' : ''}</small></div>
    ${fm.fields.map((f, i) => `<div class="ff"><label for="q_${f.id}">${i + 1}. ${esc(f.label)}${f.required ? ' <b class="req">*</b>' : ''}</label>${inp(f, i)}</div>`).join('')}
    <div class="err" role="alert"></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="cancel">${ro ? 'Close' : 'Cancel'}</button>${ro ? '' : `<button type="submit" class="pri">${fm.data ? 'Update form' : 'Submit form'}</button>`}</div></form>`, 'wide');
  $('.cancel', d).onclick = () => d.close();
  const f = $('form', d);
  f.onsubmit = async e => {
    e.preventDefault();
    if (ro) return;
    const err = $('.err', f), btn = $('button.pri', f);
    err.textContent = '';
    const data = {};
    for (const fld of fm.fields) {
      const el = f.querySelector(`[name="${fld.id}"]`), v = el ? el.value.trim() : '';
      if (fld.required && !v) { err.textContent = `"${fld.label}" is required.`; el && el.focus(); return; }
      data[fld.id] = v;
    }
    btn.disabled = true;
    try {
      await api('/my/forms/' + fm.id, 'POST', { data });
      d.close();
      toast('Form submitted successfully');
      route();
    } catch (x) { err.textContent = x.message; }
    finally { btn.disabled = false; }
  };
}

async function myFormsPage() {
  const list = await api('/my/forms');
  AFTER.fn = () => { $$('[data-fill]').forEach(b => b.onclick = () => openFill(list.find(x => x.id === +b.dataset.fill))); };
  return `<div class="row"><h2>Forms</h2></div>` + (list.length ? list.map(f => {
    const st = f.data ? '<span class="pill">Submitted ✓</span>' : f.open ? '<span class="pill High">Pending</span>' : '<span class="pill Urgent">Closed</span>';
    return `<div class="card ${!f.data && f.open ? 'High' : ''}"><h3>${esc(f.title)}</h3>
      <p>${st} <small style="color:var(--mut)">${f.deadline ? 'Last date: ' + fmtD(f.deadline) : 'No last date'}${f.submitted_at ? ' · Submitted ' + esc(f.submitted_at) : ''}</small></p>
      ${f.description ? `<p style="white-space:pre-wrap">${esc(f.description)}</p>` : ''}
      ${f.open || f.data ? `<button class="pri" data-fill="${f.id}">${f.open ? (f.data ? 'Edit / update' : 'Fill form') : 'View my answers'}</button>` : ''}</div>`;
  }).join('') : '<div class="card empty">No forms have been sent to you.</div>');
}

/* ───────────── student popup reminders (fees / fines / forms) ───────────── */
async function showAlerts() {
  if (!S.me || S.me.role !== 'student' || S.alerted) return;
  S.alerted = 1;
  try {
    const a = await api('/my/alerts');
    if (!a.dues.length && !a.forms.length) return;
    let d = $('#alertDlg');
    if (!d) { d = document.createElement('dialog'); d.id = 'alertDlg'; d.className = 'bubble'; document.body.appendChild(d); }
    const total = a.dues.reduce((x, y) => x + y.balance, 0);
    d.innerHTML = `<h3>Reminder</h3>
      ${a.dues.length ? `<div class="bx"><h4>Outstanding fees / fines</h4>${a.dues.map(x => `<div class="bi">${kindPill(x.kind)}<b>${esc(x.title)}</b><span class="amt">${rs(x.balance)}</span>${x.due_date ? `<small>Due ${fmtD(x.due_date)}</small>` : ''}</div>`).join('')}
        <p class="tot">Total due: <b>${rs(total)}</b></p></div>` : ''}
      ${a.forms.length ? `<div class="bx"><h4>Forms to fill</h4>${a.forms.map(x => `<div class="bi"><span class="pill High">Form</span><b>${esc(x.title)}</b>${x.deadline ? `<small>Last date ${fmtD(x.deadline)}</small>` : ''}</div>`).join('')}</div>` : ''}
      <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="c">Close</button>
        ${a.dues.length ? '<button type="button" class="pri" data-to="my-fees">View fees</button>' : ''}${a.forms.length ? '<button type="button" class="pri" data-to="my-forms">Fill forms</button>' : ''}</div>`;
    $('.c', d).onclick = () => d.close();
    $$('[data-to]', d).forEach(b => b.onclick = () => { d.close(); location.hash = '#/' + b.dataset.to; });
    d.showModal();
  } catch { /* reminders are optional */ }
}

/* ───────────── timetable (admin sets it · students and teachers view it · everyone can print) ───────────── */
const TT = { tab: 'class', cls: '', sec: '', tid: '' };
const DAYN = ['', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
let TK = 0;
const ttHue = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) % 360; return h; };
const ttMin = t => +t.slice(0, 2) * 60 + +t.slice(3);
const ttFmt = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
const ttSafe = s => String(s).replace(/[^\w.-]+/g, '_');

function ttCss() {
  if ($('#ttCss')) return;
  const st = document.createElement('style');
  st.id = 'ttCss';
  st.textContent = `
  .ttw{overflow:auto;border:1px solid var(--line);border-radius:14px;background:var(--card);box-shadow:var(--sh);margin-bottom:18px}
  table.tt{width:100%;min-width:760px;border-collapse:separate;border-spacing:0;table-layout:fixed}
  .tt th,.tt td{padding:6px;text-align:center;vertical-align:middle;white-space:normal;border-right:1px solid var(--line);border-bottom:1px solid var(--line);background:var(--card)!important}
  .tt th{background:var(--soft)!important;cursor:default;border-radius:0!important;color:var(--ink2);text-transform:none;letter-spacing:0;font-size:13px;position:sticky;top:0;z-index:2}
  .tt th:last-child,.tt td:last-child{border-right:0}
  .tt tbody tr:last-child td{border-bottom:0}
  .tt .tm{width:132px;text-align:left;background:var(--soft)!important;position:sticky;left:0;z-index:1}
  .tt th.tm{z-index:3}
  .tt td.tm b{display:block}
  .tt td.tm small{display:block;color:var(--mut);font-weight:500}
  .tt th.today{background:color-mix(in srgb,var(--gold) 28%,var(--card))!important;color:var(--ink)}
  .tt td.today{background:color-mix(in srgb,var(--gold) 9%,var(--card))!important}
  .tt td.now{box-shadow:inset 0 0 0 2px var(--gold)}
  .tt tr.brk td:not(.tm){background:repeating-linear-gradient(45deg,color-mix(in srgb,var(--gold) 20%,var(--card)) 0 8px,var(--card) 8px 16px)!important;letter-spacing:.35em;text-transform:uppercase;font-weight:700;color:var(--ink2)}
  .tt .ls{text-align:left;padding:6px 9px;border-radius:9px;border-left:4px solid hsl(var(--h) 55% 45%);background:color-mix(in srgb,hsl(var(--h) 60% 50%) 14%,var(--card))}
  .tt .ls b{display:block;line-height:1.25}
  .tt .ls small{display:block;color:var(--mut);margin-top:1px}
  .tt.ed td{padding:5px}
  .tt.ed select{width:100%;max-width:none;margin:2px 0;padding:5px 6px;font-size:12.5px}
  .tt-gen{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;align-items:end}
  .tt-gen label,.tt-days label{margin:0 0 4px}
  .tt-sl{display:grid;grid-template-columns:30px minmax(120px,1.4fr) 130px 130px auto auto;gap:8px;align-items:center;padding:8px;border:1px solid var(--line);border-radius:12px;background:var(--soft);margin-bottom:8px}
  .tt-sl input{background:var(--card)}
  .tt-sl.brk{background:color-mix(in srgb,var(--gold) 14%,var(--soft))}
  .tt-n{display:grid;place-items:center;width:26px;height:26px;border-radius:50%;background:var(--gold);color:#10202a;font-weight:700;font-size:12px}
  .tt-ck{display:flex!important;gap:6px;align-items:center;margin:0!important;white-space:nowrap;font-weight:500!important}
  .tt-ck input{width:auto}
  .tt-ops{display:flex;gap:4px}
  .tt-days{display:flex;gap:8px;flex-wrap:wrap}
  .tt-days label{display:flex;gap:6px;align-items:center;margin:0;font-weight:500;padding:6px 12px;border:1px solid var(--line);border-radius:99px;background:var(--soft);cursor:pointer}
  .tt-days input{width:auto}
  @media(max-width:800px){
    .ttw table.tt{display:table;width:auto;min-width:100%}
    .ttw .tt thead{display:table-header-group}
    .ttw .tt tbody{display:table-row-group}
    .ttw .tt tr{display:table-row;margin:0;padding:0;border:0;border-radius:0;box-shadow:none;background:none}
    .ttw .tt th,.ttw .tt td{display:table-cell;width:auto;text-align:center;padding:5px;min-width:112px}
    .ttw .tt td.tm,.ttw .tt th.tm{min-width:92px;width:92px;text-align:left}
    .ttw .tt td::before{content:none}
    .tt-sl{grid-template-columns:30px minmax(0,1fr)}
    .tt-sl>*:nth-child(n+3){grid-column:2/-1}
  }`;
  document.head.appendChild(st);
}

/* the weekly grid: time down the side, school days across the top */
function ttView(cfg, entries, mode) {
  const days = cfg.days, now = new Date(), td = now.getDay() || 7, mins = now.getHours() * 60 + now.getMinutes();
  const at = new Map(entries.map(e => [e.day + '-' + e.slot_id, e]));
  const head = `<tr><th class="tm">Time</th>${days.map(d => `<th${d === td ? ' class="today"' : ''}>${DAYN[d]}</th>`).join('')}</tr>`;
  const rows = cfg.slots.map(s => {
    const tm = `<td class="tm"><b>${esc(s.label)}</b><small>${esc(s.start_time)} – ${esc(s.end_time)}</small></td>`;
    if (s.is_break) return `<tr class="brk">${tm}<td colspan="${days.length}">${esc(s.label)}</td></tr>`;
    return `<tr>${tm}${days.map(d => {
      const e = at.get(d + '-' + s.id);
      const c = [d === td ? 'today' : '', d === td && mins >= ttMin(s.start_time) && mins < ttMin(s.end_time) ? 'now' : ''].filter(Boolean).join(' ');
      const sub = e ? (mode === 'teacher' ? `${esc(e.class)} – ${esc(e.section)}` : esc(e.teacher || '')) : '';
      return `<td${c ? ` class="${c}"` : ''}>${e ? `<div class="ls" style="--h:${ttHue(e.subject)}"><b>${esc(e.subject)}</b>${sub ? `<small>${sub}</small>` : ''}</div>` : ''}</td>`;
    }).join('')}</tr>`;
  }).join('');
  return `<div class="ttw"><table class="tt"><thead>${head}</thead><tbody>${rows}</tbody></table></div>`;
}

function ttMeta(kind, d, who) {
  return kind === 'teacher'
    ? { title: 'TEACHER TIMETABLE', lines: [`Teacher: ${who.name}`, `Periods per week: ${d.entries.length}`], file: 'timetable_teacher_' + ttSafe(who.name) }
    : { title: 'CLASS TIMETABLE', lines: [`Class: ${who.class}`, `Section: ${who.section}`, `Lessons per week: ${d.entries.length}`], file: `timetable_class_${ttSafe(who.class)}-${ttSafe(who.section)}` };
}
function ttCell(kind, e) { return e ? (kind === 'teacher' ? [e.subject, `${e.class} ${e.section}`] : [e.subject, e.teacher || '']) : ['', '']; }

function ttPrint(kind, d, who) {
  const m = ttMeta(kind, d, who), at = new Map(d.entries.map(e => [e.day + '-' + e.slot_id, e]));
  const rows = d.slots.map(s => {
    const tm = `<td class="tm"><b>${esc(s.label)}</b><small>${esc(s.start_time)} – ${esc(s.end_time)}</small></td>`;
    if (s.is_break) return `<tr class="brk">${tm}<td colspan="${d.days.length}">${esc(s.label)}</td></tr>`;
    return `<tr class="ls">${tm}${d.days.map(day => {
      const [a, b] = ttCell(kind, at.get(day + '-' + s.id));
      return `<td>${a ? `<b class="s">${esc(a)}</b>` : ''}${b ? `<small class="t">${esc(b)}</small>` : ''}</td>`;
    }).join('')}</tr>`;
  }).join('');
  printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(m.title)}</title><style>
    @page{size:A4 landscape;margin:10mm}
    *{box-sizing:border-box}
    body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    h1{text-align:center;font-size:20px;margin:0 0 2px}
    h2{text-align:center;font-size:14px;letter-spacing:2px;margin:0 0 8px}
    .meta{display:flex;justify-content:center;gap:30px;font-size:13px;font-weight:bold;margin:0 0 10px}
    table{width:100%;border-collapse:collapse;table-layout:fixed}
    thead{display:table-header-group}
    th,td{border:1px solid #000;text-align:center;padding:5px 4px;vertical-align:middle;font-size:12px}
    th{background:#e6e6e6;font-size:12.5px}
    th.tm,td.tm{width:27mm;text-align:left}
    td.tm{background:#f2f2f2}
    td.tm b{display:block}
    td.tm small{font-size:10px}
    tr.ls td{height:14mm}
    tr.brk td{background:#ececec;letter-spacing:6px;font-weight:bold;text-transform:uppercase;padding:4px}
    td b.s{display:block;font-size:13px}
    td small.t{display:block;font-size:10.5px;margin-top:2px}
    tr{page-break-inside:avoid}
    .foot{display:flex;justify-content:space-between;font-size:11px;margin-top:14px}
  </style></head><body>
    <h1>${esc(COLLEGE)}</h1><h2>${esc(m.title)}</h2>
    <div class="meta">${m.lines.map(l => `<span>${esc(l)}</span>`).join('')}</div>
    <table><thead><tr><th class="tm">Time</th>${d.days.map(day => `<th>${DAYN[day]}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table>
    <div class="foot"><span>Printed: ${esc(fmtD(today()))}</span><span>Principal signature: ____________________</span></div>
  </body></html>`);
}

function ttXlsx(kind, d, who) {
  const m = ttMeta(kind, d, who), at = new Map(d.entries.map(e => [e.day + '-' + e.slot_id, e]));
  const aoa = [[COLLEGE], [m.title], [m.lines.join('   ')], [], ['Time', ...d.days.map(x => DAYN[x])]];
  d.slots.forEach(s => aoa.push([`${s.label} (${s.start_time}-${s.end_time})`, ...d.days.map(day => {
    if (s.is_break) return 'BREAK';
    const [a, b] = ttCell(kind, at.get(day + '-' + s.id));
    return b ? `${a} - ${b}` : a;
  })]));
  exportXlsx(m.file + '.xlsx', 'Timetable', aoa);
}

/* shows one finished timetable (read-only) with Print / Excel buttons; o.head = card above, o.extra = extra buttons, o.on = handler for them */
function ttShow(box, kind, d, o = {}) {
  box.innerHTML = `${o.head || ''}<div class="row" style="margin:0 0 14px">${o.extra || ''}<button type="button" data-tt="print">Print timetable</button><button type="button" data-tt="xlsx">Download Excel</button></div>
    ${d.entries.length ? '' : `<p class="hint" style="margin:0 0 12px">${esc(o.empty || 'No lessons have been set yet.')}</p>`}${ttView(d, d.entries, kind)}`;
  box.onclick = e => {
    const b = e.target.closest('[data-tt]');
    if (!b) return;
    if (b.dataset.tt === 'print') ttPrint(kind, d, o.who);
    else if (b.dataset.tt === 'xlsx') go(async () => ttXlsx(kind, d, o.who));
    else if (o.on) o.on(b.dataset.tt);
  };
}

async function timetablePage() {
  ttCss();
  AFTER.fn = () => ttRun();
  return `<div class="row"><h2>Timetable</h2></div><div id="tt"></div>`;
}

async function ttRun() {
  const root = $('#tt'), my = ++TK, role = S.me.role;
  try {
    if (role === 'student') {
      const d = await api('/timetable/class');
      if (my !== TK) return;
      return ttShow(root, 'class', d, { who: d, empty: 'Your class timetable has not been set yet. Please check again later.',
        head: `<div class="card"><h3>Class ${esc(d.class)} – Section ${esc(d.section)}</h3><p class="mut" style="margin:0">Your weekly timetable. Today's column is highlighted, and the lesson running right now has a gold border.</p></div>` });
    }
    if (role === 'teacher') {
      const d = await api('/timetable/teacher');
      if (my !== TK) return;
      return ttShow(root, 'teacher', d, { who: d.teacher, empty: 'No lessons have been given to you yet. The admin sets the timetable.',
        head: `<div class="card"><h3>${esc(d.teacher.name)}</h3><p class="mut" style="margin:0">Your weekly timetable: which class you teach, which subject, and at what time. ${d.entries.length} lesson${d.entries.length === 1 ? '' : 's'} per week.</p></div>` });
    }
    if (role !== 'admin' && TT.tab === 'slots') TT.tab = 'class';
    root.innerHTML = `<div class="tabs" id="ttTabs">${[['class', 'Class timetables'], ['teacher', 'Teacher timetables'], ...(role === 'admin' ? [['slots', 'Periods & breaks (template)']] : [])]
      .map(([k, l]) => `<button type="button" data-tab="${k}"${TT.tab === k ? ' class="pri"' : ''}>${l}</button>`).join('')}</div><div id="ttBox"></div>`;
    $('#ttTabs').onclick = e => { const b = e.target.closest('[data-tab]'); if (b) { TT.tab = b.dataset.tab; ttRun(); } };
    const box = $('#ttBox');
    if (TT.tab === 'teacher') await ttAdminTeacher(box);
    else if (TT.tab === 'slots') await ttAdminSlots(box);
    else await ttAdminClass(box);
  } catch (e) {
    if (my === TK) root.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p></div>`;
  }
}

/* ---- admin: class timetables (view + edit) ---- */
async function ttAdminClass(box) {
  const sum = await api('/timetable/summary'), classes = S.lk.classes;
  if (!classes.length || !S.lk.sections.length) { box.innerHTML = '<div class="card empty">Create classes and sections first, then come back here to set their timetables.</div>'; return; }
  const cnt = (c, s) => (sum.find(x => x.class_id === c && x.section_id === s) || {}).n || 0;
  if (!classes.some(c => String(c.id) === String(TT.cls))) TT.cls = classes[0].id;
  const secs = S.lk.sections.filter(s => String(s.class_id) === String(TT.cls));
  if (!secs.some(s => String(s.id) === String(TT.sec))) TT.sec = secs[0] ? secs[0].id : '';
  box.innerHTML = `<div class="card"><div class="row" style="margin:0" id="ttSel">
      <select id="ttC">${classes.map(c => `<option value="${c.id}"${String(c.id) === String(TT.cls) ? ' selected' : ''}>Class ${esc(c.name)}</option>`).join('')}</select>
      <select id="ttS">${secs.map(s => `<option value="${s.id}"${String(s.id) === String(TT.sec) ? ' selected' : ''}>Section ${esc(s.name)} · ${cnt(+TT.cls, s.id) ? cnt(+TT.cls, s.id) + ' lessons' : 'empty'}</option>`).join('')}</select>
    </div></div><div id="ttBody"></div>`;
  $('#ttSel').onchange = e => {
    if (e.target.id === 'ttC') { TT.cls = e.target.value; TT.sec = ''; ttRun(); }
    else if (e.target.id === 'ttS') { TT.sec = e.target.value; ttClassBody(); }
  };
  if (!secs.length) { $('#ttBody').innerHTML = '<div class="card empty">This class has no sections yet.</div>'; return; }
  await ttClassBody();
}
async function ttClassBody() {
  const my = ++TK, body = $('#ttBody');
  if (!body) return;
  const d = await api(`/timetable/class?class_id=${TT.cls}&section_id=${TT.sec}`);
  if (my !== TK) return;
  ttShow(body, 'class', d, { who: d, extra: S.me.role === 'admin' ? '<button type="button" class="pri" data-tt="edit">Edit timetable</button>' : '', empty: 'No timetable yet for this class. Press "Edit timetable" to set it.',
    on: a => { if (a === 'edit') go(() => ttEditor(body, d)); } });
}
async function ttEditor(box, d) {
  const [teach, busyRows] = await Promise.all([api('/r/teaching'), api(`/timetable/busy?class_id=${d.class_id}&section_id=${d.section_id}`)]);
  const busy = new Map(busyRows.map(b => [b.teacher_id + '|' + b.day + '|' + b.slot_id, b.class + ' ' + b.section]));
  const mine = teach.filter(t => t.class_id === d.class_id && t.section_id === d.section_id);
  const teachers = S.lk.teachers, subjects = S.lk.subjects;
  let cells = new Map(d.entries.filter(e => d.days.includes(e.day)).map(e => [e.day + '-' + e.slot_id, { s: e.subject_id, t: e.teacher_id || '' }]));
  // the teacher assigned to this subject for this class (only when there is exactly one and he is free at that time)
  const auto = (sid, day, slot) => { const c = [...new Set(mine.filter(t => t.subject_id === +sid).map(t => t.teacher_id))].filter(t => !busy.has(t + '|' + day + '|' + slot)); return c.length === 1 ? c[0] : ''; };
  const sel = (day, slot) => {
    const c = cells.get(day + '-' + slot.id) || { s: '', t: '' };
    return `<td data-k="${day}-${slot.id}"><select data-f="s"><option value="">— Subject —</option>${subjects.map(x => `<option value="${x.id}"${x.id === c.s ? ' selected' : ''}>${esc(x.name)}</option>`).join('')}</select>
      <select data-f="t"><option value="">— Teacher —</option>${teachers.map(x => { const b = busy.get(x.id + '|' + day + '|' + slot.id); return `<option value="${x.id}"${x.id === c.t ? ' selected' : ''}${b && x.id !== c.t ? ' disabled' : ''}>${esc(x.name)}${b ? ` (busy: ${esc(b)})` : ''}</option>`; }).join('')}</select></td>`;
  };
  const grid = () => `<div class="ttw"><table class="tt ed"><thead><tr><th class="tm">Time</th>${d.days.map(x => `<th>${DAYN[x]}</th>`).join('')}</tr></thead><tbody>${d.slots.map(s => {
    const tm = `<td class="tm"><b>${esc(s.label)}</b><small>${esc(s.start_time)} – ${esc(s.end_time)}</small></td>`;
    return s.is_break ? `<tr class="brk">${tm}<td colspan="${d.days.length}">${esc(s.label)}</td></tr>` : `<tr>${tm}${d.days.map(x => sel(x, s)).join('')}</tr>`;
  }).join('')}</tbody></table></div>`;
  const others = S.lk.sections.filter(s => s.id !== d.section_id).map(s => ({ id: s.id, class_id: s.class_id, label: `Class ${nm('classes', s.class_id)} – Section ${s.name}` }));
  box.innerHTML = `<div class="card"><h3>Editing: Class ${esc(d.class)} – Section ${esc(d.section)}</h3>
    <p class="mut" style="margin:0 0 10px">Pick the subject for each period; the assigned teacher is filled in automatically. A teacher who is already teaching another class at that time is shown as "busy" and cannot be chosen.</p>
    <div class="row" style="margin:0">
      <button type="button" class="pri" data-ed="save">Save timetable</button><button type="button" data-ed="cancel">Cancel</button><button type="button" class="danger" data-ed="clear">Clear all</button>
      ${others.length ? `<select id="edCp"><option value="">Copy layout from…</option>${others.map(o => `<option value="${o.class_id}|${o.id}">${esc(o.label)}</option>`).join('')}</select>` : ''}
    </div></div><div id="edGrid">${grid()}</div>
    <div class="row"><button type="button" class="pri" data-ed="save">Save timetable</button><button type="button" data-ed="cancel">Cancel</button></div>`;
  const draw = () => { $('#edGrid', box).innerHTML = grid(); };
  box.onchange = e => {
    if (e.target.id === 'edCp') {
      const v = e.target.value;
      e.target.value = '';
      if (!v) return;
      const [c, s] = v.split('|');
      return go(async () => {
        const o = await api(`/timetable/class?class_id=${c}&section_id=${s}`);
        cells = new Map();
        o.entries.filter(x => d.days.includes(x.day)).forEach(x => cells.set(x.day + '-' + x.slot_id, { s: x.subject_id, t: auto(x.subject_id, x.day, x.slot_id) }));
        draw();
        toast(`Copied ${cells.size} lessons. Teachers were filled from the assignments; check them and press Save.`);
      });
    }
    const f = e.target.closest('select[data-f]');
    if (!f) return;
    const td = f.closest('td[data-k]'), key = td.dataset.k, [day, slot] = key.split('-').map(Number), c = cells.get(key) || { s: '', t: '' };
    if (f.dataset.f === 's') {
      c.s = f.value ? +f.value : '';
      const t = td.querySelector('[data-f=t]');
      if (!c.s) { c.t = ''; t.value = ''; }
      else if (!c.t) { const a = auto(c.s, day, slot); if (a) { c.t = a; t.value = String(a); } }
    } else c.t = f.value ? +f.value : '';
    cells.set(key, c);
  };
  box.onclick = e => {
    const b = e.target.closest('[data-ed]');
    if (!b) return;
    if (b.dataset.ed === 'cancel') return ttClassBody();
    if (b.dataset.ed === 'clear') { if (cells.size && confirm('Clear every lesson in this timetable? (It is only saved when you press Save.)')) { cells = new Map(); draw(); } return; }
    go(async () => {
      const entries = [...cells].filter(([, c]) => c.s).map(([k, c]) => { const [day, slot] = k.split('-').map(Number); return { day, slot_id: slot, subject_id: c.s, teacher_id: c.t || null }; });
      await api('/timetable/class', 'PUT', { class_id: d.class_id, section_id: d.section_id, entries });
      toast(`Timetable saved (${entries.length} lessons)`);
      ttRun();
    });
  };
}

/* ---- admin: one teacher's timetable ---- */
async function ttAdminTeacher(box) {
  const ts = S.lk.teachers;
  if (!ts.length) { box.innerHTML = '<div class="card empty">No teachers have been added yet.</div>'; return; }
  if (!ts.some(t => String(t.id) === String(TT.tid))) TT.tid = ts[0].id;
  box.innerHTML = `<div class="card"><div class="row" style="margin:0"><select id="ttT">${ts.map(t => `<option value="${t.id}"${String(t.id) === String(TT.tid) ? ' selected' : ''}>${esc(t.name)}</option>`).join('')}</select></div></div><div id="ttBody"></div>`;
  const load = async () => {
    const my = ++TK, body = $('#ttBody');
    const d = await api('/timetable/teacher?teacher_id=' + TT.tid);
    if (my !== TK) return;
    ttShow(body, 'teacher', d, { who: d.teacher, empty: 'This teacher has no lessons yet. Add them in the Class timetables tab.' });
  };
  $('#ttT').onchange = e => { TT.tid = e.target.value; go(load); };
  await load();
}

/* ---- admin: the template (periods, breaks, times, school days) ---- */
async function ttAdminSlots(box) {
  const cfg = await api('/timetable/config');
  const orig = cfg.slots.map(s => ({ ...s }));
  let L = cfg.slots.map(s => ({ id: s.id, label: s.label, start_time: s.start_time, end_time: s.end_time, is_break: s.is_break ? 1 : 0 }));
  const days = new Set(cfg.days);
  const rows = () => L.map((s, i) => `<div class="tt-sl${s.is_break ? ' brk' : ''}" data-i="${i}"><span class="tt-n">${i + 1}</span>
      <input data-f="label" value="${esc(s.label)}" maxlength="30" aria-label="Name"><input type="time" data-f="start_time" value="${esc(s.start_time)}" aria-label="Start"><input type="time" data-f="end_time" value="${esc(s.end_time)}" aria-label="End">
      <label class="tt-ck"><input type="checkbox" data-f="is_break"${s.is_break ? ' checked' : ''}> Break</label>
      <div class="tt-ops"><button type="button" class="sm" data-op="up" title="Move up">↑</button><button type="button" class="sm" data-op="dn" title="Move down">↓</button><button type="button" class="sm danger" data-op="rm" title="Remove">✕</button></div></div>`).join('');
  box.innerHTML = `<div class="card"><h3>Make a template in one step</h3>
      <p class="mut" style="margin:0 0 12px">Enter when the day starts, how long a period is, how many periods there are and where the breaks go. You can still edit every slot below.</p>
      <div class="tt-gen">
        <div><label for="gS">First period starts</label><input id="gS" type="time" value="08:00"></div>
        <div><label for="gL">Period length (minutes)</label><input id="gL" type="number" min="10" max="180" value="40"></div>
        <div><label for="gN">Number of periods</label><input id="gN" type="number" min="1" max="15" value="8"></div>
        <div><label for="gB1">Break after period no.</label><input id="gB1" type="number" min="0" max="15" value="4"></div>
        <div><label for="gB1L">Break length (minutes)</label><input id="gB1L" type="number" min="0" max="120" value="30"></div>
        <div><label for="gB2">2nd break after period no. (0 = none)</label><input id="gB2" type="number" min="0" max="15" value="0"></div>
        <div><label for="gB2L">2nd break length (minutes)</label><input id="gB2L" type="number" min="0" max="120" value="20"></div>
        <div><button type="button" class="pri" data-op="gen" style="width:100%">Fill the list below</button></div>
      </div></div>
    <div class="card"><h3>Periods &amp; breaks</h3><div id="tsl">${rows()}</div>
      <div class="row" style="margin:8px 0 0"><button type="button" data-op="addp">+ Add period</button><button type="button" data-op="addb">+ Add break</button></div>
      <h4>School days</h4><div class="tt-days" id="tsd">${[1, 2, 3, 4, 5, 6, 7].map(x => `<label><input type="checkbox" data-day="${x}"${days.has(x) ? ' checked' : ''}> ${DAYN[x]}</label>`).join('')}</div>
      <p class="hint">Changing a period's name or time keeps its lessons. Removing a period, or turning it into a break, deletes its lessons from every class.</p>
      <div class="row" style="margin:14px 0 0"><button type="button" class="pri" data-op="save">Save template</button></div></div>`;
  const draw = () => { $('#tsl', box).innerHTML = rows(); };
  const upd = e => {
    const dd = e.target.dataset.day;
    if (dd) { if (e.target.checked) days.add(+dd); else days.delete(+dd); return; }
    const r = e.target.closest('.tt-sl'), f = e.target.dataset.f;
    if (!r || !f) return;
    const s = L[+r.dataset.i];
    s[f] = f === 'is_break' ? (e.target.checked ? 1 : 0) : e.target.value;
    if (f === 'is_break') r.classList.toggle('brk', !!s.is_break);
  };
  box.oninput = upd;
  box.onchange = upd;
  box.onclick = e => {
    const b = e.target.closest('[data-op]');
    if (!b) return;
    const op = b.dataset.op, r = b.closest('.tt-sl'), i = r ? +r.dataset.i : -1;
    if (op === 'up' && i > 0) { [L[i - 1], L[i]] = [L[i], L[i - 1]]; draw(); }
    else if (op === 'dn' && i >= 0 && i < L.length - 1) { [L[i + 1], L[i]] = [L[i], L[i + 1]]; draw(); }
    else if (op === 'rm') { if (L.length > 1) { L.splice(i, 1); draw(); } }
    else if (op === 'addp' || op === 'addb') {
      const last = L[L.length - 1], st = last && /^\d\d:\d\d$/.test(last.end_time) ? ttMin(last.end_time) : 8 * 60, br = op === 'addb', len = br ? 30 : 40;
      if (st + len > 24 * 60 - 1) return toast('No room left in the day for another slot.', 1);
      L.push({ id: null, label: br ? 'Break' : 'Period ' + (L.filter(x => !x.is_break).length + 1), start_time: ttFmt(st), end_time: ttFmt(st + len), is_break: br ? 1 : 0 });
      draw();
    } else if (op === 'gen') {
      const v = id => +$('#' + id, box).value, start = $('#gS', box).value;
      const n = v('gN'), len = v('gL'), b1 = v('gB1'), b1l = v('gB1L'), b2 = v('gB2'), b2l = v('gB2L');
      if (!/^\d\d:\d\d$/.test(start)) return toast('Choose the start time of the first period.', 1);
      if (!(n >= 1 && n <= 15) || !(len >= 10 && len <= 180)) return toast('Use 1–15 periods of 10–180 minutes.', 1);
      let t = ttMin(start);
      const out = [];
      for (let p = 1; p <= n; p++) {
        out.push({ label: 'Period ' + p, start_time: ttFmt(t), end_time: ttFmt(t + len), is_break: 0 });
        t += len;
        if (p === b1 && b1l > 0) { out.push({ label: 'Break', start_time: ttFmt(t), end_time: ttFmt(t + b1l), is_break: 1 }); t += b1l; }
        if (p === b2 && b2 !== b1 && b2l > 0) { out.push({ label: 'Break 2', start_time: ttFmt(t), end_time: ttFmt(t + b2l), is_break: 1 }); t += b2l; }
        if (t > 24 * 60 - 1) return toast('That schedule runs past midnight. Start earlier or shorten the periods.', 1);
      }
      // keep the lessons: the 1st new period takes the id of the 1st old period, and so on (same for breaks)
      const pool = [orig.filter(s => !s.is_break).map(s => s.id), orig.filter(s => s.is_break).map(s => s.id)];
      L = out.map(s => ({ ...s, id: pool[s.is_break].shift() || null }));
      draw();
      toast('List filled. Check the slots and press Save template.');
    } else if (op === 'save') {
      const removed = orig.filter(o => !L.some(s => s.id === o.id)), toBreak = L.filter(s => s.id && s.is_break && !(orig.find(o => o.id === s.id) || {}).is_break);
      if ((removed.length || toBreak.length) && !confirm('Some periods were removed or turned into breaks. Their lessons will be deleted from all class timetables. Continue?')) return;
      go(async () => {
        await api('/timetable/config', 'PUT', { slots: L.map(s => ({ id: s.id, label: s.label, start_time: s.start_time, end_time: s.end_time, is_break: s.is_break })), days: [...days] });
        toast('Template saved');
        ttRun();
      });
    }
  };
}

/* ───────────── quick setup: add classes, subjects, teachers, assignments and students in one go ───────────── */
const SU = { xl: null, name: '' };
const suNorm = s => String(s == null ? '' : s).trim().toLowerCase().replace(/[^a-z0-9]/g, '');
const suPick = (r, ...names) => { for (const k of Object.keys(r)) if (names.includes(suNorm(k))) return String(r[k] == null ? '' : r[k]).trim(); return ''; };
const suSplit = s => String(s || '').split(/[,;\n]+/).map(x => x.trim()).filter(Boolean);

/* "11-A" -> class 11 section A ; "11" -> every section of class 11 ; "1st Year B" -> class "1st Year" section B */
function suResolve(tok, classNames) {
  const t = tok.trim(); if (!t) return [];
  const hit = n => classNames.find(c => c.toLowerCase() === n.trim().toLowerCase());
  if (hit(t)) return [{ class: hit(t), section: '' }];
  const m = t.match(/^(.*?)[\s\-–/]*([A-Za-z0-9]{1,3})$/);
  if (m && hit(m[1])) return [{ class: hit(m[1]), section: m[2] }];
  return [{ class: t, section: '' }];
}
function suAddTeacherLine(P, t, classNames) {     // t = {name, subjects, classes, incharge, username, password}
  P.teachers.push({ name: t.name, username: t.username || '', password: t.password || '' });
  const cls = suSplit(t.classes).flatMap(x => suResolve(x, classNames));
  suSplit(t.subjects).forEach(sub => {
    P.subjects.push(sub);
    cls.forEach(c => P.assignments.push({ teacher: t.name, subject: sub, class: c.class, section: c.section }));
  });
  suSplit(t.incharge).flatMap(x => suResolve(x, classNames)).forEach(c => P.incharge.push({ teacher: t.name, class: c.class, section: c.section }));
}
function suFromText() {
  const P = { classes: [], subjects: [], teachers: [], assignments: [], incharge: [], students: [] };
  const txt = id => ($('#' + id).value || '').split('\n').map(x => x.trim()).filter(Boolean);
  txt('suC').forEach(l => {                                        // 11: A, B, C
    const [c, secs] = l.split(':'); const cn = (c || '').trim(); if (!cn) return;
    const list = suSplit(secs); if (!list.length) P.classes.push({ class: cn, section: '' }); else list.forEach(s => P.classes.push({ class: cn, section: s }));
  });
  suSplit($('#suS').value).forEach(s => P.subjects.push(s));
  const names = [...new Set([...(S.lk.classes || []).map(c => c.name), ...P.classes.map(c => c.class)])];
  txt('suT').forEach(l => {                                        // Name | Subjects | Classes | Incharge of
    const p = l.split('|').map(x => x.trim());
    if (p[0]) suAddTeacherLine(P, { name: p[0], subjects: p[1], classes: p[2], incharge: p[3] }, names);
  });
  return P;
}
function suFromWorkbook(wb) {
  const P = { classes: [], subjects: [], teachers: [], assignments: [], incharge: [], students: [] };
  const sheet = (...n) => { const nm = wb.SheetNames.find(s => n.includes(suNorm(s))); return nm ? XLSX.utils.sheet_to_json(wb.Sheets[nm], { defval: '', raw: false }) : []; };
  const empty = r => Object.values(r).every(v => String(v).trim() === '');
  sheet('classes', 'class', 'classessections').filter(r => !empty(r)).forEach(r => P.classes.push({ class: suPick(r, 'class', 'classname', 'name'), section: suPick(r, 'section', 'sections', 'sectionname') }));
  sheet('subjects', 'subject').filter(r => !empty(r)).forEach(r => P.subjects.push(suPick(r, 'subject', 'subjectname', 'name')));
  const names = [...new Set([...(S.lk.classes || []).map(c => c.name), ...P.classes.map(c => c.class).filter(Boolean)])];
  sheet('teachers', 'teacher').filter(r => !empty(r)).forEach(r => {
    const name = suPick(r, 'name', 'teacher', 'teachername'); if (!name) { P.teachers.push({ name: '' }); return; }
    suAddTeacherLine(P, { name, subjects: suPick(r, 'subjects', 'subject'), classes: suPick(r, 'classes', 'class'), incharge: suPick(r, 'inchargeof', 'incharge', 'classincharge'), username: suPick(r, 'username'), password: suPick(r, 'password') }, names);
  });
  sheet('assignments', 'assignment', 'teaching').filter(r => !empty(r)).forEach(r => P.assignments.push({ teacher: suPick(r, 'teacher', 'teachername', 'name'), subject: suPick(r, 'subject'), class: suPick(r, 'class'), section: suPick(r, 'section', 'sections') }));
  sheet('classincharge', 'incharge').filter(r => !empty(r)).forEach(r => P.incharge.push({ teacher: suPick(r, 'teacher', 'teachername', 'name'), class: suPick(r, 'class'), section: suPick(r, 'section') }));
  sheet('students', 'student').filter(r => !empty(r)).forEach(r => P.students.push({ name: suPick(r, 'name', 'studentname', 'student'), roll_no: suPick(r, 'rollno', 'roll', 'rollnumber'), class: suPick(r, 'class', 'classname'), section: suPick(r, 'section', 'sectionname'), username: suPick(r, 'username'), password: suPick(r, 'password') }));
  return P;
}
function suMerge(a, b) {
  const o = {}; for (const k of ['classes', 'subjects', 'teachers', 'assignments', 'incharge', 'students']) o[k] = [...(a ? a[k] : []), ...(b ? b[k] : [])];
  o.subjects = [...new Map(o.subjects.map(s => [String(s).toLowerCase(), s])).values()];
  o.teachers = o.teachers.filter((t, i, arr) => !t.name || arr.findIndex(x => x.name.toLowerCase() === t.name.toLowerCase()) === i);
  return o;
}
function suTemplate() {
  if (typeof XLSX === 'undefined') throw new Error('Excel library not loaded. Check your internet connection.');
  const wb = XLSX.utils.book_new();
  const add = (n, aoa, w) => { const ws = XLSX.utils.aoa_to_sheet(aoa); ws['!cols'] = w.map(x => ({ wch: x })); XLSX.utils.book_append_sheet(wb, ws, n); };
  add('Read me', [['QUICK SETUP – how to fill this file'], [''],
    ['1. Classes: one row per section (Class + Section). Example: 11 / A, 11 / B, 12 / A.'],
    ['2. Subjects: one subject per row (optional – subjects written in the Teachers sheet are created automatically).'],
    ['3. Teachers: one row per teacher. Write the subjects and classes he teaches separated by commas.'],
    ['    Classes: "11-A, 11-B" = those sections, "12" = every section of class 12.   Incharge of: "11-A" (optional).'],
    ['    Username/Password are optional. If empty: username = last name in lower case, password = 12345678.'],
    ['4. Students: Name, Roll No, Class, Section (Username/Password optional, same automatic rule).'],
    ['5. Assignments / Class incharge sheets are optional – only if you want to list them row by row.'],
    ['6. Upload the file in Quick setup → "Check" shows exactly what will happen before anything is saved.'],
    ['Delete the example rows before uploading your real data.']], [100]);
  add('Classes', [['Class', 'Section'], ['11', 'A'], ['11', 'B'], ['12', 'A']], [16, 12]);
  add('Subjects', [['Subject'], ['Physics'], ['Chemistry'], ['Mathematics'], ['English']], [24]);
  add('Teachers', [['Name', 'Subjects', 'Classes', 'Incharge of', 'Username', 'Password'], ['Muhammad Ali', 'Physics', '11-A, 11-B, 12', '11-A', '', ''], ['Sara Khan', 'Chemistry, English', '11, 12-A', '', '', '']], [24, 28, 24, 14, 16, 16]);
  add('Students', [['Name', 'Roll No', 'Class', 'Section', 'Username', 'Password'], ['Ahmed Raza', '1', '11', 'A', '', ''], ['Bilal Khan', '2', '11', 'A', '', '']], [26, 10, 12, 10, 16, 16]);
  add('Assignments', [['Teacher', 'Subject', 'Class', 'Section'], ['Muhammad Ali', 'Physics', '11', 'All']], [24, 20, 12, 12]);
  add('Class incharge', [['Teacher', 'Class', 'Section'], ['Muhammad Ali', '11', 'A']], [24, 12, 12]);
  XLSX.writeFile(wb, 'quick-setup-template.xlsx');
}
const suWord = { classes: 'Classes', sections: 'Sections', subjects: 'Subjects', teachers: 'Teachers', assignments: 'Teacher assignments', incharge: 'Class incharges', students: 'Students' };
async function suCheck() {
  const P = suMerge(SU.xl, suFromText());
  if (!Object.values(P).some(a => a.length)) throw new Error('Nothing to check yet. Type some data or upload the Excel file first.');
  const r = await api('/setup/import', 'POST', { ...P, dry: true });
  if (!r.ok) {
    const d = showDlg(`<h3>Please fix these ${r.errors.length + (r.more || 0)} problem(s)</h3><p class="mut">Nothing was saved. Correct them in your file/text and press Check again.</p>
      <div style="max-height:50vh;overflow:auto">${r.errors.map(e => `<div class="bx" style="margin-bottom:8px"><b>${esc(e.sheet)} · row ${e.row}</b><br><span class="err" style="margin:0">${esc(e.msg)}</span></div>`).join('')}${r.more ? `<p class="mut">…and ${r.more} more.</p>` : ''}</div>
      <div class="row" style="margin:14px 0 0;justify-content:flex-end"><button type="button" class="pri cancel">OK</button></div>`, 'wide');
    $('.cancel', d).onclick = () => d.close(); return;
  }
  const keys = Object.keys(suWord).filter(k => r.made[k] || r.skipped[k]);
  const d = showDlg(`<h3>Ready to import</h3><p class="mut">This is what will happen. Items that already exist are skipped, so nothing is duplicated.</p>
    <div class="tw"><table><thead><tr><th>What</th><th>New</th><th>Already there</th></tr></thead><tbody>${keys.map(k => `<tr><td data-label="What">${suWord[k]}</td><td data-label="New"><b>${r.made[k]}</b></td><td data-label="Already there">${r.skipped[k]}</td></tr>`).join('')}</tbody></table></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" class="cancel">Cancel</button><button type="button" class="pri" id="suGo">Import now</button></div>`);
  $('.cancel', d).onclick = () => d.close();
  $('#suGo', d).onclick = () => go(async () => {
    $('#suGo', d).disabled = true;
    const x = await api('/setup/import', 'POST', P);
    d.close(); toast('Setup complete.'); SU.xl = null; SU.name = '';
    suLogins(x); route();
  }).finally(() => { const b = $('#suGo', d); if (b) b.disabled = false; });
}
function suLogins(x) {
  const list = x.creds || [];
  if (!list.length) return;
  const head = ['Role', 'Name', 'Roll No', 'Class', 'Section', 'Username', 'Password'];
  const lines = list.map(c => [c.role, c.name, c.roll_no || '', c.class || '', c.section || '', c.username, c.password]);
  const d = showDlg(`<h3>${list.length} login(s) created</h3><p class="mut">Download or print this list now and hand it out. Ask everyone to change the default password after the first login.</p>
    <div class="tw" style="max-height:48vh;overflow:auto"><table><thead><tr>${head.map(h => `<th>${h}</th>`).join('')}</tr></thead><tbody>${lines.map(l => `<tr>${l.map((v, i) => `<td data-label="${head[i]}">${i === 5 ? '<b>' + esc(v) + '</b>' : esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" id="lX">Download Excel</button><button type="button" id="lP">Print</button><button type="button" class="pri cancel">Close</button></div>`, 'wide');
  $('.cancel', d).onclick = () => d.close();
  $('#lX', d).onclick = () => go(async () => exportXlsx('new-logins.xlsx', 'Logins', [[COLLEGE], ['NEW LOGIN DETAILS'], [], head, ...lines]));
  $('#lP', d).onclick = () => printTable('NEW LOGIN DETAILS', ['Total: ' + list.length], head, lines);
}
async function setupPage() {
  AFTER.fn = () => {
    $('#suTpl').onclick = () => go(async () => suTemplate());
    const fi = $('#suFile');
    $('#suUp').onclick = () => fi.click();
    fi.onchange = e => go(async () => {
      const f = e.target.files[0]; if (!f) return;
      try {
        if (typeof XLSX === 'undefined') throw new Error('Excel library not loaded. Check your internet connection.');
        if (!/\.xlsx?$/i.test(f.name)) throw new Error('Please select an Excel file (.xlsx).');
        const wb = XLSX.read(await f.arrayBuffer(), { type: 'array' });
        SU.xl = suFromWorkbook(wb); SU.name = f.name;
        const n = Object.values(SU.xl).reduce((a, b) => a + b.length, 0);
        if (!n) { SU.xl = null; throw new Error('No data found. Use the template: sheets named Classes, Subjects, Teachers, Students.'); }
        $('#suInfo').innerHTML = `<b>${esc(f.name)}</b> loaded · ${SU.xl.classes.length} class rows, ${SU.xl.teachers.length} teachers, ${SU.xl.students.length} students <button type="button" class="sm" id="suRm">Remove</button>`;
        $('#suRm').onclick = () => { SU.xl = null; $('#suInfo').textContent = ''; };
      } finally { e.target.value = ''; }
    });
    $('#suCheck').onclick = () => go(suCheck);
  };
  const empty = !S.lk.classes.length && !S.lk.subjects.length && !S.lk.teachers.length;
  return `<div class="row"><h2>Quick setup</h2></div>
  <div class="card"><h3>${empty ? 'Start a new college in minutes' : 'Add many things at once'}</h3>
    <p class="mut" style="margin:6px 0 12px">Instead of adding everything one by one, fill one Excel file <b>or</b> just type below. Press <b>Check</b> to see exactly what will happen &mdash; nothing is saved until you confirm.</p>
    <div class="row" style="margin:0"><button type="button" id="suTpl">1. Download Excel template</button><button type="button" id="suUp">2. Upload filled Excel</button><input type="file" id="suFile" accept=".xlsx,.xls" hidden></div>
    <p id="suInfo" class="mut" style="margin:10px 0 0"></p></div>
  <div class="card"><h3>Or type it here (fastest for small colleges)</h3>
    <div class="two"><div><label for="suC">Classes &amp; sections (one class per line)</label><textarea id="suC" rows="5" placeholder="11: A, B, C&#10;12: A, B"></textarea></div>
    <div><label for="suS">Subjects (comma or new line)</label><textarea id="suS" rows="5" placeholder="Physics, Chemistry, Mathematics, English"></textarea></div></div>
    <label for="suT">Teachers (one per line): Name | Subjects | Classes | Incharge of (optional)</label>
    <textarea id="suT" rows="6" placeholder="Muhammad Ali | Physics | 11-A, 11-B, 12 | 11-A&#10;Sara Khan | Chemistry, English | 11, 12-A"></textarea>
    <p class="hint">"11-A" is one section, "12" means every section of class 12. A teacher line creates the teacher, the subjects and all assignments together. Login: username = last name, password = 12345678 (shown after import).</p></div>
  <div class="row"><button type="button" class="pri" id="suCheck">Check &amp; preview</button></div>`;
}

/* ═════════ marks, class progress, admissions, attendance status, defaulters, student search & profile ═════════ */
const MK = { type: '', cls: '', sec: '', subj: '' }, PG = { cls: '', sec: '', type: '', fp: '' }, AD = { cls: '', f: 'all' }, DF = { cls: '', sec: '', kind: '' };
let _mkCss = 0;
function mkCss() {
  if (_mkCss && $('#mkCss')) return;
  _mkCss = 1;
  const st = document.createElement('style');
  st.id = 'mkCss';
  st.textContent = `
.mkr{display:flex;gap:10px;align-items:center;padding:8px 4px;border-bottom:1px dashed var(--line)}
.mkr:last-child{border:0}
.mkr .rn{flex:none;min-width:48px;color:var(--pri)}
.mkr .nm{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis}
.mkr input.mv{width:96px;flex:none;text-align:center;font-weight:600}
.mkr label.ab{display:flex;align-items:center;gap:5px;margin:0;font-weight:500;white-space:nowrap;flex:none}
.mkr label.ab input{width:auto}
.mkr .pc{flex:none;min-width:64px;text-align:right}
.pf{display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin:0 0 12px}
.pf input,.pf select{width:92px}
.pf .mut{margin:0}
.sub-pills{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 4px}
.sub-pills span{font-size:12.5px}
.decs{display:inline-block;padding:2px 12px;border-radius:99px;font-weight:700;font-size:12.5px}
.decs.send{color:var(--ok);background:color-mix(in srgb,var(--ok) 14%,transparent)}
.decs.withhold{color:var(--bad);background:color-mix(in srgb,var(--bad) 14%,transparent)}
.decs.nomarks{color:var(--mut);background:color-mix(in srgb,var(--mut) 18%,transparent)}
.stl{color:var(--ink);text-decoration:none;font-weight:600;cursor:pointer;border-bottom:1px dotted var(--mut)}
.stl:hover{color:var(--pri)}
#tkS,dialog.prof .grid{grid-template-columns:repeat(auto-fit,minmax(118px,1fr));gap:10px;margin:10px 0}
#tkS>*,dialog.prof .grid>*{animation:none}
#tkS .card.stat,dialog.prof .card.stat{padding:10px 12px}
#tkS .stat b,dialog.prof .stat b{font-size:1.45rem}
#tkS .stat span,dialog.prof .stat span{font-size:11px}
dialog.prof h3{font-size:1.5rem}
dialog.prof .bx h4{margin-top:0}
@media(max-width:800px){.mkr{flex-wrap:wrap}.mkr .nm{flex:1 1 55%}.mkr input.mv{width:84px}.mkr .rn{min-width:40px}.pf input,.pf select{width:46%}}`;
  document.head.appendChild(st);
}
const pctPill = (p, pass) => p == null ? '<span class="Leave">—</span>' : `<span class="${p < pass ? 'Absent' : 'Present'}">${p}%</span>`;
const stuLink = (id, name) => `<a class="stl" href="#" data-stu="${id}">${esc(name)}</a>`;
const canSeeStu = () => ['admin', 'principal'].includes(S.me.role);
const stuName = (id, name) => canSeeStu() ? stuLink(id, name) : esc(name);

/* percentage filter: presets + a free "from … to …" range */
function pfHtml(id, failLabel) {
  return `<div class="pf" id="${id}"><button type="button" class="sm pri" data-p="">All</button><button type="button" class="sm" data-p="f">${failLabel || 'Failed'}</button><button type="button" class="sm" data-p="0-50">Below 50%</button><button type="button" class="sm" data-p="50-80">50–80%</button><button type="button" class="sm" data-p="80-100">80% and above</button>
    <span class="mut">From</span><input type="number" min="0" max="100" step="1" data-pmin placeholder="min %" aria-label="minimum percent"><span class="mut">to</span><input type="number" min="0" max="100" step="1" data-pmax placeholder="max %" aria-label="maximum percent"></div>`;
}
function pfWire(box, pass, onChange) {
  const mn = $('[data-pmin]', box), mx = $('[data-pmax]', box);
  $$('[data-p]', box).forEach(b => b.onclick = () => {
    const p = b.dataset.p;
    if (p === '') { mn.value = ''; mx.value = ''; }
    else if (p === 'f') { mn.value = ''; mx.value = (pass - 0.1).toFixed(1); }
    else { const [a, c] = p.split('-'); mn.value = a; mx.value = c === '100' ? '100' : (+c - 0.1).toFixed(1); }
    $$('[data-p]', box).forEach(x => x.classList.toggle('pri', x === b));
    onChange();
  });
  [mn, mx].forEach(i => i.addEventListener('input', () => { $$('[data-p]', box).forEach(x => x.classList.remove('pri')); onChange(); }));
}
const pfTest = (box, p) => {
  const a = $('[data-pmin]', box).value, b = $('[data-pmax]', box).value;
  if (a === '' && b === '') return true;
  if (p == null) return false;
  return (a === '' || p >= +a) && (b === '' || p <= +b);
};
const optsHtml = (list, sel, blank) => (blank ? `<option value="">${esc(blank)}</option>` : '') + list.map(([k, l]) => `<option value="${esc(k)}"${String(k) === String(sel) ? ' selected' : ''}>${esc(l)}</option>`).join('');
const secsOf = c => (S.lk.sections || []).filter(s => String(s.class_id) === String(c));

/* ───────────── Marks page ───────────── */
async function marksPage() {
  mkCss();
  const role = S.me.role, canW = role !== 'principal', cfg = await api('/marks/config');
  const mine = canW ? await api('/marks/mine') : [];
  const uniqC = new Map(); mine.forEach(m => uniqC.set(m.class_id, m.class));
  const classes = role === 'teacher' ? [...uniqC].map(([id, name]) => [id, name]) : opts('classes');
  if (MK.cls && !classes.some(c => String(c[0]) === String(MK.cls))) { MK.cls = ''; MK.sec = ''; }
  const secs = MK.cls ? (role === 'teacher' ? [...new Map(mine.filter(m => String(m.class_id) === String(MK.cls)).map(m => [m.section_id, m.section]))] : secsOf(MK.cls).map(s => [s.id, s.name])) : [];
  if (MK.sec && !secs.some(s => String(s[0]) === String(MK.sec))) MK.sec = '';
  const subs = role === 'teacher' ? [...new Map(mine.map(m => [m.subject_id, m.subject]))] : opts('subjects');
  const p = new URLSearchParams();
  for (const [k, v] of [['type', MK.type], ['class_id', MK.cls], ['section_id', MK.sec], ['subject_id', MK.subj]]) if (v) p.set(k, v);
  const list = await api('/marks/assessments?' + p);
  const rows = list.map(a => ({ ...a }));
  AFTER.fn = () => {
    $('#mkF').onchange = e => {
      if (e.target.id === 'mkT') MK.type = e.target.value;
      if (e.target.id === 'mkC') { MK.cls = e.target.value; MK.sec = ''; }
      if (e.target.id === 'mkS') MK.sec = e.target.value;
      if (e.target.id === 'mkJ') MK.subj = e.target.value;
      route();
    };
    if ($('#mkAdd')) $('#mkAdd').onclick = () => go(() => testForm(null, mine, cfg));
    if ($('#mkPassSave')) $('#mkPassSave').onclick = () => go(async () => { await api('/marks/config', 'PUT', { pass_pct: $('#mkPass').value }); toast('Pass percentage saved'); route(); });
    $('#mkList').onclick = e => {
      const b = e.target.closest('[data-mk]'); if (!b) return;
      const id = b.dataset.id, a = rows.find(x => String(x.id) === id);
      if (b.dataset.mk === 'open') go(() => openTest(+id));
      else if (b.dataset.mk === 'edit') go(() => testForm(a, mine, cfg));
      else if (b.dataset.mk === 'del' && confirm(`Delete "${a.title}" and all its marks?`)) go(async () => { await api('/marks/assessments/' + id, 'DELETE'); toast('Test deleted'); route(); });
    };
  };
  const passBox = role === 'admin'
    ? `<div class="card"><div class="row" style="margin:0"><label for="mkPass" style="margin:0">A paper is "fail" below</label><input type="number" id="mkPass" min="1" max="100" step="1" value="${cfg.pass_pct}" style="width:90px"><span class="mut" style="margin:0">% marks</span><button type="button" class="pri" id="mkPassSave">Save</button></div><p class="hint">This one pass percentage is used everywhere: marks, class progress, admissions and student profiles.</p></div>`
    : `<p class="hint" style="margin:0 0 12px">A paper counts as <b>fail</b> below <b>${cfg.pass_pct}%</b> (set by the admin).</p>`;
  return `<div class="row"><h2>Marks</h2>${canW ? '<button type="button" class="pri" id="mkAdd">+ Add test</button>' : ''}</div>${passBox}
  <div class="card"><div class="row" style="margin:0" id="mkF"><select id="mkT">${optsHtml(cfg.types.map(t => [t, t]), MK.type, 'All types of test')}</select>
    <select id="mkC">${optsHtml(classes, MK.cls, 'All classes')}</select>${MK.cls ? `<select id="mkS">${optsHtml(secs, MK.sec, 'All sections')}</select>` : ''}
    <select id="mkJ">${optsHtml(subs, MK.subj, 'All subjects')}</select></div></div>
  <div id="mkList" class="card">${canW && !mine.length ? '<p class="hint" style="margin:0 0 12px">No subjects are assigned to you yet, so you cannot add tests. Ask the admin to assign your classes and subjects first.</p>' : ''}${table(rows, [
    { h: 'Date', v: a => a.date }, { h: 'Type', v: a => a.type }, { h: 'Test', v: a => a.title, wrap: 1 }, { h: 'Class', v: a => a.class + ' – ' + a.section }, { h: 'Subject', v: a => a.subject },
    { h: 'Total', v: a => a.total }, { h: 'Entered', v: a => `${a.entered}/${a.students}` },
    { h: 'Failed', html: 1, v: a => a.appeared ? `<span class="${a.failed ? 'Absent' : 'Present'}">${a.failed}</span> <span class="mut">of ${a.appeared}</span>` : '—' },
    { h: 'Average', html: 1, v: a => a.avg == null ? '—' : pctPill(a.avg, cfg.pass_pct) }
  ], { actions: a => `<button type="button" class="sm pri" data-mk="open" data-id="${a.id}">${canW ? 'Open / enter marks' : 'Open'}</button>${canW ? `<button type="button" class="sm" data-mk="edit" data-id="${a.id}">Edit</button><button type="button" class="sm danger" data-mk="del" data-id="${a.id}">Delete</button>` : ''}` })}</div>`;
}
function testForm(a, mine, cfg) {
  const fields = [];
  if (!a) {
    if (!mine.length) throw new Error('No class and subject is assigned yet. Add assignments first.');
    fields.push(['combo', 'Class · Section · Subject', 'select', { noblank: 1, opts: mine.map(m => [`${m.class_id}|${m.section_id}|${m.subject_id}`, `${m.class} – ${m.section} · ${m.subject}`]) }]);
  }
  fields.push(['type', 'Type of test', 'select', { noblank: 1, opts: cfg.types.map(t => [t, t]) }], ['title', 'Name (optional, e.g. Chapter 3)'], ['total', 'Total marks', 'number'], ['date', 'Date', 'date']);
  const f = form(a ? 'Edit test' : 'Add test', fields, a ? { type: a.type, title: a.title, total: a.total, date: a.date } : { total: 50, date: today() }, async v => {
    if (a) return api('/marks/assessments/' + a.id, 'PUT', { type: v.type, title: v.title, total: v.total, date: v.date });
    const [c, s, j] = String(v.combo).split('|');
    const r = await api('/marks/assessments', 'POST', { class_id: c, section_id: s, subject_id: j, type: v.type, title: v.title, total: v.total, date: v.date });
    setTimeout(() => go(() => openTest(r.id)), 350);
  });
  return f;
}

/* one test: enter / view marks, live statistics and the percentage filter */
async function openTest(id) {
  mkCss();
  const d = await api('/marks/assessments/' + id), a = d.assessment, pass = d.pass_pct, canW = S.me.role !== 'principal';
  const rowsHtml = d.students.map(s => `<div class="mkr" data-id="${s.id}"><b class="rn">${esc(s.roll_no)}</b><span class="nm">${esc(s.name)}</span>${canW
    ? `<input class="mv" type="number" inputmode="decimal" min="0" max="${a.total}" step="0.5" value="${s.obtained ?? ''}"${s.absent ? ' disabled' : ''} aria-label="marks of ${esc(s.name)}"><label class="ab"><input type="checkbox" class="abs"${s.absent ? ' checked' : ''}> Absent</label>`
    : `<span>${s.absent ? 'Absent' : s.obtained ?? '—'}</span>`}<span class="pc"></span></div>`).join('') || '<p class="hint">No students in this class and section.</p>';
  const dlg = showDlg(`<h3>${esc(a.title)}</h3><p class="mut" style="margin:0 0 4px">${esc(a.type)} · Class ${esc(a.class)} – ${esc(a.section)} · ${esc(a.subject)} · Total marks ${a.total} · ${fmtD(a.date)}</p>
    <div id="tkW"><div class="grid" id="tkS"></div>${pfHtml('tkP')}<div id="tkRows">${rowsHtml}</div></div><div class="err" id="tkE" role="alert"></div>
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" id="tkX">Download Excel</button><button type="button" id="tkPr">Print</button><button type="button" class="cancel">Close</button>${canW ? '<button type="button" class="pri" id="tkSave">Save marks</button>' : ''}</div>`, 'wide');
  const rows = $$('.mkr', dlg), val = r => {
    const ab = $('.abs', r), s0 = d.students.find(s => String(s.id) === r.dataset.id);
    if (ab ? ab.checked : s0.absent) return { absent: 1, p: null, o: null };
    const inp = $('.mv', r), v = inp ? inp.value.trim() : (s0.obtained ?? '');
    if (v === '' || v === null) return { absent: 0, p: null, o: null };
    const n = Number(v);
    return { absent: 0, o: n, p: Math.round(1000 * n / a.total) / 10, bad: !(n >= 0 && n <= a.total) };
  };
  const calc = () => {
    let app = 0, fail = 0, sum = 0, ent = 0;
    rows.forEach(r => {
      const x = val(r), pc = $('.pc', r);
      pc.innerHTML = x.absent ? '<span class="Leave">Absent</span>' : x.bad ? '<span class="Absent">!</span>' : pctPill(x.p, pass);
      if (x.absent || x.o != null) ent++;
      if (!x.absent && x.p != null && !x.bad) { app++; sum += x.p; if (x.p < pass) fail++; }
      r.style.display = pfTest($('#tkP', dlg), x.bad ? null : x.p) ? '' : 'none';
    });
    $('#tkS', dlg).innerHTML = statCards([['Appeared', app], ['Failed', fail], ['Passed', app - fail], ['Pass rate', app ? Math.round(1000 * (app - fail) / app) / 10 + '%' : '—'], ['Average', app ? Math.round(10 * sum / app) / 10 + '%' : '—'], ['Marks entered', `${ent}/${rows.length}`]]);
  };
  pfWire($('#tkP', dlg), pass, calc);
  $('#tkW', dlg).addEventListener('input', e => { if (e.target.matches('.mv,.abs')) { if (e.target.matches('.abs')) { const r = e.target.closest('.mkr'), i = $('.mv', r); i.disabled = e.target.checked; if (e.target.checked) i.value = ''; } calc(); } });
  $('#tkW', dlg).addEventListener('keydown', e => {
    if (e.key !== 'Enter' || !e.target.matches('.mv')) return;
    e.preventDefault();
    const all = $$('.mv:not(:disabled)', dlg), i = all.indexOf(e.target);
    if (all[i + 1]) { all[i + 1].focus(); all[i + 1].select(); }
  });
  $('.cancel', dlg).onclick = () => dlg.close();
  const tableData = () => rows.filter(r => r.style.display !== 'none').map(r => {
    const x = val(r), s = d.students.find(z => String(z.id) === r.dataset.id);
    return [s.roll_no, s.name, x.absent ? 'Absent' : x.o ?? '', x.p == null ? '' : x.p + '%', x.p == null ? '' : x.p < pass ? 'Fail' : 'Pass'];
  });
  const head = ['Roll', 'Name', `Marks (of ${a.total})`, 'Percentage', 'Result'], info = `${a.type} · Class ${a.class} – ${a.section} · ${a.subject}`;
  $('#tkX', dlg).onclick = () => go(async () => exportXlsx(`marks_${a.class}-${a.section}_${a.subject}.xlsx`, 'Marks', [[COLLEGE], [a.title], [info], [], head, ...tableData()]));
  $('#tkPr', dlg).onclick = () => printTable(a.title, [info, 'Date: ' + fmtD(a.date), `Pass mark: ${pass}%`], head, tableData());
  if (canW) $('#tkSave', dlg).onclick = () => go(async () => {
    $('#tkE', dlg).textContent = '';
    const out = rows.map(r => { const x = val(r); if (x.bad) throw new Error(`Marks must be between 0 and ${a.total}`); return { student_id: +r.dataset.id, absent: x.absent, obtained: x.o }; });
    await api(`/marks/assessments/${id}/marks`, 'PUT', { rows: out });
    toast('Marks saved');
    route();
  }).catch(() => {});
  calc();
}

/* ───────────── Class progress ───────────── */
async function progressPage() {
  mkCss();
  const role = S.me.role, cfg = await api('/marks/config'), pass = cfg.pass_pct;
  const mine = role === 'teacher' ? await api('/marks/mine') : null;
  const classes = role === 'teacher' ? [...new Map(mine.map(m => [m.class_id, m.class]))] : opts('classes');
  if (role === 'teacher' && !classes.length) return `<div class="row"><h2>Class progress</h2></div><div class="card empty">No class is assigned to you yet.</div>`;
  if (role === 'teacher' && !classes.some(c => String(c[0]) === String(PG.cls))) PG.cls = classes[0][0];
  if (PG.cls && !classes.some(c => String(c[0]) === String(PG.cls))) PG.cls = '';
  const secs = PG.cls ? (role === 'teacher' ? [...new Map(mine.filter(m => String(m.class_id) === String(PG.cls)).map(m => [m.section_id, m.section]))] : secsOf(PG.cls).map(s => [s.id, s.name])) : [];
  if (PG.sec && !secs.some(s => String(s[0]) === String(PG.sec))) PG.sec = '';
  const tq = PG.type ? '&type=' + encodeURIComponent(PG.type) : '';
  const bar = `<div class="card"><div class="row" style="margin:0" id="pgF"><select id="pgC">${optsHtml(classes, PG.cls, role === 'teacher' ? '' : 'All classes (overview)')}</select>${PG.cls ? `<select id="pgS">${optsHtml(secs, PG.sec, 'All sections')}</select>` : ''}
    <select id="pgT">${optsHtml(cfg.types.map(t => [t, t]), PG.type, 'All tests together')}</select></div></div>`;
  const wireBar = () => { $('#pgF').onchange = e => { if (e.target.id === 'pgC') { PG.cls = e.target.value; PG.sec = ''; } if (e.target.id === 'pgS') PG.sec = e.target.value; if (e.target.id === 'pgT') PG.type = e.target.value; route(); }; };
  if (!PG.cls) {
    const o = await api('/progress/overview?' + tq.slice(1));
    AFTER.fn = () => { wireBar(); $('#pgO').onclick = e => { const b = e.target.closest('[data-go]'); if (!b) return; PG.cls = b.dataset.c; PG.sec = b.dataset.s; route(); }; };
    const withM = o.rows.filter(r => r.with_marks);
    return `<div class="row"><h2>Class progress</h2></div>${bar}
      <div class="grid">${statCards([['Pass mark', pass + '%'], ['Sections with marks', withM.length], ['Students failing a paper', withM.reduce((a, r) => a + r.failed_students, 0)]])}</div>
      ${chartCard('Average percentage by class', hbars(withM.map(r => ({ label: `${r.class} – ${r.section}`, value: r.avg_pct, c: r.avg_pct < pass ? 'var(--bad)' : 'var(--btn2)', txt: r.avg_pct + '%' })), { max: 100, empty: 'No marks have been entered yet.' }), PG.type || 'All tests')}
      <div class="card" id="pgO">${table(o.rows, [
        { h: 'Class', v: r => r.class + ' – ' + r.section }, { h: 'Students', v: r => r.students }, { h: 'With marks', v: r => r.with_marks },
        { h: 'Failed students', html: 1, v: r => r.with_marks ? `<span class="${r.failed_students ? 'Absent' : 'Present'}">${r.failed_students}</span>` : '—' },
        { h: 'Pass rate', html: 1, v: r => r.pass_rate == null ? '—' : pctPill(r.pass_rate, 50) }, { h: 'Average', html: 1, v: r => r.avg_pct == null ? '—' : pctPill(r.avg_pct, pass) }
      ], { actions: r => `<button type="button" class="sm pri" data-go data-c="${r.class_id}" data-s="${r.section_id}">Details</button>` })}</div>
      <p class="hint">Failed students = students who failed at least one subject. A subject is failed when the student's total in that subject is below ${pass}%.</p>`;
  }
  const d = await api(`/progress?class_id=${PG.cls}${PG.sec ? '&section_id=' + PG.sec : ''}${tq}`), sm = d.summary;
  const title = `Class ${nm('classes', PG.cls)}${PG.sec ? ' – ' + nm('sections', PG.sec) : ''}`;
  let shown = d.students;
  AFTER.fn = () => {
    wireBar();
    const box = $('#pgP'), draw = () => {
      const fp = +$('#pgFp').value || 0;
      shown = d.students.filter(s => pfTest(box, s.pct) && s.failed >= fp);
      $('#pgSt').innerHTML = table(shown, [
        { h: 'Roll', v: s => s.roll_no }, { h: 'Name', html: 1, v: s => stuName(s.id, s.name) }, ...(PG.sec ? [] : [{ h: 'Section', v: s => s.section }]),
        { h: 'Overall %', html: 1, v: s => s.has ? pctPill(s.pct, pass) : '—' }, { h: 'Failed papers', html: 1, v: s => s.has ? `<span class="${s.failed ? 'Absent' : 'Present'}">${s.failed}</span>` : '—' },
        { h: 'Failed in', wrap: 1, v: s => s.failed_names.join(', ') }
      ]);
      $('#pgCnt').textContent = `${shown.length} of ${d.students.length} students`;
    };
    pfWire(box, pass, draw); $('#pgFp').onchange = draw; draw();
    const rowsOut = () => shown.map(s => [s.roll_no, s.name, s.section, s.has ? s.pct + '%' : '', s.has ? s.failed : '', s.failed_names.join(', ')]);
    const head = ['Roll', 'Name', 'Section', 'Overall %', 'Failed papers', 'Failed in'];
    $('#pgX').onclick = () => go(async () => exportXlsx('class_progress.xlsx', 'Progress', [[COLLEGE], ['CLASS PROGRESS – ' + title], [PG.type || 'All tests together', 'Pass mark ' + pass + '%'], [], head, ...rowsOut()]));
    $('#pgPr').onclick = () => printTable('CLASS PROGRESS – ' + title, [PG.type || 'All tests together', `Pass mark: ${pass}%`, `Students: ${shown.length}`], head, rowsOut());
  };
  return `<div class="row"><h2>Class progress</h2></div>${bar}
    <div class="grid">${statCards([['Students', sm.students], ['With marks', sm.with_marks], ['Failed students', sm.failed_students], ['Pass rate', sm.pass_rate == null ? '—' : sm.pass_rate + '%'], ['Average', sm.avg_pct == null ? '—' : sm.avg_pct + '%']])}</div>
    ${sm.with_marks ? `<div class="g2">${chartCard('Students by percentage', hbars(sm.bands.map((b, i) => ({ label: b.label, value: b.n, c: i === 0 ? 'var(--bad)' : 'var(--btn2)' })), { max: Math.max(1, sm.with_marks) }), `${title} · ${PG.type || 'all tests'}`)}
      ${chartCard('Subjects', table(d.subjects, [{ h: 'Subject', v: s => s.name }, { h: 'Appeared', v: s => s.appeared }, { h: 'Failed', html: 1, v: s => `<span class="${s.failed ? 'Absent' : 'Present'}">${s.failed}</span>` }, { h: 'Average', html: 1, v: s => pctPill(s.avg, pass) }]), `Pass mark ${pass}%`)}</div>`
      : '<div class="card empty">No marks have been entered for this selection yet.</div>'}
    <div class="card"><h3>Students</h3><div id="pgP">${pfHtml('pgPB', 'Below pass mark')}</div>
      <div class="pf"><span class="mut">Failed papers</span><select id="pgFp"><option value="">Any</option><option value="1">1 or more</option><option value="2">2 or more</option><option value="3">3 or more</option><option value="4">4 or more</option></select><span class="mut" id="pgCnt"></span>
      <button type="button" id="pgX">Download Excel</button><button type="button" id="pgPr">Print</button></div><div id="pgSt"></div></div>`;
}

/* ───────────── Admissions (who is sent to the board) ───────────── */
async function admissionsPage() {
  mkCss();
  const cfg = await api('/marks/config'), isA = S.me.role === 'admin', classes = opts('classes');
  if (!classes.some(c => String(c[0]) === String(AD.cls))) AD.cls = classes.length ? classes[classes.length - 1][0] : '';
  const basisTxt = cfg.adm_basis === 'all' ? 'all tests together' : cfg.adm_basis;
  const rule = isA
    ? `<div class="card"><h3>Admission rule</h3><div class="row" style="margin:0 0 6px"><span class="mut" style="margin:0">Count failed papers in</span><select id="adB">${optsHtml([['all', 'All tests together'], ...cfg.types.map(t => [t, t])], cfg.adm_basis)}</select>
        <span class="mut" style="margin:0">Hold back a student with more than</span><input type="number" id="adM" min="0" max="20" step="1" value="${cfg.adm_max_fail}" style="width:80px"><span class="mut" style="margin:0">failed paper(s)</span><button type="button" class="pri" id="adSave">Save rule</button></div>
        <p class="hint">Change this whenever the board's condition changes. A paper is failed below ${cfg.pass_pct}% (set on the Marks page).</p></div>`
    : `<div class="card"><h3>Admission rule</h3><p style="margin:0">Failed papers are counted in <b>${esc(basisTxt)}</b>. A student with <b>more than ${cfg.adm_max_fail}</b> failed paper(s) is held back. A paper is failed below <b>${cfg.pass_pct}%</b>. The admin sets these.</p></div>`;
  if (!AD.cls) return `<div class="row"><h2>Admissions</h2></div>${rule}<div class="card empty">Create classes first.</div>`;
  const d = await api('/admissions?class_id=' + AD.cls), sm = d.summary;
  const label = { send: 'Send to board', withhold: 'Hold back', nomarks: 'No marks yet' };
  const shownRows = () => d.rows.filter(r => AD.f === 'all' || r.final === AD.f);
  AFTER.fn = () => {
    $('#adC').onchange = e => { AD.cls = e.target.value; route(); };
    if (isA) $('#adSave').onclick = () => go(async () => { await api('/marks/config', 'PUT', { adm_basis: $('#adB').value, adm_max_fail: $('#adM').value }); toast('Rule saved'); route(); });
    $('#adTabs').onclick = e => { const b = e.target.closest('[data-f]'); if (b) { AD.f = b.dataset.f; route(); } };
    const head = ['Roll', 'Name', 'Section', 'Overall %', 'Failed papers', 'Failed in', 'Decision'];
    const out = () => shownRows().map(r => [r.roll_no, r.name, r.section, r.has ? r.pct + '%' : '', r.has ? r.failed : '', r.failed_names.join(', '), label[r.final] + (r.override ? ' (decided by admin)' : '')]);
    const ttl = `ADMISSION LIST – CLASS ${nm('classes', AD.cls)}`;
    $('#adX').onclick = () => go(async () => exportXlsx('admission_list.xlsx', 'Admissions', [[COLLEGE], [ttl], [`Failed papers counted in: ${basisTxt}`, `Held back if more than ${d.max_fail} failed paper(s)`], [], head, ...out()]));
    $('#adPr').onclick = () => printTable(ttl, [`Failed papers counted in: ${basisTxt}`, `Held back if more than ${d.max_fail} failed paper(s) · pass mark ${d.pass_pct}%`, `Showing: ${AD.f === 'all' ? 'all students' : label[AD.f]}`], head, out());
    $('#adT').onclick = e => {
      const b = e.target.closest('[data-ov]'); if (!b) return;
      const id = b.dataset.id, dec = b.dataset.ov;
      go(async () => { await api('/admissions/override', 'PUT', { student_id: id, decision: dec, note: dec === 'auto' ? '' : (prompt('Reason (optional)') || '') }); toast('Saved'); route(); });
    };
  };
  const tabs = [['all', 'All', sm.total], ['send', 'Send to board', sm.send], ['withhold', 'Hold back', sm.withhold], ['nomarks', 'No marks yet', sm.nomarks]];
  return `<div class="row"><h2>Admissions</h2><select id="adC">${optsHtml(classes, AD.cls)}</select></div>${rule}
    <div class="grid">${statCards([['Students', sm.total], ['Send to board', sm.send], ['Hold back', sm.withhold], ['No marks yet', sm.nomarks], ['Decided by admin', sm.overrides]])}</div>
    <div class="card"><div class="row" style="margin:0 0 12px"><div class="chips" id="adTabs" style="margin:0">${tabs.map(([k, l, n]) => `<button type="button" data-f="${k}" class="${AD.f === k ? 'pri' : ''}">${l}<b>${n}</b></button>`).join('')}</div>
      <span style="flex:1"></span><button type="button" id="adX">Download Excel</button><button type="button" id="adPr">Print list</button></div>
      <div id="adT">${table(shownRows(), [
        { h: 'Roll', v: r => r.roll_no }, { h: 'Name', html: 1, v: r => stuLink(r.id, r.name) }, { h: 'Section', v: r => r.section }, { h: 'Overall %', html: 1, v: r => r.has ? pctPill(r.pct, d.pass_pct) : '—' },
        { h: 'Failed papers', html: 1, v: r => r.has ? `<span class="${r.failed > d.max_fail ? 'Absent' : 'Present'}">${r.failed}</span>` : '—' }, { h: 'Failed in', wrap: 1, v: r => r.failed_names.join(', ') },
        { h: 'Decision', html: 1, v: r => `<span class="decs ${r.final}">${label[r.final]}</span>${r.override ? `<br><small class="mut">decided by admin${r.note ? ': ' + esc(r.note) : ''}</small>` : ''}` }
      ], isA ? { actions: r => r.override ? '<button type="button" class="sm" data-ov="auto" data-id="' + r.id + '">Back to automatic</button>'
        : (r.final === 'withhold' ? `<button type="button" class="sm" data-ov="allow" data-id="${r.id}">Send anyway</button>` : r.final === 'send' ? `<button type="button" class="sm danger" data-ov="withhold" data-id="${r.id}">Hold back</button>` : '') } : {})}</div></div>
    <p class="hint">Papers are counted subject by subject: a student's total marks in a subject (in ${esc(basisTxt)}) are compared with the pass mark of ${d.pass_pct}%.</p>`;
}

/* ───────────── Attendance status (has every class incharge marked attendance?) ───────────── */
const ATS = { date: '' };
async function attStatusPage() {
  const date = ATS.date || today(), d = await api('/attendance/status?date=' + date), rows = d.rows.filter(r => r.status !== 'nostudents');
  const lab = { marked: ['ok', '✓ Marked'], partial: ['wait', 'Partly marked'], pending: ['wait', 'Not marked yet'], noincharge: ['wait', 'No class incharge'] };
  const n = k => rows.filter(r => r.status === k).length;
  AFTER.fn = () => {
    $('#asD').onchange = e => { ATS.date = e.target.value || today(); route(); };
    const head = ['Class', 'Section', 'Class incharge', 'Students', 'Marked', 'Present', 'Absent', 'Leave', 'Status'];
    const out = () => rows.map(r => [r.class, r.section, r.teacher || '—', r.students, r.marked, r.present, r.absent, r.leave, lab[r.status][1].replace('✓ ', '')]);
    $('#asX').onclick = () => go(async () => exportXlsx('attendance_status.xlsx', 'Status', [[COLLEGE], ['ATTENDANCE STATUS – ' + d.date], [], head, ...out()]));
    $('#asP').onclick = () => printTable('ATTENDANCE STATUS', ['Date: ' + fmtD(d.date), `Marked: ${n('marked')} of ${rows.length} classes`], head, out());
  };
  return `<div class="row"><h2>Attendance status</h2><input type="date" id="asD" value="${esc(d.date)}" max="${today()}"><button type="button" id="asX">Download Excel</button><button type="button" id="asP">Print</button></div>
    <div class="grid">${statCards([['Classes', rows.length], ['Marked', n('marked')], ['Not marked', n('pending') + n('partial')], ['No incharge', n('noincharge')]])}</div>
    <div class="card">${table(rows, [
      { h: 'Class', v: r => r.class + ' – ' + r.section }, { h: 'Class incharge', v: r => r.teacher || '—' }, { h: 'Students', v: r => r.students }, { h: 'Marked', v: r => `${r.marked}/${r.students}` },
      { h: 'Present', v: r => r.marked ? r.present : '' }, { h: 'Absent', v: r => r.marked ? r.absent : '' }, { h: 'Leave', v: r => r.marked ? r.leave : '' },
      { h: 'Status', html: 1, v: r => `<span class="chip ${lab[r.status][0]}">${lab[r.status][1]}</span>` }])}</div>`;
}

/* ───────────── Fee defaulters & fines (principal / admin, view only) ───────────── */
async function defaultersPage() {
  const all = await api('/fees?status=open');
  const sel = all.filter(x => (!DF.cls || String(x.class_id) === String(DF.cls)) && (!DF.sec || String(x.section_id) === String(DF.sec)) && (!DF.kind || x.kind === DF.kind));
  const m = new Map();
  sel.forEach(x => { let s = m.get(x.student_id); if (!s) m.set(x.student_id, s = { id: x.student_id, name: x.student, roll: x.roll_no, cls: x.class, sec: x.section, fee: 0, fine: 0 }); if (x.kind === 'Fine') s.fine += x.balance; else s.fee += x.balance; });
  const rows = [...m.values()].sort((a, b) => (b.fee + b.fine) - (a.fee + a.fine));
  const tot = rows.reduce((a, r) => a + r.fee + r.fine, 0), secs = DF.cls ? secsOf(DF.cls).map(s => [s.id, s.name]) : [];
  AFTER.fn = () => {
    $('#dfF').onchange = e => { if (e.target.id === 'dfC') { DF.cls = e.target.value; DF.sec = ''; } if (e.target.id === 'dfS') DF.sec = e.target.value; if (e.target.id === 'dfK') DF.kind = e.target.value; route(); };
    const head = ['Roll', 'Name', 'Class', 'Fees due', 'Fines due', 'Total due'];
    const out = () => rows.map(r => [r.roll, r.name, r.cls + ' – ' + r.sec, r.fee, r.fine, r.fee + r.fine]);
    $('#dfX').onclick = () => go(async () => exportXlsx('fee_defaulters.xlsx', 'Defaulters', [[COLLEGE], ['FEE & FINE DEFAULTERS'], [], head, ...out(), [], ['', '', 'Total', '', '', tot]]));
    $('#dfP').onclick = () => printTable('FEE & FINE DEFAULTERS', [`Students: ${rows.length}`, `Total outstanding: ${rs(tot)}`], head, out());
  };
  return `<div class="row"><h2>Fee defaulters &amp; fines</h2><button type="button" id="dfX">Download Excel</button><button type="button" id="dfP">Print</button></div>
    <div class="card"><div class="row" style="margin:0" id="dfF"><select id="dfC">${optsHtml(opts('classes'), DF.cls, 'All classes')}</select>${DF.cls ? `<select id="dfS">${optsHtml(secs, DF.sec, 'All sections')}</select>` : ''}
      <select id="dfK">${optsHtml([['Fee', 'Fees only'], ['Fine', 'Fines only']], DF.kind, 'Fees and fines')}</select></div></div>
    <div class="grid">${statCards([['Students with dues', rows.length], ['Total outstanding', rs(tot)], ['Fees due', rs(rows.reduce((a, r) => a + r.fee, 0))], ['Fines due', rs(rows.reduce((a, r) => a + r.fine, 0))]])}</div>
    <div class="card">${table(rows, [{ h: 'Roll', v: r => r.roll }, { h: 'Name', html: 1, v: r => stuName(r.id, r.name) }, { h: 'Class', v: r => r.cls + ' – ' + r.sec },
      { h: 'Fees due', v: r => r.fee }, { h: 'Fines due', v: r => r.fine }, { h: 'Total due', html: 1, v: r => `<b class="Absent">${r.fee + r.fine}</b>` }])}</div>`;
}

/* ───────────── student search (admin & principal) and the full student profile ───────────── */
const searchCard = () => `<div class="card" id="ssCard"><h3>Find a student</h3><div class="row" style="margin:0"><input id="ssQ" type="search" placeholder="Type the student's name or roll number…" autocomplete="off" style="flex:1;min-width:220px"><button type="button" class="pri" id="ssGo">Search</button></div><div id="ssRes" class="sl" style="margin-top:12px"></div></div>`;
function wireSearch() {
  const inp = $('#ssQ'), out = $('#ssRes'); if (!inp) return;
  let t, seq = 0;
  const run = () => go(async () => {
    const q = inp.value.trim(), my = ++seq;
    if (!q) { out.innerHTML = ''; return; }
    const r = await api('/students/search?q=' + encodeURIComponent(q));
    if (my !== seq) return;
    out.innerHTML = r.length ? r.map(s => `<button type="button" class="sr" data-stu="${s.id}"><b>${esc(s.roll_no)}</b><span>${esc(s.name)}</span><small>${esc(s.class)} – ${esc(s.section)}${s.active ? '' : ' · inactive'}</small></button>`).join('') : '<p class="mut" style="grid-column:1/-1">No student found.</p>';
  });
  inp.oninput = () => { clearTimeout(t); t = setTimeout(run, 250); };
  inp.onkeydown = e => { if (e.key === 'Enter') { clearTimeout(t); run(); } };
  $('#ssGo').onclick = run;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-stu]');
  if (!b || !S.me || !['admin', 'principal'].includes(S.me.role)) return;
  e.preventDefault();
  go(() => openStudent(+b.dataset.stu));
});
async function openStudent(id) {
  mkCss();
  const p = await api(`/students/${id}/profile`), st = p.student, a = p.attendance, m = p.marks, pass = m.pass_pct, th = a.threshold, cn = { P: 0, A: 0, L: 0 };
  a.counts.forEach(c => { if (c.status === 'Absent') cn.A += c.n; else if (c.status === 'Leave') cn.L += c.n; else cn.P += c.n; });
  const ad = p.admission, adLab = { send: 'Send to board', withhold: 'Hold back', nomarks: 'No marks yet' };
  const ms = lastMonths(6), by = Object.fromEntries(a.monthly.map(r => [r.m, r.pct]));
  const typeBlocks = m.by_type.length ? m.by_type.map(t => `<div class="bx"><h4>${esc(t.type)} — overall ${pctPill(t.pct, pass)}</h4><div class="sub-pills">${t.subjects.map(s => `<span class="${s.failed ? 'Absent' : 'Present'}">${esc(s.name)} ${s.pct}%</span>`).join('')}</div>
      <small class="mut">${t.failed.length ? 'Failed: ' + esc(t.failed.join(', ')) : 'No failed paper'}</small></div>`).join('') : '<p class="mut">No marks have been entered for this student yet.</p>';
  const testRows = m.tests.length ? table(m.tests, [{ h: 'Date', v: t => t.date }, { h: 'Type', v: t => t.type }, { h: 'Test', v: t => t.title, wrap: 1 }, { h: 'Subject', v: t => t.subject },
    { h: 'Marks', v: t => t.absent ? 'Absent' : t.obtained == null ? '—' : `${t.obtained} / ${t.total}` }, { h: '%', html: 1, v: t => pctPill(t.pct, pass) }]) : '';
  const dlg = showDlg(`<h3>${esc(st.name)}</h3><p class="mut" style="margin:0">Roll no <b>${esc(st.roll_no)}</b> · Class <b>${esc(st.class)} – ${esc(st.section)}</b> · Username ${esc(st.username)} · Class incharge <b>${esc(p.incharge || '—')}</b>${st.active ? '' : ' · <span class="Absent">Inactive</span>'}</p>
    <div class="grid">${statCards([['Attendance', a.overall.pct == null ? '—' : a.overall.pct + '%'], ['Overall marks', m.overall.pct == null ? '—' : m.overall.pct + '%'], ['Failed subjects', m.overall.failed.length], ['Fees & fines due', rs(p.fees.outstanding)]])}</div>
    <h4>Result</h4>${typeBlocks}${testRows ? `<details style="margin-top:8px"><summary style="cursor:pointer;font-weight:600">All tests (${m.tests.length})</summary>${testRows}</details>` : ''}
    <h4>Attendance</h4><div class="bx"><p style="margin:0 0 6px">Present <b>${cn.P}</b> · Absent <b>${cn.A}</b> · Leave <b>${cn.L}</b> · Overall ${a.overall.pct == null ? '—' : `<b class="${a.overall.pct < th ? 'Absent' : 'Present'}">${a.overall.pct}%</b> (required ${th}%)`}</p>
      ${hbars(ms.map(k => ({ label: monLabel(k), value: by[k] ?? 0, txt: by[k] == null ? '—' : by[k] + '%' })), { max: 100, warn: th, line: th, fmt: v => v + '%' })}
      ${a.recent.length ? `<p class="mut" style="margin:10px 0 4px">Recent absences / leaves</p><div class="sub-pills">${a.recent.map(r => `<span class="${r.status}">${fmtD(r.date)} · ${r.status}</span>`).join('')}</div>` : ''}</div>
    <h4>Fees &amp; fines</h4><div class="bx">${p.fees.open.length ? p.fees.open.map(f => `<div class="bi"><span class="pill">${esc(f.kind)}</span> ${esc(f.title)}<span class="amt">${rs(f.balance)}</span></div>`).join('') + `<p class="tot">Total due <b>${rs(p.fees.outstanding)}</b></p>` : '<p style="margin:0">Nothing is due. ✓</p>'}</div>
    <h4>Admission to board</h4><div class="bx">${ad ? `<span class="decs ${ad.final}">${adLab[ad.final]}</span> <span class="mut">${ad.has ? `${ad.failed} failed paper(s) in ${ad.basis === 'all' ? 'all tests' : esc(ad.basis)} · allowed up to ${ad.max_fail}${ad.failed_names.length ? ' · failed: ' + esc(ad.failed_names.join(', ')) : ''}` : `No ${ad.basis === 'all' ? '' : esc(ad.basis) + ' '}marks entered yet`}${ad.override ? ' · decided by admin' + (ad.note ? ': ' + esc(ad.note) : '') : ''}</span>` : '<span class="mut">Not available</span>'}</div>
    ${p.pending_forms ? `<p class="mut">${p.pending_forms} form(s) not filled yet.</p>` : ''}
    <div class="row" style="margin:16px 0 0;justify-content:flex-end"><button type="button" id="spPr">Print profile</button><button type="button" class="pri cancel">Close</button></div>`, 'wide prof');
  $('.cancel', dlg).onclick = () => dlg.close();
  $('#spPr', dlg).onclick = () => profilePrint(p);
}
function profilePrint(p) {
  const st = p.student, a = p.attendance, m = p.marks, pass = m.pass_pct, ad = p.admission, cn = { P: 0, A: 0, L: 0 };
  a.counts.forEach(c => { if (c.status === 'Absent') cn.A += c.n; else if (c.status === 'Leave') cn.L += c.n; else cn.P += c.n; });
  const adLab = { send: 'Send to board', withhold: 'Hold back', nomarks: 'No marks yet' };
  const tr = (...c) => `<tr>${c.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`;
  printDoc(`<!doctype html><html><head><meta charset="utf-8"><title>Student profile</title><style>
    @page{size:A4;margin:12mm}body{font-family:Arial,Helvetica,sans-serif;color:#000;margin:0;font-size:12px}h1{text-align:center;font-size:19px;margin:0}h2{text-align:center;font-size:14px;margin:2px 0 10px;letter-spacing:1px}
    h3{font-size:13px;margin:14px 0 4px;border-bottom:1px solid #000;padding-bottom:2px}table{width:100%;border-collapse:collapse;font-size:11px}th,td{border:1px solid #000;padding:3px 5px;text-align:left}th{background:#e6e6e6}.k{display:grid;grid-template-columns:1fr 1fr;gap:2px 20px}
  </style></head><body><h1>${esc(COLLEGE)}</h1><h2>STUDENT PROFILE</h2>
  <div class="k"><div><b>Name:</b> ${esc(st.name)}</div><div><b>Roll no:</b> ${esc(st.roll_no)}</div><div><b>Class:</b> ${esc(st.class)} – ${esc(st.section)}</div><div><b>Class incharge:</b> ${esc(p.incharge || '—')}</div><div><b>Attendance:</b> ${a.overall.pct == null ? '—' : a.overall.pct + '%'} (P ${cn.P} · A ${cn.A} · L ${cn.L})</div><div><b>Overall marks:</b> ${m.overall.pct == null ? '—' : m.overall.pct + '%'} (pass mark ${pass}%)</div></div>
  <h3>Result by type of test</h3>${m.by_type.length ? `<table><thead><tr><th>Type</th><th>Overall %</th><th>Subjects</th><th>Failed</th></tr></thead><tbody>${m.by_type.map(t => tr(t.type, t.pct == null ? '' : t.pct + '%', t.subjects.map(s => `${s.name} ${s.pct}%`).join(', '), t.failed.join(', ') || '—')).join('')}</tbody></table>` : '<p>No marks entered.</p>'}
  <h3>All tests</h3>${m.tests.length ? `<table><thead><tr><th>Date</th><th>Type</th><th>Test</th><th>Subject</th><th>Marks</th><th>%</th></tr></thead><tbody>${m.tests.map(t => tr(t.date, t.type, t.title, t.subject, t.absent ? 'Absent' : t.obtained == null ? '' : `${t.obtained}/${t.total}`, t.pct == null ? '' : t.pct + '%')).join('')}</tbody></table>` : '<p>—</p>'}
  <h3>Fees &amp; fines</h3><p>Total due: <b>${rs(p.fees.outstanding)}</b>${p.fees.open.map(f => `<br>${esc(f.kind)}: ${esc(f.title)} — ${rs(f.balance)}`).join('')}</p>
  <h3>Admission to board</h3><p>${ad ? `<b>${adLab[ad.final]}</b> — ${ad.has ? `${ad.failed} failed paper(s) in ${ad.basis === 'all' ? 'all tests' : esc(ad.basis)}, allowed up to ${ad.max_fail}` : 'no marks entered yet'}` : '—'}</p>
  <p style="margin-top:30px">Printed on ${esc(fmtD(today()))}</p></body></html>`);
}

/* ───────────── principal dashboard ───────────── */
function principalDash(d, news) {
  AFTER.fn = wireSearch;
  const t = d.today, f = d.fees, th = S.me.threshold, pass = d.pass_pct, secs = d.sections || [];
  const pend = secs.filter(s => s.status !== 'marked'), pa = t.present + t.absent;
  const stats = statCards([['Students', d.counts.students], ['Teachers', d.counts.teachers], ['Classes', d.counts.classes], ['Sections', d.counts.sections]]);
  const attBox = chartCard("Teachers' attendance today", `<p style="margin:0 0 8px"><b>${secs.length - pend.length}</b> of <b>${secs.length}</b> classes are marked.</p>${pend.length
    ? pend.slice(0, 8).map(s => `<div class="asg"><b>${esc(s.class)} – ${esc(s.section)}</b><span>${esc(s.teacher || 'No class incharge')}</span><span class="chip wait">${s.status === 'partial' ? 'Partly marked' : s.status === 'noincharge' ? 'No incharge' : 'Not marked'}</span></div>`).join('') + (pend.length > 8 ? `<p class="mut">…and ${pend.length - 8} more</p>` : '')
    : '<p class="ok" style="margin:0">✓ Every class has marked attendance today.</p>'}<p style="margin:10px 0 0"><a href="#/attstatus">Open full status →</a></p>`, 'Today');
  const attToday = chartCard("Today's attendance", t.total ? donut([{ label: 'Present', value: t.present, c: 'var(--ok)' }, { label: 'Absent', value: t.absent, c: 'var(--bad)' }, { label: 'Leave', value: t.leave, c: 'var(--mut)' }],
    { center: pa ? Math.round(100 * t.present / pa) + '%' : '—', sub: 'present' }) : noData('No attendance marked today yet.'), `${t.total} records`);
  const byClass = chartCard('Attendance by class', hbars((d.byClass || []).filter(r => r.pct != null).map(r => ({ label: 'Class ' + r.label, value: r.pct })), { max: 100, warn: th, line: th, fmt: v => v + '%', empty: 'No attendance data yet.' }), 'Last 30 days');
  const low = chartCard('Low attendance', d.lowAtt && d.lowAtt.length ? d.lowAtt.map(s => `<div class="ml"><b>${stuLink(s.id, s.name)}</b><small>${esc(s.class)} – ${esc(s.section)}</small><span class="Absent">${s.pct}%</span></div>`).join('') : '<p style="color:var(--mut)">All students are above the required attendance.</p>', `Below ${th}%`);
  const prog = chartCard('Class results', (d.progress || []).length ? hbars(d.progress.map(r => ({ label: `${r.class} – ${r.section}`, value: r.avg_pct, c: r.avg_pct < pass ? 'var(--bad)' : 'var(--btn2)', txt: `${r.avg_pct}% · ${r.failed_students} failing` })), { max: 100 }) + '<p style="margin:10px 0 0"><a href="#/progress">Open class progress →</a></p>' : noData('No marks have been entered yet.'), 'Average % · students failing a paper');
  const feeCls = chartCard('Outstanding fees by class', hbars((d.feeByClass || []).map(r => ({ label: 'Class ' + r.label, value: r.n, c: 'var(--gold)' })), { fmt: rs, empty: 'No outstanding dues.' }), 'Rs');
  return hello('Here is how the college is doing today.') + searchCard() + `<div class="grid">${stats}</div>
    <div class="g2">${attBox}${attToday}</div><div class="g2">${attTrendCard(d.trend)}${byClass}</div><div class="g2">${prog}${low}</div>
    <h3 class="sect">Fees &amp; fines</h3><div class="g3">${feeDonutCard(f)}${feeCls}${feeKindsCard(d.feeKinds)}</div><p style="margin:-4px 0 18px"><a href="#/defaulters">See the list of defaulters →</a></p>` + upcoming(d) + news;
}

/* ───────────── pages, navigation, router ───────────── */
const ALL = ['admin', 'teacher', 'student', 'accounts', 'principal'], A = ['admin'], FEEROLES = ['admin', 'accounts'];
const PAGES = {
  dashboard: { roles: ALL, fn: dash },
  students: { roles: A, fn: accounts('student') },
  teachers: { roles: A, fn: accounts('teacher') },
  feestaff: { roles: A, fn: accounts('accounts') },
  users: { roles: A, fn: allAccounts },
  classes: { roles: A, fn: classesPage },
  sections: { roles: A, fn: sectionsPage },
  subjects: { roles: A, fn: subjectsPage },
  assignments: { roles: A, fn: teachingPage },
  incharge: { roles: A, fn: inchargePage },
  attendance: { roles: A, fn: attAdmin },
  reports: { roles: ['admin', 'principal'], fn: reportsPage },
  print: { roles: ['admin', 'teacher'], fn: printPage },
  fees: { roles: FEEROLES, fn: feesPage },
  forms: { roles: A, fn: formsAdmin },
  'form-responses': { roles: A, fn: formResponses },
  announcements: { roles: ['admin', 'teacher', 'student', 'principal'], fn: () => S.me.role === 'admin' ? annAdmin() : feedPage() },
  exams: { roles: A, fn: examsPage },
  notifications: { roles: ['admin', 'teacher', 'student', 'principal'], fn: notifPage },
  settings: { roles: A, fn: settingsPage },
  audit: { roles: A, fn: auditPage },
  mark: { roles: ['teacher', 'admin'], fn: markPage },
  timetable: { roles: ['admin', 'teacher', 'student', 'principal'], fn: timetablePage },
  marks: { roles: ['admin', 'principal', 'teacher'], fn: marksPage },
  progress: { roles: ['admin', 'principal', 'teacher'], fn: progressPage },
  admissions: { roles: ['admin', 'principal'], fn: admissionsPage },
  attstatus: { roles: ['admin', 'principal'], fn: attStatusPage },
  defaulters: { roles: ['admin', 'principal'], fn: defaultersPage },
  setup: { roles: A, fn: setupPage },
  fines: { roles: ['teacher'], fn: finesPage },
  'my-attendance': { roles: ['student'], fn: myAtt },
  'my-fees': { roles: ['student'], fn: myFeesPage },
  'my-forms': { roles: ['student'], fn: myFormsPage }
};
const NAV = {
  admin: [['dashboard', 'Dashboard'], ['students', 'Students'], ['teachers', 'Teachers'], ['feestaff', 'Fee accounts'], ['users', 'All accounts'], ['classes', 'Classes'], ['sections', 'Sections'], ['subjects', 'Subjects'],
    ['assignments', 'Assignments'], ['incharge', 'Class incharge'], ['attendance', 'Attendance'], ['mark', 'Mark attendance'], ['reports', 'Reports'], ['print', 'Print sheets'], ['fees', 'Fees & fines'], ['forms', 'Admission forms'],
    ['announcements', 'Announcements'], ['exams', 'Exams'], ['marks', 'Marks'], ['progress', 'Class progress'], ['admissions', 'Admissions'], ['attstatus', 'Attendance status'], ['timetable', 'Timetable'], ['notifications', 'Notifications'], ['settings', 'Settings'], ['audit', 'Audit log']],
  teacher: [['dashboard', 'Dashboard'], ['timetable', 'Timetable'], ['marks', 'Marks'], ['progress', 'Class progress'], ['mark', 'Mark attendance'], ['print', 'Print sheets'], ['fines', 'Fines'], ['announcements', 'Announcements'], ['notifications', 'Notifications']],
  student: [['dashboard', 'Dashboard'], ['my-attendance', 'My attendance'], ['timetable', 'Timetable'], ['my-fees', 'My fees'], ['my-forms', 'Forms'], ['announcements', 'Announcements'], ['notifications', 'Notifications']],
  accounts: [['dashboard', 'Dashboard'], ['fees', 'Fee records']],
  principal: [['dashboard', 'Dashboard'], ['attstatus', 'Attendance status'], ['reports', 'Attendance reports'], ['progress', 'Class progress'], ['marks', 'Marks'], ['admissions', 'Admissions'], ['timetable', 'Timetable'], ['defaulters', 'Fees & fines'], ['announcements', 'Announcements'], ['notifications', 'Notifications']]
};

function badge() {
  const a = $('nav a[data-k=notifications]');
  if (!a) return;
  api('/notifications').then(n => {
    const old = $('.badge', a);
    if (old) old.remove();
    const c = n.filter(x => !x.read_at).length;
    if (c) a.insertAdjacentHTML('beforeend', `<span class="badge">${c}</span>`);
  }).catch(() => {});
}

async function route() {
  if (!S.me) return;
  const key = location.hash.replace(/^#\/?/, '').split('?')[0] || 'dashboard';
  const pg = PAGES[key];
  if (!pg || !pg.roles.includes(S.me.role)) { location.hash = '#/dashboard'; return; }
  const main = $('#main');
  if (!main) return;
  const my = ++S.tok, changed = S.key !== key;
  S.key = key;
  AFTER.fn = null;
  for (const k in TB) delete TB[k];
  $$('nav a').forEach(a => a.classList.toggle('on', a.dataset.k === key || (key === 'form-responses' && a.dataset.k === 'forms')));
  if (changed) main.innerHTML = '<div class="sk h"></div><div class="sk"></div><div class="sk"></div>';
  try {
    await loadLookups();
    const html = await pg.fn();
    if (my !== S.tok) return;
    main.innerHTML = html;
    if (changed) window.scrollTo(0, 0);
    try { if (AFTER.fn) AFTER.fn(); } catch (e) { console.error(e); }
  } catch (e) {
    if (my !== S.tok || !S.me) return;
    main.innerHTML = `<div class="card"><p class="err">${esc(e.message)}</p></div>`;
  }
  badge();
}

/* ───────────── PAEC AI: floating study chatbot (students & teachers) ───────────── */
const BOT = `<svg viewBox="0 0 64 64" aria-hidden="true">
  <line x1="32" y1="6" x2="32" y2="14" stroke="#0a5c4a" stroke-width="3" stroke-linecap="round"/>
  <circle cx="32" cy="6" r="4" fill="#ebc872" stroke="#0a5c4a" stroke-width="2"/>
  <rect x="4" y="28" width="7" height="15" rx="3.5" fill="#ebc872" stroke="#0a5c4a" stroke-width="2"/>
  <rect x="53" y="28" width="7" height="15" rx="3.5" fill="#ebc872" stroke="#0a5c4a" stroke-width="2"/>
  <rect x="9" y="14" width="46" height="41" rx="15" fill="#ffffff" stroke="#0a5c4a" stroke-width="3"/>
  <rect x="15" y="24" width="34" height="19" rx="9.5" fill="#0a5c4a"/>
  <circle class="ai-bot-eye" cx="25" cy="33.5" r="3.8" fill="#7ff0cf"/>
  <circle class="ai-bot-eye" cx="39" cy="33.5" r="3.8" fill="#7ff0cf"/>
  <path d="M26 48.5 Q32 53 38 48.5" fill="none" stroke="#0a5c4a" stroke-width="2.8" stroke-linecap="round"/>
</svg>`;
const AI = { open: false, msgs: [], busy: false, left: null, limit: 30, up: null, upLimit: 5, att: null, reading: false, enabled: undefined, esc: null };

function readB64(file) {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(',')[1] || '');
    r.onerror = () => rej(new Error('The file could not be read.'));
    r.readAsDataURL(file);
  });
}
/* photo -> smaller JPEG (max 1280 px) so it uploads fast and stays under the size limits */
function resizeImage(file, maxSide = 1280, quality = 0.82) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onerror = () => reject(new Error('The image could not be read.'));
    r.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('This image could not be opened. Please use a JPG or PNG photo.'));
      img.onload = () => {
        const k = Math.min(1, maxSide / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k));
        const g = c.getContext('2d');
        g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        const out = c.toDataURL('image/jpeg', quality);
        if (out.length > 3.0e6) reject(new Error('This image is too large. Please use a smaller photo.')); else resolve(out);
      };
      img.src = String(r.result);
    };
    r.readAsDataURL(file);
  });
}

function fmtAI(t) {
  const il = x => x.replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>');
  const block = p => {
    let out = '', list = null;
    const close = () => { if (list) { out += '</' + list + '>'; list = null; } };
    p.split('\n').forEach(l => {
      const ul = l.match(/^\s*[-*•]\s+(.*)/), ol = l.match(/^\s*\d+[.)]\s+(.*)/);
      if (ul || ol) {
        const k = ul ? 'ul' : 'ol';
        if (list !== k) { close(); out += '<' + k + '>'; list = k; }
        out += '<li>' + il((ul || ol)[1]) + '</li>';
      } else { close(); if (l.trim()) out += '<p>' + il(l) + '</p>'; }
    });
    close();
    return out;
  };
  const s = esc(t).replace(/```(?:[a-z]*)\n?([\s\S]*?)```/g, (m, c) => '<pre>' + c.replace(/\n$/, '') + '</pre>');
  return s.split(/(<pre>[\s\S]*?<\/pre>)/).map(p => p.startsWith('<pre>') ? p : block(p)).join('');
}

function unmountChat() {
  const r = $('#aiRoot');
  if (r) r.remove();
  if (AI.esc) { document.removeEventListener('keydown', AI.esc); AI.esc = null; }
  document.body.style.overflow = '';
  AI.open = false;
}

function mountChat() {
  unmountChat();
  if (!S.me || !['student', 'teacher'].includes(S.me.role)) return;
  AI.msgs = []; AI.busy = false; AI.left = null; AI.enabled = undefined; AI.att = null; AI.up = null; AI.reading = false;
  const isT = S.me.role === 'teacher';
  const chips = isT
    ? ['Make a short quiz for my class', 'Explain a concept in simple words', 'Create lesson notes', 'Suggest a class activity']
    : ['Explain a topic in simple words', 'Help me solve a problem', 'Quiz me on a chapter', 'Give me exam study tips'];
  const root = document.createElement('div');
  root.id = 'aiRoot';
  root.innerHTML = `<button type="button" class="ai-fab" id="aiFab" aria-label="Open PAEC AI study assistant"><span class="ai-orb">${BOT}</span><span class="ai-lab">PAEC AI</span></button>
    <div class="ai-ov" id="aiOv"><section class="ai-win" role="dialog" aria-label="PAEC AI chat">
      <header class="ai-hd"><span class="ai-av">${BOT}</span>
        <div class="ai-ti"><b>PAEC AI</b><small><i class="ai-dot"></i>Study assistant · Online</small></div>
        <button type="button" class="ai-ib" id="aiNew" title="New chat" aria-label="Start a new chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 1 1-2.6-5.9"/><path d="M20 4v5h-5"/></svg></button>
        <button type="button" class="ai-ib" id="aiX" title="Close" aria-label="Close chat"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button></header>
      <div class="ai-body" id="aiBody" aria-live="polite"></div>
      <footer class="ai-ft"><div id="aiAtt" class="ai-att-row"></div><div class="ai-in"><button type="button" class="ai-attach" id="aiAttach" title="Attach a PDF or a photo (JPG / PNG)" aria-label="Attach a PDF or a photo"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21.4 11.1l-9.2 9.2a6 6 0 0 1-8.5-8.5l9.2-9.2a4 4 0 0 1 5.7 5.7l-9.2 9.2a2 2 0 0 1-2.8-2.8l8.5-8.5"/></svg></button><input type="file" id="aiFile" hidden accept="application/pdf,.pdf,image/jpeg,image/png,image/webp,.jpg,.jpeg,.png,.webp"><textarea id="aiTx" rows="1" maxlength="1000" placeholder="Type your question here..." aria-label="Your message"></textarea>
        <button type="button" class="ai-send" id="aiSend" aria-label="Send message"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></div>
        <small id="aiNote"></small></footer></section></div>`;
  document.body.appendChild(root);

  const ov = $('#aiOv'), body = $('#aiBody'), tx = $('#aiTx'), sendBtn = $('#aiSend');
  const bubble = (who, html, err) => `<div class="ai-m ${who}${err ? ' err' : ''}">${who === 'bot' ? `<span class="ai-av s">${BOT}</span>` : ''}<div class="ai-b">${html}</div></div>`;

  const attRow = () => {
    const a = AI.att, box = $('#aiAtt');
    if (AI.reading) { box.innerHTML = '<div class="ai-chip"><span class="ai-cn">Reading your file...</span></div>'; return; }
    box.innerHTML = a ? `<div class="ai-chip">${a.kind === 'image' ? `<img src="${a.dataUrl}" alt="">` : '<span class="ai-pdf">PDF</span>'}
      <span class="ai-cn" title="${esc(a.name)}">${esc(a.name)}${a.kind === 'pdf' ? ' · ' + a.pages + ' page' + (a.pages === 1 ? '' : 's') + (a.truncated ? ' (first part only)' : '') : ''}</span>
      <button type="button" id="aiDel" aria-label="Remove attachment">×</button></div>` : '';
  };
  const note = () => {
    const bits = [];
    if (AI.left != null) bits.push(`<b>${AI.left}</b> of ${AI.limit} messages`);
    if (AI.up != null) bits.push(`<b>${AI.up}</b> of ${AI.upLimit} uploads`);
    $('#aiNote').innerHTML = (bits.length ? bits.join(' · ') + ' left this hour<br>' : '') + 'AI can make mistakes. Please do not share personal information.';
    const off = AI.enabled === false || AI.left === 0;
    tx.disabled = off;
    sendBtn.disabled = AI.busy || AI.reading || off;
    $('#aiAttach').disabled = off || AI.busy || AI.reading || (AI.up === 0 && !AI.att);
    tx.placeholder = AI.enabled === false ? 'PAEC AI is not available yet' : AI.left === 0 ? 'Message limit reached for this hour' : AI.att ? 'Ask a question about your file...' : 'Type your question here...';
    attRow();
  };
  const render = () => {
    let h = bubble('bot', `Hello <b>${esc(S.me.name)}</b>! Welcome to PAEC AI. How can I help you today?`);
    if (!AI.msgs.length && AI.enabled !== false) h += `<div class="ai-chips">${chips.map(c => `<button type="button" data-q="${esc(c)}">${esc(c)}</button>`).join('')}</div>`;
    AI.msgs.forEach(m => { h += m.role === 'user' ? bubble('me', (m.att ? `<div class="ai-file">${esc(m.att)}</div>` : '') + esc(m.content).replace(/\n/g, '<br>')) : bubble('bot', m.err ? esc(m.content) : fmtAI(m.content), m.err); });
    if (AI.busy) h += `<div class="ai-m bot"><span class="ai-av s">${BOT}</span><div class="ai-b ai-ty"><i></i><i></i><i></i></div></div>`;
    if (AI.enabled === false) h += bubble('bot', 'PAEC AI has not been set up yet. Please ask the administrator.', 1);
    body.innerHTML = h;
    body.scrollTop = body.scrollHeight;
    note();
  };
  const autosize = () => { tx.style.height = 'auto'; tx.style.height = Math.min(tx.scrollHeight, 110) + 'px'; };

  const send = async text => {
    text = String(text == null ? tx.value : text).trim();
    if (!text && AI.att) text = 'Please explain this file and summarize the key points.';
    if (!text || AI.busy || AI.reading || AI.enabled === false || AI.left === 0) return;
    tx.value = ''; autosize();
    const first = AI.att && !AI.att.sent;
    AI.msgs.push({ role: 'user', content: text, att: first ? AI.att.name : null });
    if (AI.att) AI.att.sent = true;
    AI.busy = true; render();
    try {
      const hist = AI.msgs.filter(m => !m.err).slice(-10).map(m => ({ role: m.role, content: m.content }));
      const body = { messages: hist };
      if (AI.att && AI.att.kind === 'pdf') body.doc = { name: AI.att.name, text: AI.att.text };
      if (AI.att && AI.att.kind === 'image') body.image = { name: AI.att.name, dataUrl: AI.att.dataUrl };
      const r = await api('/chat', 'POST', body);
      AI.msgs.push({ role: 'assistant', content: r.reply });
      AI.left = r.left; AI.limit = r.limit;
      if (r.uploadsLeft != null) AI.up = r.uploadsLeft;
    } catch (e) {
      AI.msgs.push({ role: 'assistant', content: e.message || 'Something went wrong. Please try again.', err: 1 });
      if (e.status === 429 && /messages/.test(e.message || '')) AI.left = 0;
      if (e.status === 429 && /uploads/.test(e.message || '')) AI.up = 0;
    } finally { AI.busy = false; render(); if (!tx.disabled) tx.focus(); }
  };

  const addFile = async f => {
    if (!f) return;
    const fail = m => { AI.msgs.push({ role: 'assistant', content: m, err: 1 }); render(); };
    const isPdf = f.type === 'application/pdf' || /\.pdf$/i.test(f.name);
    const isImg = /^image\/(jpeg|png|webp)$/.test(f.type) || /\.(jpe?g|png|webp)$/i.test(f.name);
    if (!isPdf && !isImg) return fail('Please upload a PDF or a JPG / PNG photo.');
    if (AI.up === 0) return fail('You have used all your file uploads for this hour. Please try again later.');
    AI.reading = true; render();
    try {
      if (isImg) {
        if (f.size > 12e6) throw new Error('This photo is too large (maximum 12 MB).');
        AI.att = { kind: 'image', name: f.name, dataUrl: await resizeImage(f), sent: false };
      } else {
        if (f.size > 4e6) throw new Error('This PDF is too large (maximum 4 MB).');
        const r = await api('/chat/pdf', 'POST', { name: f.name, data: await readB64(f) });
        AI.att = { kind: 'pdf', name: r.name, text: r.text, pages: r.pages, truncated: r.truncated, sent: false };
        AI.up = r.uploadsLeft;
      }
    } catch (e) { AI.reading = false; if (e.status === 429) AI.up = 0; return fail(e.message || 'The upload failed. Please try again.'); }
    AI.reading = false; render(); tx.focus();
  };

  const open = async () => {
    AI.open = true;
    ov.classList.add('open');
    document.body.style.overflow = 'hidden';
    render();
    tx.focus();
    if (AI.enabled === undefined) {
      try { const s = await api('/chat/status'); AI.enabled = s.enabled; AI.left = s.left; AI.limit = s.limit; AI.up = s.uploadsLeft; AI.upLimit = s.uploadLimit; } catch { /* keep going */ }
      render();
    }
  };
  const close = () => { AI.open = false; ov.classList.remove('open'); document.body.style.overflow = ''; $('#aiFab').focus(); };

  $('#aiFab').onclick = open;
  $('#aiX').onclick = close;
  $('#aiNew').onclick = () => { if (AI.busy || AI.reading) return; AI.msgs = []; AI.att = null; render(); tx.focus(); };
  $('#aiAttach').onclick = () => $('#aiFile').click();
  $('#aiFile').onchange = e => { const f = e.target.files[0]; e.target.value = ''; addFile(f); };
  $('#aiAtt').onclick = e => { if (e.target.closest('#aiDel') && !AI.busy) { AI.att = null; render(); } };
  ov.onclick = e => { if (e.target === ov) close(); };
  body.onclick = e => { const b = e.target.closest('button[data-q]'); if (b) send(b.dataset.q); };
  sendBtn.onclick = () => send();
  tx.oninput = autosize;
  tx.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } };
  AI.esc = e => { if (e.key === 'Escape' && AI.open && !$('#dlg').open) close(); };
  document.addEventListener('keydown', AI.esc);
  note();
}

/* ───────────── theme, shell, login ───────────── */
function applyTheme(t) { if (t) document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }
function themeLabel() { return document.documentElement.getAttribute('data-theme') === 'dark' ? 'Light mode' : 'Dark mode'; }

function renderShell() {
  const r = S.me.role;
  $('#tools').innerHTML = `<span>${esc(S.me.name)} · ${esc(r === 'accounts' ? 'fee accounts' : r)}</span><button id="bTheme" type="button">${themeLabel()}</button><button id="bPw" type="button">Change password</button><button id="bOut" type="button">Sign out</button>`;
  $('#app').innerHTML = `<div class="shell" id="shell"><button class="menu" id="menu" type="button">☰ Menu</button>
    <nav>${NAV[r].filter(([k]) => !(r === 'teacher' && !(S.me.incharge && S.me.incharge.length) && ['mark', 'print', 'fines'].includes(k))).map(([k, l]) => `<a href="#/${k}" data-k="${k}">${l}</a>`).join('')}</nav><main id="main"></main></div>`;
  S.key = null;
  mountChat();
}

async function showLogin(msg) {
  S.me = null;
  unmountChat();
  S.alerted = 0;
  S.ff = null;
  const ad = $('#alertDlg');
  if (ad && ad.open) ad.close();
  const dd = $('#dlg');
  if (dd && dd.open) dd.close();
  $('#tools').innerHTML = '';
  $('#app').innerHTML = `<div class="card login"><h2>Sign in</h2><p style="text-align:center;color:var(--mut);margin:0 0 6px">PAEC Model College For Boys Chashma</p>
    <form id="lf"><label for="lu">Username</label><input id="lu" name="username" autocomplete="username" autocapitalize="none" required>
    <label for="lp">Password</label><input id="lp" name="password" type="password" autocomplete="current-password" required>
    <div class="err" id="lerr" role="alert">${esc(msg || '')}</div><button class="pri" style="width:100%;margin-top:10px">Sign in</button></form></div>`;
  const f = $('#lf');
  $('#lu').focus();
  f.onsubmit = async e => {
    e.preventDefault();
    const err = $('#lerr'), btn = $('button', f);
    err.textContent = '';
    btn.disabled = true;
    try {
      if (!S.csrf) S.csrf = (await api('/csrf')).csrf;
      const r = await api('/login', 'POST', Object.fromEntries(new FormData(f)));
      S.csrf = r.csrf;
      S.me = await api('/me');
      S.csrf = S.me.csrf;
      renderShell();
      route();
      showAlerts();
    } catch (x) { err.textContent = x.message; btn.disabled = false; }
  };
  try { S.csrf = (await api('/csrf')).csrf; } catch { /* retried on submit */ }
}

/* ───────────── global events (CSP-safe: no inline handlers) ───────────── */
document.addEventListener('click', e => {
  const th = e.target.closest('th[data-i]');
  if (th) {
    const w = th.closest('[data-tb]'), T = w && TB[w.dataset.tb];
    if (T) { const i = +th.dataset.i; T.sort = T.sort && T.sort.i === i ? { i, dir: -T.sort.dir } : { i, dir: 1 }; w.innerHTML = tableInner(w.dataset.tb); }
    return;
  }
  const b = e.target.closest('button[data-act]');
  if (b) {
    const w = b.closest('[data-tb]'), T = w && TB[w.dataset.tb];
    if (T && T.o.actions && T.o.actions.handle) { const id = +b.dataset.id; T.o.actions.handle(b.dataset.act, id, T.rows.find(r => r.id === id)); }
    return;
  }
  if (e.target.closest('#menu')) { $('#shell').classList.toggle('open'); return; }
  if (e.target.closest('nav a')) { const s = $('#shell'); if (s) s.classList.remove('open'); return; }
  if (e.target.closest('#bTheme')) {
    const next = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
    applyTheme(next);
    try { localStorage.setItem('sc.theme', next); } catch { /* ignore */ }
    $('#bTheme').textContent = themeLabel();
    return;
  }
  if (e.target.closest('#bPw')) {
    form('Change password', [['current', 'Current password', 'password'], ['password', 'New password (8+ characters)', 'password']], {}, v => api('/me/password', 'POST', v));
    return;
  }
  if (e.target.closest('#bOut')) {
    go(async () => { await api('/logout', 'POST'); S.csrf = ''; showLogin(); });
  }
});
window.addEventListener('hashchange', route);

/* ───────────── start ───────────── */
(async function boot() {
  try { applyTheme(localStorage.getItem('sc.theme') || ''); } catch { /* ignore */ }
  try {
    S.me = await api('/me');
    S.csrf = S.me.csrf;
  } catch { S.me = null; }
  if (!S.me) return showLogin();
  renderShell();
  route();
  showAlerts();
})();