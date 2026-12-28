/* Bài giảng HSK · Kiến Học Tập · phần 1: lõi, tổng quan, khởi động, từ vựng, bài khóa (dùng chung mọi bài, mọi giáo trình) */
const L = window.LESSON;
const M = L.meta || {};
/* dữ liệu bổ sung bản v2 (bai-NN/v2.js): mục tiêu ABCD, gợi ý khởi động, mẹo + lỗi ngữ pháp, đáp án vận dụng, tổng kết, hình, so sánh từ */
const V = window.V2 || {};
/* thông tin chung của bộ giáo trình (course.json, do build_lesson.py chèn vào) */
const C = Object.assign({ title: 'Giáo trình chuẩn HSK', short: 'HSK', brand: 'Kiến Học Tập', slogan: '', lessons: [] }, L.course || {});
const NV = L.vocab.length;
/* chế độ SƠ CẤP (HSK 1–2): course.json "level": "so-cap" → 6 trang, cửa sổ từ 2 tab, ngữ pháp nằm trong bài khóa, MiMi */
const SIMPLE = C.level === 'so-cap';
const mimi = ok => { if (window.MiMi && MiMi.el) ok ? MiMi.cheer() : MiMi.cry(); };
/* pinyin tô màu theo thanh: tách âm tiết, thanh 1–4 → t1..t4, thanh nhẹ → t0 */
const PY_SYL = /(zh|ch|sh|[bpmfdtnlgkhjqxrzcsyw])?([aeiouüvāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]+)(ng(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|n(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ])|r(?![aeiouüāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]))?/gi;
const TONE = { 'ā': 1, 'ē': 1, 'ī': 1, 'ō': 1, 'ū': 1, 'ǖ': 1, 'á': 2, 'é': 2, 'í': 2, 'ó': 2, 'ú': 2, 'ǘ': 2, 'ǎ': 3, 'ě': 3, 'ǐ': 3, 'ǒ': 3, 'ǔ': 3, 'ǚ': 3, 'à': 4, 'è': 4, 'ì': 4, 'ò': 4, 'ù': 4, 'ǜ': 4 };
const toneOf = s => { for (const c of s.toLowerCase()) if (TONE[c]) return TONE[c]; return 0; };
const pyTone = s => esc(s).replace(PY_SYL, m => `<span class="tn${toneOf(m)}">${m}</span>`);
const PFX = (C.short || 'hsk').replace(/\W/g, '').toLowerCase() + 'b' + (M.num || 0) + '-';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function store(k, v) { try { if (v === undefined) return localStorage.getItem(PFX + k); localStorage.setItem(PFX + k, v); } catch (e) { return null; } }
const AU = M.audio || { texts: [], words: [] };
const IMG = M.images || {};
const img = (f, style) => f ? `<img src="${esc(f)}" alt="" style="${style}" onerror="this.remove()">` : '';

/* nghĩa tiếng Việt của các dòng chỉ có tiếng Trung (parts/zhvi.json) */
const ZV = L.zhvi || {};
const zv = s => ZV[String(s ?? '').replace(/^🇨🇳\s*(📖\s*)?/, '').trim()] || '';
const zvHTML = s => zv(s) ? `<div class="zv">→ ${esc(zv(s))}</div>` : '';

/* hiển thị 1 dòng theo ký hiệu */
function line(l) {
  l = String(l);
  if (l.startsWith('🇨🇳')) return `<div class="cn zh">${esc(l.replace(/^🇨🇳\s*/, ''))}${zvHTML(l)}</div>`;
  if (l.startsWith('⚠️')) return `<div class="warn">${esc(l)}</div>`;
  if (l.startsWith('📌')) return `<div class="note">${esc(l)}</div>`;
  if (l.startsWith('✅')) return `<div class="concl">${esc(l)}</div>`;
  if (l.startsWith('↳')) return `<div class="arrow">${esc(l)}</div>`;
  return `<div>${esc(l)}</div>`;
}
const lines = arr => (arr || []).map(line).join('');

/* từ hiển thị (có thể có đính chính "fix") */
function W(i) {
  const v = L.vocab[i];
  if (v.fix) return { zh: v.fix.zh, py: v.fix.py, vi: v.fix.vi, pos: v.fix.pos };
  return { zh: v.zh, py: v.py, vi: v.vi, pos: v.pos };
}

/* ---------- audio ---------- */
/* tải trọn file vào bộ nhớ để tua chính xác (máy chủ không hỗ trợ Range); mở bằng file:// thì giữ nguyên src */
async function blobify(el, url) {
  try { const r = await fetch(url); if (!r.ok) return; const b = await r.blob(); el.src = URL.createObjectURL(b); } catch (e) { }
}
const WA = (AU.words || []).map(f => { const a = new Audio(f); blobify(a, f); return a; });
let waCur = null, waStop = null, waBtn = null, waRAF = 0;
WA.forEach(a => a.addEventListener('timeupdate', () => { if (a === waCur && waStop !== null && a.currentTime >= waStop) stopWord(); }));
const hasWordAudio = i => !!(L.vocab[i].audio && WA[L.vocab[i].af || 0]);
function stopWord() {
  if (waCur) waCur.pause(); waStop = null; cancelAnimationFrame(waRAF);
  if (waBtn) waBtn.classList.remove('playing'); waBtn = null;
}
function playWord(i, btn) {
  if (!hasWordAudio(i)) return;
  const v = L.vocab[i];
  stopWord(); if (window.lessonAudio) lessonAudio.pause();
  waCur = WA[v.af || 0];
  waCur.currentTime = v.audio[0]; waStop = v.audio[1]; waCur.play();
  if (btn) { waBtn = btn; btn.classList.add('playing'); }
  const tick = () => { if (waStop !== null && waCur.currentTime >= waStop) stopWord(); else waRAF = requestAnimationFrame(tick); };
  waRAF = requestAnimationFrame(tick);
}
let playAllTimer = 0;
function playAllWords(from = 0) {
  let i = from;
  const next = () => {
    while (i < NV && !hasWordAudio(i)) i++;
    if (i >= NV) return;
    const card = $(`.vcard[data-i="${i}"]`);
    $$('.vcard').forEach(c => c.style.outline = '');
    if (card) { card.style.outline = '3px solid var(--gold)'; card.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    playWord(i, card && $('.ico', card));
    const dur = (L.vocab[i].audio[1] - L.vocab[i].audio[0]) * 1000 + 700;
    i++; playAllTimer = setTimeout(next, dur);
  };
  next();
}

/* ---------- điều hướng ---------- */
const PAGES = SIMPLE ? [
  ['warm', '🌱 Khởi động'], ['vocab', '📚 Từ vựng'], ['text', '💬 Bài khóa'], ...((L.grammar || []).length ? [['gram', '📘 Ngữ pháp']] : []), ['quiz', '🎮 Trò chơi'], ['sum', '⭐ Tổng kết']
] : [
  ['home', 'Tổng quan'], ...((V.review || []).length ? [['review', 'Kiểm tra bài cũ 复习']] : []), ['warm', 'Khởi động 热身'], ['vocab', 'Từ vựng 生词'], ['text', 'Bài khóa 课文'],
  ['gram', 'Ngữ pháp 小语讲堂'], ['prac', 'Luyện tập 综合练习'], ['apply', 'Vận dụng 课堂活动'], ['quiz', 'Trò chơi'],
  ...(V.sum ? [['sum', 'Tổng kết 小结']] : []),
  ['table', `Bảng tra ${NV} từ`]
];
function go(id) {
  if (id === 'review' && typeof rvDeal === 'function' && $('#orb')) setTimeout(rvDeal, 30);
  if (!PAGES.find(p => p[0] === id)) id = PAGES[0][0];
  if (SIMPLE && window.MiMi && MiMi.el && $('section.page.on') && $('section.page.on').id !== id) MiMi.hop();
  $$('section.page').forEach(s => s.classList.toggle('on', s.id === id));
  $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.p === id));
  if (location.hash !== '#' + id) history.replaceState(null, '', '#' + id);
  window.scrollTo({ top: 0 });
}

/* ---------- TỔNG QUAN ---------- */
function renderHome() {
  const intro = L.intro || [];
  const ls = intro.findIndex(l => l.startsWith('Chú thích ký hiệu'));
  const parts = ls < 0 ? intro : intro.slice(0, ls);
  const legend = ls < 0 ? [] : intro.slice(ls + 1);
  const audioTxt = [...(AU.texts || []), ...(AU.words || [])].map(f => f.replace('.mp3', '')).join(', ');
  $('#home').innerHTML = `
  <div class="hero">
    <img src="../assets/logo.jpg" alt="Logo Kiến Học Tập">
    <div>
      <span class="tag gold">${esc(C.title.toUpperCase())}${M.unit_no ? ` · CHỦ ĐỀ ${esc(M.unit_no)} · ${esc(M.unit_zh)} – ${esc(M.unit_vi)}` : ''}</span>
      <div class="big">第${esc(M.num)}课 ${esc(M.title_zh)}</div>
      <div class="sub">Bài ${esc(M.num)} · ${esc(M.title_vi)}</div>
      <div class="meta">${M.chars ? `Bài khóa ${esc(M.chars)} chữ · ` : ''}${NV} từ mới · ${L.grammar.length} điểm ngữ pháp${audioTxt ? ` · Audio ${esc(audioTxt)}` : ''}</div>
      <div class="meta"><b>${esc(C.brand.toUpperCase())}</b> · ${esc(C.slogan)}</div>
    </div>
  </div>
  <h3>Lộ trình bài học</h3>
  <div class="steps">
    ${PAGES.slice(1).map((p, k) => `<div class="step" data-go="${p[0]}"><small>Bước ${k + 1}</small><b>${esc(p[1])}</b></div>`).join('')}
  </div>
  ${V.abcd ? `<div class="card abcd" style="margin-top:20px"><h3 style="margin-top:0">🎯 Học xong bài này, bạn sẽ làm được gì?</h3>
    <table class="t"><thead><tr><th style="width:34px">#</th><th>Làm được gì</th><th>Trong điều kiện</th><th>Đạt mức</th></tr></thead><tbody>
    ${V.abcd.map((o, k) => `<tr><td><b>${k + 1}</b></td><td>${esc(o.b)}</td><td>${esc(o.c)}</td><td>${esc(o.d)}</td></tr>`).join('')}</tbody></table></div>` : ''}
  <div class="card" style="margin-top:20px"><h3 style="margin-top:0">📋 Nội dung chính</h3>
    <ul>${(M.objectives || []).map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>`;
}

/* ---------- KHỞI ĐỘNG ---------- */
function renderWarm() {
  const w = L.textbook.warmup || [], VW = V.warm || [], LD = V.lead;
  /* 3 bước: câu hỏi → 💡 gợi ý có pinyin → ✅ đáp án + pinyin + giải thích */
  const hintHTML = (h, note) => `<div class="hint">${note ? `<div class="hint-n">${esc(note)}</div>` : ''}
    <div class="hint-w">${h.map(x => `<span class="pyw"><b class="zh">${esc(x[0])}</b><i>${esc(x[1])}</i><small>${esc(x[2])}</small></span>`).join('')}</div></div>`;
  const steps = (hint, ans) => `<div class="row stepbtn">
      ${hint ? `<button class="btn ghost sm" onclick="this.closest('.wq').classList.add('h1')">💡 Gợi ý (có pinyin)</button>` : ''}
      ${ans ? `<button class="btn sm" onclick="this.closest('.wq').classList.add('h1','h2')">✅ Xem đáp án</button>` : ''}
      <button class="btn ghost sm" onclick="this.closest('.wq').classList.remove('h1','h2')">↺ Ẩn lại</button></div>
    ${hint ? `<div class="st1">${hint}</div>` : ''}${ans ? `<div class="st2">${ans}</div>` : ''}`;
  const TW = L.textbook.twister;
  $('#warm').innerHTML = `
  ${SIMPLE ? `<div class="hero sm"><div><div class="big">第${esc(M.num)}课 ${esc(M.title_zh)}</div><div class="sub">Bài ${esc(M.num)} · ${esc(M.title_vi)}</div></div></div>
  ${(M.objectives || []).length ? `<div class="card goals"><h3 style="margin-top:0">🎯 Mục tiêu <span class="zh">目标</span></h3><ul>${M.objectives.map(o => `<li>${esc(o)}</li>`).join('')}</ul></div>` : ''}
  ${(V.review || []).length ? `<section id="review" class="rvwrap"></section>` : ''}` : ''}
  <h2 class="sec">Khởi động <span class="zh">${TW && !w.length ? '跟读绕口令' : '热身'}</span></h2>
  ${w.length ? `<p class="lead">Làm nóng chủ đề trước khi vào bài. Mỗi câu đi theo 3 bước: <b>đọc câu hỏi</b> → <b>💡 gợi ý</b> (từ khóa kèm pinyin) → <b>✅ đáp án</b> + giải thích ngắn.</p>` : ''}
  ${TW ? `<div class="card twister"><h3 style="margin-top:0">🗣 Đọc theo <span class="zh">跟读绕口令</span> ${TW.audio ? `<button class="btn sm" onclick="twPlay(this)" data-f="${esc(TW.audio)}">▶ Nghe</button>` : ''}</h3>
    ${(TW.lines || []).map(l => `<div class="twl"><div class="twpy">${pyTone(l.py)}</div><div class="zh twz">${esc(l.zh)}</div><div class="tr twv">${esc(l.vi)}</div></div>`).join('')}
    <div class="muted-s">Nghe một lượt, rồi đọc theo từng câu – nhanh dần.</div></div>` : ''}
  <div class="grid g2">
    ${w.map((x, k) => { const vw = VW[k] || {}; return `<div class="card wq">
      <span class="tag">${k + 1}</span>
      <div class="qt zh" style="margin-top:6px;font-size:19px">${esc(x.zh)}</div>
      <div class="vi-q tr" style="color:var(--muted)">${esc(x.vi)}</div>
      ${DD(k) ? ddHTML(DD(k), x.img || (k === 0 ? IMG.warm : '')) : img(x.img || (k === 0 ? IMG.warm : ''), 'width:100%;max-width:520px;display:block;margin:10px auto;border-radius:12px')}
      ${(x.blank || []).length ? `<div class="zh" style="margin:10px 0;font-size:18px">${x.blank.map(esc).join('<br>')}</div>` : ''}
      ${steps(vw.hint ? hintHTML(vw.hint, vw.hint_q) : '',
        x.answer ? `<div class="ans2"><div class="zh">${esc(x.answer)}</div>${vw.answer_py ? `<div class="pyline">${esc(vw.answer_py)}</div>` : ''}${vw.explain ? `<div class="expl">📌 ${esc(vw.explain)}</div>` : ''}
          ${(V.warm_imgs || [])[k] ? `<div class="phrow">${photosHTML(V.warm_imgs[k])}</div>${creditsHTML(V.warm_imgs[k].map(i => i.credit))}` : ''}</div>` : '')}
    </div>`; }).join('')}
  </div>
  ${M.lead_q ? `<div class="card wq"><h3 style="margin-top:0">❓ Câu hỏi dẫn nhập</h3>
    <div class="zh" style="font-size:19px">${esc(M.lead_q.zh)}</div>
    <div class="tr" style="color:var(--muted)">${esc(M.lead_q.vi)}</div>
    ${LD ? steps(hintHTML(LD.hint, 'Gợi ý mẫu câu:'), `<div class="ans2"><div class="lab" style="margin-top:0">Câu trả lời mẫu</div><div class="zh">${esc(LD.sample)}</div><div class="pyline">${esc(LD.sample_py)}</div><div class="expl">${esc(LD.sample_vi)}</div></div>`) : ''}</div>` : ''}`;
  ddInit($('#warm'));
}
let _twA = null;
function twPlay(b) {
  if (!_twA) { _twA = new Audio(b.dataset.f); blobify(_twA, b.dataset.f); }
  if (!_twA.paused) { _twA.pause(); b.textContent = '▶ Nghe'; return; }
  stopWord(); _twA.currentTime = 0; _twA.play(); b.textContent = '■ Dừng'; _twA.onended = () => b.textContent = '▶ Nghe';
}

/* ---------- KÉO THẢ TỪ VÀO ẢNH (V.drag: [{k, img?, opts:["A 照片",…], zones:[{x,y,w,h,a}] (% ảnh)}]) ----------
   đúng: ting ting + tung bông, ô xanh · sai: tiếng "è", ô và thẻ nháy đỏ, thẻ ở lại khay */
const DD = k => (V.drag || []).find(d => d.k === k);
let _ac = null, ddSel = null;
function sfx(ok) {
  try {
    const c = _ac || (_ac = new (window.AudioContext || window.webkitAudioContext)()), t = c.currentTime, g = c.createGain();
    g.connect(c.destination); g.gain.setValueAtTime(ok ? .28 : .14, t); g.gain.exponentialRampToValueAtTime(.001, t + (ok ? .7 : .5));
    (ok ? [[1046.5, 0], [1568, .13]] : [[170, 0], [130, .16]]).forEach(([f, d]) => {
      const o = c.createOscillator(); o.type = ok ? 'sine' : 'sawtooth'; o.frequency.value = f; o.connect(g); o.start(t + d); o.stop(t + d + (ok ? .45 : .26)); });
  } catch (e) {}
}
function confetti(el, n = 30) {
  const r = el.getBoundingClientRect(), C = ['#3d71a5', '#e6b54a', '#2f9e6b', '#d0465a', '#6093c6', '#4aa3e6', '#f08fc0'];
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'cf';
    s.style.cssText = `left:${r.left + Math.random() * r.width}px;top:${r.top + r.height / 2}px;background:${C[i % C.length]};--dx:${((Math.random() - .5) * 240).toFixed(0)}px;--dy:${(-70 - Math.random() * 150).toFixed(0)}px;--r:${(Math.random() * 720).toFixed(0)}deg`;
    document.body.appendChild(s); setTimeout(() => s.remove(), 1300);
  }
}
function ddHTML(d, src) {
  return `<div class="dd"><div class="dd-img"><img src="${esc(d.img || src)}" alt="" draggable="false">
    ${d.zones.map(z => `<div class="dz" data-a="${esc(z.a)}" style="left:${z.x}%;top:${z.y}%;width:${z.w}%;height:${z.h}%"></div>`).join('')}</div>
    <div class="dd-bank">${d.opts.map(o => `<span class="dc zh" draggable="true" data-t="${esc(o)}" data-a="${esc(String(o).trim().split(/\s+/)[0])}">${esc(o)}</span>`).join('')}</div>
    <div class="dd-st">Kéo thẻ từ vào đúng ô trên ảnh <span class="tr">(điện thoại: chạm thẻ rồi chạm ô)</span> · <b>0/${d.zones.length}</b>
      <button class="btn ghost sm" onclick="ddReset(this)">↺ Làm lại</button></div></div>`;
}
function ddFlash(el) { el.classList.remove('bad'); void el.offsetWidth; el.classList.add('bad'); setTimeout(() => el.classList.remove('bad'), 650); }
function ddDrop(z, c) {
  if (!z || !c || z.classList.contains('ok') || c.classList.contains('used')) return;
  const dd = z.closest('.dd'); if (c.closest('.dd') !== dd) return;
  c.classList.remove('sel'); ddSel = null;
  if (z.dataset.a !== c.dataset.a) { sfx(0); ddFlash(z); ddFlash(c); mimi(0); return; }
  z.classList.add('ok'); z.textContent = c.dataset.t; c.classList.add('used'); sfx(1); confetti(z); mimi(1);
  const n = dd.querySelectorAll('.dz.ok').length, N = dd.querySelectorAll('.dz').length;
  dd.querySelector('.dd-st b').textContent = `${n}/${N}` + (n === N ? ' 🎉 Hoàn thành!' : '');
  if (n === N) setTimeout(() => { confetti(dd.querySelector('.dd-img'), 90); sfx(1); }, 350);
}
function ddReset(b) {
  const dd = b.closest('.dd');
  dd.querySelectorAll('.dz').forEach(z => { z.className = 'dz'; z.textContent = ''; });
  dd.querySelectorAll('.dc').forEach(c => c.classList.remove('used', 'sel', 'bad'));
  dd.querySelector('.dd-st b').textContent = `0/${dd.querySelectorAll('.dz').length}`;
}
function ddInit(root) {
  if (!root || root._dd) return; root._dd = 1;
  root.addEventListener('dragstart', e => { const c = e.target.closest && e.target.closest('.dc'); if (c) { ddSel = c; e.dataTransfer.setData('text/plain', c.dataset.a); } });
  root.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('.dz'); if (z) { e.preventDefault(); z.classList.add('over'); } });
  root.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('.dz'); if (z) z.classList.remove('over'); });
  root.addEventListener('drop', e => { const z = e.target.closest && e.target.closest('.dz'); if (z) { e.preventDefault(); z.classList.remove('over'); ddDrop(z, ddSel); } });
  root.addEventListener('click', e => {
    const c = e.target.closest('.dc');
    if (c) { if (c.classList.contains('used')) return; if (ddSel) ddSel.classList.remove('sel'); ddSel = c; c.classList.add('sel'); return; }
    const z = e.target.closest('.dz'); if (z && ddSel) ddDrop(z, ddSel);
  });
}

/* ---------- TỪ VỰNG ---------- */
let vocabMode = 'grid', flashIdx = 0, flashOrder = L.vocab.map((_, i) => i);
function renderVocab() {
  const P = L.proper || [];
  $('#vocab').innerHTML = `
  <h2 class="sec">Từ vựng <span class="zh">生词</span></h2>
  <p class="lead">${NV} từ mới – ${SIMPLE ? 'nhấn vào thẻ để xem cách dùng, ví dụ, chữ Hán và tập viết theo nét. Màu pinyin theo thanh điệu: <span class="tn1">thanh 1</span> · <span class="tn2">thanh 2</span> · <span class="tn3">thanh 3</span> · <span class="tn4">thanh 4</span> · <span class="tn0">thanh nhẹ</span>.' : 'nhấn vào thẻ để xem đầy đủ: loại từ, cách dùng, cấu trúc, ví dụ, phân tích chữ Hán, giải nghĩa tổng thể, viết theo nét, từ gần nghĩa kèm bài tập và phần tóm tắt.'}${WA.length ? ' Nút ▶ để nghe từ.' : ''}</p>
  <div class="vfilter">
    <input id="vsearch" placeholder="Tìm chữ Hán, pinyin hoặc nghĩa…">
    <button class="btn ghost sm" id="vgrid-b">▦ Lưới</button>
    <button class="btn ghost sm" id="vflash-b">🃏 Flashcard</button>
    ${WA.length ? `<button class="btn sm" id="vplayall">▶ Nghe lần lượt ${NV} từ</button><button class="btn ghost sm" id="vstop">■ Dừng</button>` : ''}
  </div>
  <div id="vbox"></div>
  ${P.length ? `<h3>专有名词 · Tên riêng</h3><table class="t"><tbody>${P.map(p => `<tr><td class="zh">${esc(p.zh)}</td><td>${esc(p.py)}</td><td>${esc(p.vi)}</td></tr>`).join('')}</tbody></table>` : ''}
  ${(V.sum || {}).groups ? `<div class="card secsum" style="margin-top:16px"><h3 style="margin-top:0">📌 Tóm tắt từ vựng theo nhóm</h3>
    ${V.sum.groups.map(g => `<div class="lab">${esc(g[0])}</div><div class="chips">${g[1].map(z => { const i = L.vocab.findIndex((v, j) => v.zh === z || W(j).zh === z); return i < 0 ? '' : `<span class="chip" onclick="openWord(${i})"><b class="zh">${esc(W(i).zh)}</b><i>${esc(W(i).py)}</i><small>${esc(W(i).vi)}</small></span>`; }).join('')}</div>`).join('')}</div>` : ''}`;
  $('#vsearch').oninput = drawVocab;
  $('#vgrid-b').onclick = () => { vocabMode = 'grid'; drawVocab(); };
  $('#vflash-b').onclick = () => { vocabMode = 'flash'; drawVocab(); };
  if (WA.length) {
    $('#vplayall').onclick = () => { vocabMode = 'grid'; $('#vsearch').value = ''; drawVocab(); clearTimeout(playAllTimer); playAllWords(0); };
    $('#vstop').onclick = () => { clearTimeout(playAllTimer); stopWord(); $$('.vcard').forEach(c => c.style.outline = ''); };
  }
  drawVocab();
}
function drawVocab() {
  const box = $('#vbox');
  if (vocabMode === 'flash') return drawFlash();
  const q = ($('#vsearch').value || '').trim().toLowerCase();
  box.innerHTML = `<div class="vgrid">${L.vocab.map((v, i) => {
    const w = W(i);
    const hay = (w.zh + v.zh + w.py + w.vi + v.vi).toLowerCase();
    if (q && !hay.includes(q)) return '';
    return `<div class="vcard" data-i="${i}">
      <span class="n">${v.n}</span>
      ${hasWordAudio(i) ? `<button class="ico play" title="Nghe" data-play="${i}">▶</button>` : ''}
      <div class="w">${esc(w.zh)}</div><div class="py">${SIMPLE ? pyTone(w.py) : esc(w.py)}</div>
      <div class="m">${esc(w.vi)}</div>
      ${v.fix ? `<div style="text-align:center"><span class="tag gold">${esc(v.fix.tag || '⚠ Đính chính')}</span></div>` : ''}
      ${LP.length > 1 && v.af != null ? `<div style="text-align:center"><span class="tag">${esc((LP[v.af] || {}).title_zh || `课文 ${v.af + 1}`)}</span></div>` : ''}
    </div>`;
  }).join('')}</div>`;
}
function drawFlash() {
  const i = flashOrder[flashIdx], w = W(i), v = L.vocab[i];
  const ex = (v.fix && v.fix.ex ? v.fix.ex[0].zh : (v.examples.find(e => e.zh) || {}).zh) || '';
  $('#vbox').innerHTML = `
  <div class="flash"><div class="fcard" id="fc">
    <div class="face front"><div class="w">${esc(w.zh)}</div><small style="color:var(--muted)">Nhấn để lật thẻ</small></div>
    <div class="face back"><div class="py">${esc(w.py)}</div><div class="vi">${esc(w.vi)}</div><div class="pos">${esc(w.pos)}</div>
      <div class="zh" style="margin-top:10px;font-size:17px">${esc(ex)}</div></div>
  </div></div>
  <div class="row" style="justify-content:center;margin-top:14px">
    <button class="btn ghost" id="fprev">← Trước</button>
    ${hasWordAudio(i) ? '<button class="ico" id="fplay" style="width:42px;height:42px">▶</button>' : ''}
    <span class="score">${flashIdx + 1} / ${flashOrder.length}</span>
    <button class="btn ghost" id="fnext">Sau →</button>
    <button class="btn ghost" id="fshuf">🔀 Trộn</button>
    <button class="btn ghost" id="fdetail">Chi tiết</button>
  </div>`;
  $('#fc').onclick = () => $('#fc').classList.toggle('flip');
  $('#fprev').onclick = () => { flashIdx = (flashIdx - 1 + flashOrder.length) % flashOrder.length; drawFlash(); };
  $('#fnext').onclick = () => { flashIdx = (flashIdx + 1) % flashOrder.length; drawFlash(); };
  $('#fshuf').onclick = () => { flashOrder.sort(() => Math.random() - .5); flashIdx = 0; drawFlash(); };
  if ($('#fplay')) $('#fplay').onclick = e => playWord(i, e.currentTarget);
  $('#fdetail').onclick = () => openWord(i);
}

/* ---------- cửa sổ chi tiết từ ---------- */
let curWord = 0, curTab = 'use';
function openWord(i, tab) {
  curWord = i; if (tab) curTab = tab;
  const v = L.vocab[i], w = W(i), pv = (i + NV - 1) % NV, nx = (i + 1) % NV;
  /* sơ cấp: tab thứ 3 "Từ dễ nhầm & luyện tập" chỉ khi từ có phần supp */
  const hasSp = !!(window.SUPP || {})[v.zh];
  if (SIMPLE && !['use', 'char'].concat(hasSp ? ['syn'] : []).includes(curTab)) curTab = 'use';
  $('#modal').classList.add('on');
  $('#mbox').innerHTML = `
  <div class="mhead">
    <div class="w">${esc(w.zh)}</div>
    <div><div class="py">${SIMPLE ? pyTone(w.py) : esc(w.py)} ${hasWordAudio(i) ? '<button class="ico" id="mplay" title="Nghe">▶</button>' : ''}</div>
      <div class="vi">${esc(w.vi)}</div><div style="opacity:.85;font-size:14px">${esc(w.pos)} · Từ số ${v.n}/${NV}</div></div>
    <button class="x" onclick="closeWord()">✕</button>
  </div>
  <div class="mtabs">${(SIMPLE ? [['use', 'Cách dùng & ví dụ'], ['char', 'Chữ Hán & tập viết']].concat(hasSp ? [['syn', 'Từ dễ nhầm & luyện tập']] : []) : [['use', 'Cách dùng'], ['struct', 'Cấu trúc & ví dụ'], ['char', 'Phân tích chữ Hán'], ['syn', 'Từ gần nghĩa & bài tập'], ['teach', 'Tóm tắt']])
      .map(t => `<button data-t="${t[0]}" class="${t[0] === curTab ? 'on' : ''}">${t[1]}</button>`).join('')}</div>
  <div class="mbody" id="mbody"></div>
  <div class="mnav"><button class="btn ghost" onclick="openWord(${pv})">← ${esc(W(pv).zh)}</button>
    <button class="btn ghost" onclick="openWord(${nx})">${esc(W(nx).zh)} →</button></div>`;
  $$('.mtabs button').forEach(b => b.onclick = () => { curTab = b.dataset.t; openWord(curWord); });
  if ($('#mplay')) $('#mplay').onclick = e => playWord(i, e.currentTarget);
  $('#mbody').innerHTML = wordTab(i, curTab);
  if (curTab === 'char') initStrokes($('#mbody'));
}
/* viết theo nét (thư viện Hanzi Writer, dữ liệu nét tải từ mạng); không có mạng thì giữ chữ tĩnh */
function initStrokes(root) {
  if (!window.HanziWriter) { $$('.hwb', root).forEach(b => b.remove()); return; }
  /* màu nét lấy theo theme (tím / xanh) */
  const cs = getComputedStyle(document.documentElement), cv = (k, d) => (cs.getPropertyValue(k) || '').trim() || d;
  $$('.hw', root).forEach(el => {
    const ch = el.dataset.ch; el.textContent = '';
    const size = el.clientWidth || 110;
    const w = HanziWriter.create(el, ch, { width: size, height: size, padding: 6, strokeColor: cv('--pd', '#25517c'), radicalColor: '#c0392b', outlineColor: cv('--line', '#d7e5f3'),
      drawingColor: cv('--p', '#3d71a5'), highlightColor: cv('--gold', '#e6b54a'), strokeAnimationSpeed: 1, delayBetweenStrokes: 220, showCharacter: true,
      onLoadCharDataError: () => { el.textContent = ch; const b = el.parentNode.querySelector('.hwb'); if (b) b.remove(); } });
    const box = el.closest('.cw');
    box.querySelector('[data-hw="play"]').onclick = () => { w.cancelQuiz(); w.animateCharacter(); };
    box.querySelector('[data-hw="quiz"]').onclick = () => { w.hideCharacter(); w.quiz({ showHintAfterMisses: 2, onComplete: () => w.showCharacter() }); };
  });
}
function closeWord() { $('#modal').classList.remove('on'); stopWord(); }
function exHTML(e) {
  if (e.note) return line(e.note.replace(/^•\s*/, ''));
  return `<div class="ex"><div class="z">${esc(e.zh)}</div>${e.vi ? `<div class="v tr">→ ${esc(e.vi)}</div>` : ''}</div>`;
}
function fixBox(v) {
  if (!v.fix) return '';
  const f = v.fix;
  return `<div class="warn"><b>⚠ Đối chiếu với giáo trình:</b> ${esc(f.note || '')}</div>
  <div class="card" style="border-color:var(--gold)"><div class="lab">${esc(f.zh)} (${esc(f.py)}) – ${esc(f.pos)} – ${esc(f.vi)}</div>
    <ul>${(f.struct || []).map(s => `<li class="zh">${esc(s)}</li>`).join('')}</ul>
    ${(f.ex || []).map(exHTML).join('')}
    ${f.chars ? `<div class="note">${esc(f.chars)}</div>` : ''}</div>
  <div class="lab">Nội dung trong tài liệu gốc (chữ ${esc(v.zh)}):</div>`;
}
function wordTab(i, t) {
  const v = L.vocab[i];
  const er = (L.errata || []).find(e => e.w === v.zh);
  const sp = (window.SUPP || {})[v.zh];
  if (t === 'use' && SIMPLE) {
    /* cụm từ: structures của bài + supp.st (có nghĩa) không trùng; ví dụ: examples + supp.ex – không gắn nhãn */
    const ss = (v.structures || []).map(s => typeof s === 'string' ? s : s.s);
    const norm = x => String(x).split('→')[0].replace(/[\s+＋（）()…\.？?！!。，,、]/g, '');
    const st = sp ? (sp.st || []).filter(s => !ss.some(h => norm(h) === norm(s[0]))) : [];
    const stF = s => sp && (sp.st || []).find(x => norm(x[0]) === norm(s));
    const cl = ss.map(s => { const m = stF(s); return m ? [s, m[1], m[2]] : [s, zv(s)]; }).concat(st.map(s => [s[0], s[1], s[2]]));
    return `<div class="lab" style="margin-top:0">Loại từ</div><div>${esc(v.pos)}</div>
    <div class="lab">Cách dùng</div>${lines(v.usage)}
    ${cl.length ? `<div class="lab">Cụm từ hay gặp</div><ul>${cl.map(([s, m, g]) => `<li><span class="zh" style="font-size:17px">${esc(s)}</span>${m ? ` <span class="zv">→ ${esc(m)}</span>` : ''}${g ? `<div class="gram"><b>📐</b> ${esc(String(g).replace(/^\s*📐\s*/, ''))}</div>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="lab">Ví dụ</div>${(v.examples || []).map(exHTML).join('')}
    ${sp ? (sp.ex || []).map(e => exHTML({ zh: e[0], vi: e[1] })).join('') : ''}`;
  }
  if (t === 'syn' && SIMPLE) {
    if (!sp) return '';
    return `${(sp.syn || []).length ? `<div class="lab" style="margin-top:0">Từ gần nghĩa · dễ nhầm</div><div class="syn">${sp.syn.map(s => `<div class="synex"><b class="zh">${esc(s[0])}</b> <span style="color:var(--p)">${esc(s[1])}</span>
      <div>${esc(s[2])}</div><div class="ex"><div class="z">${esc(s[3])}</div><div class="v">→ ${esc(s[4])}</div></div></div>`).join('')}</div>` : ''}
      ${sp.tip ? `<div class="tips" style="margin-top:12px"><div>💡 ${esc(sp.tip)}</div></div>` : ''}
      ${(sp.quiz || []).length ? `<div class="lab">✍ Chọn từ đúng</div>${sp.quiz.map((q, k) => choiceQ(q[0], q[1], q[2], `${k + 1}.`, `Đáp án: ${q[2]} · ${q[3]}${(q[4] || zv(q[0])) ? ` · Dịch: ${q[4] || zv(q[0])}` : ''}`)).join('')}` : ''}`;
  }
  if (t === 'use') return `${fixBox(v)}${er ? `<div class="note"><b>✎ Đã đính chính so với tài liệu gốc:</b> ${esc(er.note)}</div>` : ''}
    <div class="lab">Loại từ / 词性</div><div>${esc(v.pos)}</div>
    <div class="lab">Cách dùng</div>${lines(v.usage)}
    <div class="lab">Giải nghĩa tổng thể</div>${lines(v.overall)}`;
  if (t === 'struct') {
    // Cấu trúc: chuỗi hoặc {s, g} (g = ghi chú ngữ pháp 📐); supp.st: [zh, vi] hoặc [zh, vi, g].
    const gram = g => g ? `<div class="gram"><b>📐 Ngữ pháp:</b> ${esc(g)}</div>` : '';
    const ss = v.structures.map(s => typeof s === 'string' ? { s } : s);
    const norm = x => String(x).split('→')[0].replace(/[\s+＋（）()…\.]|动词|名词|形容词|宾语|主语/g, '');
    const have = ss.map(o => norm(o.s)).filter(Boolean);
    const extra = sp ? sp.st.filter(s => { const k = norm(s[0]); return k && !have.some(h => h === k || (k.length > 1 && h.includes(k))); }) : [];
    return `${v.fix ? fixBox(v) : ''}
    <div class="lab">Cấu trúc & từ ghép thường gặp <span class="tag">Tài liệu</span></div>
    <ul>${ss.map(o => `<li><span class="zh" style="font-size:17px">${esc(o.s)}</span>${zv(o.s) ? ` <span class="zv">→ ${esc(zv(o.s))}</span>` : ''}${gram(o.g)}</li>`).join('')}</ul>
    ${extra.length ? `<div class="lab">Cấu trúc mở rộng <span class="tag add">Bổ sung</span></div>
    <ul>${extra.map(s => `<li><span class="zh" style="font-size:17px">${esc(s[0])}</span> → ${esc(s[1])}${gram(s[2])}</li>`).join('')}</ul>` : ''}
    <div class="lab">Ví dụ <span class="tag">Tài liệu</span></div>${v.examples.map(exHTML).join('')}
    ${sp ? `<div class="lab">Ví dụ mở rộng (bài khóa, giáo trình và câu bổ sung) <span class="tag add">Bổ sung</span></div>
    ${sp.ex.map(e => `<div class="ex add"><div class="z">${esc(e[0])}</div><div class="v">→ ${esc(e[1])}</div></div>`).join('')}` : ''}`;
  }
  if (t === 'char') return `${v.chars.groups.map(g => `
    <div class="chbox"><div class="cw"><div class="c hw" data-ch="${esc((String(g.ch).match(/[\u3400-\u9fff]/) || [g.ch])[0])}">${esc(g.ch)}</div>
      <div class="hwb"><button class="btn ghost sm" data-hw="play" title="Xem viết từng nét">▶ Xem viết</button><button class="btn ghost sm" data-hw="quiz" title="Tự viết theo nét">✍ Tập viết</button></div></div><div>${lines(g.lines)}</div></div>`).join('')}
    ${lines(v.chars.zh_summary)}`;
  if (t === 'syn') {
    const used = new Set();
    const findS = vi => {
      if (!sp) return null;
      const head = vi.trim().split(/[\s(（:：]/)[0];
      const k = sp.syn.findIndex((s, j) => !used.has(j) && s[0] === head);
      if (k < 0) return null; used.add(k); return sp.syn[k];
    };
    const synCard = s => `<div class="synex"><span class="tag add">Bổ sung</span> <b class="zh">${esc(s[0])}</b> <span style="color:var(--p)">${esc(s[1])}</span>
      <div>${esc(s[2])}</div><div class="ex"><div class="z">${esc(s[3])}</div><div class="v">→ ${esc(s[4])}</div></div></div>`;
    const cards = v.synonyms.map(s => {
      const m = findS(s.vi);
      return `<div><div class="zh" style="font-size:16.5px">${esc(s.vi)} <span class="tag">Tài liệu</span></div>${s.zh ? `<div class="cn zh">${esc(s.zh)}${zvHTML(s.zh)}</div>` : ''}${m ? synCard(m) : ''}</div>`;
    }).join('');
    const rest = sp ? sp.syn.filter((_, j) => !used.has(j)) : [];
    const cp = (V.cmp || {})[v.zh];
    return `<div class="row" style="justify-content:flex-end;margin-bottom:6px"><button class="btn ghost sm" onclick="$$('#mbody details').forEach(d=>d.open=true)">Mở tất cả</button><button class="btn ghost sm" onclick="$$('#mbody details').forEach(d=>d.open=false)">Đóng tất cả</button></div>
      ${cmpPairs(v.zh, cp)}
      ${mblk('📚 Từ gần nghĩa khác', `<div class="syn">${cards}${rest.map(s => `<div>${synCard(s)}</div>`).join('')}</div>`, false)}
      ${sp ? mblk('💡 Mẹo phân biệt', `<div>${esc(sp.tip)}</div>`, true, 'tips') : ''}
      ${mblk('✍ Bài tập', cmpLevels(cp) + (sp ? `<div class="lvl"><div class="lvh">④ Chọn từ đúng</div>${sp.quiz.map((q, k) => choiceQ(q[0], q[1], q[2], `${k + 1}.`, `Đáp án: ${q[2]} · ${q[3]}${zv(q[0]) ? ` · Dịch: ${zv(q[0])}` : ''}`)).join('')}</div>` : ''), false, 'ex-blk')}`;
  }
  if (t === 'teach') return teachHTML(L.teach[i]);
  return '';
}
/* khối bấm mở trong cửa sổ từ */
const mblk = (title, body, open, cls = '') => body ? `<details class="gsub ${cls}"${open ? ' open' : ''}><summary>${title}</summary><div class="gin">${body}</div></details>` : '';
/* mỗi cặp so sánh là 1 khối: bảng (Ngữ cảnh / Sắc thái / Văn thể) + 2 câu đối chiếu + bẫy hay gặp */
function cmpPairs(w, cp) {
  if (!cp) return '';
  return (cp.pairs || []).map((p, k) => mblk(`⚖ ${esc(w)} – ${esc(p.w)} <small class="cmph">${esc(p.py)} · ${esc(p.vi)}</small>`, `
    <table class="t cmpt"><thead><tr><th>Tiêu chí</th><th class="zh">${esc(w)}</th><th class="zh">${esc(p.w)}</th></tr></thead>
    <tbody>${p.diff.map(d => `<tr><td><b>${esc(d.k)}</b></td><td>${esc(d.a)}</td><td>${esc(d.b)}</td></tr>`).join('')}</tbody></table>
    <div class="cmpex">${p.ex.map((e, j) => `<div class="ex"><span class="tag ${j ? 'gold' : ''}">${esc(j ? p.w : w)}</span><div class="z">${esc(e[0])}</div><div class="v">→ ${esc(e[1])}</div></div>`).join('')}</div>
    ${p.trap ? `<div class="warn">⚠ <b>Bẫy hay gặp:</b> ${esc(p.trap)}</div>` : ''}`, k === 0)).join('');
}
/* bài tập 3 cấp: nhận biết → vận dụng → sáng tạo */
function cmpLevels(cp) {
  if (!cp) return '';
  const lv = cp.levels || {};
  return `<div class="lvl"><div class="lvh">① Nhận biết</div>${(lv.nb || []).map((q, k) => choiceQ(q.q, q.opts, q.a, `${k + 1}.`, `Đáp án: ${q.a} · ${q.why || ''}`)).join('')}</div>
    <div class="lvl"><div class="lvh">② Vận dụng – điền từ</div>${(lv.vd || []).map((q, k) => fillQ(q.q, [q.a], `${k + 1}.`).replace('</div></div>', `</div><div class="ans" style="font-family:var(--vi);color:var(--muted)">${esc(q.vi || '')}</div></div>`)).join('')}</div>
    ${lv.st ? `<div class="lvl"><div class="lvh">③ Sáng tạo – viết về bạn</div><div class="q"><div class="vi-q">${esc(lv.st.task)}</div>
      <input class="fill zh" style="width:100%;text-align:left;margin:8px 0" placeholder="Viết câu của bạn…">
      ${reveal('Xem câu mẫu')}<div class="ans">${esc(lv.st.sample)}<div style="font-family:var(--vi);color:var(--muted);font-weight:400">${esc(lv.st.vi)}</div></div></div></div>` : ''}`;
}
function teachHTML(tp) {
  return `<div class="lab">词性 / Loại từ</div><div>${esc(tp.pos)}</div>
    <div class="lab">用法 / Cách dùng</div>${lines(tp.usage)}
    <div class="lab">常用搭配 / Cụm từ thường gặp</div><ul>${tp.collocations.map(c => `<li class="zh">${esc(c)}${zv(c) ? ` <span class="zv">→ ${esc(zv(c))}</span>` : ''}</li>`).join('')}</ul>
    <div class="lab">例句 / Ví dụ</div>${tp.examples.map(exHTML).join('')}
    <div class="lab">字义简析 / Phân tích chữ</div>${lines(tp.chars)}`;
}

/* ---------- BÀI KHÓA (hỗ trợ nhiều phần, mỗi phần một file audio) ---------- */
const LP = (L.lesson.parts && L.lesson.parts.length) ? L.lesson.parts : [{ audio: 0 }];
let lessonMode = 'cont', lessonStop = null, lessonRAF = 0, curPart = 0;
const partSrc = {};
function kwWrap(text) {
  const words = L.vocab.map((v, i) => [W(i).zh, i]).sort((a, b) => b[0].length - a[0].length);
  let out = '', k = 0;
  while (k < text.length) {
    const hit = words.find(([w]) => text.startsWith(w, k));
    if (hit) { out += `<span class="kw" data-w="${hit[1]}" title="${esc(W(hit[1]).py + ' – ' + W(hit[1]).vi)}">${esc(hit[0])}</span>`; k += hit[0].length; }
    else { out += esc(text[k]); k++; }
  }
  return out;
}
/* hình bên phải mỗi đoạn bài khóa (V.figs[số đoạn]): ảnh thật của địa danh, sơ đồ; chỉ ghi tên ảnh – nguồn ảnh gom ở cuối trang */
function figHTML(pi, p = 0) {
  /* khóa figs: "số đoạn" (bài 1 bài khóa) hoặc "phần-đoạn" (bài có 2 bài khóa, vd. "1-0") */
  const F = V.figs || {}, f = F[p + '-' + pi] || (p === 0 ? F[pi] : null); if (!f) return '';
  if (f.kind === 'photos') return `<figure class="pfig n${f.items.length}">${photosHTML(f.items)}</figure>`;
  return '';
}
const photosHTML = items => (items || []).map(p => `<div class="ph zoom">${img(p.src, '')}<div class="phc"><b class="zh">${esc(p.zh)}</b><span class="tr">${esc(p.vi)}</span></div></div>`).join('');
/* nguồn ảnh (giấy phép CC yêu cầu ghi tác giả) – gom thành 1 dòng nhỏ cuối trang */
function creditsHTML(list) {
  const c = [...new Set(list.filter(Boolean))];
  return c.length ? `<details class="credits"><summary>Nguồn ảnh</summary>${c.map(x => `<div>${esc(x.replace(/^Ảnh:\s*/, ''))}</div>`).join('')}</details>` : '';
}
/* bấm ảnh / sơ đồ để phóng to */
function zoomFig(z) {
  const o = document.createElement('div'); o.className = 'zoombox';
  o.innerHTML = `<div class="zin">${z.innerHTML}</div>`; o.onclick = () => o.remove(); document.body.appendChild(o);
}
function partFile(p) { const a = LP[p].audio; return (a !== undefined && a !== null) ? (AU.texts || [])[a] : null; }
function renderText() {
  const S = L.lesson.sentences, tb = L.textbook;
  const hasAudio = LP.some((_, p) => partFile(p));
  const byPart = LP.map(() => []);
  S.forEach((s, i) => (byPart[s.part || 0] = byPart[s.part || 0] || []).push([s, i]));
  const partHTML = (rows, p) => {
    const paras = [];
    /* sơ cấp: hội thoại dạng bong bóng chat – người nói đầu tiên bên trái, người thứ hai bên phải… */
    const spSide = {}; rows.forEach(([s]) => { if (s.sp && !(s.sp in spSide)) spSide[s.sp] = Object.keys(spSide).length % 2 ? 'r' : 'l'; });
    rows.forEach(r => (paras[r[0].para] = paras[r[0].para] || []).push(r));
    /* giáo trình 3.0: mỗi bài khóa có 📍 bối cảnh → 🎧 nghe chọn đáp án → hội thoại (người nói) → 🗣 đọc phân vai trả lời */
    const P = LP[p] || {};
    const head = LP.length > 1 ? `<h3 class="zh part-h" style="margin-top:0">${esc(P.title_zh || `课文 ${p + 1}`)}${P.title_vi ? ` <small>${esc(P.title_vi)}</small>` : ''}
      ${partFile(p) ? `<button class="btn ghost sm" onclick="playPart(${p})">▶ Nghe cả bài khóa</button>` : ''}</h3>` : '';
    const scene = P.scene_zh ? `<div class="scene"><span>📍</span><div><div class="zh">${esc(P.scene_zh)}</div><div class="vi-s tr">${esc(P.scene_vi || '')}</div></div></div>` : '';
    const listen = (P.listen || []).length ? `<div class="pq"><div class="lab">🎧 Nghe hai lượt, chọn đáp án đúng</div>
      ${P.listen.map((q, k) => choiceQ(q.q, q.opts, q.a, `（${k + 1}）`, `Đáp án: ${(q.opts.find(o => o.startsWith(q.a)) || q.a)}${q.explain ? ' · ' + q.explain : ''}`)).join('')}</div>` : '';
    const read = (P.read || []).length ? `<div class="pq"><div class="lab">🗣 ${esc(P.read_title || 'Đọc phân vai, trả lời câu hỏi')}</div>
      ${P.read.map((q, k) => openQ(q.q, q.a, `（${k + 1}）`)).join('')}</div>` : '';
    const body = paras.map((pr, pi) => pr ? `<div class="prow${(figHTML(pi, p) ? ' hasf' : '')}"><div class="para">${pr.map(([s, i]) => `<span class="sent${s.t ? '' : ' noaudio'}${s.sp ? ' dlg' : ''}${SIMPLE && s.sp ? ' side-' + spSide[s.sp] : ''}" data-s="${i}">${s.sp ? `<b class="sp zh">${esc(s.sp)}</b><span class="sb">` : ''}<span class="z">${kwWrap(s.zh)}</span><button class="vt" data-vt="${i}" title="Hiện / ẩn bản dịch câu này">Dịch</button><span class="p">${SIMPLE ? pyTone(s.py) : esc(s.py)}</span><span class="v">${esc(s.vi)}</span>${s.sp ? '</span>' : ''}</span>`).join('')}</div>${figHTML(pi, p)}</div>` : '').join('');
    return `<div class="part" data-p="${p}"${p && LP.length > 1 ? ' hidden' : ''}>${head}${scene}${listen}<div class="ptext">${body}</div>${read}</div>`;
  };
  $('#text').innerHTML = `
  <h2 class="sec">Bài khóa <span class="zh">课文 · ${esc(M.title_zh)}</span></h2>
  <p class="lead">${M.chars ? `${esc(M.chars)} chữ` : `${L.lesson.sentences.length} câu`}${hasAudio ? ` · Audio ${esc((AU.texts || []).join(', '))}` : ''}${M.source ? ` · ${esc(M.source)}` : ''}. ${hasAudio ? 'Nhấn vào câu để nghe câu đó; ' : ''}chữ gạch chân là từ mới (nhấn để xem chi tiết).</p>
  ${LP.length > 1 ? `<div class="ptabs" role="tablist">${LP.map((P, k) => `<button class="ptab${k ? '' : ' on'}" role="tab" data-p="${k}" aria-selected="${!k}"><b class="zh">${esc(P.title_zh || `课文${k + 1}`)}</b><small>${esc(P.title_vi || `Bài khóa ${k + 1}`)}</small></button>`).join('')}</div>` : ''}
  ${hasAudio ? `<div class="player">
    <audio id="la" controls preload="auto"></audio>
    <label>Chế độ <select id="lmode"><option value="cont">Đọc liền</option><option value="one">Từng câu</option><option value="loop">Lặp câu</option></select></label>
    <label>Tốc độ <select id="lspeed"><option>0.75</option><option selected>1</option><option>1.25</option></select></label>
    <button class="btn ghost sm" id="lprev">⏮ Câu trước</button><button class="btn ghost sm" id="lnext">Câu sau ⏭</button>
  </div>` : ''}
  <div class="ttools">
    <span class="lab" style="margin:0">Bản dịch tiếng Việt:</span>
    <button class="btn ghost sm" id="vt-all">Hiện tất cả</button><button class="btn ghost sm" id="vt-none">Ẩn tất cả</button>
    <span class="muted-s">Mặc định ẩn – hãy đọc chữ Hán trước, kẹt câu nào thì bấm <b>Dịch</b> ở cuối câu đó.</span>
    ${V.figs ? `<label class="muted-s" style="margin-left:auto"><input type="checkbox" id="figon" checked> Hiện hình minh họa</label>` : ''}
  </div>
  <div class="lesson${V.figs ? ' hasfig' : ''}">
    ${V.figs ? '' : img(IMG.text, 'float:right;width:260px;max-width:40%;border-radius:14px;margin:0 0 10px 16px')}
    ${byPart.map((rows, p) => partHTML(rows, p)).join('')}
    ${M.source ? `<div style="color:var(--muted);text-align:right" class="zh">${esc(M.source)}</div>` : ''}
  </div>
  ${creditsHTML(Object.values(V.figs || {}).flatMap(f => (f.items || []).map(i => i.credit)))}
  ${(V.secsum || {}).text ? `<div class="card secsum" style="margin-top:16px"><h3 style="margin-top:0">📌 Tóm tắt bài khóa</h3>
    <ol>${V.secsum.text.map(t => `<li><span class="zh">${esc(t[0])}</span><div class="tr">${esc(t[1])}</div></li>`).join('')}</ol></div>` : ''}
  ${(M.comprehension || []).length ? `<div class="card" style="margin-top:16px"><h3 style="margin-top:0">🧠 Kiểm tra đọc hiểu nhanh</h3>
    ${M.comprehension.map((q, k) => `<div class="q"><div class="qt zh">${k + 1}. ${esc(q[0])}</div><button class="btn ghost sm" onclick="this.closest('.q').classList.toggle('show')">Xem đáp án</button><div class="ans">${esc(q[1])}</div></div>`).join('')}
  </div>` : ''}`;
  $$('#text .kw').forEach(el => el.onclick = e => { e.stopPropagation(); if (window.lessonAudio) lessonAudio.pause(); openWord(+el.dataset.w); });
  $$('#text .zoom').forEach(z => z.onclick = () => zoomFig(z));
  $$('#text .vt').forEach(b => b.onclick = e => { e.stopPropagation(); b.closest('.sent').classList.toggle('vshow'); });
  $('#vt-all').onclick = () => $$('#text .sent').forEach(s => s.classList.add('vshow'));
  $('#vt-none').onclick = () => { $$('#text .sent').forEach(s => s.classList.remove('vshow')); if (document.body.classList.contains('vi-on')) $('#tvi').click(); };
  if ($('#figon')) $('#figon').onchange = e => $('#text .lesson').classList.toggle('nofig', !e.target.checked);
  $$('#text .ptab').forEach(b => b.onclick = () => showPart(+b.dataset.p));
  if (!hasAudio) return;
  const a = $('#la'); window.lessonAudio = a;
  LP.forEach((_, p) => { const f = partFile(p); if (f) partURL(f); });
  setPart(0);
  a.addEventListener('play', () => { stopWord(); lessonLoop(); });
  $('#lmode').onchange = e => lessonMode = e.target.value;
  $('#lspeed').onchange = e => a.playbackRate = +e.target.value;
  $$('.sent').forEach(el => el.onclick = () => playSentence(+el.dataset.s));
  $('#lprev').onclick = () => playSentence(stepSentence(-1));
  $('#lnext').onclick = () => playSentence(stepSentence(1));
}
/* mỗi file audio bài khóa được tải trọn một lần (blob) để tua chính xác; mở bằng file:// thì dùng thẳng đường dẫn */
function partURL(f) {
  if (!partSrc[f]) partSrc[f] = fetch(f).then(r => r.ok ? r.blob() : null).then(b => b ? URL.createObjectURL(b) : f).catch(() => f);
  return partSrc[f];
}
/* ô tab ngang: mỗi lần chỉ hiện một bài khóa */
function syncPartTabs(p) {
  $$('#text .ptab').forEach(b => { const on = +b.dataset.p === p; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  $$('#text .part').forEach(d => d.hidden = LP.length > 1 && +d.dataset.p !== p);
}
function showPart(p) {
  if (window.lessonAudio && p !== curPart) lessonAudio.pause();
  syncPartTabs(p);
  if (window.lessonAudio && partFile(p)) setPart(p); else curPart = p;
}
/* nghe trọn một bài khóa (dùng cho câu hỏi nghe chọn đáp án) */
function playPart(p) {
  const go = () => { lessonStop = null; lessonAudio.currentTime = 0; lessonAudio.play(); };
  if (p !== curPart) setPart(p, go); else go();
  $('.player') && $('.player').scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function setPart(p, then) {
  const a = lessonAudio, f = partFile(p);
  if (!f) return;
  curPart = p; syncPartTabs(p);
  const rate = a.playbackRate || 1;
  partURL(f).then(url => {
    if (curPart !== p) return;
    if (a._url === url) { if (then) then(); return; }
    a._url = url; a.src = url;
    a.addEventListener('loadedmetadata', () => { a.playbackRate = rate; if (then) then(); }, { once: true });
  });
}
function partSentences() { return L.lesson.sentences.map((s, i) => [s, i]).filter(([s]) => (s.part || 0) === curPart && s.t); }
function stepSentence(d) {
  const ps = partSentences(); if (!ps.length) return 0;
  const t = lessonAudio.currentTime;
  let k = 0; ps.forEach(([s], j) => { if (t >= s.t[0] - 0.05) k = j; });
  return ps[Math.max(0, Math.min(ps.length - 1, k + d))][1];
}
function playSentence(i) {
  const s = L.lesson.sentences[i]; if (!s || !s.t) return;
  const go = () => { lessonAudio.currentTime = Math.max(0, s.t[0]); lessonStop = lessonMode === 'cont' ? null : i; lessonAudio.play(); };
  if ((s.part || 0) !== curPart) setPart(s.part || 0, go); else go();
}
let lastCur = -2;
function lessonTick() {
  const a = lessonAudio, S = L.lesson.sentences;
  const t = a.currentTime; let cur = -1;
  S.forEach((s, i) => { if ((s.part || 0) === curPart && s.t && t >= s.t[0] && t <= s.t[1] + 0.6) cur = i; });
  if (cur !== lastCur) {
    lastCur = cur;
    $$('.sent').forEach(el => el.classList.toggle('cur', +el.dataset.s === cur));
    const el = $(`.sent[data-s="${cur}"]`);
    if (el && !a.paused) el.scrollIntoView({ block: 'center', behavior: 'smooth' });
  }
  if (lessonStop !== null && S[lessonStop].t && t >= S[lessonStop].t[1]) {
    if (lessonMode === 'loop') a.currentTime = S[lessonStop].t[0];
    else { a.pause(); lessonStop = null; }
  }
}
function lessonLoop() {
  cancelAnimationFrame(lessonRAF);
  const a = lessonAudio;
  if (!a._tu) { a._tu = 1; a.addEventListener('timeupdate', lessonTick); a.addEventListener('seeked', lessonTick); }
  const tick = () => { lessonTick(); if (!a.paused) lessonRAF = requestAnimationFrame(tick); };
  lessonRAF = requestAnimationFrame(tick);
}
