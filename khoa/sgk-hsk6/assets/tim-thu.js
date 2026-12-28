/* ===== Tô nền vàng nhạt CHỈ cho cấu trúc ngữ pháp của từng điểm + nền tím nhạt cho từ loại trong công thức (đi cùng tim-thu.css) =====
   Cấu trúc lấy từ tiêu đề khối (summary .gz):
     "挺……的"  → tô 挺 và chữ 的 đi sau nó trong cùng vế câu (VD 挺好的, 挺 + 形容词 + 的)
     "就 / 才" → tô từng chữ 就, 才
     "坏了", "各自" → tô đúng cụm đó
   Mỗi khối chỉ tô cấu trúc của chính khối đó. Không sửa dữ liệu bài; tự tô lại khi bật/tắt pinyin. */
(function () {
  var LOP = 'np-hl';
  var BO_QUA = '的了得地着过吗呢吧啊呀是在有不也都和与';
  var CJK = /[㐀-鿿]/;
  var NGAT = '。；;！？!?，,、：:\n';

  function chuGoc(el) {
    var s = '';
    el.childNodes.forEach(function (n) {
      if (n.nodeName === 'RT' || n.nodeName === 'RP') return;
      s += n.nodeType === 3 ? n.data : chuGoc(n);
    });
    return s;
  }

  // chữ quá phổ biến: nếu là phần ĐẦU của cấu trúc nhiều phần thì chỉ tô khi khớp đủ cả cụm
  var PHO_BIEN = BO_QUA + '起来下上到说就把被给对会能要去出过一很太还又再才没让使从向往跟比';

  // Đọc tiêu đề khối → danh sách mẫu {phan: [[lựa chọn…], …], quaPhay}
  //   "挺……的" → [[挺],[的]] · "动词+得/不+起" → [[得,不],[起]] (bỏ từ loại) · "既然……，就……" → [[既然],[就]] (được qua dấu phẩy)
  //   "记录 — 纪录" → hai mẫu riêng (so sánh hai từ)
  function mauCuaKhoi(khoi) {
    var gz = khoi.querySelector('summary .gz');
    if (!gz) return [];
    var s = chuGoc(gz).replace(/\s+/g, '').replace(/（[^）]*）|\([^)]*\)/g, '');
    if (!s || s.length > 24) return [];
    var ds = [];
    s.split(/[—–]|vs/i).forEach(function (vet) {
      var quaPhay = /[，,]/.test(vet);
      // khoảng cách cho phép trước mỗi phần: "……" / dấu phẩy = cách quãng (≤30 chữ);
      // "+" = sát nhau, trừ khi giữa có một từ loại (VD 挺 + 形容词 + 的 → cách ≤6 chữ)
      var phan = [], gap = 0;
      vet.split(/([…\.·•~～]+|[+＋]|[，,])/).forEach(function (tok) {
        if (!tok) return;
        if (/^[…\.·•~～，,]+$/.test(tok)) { gap = 30; return; }
        if (/^[+＋]$/.test(tok)) return;
        var all = tok.split(/[\/／、]/).filter(function (a) { return CJK.test(a); });
        var alts = all.filter(function (a) { return TU_LOAI.indexOf(a) < 0; });
        if (!alts.length) { if (all.length) gap = Math.max(gap, 6); return; }   // chỉ là từ loại → chỗ trống
        phan.push({ alts: alts, gap: gap }); gap = 0;
      });
      if (!phan.length) return;
      if (phan.length === 1 && phan[0].alts.length === 1 && phan[0].alts[0].length === 1 && BO_QUA.indexOf(phan[0].alts[0]) > -1) return;
      ds.push({ phan: phan, quaPhay: quaPhay });
    });
    return ds;
  }

  // Gom chữ của 1 vùng thành chuỗi + bản đồ từng chữ → (ruby) hoặc (nút chữ, vị trí)
  function docVung(goc) {
    var chu = '', map = [];
    (function di(n) {
      n.childNodes.forEach(function (c) {
        if (c.nodeType === 3) {
          for (var i = 0; i < c.data.length; i++) { chu += c.data[i]; map.push({ t: c, i: i }); }
        } else if (c.nodeName === 'RUBY') {
          var b = chuGoc(c);
          for (var j = 0; j < b.length; j++) { chu += b[j]; map.push({ r: c }); }
        } else if (c.nodeType === 1 && c.nodeName !== 'RT' && !c.classList.contains(LOP)) {
          if (/^(DIV|P|LI|TD|TH|TR|TABLE|UL|OL|DETAILS|SECTION|H\d)$/.test(c.nodeName)) { chu += '\n'; map.push({}); }
          di(c);
          if (/^(DIV|P|LI|TD|TH)$/.test(c.nodeName)) { chu += '\n'; map.push({}); }
        }
      });
    })(goc);
    return { chu: chu, map: map };
  }

  function khopTai(chu, x, alts) { // lựa chọn nào khớp tại vị trí x (ưu tiên dài)
    var hit = null;
    alts.forEach(function (a) { if (chu.substr(x, a.length) === a && (!hit || a.length > hit.length)) hit = a; });
    return hit;
  }
  function timViTri(chu, mau) { // trả về các vị trí chữ cần tô
    var kq = [], phan = mau.phan, dau = phan[0].alts;
    var ngat = mau.quaPhay ? '。；;！？!?\n' : NGAT;
    // phần đầu "mạnh" (VD 挺, 既然, 拿) luôn tô; phần đầu phổ biến (VD 在, 不, 得) chỉ tô khi đủ cụm
    var manh = phan.length === 1 || dau.some(function (a) { return a.length > 1 || PHO_BIEN.indexOf(a) < 0; });
    for (var x0 = 0; x0 < chu.length; x0++) {
      var h = khopTai(chu, x0, dau);
      if (!h) continue;
      var pos = [];
      for (var k1 = 0; k1 < h.length; k1++) pos.push(x0 + k1);
      var viTri = x0 + h.length, du = true;
      for (var m = 1; m < phan.length; m++) {
        var b = -1, hb = null;
        for (var x = viTri; x <= Math.min(chu.length - 1, viTri + phan[m].gap); x++) {
          if (x > viTri && ngat.indexOf(chu[x - 1]) > -1) break;
          if ((hb = khopTai(chu, x, phan[m].alts))) { b = x; break; }
        }
        if (b < 0) { du = false; break; }
        for (var k2 = 0; k2 < hb.length; k2++) pos.push(b + k2);
        viTri = b + hb.length;
      }
      if (du) kq = kq.concat(pos);
      else if (manh) kq = kq.concat(pos.slice(0, h.length));
      x0 += h.length - 1;
    }
    return kq;
  }

  function to(goc, mau) {
    var v = docVung(goc), dsViTri = [];
    mau.forEach(function (m) { dsViTri = dsViTri.concat(timViTri(v.chu, m)); });
    if (!dsViTri.length) return;
    var theoNut = new Map();
    dsViTri.forEach(function (i) {
      var o = v.map[i];
      if (!o) return;
      if (o.r) { o.r.classList.add(LOP); return; }
      if (!o.t) return;
      if (!theoNut.has(o.t)) theoNut.set(o.t, []);
      theoNut.get(o.t).push(o.i);
    });
    theoNut.forEach(function (ds, nut) { // bọc chữ thường, làm từ cuối lên để không lệch vị trí
      ds = Array.from(new Set(ds)).sort(function (a, b) { return b - a; });
      ds.forEach(function (i) {
        if (!nut.parentNode || nut.parentNode.closest('.' + LOP)) return;
        var giua = nut.splitText(i); giua.splitText(1);
        var sp = document.createElement('span'); sp.className = LOP;
        giua.parentNode.insertBefore(sp, giua); sp.appendChild(giua);
      });
    });
  }

  /* ---- từ loại / thành phần câu trong hàng công thức → nền tím nhạt (.ct-slot) ---- */
  var TU_LOAI = ['心理动词', '动词短语', '形容词短语', '名词短语', '数量短语', '介词短语', '离合词', '人称代词', '疑问代词',
    '形容词', '动词', '名词', '代词', '数量词', '数词', '量词', '副词', '介词', '连词', '时间词', '方位词',
    '宾语', '主语', '谓语', '补语', '状语', '定语', '短语', '小句', '句子', '数量', '时间'];
  function boc(ds, lop) { // gói một dãy nút liền nhau vào một thẻ
    var sp = document.createElement('span'); sp.className = lop;
    ds[0].parentNode.insertBefore(sp, ds[0]); ds.forEach(function (x) { sp.appendChild(x); });
  }
  function danhTuLoai(row, tu) {
    row.querySelectorAll('ruby').forEach(function (r) { // chuỗi <ruby> liền nhau (khi bật pinyin)
      if (!r.parentNode || r.closest('.ct-slot,.' + LOP)) return;
      var ds = [], el = r, k = 0;
      while (el && el.nodeName === 'RUBY') {
        var b = chuGoc(el);
        if (!b || tu.indexOf(b, k) !== k) return;
        ds.push(el); k += b.length;
        if (k === tu.length) { boc(ds, 'ct-slot'); return; }
        el = el.nextSibling;
      }
    });
    var w = document.createTreeWalker(row, NodeFilter.SHOW_TEXT), ns = [], n;
    while ((n = w.nextNode())) if (n.data.indexOf(tu) > -1 && !n.parentElement.closest('.ct-slot,ruby')) ns.push(n);
    ns.forEach(function (t) {
      var i;
      while (t && (i = t.data.indexOf(tu)) > -1) { var g = t.splitText(i); t = g.splitText(tu.length); boc([g], 'ct-slot'); }
    });
  }
  function lamCongThuc(gbody) {
    gbody.querySelectorAll('.lab').forEach(function (lab) {
      if (!/Công thức|句型|格式|Pattern|结构|Cấu trúc/i.test(lab.textContent)) return;
      var row = lab.nextElementSibling;
      if (!row || row.classList.contains('lab')) return;
      TU_LOAI.forEach(function (t) { danhTuLoai(row, t); });
    });
  }

  var dang = false;
  function chay() {
    if (dang) return; dang = true;
    try {
      document.querySelectorAll('details.gblock').forEach(function (khoi) {
        var gbody = khoi.querySelector('.gbody'), mau = mauCuaKhoi(khoi);
        if (!gbody) return;
        if (!gbody.querySelector('.ct-slot')) lamCongThuc(gbody);
        if (!mau.length || gbody.querySelector('.' + LOP)) return;
        to(gbody, mau);
      });
    } finally { dang = false; }
  }
  var hen;
  function batDau() {
    chay();
    var m = document.querySelector('main');
    if (m) new MutationObserver(function () { if (!dang) { clearTimeout(hen); hen = setTimeout(chay, 150); } })
      .observe(m, { childList: true, subtree: true });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', batDau); else batDau();
})();
