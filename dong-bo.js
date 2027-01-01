// ☁️ Đồng bộ tiến độ qua Google Sheet (Apps Script của bạn → file JSON trên Google Drive).
//  - Tự lưu: khi mở trang chủ / đổi trang mà tiến độ đã thay đổi (cách nhau ≥ 3 phút) và khi rời trang.
//  - Nút ☁️ trên đầu trang: Lưu ngay · Tải tiến độ về máy này.
//  - Máy mới (chưa có lộ trình): tự hỏi có muốn tải tiến độ đã lưu về không.
// Lưu MỌI khóa localStorage của trang (lộ trình, XP, câu sai, từ ⭐, bài viết, tiến độ trong từng bài…).
(function () {
  var URL_SHEET = window.KHT_SHEET_URL || '';
  var KHOA = 'kht_dong_bo', BO_QUA = [KHOA, 'kht_unlock_v1'], GIOI_HAN = 2e6; // mục > 2 triệu ký tự (thường là ghi âm) không đồng bộ
  var $ = function (id) { return document.getElementById(id); };
  var docJ = function (k, md) { try { return JSON.parse(localStorage.getItem(k)) || md; } catch (e) { return md; } };
  var ghiJ = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var gio = function (t) { var d = new Date(t); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + ' ' + ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); };
  var tenMay = function () { var u = navigator.userAgent; return (/Android/.test(u) ? 'Android' : /iPhone|iPad/.test(u) ? 'iPhone/iPad' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Máy khác') + ' · ' + (/Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Firefox\//.test(u) ? 'Firefox' : /Safari\//.test(u) ? 'Safari' : 'trình duyệt'); };

  function thuThap() {
    var du = {}, ks = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i); if (BO_QUA.indexOf(k) < 0) ks.push(k);
    }
    ks.sort();
    for (var j = 0; j < ks.length; j++) {
      var v = localStorage.getItem(ks[j]); if (v && v.length < GIOI_HAN) du[ks[j]] = v;
    }
    return du;
  }
  function vanTay(du) { var s = JSON.stringify(du), h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h + ':' + s.length; }

  var dangLuu = false;
  function luu(lyDo, xong) {
    if (!URL_SHEET) { if (xong) xong(false, 'Chưa gắn Google Sheet (cau-hinh.json → sheetUrl).'); return; }
    if (dangLuu) { if (xong) xong(false, 'Đang đồng bộ, chờ một chút…'); return; }
    dangLuu = true;
    var du = thuThap(), van = vanTay(du), luc = new Date().toISOString();
    lay(function (cu, loi) {
      if (!cu && loi) { dangLuu = false; if (xong) xong(false, 'Không kết nối được Drive để gộp dữ liệu — chưa ghi đè.'); return; }
      var gop = (cu && cu.co && cu.du && typeof cu.du === 'object') ? Object.assign({}, cu.du) : {};
      Object.keys(du).forEach(function (k) { gop[k] = du[k]; });
      fetch(URL_SHEET, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
        body: JSON.stringify({ loai: 'tien-do', luc: luc, may: tenMay(), ghiChu: lyDo || '', du: gop }) })
        .then(function () { dangLuu = false; ghiJ(KHOA, { luc: Date.now(), van: van }); veNut(); if (xong) xong(true); })
        .catch(function () { dangLuu = false; if (xong) xong(false, 'Không gửi được – kiểm tra mạng rồi thử lại.'); });
    });
  }
  function tuLuu() {
    if (!URL_SHEET) return;
    var st = docJ(KHOA, {}), van = vanTay(thuThap());
    if (st.van === van) return;
    if (st.luc && Date.now() - st.luc < 3 * 60e3) return;
    luu('tự động');
  }
  function lay(xong) {
    if (!URL_SHEET) return xong(null, 'Chưa gắn Google Sheet.');
    fetch(URL_SHEET + (URL_SHEET.indexOf('?') < 0 ? '?' : '&') + 'lay=tien-do', { cache: 'no-store' })
      .then(function (r) { return r.json(); }).then(function (o) { xong(o); }, function () { xong(null, 'Không tải được – kiểm tra mạng hoặc địa chỉ Apps Script.'); });
  }
  function apVao(o) {
    // Chỉ xóa những mục NHỎ có thể đã nằm trong bản lưu mà bản lưu không có; mục lớn (ghi âm…) không bao giờ bị xóa
    var du = o.du || {}, xoa = [];
    for (var i = 0; i < localStorage.length; i++) {
      var k = localStorage.key(i), v = localStorage.getItem(k) || '';
      if (BO_QUA.indexOf(k) < 0 && !(k in du) && v.length < GIOI_HAN) xoa.push(k);
    }
    xoa.forEach(function (k) { localStorage.removeItem(k); });
    Object.keys(du).forEach(function (k) { try { localStorage.setItem(k, du[k]); } catch (e) {} });
    ghiJ(KHOA, { luc: Date.now(), van: vanTay(thuThap()) });
    location.reload();
  }

  // ---------- Nút ☁️ trên đầu trang ----------
  var hop = document.createElement('div'); hop.className = 'dong-bo'; hop.id = 'dongBo';
  hop.innerHTML = '<button type="button" class="db-nut" title="Đồng bộ tiến độ">☁️</button><div class="db-hop" id="dbHop"></div>';
  var dau = document.querySelector('.dau'); if (dau) dau.appendChild(hop);
  function veNut() {
    var st = docJ(KHOA, {}), b = hop.querySelector('.db-nut');
    b.classList.toggle('chua', !URL_SHEET);
    b.classList.toggle('doi', !!URL_SHEET && st.van !== vanTay(thuThap()));
  }
  function veHop(tb) {
    var st = docJ(KHOA, {});
    $('dbHop').innerHTML = '<b>☁️ ĐỒNG BỘ TIẾN ĐỘ</b>' +
      (!URL_SHEET ? '<p>Chưa gắn Google Sheet nên tiến độ chỉ nằm trong trình duyệt này. Làm BƯỚC 1 trong HUONG-DAN.txt rồi dán địa chỉ vào cau-hinh.json.</p>'
        : '<p>' + (st.luc ? 'Lưu gần nhất: <b>' + gio(st.luc) + '</b>' : 'Chưa lưu lần nào trên máy này.') + '<br><small>Tự lưu khi có thay đổi (cách nhau ≥ 3 phút). Đồng bộ toàn bộ: Lộ trình · Ôn tập · Luyện viết · Quay là nói · Học đếm số.</small></p>' +
          '<button type="button" class="nut nho" id="dbLuu">☁️ Lưu lên ngay</button>' +
          '<button type="button" class="nut phu nho" id="dbTai">⬇️ Tải tiến độ về máy này</button>') +
      (tb ? '<p class="db-tb">' + tb + '</p>' : '');
    if ($('dbLuu')) $('dbLuu').onclick = function () { this.disabled = true; this.textContent = 'Đang lưu…'; luu('bấm tay', function (ok, loi) { veHop(ok ? '✅ Đã gửi lên Google Sheet.' : '⚠️ ' + loi); }); };
    if ($('dbTai')) $('dbTai').onclick = function () {
      var nut = this; nut.disabled = true; nut.textContent = 'Đang tải…';
      lay(function (o, loi) {
        if (!o) return veHop('⚠️ ' + loi);
        if (!o.co) return veHop('Chưa có bản lưu nào trên Google Sheet.');
        $('dbHop').insertAdjacentHTML('beforeend', '<div class="db-xac"><p>Bản lưu lúc <b>' + gio(o.luc) + '</b> (' + (o.may || 'máy khác') + ').<br>Tải về sẽ <b>thay toàn bộ</b> tiến độ đang có trên máy này.</p><button type="button" class="nut nho" id="dbXac">Đồng ý tải về</button></div>');
        nut.remove();
        $('dbXac').onclick = function () { apVao(o); };
      });
    };
  }
  hop.querySelector('.db-nut').onclick = function (e) { e.stopPropagation(); hop.classList.toggle('mo'); if (hop.classList.contains('mo')) veHop(); };
  document.addEventListener('click', function (e) { if (!hop.contains(e.target)) hop.classList.remove('mo'); });

  // ---------- Máy mới: hỏi tải tiến độ đã lưu ----------
  function hoiMayMoi() {
    if (!URL_SHEET || localStorage.getItem('kht_lt') || sessionStorage.getItem('kht_db_hoi')) return;
    sessionStorage.setItem('kht_db_hoi', '1');
    lay(function (o) {
      if (!o || !o.co || !o.du || !o.du.kht_lt) return;
      var b = document.createElement('div'); b.className = 'db-bao';
      b.innerHTML = '<span>☁️ Tìm thấy tiến độ đã lưu lúc <b>' + gio(o.luc) + '</b> (' + (o.may || 'máy khác') + '). Tải về máy này để học tiếp?</span><button type="button" class="nut nho" id="dbBaoTai">Tải về</button><button type="button" class="nut phu nho" id="dbBaoBo">Để sau</button>';
      var nd = $('nd'); nd.parentNode.insertBefore(b, nd);
      $('dbBaoTai').onclick = function () { apVao(o); };
      $('dbBaoBo').onclick = function () { b.remove(); };
    });
  }

  veNut();
  hoiMayMoi();
  setTimeout(tuLuu, 4000);
  window.addEventListener('hashchange', function () { setTimeout(function () { veNut(); tuLuu(); }, 1500); });
  window.addEventListener('pageshow', function (e) { if (e.persisted) setTimeout(function () { veNut(); tuLuu(); }, 1500); });
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') tuLuu(); });
  window.KHT_DONG_BO = { luu: luu, lay: lay };
})();
