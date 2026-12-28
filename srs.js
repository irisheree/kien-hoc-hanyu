// 🧠 Lịch ôn từ vựng (lặp lại ngắt quãng) – dùng chung cho trang chủ, Ôn tập, Ôn cuối ngày, 5 phút rảnh.
// localStorage "kht_srs" = { "<chữ Hán>": { py, vi, lv, han, lan, n } }
//   lv  = bậc nhớ (0…6) → hỏi lại sau 1 · 3 · 7 · 14 · 30 · 60 · 120 ngày
//   han = ngày đến hạn (số ngày, giờ Việt Nam) · lan = số lần đã ôn · n = nguồn (vd "sgk-hsk3:5")
// Lần ôn đầu: chọn đáp án; từ lần 2: phải GÕ chữ Hán.
(function () {
  var K = 'kht_srs', KHOANG = [1, 3, 7, 14, 30, 60, 120];
  var doc = function () { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch (e) { return {}; } };
  var ghi = function (o) { try { localStorage.setItem(K, JSON.stringify(o)); } catch (e) {} };
  var ngay = function () { return Math.floor((Date.now() + 7 * 3600e3) / 864e5); };
  var sach = function (s) { return String(s || '').replace(/<[^>]+>/g, '').trim(); };
  window.KHT_SRS = {
    ngay: ngay,
    // Thêm các từ (bỏ qua từ đã có); trả về số từ mới thêm
    them: function (ds, nguon) {
      var o = doc(), n = 0, h = ngay();
      (ds || []).forEach(function (w) {
        var zh = sach(w.zh); if (!zh || o[zh] || !/[㐀-鿿]/.test(zh)) return;
        o[zh] = { py: sach(w.py), vi: sach(w.vi).split(/[;；]/)[0].trim(), lv: 0, han: h + 1, lan: 0, n: nguon || '' }; n++;
      });
      if (n) ghi(o);
      return n;
    },
    denHan: function () { var o = doc(), h = ngay(); return Object.keys(o).filter(function (z) { return o[z].han <= h; }).map(function (z) { var x = o[z]; return { zh: z, py: x.py, vi: x.vi, lv: x.lv, lan: x.lan }; }); },
    // Ghi kết quả một lần ôn
    capNhat: function (zh, dung) {
      var o = doc(), x = o[zh]; if (!x) return;
      if (dung) { x.lv = Math.min(x.lv + 1, KHOANG.length - 1); x.han = ngay() + KHOANG[x.lv]; }
      else { x.lv = 0; x.han = ngay() + 1; }
      x.lan++; ghi(o);
    },
    tong: function () { return Object.keys(doc()).length; },
    thuoc: function () { var o = doc(); return Object.keys(o).filter(function (z) { return o[z].lv >= 3; }).length; },
    tatCa: doc
  };
})();
