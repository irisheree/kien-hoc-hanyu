/* Bài giảng HSK · Kiến Học Tập · phần 1: lõi, tổng quan, khởi động, từ vựng, bài khóa (dùng chung mọi bài, mọi giáo trình) */
const L = window.LESSON;
const M = L.meta || {};
/* dữ liệu bổ sung bản v2 (bai-NN/v2.js): mục tiêu ABCD, gợi ý khởi động, mẹo + lỗi ngữ pháp, đáp án vận dụng, tổng kết, hình, so sánh từ */
const V = window.V2 || {};
/* thông tin chung của bộ giáo trình (course.json, do build_lesson.py chèn vào) */
const C = Object.assign({ title: 'Giáo trình chuẩn HSK', short: 'HSK', brand: 'Kiến Học Tập', slogan: '', lessons: [] }, L.course || {});
const NV = L.vocab.length;
const PFX = (C.short || 'hsk').replace(/\W/g, '').toLowerCase() + 'b' + (M.num || 0) + '-';
const $ = (s, el = document) => el.querySelector(s);
const $$ = (s, el = document) => [...el.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function store(k, v) { try { if (v === undefined) return localStorage.getItem(PFX + k); localStorage.setItem(PFX + k, v); } catch (e) { return null; } }
const AU = M.audio || { texts: [], words: [] };
const IMG = M.images || {};
const img = (f, style) => f ? `<img src="${esc(f)}" alt="" style="${style}" onerror="this.remove()">` : '';

/* hiển thị 1 dòng theo ký hiệu */
function line(l) {
  l = String(l);
  if (l.startsWith('🇨🇳')) return `<div class="cn zh">${esc(l.replace(/^🇨🇳\s*/, ''))}</div>`;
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
const PAGES = [
  ['home', 'Tổng quan'], ...((V.review || []).length ? [['review', 'Kiểm tra bài cũ 复习']] : []), ['warm', 'Khởi động 热身'], ['vocab', 'Từ vựng 生词'], ['text', 'Bài khóa 课文'],
  ['gram', 'Ngữ pháp 注释'], ['prac', 'Luyện tập 练习'], ['apply', 'Vận dụng 运用'], ['quiz', 'Trò chơi'],
  ...(V.sum ? [['sum', 'Tổng kết 小结']] : []),
  ['table', `Bảng tra ${NV} từ`]
];
function go(id) {
  if (id === 'review' && typeof rvDeal === 'function' && $('#orb')) setTimeout(rvDeal, 30);
  if (!PAGES.find(p => p[0] === id)) id = 'home';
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
  $('#warm').innerHTML = `
  <h2 class="sec">Khởi động <span class="zh">热身</span></h2>
  <p class="lead">Làm nóng chủ đề trước khi vào bài. Mỗi câu đi theo 3 bước: <b>đọc câu hỏi</b> → <b>💡 gợi ý</b> (từ khóa kèm pinyin) → <b>✅ đáp án</b> + giải thích ngắn.</p>
  <div class="grid g2">
    ${w.map((x, k) => { const vw = VW[k] || {}; return `<div class="card wq">
      <span class="tag">${k + 1}</span>
      <div class="qt zh" style="margin-top:6px;font-size:19px">${esc(x.zh)}</div>
      <div class="vi-q tr" style="color:var(--muted)">${esc(x.vi)}</div>
      ${img(x.img || (k === 0 ? IMG.warm : ''), 'width:100%;max-width:520px;display:block;margin:10px auto;border-radius:12px')}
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
}

/* ---------- TỪ VỰNG ---------- */
let vocabMode = 'grid', flashIdx = 0, flashOrder = L.vocab.map((_, i) => i);
function renderVocab() {
  const P = L.proper || [];
  $('#vocab').innerHTML = `
  <h2 class="sec">Từ vựng <span class="zh">生词</span></h2>
  <p class="lead">${NV} từ mới – nhấn vào thẻ để xem đầy đủ: loại từ, cách dùng, cấu trúc, ví dụ, phân tích chữ Hán, giải nghĩa tổng thể, so sánh từ gần nghĩa kèm bài tập 3 cấp và phần tóm tắt.${WA.length ? ' Nút ▶ để nghe từ.' : ''}</p>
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
      <div class="w">${esc(w.zh)}</div><div class="py">${esc(w.py)}</div>
      <div class="m">${esc(w.vi)}</div>
      ${v.fix ? `<div style="text-align:center"><span class="tag gold">${esc(v.fix.tag || '⚠ Đính chính')}</span></div>` : ''}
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
  $('#modal').classList.add('on');
  $('#mbox').innerHTML = `
  <div class="mhead">
    <div class="w">${esc(w.zh)}</div>
    <div><div class="py">${esc(w.py)} ${hasWordAudio(i) ? '<button class="ico" id="mplay" title="Nghe">▶</button>' : ''}</div>
      <div class="vi">${esc(w.vi)}</div><div style="opacity:.85;font-size:14px">${esc(w.pos)} · Từ số ${v.n}/${NV}</div></div>
    <button class="x" onclick="closeWord()">✕</button>
  </div>
  <div class="mtabs">${[['use', 'Cách dùng'], ['struct', 'Cấu trúc & ví dụ'], ['char', 'Phân tích chữ Hán'], ['syn', 'So sánh & bài tập'], ['teach', 'Tóm tắt']]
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
  $$('.hw', root).forEach(el => {
    const ch = el.dataset.ch; el.textContent = '';
    const size = el.clientWidth || 110;
    const w = HanziWriter.create(el, ch, { width: size, height: size, padding: 6, strokeColor: '#25517c', radicalColor: '#c0392b', outlineColor: '#d7e5f3',
      drawingColor: '#3d71a5', highlightColor: '#e6b54a', strokeAnimationSpeed: 1, delayBetweenStrokes: 220, showCharacter: true,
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
  if (t === 'use') return `${fixBox(v)}${er ? `<div class="note"><b>✎ Đã đính chính so với tài liệu gốc:</b> ${esc(er.note)}</div>` : ''}
    <div class="lab">Loại từ / 词性</div><div>${esc(v.pos)}</div>
    <div class="lab">Cách dùng</div>${lines(v.usage)}
    <div class="lab">Giải nghĩa tổng thể</div>${lines(v.overall)}`;
  const sp = (window.SUPP || {})[v.zh];
  if (t === 'struct') {
    // Cấu trúc: chuỗi hoặc {s, g} (g = ghi chú ngữ pháp 📐); supp.st: [zh, vi] hoặc [zh, vi, g].
    const gram = g => g ? `<div class="gram"><b>📐 Ngữ pháp:</b> ${esc(g)}</div>` : '';
    const ss = v.structures.map(s => typeof s === 'string' ? { s } : s);
    const norm = x => String(x).split('→')[0].replace(/[\s+＋（）()…\.]|动词|名词|形容词|宾语|主语/g, '');
    const have = ss.map(o => norm(o.s)).filter(Boolean);
    const extra = sp ? sp.st.filter(s => { const k = norm(s[0]); return k && !have.some(h => h === k || (k.length > 1 && h.includes(k))); }) : [];
    return `${v.fix ? fixBox(v) : ''}
    <div class="lab">Cấu trúc & từ ghép thường gặp <span class="tag">Tài liệu</span></div>
    <ul>${ss.map(o => `<li><span class="zh" style="font-size:17px">${esc(o.s)}</span>${gram(o.g)}</li>`).join('')}</ul>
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
      return `<div><div class="zh" style="font-size:16.5px">${esc(s.vi)} <span class="tag">Tài liệu</span></div>${s.zh ? `<div class="cn zh">${esc(s.zh)}</div>` : ''}${m ? synCard(m) : ''}</div>`;
    }).join('');
    const rest = sp ? sp.syn.filter((_, j) => !used.has(j)) : [];
    const cp = (V.cmp || {})[v.zh];
    return `<div class="row" style="justify-content:flex-end;margin-bottom:6px"><button class="btn ghost sm" onclick="$$('#mbody details').forEach(d=>d.open=true)">Mở tất cả</button><button class="btn ghost sm" onclick="$$('#mbody details').forEach(d=>d.open=false)">Đóng tất cả</button></div>
      ${cmpPairs(v.zh, cp)}
      ${mblk('📚 Từ gần nghĩa khác', `<div class="syn">${cards}${rest.map(s => `<div>${synCard(s)}</div>`).join('')}</div>`, false)}
      ${sp ? mblk('💡 Mẹo phân biệt', `<div>${esc(sp.tip)}</div>`, true, 'tips') : ''}
      ${mblk('✍ Bài tập', cmpLevels(cp) + (sp ? `<div class="lvl"><div class="lvh">④ Chọn từ đúng</div>${sp.quiz.map((q, k) => choiceQ(q[0], q[1], q[2], `${k + 1}.`, `Đáp án: ${q[2]} · ${q[3]}`)).join('')}</div>` : ''), false, 'ex-blk')}`;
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
    <div class="lab">常用搭配 / Cụm từ thường gặp</div><ul>${tp.collocations.map(c => `<li class="zh">${esc(c)}</li>`).join('')}</ul>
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
  if (f.kind === 'geo') return `<figure class="pfig geo-f"><div class="ph zoom">${GEO_SVG}<div class="phc"><b class="zh">济南泉水是怎么形成的</b><span class="tr">Vì sao Tế Nam có nhiều suối</span></div></div></figure>`;
  return '';
}
const photosHTML = items => (items || []).map(p => `<div class="ph zoom">${img(p.src, '')}<div class="phc"><b class="zh">${esc(p.zh)}</b><span class="tr">${esc(p.vi)}</span></div></div>`).join('');
/* nguồn ảnh (giấy phép CC yêu cầu ghi tác giả) – gom thành 1 dòng nhỏ cuối trang */
function creditsHTML(list) {
  const c = [...new Set(list.filter(Boolean))];
  return c.length ? `<details class="credits"><summary>Nguồn ảnh</summary>${c.map(x => `<div>${esc(x.replace(/^Ảnh:\s*/, ''))}</div>`).join('')}</details>` : '';
}
const GEO_SVG = `<svg viewBox="0 0 640 300" role="img" aria-label="Sơ đồ hình thành suối Tế Nam" class="geo">
  <defs><pattern id="lime" width="24" height="12" patternUnits="userSpaceOnUse"><rect width="24" height="12" fill="#efe3c4"/><path d="M0 12H24M12 0V12" stroke="#d6c59a" stroke-width="1"/></pattern>
  <marker id="ar" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="#2f7fd1"/></marker></defs>
  <rect width="640" height="300" fill="#f6f9ff"/>
  <path d="M0 70 L50 30 L95 72 L150 38 L210 96 L300 140 L400 176 L640 176 L640 300 L0 300Z" fill="#cfe5c4"/>
  <path d="M0 96 L430 236 L430 286 L0 146Z" fill="url(#lime)" stroke="#b9a46e"/>
  <path d="M420 190 L640 190 L640 300 L380 300 L400 236Z" fill="#596c7f"/>
  <path d="M470 176 C480 182 560 182 580 176" fill="none" stroke="#8aa67c" stroke-width="2"/>
  <g stroke="#2f7fd1" stroke-width="3" fill="none" stroke-dasharray="7 6" marker-end="url(#ar)"><path d="M30 125 L200 180"/><path d="M210 186 L390 245"/></g>
  <g fill="#2f7fd1"><path d="M40 20 l-4 9 a4 4 0 1 0 8 0z"/><path d="M80 10 l-4 9 a4 4 0 1 0 8 0z"/><path d="M130 22 l-4 9 a4 4 0 1 0 8 0z"/></g>
  <g stroke="#2f7fd1" stroke-width="3" marker-end="url(#ar)"><path d="M520 232 L520 160"/><path d="M548 236 L556 162"/></g>
  <path d="M500 168 q20 -40 40 0 q20 -40 40 0" fill="none" stroke="#7bb8ee" stroke-width="3"/>
  <g fill="#8ea0b2"><rect x="586" y="146" width="16" height="30"/><rect x="606" y="136" width="20" height="40"/><rect x="462" y="150" width="14" height="26"/></g>
  <path d="M300 205 A40 40 0 0 1 336 180" fill="none" stroke="#b7791f" stroke-width="2"/>
  <g font-family="Noto Sans SC,Be Vietnam Pro,sans-serif" font-size="13" fill="#203141">
    <text x="8" y="292" font-weight="700">南</text><text x="610" y="292" font-weight="700" fill="#fff">北</text>
    <text x="10" y="58">山区</text>
    <text x="70" y="160" fill="#7a5d14">石灰岩（约4亿年前形成）</text>
    <text x="214" y="168" fill="#2f7fd1">地下水流向济南</text>
    <text x="340" y="196" fill="#b7791f">约30°</text>
    <text x="456" y="270" fill="#fff">火成岩 挡住了路</text>
    <text x="440" y="222" fill="#fff" font-size="12">积蓄起来</text>
    <text x="470" y="128" fill="#2f7fd1" font-weight="700">冲出地表 → 泉水</text>
    <text x="560" y="194" font-size="12">旧城 地势低</text>
  </g></svg>`;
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
    rows.forEach(r => (paras[r[0].para] = paras[r[0].para] || []).push(r));
    return `${LP.length > 1 ? `<h3 class="zh" style="margin-top:${p ? 26 : 0}px">${p + 1}. ${esc(LP[p].title_zh || '')}</h3>` : ''}
      ${paras.map((pr, pi) => pr ? `<div class="prow${(figHTML(pi, p) ? ' hasf' : '')}"><div class="para">${pr.map(([s, i]) => `<span class="sent${s.t ? '' : ' noaudio'}" data-s="${i}"><span class="z">${kwWrap(s.zh)}</span><button class="vt" data-vt="${i}" title="Hiện / ẩn bản dịch câu này">Dịch</button><span class="p">${esc(s.py)}</span><span class="v">${esc(s.vi)}</span></span>`).join('')}</div>${figHTML(pi, p)}</div>` : '').join('')}`;
  };
  $('#text').innerHTML = `
  <h2 class="sec">Bài khóa <span class="zh">课文 · ${esc(M.title_zh)}</span></h2>
  <p class="lead">${M.chars ? `${esc(M.chars)} chữ` : `${L.lesson.sentences.length} câu`}${hasAudio ? ` · Audio ${esc((AU.texts || []).join(', '))}` : ''}${M.source ? ` · ${esc(M.source)}` : ''}. ${hasAudio ? 'Nhấn vào câu để nghe câu đó; ' : ''}chữ gạch chân là từ mới (nhấn để xem chi tiết).</p>
  ${hasAudio ? `<div class="player">
    ${LP.length > 1 ? `<select id="lpart">${LP.map((p, k) => `<option value="${k}">${k + 1}. ${esc(p.title_zh || 'Phần ' + (k + 1))}</option>`).join('')}</select>` : ''}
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
  <div class="card" style="margin-top:16px"><h3 style="margin-top:0">🧠 Kiểm tra đọc hiểu nhanh</h3>
    ${(M.comprehension || []).map((q, k) => `<div class="q"><div class="qt zh">${k + 1}. ${esc(q[0])}</div><button class="btn ghost sm" onclick="this.closest('.q').classList.toggle('show')">Xem đáp án</button><div class="ans">${esc(q[1])}</div></div>`).join('')}
  </div>`;
  $$('#text .kw').forEach(el => el.onclick = e => { e.stopPropagation(); if (window.lessonAudio) lessonAudio.pause(); openWord(+el.dataset.w); });
  $$('#text .zoom').forEach(z => z.onclick = () => zoomFig(z));
  $$('#text .vt').forEach(b => b.onclick = e => { e.stopPropagation(); b.closest('.sent').classList.toggle('vshow'); });
  $('#vt-all').onclick = () => $$('#text .sent').forEach(s => s.classList.add('vshow'));
  $('#vt-none').onclick = () => { $$('#text .sent').forEach(s => s.classList.remove('vshow')); if (document.body.classList.contains('vi-on')) $('#tvi').click(); };
  if ($('#figon')) $('#figon').onchange = e => $('#text .lesson').classList.toggle('nofig', !e.target.checked);
  if (!hasAudio) return;
  const a = $('#la'); window.lessonAudio = a;
  LP.forEach((_, p) => { const f = partFile(p); if (f) partURL(f); });
  setPart(0);
  a.addEventListener('play', () => { stopWord(); lessonLoop(); });
  $('#lmode').onchange = e => lessonMode = e.target.value;
  $('#lspeed').onchange = e => a.playbackRate = +e.target.value;
  if ($('#lpart')) $('#lpart').onchange = e => setPart(+e.target.value);
  $$('.sent').forEach(el => el.onclick = () => playSentence(+el.dataset.s));
  $('#lprev').onclick = () => playSentence(stepSentence(-1));
  $('#lnext').onclick = () => playSentence(stepSentence(1));
}
/* mỗi file audio bài khóa được tải trọn một lần (blob) để tua chính xác; mở bằng file:// thì dùng thẳng đường dẫn */
function partURL(f) {
  if (!partSrc[f]) partSrc[f] = fetch(f).then(r => r.ok ? r.blob() : null).then(b => b ? URL.createObjectURL(b) : f).catch(() => f);
  return partSrc[f];
}
function setPart(p, then) {
  const a = lessonAudio, f = partFile(p);
  if (!f) return;
  curPart = p; if ($('#lpart')) $('#lpart').value = p;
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
