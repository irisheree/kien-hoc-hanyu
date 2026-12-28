/* Kho HSK 3.0 · Chữ & Từ · Kiến Học Tập
   Một bảng lớn (11.092 từ + 3.000 chữ) · Học mới (tự chọn số lượng) · ☆ · Ôn tập theo lịch 1–3–7–14–30 ngày.
   Dữ liệu: window.KHO (assets/chi-muc.js) · window.LESSON (bai-0N/data.js: meta.cap = cấp mặc định của mục đó).
   Tiến độ: lưu lên tiengtrung-123.com qua /api/hv/kho-tu (xem API-KHO-TU.md); chưa có API / chưa đăng nhập → lưu tạm trên trình duyệt. */
(function () {
  const K = window.KHO || { c: [], w: [] };
  const L = window.LESSON || null;
  const BASE = L ? '../' : '';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const CAPZH = { 1: '一级', 2: '二级', 3: '三级', 4: '四级', 5: '五级', 6: '六级', 7: '七—九级' };
  const CAPVI = c => c === 7 ? 'HSK 7–9' : 'HSK ' + c;
  const mimi = ok => { if (window.MiMi && MiMi.el) ok ? MiMi.cheer() : MiMi.cry(); };
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; };
  const toneless = p => String(p || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const hanOf = s => [...String(s)].filter(c => /[㐀-鿿]/.test(c));
  const POSL = ['名', '动', '形', '副', '量', '代', '介', '连', '助', '数', '叹', '拟声', '前缀', '后缀'];

  /* ---------- mục (từ / chữ) ---------- */
  const CH = {}, IT = { w: [], c: [] }, BYKEY = {};
  K.c.forEach(r => {
    const o = { k: 'c:' + r[0], t: 'c', zh: r[0], py: r[1], cap: r[2], net: r[3], bo: r[4], tt: r[5] };
    CH[r[0]] = o; IT.c.push(o); BYKEY[o.k] = o;
  });
  K.w.forEach(r => {
    const forms = r[0].split('|');
    const o = { k: 'w:' + r[5], t: 'w', id: r[5], tu: r[0], zh: forms[0].replace(/（(.)）/, '$1'), forms, py: (r[6] || r[1]), pyQ: r[1].split('|')[0], loai: r[2], cap: r[3], tt: r[4] };
    IT.w.push(o); BYKEY[o.k] = o;
  });
  const WID = {}; IT.w.forEach(w => { WID[w.id] = w; });
  const BYCHAR = {}; IT.w.forEach(w => { new Set(hanOf(w.tu)).forEach(c => { (BYCHAR[c] = BYCHAR[c] || []).push(w); }); });
  const pyOf = it => it.t === 'c' ? it.py : it.pyQ;
  const sub = it => it.t === 'c' ? [it.net ? it.net + '画' : '', it.bo ? '部首 ' + it.bo : ''].filter(Boolean).join(' · ') : (it.loai || '');

  /* ---------- tiến độ: [b, d, r, w, t, s] ---------- */
  const HOM_NAY = () => Math.floor((Date.now() + 7 * 3600e3) / 864e5);
  const INT = [1, 3, 7, 14, 30, 60];
  const LK = 'kho30-tien-do';
  const ST = { m: {}, dirty: {}, online: false, timer: 0 };
  try { ST.m = JSON.parse(localStorage.getItem(LK) || '{}') || {}; } catch (e) { }
  try { // ☆ của bản mẫu cũ
    JSON.parse(localStorage.getItem('kho30-sao') || '[]').forEach(s => { const k = s.replace(/^w:(?!L)/, 'w:'); if (BYKEY[k] && !ST.m[k]) ST.m[k] = [-1, 0, 0, 0, Date.now(), 1]; });
    localStorage.removeItem('kho30-sao');
  } catch (e) { }
  const rec = k => ST.m[k] || null;
  const trangThai = k => { const r = rec(k); return !r || r[0] < 0 ? 'moi' : r[0] >= 5 ? 'thuoc' : 'hoc'; };
  const denHan = k => { const r = rec(k); return !!r && r[0] >= 0 && r[1] <= HOM_NAY(); };
  const coSao = k => { const r = rec(k); return !!r && r[5] === 1; };
  function ghi(k, r) {
    r[4] = Date.now(); ST.m[k] = r; ST.dirty[k] = r;
    try { localStorage.setItem(LK, JSON.stringify(ST.m)); } catch (e) { }
    clearTimeout(ST.timer); ST.timer = setTimeout(day, 2000);
  }
  function datSao(k, on) { const r = (rec(k) || [-1, 0, 0, 0, 0, 0]).slice(); r[5] = on ? 1 : 0; ghi(k, r); }
  function hocMoi(k, ok) { const r = (rec(k) || [-1, 0, 0, 0, 0, 0]).slice(); if (r[0] < 0) { r[0] = 0; r[1] = HOM_NAY() + 1; } ok ? r[2]++ : r[3]++; ghi(k, r); }
  function onLai(k, ok) {
    const r = (rec(k) || [0, 0, 0, 0, 0, 0]).slice();
    if (ok) { r[0] = Math.min(Math.max(r[0], 0) + 1, 5); r[1] = HOM_NAY() + INT[r[0]]; r[2]++; }
    else { r[0] = 0; r[1] = HOM_NAY() + 1; r[3]++; }
    ghi(k, r);
  }
  /* đồng bộ với website */
  const API = (location.protocol.startsWith('http') ? '/api/hv/kho-tu' : '');
  function day(keepalive) {
    if (!ST.online || !Object.keys(ST.dirty).length) return;
    const m = ST.dirty; ST.dirty = {};
    fetch(API, { method: 'POST', credentials: 'same-origin', keepalive: !!keepalive, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ m }) })
      .then(r => { if (!r.ok) throw 0; }).catch(() => { Object.assign(ST.dirty, m); });
  }
  async function keo() {
    if (!API) return;
    try {
      const r = await fetch(API, { credentials: 'same-origin' });
      if (!r.ok) throw 0;
      const j = await r.json(), sv = (j && j.m) || {};
      ST.online = true;
      for (const [k, v] of Object.entries(sv)) if (BYKEY[k] && Array.isArray(v) && (!ST.m[k] || (v[4] || 0) > (ST.m[k][4] || 0))) ST.m[k] = v;
      for (const [k, v] of Object.entries(ST.m)) if (!sv[k] || (v[4] || 0) > (sv[k][4] || 0)) ST.dirty[k] = v; // máy này mới hơn → gửi lên
      try { localStorage.setItem(LK, JSON.stringify(ST.m)); } catch (e) { }
      day(); veLai();
    } catch (e) { ST.online = false; }
    capNhatNhan();
  }
  addEventListener('pagehide', () => day(true));
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') day(true); });

  /* ---------- giọng đọc trình duyệt ---------- */
  let zhVoice = null;
  const pickVoice = () => { const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || []; zhVoice = vs.find(v => /zh[-_]CN/i.test(v.lang)) || vs.find(v => /^zh/i.test(v.lang)) || null; };
  if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = pickVoice; }
  function say(text, done) {
    if (!window.speechSynthesis) { done && done(); return; }
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(String(text)); u.lang = 'zh-CN'; u.rate = 0.8; if (zhVoice) u.voice = zhVoice;
    if (done) { u.onend = done; u.onerror = done; }
    speechSynthesis.speak(u);
  }

  /* ---------- trạng thái trang ---------- */
  const S = { loai: 'w', cap: L ? L.meta.cap : 1 };
  try { const v = JSON.parse(localStorage.getItem('kho30-chon') || '{}'); if (v.loai) S.loai = v.loai; if (!L && v.cap != null) S.cap = v.cap; } catch (e) { }
  const luuChon = () => { try { localStorage.setItem('kho30-chon', JSON.stringify({ loai: S.loai, cap: S.cap })); } catch (e) { } };
  const dsHienTai = () => IT[S.loai].filter(x => !S.cap || x.cap === S.cap);
  const tenLoai = () => S.loai === 'w' ? 'từ' : 'chữ';

  /* ---------- hộp Chi tiết ---------- */
  const chipIt = it => `<span class="chip" data-k="${esc(it.k)}"><b class="zh">${esc(it.zh)}</b><i>${esc(it.t === 'c' ? it.py : it.pyQ)}</i><small class="lv">${CAPZH[it.cap]}</small></span>`;
  const nhanTT = k => ({ moi: '<span class="tag">chưa học</span>', hoc: '<span class="tag gold">đang học</span>', thuoc: '<span class="tag ok">đã thuộc</span>' }[trangThai(k)]);
  function modal(html) {
    $('#modal').classList.add('on'); $('#mbox').innerHTML = html;
    $('#mbox .x').onclick = dongModal;
    $$('#mbox .chip[data-k]').forEach(e => e.onclick = () => moChiTiet(e.dataset.k));
  }
  function dongModal() { $('#modal').classList.remove('on'); if (window.speechSynthesis) speechSynthesis.cancel(); veLai(); }
  document.addEventListener('keydown', e => { if (e.key === 'Escape') dongModal(); });
  document.addEventListener('click', e => { if (e.target && e.target.id === 'modal') dongModal(); });
  function dauModal(it, meta) {
    return `<div class="mhead"><div class="w">${esc(it.zh)}</div>
      <div><div class="py">${esc(it.py)} <button class="ico" id="mplay" title="Nghe">▶</button>
        <button class="ico" id="mstar" title="Đánh dấu">${coSao(it.k) ? '★' : '☆'}</button></div>
      <div class="meta">${meta}</div><div style="margin-top:4px">${nhanTT(it.k)}</div></div>
      <button class="x">✕</button></div>`;
  }
  function ganModal(it) {
    $('#mplay').onclick = () => say(it.zh);
    $('#mstar').onclick = () => { datSao(it.k, !coSao(it.k)); $('#mstar').textContent = coSao(it.k) ? '★' : '☆'; };
    say(it.zh);
  }
  function moChiTiet(k, nav) {
    const it = BYKEY[k] || (k.startsWith('c:') ? { k, t: 'c', zh: k.slice(2), py: '', cap: 0 } : null);
    if (!it) return;
    if (it.t === 'c') {
      const ws = (BYCHAR[it.zh] || []).slice().sort((a, b) => a.cap - b.cap || a.zh.length - b.zh.length);
      const dongAm = it.py ? IT.c.filter(x => x !== it && x.cap === it.cap && toneless(x.py) === toneless(it.py)) : [];
      modal(dauModal(it, `${it.cap ? CAPZH[it.cap] + '汉字 · 第' + it.tt + '个' : 'ngoài bảng chữ HSK'}${it.net ? ' · ' + it.net + '画' : ''}${it.bo ? ' · 部首 ' + esc(it.bo) : ''}`) + `
      <div class="mbody">
        <h4>笔顺 <span class="zh">· Viết theo nét</span></h4>
        <div class="hw-box"><div class="hw" id="hw"></div><div class="row"><button class="btn sm" id="hwplay">▶ 演示</button><button class="btn ghost sm" id="hwquiz">✍ Tập tô</button></div></div>
        <h4>含“${esc(it.zh)}”的HSK词语 <span class="zh">· ${ws.length} từ</span></h4>
        <div class="chips">${ws.slice(0, 60).map(chipIt).join('') || '<span class="empty">—</span>'}</div>
        ${ws.length > 60 ? `<div class="empty">… còn ${ws.length - 60} từ (xem ở Bảng, gõ chữ ${esc(it.zh)})</div>` : ''}
        <h4>同音字 <span class="zh">· chữ cùng âm, cùng cấp</span></h4>
        <div class="chips">${dongAm.map(chipIt).join('') || '<span class="empty">—</span>'}</div>
        ${nav || ''}</div>`);
      ganModal(it);
      if (window.HanziWriter) {
        try {
          const hw = HanziWriter.create('hw', it.zh, { width: 180, height: 180, padding: 10, strokeColor: '#25517c', radicalColor: '#c0392b', outlineColor: '#d7e5f3', delayBetweenStrokes: 250, showCharacter: false });
          hw.animateCharacter();
          $('#hwplay').onclick = () => { hw.showCharacter(); hw.animateCharacter(); };
          $('#hwquiz').onclick = () => hw.quiz({ onComplete: () => mimi(true) });
        } catch (e) { $('#hw').textContent = it.zh; }
      }
    } else {
      const chars = hanOf(it.zh);
      const lq = [...new Set(chars.flatMap(c => BYCHAR[c] || []))].filter(x => x !== it && x.zh.length > 1).sort((a, b) => a.cap - b.cap).slice(0, 30);
      modal(dauModal(it, `${it.loai ? esc(it.loai) + ' · ' : ''}${CAPZH[it.cap]}词汇 · 第${it.tt}个${it.forms.length > 1 ? ' · 也作 ' + esc(it.forms.slice(1).join('、')) : ''}`) + `
      <div class="mbody">
        <h4>构词汉字 <span class="zh">· chữ cấu tạo (bấm để xem chữ)</span></h4>
        <div class="chips">${chars.map(c => CH[c] ? chipIt(CH[c]) : `<span class="chip" data-k="c:${esc(c)}"><b class="zh">${esc(c)}</b><small class="lv">ngoài bảng</small></span>`).join('')}</div>
        <h4>相关词语 <span class="zh">· từ HSK có chung chữ</span></h4>
        <div class="chips">${lq.map(chipIt).join('') || '<span class="empty">—</span>'}</div>
        <h4>成语 <span class="zh">· thành ngữ chứa từ này</span></h4>
        <div class="chips"><span class="empty">Sẽ nối với khóa Thành ngữ khi khóa đó xong.</span></div>
        ${nav || ''}</div>`);
      ganModal(it);
    }
  }
  window.moChiTiet = moChiTiet;

  /* ---------- khung trang ---------- */
  const PAGES = [['bang', '📋 Bảng 词表'], ['hoc', '📖 Học mới 学新'], ['on', '🔁 Ôn tập 复习']];
  let trang = 'bang';
  function go(id) {
    id = ({ 'on-tap': 'on', 'hoc-moi': 'hoc' })[id] || id;   // website mở thẳng /khoa/<id>/#on-tap
    if (!PAGES.find(p => p[0] === id)) id = 'bang';
    trang = id;
    $$('section.page').forEach(s => s.classList.toggle('on', s.id === 'pg-' + id));
    $$('nav button').forEach(b => b.classList.toggle('on', b.dataset.p === id));
    history.replaceState(null, '', '#' + id);
    window.scrollTo(0, 0);
    veLai();
  }
  function khung() {
    $('#htitle').textContent = L ? `Chữ & Từ HSK 3.0 · ${CAPVI(L.meta.cap)}` : 'Chữ & Từ HSK 3.0 · 汉字 · 词汇';
    if (L) {
      const so = L.meta.num, a = n => `../bai-${String(n).padStart(2, '0')}/index.html`;
      $('#hnav').innerHTML = `${so > 1 ? `<a href="${a(so - 1)}" title="Cấp trước">‹</a>` : ''}<a href="../index.html" title="Mục lục">☰</a>${so < 7 ? `<a href="${a(so + 1)}" title="Cấp sau">›</a>` : ''}`;
    }
    $('nav').innerHTML = PAGES.map(p => `<button data-p="${p[0]}">${p[1]}</button>`).join('');
    $$('nav button').forEach(b => b.onclick = () => go(b.dataset.p));
    $('main').innerHTML = `
      <div class="chon">
        <div class="seg" id="sloai"><button data-v="w">词汇 Từ vựng</button><button data-v="c">汉字 Chữ Hán</button></div>
        <select id="scap">${L ? '' : '<option value="0">Mọi cấp</option>'}${[1, 2, 3, 4, 5, 6, 7].map(c => `<option value="${c}">${CAPVI(c)} · ${CAPZH[c]}</option>`).join('')}</select>
        <span class="sync" id="sync"></span>
      </div>
      <div id="tong"></div>
      ${PAGES.map(p => `<section class="page" id="pg-${p[0]}"></section>`).join('')}`;
    $$('#sloai button').forEach(b => b.onclick = () => { S.loai = b.dataset.v; luuChon(); bang.trang = 0; hoc.phien = null; on.phien = null; veLai(); });
    $('#scap').value = String(S.cap);
    $('#scap').onchange = () => { S.cap = +$('#scap').value; luuChon(); bang.trang = 0; hoc.phien = null; on.phien = null; veLai(); };
  }
  function capNhatNhan() {
    const e = $('#sync'); if (!e) return;
    e.innerHTML = ST.online ? '☁ Đã lưu trên tiengtrung-123.com' : '💾 Đang lưu trên máy này' + (API ? ' (chưa kết nối website)' : '');
  }
  function veTong() {
    const ds = dsHienTai(), n = ds.length;
    let hoc_ = 0, thuoc = 0, han = 0, sao = 0;
    ds.forEach(x => { const t = trangThai(x.k); if (t !== 'moi') hoc_++; if (t === 'thuoc') thuoc++; if (denHan(x.k)) han++; if (coSao(x.k)) sao++; });
    $('#tong').innerHTML = `<div class="tong">
      <div class="bar"><i style="width:${n ? hoc_ / n * 100 : 0}%"></i><b style="width:${n ? thuoc / n * 100 : 0}%"></b></div>
      <div class="so"><span><b>${n}</b> ${tenLoai()}</span><span><b>${hoc_}</b> đã học</span><span><b>${thuoc}</b> đã thuộc</span>
      <span class="han"><b>${han}</b> cần ôn hôm nay</span><span><b>${sao}</b> ☆</span></div></div>`;
  }
  function veLai() {
    $$('#sloai button').forEach(b => b.classList.toggle('on', b.dataset.v === S.loai));
    veTong();
    if (trang === 'bang') bang.ve(); else if (trang === 'hoc') hoc.ve(); else on.ve();
  }

  /* =================================================================== BẢNG */
  const bang = {
    trang: 0, q: '', tt: '', loai: '', co: 100,
    loc() {
      const q = this.q.trim(), qt = toneless(q).replace(/\s/g, '');
      return dsHienTai().filter(x => {
        if (q && !(x.zh.includes(q) || (x.tu || '').includes(q) || toneless(x.py).replace(/[\s·/|]/g, '').includes(qt))) return false;
        if (this.loai && x.t === 'w' && !(x.loai || '').split('、').includes(this.loai)) return false;
        const t = this.tt;
        if (t === 'moi' || t === 'hoc' || t === 'thuoc') return trangThai(x.k) === t;
        if (t === 'han') return denHan(x.k);
        if (t === 'sao') return coSao(x.k);
        if (t === 'sai') { const r = rec(x.k); return !!r && r[3] > 0; }
        return true;
      });
    },
    ve() {
      const el = $('#pg-bang');
      if (!el.dataset.ok) {
        el.dataset.ok = 1;
        el.innerHTML = `<div class="tra"><input id="bq" placeholder="Tìm chữ Hán hoặc pinyin (có/không dấu)…">
          <select id="btt"><option value="">Mọi trạng thái</option><option value="moi">Chưa học</option><option value="hoc">Đang học</option><option value="thuoc">Đã thuộc</option><option value="han">Cần ôn hôm nay</option><option value="sao">☆ Đã đánh dấu</option><option value="sai">Từng trả lời sai</option></select>
          <select id="blo"><option value="">Mọi từ loại</option>${POSL.map(p => `<option>${p}</option>`).join('')}</select>
          <button class="btn" id="bhoc">📖 Học các mục đang lọc</button></div>
          <div id="bkq"></div>`;
        $('#bq').oninput = e => { this.q = e.target.value; this.trang = 0; this.ve(); };
        $('#btt').onchange = e => { this.tt = e.target.value; this.trang = 0; this.ve(); };
        $('#blo').onchange = e => { this.loai = e.target.value; this.trang = 0; this.ve(); };
        $('#bhoc').onclick = () => { const ds = this.loc().filter(x => trangThai(x.k) === 'moi'); hoc.batDau(ds.length ? ds : this.loc()); go('hoc'); };
      }
      $('#blo').style.display = S.loai === 'w' ? '' : 'none';
      const ds = this.loc(), soTrang = Math.max(1, Math.ceil(ds.length / this.co));
      this.trang = Math.min(this.trang, soTrang - 1);
      const phan = ds.slice(this.trang * this.co, (this.trang + 1) * this.co);
      const pager = soTrang > 1 ? `<div class="pager"><button class="btn ghost sm" data-pg="-1" ${this.trang ? '' : 'disabled'}>‹ Trước</button>
        <span>Trang <b>${this.trang + 1}</b> / ${soTrang}</span><button class="btn ghost sm" data-pg="1" ${this.trang < soTrang - 1 ? '' : 'disabled'}>Sau ›</button></div>` : '';
      $('#bkq').innerHTML = `<div class="empty" style="margin:4px 0 8px">${ds.length} ${tenLoai()} · bấm dòng để xem chi tiết, bấm ☆ để đánh dấu</div>${pager}
        <table class="kq"><thead><tr><th></th><th>TT</th><th>${S.loai === 'w' ? '词语' : '汉字'}</th><th>拼音</th><th>${S.loai === 'w' ? '词性' : '笔画 · 部首'}</th>${S.cap ? '' : '<th>等级</th>'}<th>Trạng thái</th></tr></thead>
        <tbody>${phan.map(x => `<tr data-k="${esc(x.k)}"><td><button class="star${coSao(x.k) ? ' on' : ''}" data-s="${esc(x.k)}">${coSao(x.k) ? '★' : '☆'}</button></td>
          <td class="n">${x.tt}</td><td class="zh">${esc(x.t === 'w' ? x.tu : x.zh)}</td><td class="py">${esc(x.py)}</td><td class="zh">${esc(sub(x))}</td>${S.cap ? '' : `<td class="zh">${CAPZH[x.cap]}</td>`}
          <td>${nhanTT(x.k)}${denHan(x.k) ? ' <span class="tag han">ôn</span>' : ''}</td></tr>`).join('')}</tbody></table>${pager}`;
      $$('#bkq tr[data-k]').forEach(t => t.onclick = e => { if (e.target.closest('.star')) return; this.moDong(t.dataset.k, ds); });
      $$('#bkq .star').forEach(s => s.onclick = () => { datSao(s.dataset.s, !coSao(s.dataset.s)); veTong(); s.classList.toggle('on'); s.textContent = s.classList.contains('on') ? '★' : '☆'; });
      $$('#bkq [data-pg]').forEach(b => b.onclick = () => { this.trang += +b.dataset.pg; this.ve(); $('#bkq').scrollIntoView({ block: 'start' }); });
    },
    moDong(k, ds) {
      const i = ds.findIndex(x => x.k === k);
      const nav = `<div class="mnav" style="padding:14px 0 0">${i > 0 ? `<button class="btn ghost" id="mprev">← ${esc(ds[i - 1].zh)}</button>` : '<span></span>'}${i < ds.length - 1 ? `<button class="btn ghost" id="mnext">${esc(ds[i + 1].zh)} →</button>` : ''}</div>`;
      moChiTiet(k, nav);
      if ($('#mprev')) $('#mprev').onclick = () => this.moDong(ds[i - 1].k, ds);
      if ($('#mnext')) $('#mnext').onclick = () => this.moDong(ds[i + 1].k, ds);
    }
  };

  /* =================================================================== CÂU HỎI (dùng cho học mới + ôn tập) */
  function taoCau(it, kieu) {
    const pool = IT[it.t].filter(x => x.cap === it.cap && x !== it);
    const nhieu = (f, uu) => {
      const out = [], thay = new Set([f(it)]);
      for (const x of [...shuffle(uu || []), ...shuffle(pool)]) { const v = f(x); if (!thay.has(v)) { thay.add(v); out.push(v); } if (out.length === 3) break; }
      return shuffle([f(it), ...out]);
    };
    if (kieu === 'nghe') return { kieu, de: '🔊 Nghe rồi chọn ' + (it.t === 'w' ? 'từ' : 'chữ') + ' đúng', dap: it.zh, lua: nhieu(x => x.zh) };
    if (kieu === 'py') return { kieu, de: 'Chọn pinyin đúng', hien: it.zh, dap: pyOf(it), lua: nhieu(pyOf, pool.filter(x => toneless(pyOf(x)) === toneless(pyOf(it)))), laPy: 1 };
    if (kieu === 'chu') return { kieu, de: 'Pinyin này là ' + (it.t === 'w' ? 'từ' : 'chữ') + ' nào?', hien: pyOf(it), hienPy: 1, dap: it.zh, lua: nhieu(x => x.zh, pool.filter(x => toneless(pyOf(x)) === toneless(pyOf(it)))) };
    const dung = it.loai.split('、');
    return { kieu, de: 'Từ này thuộc từ loại nào?', hien: it.zh, dap: dung[0], nhan: dung, lua: shuffle([dung[0], ...shuffle(POSL.slice(0, 11).filter(p => !dung.includes(p))).slice(0, 3)]) };
  }
  function kieuCho(it, i) { const ks = it.t === 'w' ? ['nghe', 'py', 'chu', ...(it.loai ? ['loai'] : [])] : ['nghe', 'py', 'chu']; return ks[i % ks.length]; }
  /* chạy lần lượt từng câu trong el; ghiKQ(it, dung) sau mỗi câu; xong(kq) khi hết */
  function chayCau(el, ds, ghiKQ, xong) {
    const cau = shuffle(ds).map((it, i) => ({ it, ...taoCau(it, kieuCho(it, i + (Math.random() * 3 | 0))) }));
    let i = 0, dung = 0; const sai = [];
    const ve = () => {
      if (i >= cau.length) return xong({ dung, tong: cau.length, sai });
      const c = cau[i];
      el.innerHTML = `<div class="qbar"><i style="width:${i / cau.length * 100}%"></i></div>
        <div class="q big"><div class="qt">Câu ${i + 1} / ${cau.length} · ${c.de} ${c.kieu === 'nghe' ? '<button class="ico" id="qsay">▶</button>' : ''}</div>
        ${c.hien ? `<div class="qz${c.hienPy ? ' p' : ' zh'}">${esc(c.hien)}</div>` : ''}
        <div class="opts">${c.lua.map(o => `<button class="opt${c.laPy ? ' py' : ''}" data-o="${esc(o)}">${esc(o)}</button>`).join('')}</div>
        <div id="qsau"></div></div>
        <div class="empty">Đúng ${dung} · Sai ${sai.length}</div>`;
      if (c.kieu === 'nghe') { $('#qsay').onclick = () => say(c.it.zh); setTimeout(() => say(c.it.zh), 200); }
      $$('.opt', el).forEach(b => b.onclick = () => {
        if (el.dataset.khoa) return; el.dataset.khoa = 1;
        const ok = (c.nhan || [c.dap]).includes(b.dataset.o);
        b.classList.add(ok ? 'right' : 'wrong');
        if (!ok) $$('.opt', el).forEach(x => { if (x.dataset.o === c.dap) x.classList.add('right'); });
        ok ? dung++ : sai.push(c.it); mimi(ok); ghiKQ(c.it, ok);
        const tiep = () => { el.dataset.khoa = ''; i++; ve(); };
        if (ok) { say(c.it.zh); setTimeout(tiep, 900); }
        else {
          $('#qsau').innerHTML = `<div class="dapan"><b class="zh">${esc(c.it.zh)}</b> ${esc(c.it.py)} ${c.it.t === 'w' && c.it.loai ? '· ' + esc(c.it.loai) : ''}
            <button class="btn sm" id="qtiep">Câu tiếp →</button></div>`;
          say(c.it.zh); $('#qtiep').onclick = tiep;
        }
      });
    };
    ve();
  }
  const ketQuaHTML = (kq, nut) => `<div class="card ketqua"><div class="big">${kq.dung} / ${kq.tong}</div><div>${Math.round(kq.dung / Math.max(1, kq.tong) * 100)} điểm</div>
    ${kq.sai.length ? `<h4>Cần xem lại</h4><div class="chips">${kq.sai.map(chipIt).join('')}</div>` : '<p>Tuyệt vời! Không sai câu nào 🎉</p>'}
    <div class="row" style="justify-content:center;margin-top:12px">${nut}</div></div>`;
  const ganChip = el => $$('.chip[data-k]', el).forEach(e => e.onclick = () => moChiTiet(e.dataset.k));

  /* =================================================================== HỌC MỚI */
  const hoc = {
    so: 20, nguon: 'tiep', tu: 1, den: 30, phien: null,
    chon() {
      const ds = dsHienTai(), moi = ds.filter(x => trangThai(x.k) === 'moi');
      if (this.nguon === 'tiep') return moi.slice(0, this.so);
      if (this.nguon === 'ngau') return shuffle(moi).slice(0, this.so);
      if (this.nguon === 'sao') return ds.filter(x => coSao(x.k) && trangThai(x.k) === 'moi').slice(0, this.so);
      return ds.filter(x => x.tt >= this.tu && x.tt <= this.den);
    },
    batDau(ds) { this.phien = { ds: ds.slice(0, this.nguon === 'khoang' ? 500 : Math.max(this.so, 1)), buoc: 1, fi: 0, chuaNho: [] }; },
    ve() {
      const el = $('#pg-hoc');
      if (!this.phien) return this.veChon(el);
      const p = this.phien, B = ['Xem thẻ', 'Flashcard', 'Kiểm tra', 'Xong'];
      el.innerHTML = `<div class="buoc">${B.map((b, i) => `<span class="${i + 1 === p.buoc ? 'on' : i + 1 < p.buoc ? 'qua' : ''}">${i + 1}. ${b}</span>`).join('')}
        <button class="btn ghost sm" id="hthoat">✕ Dừng</button></div><div id="hnd"></div>`;
      $('#hthoat').onclick = () => { this.phien = null; this.ve(); };
      const nd = $('#hnd');
      if (p.buoc === 1) {
        nd.innerHTML = `<p class="lead">${p.ds.length} ${tenLoai()} mới · bấm thẻ để xem chi tiết${S.loai === 'c' ? ', viết theo nét' : ''}.</p>
          <div class="row" style="margin-bottom:10px"><button class="btn sm" id="hnghe">▶ Nghe lần lượt</button><button class="btn ghost sm" id="hdung">■ Dừng</button></div>
          <div class="vgrid${S.loai === 'c' ? ' han' : ''}">${p.ds.map((x, i) => `<div class="vcard" data-k="${esc(x.k)}" data-i="${i}"><span class="n">${x.tt}</span>
            <button class="star${coSao(x.k) ? ' on' : ''}" data-s="${esc(x.k)}">${coSao(x.k) ? '★' : '☆'}</button>
            <div class="w${S.loai === 'c' ? ' han' : ''}">${esc(x.zh)}</div><div class="py">${esc(x.py)}</div>
            <div class="lb">${sub(x) ? `<span class="tag">${esc(sub(x))}</span>` : ''}<span class="tag gold">${CAPZH[x.cap]}</span></div></div>`).join('')}</div>
          <div class="row" style="justify-content:center;margin-top:16px"><button class="btn" id="htiep">Tiếp: Flashcard →</button></div>`;
        $$('.vcard', nd).forEach(c => c.onclick = e => { if (e.target.closest('.star')) return; moChiTiet(c.dataset.k); });
        $$('.vcard .star', nd).forEach(s => s.onclick = () => { datSao(s.dataset.s, !coSao(s.dataset.s)); s.classList.toggle('on'); s.textContent = s.classList.contains('on') ? '★' : '☆'; veTong(); });
        let dang = false;
        $('#hnghe').onclick = () => {
          dang = true; let k = 0;
          const buoc = () => {
            $$('.vcard', nd).forEach(c => c.style.outline = '');
            if (!dang || k >= p.ds.length) return;
            const c = $(`.vcard[data-i="${k}"]`, nd); if (c) { c.style.outline = '3px solid var(--gold)'; c.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
            say(p.ds[k++].zh, () => setTimeout(buoc, 500));
          };
          buoc();
        };
        $('#hdung').onclick = () => { dang = false; if (window.speechSynthesis) speechSynthesis.cancel(); };
        $('#htiep').onclick = () => { dang = false; p.buoc = 2; p.hang = p.ds.slice(); this.ve(); };
      } else if (p.buoc === 2) {
        if (!p.hang.length) { p.buoc = 3; return this.ve(); }
        const x = p.hang[0];
        nd.innerHTML = `<p class="lead">Nhìn chữ, nhớ pinyin${S.loai === 'w' ? ' và từ loại' : ''} rồi lật thẻ. “Chưa nhớ” → thẻ quay lại cuối hàng. Còn <b>${p.hang.length}</b> thẻ.</p>
          <div class="flash"><div class="fcard" id="fc">
            <div class="face front"><div class="w">${esc(x.zh)}</div><small style="color:var(--muted)">Nhấn để lật thẻ</small></div>
            <div class="face back"><div class="py">${esc(x.py)}</div><div class="pos">${esc(sub(x) || '—')}</div></div></div></div>
          <div class="row" style="justify-content:center;margin-top:14px"><button class="ico" id="fs" style="width:42px;height:42px">▶</button>
            <button class="btn ghost" id="fchua">😕 Chưa nhớ</button><button class="btn" id="fnho">😊 Nhớ rồi</button><button class="btn ghost sm" id="fbo">Bỏ qua Flashcard →</button></div>`;
        $('#fc').onclick = () => { $('#fc').classList.toggle('flip'); if ($('#fc').classList.contains('flip')) say(x.zh); };
        $('#fs').onclick = () => say(x.zh);
        $('#fnho').onclick = () => { p.hang.shift(); this.ve(); };
        $('#fchua').onclick = () => { p.hang.push(p.hang.shift()); this.ve(); };
        $('#fbo').onclick = () => { p.buoc = 3; this.ve(); };
      } else if (p.buoc === 3) {
        nd.innerHTML = '<div id="hq"></div>';
        chayCau($('#hq'), p.ds, (it, ok) => hocMoi(it.k, ok), kq => { p.kq = kq; p.buoc = 4; veTong(); this.ve(); });
      } else {
        nd.innerHTML = ketQuaHTML(p.kq, `<button class="btn" id="hlai">📖 Học tiếp ${this.so} ${tenLoai()} mới</button><button class="btn ghost" id="hon">🔁 Sang Ôn tập</button>`) +
          `<p class="empty" style="text-align:center">Đã lưu ${p.ds.length} ${tenLoai()} vào “đang học” · lịch ôn: ngày mai.</p>`;
        ganChip(nd);
        $('#hlai').onclick = () => { this.nguon = this.nguon === 'khoang' ? 'tiep' : this.nguon; this.batDau(this.chon()); this.ve(); };
        $('#hon').onclick = () => { this.phien = null; go('on'); };
      }
    },
    veChon(el) {
      const ds = dsHienTai(), moi = ds.filter(x => trangThai(x.k) === 'moi').length;
      const maxTT = ds.length ? Math.max(...ds.map(x => x.tt)) : 0;
      el.innerHTML = `<div class="card">
        <h3 style="margin-top:0">Học ${tenLoai()} mới <span class="zh">学新${S.loai === 'w' ? '词' : '字'}</span></h3>
        <p class="lead">Còn <b>${moi}</b> ${tenLoai()} chưa học${S.cap ? ' ở ' + CAPVI(S.cap) : ''}. Mỗi lượt: xem thẻ → flashcard → kiểm tra nhanh; xong lượt ${tenLoai()} được đưa vào lịch ôn.</p>
        <div class="lab">Số lượng mỗi lượt</div>
        <div class="seg" id="hso">${[10, 20, 30, 50].map(n => `<button data-v="${n}">${n}</button>`).join('')}<input id="hsotu" type="number" min="1" max="200" placeholder="khác" style="width:80px"></div>
        <div class="lab">Lấy ${tenLoai()} nào?</div>
        <div class="nguon">
          <label><input type="radio" name="hng" value="tiep"> Tiếp theo trong sách (chưa học)</label>
          <label><input type="radio" name="hng" value="ngau"> Ngẫu nhiên (chưa học)</label>
          <label><input type="radio" name="hng" value="sao"> Các mục ☆ chưa học</label>
          <label><input type="radio" name="hng" value="khoang"> Theo số TT: từ <input id="htu" type="number" min="1" style="width:80px"> đến <input id="hden" type="number" min="1" style="width:80px"> (học cả mục đã học)</label>
        </div>
        <div class="row" style="margin-top:14px"><button class="btn" id="hbd">▶ Bắt đầu</button><span class="empty" id="hxem"></span></div></div>`;
      const capNhat = () => {
        $$('#hso button').forEach(b => b.classList.toggle('on', +b.dataset.v === this.so));
        $$('input[name=hng]').forEach(r => r.checked = r.value === this.nguon);
        const n = this.chon().length; $('#hxem').textContent = n ? `Lượt này: ${n} ${tenLoai()}` : `Không có ${tenLoai()} nào phù hợp.`;
        $('#hbd').disabled = !n;
      };
      $('#htu').value = this.tu; $('#hden').value = this.den; $('#htu').max = $('#hden').max = maxTT;
      $$('#hso button').forEach(b => b.onclick = () => { this.so = +b.dataset.v; $('#hsotu').value = ''; capNhat(); });
      $('#hsotu').oninput = e => { const v = Math.max(1, Math.min(200, +e.target.value || 0)); if (v) { this.so = v; capNhat(); } };
      $$('input[name=hng]').forEach(r => r.onchange = () => { this.nguon = r.value; capNhat(); });
      $('#htu').oninput = e => { this.tu = +e.target.value || 1; this.nguon = 'khoang'; capNhat(); };
      $('#hden').oninput = e => { this.den = +e.target.value || 1; this.nguon = 'khoang'; capNhat(); };
      $('#hbd').onclick = () => { this.batDau(this.chon()); this.ve(); };
      capNhat();
    }
  };

  /* =================================================================== ÔN TẬP */
  const on = {
    so: 20, phien: null,
    nhom() {
      const ds = dsHienTai();
      return [
        ['han', '🔔', 'Cần ôn hôm nay', 'Theo lịch 1 – 3 – 7 – 14 – 30 ngày', ds.filter(x => denHan(x.k)).sort((a, b) => rec(a.k)[1] - rec(b.k)[1])],
        ['sao', '⭐', 'Các mục ☆', 'Những mục bạn đã đánh dấu', ds.filter(x => coSao(x.k))],
        ['sai', '❌', 'Hay sai', 'Sai nhiều hơn đúng, hoặc sai từ 2 lần', ds.filter(x => { const r = rec(x.k); return r && r[0] >= 0 && (r[3] >= 2 || r[3] > r[2]); }).sort((a, b) => rec(b.k)[3] - rec(a.k)[3])],
        ['tat', '📚', 'Tất cả đã học', 'Trộn ngẫu nhiên các mục đã học', shuffle(ds.filter(x => trangThai(x.k) !== 'moi'))]
      ];
    },
    ve() {
      const el = $('#pg-on');
      if (this.phien) {
        const p = this.phien;
        if (p.kq) {
          el.innerHTML = ketQuaHTML(p.kq, `<button class="btn" id="olai">🔁 Ôn lượt khác</button><button class="btn ghost" id="ove">← Chọn nhóm ôn</button>`);
          ganChip(el);
          $('#olai').onclick = () => { const g = this.nhom().find(x => x[0] === p.nhom); this.phien = { nhom: p.nhom, ds: g[4].slice(0, this.so) }; this.ve(); };
          $('#ove').onclick = () => { this.phien = null; this.ve(); };
          return;
        }
        el.innerHTML = `<div class="buoc"><span class="on">🔁 ${esc(p.ten || '')} · ${p.ds.length} ${tenLoai()}</span><button class="btn ghost sm" id="othoat">✕ Dừng</button></div><div id="oq"></div>`;
        $('#othoat').onclick = () => { this.phien = null; this.ve(); };
        chayCau($('#oq'), p.ds, (it, ok) => onLai(it.k, ok), kq => { p.kq = kq; veTong(); this.ve(); });
        return;
      }
      const G = this.nhom();
      el.innerHTML = `<div class="card"><h3 style="margin-top:0">Ôn tập <span class="zh">复习</span></h3>
        <div class="lab">Số câu mỗi lượt</div><div class="seg" id="oso">${[10, 20, 30, 50].map(n => `<button data-v="${n}">${n}</button>`).join('')}</div>
        <div class="ongrid">${G.map(g => `<button class="oncard" data-g="${g[0]}" ${g[4].length ? '' : 'disabled'}><span class="ic">${g[1]}</span><b>${g[2]}</b><span class="so">${g[4].length}</span><small>${g[3]}</small></button>`).join('')}</div>
        <p class="empty">Trả lời đúng → mục được giãn lịch ôn (1 → 3 → 7 → 14 → 30 ngày, đúng 5 lần liên tiếp là “đã thuộc”); trả lời sai → ôn lại từ ngày mai.</p></div>`;
      $$('#oso button').forEach(b => { b.classList.toggle('on', +b.dataset.v === this.so); b.onclick = () => { this.so = +b.dataset.v; this.ve(); }; });
      $$('.oncard', el).forEach(b => b.onclick = () => { const g = G.find(x => x[0] === b.dataset.g); this.phien = { nhom: g[0], ten: g[2], ds: g[4].slice(0, this.so) }; this.ve(); });
    }
  };

  /* ---------- nút đầu trang ---------- */
  const tpy = $('#tpy');
  if (tpy) {
    let an = false; try { an = localStorage.getItem('kho30-hidepy') === '1'; } catch (e) { }
    const set = h => { document.body.classList.toggle('py-on', !h); tpy.classList.toggle('on', !h); try { localStorage.setItem('kho30-hidepy', h ? '1' : '0'); } catch (e) { } };
    set(an); tpy.onclick = () => set(document.body.classList.contains('py-on'));
  }
  const tfs = $('#tfs');
  if (tfs) tfs.onclick = () => document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => { });

  khung();
  capNhatNhan();
  try { history.scrollRestoration = 'manual'; } catch (e) { }
  go((location.hash || '').slice(1));
  keo();
})();
