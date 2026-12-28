/* Bài giảng HSK 5 · phần 2: ngữ pháp, luyện tập, vận dụng, trò chơi, bảng tra, giáo án, khởi tạo (dùng chung mọi bài) */
const norm = s => String(s || '').replace(/[\s。，、！？.,!?；;：:“”"]/g, '');
const attr = s => esc(s).replace(/'/g, '&#39;');
const reveal = (txt = 'Xem đáp án') => `<button class="btn ghost sm" onclick="this.closest('.q').classList.toggle('show')">${txt}</button>`;
const multi = s => esc(s).replace(/\n/g, '<br>');

/* ô điền: thay mỗi chuỗi ___ bằng 1 input; answers = mảng đáp án theo thứ tự */
function fillQ(q, answers, label) {
  let k = 0;
  const html = multi(q).replace(/_{3,}|＿{2,}/g, () => `<input class="fill zh" data-k="${k++}" autocomplete="off">`);
  return `<div class="q" data-ans='${attr(JSON.stringify(answers))}'>
    <div class="qt zh">${label ? `<b>${esc(label)}</b> ` : ''}${html}</div>
    <div class="row" style="margin-top:6px"><button class="btn sm" onclick="checkFill(this)">Kiểm tra</button>${reveal()}</div>
    <div class="ans">${esc(answers.join(' / '))}</div></div>`;
}
function checkFill(btn) {
  const q = btn.closest('.q'), ans = JSON.parse(q.dataset.ans);
  $$('input.fill', q).forEach(inp => {
    const a = ans[+inp.dataset.k] ?? ans[0];
    const ok = String(a).split(/\s*\/\s*/).some(x => norm(inp.value) === norm(x));
    inp.classList.toggle('right', ok); inp.classList.toggle('wrong', !ok);
  });
  mimi(!$$('input.fill', q).some(i => i.classList.contains('wrong')));
}
/* trắc nghiệm: extra là văn bản thường (được escape) */
function choiceQ(q, opts, ans, label, extra = '') {
  return `<div class="q" data-a="${esc(ans)}"><div class="qt zh">${label ? `<b>${esc(label)}</b> ` : ''}${multi(q)}</div>
    <div class="opts">${opts.map(o => `<button class="opt zh" data-o="${esc(o)}" onclick="pick(this)">${esc(o)}</button>`).join('')}</div>
    <div class="ans">${esc(extra || ans)}</div></div>`;
}
function pick(b) {
  const q = b.closest('.q'), a = q.dataset.a, o = b.dataset.o;
  const ok = o === a || o.startsWith(a + '.') || o.startsWith(a + ' ') || o.startsWith(a + '．');
  b.classList.add(ok ? 'right' : 'wrong');
  if (ok) q.classList.add('show');
  mimi(ok);
}
const openQ = (q, a, label, btn = 'Đáp án gợi ý') => `<div class="q"><div class="qt zh">${label ? `<b>${esc(label)}</b> ` : ''}${multi(q)}</div>${reveal(btn)}<div class="ans">${multi(a)}</div></div>`;

/* ---------- NGỮ PHÁP ---------- */
/* khối đóng/mở: mỗi điểm ngữ pháp là 1 khối, bên trong các mục nhỏ bấm để mở */
const blk = (title, body, open, cls = '') => body ? `<details class="gsub ${cls}"${open ? ' open' : ''}><summary>${title}</summary><div class="gin">${body}</div></details>` : '';
/* (三) 词语辨析 – bảng 共同点 / 不同点 như sách + 做一做 bấm ✓ / × cho từng cột */
function discHTML(D, k) {
  const same = D.same ? `<tr><th class="dlab">共同点</th><td colspan="2"><div class="zh">${esc(D.same.zh)}</div><div class="tr">${esc(D.same.vi)}</div>
      ${D.same.ex ? `<div class="zh dex">如：${esc(D.same.ex)}</div>` : ''}</td></tr>` : '';
  const diff = (D.diff || []).map((d, j) => `<tr>${j === 0 ? `<th class="dlab" rowspan="${D.diff.length}">不同点</th>` : ''}
      <td><div class="zh">${j + 1}. ${esc(d.a)}</div><div class="tr">${esc(d.a_vi || '')}</div>${d.a_ex ? `<div class="zh dex">如：${esc(d.a_ex)}</div>` : ''}</td>
      <td><div class="zh">${j + 1}. ${esc(d.b)}</div><div class="tr">${esc(d.b_vi || '')}</div>${d.b_ex ? `<div class="zh dex">如：${esc(d.b_ex)}</div>` : ''}</td></tr>`).join('');
  const P = D.practice;
  const prac = P ? `<table class="t dprac"><thead><tr><th>${esc(P.title || '做一做')}</th><th class="zh">${esc(D.a)}</th><th class="zh">${esc(D.b)}</th></tr></thead><tbody>
    ${P.items.map((it, j) => `<tr data-a='${attr(JSON.stringify(it.a))}'><td class="zh">（${j + 1}）${multi(it.q)}</td>
      ${[D.a, D.b].map(w => `<td class="tick"><button class="tk" data-w="${esc(w)}" onclick="this.dataset.v=this.dataset.v==='1'?'0':'1';this.textContent=this.dataset.v==='1'?'✓':'×';this.classList.remove('right','wrong')">?</button></td>`).join('')}</tr>`).join('')}
    </tbody></table>
    <div class="row" style="margin-top:8px"><button class="btn sm" onclick="checkDisc(this)">Kiểm tra</button><button class="btn ghost sm" onclick="showDisc(this)">Xem đáp án</button>
      <span class="muted-s">Bấm vào ô để chọn ✓ (dùng được) hoặc × (không dùng được).</span></div>` : '';
  return `<details class="gblock"${k === 0 ? ' open' : ''}><summary><span class="tag gold">${k + 1}</span><span class="zh gz">${esc(D.a)} — ${esc(D.b)}</span></summary><div class="gbody">
    <table class="t disc"><thead><tr><th></th><th class="zh">${esc(D.a)}</th><th class="zh">${esc(D.b)}</th></tr></thead><tbody>${same}${diff}</tbody></table>
    ${prac ? blk('✍ 做一做 · Luyện tập', prac, true) : ''}</div></details>`;
}
function checkDisc(btn) {
  btn.closest('.gin').querySelectorAll('tbody tr').forEach(tr => {
    const a = JSON.parse(tr.dataset.a || '[]');
    tr.querySelectorAll('.tk').forEach(b => { const want = a.includes(b.dataset.w); const got = b.dataset.v === '1'; b.classList.toggle('right', want === got && b.dataset.v != null); b.classList.toggle('wrong', want !== got || b.dataset.v == null); });
  });
}
function showDisc(btn) {
  btn.closest('.gin').querySelectorAll('tbody tr').forEach(tr => {
    const a = JSON.parse(tr.dataset.a || '[]');
    tr.querySelectorAll('.tk').forEach(b => { const v = a.includes(b.dataset.w); b.dataset.v = v ? '1' : '0'; b.textContent = v ? '✓' : '×'; b.classList.add('right'); b.classList.remove('wrong'); });
  });
}
/* (二) 词语搭配 – bảng 4 nhóm như sách, nghĩa tiếng Việt bật/tắt, bài chọn từ nhỏ */
function collHTML() {
  const C_ = L.textbook.collocations || []; if (!C_.length) return '';
  const CV = V.coll_vi || {};
  const tbl = `<table class="t collb">${C_.map(c => `<tr class="ch"><th class="zh">${esc(c.head[0])}</th><th class="pl">+</th><th class="zh">${esc(c.head[1])}</th></tr>
    ${c.rows.map(r => { const vi = CV[r[0]] || CV[r[1]] || ''; return `<tr><td class="zh">${esc(r[0])}</td><td class="pl"></td><td class="zh">${esc(r[1])}${vi ? `<div class="tr">${esc(vi)}</div>` : ''}</td></tr>`; }).join('')}`).join('')}</table>`;
  const pr = (V.coll_prac || []).map((q, k) => choiceQ(q.q, q.opts, q.a, `${k + 1}.`, `Đáp án: ${q.a} · ${q.why}`)).join('');
  return `<details class="gblock" open><summary><span class="tag gold">搭配</span><span class="zh gz">词语搭配</span></summary><div class="gbody">${tbl}${pr ? blk('✍ Chọn từ kết hợp đúng', pr, false) : ''}</div></details>`;
}
/* SƠ CẤP: mỗi điểm 小语讲堂 nằm ngay dưới bài khóa của nó (grammar[].part = số 课文 0..), gọn: công thức · ví dụ · mẹo · lỗi · 练一练 */
function renderGramSimple() {
  const G = L.grammar, N = L.textbook.notes || [];
  const noteFor = g => N.find(n => n.zh === g.zh || n.zh.replace(/[（(].*$/, '') === g.zh);
  /* trang Ngữ pháp riêng (#gram): (一) giảng tất cả điểm ngữ pháp ở trên → (二) bài tập ở dưới; không chia theo 课文 */
  if (!$('#gram')) return;
  const head = g => `<summary><span class="tag gold">Điểm ${g.n}</span><span class="zh gz">${esc(g.zh)}</span><span>– ${esc(g.vi)}</span></summary>`;
  const theory = G.map((g, k) => {
    const x = (V.gram || {})[g.zh] || {};
    return `<details class="gblock"${k === 0 ? ' open' : ''}>${head(g)}<div class="gbody">
      <div class="lab" style="margin-top:0">Công thức</div><div class="row">${g.formula.split('｜').map(f => `<span class="bank"><span>${esc(f.trim())}</span></span>`).join('')}</div>
      <div class="lab">Cách dùng</div>${lines(g.usage)}
      <div class="lab">Ví dụ</div>${g.examples.map(exHTML).join('')}
      ${(x.tips || []).length ? `<div class="lab">💡 Mẹo ghi nhớ</div><div class="tips">${x.tips.map(t => `<div>${esc(t)}</div>`).join('')}</div>` : ''}
      ${(g.compare || []).length ? `<div class="lab">⚖ So sánh cho dễ nhớ</div><table class="t"><tbody>${g.compare.map(c => `<tr><td>${esc(c.vi)}</td>${c.zh ? `<td class="zh">${esc(c.zh)}</td>` : ''}</tr>`).join('')}</tbody></table>` : ''}
      ${(x.mistakes || []).length ? `<div class="lab">🚫 Lỗi hay gặp</div>${mistHTML(x.mistakes)}` : ''}
    </div></details>`;
  }).join('');
  const prac = G.map(g => {
    const x = (V.gram || {})[g.zh] || {}, n = noteFor(g);
    const qz = (x.quiz || []).map((q, j) => choiceQ(q[0], q[1], q[2], `${j + 1}.`, `Đáp án: ${q[2]} · ${q[3]}${q[4] ? ` · Dịch: ${q[4]}` : ''}`)).join('');
    const pr = n && n.practice ? n.practice.items.map((it, j) => openQ(`（${j + 1}）${it.q}`, it.a)).join('') : '';
    if (!qz && !pr) return '';
    return `<details class="gblock" open>${head(g)}<div class="gbody">
      ${qz ? `<div class="lab" style="margin-top:0">🎯 Chọn đáp án đúng</div>${qz}` : ''}
      ${pr ? `<div class="lab">✍ ${esc(n.practice.title || '练一练')}</div>${pr}` : ''}
    </div></details>`;
  }).join('');
  $('#gram').innerHTML = `<h2 class="sec">Ngữ pháp <span class="zh">小语讲堂</span></h2>
    <div class="row" style="margin-bottom:10px"><button class="btn ghost sm" onclick="$$('#gram details').forEach(d=>d.open=true)">Mở tất cả</button><button class="btn ghost sm" onclick="$$('#gram details').forEach(d=>d.open=false)">Đóng tất cả</button></div>
    <div class="pgram">${theory}
    ${prac ? `<h3 class="gsec">✍ Bài tập ngữ pháp <small>练习</small></h3>${prac}` : ''}</div>`;
}
function renderGram() {
  if (SIMPLE) return renderGramSimple();
  const G = L.grammar, N = L.textbook.notes || [];
  let D = L.textbook.discrimination; D = !D ? [] : Array.isArray(D) ? D : [D];
  const noteFor = g => N.find(n => n.zh === g.zh || n.zh.replace(/[（(].*$/, '') === g.zh);
  const usedNotes = new Set();
  const GC = V.gram_common;
  $('#gram').innerHTML = `
  <h2 class="sec">Ngữ pháp <span class="zh">小语讲堂</span></h2>
  <p class="lead">${G.length} điểm ngữ pháp trong mục 小语讲堂 · Lớp học của Tiểu Ngữ. Bấm vào từng khối để mở; bên trong bấm từng mục nhỏ để xem tiếp.</p>
  <div class="row" style="margin-bottom:10px"><button class="btn ghost sm" onclick="$$('#gram details').forEach(d=>d.open=true)">Mở tất cả</button><button class="btn ghost sm" onclick="$$('#gram details').forEach(d=>d.open=false)">Đóng tất cả</button></div>
  ${G.map((g, k) => {
    const n = noteFor(g) || N[k]; if (n) usedNotes.add(n);
    const x = (V.gram || {})[g.zh] || {};
    return `<details class="gblock"${k === 0 ? ' open' : ''}><summary><span class="tag gold">Điểm ${g.n}</span><span class="zh gz">${esc(g.zh)}</span><span class="gpy">${esc(g.py)}</span><span>– ${esc(g.vi)}</span></summary><div class="gbody">
      ${blk('📐 Công thức & cách dùng', `<div class="lab" style="margin-top:0">Loại từ</div><div>${esc(g.pos)}</div>
        <div class="lab">Công thức / 句型</div><div class="row">${g.formula.split('｜').map(f => `<span class="bank"><span>${esc(f.trim())}</span></span>`).join('')}</div>
        <div class="lab">Cách dùng</div>${lines(g.usage)}`, true)}
      ${blk('📝 Ví dụ', g.examples.map(exHTML).join(''), false)}
      ${blk('⚖ Phân biệt / 辨析', `<table class="t"><tbody>${g.compare.map(c => `<tr><td>${esc(c.vi)}</td><td class="zh">${esc(c.zh)}</td></tr>`).join('')}</tbody></table>`, false)}
      ${blk('💡 Mẹo dùng – ghi nhớ nhanh', (x.tips || []).map(t => `<div>${esc(t)}</div>`).join(''), false, 'tips')}
      ${blk('🚫 Lỗi hay gặp', mistHTML(x.mistakes), false)}
      ${x.ext ? blk(`🧭 ${esc(x.ext.title)}`, `<div class="note" style="margin-top:0">${esc(x.ext.note)}</div>
        <table class="t"><tbody>${x.ext.rows.map(r => `<tr><td class="zh" style="white-space:nowrap"><b>${esc(r[0])}</b></td><td>${esc(r[1])}</td><td>${esc(r[2])}</td><td class="zh">${esc(r[3])}</td></tr>`).join('')}</tbody></table>`, false) : ''}
      ${n ? noteBlocks(n) : ''}
    </div></details>`;
  }).join('')}
  ${N.filter(n => !usedNotes.has(n)).map(n => `<details class="gblock"><summary><span class="zh gz">${esc(n.zh)}</span></summary><div class="gbody">${noteBlocks(n)}</div></details>`).join('')}
  ${collHTML() ? `<h3 class="gsec">（二）词语搭配 <small>Kết hợp từ</small></h3>${collHTML()}` : ''}
  ${D.length ? `<h3 class="gsec">（三）词语辨析 <small>Phân biệt từ</small></h3>${D.map(discHTML).join('')}` : ''}
  ${GC ? `<h3 class="gsec">⚠ Lỗi hay gặp <small>Tổng hợp cả bài</small></h3>` : ''}
  ${GC ? `<details class="gblock"><summary><span class="tag gold">⚠</span><span class="gz2">${esc(GC.title)}</span></summary><div class="gbody">
    <table class="t"><thead><tr><th>Loại lỗi</th><th>❌ Sai</th><th>✅ Đúng</th><th>Vì sao</th></tr></thead><tbody>
    ${GC.rows.map(r => `<tr><td><b>${esc(r.k)}</b></td><td class="zh" style="color:var(--bad)">${esc(r.bad)}</td><td class="zh" style="color:var(--ok)">${esc(r.good)}</td><td>${esc(r.why)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
  <div class="card secsum" style="margin-top:16px"><h3 style="margin-top:0">📌 Tóm tắt ngữ pháp</h3>
    <table class="t"><tbody>${G.map(g => `<tr><td class="zh"><b>${esc(g.zh)}</b> <small>${esc(g.py)}</small></td><td>${esc(g.vi)}</td><td class="zh" style="font-size:15px">${esc(g.formula.split('｜')[0])}</td></tr>`).join('')}</tbody></table></div>`;
}
const mistHTML = M_ => M_ ? `<div class="mist">${M_.map(m => `<div class="mrow"><div class="bad zh">❌ ${esc(m.bad)}</div><div class="good zh">✅ ${esc(m.good)}</div><div class="why">${esc(m.why)}</div></div>`).join('')}</div>` : '';
/* phần chú thích + 练一练 của giáo trình, chia thành 2 mục nhỏ */
function noteBlocks(n) {
  const rules = (n.rules || []).map(r => `<div class="note"><div class="zh" style="font-size:17px">${esc(r.zh)}</div><div class="tr">${esc(r.vi)}</div></div>
      ${(r.ex || []).map((e, j) => `<div class="ex"><div class="z">（${j + 1}）${esc(e)}</div></div>`).join('')}`).join('');
  const prac = n.practice ? n.practice.items.map((it, j) => openQ(`（${j + 1}）${it.q}`, it.a)).join('') : '';
  return blk(`📖 Giáo trình · ${esc(n.title || n.zh)}`, rules, false) + blk(`✍ ${esc((n.practice || {}).title || '练一练')}`, prac, false);
}

/* ---------- LUYỆN TẬP ---------- */
function tbExercise(e) {
  const head = `<h3>Giáo trình · 练习 ${esc(e.n || '')}: ${esc(e.title)}</h3>`;
  const it = e.items || [];
  if (e.kind === 'fill') return head + (e.bank ? `<div class="bank">${e.bank.map(w => `<span>${esc(w)}</span>`).join('')}</div>` : '') + it.map((x, j) => fillQ(x.q, x.a, `${j + 1}.`)).join('');
  if (e.kind === 'choice') return head + it.map((x, j) => choiceQ(x.q, x.opts, x.a, `${j + 1}.`, `Đáp án: ${x.opts.find(o => o.startsWith(x.a)) || x.a}${x.explain ? ' · ' + x.explain : ''}`)).join('');
  if (e.kind === 'position') return head + it.map((x, j) => choiceQ(`${x.q}（${x.w}）`, ['A', 'B', 'C', 'D'], x.a, `${j + 1}.`, `Đáp án ${x.a}: ${x.full}`)).join('');
  if (e.kind === 'retell') return head + `<table class="t"><thead><tr><th>内容提示</th><th>重点词语</th><th>课文复述 (gợi ý)</th></tr></thead><tbody>
    ${e.retell.map(r => `<tr class="q" style="display:table-row"><td class="zh">${esc(r.hint)}</td><td class="zh" style="color:var(--p)">${esc(r.words)}</td>
      <td>${reveal('Xem bài mẫu')}<div class="ans">${esc(r.sample)}</div></td></tr>`).join('')}</tbody></table>`;
  if (e.kind === 'match') {
    const right = e.pairs.map(p => p[1]).map((r, k) => [r, (k * 7 + 3) % e.pairs.length]).sort((x, y) => x[1] - y[1]).map(x => x[0]);
    return head + `<div class="q"><div class="lab">Nối mỗi từ bên trái với một từ trong khung:</div>
      <div class="bank">${right.map(r => `<span>${esc(r)}</span>`).join('')}</div>
      <table class="t"><tbody>${e.pairs.map((p, j) => `<tr><td class="zh" style="width:45%">${j + 1}. ${esc(p[0])}</td><td><input class="fill zh" style="width:140px" placeholder="……"><div class="ans zh" style="margin:4px 0 0">${esc(p[0])} – ${esc(p[1])}</div></td></tr>`).join('')}</tbody></table>
      ${reveal('Hiện đáp án nối')}</div>`;
  }
  return head + it.map((x, j) => openQ(x.q, x.a, `${j + 1}.`)).join('');
}
function renderPrac() {
  const E = L.exercises, T = L.textbook.exercises || [], X = L.textbook.expansion;
  if (SIMPLE) {
    $('#prac').innerHTML = `
    <h2 class="sec">Luyện tập <span class="zh">综合练习 · 课堂活动</span></h2>
    <div class="row" style="margin-bottom:10px"><button class="btn ghost sm" onclick="$$('#prac .q').forEach(q=>q.classList.add('show'))">Hiện tất cả đáp án</button>
      <button class="btn ghost sm" onclick="$$('#prac .q').forEach(q=>q.classList.remove('show'))">Ẩn tất cả đáp án</button></div>
    ${T.map(tbExercise).join('')}
    <div id="apply"></div>`;
    return;
  }
  $('#prac').innerHTML = `
  <h2 class="sec">Luyện tập <span class="zh">综合练习</span></h2>
  <p class="lead">Phần A–C: bài ôn luyện (có đáp án). Các phần 练习 và 扩展: bài tập trong giáo trình, có đáp án tham khảo.</p>
  <div class="row" style="margin-bottom:10px"><button class="btn ghost sm" onclick="$$('#prac .q').forEach(q=>q.classList.add('show'))">Hiện tất cả đáp án</button>
    <button class="btn ghost sm" onclick="$$('#prac .q').forEach(q=>q.classList.remove('show'))">Ẩn tất cả đáp án</button></div>
  <h3>Ôn luyện · ${esc(E.A.title)}</h3>
  <div class="bank">${E.A.bank.map(w => `<span>${esc(w)}</span>`).join('')}</div>
  ${E.A.items.map((it, j) => fillQ(it.q, [it.a], `${j + 1}.`)).join('')}
  <h3>Ôn luyện · ${esc(E.B.title)}</h3>
  ${E.B.items.map((it, j) => choiceQ(it.q, it.opts, it.a, `${j + 1}.`)).join('')}
  <h3>Ôn luyện · ${esc(E.C.title)}</h3>
  ${E.C.items.map((it, j) => `<div class="q"><div class="vi-q"><b>${j + 1}.</b> ${esc(it.q)}</div>
    <input class="fill zh" style="width:100%;text-align:left;margin:8px 0" placeholder="Gõ câu tiếng Trung của bạn…">
    ${reveal('Xem câu tham khảo')}<div class="ans">${esc(it.a)}</div></div>`).join('')}
  ${T.map(tbExercise).join('')}
  ${X ? `<h3>扩展 · Phần mở rộng – Chủ đề ${esc(X.topic)}</h3>
  <div class="vgrid">${X.words.map(w => `<div class="vcard" style="cursor:default"><div class="w" style="font-size:28px">${esc(w[0])}</div><div class="py">${esc(w[1])}</div><div class="m">${esc(w[2])}</div></div>`).join('')}</div>
  ${X.practice ? `<div class="lab" style="margin-top:12px">${esc(X.practice.title)}</div>
  ${X.practice.items.map((it, j) => fillQ(it.q, it.a, `（${j + 1}）`)).join('')}` : ''}` : ''}`;
}

/* ---------- VẬN DỤNG ---------- */
/* hội thoại mẫu "A：… B：…" → mỗi lượt nói một dòng */
const dlgBR = t => esc(t).replace(/\s*(?:\\n|\n)?\s*\b([A-D])\s*[：:]\s*/g, (m, p, o) => (o ? '<br>' : '') + `<b>${p}：</b>`);
function renderApply() {
  const A = L.textbook.application || {};
  if (SIMPLE) {
    if (!$('#apply')) return;
    if (!A.background_zh && !(A.discussion || []).length) return;
    $('#apply').innerHTML = `<h3 class="gsec">🗣 课堂活动 <small>Luyện nói trên lớp</small></h3>
    <div class="card"><div class="zh" style="font-size:17.5px;line-height:1.9">${multi(A.background_zh || '')}</div>
      ${A.background_vi ? `<div class="tr" style="color:var(--muted);margin-top:4px">${multi(A.background_vi)}</div>` : ''}
      ${(A.discussion || []).map((d, k) => { const s = ((V.apply || {}).answers || [])[k]; return `<div class="q"><div class="qt zh">${(A.discussion.length > 1) ? `${k + 1}. ` : ''}${esc(d[0])}</div><div class="tr" style="color:var(--muted)">${esc(d[1] || '')}</div>
        ${s ? `${reveal('Hội thoại mẫu')}<div class="ans">${dlgBR(s.zh)}<div class="tr" style="font-family:var(--vi);color:var(--muted);font-weight:400;margin-top:4px">${dlgBR(s.vi)}</div></div>` : ''}</div>`; }).join('')}
      ${img(IMG.apply, 'width:100%;max-width:520px;border-radius:14px;margin-top:10px')}</div>`;
    return;
  }
  const saved = store('writing') || '';
  $('#apply').innerHTML = `
  <h2 class="sec">Vận dụng <span class="zh">课堂活动</span></h2>
  <div class="grid g2">
    <div class="card"><h3 style="margin-top:0">${esc(A.background_title || '活动要求 · Yêu cầu hoạt động')}</h3>
      <div class="zh" style="font-size:17.5px;line-height:1.9">${esc(A.background_zh)}</div>
      <div class="q" style="border:0;padding:0">${reveal('Xem bản dịch')}<div class="ans" style="font-family:var(--vi);color:var(--ink)">${esc(A.background_vi)}</div></div>
      ${img(IMG.apply, 'width:100%;border-radius:14px;margin-top:10px')}
    </div>
    <div class="card"><h3 style="margin-top:0" class="zh">${esc(A.discussion_title)}</h3>
      ${(A.discussion || []).map((d, k) => { const s = ((V.apply || {}).answers || [])[k]; return `<div class="q"><div class="qt zh">${k + 1}. ${esc(d[0])}</div><div class="tr" style="color:var(--muted)">${esc(d[1])}</div>
        ${s ? `${reveal('Câu trả lời mẫu')}<div class="ans">${dlgBR(s.zh)}<div class="tr" style="font-family:var(--vi);color:var(--muted);font-weight:400;margin-top:4px">${dlgBR(s.vi)}</div></div>` : ''}</div>`; }).join('')}
      ${M.apply_words ? `<div class="note">Gợi ý từ nên dùng: <span class="zh">${esc(M.apply_words)}</span></div>` : ''}
      ${(V.apply || {}).answers ? `<div class="muted-s">Câu trả lời mẫu chỉ là một cách nói – hãy tự trả lời trước, rồi mới mở để so sánh.</div>` : ''}
    </div>
  </div>
  ${(L.textbook.extra || []).map(x => `<div class="card"><h3 style="margin-top:0">${esc(x.title)}</h3>
    <div class="zh" style="font-size:17px;line-height:1.9">${multi(x.zh || '')}</div>${x.vi ? `<div class="tr" style="color:var(--muted);margin-top:6px">${multi(x.vi)}</div>` : ''}</div>`).join('')}
  <div class="card"><h3 style="margin-top:0">写一写 · Viết đoạn văn <span class="tag add">Bổ sung</span></h3>
    <div class="zh" style="font-size:17px">${esc(A.writing_zh)}</div><div style="color:var(--muted)">${esc(A.writing_vi)}</div>
    <textarea id="wr" placeholder="Viết đoạn văn của bạn ở đây…">${esc(saved)}</textarea>
    <div class="row"><span class="score" id="wcount"></span><span id="wused" class="zh"></span></div>
    ${(V.apply || {}).rubric ? `<div class="row" style="margin-top:10px"><button class="btn" id="wsubmit">📤 Nộp bài & tự chấm</button><span class="muted-s">Bài mẫu và tiêu chí chấm chỉ hiện sau khi bạn nộp bài.</span></div>
    <div id="wresult" style="display:none"></div>` : ''}
  </div>`;
  const need = +((A.writing_zh || '').match(/(\d+)字/) || [0, 100])[1];
  const stat = () => {
    const t = $('#wr').value;
    const n = (t.match(/[一-鿿]/g) || []).length;
    const used = L.vocab.map((_, i) => W(i).zh).filter(w => t.includes(w));
    /* điểm ngữ pháp: so phần chữ đầu của tên điểm (vd. "看上去／看起来" → 看上去, 看起来) */
    const keys = g => g.zh.split(/[／/、…（(＋+]/).map(x => x.trim()).filter(x => x.length > 1);
    const gp = L.grammar.filter(g => keys(g).some(k => t.includes(k))).map(g => g.zh);
    const gpE = (V.apply || {}).essay ? L.grammar.filter(g => keys(g).some(k => V.apply.essay.includes(k))).map(g => g.zh) : [];
    return { t, n, used, gp, gpE };
  };
  const upd = () => {
    const s = stat(); store('writing', s.t);
    $('#wcount').textContent = `${s.n} chữ Hán ${s.n >= need ? '✅ đạt yêu cầu' : `(cần ≥ ${need})`}`;
    $('#wused').textContent = s.used.length ? `· Đã dùng ${s.used.length} từ mới: ${s.used.join('、')}` : '';
  };
  $('#wr').oninput = upd; upd();
  if (!$('#wsubmit')) return;
  $('#wsubmit').onclick = () => {
    const s = stat(), R = V.apply.rubric;
    if (s.n < 20 && !confirm('Bài viết còn rất ngắn. Vẫn nộp để xem bài mẫu?')) return;
    const auto = [null, s.used.length >= 6 ? 3 : s.used.length >= 3 ? 2 : s.used.length ? 1 : 0, s.gp.length ? 2 : 0, s.n >= need ? 2 : s.n >= need / 2 ? 1 : 0];
    $('#wresult').style.display = 'block';
    $('#wresult').innerHTML = `<h3>📝 Tự chấm theo tiêu chí (thang 10)</h3>
      <table class="t"><thead><tr><th>Tiêu chí</th><th>Điểm tối đa</th><th>Yêu cầu</th><th>Điểm của bạn</th></tr></thead><tbody>
      ${R.map((r, k) => `<tr><td><b>${esc(r[0])}</b></td><td>${r[1]}</td><td>${esc(r[2])}${k === 1 ? `<br><small>Web đếm: ${s.used.length} từ mới</small>` : k === 2 ? `<br><small>Web thấy: ${s.gp.length ? esc(s.gp.join('、')) : 'chưa có điểm ngữ pháp nào'}</small>` : k === 3 ? `<br><small>Web đếm: ${s.n} chữ Hán</small>` : ''}</td>
        <td><input type="number" class="rs" min="0" max="${r[1]}" value="${auto[k] ?? ''}" style="width:60px"> ${auto[k] != null ? '<small>(gợi ý tự động)</small>' : ''}</td></tr>`).join('')}
      </tbody></table><div class="score" id="rtot" style="margin:8px 0"></div>
      <div class="lab">Bài mẫu tham khảo</div><div class="ex"><div class="z">${esc(V.apply.essay)}</div><div class="v">→ ${esc(V.apply.essay_vi)}</div></div>
      <div class="note">Đối chiếu: bài mẫu dùng ${L.vocab.map((_, i) => W(i).zh).filter(w => V.apply.essay.includes(w)).join('、')}${s.gpE.length ? ` và điểm ngữ pháp ${s.gpE.join('、')}` : ''}. Phần “Nội dung” và “Ngữ pháp” hãy tự đối chiếu với bài mẫu.</div>`;
    const tot = () => $('#rtot').textContent = `Tổng: ${$$('#wresult .rs').reduce((a, i) => a + (+i.value || 0), 0)} / 10`;
    $$('#wresult .rs').forEach(i => i.oninput = tot); tot();
    $('#wresult').scrollIntoView({ behavior: 'smooth' });
  };
}

/* ---------- TRÒ CHƠI (lớp nhỏ ~8 học viên: chia 2 đội, bảng điểm chung cho mọi trò) ---------- */
let quiz = null;
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
let TEAMS = (() => { try { return JSON.parse(store('teams')) || null; } catch (e) { return null; } })() || [{ n: 'Đội A', s: 0 }, { n: 'Đội B', s: 0 }];
let teamTurn = 0;
function saveTeams() { store('teams', JSON.stringify(TEAMS)); drawTeams(); }
function addPt(t, d = 1) { TEAMS[t].s = Math.max(0, TEAMS[t].s + d); saveTeams(); }
function drawTeams() {
  const b = $('#teams'); if (!b) return;
  b.innerHTML = TEAMS.map((t, k) => `<div class="team t${k}${teamTurn === k ? ' turn' : ''}">
    <input value="${esc(t.n)}" onchange="TEAMS[${k}].n=this.value;saveTeams()" aria-label="Tên đội">
    <div class="ts">${t.s}</div>
    <div class="row" style="justify-content:center"><button class="btn sm" onclick="addPt(${k},1)">+1</button><button class="btn ghost sm" onclick="addPt(${k},-1)">−1</button></div></div>`).join('')
    + `<div class="tmid"><div class="muted-s">Lượt</div><b>${esc(TEAMS[teamTurn].n)}</b><button class="btn ghost sm" onclick="teamTurn=1-teamTurn;drawTeams()">⇄ Đổi lượt</button><button class="btn ghost sm" onclick="if(confirm('Đặt lại điểm hai đội về 0?')){TEAMS.forEach(t=>t.s=0);saveTeams()}">↺ 0 – 0</button></div>`;
}
const GAMES = [
  ['quick', '⚡ Trắc nghiệm nhanh', '10 câu ngẫu nhiên.'],
  ['match', '🧩 Ghép cặp kéo thả', 'Kéo chữ Hán vào đúng nghĩa.'],
  ['race', '🏁 Đua điền từ', 'Điền từ vào câu có chỗ trống.'],
  ['guess', '🎭 Đố bạn', '1 bạn diễn tả bằng tiếng Trung, bạn khác đoán – 60 giây.'],
  ['bingo', '🎯 Bingo từ vựng', 'Phiếu 4×4 – nghe nghĩa, khoanh chữ Hán.'],
  ['memory', '🃏 Lật thẻ trí nhớ', 'Lật 2 thẻ: chữ Hán và nghĩa khớp nhau thì ăn.'],
  ['order', '🧱 Xếp câu', 'Bấm các mảnh theo đúng thứ tự thành câu.']
  /* sơ cấp: 7 trò (bingo cần ≥16 từ); bản thường giữ 5 trò cũ */
].filter(g => SIMPLE ? (g[0] !== 'bingo' || L.vocab.length >= 16) : !['memory', 'order'].includes(g[0]));
function renderQuiz() {
  $('#quiz').innerHTML = `
  <h2 class="sec">Trò chơi ôn từ <span class="zh">游戏</span></h2>
  <div class="row gmode"><span class="lab" style="margin:0">Cách chơi:</span>
    <button class="btn sm${GROUP ? ' ghost' : ''}" data-m="0">👤 Không chia nhóm</button><button class="btn sm${GROUP ? '' : ' ghost'}" data-m="1">👥 Chia 2 nhóm (tính điểm)</button></div>
  <div class="teams" id="teams"${GROUP ? '' : ' style="display:none"'}></div>
  <div class="gtabs">${GAMES.map(g => `<button data-g="${g[0]}"><b>${g[1]}</b><small>${g[2]}</small></button>`).join('')}</div>
  <div class="card" id="gbox" style="margin-top:14px"></div>`;
  drawTeams();
  $$('.gtabs button').forEach(b => b.onclick = () => openGame(b.dataset.g));
  $$('.gmode button').forEach(b => b.onclick = () => { GROUP = b.dataset.m === '1'; store('group', GROUP ? '1' : '0'); renderQuiz(); });
  openGame(curGame);
}
let curGame = 'quick', GROUP = store('group') === '1';
const ptBtns = (pts, after = '') => GROUP ? TEAMS.map((t, k) => `<button class="btn sm" onclick="addPt(${k},${pts});${after}">+${pts} ${esc(t.n)}</button>`).join(' ') : '';
function openGame(g) {
  curGame = g;
  $$('.gtabs button').forEach(b => b.classList.toggle('on', b.dataset.g === g));
  clearInterval(window._gt);
  if (!GAMES.find(x => x[0] === g)) g = curGame = GAMES[0][0];
  ({ quick: gQuick, match: gMatch, race: gRace, guess: gGuess, bingo: gBingo, memory: gMemory, order: gOrder })[g]();
}
/* 🃏 lật thẻ trí nhớ: 6 cặp (chữ Hán ↔ nghĩa), lật 2 thẻ một lượt */
function gMemory() {
  const ids = shuffle(L.vocab.map((_, i) => i)).slice(0, Math.min(6, L.vocab.length));
  const cards = shuffle(ids.flatMap(i => [{ i, t: 'zh' }, { i, t: 'vi' }]));
  let open = [], done = 0, moves = 0, lock = false;
  $('#gbox').innerHTML = `<div class="row"><b>Tìm ${ids.length} cặp</b><span class="muted-s">Lật 2 thẻ: chữ Hán và nghĩa tiếng Việt của cùng một từ thì giữ lại.${GROUP ? ' Hai nhóm lật luân phiên, ăn cặp +1.' : ''}</span><span class="score" id="mmv" style="margin-left:auto">0 lượt</span><button class="btn ghost sm" onclick="gMemory()">🔀 Ván mới</button></div>
    <div class="memg" style="display:grid;grid-template-columns:repeat(auto-fill,minmax(110px,1fr));gap:10px;margin-top:12px">${cards.map((c, k) => `<button class="mcard" data-k="${k}" style="min-height:86px;border-radius:16px;border:2px solid var(--line);background:var(--p);color:#fff;font-size:30px;cursor:pointer">?</button>`).join('')}</div>
    <div id="mres"></div>`;
  const face = (b, c) => { b.style.background = 'var(--tint)'; b.style.color = 'var(--pd)'; b.innerHTML = c.t === 'zh' ? `<span class="zh" style="font-size:30px;font-weight:700">${esc(W(c.i).zh)}</span>` : `<span style="font-size:15px">${esc(W(c.i).vi)}</span>`; };
  const back = b => { b.style.background = 'var(--p)'; b.style.color = '#fff'; b.innerHTML = '?'; };
  $$('.mcard').forEach(b => b.onclick = () => {
    const c = cards[+b.dataset.k];
    if (lock || b.dataset.ok || open.includes(b)) return;
    face(b, c); open.push(b);
    if (open.length < 2) { if (c.t === 'zh') playWord(c.i); return; }
    moves++; $('#mmv').textContent = moves + ' lượt';
    const [a, d] = open, ca = cards[+a.dataset.k], cd = cards[+d.dataset.k];
    if (ca.i === cd.i) {
      [a, d].forEach(x => { x.dataset.ok = 1; x.style.borderColor = 'var(--ok)'; x.style.background = '#e9f9ee'; });
      open = []; playWord(ca.i); mimi(1); if (GROUP) addPt(teamTurn, 1);
      if (++done === ids.length) $('#mres').innerHTML = `<div class="note">🎉 Xong sau <b>${moves} lượt</b>! <button class="btn ghost sm" onclick="gMemory()">Ván mới</button></div>`;
    } else {
      lock = true; mimi(0);
      setTimeout(() => { back(a); back(d); open = []; lock = false; if (GROUP) { teamTurn = 1 - teamTurn; drawTeams(); } }, 900);
    }
  });
}
/* 🧱 xếp câu: câu ngắn từ bài khóa / ví dụ, cắt thành mảnh theo từ vựng của bài (còn lại từng chữ) */
function orderItems() {
  const S = window.SUPP || {}, words = L.vocab.map((_, i) => W(i).zh.replace(/[（(].*?[）)]/g, '')).filter(w => w.length > 1).sort((a, b) => b.length - a.length);
  const pool = [...L.lesson.sentences.map(s => [s.zh, s.vi, s.py]), ...L.vocab.flatMap(v => ((S[v.zh] || {}).ex || []).map(e => [e[0], String(e[1]).replace(/\s*\(bài khóa\)\s*$/, '')]))];
  /* câu bài khóa có pinyin viết theo từ → cắt mảnh đúng từ (khớp âm tiết từng chữ, bỏ dấu thanh) */
  const bare = s => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-zü]/g, '');
  const byPy = (body, py) => {
    if (!py || /[^㐀-鿿]/.test(body) || typeof pyRun !== 'function') return null;
    const syl = pyRun(body).map(bare), pw = String(py).split(/[\s，。！？,.!?、；;：:“”"]+/).map(bare).filter(Boolean);
    const tiles = []; let k = 0;
    for (const w of pw) { let acc = '', j = k; while (j < body.length && acc.length < w.length) acc += syl[j++]; if (acc !== w) return null; tiles.push(body.slice(k, j)); k = j; }
    return k === body.length ? tiles : null;
  };
  /* từ điển cắt mảnh cho câu không có pinyin: từ cắt được từ mọi vế câu bài khóa + từ HSK 1–2 thông dụng */
  const dict = new Set(words);
  L.lesson.sentences.forEach(s => {
    const zc = String(s.zh).split(/[，。！？,.!?、；;：:“”"\s]+/).filter(Boolean), pc = String(s.py || '').split(/[，。！？,.!?、；;：:“”"]+/).filter(x => x.trim());
    if (zc.length === pc.length) zc.forEach((z, j) => (byPy(z, pc[j]) || []).forEach(t => { if (t.length > 1) dict.add(t); }));
  });
  '什么 时候 什么时候 怎么 为什么 我们 你们 他们 她们 爸爸 妈妈 哥哥 姐姐 弟弟 妹妹 朋友 老师 学生 同学 学校 教室 中国 汉语 现在 今天 明天 昨天 上午 下午 晚上 早上 时间 喜欢 知道 觉得 可以 没有 一起 一点儿 一下 东西 衣服 医院 商场 商店 电话 电脑 电视 手机 桌子 椅子 杯子 前边 后边 左边 右边 里边 外边 上边 下边 这儿 那儿 哪儿 这么 那么 已经 非常 因为 所以 但是 还是 或者 如果 虽然 吃饭 睡觉 回家 工作 学习 休息 准备 认识 欢迎 谢谢 对不起 没关系 不客气 再见 飞机 火车 出租车 饭馆 饭店 水果 苹果 米饭 面条 咖啡 牛奶'.split(' ').forEach(w => dict.add(w));
  const dl = [...dict].filter(w => w.length > 1).sort((a, b) => b.length - a.length);
  const seen = new Set(), out = [];
  pool.forEach(([zh, vi, py]) => {
    const core = String(zh).replace(/^[^：:]{1,6}[：:]/, '').trim(), end = (core.match(/[。！？!?]$/) || [''])[0];
    const body = core.replace(/[。！？!?]$/, '');
    const n = (body.match(/[㐀-鿿]/g) || []).length;
    if (n < 4 || n > 11 || /[，,、；“”"]/.test(body) || seen.has(body)) return;
    seen.add(body);
    let tiles = byPy(body, py), good = !!tiles;
    if (!tiles) { tiles = []; let k = 0; while (k < body.length) { const w = dl.find(x => body.startsWith(x, k)); const t = w || body[k]; tiles.push(t); k += t.length; } }
    if (tiles.length >= 3 && tiles.length <= 8) out.push({ tiles, end, vi, good });
  });
  /* ưu tiên câu bài khóa đã cắt theo pinyin; thiếu thì bù câu ví dụ */
  return [...shuffle(out.filter(x => x.good)), ...shuffle(out.filter(x => !x.good))].slice(0, 8);
}
let ord = null;
function gOrder() { ord = { items: orderItems(), k: 0, score: 0 }; drawOrder(); }
function drawOrder() {
  const o = ord, it = o.items[o.k];
  if (!it) { $('#gbox').innerHTML = `<div class="quiz"><div class="qw">🏁 Xong! Đúng ngay lần đầu <b>${o.score}/${o.items.length}</b> câu</div><button class="btn" style="margin-top:10px" onclick="gOrder()">Chơi lại</button></div>`; return; }
  let mix, tries = 0; do { mix = shuffle(it.tiles.map((t, j) => j)); } while (++tries < 20 && mix.every((j, x) => it.tiles[j] === it.tiles[x]));
  let picked = [], miss = false;
  $('#gbox').innerHTML = `<div class="quiz"><div class="bar"><i style="width:${o.k / o.items.length * 100}%"></i></div><div class="muted-s">Câu ${o.k + 1}/${o.items.length} · Bấm các mảnh theo đúng thứ tự${GROUP ? ` · Lượt của <b>${esc(TEAMS[teamTurn].n)}</b>` : ''}</div>
    <div class="vi-q" style="margin:10px 0;font-size:17px">${esc(it.vi)}</div>
    <div id="oline" class="zh" style="min-height:58px;border-bottom:2px dashed var(--line);font-size:28px;padding:8px;text-align:center"></div>
    <div class="opts" id="otiles" style="margin-top:12px">${mix.map(j => `<button class="opt zh" data-j="${j}" style="font-size:24px">${esc(it.tiles[j])}</button>`).join('')}</div>
    <div class="row" style="justify-content:center;margin-top:10px"><button class="btn ghost" id="oundo">↶ Xóa mảnh cuối</button><button class="btn ghost" onclick="ord.k++;drawOrder()">Câu sau ⏭</button></div>
    <div id="ores" style="margin-top:8px"></div></div>`;
  const line = () => { $('#oline').textContent = picked.map(j => it.tiles[j]).join(''); };
  $$('#otiles button').forEach(b => b.onclick = () => {
    if (b.disabled) return; picked.push(+b.dataset.j); b.disabled = true; b.style.opacity = .35; line();
    if (picked.length < it.tiles.length) return;
    const ok = picked.map(j => it.tiles[j]).join('') === it.tiles.join('');
    if (ok) {
      if (!miss) { o.score++; if (GROUP) addPt(teamTurn, 1); }
      $('#ores').innerHTML = `<div class="note">✅ <span class="zh">${esc(it.tiles.join('') + it.end)}</span></div>`; mimi(1);
      setTimeout(() => { if (GROUP) { teamTurn = 1 - teamTurn; drawTeams(); } o.k++; drawOrder(); }, 1500);
    } else {
      miss = true; mimi(0); $('#ores').innerHTML = `<div class="warn">❌ Chưa đúng, thử lại nhé!</div>`;
      setTimeout(() => { picked = []; line(); $$('#otiles button').forEach(x => { x.disabled = false; x.style.opacity = 1; }); $('#ores').innerHTML = ''; }, 900);
    }
  });
  $('#oundo').onclick = () => { const j = picked.pop(); if (j == null) return; const b = $(`#otiles button[data-j="${j}"]`); b.disabled = false; b.style.opacity = 1; line(); };
}
function gQuick() {
  const canAudio = L.vocab.some((_, i) => hasWordAudio(i));
  $('#gbox').innerHTML = `<div class="row" style="justify-content:center">
    ${GROUP ? '<span class="muted-s">Hai nhóm trả lời luân phiên, đúng +1 cho nhóm đang có lượt.</span>' : ''}</div>
  <div class="row" style="justify-content:center;margin-top:8px">
    <button class="btn" onclick="startQuiz('vi2zh')">Nghĩa → Chữ Hán</button>
    <button class="btn" onclick="startQuiz('zh2vi')">Chữ Hán → Nghĩa</button>
    ${canAudio ? `<button class="btn" onclick="startQuiz('audio')">🎧 Nghe → Chữ Hán</button>` : ''}
    <button class="btn" onclick="startQuiz('py')">Chữ Hán → Pinyin</button>
  </div>
  <div class="quiz" id="qz" style="margin-top:16px"><div style="color:var(--muted)">Chọn một chế độ để bắt đầu.</div></div>`;
}
function startQuiz(mode) {
  let pool = L.vocab.map((_, i) => i);
  if (mode === 'audio') pool = pool.filter(hasWordAudio);
  const idx = pool.sort(() => Math.random() - .5).slice(0, Math.min(10, pool.length));
  quiz = { mode, idx, k: 0, score: 0, team: GROUP }; drawQuiz();
}
/* 🧩 ghép cặp: kéo thả (hoặc bấm chữ rồi bấm nghĩa – dùng được trên máy chiếu cảm ứng) */
function gMatch() {
  const ids = shuffle(L.vocab.map((_, i) => i)).slice(0, 8), right = shuffle(ids.slice());
  let sel = null, done = 0, t0 = Date.now();
  $('#gbox').innerHTML = `<div class="row"><b>Ghép 8 cặp</b><span class="muted-s">Kéo thẻ chữ Hán thả vào nghĩa đúng (hoặc bấm thẻ rồi bấm nghĩa).</span><span class="score" id="mt" style="margin-left:auto">0 s</span><button class="btn ghost sm" onclick="gMatch()">🔀 Ván mới</button></div>
    <div class="mgrid"><div class="mcol">${ids.map(i => `<div class="mtile zh" draggable="true" data-i="${i}">${esc(W(i).zh)}</div>`).join('')}</div>
    <div class="mcol">${right.map(i => `<div class="mdrop" data-i="${i}">${esc(W(i).vi)}</div>`).join('')}</div></div>
    <div id="mres"></div>`;
  window._gt = setInterval(() => { const e = $('#mt'); if (e) e.textContent = Math.round((Date.now() - t0) / 1000) + ' s'; }, 500);
  const tryMatch = (tile, drop) => {
    if (!tile || drop.classList.contains('ok')) return;
    if (tile.dataset.i === drop.dataset.i) {
      drop.classList.add('ok'); drop.innerHTML = `<b class="zh">${esc(W(+tile.dataset.i).zh)}</b> ${esc(W(+tile.dataset.i).py)} · ${esc(W(+tile.dataset.i).vi)}`; tile.remove(); playWord(+tile.dataset.i);
      if (++done === ids.length) { clearInterval(window._gt); const s = Math.round((Date.now() - t0) / 1000); $('#mres').innerHTML = `<div class="note">🎉 Xong trong <b>${s} giây</b>. ${GROUP ? 'Cộng điểm: ' + ptBtns(2) : ''} <button class="btn ghost sm" onclick="gMatch()">Ván mới</button></div>`; }
      mimi(1);
    } else { drop.classList.add('no'); setTimeout(() => drop.classList.remove('no'), 500); mimi(0); }
  };
  $$('.mtile').forEach(t => { t.ondragstart = e => e.dataTransfer.setData('text', t.dataset.i); t.onclick = () => { $$('.mtile').forEach(x => x.classList.remove('sel')); sel = t; t.classList.add('sel'); }; });
  $$('.mdrop').forEach(d => {
    d.ondragover = e => { e.preventDefault(); d.classList.add('hov'); }; d.ondragleave = () => d.classList.remove('hov');
    d.ondrop = e => { e.preventDefault(); d.classList.remove('hov'); tryMatch($(`.mtile[data-i="${e.dataTransfer.getData('text')}"]`), d); };
    d.onclick = () => { if (sel) { tryMatch(sel, d); sel = null; } };
  });
}
/* 🏁 đua điền từ: câu lấy từ ví dụ / bài khóa, che từ cần điền */
function raceItems() {
  const S = window.SUPP || {}, out = [];
  L.vocab.forEach((v, i) => {
    const w = W(i).zh.replace(/[（(].*?[）)]/g, '');
    const cands = [...((S[v.zh] || {}).ex || []).map(e => [e[0], e[1]]), ...v.examples.filter(e => e.zh).map(e => [e.zh, e.vi])].filter(e => e[0].includes(w));
    if (cands.length) { const c = cands[Math.floor(Math.random() * cands.length)]; out.push({ i, q: c[0].replace(w, '＿＿'), vi: c[1], w }); }
  });
  return shuffle(out).slice(0, 10);
}
let race = null;
function gRace() { race = { items: raceItems(), k: 0 }; drawRace(); }
function drawRace() {
  const r = race, it = r.items[r.k];
  if (!it) { $('#gbox').innerHTML = `<div class="quiz"><div class="qw">🏁 Hết 10 câu!</div><div>${TEAMS.map(t => `${esc(t.n)}: <b>${t.s}</b>`).join(' · ')}</div><button class="btn" style="margin-top:10px" onclick="gRace()">Chơi lại</button></div>`; return; }
  const opts = shuffle([it.i, ...shuffle(L.vocab.map((_, j) => j).filter(j => j !== it.i)).slice(0, 3)]);
  $('#gbox').innerHTML = `<div class="quiz"><div class="bar"><i style="width:${r.k * 10}%"></i></div><div class="muted-s">Câu ${r.k + 1}/10 · Đội nào giơ tay (hoặc bấm phím <b>A</b> / <b>L</b>) trước được trả lời</div>
    <div class="qw zh" style="font-size:28px;line-height:1.7">${esc(it.q)}</div>
    <div class="opts">${opts.map(j => `<span class="opt zh" style="cursor:default">${esc(W(j).zh)}</span>`).join('')}</div>
    <div id="rbuzz" class="score" style="min-height:30px;margin-top:8px"></div>
    <div class="row" style="justify-content:center;margin-top:8px">${GROUP ? TEAMS.map((t, k) => `<button class="btn" onclick="raceOK(${k})">✅ ${esc(t.n)} đúng (+1)</button>`).join('') : `<button class="btn" onclick="raceOK(-1)">✅ Đúng</button>`}
      <button class="btn ghost" onclick="raceShow()">👀 Xem đáp án</button><button class="btn ghost" onclick="race.k++;drawRace()">Câu sau ⏭</button></div>
    <div id="rans" style="margin-top:10px"></div></div>`;
  document.onkeydown = e => { const b = $('#rbuzz'); if (!b || b.textContent) return; if (e.key === 'a' || e.key === 'A') b.textContent = `🔔 ${TEAMS[0].n} giành quyền!`; if (e.key === 'l' || e.key === 'L') b.textContent = `🔔 ${TEAMS[1].n} giành quyền!`; };
}
function raceShow() { const it = race.items[race.k]; $('#rans').innerHTML = `<div class="ans" style="display:block"><b>${esc(W(it.i).zh)}</b> ${esc(W(it.i).py)} – ${esc(W(it.i).vi)}<div style="font-family:var(--vi);color:var(--muted);font-weight:400">${esc(it.vi)}</div></div>`; playWord(it.i); }
function raceOK(k) { if (k >= 0) addPt(k, 1); raceShow(); setTimeout(() => { race.k++; drawRace(); }, 1600); }
/* 🎭 đố bạn: người diễn tả nhìn màn hình, đồng đội quay lưng đoán */
let guess = null;
function gGuess() {
  guess ={ order: shuffle(L.vocab.map((_, i) => i)), k: 0, got: 0, left: 60, on: false };
  drawGuess();
}
function drawGuess() {
  const g = guess, i = g.order[g.k % g.order.length], w = W(i);
  $('#gbox').innerHTML = `<div class="note" style="margin-top:0"><b>Luật:</b> 1 bạn <b>nhìn màn hình</b> diễn tả từ bằng tiếng Trung (giải thích, đặt câu, động tác) – <b>không được nói từ đó</b>, không nói tiếng Việt. ${GROUP ? 'Các bạn cùng nhóm đoán. 60 giây, mỗi từ đúng +1 cho nhóm.' : 'Các bạn còn lại đoán. 60 giây.'}</div>
    <div class="quiz">
      <div class="row" style="justify-content:center"><span class="score">⏱ <span id="gl">${g.left}</span> s</span><span>${GROUP ? `· Lượt của <b>${esc(TEAMS[teamTurn].n)}</b> ` : ''}· Đúng: <b id="gg">${g.got}</b></span></div>
      <div class="gcard${g.on ? '' : ' blur'}"><div class="zh" style="font-size:68px;font-weight:700;color:var(--pd)">${esc(w.zh)}</div><div style="font-size:22px;color:var(--p)">${esc(w.py)}</div><div class="muted-s" style="font-size:16px">${esc(w.vi)}</div></div>
      <div class="row" style="justify-content:center;margin-top:10px">
        ${g.on ? `<button class="btn" onclick="guessNext(1)">✅ Đoán đúng</button><button class="btn ghost" onclick="guessNext(0)">⏭ Bỏ qua</button>` : `<button class="btn" onclick="guessStart()">▶ Bắt đầu 60 giây</button>`}
      </div></div>`;
}
function guessStart() {
  const g = guess; g.on = true; g.left = 60; g.got = 0; drawGuess();
  clearInterval(window._gt);
  window._gt = setInterval(() => { g.left--; const e = $('#gl'); if (e) e.textContent = g.left;
    if (g.left <= 0) { clearInterval(window._gt); g.on = false; if (GROUP) addPt(teamTurn, g.got);
      $('#gbox').innerHTML = `<div class="quiz"><div class="qw">⏰ Hết giờ! ${GROUP ? esc(TEAMS[teamTurn].n) + ' ' : ''}đoán đúng <b>${g.got}</b> từ${GROUP ? ` (+${g.got})` : ''}</div><button class="btn" onclick="${GROUP ? 'teamTurn=1-teamTurn;drawTeams();' : ''}guess.k++;drawGuess()">Lượt tiếp theo ▶</button></div>`; } }, 1000);
}
function guessNext(ok) { if (ok) guess.got++; guess.k++; drawGuess(); }
/* 🎯 bingo: 8 phiếu 4×4 (16 từ / phiếu), người dẫn bốc từ – đọc nghĩa hoặc phát audio */
let bingo = null;
function gBingo() {
  const cards = Array.from({ length: 8 }, () => shuffle(L.vocab.map((_, i) => i)).slice(0, 16));
  bingo = { cards, pool: shuffle(L.vocab.map((_, i) => i)), k: 0, called: [] };
  $('#gbox').innerHTML = `<div class="note" style="margin-top:0"><b>Luật:</b> in 8 phiếu (mỗi người 1 phiếu, không trùng nhau). Người dẫn bấm <b>Bốc từ</b>: màn hình hiện <b>nghĩa tiếng Việt</b> và phát audio – học viên tìm chữ Hán trên phiếu và khoanh. Ai đủ 1 hàng ngang / dọc / chéo hô <b>“宾果！”</b> rồi đọc lại 4 từ (đúng pinyin) để được tính.</div>
    <div class="row"><button class="btn" id="bdraw">🎲 Bốc từ</button><button class="btn ghost" onclick="bingoPrint()">🖨 In 8 phiếu</button><button class="btn ghost" onclick="gBingo()">🔀 Tạo phiếu mới</button><label class="muted-s"><input type="checkbox" id="bzh"> Hiện cả chữ Hán (dễ hơn)</label></div>
    <div class="quiz"><div class="qw" id="bcall" style="min-height:70px">—</div></div>
    <div class="lab">Đã bốc (<span id="bn">0</span>):</div><div class="bank" id="bhist"></div>
    <details style="margin-top:10px"><summary class="lab" style="cursor:pointer">Xem trước 8 phiếu</summary><div class="bcards">${cards.map((c, k) => bingoCard(c, k)).join('')}</div></details>`;
  $('#bdraw').onclick = () => {
    const b = bingo; if (b.k >= b.pool.length) return; const i = b.pool[b.k++]; b.called.push(i);
    $('#bcall').innerHTML = `${esc(W(i).vi)}${$('#bzh').checked ? ` · <span class="zh">${esc(W(i).zh)}</span>` : ''}`; playWord(i);
    $('#bn').textContent = b.called.length; $('#bhist').innerHTML = b.called.map(j => `<span>${esc(W(j).zh)}</span>`).join('');
    $$('.bcell[data-i="' + i + '"]').forEach(c => c.classList.add('hit'));
  };
}
const bingoCard = (c, k) => `<div class="bcard"><div class="bh">BINGO · Phiếu ${k + 1} · ${esc(C.short)} Bài ${esc(M.num)}</div><div class="bgrid">${c.map(i => `<div class="bcell zh" data-i="${i}">${esc(W(i).zh)}</div>`).join('')}</div></div>`;
function bingoPrint() {
  const w = window.open('', '_blank'); if (!w) return alert('Trình duyệt chặn cửa sổ mới – hãy cho phép pop-up.');
  w.document.write(`<!doctype html><meta charset="utf-8"><title>Bingo ${esc(M.title_zh)}</title><style>body{font-family:"Noto Sans SC",sans-serif;margin:10mm}.bcard{display:inline-block;width:48%;margin:0 1% 8mm;page-break-inside:avoid;vertical-align:top}.bh{font:600 12px sans-serif;margin-bottom:4px}.bgrid{display:grid;grid-template-columns:repeat(4,1fr);border:2px solid #25517c}.bcell{border:1px solid #b7d2ed;height:22mm;display:flex;align-items:center;justify-content:center;font-size:22px}</style>${bingo.cards.map((c, k) => bingoCard(c, k)).join('')}<script>print()<\/script>`);
  w.document.close();
}
function drawQuiz() {
  const z = quiz, box = $('#qz'), T = z.idx.length;
  if (z.k >= T) {
    box.innerHTML = `<div class="qw">🎉 Hoàn thành: <b>${z.score}/${T}</b>${z.team ? ` · ${TEAMS.map(t => `${esc(t.n)} ${t.s}`).join(' – ')}` : ''}</div>
      <div>${z.score >= T * .9 ? 'Xuất sắc!' : z.score >= T * .7 ? 'Tốt lắm!' : 'Ôn lại thêm nhé!'}</div>
      <button class="btn" style="margin-top:12px" onclick="startQuiz('${z.mode}')">Chơi lại</button>`;
    return;
  }
  const i = z.idx[z.k], w = W(i);
  const others = L.vocab.map((_, j) => j).filter(j => j !== i).sort(() => Math.random() - .5).slice(0, 3);
  const choices = [i, ...others].sort(() => Math.random() - .5);
  const show = j => z.mode === 'zh2vi' ? W(j).vi : z.mode === 'py' ? W(j).py : W(j).zh;
  const prompt = z.mode === 'vi2zh' ? esc(w.vi) : z.mode === 'audio' ? '🎧 <button class="ico" id="qplay" style="width:54px;height:54px;font-size:22px">▶</button>' : `<span class="zh" style="font-size:56px">${esc(w.zh)}</span>`;
  box.innerHTML = `<div class="bar"><i style="width:${z.k / T * 100}%"></i></div>
    <div>Câu ${z.k + 1}/${T} · ${z.team ? `Lượt <b>${esc(TEAMS[teamTurn].n)}</b>` : `Điểm <span class="score">${z.score}</span>`}</div>
    <div class="qw">${prompt}</div>
    <div class="opts">${choices.map(j => `<button class="opt ${z.mode === 'zh2vi' || z.mode === 'py' ? '' : 'zh'}" style="${z.mode === 'zh2vi' ? 'font-size:16px' : ''}" data-j="${j}">${esc(show(j))}</button>`).join('')}</div>
    <div id="qfb" style="margin-top:12px;min-height:28px"></div>`;
  if (z.mode === 'audio') { $('#qplay').onclick = e => playWord(i, e.currentTarget); playWord(i, $('#qplay')); }
  $$('#qz .opt').forEach(b => b.onclick = () => {
    const ok = +b.dataset.j === i;
    $$('#qz .opt').forEach(x => { x.disabled = true; if (+x.dataset.j === i) x.classList.add('right'); });
    if (!ok) b.classList.add('wrong'); else { z.score++; if (z.team) addPt(teamTurn, 1); }
    mimi(ok);
    if (z.team) { teamTurn = 1 - teamTurn; drawTeams(); }
    $('#qfb').innerHTML = `<span class="zh" style="font-size:20px">${esc(w.zh)}</span> · ${esc(w.py)} · ${esc(w.vi)}`;
    if (z.mode !== 'audio') playWord(i);
    setTimeout(() => { z.k++; drawQuiz(); }, ok ? 1300 : 2300);
  });
}

/* ---------- KIỂM TRA BÀI CŨ: vòng tròn trung tâm + các bong bóng từ / ngữ pháp của các bài trước nhảy ra ---------- */
const RV = V.review || [];
const rvAudio = {};
let rvSet = { mode: 'mix', lessons: RV.map(r => r.n), n: 8 }, rvItems = [];
/* audio từ mới của bài cũ (file của chính bài đó trong khóa học) */
function rvAud(f) {
  if (!f) return null;
  if (!rvAudio[f]) { const a = new Audio(f); blobify(a, f); a.addEventListener('timeupdate', () => { if (a._stop && a.currentTime >= a._stop) { a.pause(); a._stop = 0; } }); rvAudio[f] = a; }
  return rvAudio[f];
}
function rvPlay(i) { const d = rvItems[i].d, a = rvAud(d.f); if (!a || !d.t) return; stopWord(); a.currentTime = d.t[0]; a._stop = d.t[1]; a.play(); }
function renderReview() {
  if (!RV.length) return;
  $('#review').innerHTML = `
  <h2 class="sec">Kiểm tra bài cũ <span class="zh">复习</span></h2>
  <div class="rvbar">
    <div class="seg">${[['mix', 'Trộn'], ['word', 'Từ vựng'], ['gram', 'Ngữ pháp']].map(m => `<button data-m="${m[0]}" class="${rvSet.mode === m[0] ? 'on' : ''}">${m[1]}</button>`).join('')}</div>
    <div class="seg">${RV.map(r => `<button data-l="${r.n}" class="${rvSet.lessons.includes(r.n) ? 'on' : ''}" title="${esc(r.title)}">Bài ${r.n}</button>`).join('')}</div>
    <div class="seg">${[6, 8, 10].map(k => `<button data-k="${k}" class="${rvSet.n === k ? 'on' : ''}">${k}</button>`).join('')}</div>
  </div>
  <div class="orbit" id="orb">
    <div class="core"><b class="zh">复习</b><small>Kiểm tra bài cũ</small><button class="btn sm" id="rvshuf">🔀 Đổi</button></div>
  </div>
  <div class="card rvcard" id="rvcard"><div class="muted-s" style="text-align:center">Bấm vào một vòng tròn để kiểm tra.</div></div>`;
  $$('#review .rvbar [data-m]').forEach(b => b.onclick = () => { rvSet.mode = b.dataset.m; renderReview(); });
  $$('#review .rvbar [data-l]').forEach(b => b.onclick = () => { const n = +b.dataset.l, L_ = rvSet.lessons; rvSet.lessons = L_.includes(n) ? (L_.length > 1 ? L_.filter(x => x !== n) : L_) : [...L_, n].sort((a, b) => a - b); renderReview(); });
  $$('#review .rvbar [data-k]').forEach(b => b.onclick = () => { rvSet.n = +b.dataset.k; renderReview(); });
  $('#rvshuf').onclick = rvDeal;
  rvDeal();
}
function rvDeal() {
  const pool = [];
  RV.filter(r => rvSet.lessons.includes(r.n)).forEach(r => {
    if (rvSet.mode !== 'gram') r.words.forEach(w => pool.push({ k: 'w', n: r.n, d: w }));
    if (rvSet.mode !== 'word') r.gram.forEach(g => pool.push({ k: 'g', n: r.n, d: g }));
  });
  /* chế độ trộn: luôn có vài chủ điểm ngữ pháp */
  let pick = shuffle(pool).slice(0, rvSet.n);
  if (rvSet.mode === 'mix') { const gs = shuffle(pool.filter(x => x.k === 'g')).slice(0, Math.min(3, Math.ceil(rvSet.n / 3))); pick = shuffle([...gs, ...shuffle(pool.filter(x => x.k === 'w')).slice(0, rvSet.n - gs.length)]); }
  rvItems = pick;
  const orb = $('#orb'); $$('.bub', orb).forEach(b => b.remove());
  pick.forEach((it, i) => {
    const ang = (-90 + i * 360 / pick.length) * Math.PI / 180;
    const b = document.createElement('button');
    b.className = `bub ${it.k === 'g' ? 'g' : 'w'}`;
    /* vị trí theo % khung (vòng bán kính 37%) – tự co giãn trên điện thoại */
    b.style.setProperty('--x', `${50 + Math.cos(ang) * 37}%`); b.style.setProperty('--y', `${50 + Math.sin(ang) * 37}%`);
    b.innerHTML = `<span class="zh">${esc(it.d.zh)}</span><small>${it.k === 'g' ? 'Ngữ pháp' : 'Từ'} · Bài ${it.n}</small>`;
    b.onclick = () => rvOpen(i, b);
    orb.appendChild(b);
    setTimeout(() => b.classList.add('in'), 60 + i * 70);
  });
  $('#rvcard').innerHTML = `<div class="muted-s" style="text-align:center">Bấm vào một vòng tròn để kiểm tra.</div>`;
}
function rvOpen(i, b) {
  const it = rvItems[i], d = it.d, r = RV.find(x => x.n === it.n);
  $$('#orb .bub').forEach(x => x.classList.remove('cur')); b.classList.add('cur', 'done');
  const ex = d.ex ? `<div class="ex"><div class="z">${esc(d.ex.zh)}</div>${d.ex.vi ? `<div class="v tr">→ ${esc(d.ex.vi)}</div>` : ''}</div>` : '';
  $('#rvcard').innerHTML = `<div class="rvq">
    <div class="row"><span class="tag ${it.k === 'g' ? 'gold' : ''}">${it.k === 'g' ? 'Ngữ pháp' : 'Từ vựng'} · Bài ${it.n} 《${esc(r.title)}》</span>
      ${it.k === 'w' && d.t && d.f ? `<button class="ico" onclick="rvPlay(${i})" title="Nghe">▶</button>` : ''}</div>
    <div class="rvz zh">${esc(d.zh)}</div>
    <div class="rvask">${it.k === 'g' ? `❓ Cấu trúc này dùng thế nào? Hãy đặt 1 câu với 「${esc(d.zh)}」.` : '❓ Đọc to từ này, nói nghĩa và đặt 1 câu.'}</div>
    <button class="btn sm" onclick="this.closest('.rvq').classList.add('show')">✅ Xem đáp án</button>
    <div class="rvans">
      <div class="rvpy">${esc(d.py)}</div>
      <div><b>${esc(d.vi)}</b>${d.pos ? ` <span class="muted-s">(${esc(d.pos)})</span>` : ''}</div>
      ${it.k === 'g' ? `<div class="bank" style="margin-top:6px"><span>${esc(d.f)}</span></div>` : ''}
      ${ex}
    </div></div>`;
}

/* ---------- TỔNG KẾT:từ vựng chính + ngữ pháp trọng tâm + 1 bài tổng hợp + tự kiểm tra mục tiêu ---------- */
/* SƠ CẤP: từ theo nhóm · ngữ pháp · điền 5 chỗ trống · 学习小结 (bài 3, 6, 9…: bảng "Hiểu / Dùng được" như sách) · góc 彩蛋 */
function renderSumSimple() {
  const S = V.sum || {}, idx = zh => L.vocab.findIndex((v, i) => v.zh === zh || W(i).zh === zh);
  const LS = L.textbook.summary, BN = L.textbook.bonus;
  const st = JSON.parse(store('ls') || '{}');
  $('#sum').innerHTML = `
  <h2 class="sec">Tổng kết bài <span class="zh">小结</span></h2>
  ${(S.groups || []).length ? `<div class="card"><h3 style="margin-top:0">① Từ vựng theo nhóm</h3>
    ${S.groups.map(g => `<div class="lab">${esc(g[0])}</div><div class="chips">${g[1].map(z => { const i = idx(z); return i < 0 ? '' : `<span class="chip" onclick="openWord(${i})"><b class="zh">${esc(W(i).zh)}</b><i>${pyTone(W(i).py)}</i><small>${esc(W(i).vi)}</small></span>`; }).join('')}</div>`).join('')}</div>` : ''}
  ${L.grammar.length ? `<div class="card"><h3 style="margin-top:0">② Ngữ pháp trong bài</h3>
    <table class="t"><tbody>${L.grammar.map(g => `<tr><td class="zh"><b>${esc(g.zh)}</b></td><td>${esc(g.vi)}</td><td class="zh" style="font-size:15px">${esc(g.formula.split('｜')[0])}</td><td><div class="zh">${esc((g.examples[0] || {}).zh || '')}</div><small>${esc((g.examples[0] || {}).vi || '')}</small></td></tr>`).join('')}</tbody></table></div>` : ''}
  ${S.cloze ? `<div class="card"><h3 style="margin-top:0">③ Điền từ vào đoạn tóm tắt</h3>
    <div class="bank">${shuffle(S.cloze.bank.slice()).map(w => `<span>${esc(w)}</span>`).join('')}</div>
    ${fillQ(S.cloze.text, S.cloze.a, '')}
    <div class="q" style="border:0;padding:0">${reveal('Xem bản dịch')}<div class="ans" style="font-family:var(--vi);color:var(--ink);font-weight:400">${esc(S.cloze.vi)}</div></div></div>` : ''}
  ${LS ? `<div class="card ls"><h3 style="margin-top:0">④ 学习小结 · Tự đánh giá ${esc(LS.range || '')}</h3>
    <table class="t"><thead><tr><th>Nội dung</th><th style="width:90px">Hiểu ✓</th><th style="width:110px">Dùng được ✓</th></tr></thead><tbody>
    ${(LS.items || []).map((it, k) => `<tr><td><div class="zh">${esc(it.zh)}</div><small>${esc(it.vi || '')}</small></td>
      ${['u', 'c'].map(c => `<td style="text-align:center"><input type="checkbox" class="lsc" data-k="${k}${c}" ${st[k + c] ? 'checked' : ''}></td>`).join('')}</tr>`).join('')}</tbody></table>
    <div class="score" id="lsok"></div></div>` : ''}
  ${BN ? `<div class="card bonus"><h3 style="margin-top:0">🎁 小语的彩蛋 · <span class="zh">${esc(BN.zh)}</span> <small>${esc(BN.vi || '')}</small></h3>
    ${(BN.lines || []).map(l => `<p>${esc(l)}</p>`).join('')}
    ${(BN.table || []).length ? `<table class="t"><tbody>${BN.table.map(r => `<tr>${r.map((c, j) => `<td class="${j ? '' : 'zh'}">${j === 1 && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(c) ? pyTone(c) : esc(c)}</td>`).join('')}</tr>`).join('')}</tbody></table>` : ''}
    ${(BN.chars || []).length ? `<div class="bchars">${BN.chars.map(ch => `<div class="cw"><div class="c hw" data-ch="${esc(ch)}">${esc(ch)}</div><div class="hwb"><button class="btn ghost sm" data-hw="play">▶ Xem viết</button><button class="btn ghost sm" data-hw="quiz">✍ Tập viết</button></div></div>`).join('')}</div>` : ''}</div>` : ''}`;
  if (BN && (BN.chars || []).length) initStrokes($('#sum .bonus'));
  const upd = () => { const o = {}; $$('#sum .lsc').forEach(i => { if (i.checked) o[i.dataset.k] = 1; }); store('ls', JSON.stringify(o));
    const n = $$('#sum .lsc').length, d = Object.keys(o).length; if ($('#lsok')) $('#lsok').textContent = `Đã tích ${d}/${n} ô${d === n && n ? ' 🎉' : ''}`; };
  $$('#sum .lsc').forEach(i => i.onchange = () => { upd(); if (i.checked) mimi(1); }); upd();
}
function renderSum() {
  if (SIMPLE) return renderSumSimple();
  const S = V.sum; if (!S) return;
  const idx = zh => L.vocab.findIndex((v, i) => v.zh === zh || W(i).zh === zh);
  const ok = JSON.parse(store('sumok') || '[]');
  $('#sum').innerHTML = `
  <h2 class="sec">Tổng kết bài <span class="zh">小结</span></h2>
  <p class="lead">Ôn lại toàn bài trong 10 phút: từ vựng chính theo nhóm → ngữ pháp trọng tâm → lỗi phát âm → 1 bài tổng hợp → tự đánh dấu mục tiêu đã đạt.</p>
  <div class="card"><h3 style="margin-top:0">① Từ vựng chính theo nhóm</h3>
    ${S.groups.map(g => `<div class="lab">${esc(g[0])}</div><div class="chips">${g[1].map(z => { const i = idx(z); return i < 0 ? '' : `<span class="chip" data-i="${i}" onclick="openWord(${i})"><b class="zh">${esc(W(i).zh)}</b><i>${esc(W(i).py)}</i><small>${esc(W(i).vi)}</small></span>`; }).join('')}</div>`).join('')}</div>
  <div class="card"><h3 style="margin-top:0">② Ngữ pháp trọng tâm</h3>
    <table class="t"><thead><tr><th>Điểm</th><th>Công thức</th><th>Ví dụ</th><th>Ghi nhớ nhanh</th></tr></thead><tbody>
    ${L.grammar.map(g => `<tr><td class="zh"><b>${esc(g.zh)}</b> <small>${esc(g.py)}</small></td><td class="zh" style="font-size:15px">${esc(g.formula.split('｜')[0])}</td>
      <td><div class="zh">${esc((g.examples[0] || {}).zh || '')}</div><small>${esc((g.examples[0] || {}).vi || '')}</small></td><td><small>${esc((((V.gram || {})[g.zh] || {}).tips || [''])[0].replace(/^🧠\s*Ghi nhớ nhanh:\s*/, ''))}</small></td></tr>`).join('')}</tbody></table></div>
  ${V.pron ? `<div class="card"><h3 style="margin-top:0">③ Phát âm dễ sai trong bài</h3><div class="chips">${V.pron.map(p => `<span class="chip"><b class="zh">${esc(p[0])}</b><i>${esc(p[1])}</i><small>${esc(p[2])}</small></span>`).join('')}</div></div>` : ''}
  <div class="card"><h3 style="margin-top:0">④ Bài tập tổng hợp – điền từ vào đoạn tóm tắt bài khóa</h3>
    <div class="bank">${shuffle(S.cloze.bank.slice()).map(w => `<span>${esc(w)}</span>`).join('')}</div>
    ${fillQ(S.cloze.text, S.cloze.a, '')}
    <div class="q" style="border:0;padding:0">${reveal('Xem bản dịch đoạn văn')}<div class="ans" style="font-family:var(--vi);color:var(--ink);font-weight:400">${esc(S.cloze.vi)}</div></div></div>
  <div class="card"><h3 style="margin-top:0">⑤ Tự kiểm tra mục tiêu (ABCD)</h3>
    ${(V.abcd || []).map((o, k) => `<label class="chk"><input type="checkbox" data-k="${k}" ${ok.includes(k) ? 'checked' : ''}> <span><b>${esc(o.b)}</b><br><small>Điều kiện: ${esc(o.c)} · Mức đạt: ${esc(o.d)}</small></span></label>`).join('')}
    <div class="score" id="sumok"></div></div>`;
  const upd = () => { const v = $$('#sum .chk input').filter(i => i.checked).map(i => +i.dataset.k); store('sumok', JSON.stringify(v)); $('#sumok').textContent = `Đã đạt ${v.length}/${(V.abcd || []).length} mục tiêu${v.length === (V.abcd || []).length ? ' 🎉' : ''}`; };
  $$('#sum .chk input').forEach(i => i.onchange = upd); upd();
}

/* ---------- BẢNG TRA ---------- */
function renderTable() {
  $('#table').innerHTML = `
  <h2 class="sec">Bảng tra nhanh ${NV} từ vựng</h2>
  <p class="lead">Dùng để ôn tập nhanh trước khi làm bài tập hoặc luyện thi. Nhấn vào dòng để mở chi tiết.</p>
  <div class="vfilter"><input id="tsearch" placeholder="Tìm…"><button class="btn ghost sm" onclick="window.print()">🖨 In</button></div>
  <table class="t" id="qt"><thead><tr><th>STT</th><th></th><th>Từ</th><th>Pinyin</th><th>Loại từ</th><th>Nghĩa</th></tr></thead><tbody>
  ${L.quick.map((r, i) => {
    const f = r.fix;
    return `<tr data-i="${i}" style="cursor:pointer"><td>${r.n}</td><td>${hasWordAudio(i) ? `<button class="ico" data-play="${i}">▶</button>` : ''}</td>
      <td class="zh">${esc(f ? f.zh : r.zh)}${f ? `<br><small style="color:var(--bad)">tài liệu gốc: ${esc(r.zh)} (${esc(r.vi)})</small>` : ''}</td>
      <td>${esc(f ? f.py : r.py)}</td><td>${esc(f ? f.pos : r.pos)}</td><td>${esc(f ? f.vi : r.vi)}</td></tr>`;
  }).join('')}</tbody></table>`;
  $('#tsearch').oninput = e => {
    const q = e.target.value.trim().toLowerCase();
    $$('#qt tbody tr').forEach(tr => tr.style.display = !q || tr.textContent.toLowerCase().includes(q) ? '' : 'none');
  };
  $$('#qt tbody tr').forEach(tr => tr.onclick = e => { if (!e.target.closest('[data-play]')) openWord(+tr.dataset.i); });
}

/* ---------- GIÁO ÁN ---------- */
function renderTeach() {
  const flow = M.flow || [];
  const ER = L.errata || [];
  $('#teach').innerHTML = `
  <h2 class="sec">Giáo án song ngữ <span class="zh">中越双语教案</span></h2>
  <p class="lead">${esc(L.plan_intro)}</p>
  ${flow.length ? `<div class="card"><h3 style="margin-top:0">⏱ Tiến trình gợi ý</h3>
    <table class="t"><thead><tr><th>Thời lượng</th><th>Hoạt động</th><th>Nội dung</th></tr></thead><tbody>
    ${flow.map(f => `<tr><td><b>${esc(f[0])}</b></td><td>${esc(f[1])}</td><td>${esc(f[2])}</td></tr>`).join('')}</tbody></table></div>` : ''}
  ${ER.length ? `<details class="tp"><summary>✎ Đính chính so với tài liệu gốc (${ER.length} mục)</summary>
    <div class="in"><p style="color:var(--muted);margin-top:0">Các lỗi trong tài liệu gốc đã được sửa trực tiếp trong bài giảng này (đối chiếu ${esc(C.title)} và cấu tạo chữ Hán chuẩn).</p>
    <table class="t"><thead><tr><th>Mục</th><th>Nội dung đính chính</th></tr></thead><tbody>
    ${ER.map(e => `<tr><td class="zh" style="white-space:nowrap">${esc(e.w)}</td><td>${esc(e.note)}</td></tr>`).join('')}</tbody></table></div></details>` : ''}
  <div class="row" style="margin:10px 0"><button class="btn ghost sm" onclick="$$('details.tp').forEach(d=>d.open=true)">Mở tất cả</button>
    <button class="btn ghost sm" onclick="$$('details.tp').forEach(d=>d.open=false)">Đóng tất cả</button></div>
  ${L.teach.map((t, i) => `<details class="tp"><summary><span class="tag">${t.n}</span><span class="zh">${esc(t.zh)}</span><span style="color:var(--p)">${esc(t.py)}</span><span style="color:var(--muted);font-weight:400">${esc(L.quick[i].vi)}</span></summary>
    <div class="in">${L.vocab[i].fix ? `<div class="warn">${esc(L.vocab[i].fix.note || '')}</div>` : ''}${teachHTML(t)}</div></details>`).join('')}
  <h3>附：语法教学参考（中越双语）</h3>
  ${L.grammar_appendix.map(g => `<div class="card"><div class="row"><span class="zh" style="font-size:26px;color:var(--pd)">${esc(g.zh)}</span><span style="color:var(--p)">${esc(g.py)}</span><span>– ${esc(g.vi)}</span></div>
    ${g.lines.map(l => l.startsWith('↳') ? line(l) : `<div class="zh">${esc(l)}</div>`).join('')}</div>`).join('')}`;
}

/* ---------- KHỞI TẠO ---------- */
function init() {
  document.title = `${C.short} Bài ${M.num} · ${M.title_zh}`;
  $('#htitle').innerHTML = `${esc(C.short)} · Bài ${esc(M.num)} · <span class="zh">${esc(M.title_zh)}</span>`;
  const nums = (C.lessons || []).slice().sort((a, b) => a - b), pos = nums.indexOf(M.num);
  const link = n => `../bai-${String(n).padStart(2, '0')}/index.html`;
  const prev = pos > 0 ? link(nums[pos - 1]) : '';
  const next = pos >= 0 && pos < nums.length - 1 ? link(nums[pos + 1]) : '';
  $('#hnav').innerHTML = `${prev ? `<a href="${prev}" title="Bài trước">‹</a>` : ''}<a href="../index.html" title="Mục lục">☰</a>${next ? `<a href="${next}" title="Bài sau">›</a>` : ''}`;
  $('nav').innerHTML = PAGES.map(p => `<button data-p="${p[0]}">${esc(p[1])}</button>`).join('');
  $('main').innerHTML = PAGES.map(p => `<section class="page" id="${p[0]}"></section>`).join('');
  if (SIMPLE) document.body.classList.add('simple');
  (SIMPLE ? [renderWarm, renderReview, renderVocab, renderText, renderGram, renderQuiz, renderSum]
    : [renderHome, renderReview, renderWarm, renderVocab, renderText, renderGram, renderPrac, renderApply, renderQuiz, renderSum, renderTable]).forEach(f => {
    try { f(); } catch (e) { console.error(f.name, e); }
  });
  if (SIMPLE && window.MiMi) {
    MiMi.init();
    MiMi.lines = [['喵～我是咪咪！', 'Meo~ Mình là MiMi!'], ...L.grammar.map(g => [g.formula.split('｜')[0], g.vi]), ['点我，我就跳！', 'Bấm mình là mình nhảy!']];
  }
  $$('nav button').forEach(b => b.onclick = () => go(b.dataset.p));
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-go]'); if (s) return go(s.dataset.go);
    const p = e.target.closest('[data-play]'); if (p) { e.stopPropagation(); return playWord(+p.dataset.play, p); }
    const c = e.target.closest('.vcard[data-i]'); if (c) return openWord(+c.dataset.i);
  });
  $('#modal').onclick = e => { if (e.target.id === 'modal') closeWord(); };
  document.addEventListener('keydown', e => {
    if (!$('#modal').classList.contains('on')) return;
    if (e.key === 'Escape') closeWord();
    if (e.key === 'ArrowRight') openWord((curWord + 1) % NV);
    if (e.key === 'ArrowLeft') openWord((curWord + NV - 1) % NV);
  });
  const tg = (id, cls, key) => {
    const k2 = PFX.replace(/b\d+-$/, '-') + key;
    const b = $(id); let on = false; try { on = localStorage.getItem(k2) === '1'; } catch (e) { }
    document.body.classList.toggle(cls, on); b.classList.toggle('on', on);
    b.onclick = () => { const v = !document.body.classList.contains(cls); document.body.classList.toggle(cls, v); b.classList.toggle('on', v); try { localStorage.setItem(k2, v ? '1' : '0'); } catch (e) { } };
  };
  tg('#tpy', 'py-on', 'py'); tg('#tvi', 'vi-on', 'vi');
  $('#tfs').onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen();
  go(location.hash.slice(1) || 'home');
}
/* ---------- PINYIN TỰ ĐỘNG: gắn phiên âm (ruby) lên chữ Hán; bảng phiên âm ở py.js ----------
   Ngoài phần Từ vựng: chỉ hiện khi bật nút Pinyin. Cửa sổ chi tiết từ: luôn hiện.
   Bỏ qua chỗ đã có pinyin riêng (thẻ từ, câu bài khóa, gợi ý khởi động) và trò chơi (tránh lộ đáp án). */
const PYM = window.PYM || {};
const PY_SKIP = '.hw,.bub,.rvz,.sent,#vocab,.mhead,#quiz,#table,.pyw,.pyline,.chip,ruby,script,style,textarea,input,select,header,nav,button.ico,.nopy,.dz,.twl,#mimi,#mimi-bubble';
function pyRun(r) {
  const s = (PYM[r] || '').split(' ');
  if (s.length === r.length && s[0]) return s;
  return [...r].map(c => (PYM[c] || '').split(' ')[0]);
}
function pyRuby(root) {
  if (root && root.nodeType === 3) root = root.parentNode;
  if (!root || root.nodeType !== 1 || root.closest(PY_SKIP)) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode: n => /[㐀-鿿]/.test(n.nodeValue) && !n.parentNode.closest(PY_SKIP) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
  });
  const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
  for (const n of nodes) {
    const html = esc(n.nodeValue).replace(/[㐀-鿿]+/g, r => { const s = pyRun(r); return [...r].map((c, i) => s[i] ? `<ruby>${c}<rt${SIMPLE ? ` class="tn${toneOf(s[i])}"` : ''}>${s[i]}</rt></ruby>` : `<span class="nopy">${c}</span>`).join(''); });
    const t = document.createElement('template'); t.innerHTML = html; n.replaceWith(t.content);
  }
}
/* chú thích từ khó trong sách: “干旱（gānhàn, khô hạn）” → chữ 干旱 gạch chân chấm; rê/bấm để xem,
   nghĩa tiếng Việt chỉ hiện khi bật nút Tiếng Việt, pinyin khi bật nút Pinyin (không chèn vào giữa câu) */
const GL_RE = /([㐀-鿿]+)（([a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü'’ ]+), ([^）]+)）/g;
const toneCount = py => Math.max(1, (py.match(/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/g) || []).length);
function glossDOM(root) {
  if (root && root.nodeType === 3) root = root.parentNode;
  if (!root || root.nodeType !== 1) return;
  const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, { acceptNode: n => /（[^）]*, [^）]*）/.test(n.nodeValue) && !n.parentNode.closest('script,style,textarea,.gl') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT });
  const nodes = []; while (tw.nextNode()) nodes.push(tw.currentNode);
  for (const n of nodes) {
    const html = esc(n.nodeValue).replace(GL_RE, (m, han, py, vi) => {
      const k = Math.min(han.length, toneCount(py)), pre = han.slice(0, han.length - k), w = han.slice(-k);
      return `${pre}<span class="gl" title="${esc(py)} – ${esc(vi)}" data-vi="${esc(vi)}">${w}</span>`;
    });
    if (html === esc(n.nodeValue)) continue;
    const t = document.createElement('template'); t.innerHTML = html; n.replaceWith(t.content);
  }
}
const annotate = n => { glossDOM(n); pyRuby(n); };
init();
annotate(document.querySelector('main')); annotate($('#modal'));
/* chỉ xử lý phần tử mới được vẽ lại (bỏ qua nút chữ do chính hàm này tách ra → tránh lặp vô hạn) */
new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(n => { if (n.nodeType === 1 && !n.matches('ruby,.gl,.nopy')) annotate(n); }))).observe(document.body, { childList: true, subtree: true });
