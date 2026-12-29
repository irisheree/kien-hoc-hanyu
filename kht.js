// KIẾN HỌC TẬP – bản Netlify. xay.js chèn file này (sau /cau-hinh.js) vào ĐẦU <head> của mọi trang bài học.
// 1. Bắt mọi lần bài học gửi kết quả lên Google Apps Script → gửi về Google Sheet của bạn (window.KHT_SHEET_URL).
//    Gửi lỗi (mất mạng) → giữ lại trên máy, lần sau mở trang tự gửi lại.
// 2. Luyện dịch: gửi bảng tổng kết cuối buổi.
// 3. Tự điền Họ tên / Lớp, bỏ bước "Thông tin thí sinh" (chỉ 1 người dùng).
// 4. Nút "Trang chủ".
(function () {
  if (window.__kht) return;
  window.__kht = true;
  var LA_TOP = window.top === window;
  var phan = location.pathname.replace(/^\/kien-hoc-hanyu(?=\/|$)/, '').split('/'); // ["", "khoa", "<id>", ...]
  var khoa = phan[1] === 'khoa' ? (phan[2] || '') : '';
  var conLai = decodeURIComponent(phan.slice(3).join('/'));
  // Khóa trang dùng cho Góc ôn tập: "<khoa>/<đường dẫn>" (bỏ index.html) – khớp duongDan trong danh-muc.json
  var KEY_TRANG = khoa ? khoa + '/' + conLai.replace(/(^|\/)index\.html?$/i, '$1') : '';
  function docJ(k, md) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? md : v; } catch (e) { return md; } }
  function ghiJ(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var SHEET = window.KHT_SHEET_URL || '';
  var TEN = window.KHT_TEN || 'Kiến Học Tập', LOP = window.KHT_LOP || 'Tự học';
  // Bài học chỉ chịu gửi khi có địa chỉ Sheet → đặt sẵn 1 địa chỉ giả, rồi chặn lại ở dưới
  var DIA_CHI_GIA = 'https://script.google.com/macros/s/KHT-WEBSITE/exec';
  // (cau-hinh.js của Sách bài tập gán "" → bỏ qua giá trị rỗng, luôn có địa chỉ để bài chịu gửi)
  (function () {
    var giaTri = window.HSK_SHEET_URL || DIA_CHI_GIA;
    try {
      Object.defineProperty(window, 'HSK_SHEET_URL', { configurable: true,
        get: function () { return giaTri; }, set: function (v) { if (v) giaTri = v; } });
    } catch (e) { window.HSK_SHEET_URL = giaTri; }
  })();

  var fetchGoc = window.fetch ? window.fetch.bind(window) : null;
  var HANG = 'kht_hang_cho';
  function docHang() { try { return JSON.parse(localStorage.getItem(HANG) || '[]'); } catch (e) { return []; } }
  function ghiHang(ds) { try { localStorage.setItem(HANG, JSON.stringify(ds.slice(-100))); } catch (e) {} }
  function guiThat(chuoi) {
    if (!SHEET || !fetchGoc) return Promise.reject(new Error('chua-co-sheet'));
    return fetchGoc(SHEET, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: chuoi, keepalive: chuoi.length < 60000 });
  }
  function guiLai() {
    var ds = docHang(); if (!ds.length || !SHEET) return;
    ghiHang([]);
    ds.forEach(function (c) { guiThat(c).catch(function () { var h = docHang(); h.push(c); ghiHang(h); }); });
  }
  var daGui = {};
  function guiKetQua(duLieu, loai) {
    var tho = typeof duLieu === 'string' ? duLieu : JSON.stringify(duLieu);
    var k = tho.length + ':' + tho.slice(0, 300);
    if (daGui[k]) return; daGui[k] = 1;
    var obj = duLieu;
    if (typeof obj === 'string') { try { obj = JSON.parse(obj); } catch (e) { obj = { noiDung: obj }; } }
    // Ghi nhớ "bài này đã nộp" → trang chủ (Lộ trình) tự đánh dấu xong
    try { var dn = JSON.parse(localStorage.getItem('kht_da_nop') || '{}'), cl = conLai.replace(/(^|\/)index\.html?$/i, '$1'); dn[khoa + '/' + cl + (khoa === 'luyen-dich' ? location.search : '')] = Date.now(); localStorage.setItem('kht_da_nop', JSON.stringify(dn)); } catch (e) {}
    // Góc ôn tập: câu sai của lần nộp gần nhất (Sách bài tập, Đề thi) → "Ôn câu sai"
    try {
      if (/^(sbt|thi)-/.test(khoa) && obj && obj.answers && typeof obj.answers === 'object') {
        var kq = docJ('kht_ot_kq', {}), ds = Object.keys(obj.answers);
        kq[KEY_TRANG] = { luc: Date.now(), pt: Number(obj.percent) || 0, tong: ds.length,
          sai: ds.filter(function (c) { var t = obj.answers[c]; return t && t.ok === false; }).slice(0, 200) };
        ghiJ('kht_ot_kq', kq);
      }
    } catch (e) {}
    var goi = JSON.stringify({ thoiGian: new Date().toISOString(), khoa: khoa, trang: conLai || location.pathname, tieuDe: document.title, loai: loai || 'nop-bai', duLieu: obj });
    guiThat(goi).then(function () { thongBao('✅ Đã lưu kết quả vào Google Sheet'); })
      .catch(function () { var h = docHang(); h.push(goi); ghiHang(h); if (SHEET) thongBao('⚠️ Chưa gửi được – sẽ tự gửi lại lần sau'); });
  }
  function laGoogle(u) { return /^https:\/\/script\.google(usercontent)?\.com\//.test(u); }
  function thanhChuoi(body) {
    if (typeof body === 'string') return body;
    try {
      if (body instanceof URLSearchParams) return JSON.stringify(Object.fromEntries(body));
      if (typeof FormData !== 'undefined' && body instanceof FormData) { var o = {}; body.forEach(function (v, k) { o[k] = typeof v === 'string' ? v : '[file]'; }); return JSON.stringify(o); }
      if (body instanceof Blob) return null;
    } catch (e) {}
    return body == null ? '' : String(body);
  }
  var phanHoiOk = function () { return new Response('{"ok":true,"result":"success"}', { status: 200, headers: { 'Content-Type': 'application/json' } }); };

  // fetch
  if (fetchGoc) window.fetch = function (url, opt) {
    try {
      var u = String((url && url.url) || url);
      if (laGoogle(u)) {
        var m = String((opt && opt.method) || 'GET').toUpperCase();
        if (m === 'POST') { var c = thanhChuoi(opt.body); if (c) guiKetQua(c); }
        return Promise.resolve(phanHoiOk());
      }
    } catch (e) {}
    return fetchGoc.apply(window, arguments);
  };
  // sendBeacon
  if (navigator.sendBeacon) {
    var beaconGoc = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = function (url, data) {
      if (laGoogle(String(url))) { var c = thanhChuoi(data); if (c) guiKetQua(c); return true; }
      return beaconGoc(url, data);
    };
  }
  // XMLHttpRequest
  (function () {
    var X = window.XMLHttpRequest; if (!X) return;
    var mo = X.prototype.open, gui = X.prototype.send;
    X.prototype.open = function (m, u) { this.__khtG = laGoogle(String(u)); this.__khtM = String(m).toUpperCase(); if (this.__khtG) return; return mo.apply(this, arguments); };
    X.prototype.send = function (body) {
      if (!this.__khtG) return gui.apply(this, arguments);
      if (this.__khtM === 'POST') { var c = thanhChuoi(body); if (c) guiKetQua(c); }
      var x = this;
      try { Object.defineProperty(x, 'readyState', { value: 4 }); Object.defineProperty(x, 'status', { value: 200 }); Object.defineProperty(x, 'responseText', { value: '{"ok":true}' }); Object.defineProperty(x, 'response', { value: '{"ok":true}' }); } catch (e) {}
      setTimeout(function () {
        if (typeof x.onreadystatechange === 'function') x.onreadystatechange();
        if (typeof x.onload === 'function') x.onload();
        try { x.dispatchEvent(new Event('load')); x.dispatchEvent(new Event('loadend')); } catch (e) {}
      }, 50);
    };
  })();

  // Luyện dịch: gửi bảng tổng kết cuối buổi
  // + 🔖 Câu dịch cần ôn (lưu trên máy: kht_ot_cau_dich = [{id, dir, luc, dung, tay}]) – giống website gốc:
  //   câu sai / gần đúng tự vào danh sách; bấm 🔖 để lưu / bỏ; đúng 2 lần liên tiếp thì tự rời danh sách.
  //   Mở /khoa/luyen-dich/?on=1 → vào thẳng chế độ ôn các câu đã lưu.
  if (khoa === 'luyen-dich') (function () {
    var CD = 'kht_ot_cau_dich';
    var ds = function () { return docJ(CD, []); };
    var luu = function (d) { ghiJ(CD, d.slice(0, 300)); };
    var co = function (id) { return ds().some(function (c) { return c.id === id; }); };
    var LUU = '🔖 Lưu câu để ôn', DA = '🔖 Đã lưu để ôn · bấm để bỏ';
    var css = function () {
      if (document.getElementById('kht-luu-css')) return;
      var s = document.createElement('style'); s.id = 'kht-luu-css';
      s.textContent = '.tt-luu{display:inline-flex;align-items:center;gap:6px;margin-top:10px;padding:7px 12px;border-radius:999px;border:1.5px solid #b9d4f3;background:#eef5fd;color:#1f5fa8;font:600 13px/1.2 "Be Vietnam Pro",system-ui,sans-serif;cursor:pointer}'
        + '.tt-luu.co{background:#1f6fbf;border-color:#1f6fbf;color:#fff}.tt-luu-tb{display:block;margin-top:6px;color:#1f5fa8;font-size:13px}'
        + 'details.wrong .tt-luu{margin:6px 0 0}#tt-on-cau{margin-top:10px;width:100%;background:#eef5fd;color:#1f5fa8;border:1.5px solid #b9d4f3}#tt-on-cau b{color:#1f6fbf}'
        + '.tt-dang-on{background:#1f6fbf;color:#fff;border-radius:999px;padding:2px 10px;font-size:12px;font-weight:700;margin-left:6px}';
      document.head.appendChild(s);
    };
    var veNut = function () { [].forEach.call(document.querySelectorAll('.tt-luu[data-id]'), function (b) { var c = co(b.dataset.id); b.classList.toggle('co', c); b.textContent = c ? DA : LUU; }); };
    var taoNut = function (id, dir) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'tt-luu'; b.dataset.id = id; b.dataset.dir = dir;
      b.addEventListener('click', function (e) {
        e.preventDefault(); e.stopPropagation();
        var d = ds(), bo = co(id);
        if (bo) d = d.filter(function (c) { return c.id !== id; });
        else d.unshift({ id: id, dir: dir, luc: Date.now(), dung: 0, tay: true });
        luu(d); veNut(); veNutOn();
      });
      return b;
    };
    var veNutOn = function () {
      var n = ds().length, b = document.getElementById('tt-on-cau'), st = document.getElementById('btn-start');
      if (st && !b && n) { css(); b = document.createElement('button'); b.type = 'button'; b.id = 'tt-on-cau'; b.className = 'btn big'; st.insertAdjacentElement('afterend', b); b.onclick = batDauOn; }
      if (b) { b.hidden = !n; b.innerHTML = '🔁 Ôn câu đã lưu <b>(' + n + ')</b>'; }
      var s = document.getElementById('tt-on-cau-2'); if (s) { s.hidden = !n; s.textContent = '🔁 Ôn câu đã lưu (' + n + ')'; }
    };
    var dangOn = false;
    var batDauOn = function () {
      var d = ds(); if (!d.length || !window.LD_APP) return;
      var chon = d.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 30);
      if (window.LD_APP.batDau(chon)) {
        dangOn = true;
        var q = document.getElementById('qcount');
        if (q && !document.querySelector('.tt-dang-on')) { css(); q.insertAdjacentHTML('afterend', '<span class="tt-dang-on">🔖 Ôn câu đã lưu</span>'); }
      }
    };
    var h = window.LD_HOOK || {}, tkGoc = h.tongKet;
    h.sanSang = function () { veNutOn(); if (/[?&]on=1\b/.test(location.search)) setTimeout(batDauOn, 0); };
    h.cham = function (rec) {
      if (!rec || !rec.it || !rec.it.id) return;
      var id = rec.it.id, d = ds(), x = d.filter(function (c) { return c.id === id; })[0], roi = false;
      // 📉 Chủ điểm yếu: đếm sai / đúng theo chủ điểm ngữ pháp của câu (rec.it.g = ["h3-04", …])
      try {
        if (!rec.over && rec.it.g && rec.it.g.length) {
          var Y = docJ('kht_ot_yeu', {}), dg = (Number(rec.pt) || 0) >= 1;
          rec.it.g.forEach(function (k) { var y = Y[k] || { s: 0, d: 0 }; if (dg) y.d++; else y.s++; y.luc = Date.now(); Y[k] = y; });
          ghiJ('kht_ot_yeu', Y);
        }
      } catch (e) {}
      if (rec.over) { if (x && !x.tay) d = d.filter(function (c) { return c.id !== id; }); } // bấm "tôi dịch đúng": câu tự lưu thì bỏ ra
      else if ((Number(rec.pt) || 0) < 1) { if (x) { x.dung = 0; x.dir = rec.dir; x.luc = Date.now(); } else d.unshift({ id: id, dir: rec.dir, luc: Date.now(), dung: 0, tay: false }); }
      else if (x) { x.dung = (x.dung || 0) + 1; if (x.dung >= 2) { d = d.filter(function (c) { return c.id !== id; }); roi = true; } }
      luu(d);
      var box = document.getElementById('result'); if (!box) return;
      css();
      var cu = box.querySelector('.tt-luu-o'); if (cu) cu.remove();
      var o = document.createElement('div'); o.className = 'tt-luu-o';
      o.appendChild(taoNut(id, rec.dir));
      var tb = roi ? '🎉 Đúng 2 lần liên tiếp – đã rời danh sách ôn' : !rec.over && rec.pt < 1 ? 'Đã tự lưu vào Câu cần ôn' : co(id) ? 'Đúng thêm 1 lần nữa là rời danh sách' : '';
      if (tb) o.insertAdjacentHTML('beforeend', '<span class="tt-luu-tb">' + tb + '</span>');
      box.appendChild(o); veNut(); veNutOn();
    };
    h.tongKet = function (el) {
      try { guiKetQua({ hoTen: TEN, lop: LOP, tongKet: (el.innerText || '').replace(/\n{2,}/g, '\n').slice(0, 3000) }, 'luyen-dich'); } catch (e) {}
      try {
        css();
        [].forEach.call(el.querySelectorAll('details.wrong[data-id]'), function (d) {
          var s = d.querySelector('summary'); if (s && !s.querySelector('.tt-luu')) s.appendChild(taoNut(d.dataset.id, d.dataset.dir || 'v2z'));
        });
        var acts = el.querySelector('.sum-acts');
        if (acts && !document.getElementById('tt-on-cau-2')) {
          var b = document.createElement('button'); b.type = 'button'; b.id = 'tt-on-cau-2'; b.className = 'btn ghost'; b.onclick = batDauOn;
          acts.insertBefore(b, acts.firstChild);
        }
        if (dangOn) { dangOn = false; var t = document.querySelector('.tt-dang-on'); if (t) t.remove(); }
        veNut(); veNutOn();
      } catch (e) {}
      if (tkGoc) return tkGoc.apply(this, arguments);
    };
    window.LD_HOOK = h;
  })();

  if (!LA_TOP) return;
  setTimeout(guiLai, 3000);

  // ---------- Góc ôn tập: đếm thời gian học trang này → kht_ot_hoc["<khoa>/<đường dẫn>"] = giây ----------
  // Chỉ đếm khi tab đang hiện và có thao tác trong 5 phút gần đây. SGK ≥ 10 phút = "đã học"; Ngữ pháp ≥ 1 phút = "đã xem".
  if (KEY_TRANG) (function () {
    var hd = Date.now(), BUOC = 15;
    ['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'].forEach(function (ev) { addEventListener(ev, function () { hd = Date.now(); }, { passive: true, capture: true }); });
    setInterval(function () {
      if (document.hidden || Date.now() - hd > 5 * 60e3) return;
      var hoc = docJ('kht_ot_hoc', {}); hoc[KEY_TRANG] = (hoc[KEY_TRANG] || 0) + BUOC; ghiJ('kht_ot_hoc', hoc);
    }, BUOC * 1000);
  })();

  // ---------- Thông báo nhỏ ----------
  var hopTb = null, henTb = null;
  function thongBao(chu) {
    if (!document.body) return;
    if (!hopTb) { hopTb = document.createElement('div'); hopTb.id = 'kht-tb'; document.body.appendChild(hopTb); }
    hopTb.textContent = chu; hopTb.className = 'hien';
    clearTimeout(henTb); henTb = setTimeout(function () { hopTb.className = ''; }, 3500);
  }

  function khiSanSang(fn) { if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', fn); else fn(); }
  khiSanSang(function () {
    var s = document.createElement('style');
    s.textContent = '#kht-nut{position:fixed;left:12px;bottom:12px;z-index:2147483000;display:flex;align-items:center;gap:6px;' +
      'padding:4px 12px 4px 4px;border-radius:999px;background:#1f6fbf;color:#fff;font:600 13px/1 "Be Vietnam Pro",system-ui,sans-serif;' +
      'text-decoration:none;box-shadow:0 2px 10px rgb(19 79 147 / .35);opacity:.92}' +
      '#kht-nut:hover{opacity:1}#kht-nut img{width:28px;height:28px;border-radius:50%;background:#fff}' +
      '.kht-tudien{background:#f5faff!important}@media print{#kht-nut,#kht-tb{display:none}}' +
      '.nut-noi.nut-ghi{bottom:58px!important}.nut-noi.nut-len{bottom:112px!important}' +
      '@media(max-width:640px){.nut-noi.nut-ghi{left:12px!important;bottom:56px!important}.nut-noi.nut-len{left:12px!important;bottom:106px!important}}' +
      'body:has(#modal.on) #kht-nut{display:none!important}' +
      '#kht-tb{position:fixed;left:50%;bottom:20px;transform:translate(-50%,20px);opacity:0;pointer-events:none;z-index:2147483001;' +
      'background:#134f93;color:#fff;padding:10px 16px;border-radius:12px;font:600 14px/1.3 "Be Vietnam Pro",system-ui,sans-serif;transition:.25s;box-shadow:0 6px 24px rgb(19 79 147 / .3)}' +
      '#kht-tb.hien{opacity:1;transform:translate(-50%,0)}';
    document.head.appendChild(s);
    var laCongCu = (khoa === 'kien-viet-hanyu' || khoa === 'kien-hoc-dem-so' || khoa === 'quay-la-noi');
    if (laCongCu) {
      try {
        var dm = docJ('kht_da_mo', {});
        dm['/kien-hoc-hanyu/khoa/' + khoa + '/'] = Date.now();
        ghiJ('kht_da_mo', dm);
      } catch (e) {}
    }
    if (!document.getElementById('kht-nut') && !laCongCu) {
      var a = document.createElement('a');
      a.id = 'kht-nut'; a.href = '/kien-hoc-hanyu/'; a.title = 'Về trang chủ Kiến Học Tập';
      a.innerHTML = '<img src="/kien-hoc-hanyu/logo-kien.png" alt=""><span>Trang chủ</span>';
      document.body.appendChild(a);
    }

    // Tự điền họ tên, lớp
    function dien(o, v) {
      if (!o || !v || o.dataset.kht === '1') return;
      o.dataset.kht = '1';
      if (o.value.trim()) return;
      o.value = v; o.classList.add('kht-tudien');
      o.dispatchEvent(new Event('input', { bubbles: true }));
      o.dispatchEvent(new Event('change', { bubbles: true }));
    }
    function dienHet() {
      // Sách bài tập: điền rồi ẩn khung "Họ và tên / Lớp"
      var ten = document.getElementById('stu-name');
      if (ten) {
        dien(ten, TEN); dien(document.getElementById('stu-cls'), LOP);
        var khung = ten.closest('.stu');
        if (khung && khung.style.display !== 'none') khung.style.display = 'none';
      }
      // Đề thi: tự điền "Bước 1 · Thông tin thí sinh" rồi bấm Tiếp tục
      var fTen = document.getElementById('fName'), fLop = document.getElementById('fCls'), tiep = document.getElementById('bNext');
      if (fTen && tiep && !fTen.dataset.kht) {
        fTen.dataset.kht = '1';
        fTen.value = TEN; if (fLop) fLop.value = LOP;
        setTimeout(function () { tiep.click(); }, 0);
      }
      var sua = document.getElementById('bEdit'); if (sua) sua.style.display = 'none';
    }
    dienHet();
    new MutationObserver(dienHet).observe(document.body, { childList: true, subtree: true });

    // ⭐ Từ khó: nút ☆ trên từng thẻ từ vựng (.vcard) của bài SGK + khung chi tiết từ (.mhead).
    // Lưu chung với "Từ khó của tôi" ở Góc ôn tập: localStorage kht_ot_tu_kho = [{zh, py, vi, luc}].
    if (/^sgk-/.test(khoa)) (function () {
      var KK = 'kht_ot_tu_kho';
      var stl = document.createElement('style');
      stl.textContent = '.vcard{position:relative}.tt-sao{position:absolute;top:6px;right:6px;z-index:2;width:30px;height:30px;border-radius:50%;border:1px solid #d3e3f4;background:#fff;color:#c9a227;font-size:16px;line-height:1;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(19,79,147,.15);transition:transform .15s}'
        + '.tt-sao:hover{transform:scale(1.12)}.tt-sao.co{background:#fff6d6;border-color:#f0d58a}'
        + '.tt-sao.tt-sao-to{position:static;display:inline-flex;vertical-align:middle;width:44px;height:44px;font-size:22px;margin-left:10px;border:0;box-shadow:0 2px 8px rgba(0,0,0,.18)}'
        + '@media(max-width:640px){.tt-sao.tt-sao-to{width:36px;height:36px;font-size:18px;margin-left:8px}}';
      document.head.appendChild(stl);
      var dsKho = function () { return docJ(KK, []); };
      var coKho = function (zh) { return dsKho().some(function (x) { return x.zh === zh; }); };
      var tuCua = function (the) {
        var L = window.LESSON, i = +the.getAttribute('data-i'), v = L && L.vocab && L.vocab[i];
        var w = the.querySelector('.w'), py = the.querySelector('.py'), m = the.querySelector('.m .t-vi') || the.querySelector('.m');
        var zh = (v && v.zh) || (w && w.textContent.trim());
        if (!zh) return null;
        return { zh: zh, py: (v && v.py) || (py && py.textContent.trim()) || '', vi: String((v && v.vi) || (m && m.textContent.trim()) || '').split(/[;；]/)[0].trim().slice(0, 120) };
      };
      var tuKhung = function (head) {
        var w = head.querySelector('.w'), zh = w && w.textContent.trim(); if (!zh) return null;
        var L = window.LESSON || {}, v = null;
        [L.vocab, L.proper].forEach(function (ds) { if (!v && ds && ds.find) v = ds.find(function (x) { return x && x.zh === zh; }); });
        var py = head.querySelector('.py'), m = head.querySelector('.vi .t-vi') || head.querySelector('.vi');
        return { zh: zh, py: (v && v.py) || (py && py.textContent.replace(/[▶☆⭐]/g, '').trim()) || '', vi: String((v && v.vi) || (m && m.textContent.trim()) || '').split(/[;；]/)[0].trim().slice(0, 120) };
      };
      var veSao = function (nut, c) { // chỉ đổi khi khác → không tự kích MutationObserver lặp vô hạn
        if (nut.textContent === (c ? '⭐' : '☆')) return;
        nut.classList.toggle('co', c); nut.textContent = c ? '⭐' : '☆'; nut.title = c ? 'Bỏ khỏi Từ khó' : 'Đánh dấu Từ khó (ôn ở Góc ôn tập)';
      };
      var bamSao = function (e) {
        e.preventDefault(); e.stopPropagation();
        var t = e.currentTarget._tu(); if (!t) return;
        var bo = coKho(t.zh), d = dsKho().filter(function (x) { return x.zh !== t.zh; });
        if (!bo) d.unshift({ zh: t.zh, py: t.py, vi: t.vi, luc: new Date().toISOString() });
        ghiJ(KK, d.slice(0, 300));
        thongBao(bo ? 'Đã bỏ khỏi Từ khó' : '⭐ Đã thêm vào Từ khó – ôn ở Góc ôn tập');
        ganSao();
      };
      var taoNut = function (lop, layTu) { var n = document.createElement('button'); n.type = 'button'; n.className = lop; n._tu = layTu; n.addEventListener('click', bamSao); return n; };
      var ganSao = function () {
        var kho = dsKho(), c = function (zh) { return kho.some(function (x) { return x.zh === zh; }); };
        var ds = document.querySelectorAll('.vcard[data-i]');
        for (var j = 0; j < ds.length; j++) {
          var the = ds[j], w = tuCua(the); if (!w) continue;
          var nut = the.querySelector(':scope > .tt-sao');
          if (!nut) { nut = taoNut('tt-sao', tuCua.bind(null, the)); the.appendChild(nut); }
          veSao(nut, c(w.zh));
        }
        var heads = document.querySelectorAll('.mhead');
        for (var k = 0; k < heads.length; k++) {
          var hd = heads[k], t = tuKhung(hd); if (!t) continue;
          var n2 = hd.querySelector('.tt-sao-to');
          if (!n2) {
            n2 = taoNut('tt-sao tt-sao-to', tuKhung.bind(null, hd));
            var cho = hd.querySelector('#mplay') || hd.querySelector('.py');
            if (cho && cho.id === 'mplay') cho.insertAdjacentElement('afterend', n2); else if (cho) cho.appendChild(n2); else continue;
          }
          veSao(n2, c(t.zh));
        }
      };
      ganSao();
      var hen = null; // thẻ từ vẽ lại khi đổi phần / lọc → gắn lại nút
      new MutationObserver(function () { clearTimeout(hen); hen = setTimeout(ganSao, 120); }).observe(document.body, { childList: true, subtree: true });
      addEventListener('storage', function (e) { if (e.key === KK) ganSao(); });
    })();
  });
})();
