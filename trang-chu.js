// Trang chủ Kiến Học Tập (bản Netlify, 1 người dùng).
//  📅 Hôm nay  – việc của ngày đang học trong lộ trình (#/ , #/ngay/N)
//  🗺️ Lộ trình – toàn bộ các ngày HSK 3 → 6, theo cấp và theo bài (#/lo-trinh)
//  📚 Thư viện – mọi tài liệu xếp theo cấp HSK (#/thu-vien/<cấp>) → danh sách bài (#/khoa/<id>[/<nhóm>])
// Dữ liệu: /danh-muc.json + /lo-trinh.json (xay.js tạo). Tiến độ lưu trong trình duyệt (localStorage).
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var DM = null, LT = null;
  var V_TC = ((document.currentScript && document.currentScript.src) || '').split('v=')[1] || String(Date.now());
  var doc = function (k, md) { try { return JSON.parse(localStorage.getItem(k)) || md; } catch (e) { return md; } };
  var ghi = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var DA_MO = doc('kht_da_mo', {});
  var ST = doc('kht_lt', null); // { batDau, capDau, nhip, xong:{taskId:ts}, gui:{ngay:ts} }
  var luuST = function () { ghi('kht_lt', ST); };

  var NHOM_NP = [
    ['h1', 'HSK 1'], ['h2', 'HSK 2'], ['h3', 'HSK 3'], ['h4', 'HSK 4'], ['bn', 'Bổ ngữ'], ['np4', 'Ngữ pháp khác (HSK 4)'],
    ['h5', 'HSK 5'], ['h6', 'HSK 6'], ['h79', 'HSK 7–9'], ['t21', 'Lộ trình 21 ngày']
  ];
  var nhomCua = function (duongDan) { var f = String(duongDan).split('/').pop(); for (var i = 0; i < NHOM_NP.length; i++) if (f.indexOf(NHOM_NP[i][0] + '-') === 0) return NHOM_NP[i][0]; return 'khac'; };
  var tenNhom = function (m) { for (var i = 0; i < NHOM_NP.length; i++) if (NHOM_NP[i][0] === m) return NHOM_NP[i][1]; return 'Khác'; };
  var urlKhoa = function (khoa, duongDan) { return '/kien-hoc-hanyu/khoa/' + khoa + '/' + String(duongDan || '').split('/').map(encodeURIComponent).join('/'); };
  var khoaId = function (id) { return DM.KHOA.filter(function (k) { return k.id === id; })[0]; };
  var tenKhoa = function (k) { return k.ten || (k.cap ? 'HSK ' + k.cap : k.id); };
  var ngayVN = function (d) { return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + '/' + d.getFullYear(); };
  var loiNp = function (ten) { return String(ten).split(' · ')[0]; };

  // ---------- Thông báo ----------
  var henTb;
  function thongBao(chu) {
    var t = $('tb') || document.body.appendChild(Object.assign(document.createElement('div'), { id: 'tb' }));
    t.textContent = chu; t.className = 'hien'; clearTimeout(henTb); henTb = setTimeout(function () { t.className = ''; }, 3000);
  }
  function guiSheet(goi) {
    if (!window.KHT_SHEET_URL) return;
    fetch(window.KHT_SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(goi) }).catch(function () {});
  }

  // =====================================================================
  //  LỘ TRÌNH: dựng danh sách ngày từ lo-trinh.json theo nhịp (1 / 2 / 3 ngày mỗi bài)
  // =====================================================================
  // Lộ trình (bản 3 · 16/12/2026): thi HSK 5 (3.0) tháng 7/2027 · 6 ngày học + 1 ngày ôn tổng.
  //  Mỗi ngày 4–6 trạm: HỌC MỚI → LUYỆN → 🔁 ÔN CUỐI NGÀY (tự điều chỉnh) · cuối ngày có trạm ⭐ tùy chọn (nghe chép, dịch ngược).
  //  Trạm có thể có danh sách con (v.con): trạm xong khi mọi mục con xong.
  //  Kỹ năng của trạm (v.kn): nghe · noi · doc · viet · dich → biểu đồ 5 kỹ năng.
  var PHIEN_LT = 3;
  var MB = function (c) { return 'https://mandarinbean.com/tag/hsk' + c + '/'; };
  var MB_DE = 'https://mandarinbean.com/hsk-chinese-test-online/', MB_NHAM = 'https://mandarinbean.com/category/confusing-words/';
  var GIAI_DOAN = { c3: 'Giai đoạn 1 · HSK 3', c4: 'Giai đoạn 2 · HSK 4', c5: 'Giai đoạn 3 · HSK 5', de: 'Giai đoạn 4 · Luyện đề HSK 5' };
  var qDich = function (id, cap, g, so, chieu) { return '?' + (g && g.length ? 'g=' + g.join(',') + '&' : '') + 'lv=' + cap + '&n=' + so + '&dir=' + chieu + '&lt=' + encodeURIComponent(id); };
  function viecDich(id, cap, g, so, chieu, ten, mo) {
    var q = qDich(id, cap, g, so, chieu);
    return { id: id, ic: '🔤', ten: ten, mo: mo, url: '/kien-hoc-hanyu/khoa/luyen-dich/' + q, phut: Math.round(so * 1.6), nop: 'luyen-dich/' + q, kn: { dich: 1 } };
  }
  var V = function (id, ic, ten, mo, url, phut, them) { var v = { id: id, ic: ic, ten: ten, mo: mo, url: url, phut: phut }; for (var k in them || {}) v[k] = them[k]; return v; };
  var C = function (id, ten, url, them) { var c = { id: id, ten: ten, url: url }; for (var k in them || {}) c[k] = them[k]; return c; }; // mục con
  var conDich = function (id, cap, g, so, chieu, ten) { var q = qDich(id, cap, g, so, chieu); return C(id, ten, '/kien-hoc-hanyu/khoa/luyen-dich/' + q, { nop: 'luyen-dich/' + q }); };
  var sNoi = function (id, ten, mo, nguon, che, phut, them) { nguon.che = che; var v = V(id, '🎙️', ten, mo, '#/noi/' + encodeURIComponent(id), phut, { noi: nguon, nop: 'noi/' + id, kn: { noi: 1 } }); for (var k in them || {}) v[k] = them[k]; return v; };
  var sHskk = function (id, nguon, phut) { return sNoi(id + ':hskk', 'Luyện nói HSKK', 'Nghe câu → nhắc lại không nhìn chữ; nói 2 phút theo chủ đề bài, có ghi âm', nguon, 'hskk', phut || 15); };
  var sQuayNoi = function (id, cap, kieu, phut) {
    var lv = cap <= 3 ? 'b' : cap === 4 ? 'i' : 'a';
    var tenCap = cap <= 3 ? 'Sơ cấp' : cap === 4 ? 'Trung cấp' : 'Cao cấp';
    if (kieu === 'part') return V(id + ':qln', '🎙️', 'Luyện nói HSKK ' + tenCap + ' · theo phần', 'Quay là nói (HSKK ' + tenCap + '): luyện từng dạng bài Nghe nói lại / Tả tranh / Trả lời, ghi âm & so bài mẫu', '/kien-hoc-hanyu/khoa/quay-la-noi/?tab=part&lv=' + lv, phut || 25, { kn: { noi: 1 } });
    if (kieu === 'sets') return V(id + ':qln', '🎙️', 'Luyện đề HSKK ' + tenCap + ' · 1 bộ đề', 'Quay là nói (HSKK ' + tenCap + '): làm trọn 1 bộ đề thi HSKK, bấm giờ, ghi âm & xem lại bài nói', '/kien-hoc-hanyu/khoa/quay-la-noi/?tab=sets&lv=' + lv, phut || 30, { kn: { noi: 1 } });
    return V(id + ':qln', '🎙️', 'Quay là nói · Topic ' + tenCap, 'Quay 3–5 topic đời thường, nói theo đồng hồ 20–25 phút, ghi âm & xem gợi ý', '/kien-hoc-hanyu/khoa/quay-la-noi/?tab=day&lv=' + lv, phut || 20, { kn: { noi: 1 } });
  };
  var HSK_PACKS = [['hsk1', 'HSK 1', 11], ['hsk2', 'HSK 2', 15], ['hsk3', 'HSK 3', 20], ['hsk4', 'HSK 4', 20], ['hsk5', 'HSK 5', 22], ['hsk6', 'HSK 6', 23], ['hsk7_9', 'HSK 7–9', 113]];
  var infoPackHsk = function (n) {
    var con = n;
    for (var i = 0; i < HSK_PACKS.length; i++) {
      if (con <= HSK_PACKS[i][2]) return { id: HSK_PACKS[i][0] + '_p' + con, ten: HSK_PACKS[i][1] + ' · Ải ' + con };
      con -= HSK_PACKS[i][2];
    }
    return { id: 'pack_' + n, ten: 'Pack #' + n };
  };
  var sVietChu = function (id, packSo, baiInfo) {
    if (baiInfo) {
      var tenBai = 'HSK ' + baiInfo.cap + ' · Bài ' + baiInfo.so + (baiInfo.tenZh ? ' · ' + baiInfo.tenZh : '');
      var uBai = '/kien-hoc-hanyu/khoa/kien-viet-hanyu/?bai=' + encodeURIComponent(baiInfo.khoa + '/' + baiInfo.duongDan) + '&ten=' + encodeURIComponent(tenBai);
      return V(id + ':vietchu', '🖌️', 'Luyện Viết · Từ mới Bài ' + baiInfo.so, 'Thư Pháp Chiến Ký: viết trọn bộ từ mới Bài ' + baiInfo.so + ' vừa học + ôn 📌 Cần ôn (tự đồng bộ ⭐ Từ khó)', uBai, 15, { nop: 'vietchu/sgk:' + baiInfo.khoa + ':' + baiInfo.duongDan, kn: { viet: 1 } });
    }
    var pk = infoPackHsk(packSo);
    return V(id + ':vietchu', '🖌️', 'Luyện Viết Chữ Hán · ' + pk.ten, 'Thư Pháp Chiến Ký HSK 3.0: hoàn thành ' + pk.ten + ' + ôn 📌 Cần ôn (tự đồng bộ ⭐ Từ khó)', '/kien-hoc-hanyu/khoa/kien-viet-hanyu/?pack=' + packSo, 15, { nop: 'vietchu/' + pk.id, kn: { viet: 1 } });
  };
  var SO_LICH = [
    ['Số 0 → 1.000', 'Học & nghe đọc: 1–10, 1–100, 1–1.000 → chơi 1 ván game phản xạ'],
    ['Hàng vạn (万), ức (亿) & 99 tỷ', 'Nắm chắc quy tắc 4 chữ số: 1K–1 Triệu, 1Tr–1 Tỷ, 100Tr–99 Tỷ'],
    ['Số âm, nhiệt độ, thập phân & phân số', 'Học & chơi phản xạ: Số âm, Nhiệt độ & Góc, Số thập phân, Phân số'],
    ['Phần trăm, thứ tự, đo lường & phép tính', 'Học & chơi phản xạ: Phần trăm (%), Số thứ tự, Đo lường, Tính nhẩm (+−×÷), Lũy thừa & La Mã'],
    ['Ngày tháng, năm & giờ giấc', 'Trọng tâm Nghe HSK: Ngày tháng năm, Năm, Giờ giấc → luyện phản xạ nhanh'],
    ['Giá tiền, số ĐT, tầng & số phòng', 'Trọng tâm đời sống: Giá tiền, Số điện thoại (yāo), Tầng & Số phòng'],
    ['Tỉ lệ, giảm giá, số lần & ước lượng', 'Học & luyện: Tỉ số & Tỉ lệ, Số lần (1×, 2×), Giảm giá (打折), Khoảng & Ước lượng'],
    ['Luyện Bẫy & Tổng hợp 6 game phản xạ', 'Hoàn thành toàn bộ Học Đếm Số: Luyện Bẫy + Tổng hợp Toán & Tổng hợp Đời sống']
  ];
  var sViet = function (id, viet, ten, mo, phut) { return V(id + ':viet', '✍️', ten, mo, '#/viet/' + encodeURIComponent(id + ':viet'), phut || 20, { nop: 'viet/' + id + ':viet', viet: viet, kn: { viet: 1 } }); };
  var sDoc = function (id, cap, tinhGio) { return V(id + ':doc', '🎧', tinhGio ? 'Đọc – nghe tính giờ' : 'Nghe – đọc ngoài giáo trình', 'Mandarin Bean HSK ' + cap + (tinhGio ? ': chọn 1 bài, bấm giờ đọc hiểu (≤ 5 phút), rồi nghe 2 lượt không nhìn chữ' : ': chọn 1 bài, nghe 2 lượt không nhìn chữ → đọc to. Từ lạ thì ghi lại'), MB(cap), 20, { ngoai: 1, kn: { nghe: .5, doc: .5 } }); };
  // 🔁 Ôn cuối ngày: nội dung tính lúc hiển thị (từ đến hạn, câu sai đến hạn, ôn cách quãng ngữ pháp, từ cũ HSK 1–2)
  var sOnCuoi = function (id, cap, tucu) { return V(id + ':oncuoi', '🔁', 'Ôn cuối ngày', 'Chỉ gồm những gì hôm nay đến hạn – không có gì thì tự bỏ qua', '', 20, { onCuoi: { cap: cap, tucu: tucu || null, g: [] }, kn: { dich: .3, doc: .3, viet: .4 } }); };
  // ⭐ Tùy chọn cuối ngày: nghe chép chính tả + dịch ngược bài khóa
  var sThem = function (id, nguon) { return [
    sNoi(id + ':chep', 'Nghe chép chính tả (听写)', 'Nghe từng câu bài khóa → gõ lại chữ Hán → máy tô chữ sai', { khoa: nguon.khoa, duongDan: nguon.duongDan, cap: nguon.cap }, 'chep', 15, { tuyChon: 1, ic: '🎧', kn: { nghe: .6, viet: .4 } }),
    sNoi(id + ':nguoc', 'Dịch ngược bài khóa', 'Nhìn câu tiếng Việt → gõ lại tiếng Trung → so với câu gốc', { khoa: nguon.khoa, duongDan: nguon.duongDan, cap: nguon.cap }, 'nguoc', 15, { tuyChon: 1, ic: '🔄', kn: { dich: .6, viet: .4 } })
  ]; };

  function dungNgay() {
    var ds = [], dem = 0, tuan = 0, vtTu = 0, vtSo = 0, packViet = 0, gTuan = [], baiTuan = [], gHet = [];
    var capCua = function (n) { return LT.cap.filter(function (c) { return c.cap === n; })[0]; };
    var CAP3 = capCua(3), CAP4 = capCua(4), CAP5 = capCua(5);
    var baiCu = [], npCu = [], mocNp = 0, mocBai = 0;
    var maNp = function (x) { return String(x.duongDan).split('/').pop().replace('.html', ''); };
    function them(d, chang) {
      d.chang = chang;
      var ngayTuan = (dem % 6) + 1;
      var laThiThu = (d.loai === 'thi' && !/^de:/.test(d.ma || ''));
      if (!laThiThu) {
        var capNoi = d.cap || (+chang.slice(1) || 5);
        var kieuNoi = ngayTuan === 3 ? 'part' : ngayTuan === 6 ? 'sets' : 'day';
        var baseId = d.ma || ('d' + (ds.length + 1));
        d.viec = d.viec.filter(function (v) { return !/:hskk$/.test(v.id); });
        var vtChen = d.viec.findIndex(function (v) { return v.onCuoi || v.tuyChon; });
        if (vtChen < 0) vtChen = d.viec.length;
        var tramNoi = sQuayNoi(baseId, capNoi, kieuNoi, kieuNoi === 'day' ? 20 : (kieuNoi === 'part' ? 25 : 30));
        var laHocBai = (d.loai === 'hoc' && d.bai && d.c && !/^Luyện bài /.test(d.ten || ''));
        var tramViet = laHocBai
          ? sVietChu(baseId, 0, { khoa: d.c.sgk, duongDan: d.bai.duongDan, cap: d.cap, so: d.bai.so, tenZh: d.bai.tenZh || '' })
          : sVietChu(baseId, ++packViet, null);
        d.viec.splice(vtChen, 0, tramNoi, tramViet);
      }
      ds.push(d); dem++;
      (d.g || []).forEach(function (x) { if (gTuan.indexOf(x) < 0) gTuan.push(x); if (gHet.indexOf(x) < 0) gHet.push(x); });
      (d.baiTuan || (d.bai ? [{ c: d.c, b: d.bai }] : [])).forEach(function (x) { if (!baiTuan.some(function (y) { return y.b === x.b; })) baiTuan.push(x); });
      if (dem % 6 === 0) onTong(chang);
    }
    function thanhNguTuan(t) { var ds2 = DM.BAI['kho-thanh-ngu'] || []; var b = ds2[(t - 1) % Math.max(1, ds2.length)]; return b ? urlKhoa('kho-thanh-ngu', b.duongDan) : MB_NHAM; }
    // ===== Ngày ôn tổng cuối tuần: Thử thách trùm 5 kỹ năng + ôn cuối tuần + (mini test) + báo cáo tuần =====
    function onTong(chang) {
      tuan++;
      var cap = +chang.slice(1) || 5, id = 'ot:' + tuan;
      var bs = baiTuan.slice(-6).map(function (x) { return { khoa: x.c.sgk, duongDan: x.b.duongDan, cap: x.c.cap, so: x.b.so }; });
      if (!bs.length) { var cc = capCua(cap === 2 ? 3 : cap) || CAP3; bs = cc.bai.slice(0, 3).map(function (b) { return { khoa: cc.sgk, duongDan: b.duongDan, cap: cc.cap, so: b.so }; }); }
      var viec = [
        V(id + ':trum', '🐉', 'Thử thách trùm · 5 kỹ năng', 'Nghe 10 câu · đọc hiểu · dịch 10 câu · viết 1 đoạn · nói 1 phút – có điểm từng kỹ năng', '#/trum/' + encodeURIComponent(id + ':trum'), 70,
          { nop: 'trum/' + id + ':trum', trumTuan: { bai: bs, g: gTuan.slice(0, 16), cap: Math.min(cap, 5), tuan: tuan }, kn: { nghe: .2, doc: .2, dich: .2, viet: .2, noi: .2 } }),
        V(id + ':ontuan', '🔁', 'Ôn cuối tuần', 'Câu sai cả tuần, chủ điểm yếu, từ ⭐, ôn chữ Hán, Kho từ 3.0' + (chang === 'c3' ? ', 30 từ HSK 1–2' : ', thành ngữ & từ dễ nhầm'), '', 45, { kn: { dich: .4, doc: .3, viet: .3 }, con: [
          C(id + ':sai', 'Làm lại câu sai trong tuần', '#/on-tap/sai-hom-nay'),
          C(id + ':yeu', 'Chủ điểm yếu → dịch 15 câu', '#/on-tap/yeu'),
          C(id + ':kho', 'Ôn từ đánh dấu sao ⭐', '#/on-tap/tu-kho'),
          C(id + ':vieton', 'Ôn chữ 📌 Cần ôn & đấu Boss (Luyện Viết Chữ Hán)', '/kien-hoc-hanyu/khoa/kien-viet-hanyu/'),
          chang === 'c3' ? C(id + ':tucu', '30 từ HSK 1–2', '#/on-tap/tu-cu/1-2/30/' + vtTu, { nop: 'tu-cu/1-2/' + vtTu }) : C(id + ':nham', '5 thành ngữ + 1 cặp từ dễ nhầm', thanhNguTuan(tuan))
        ] })
      ];
      if (chang === 'c3') vtTu += 30;
      var ccK = capCua(Math.max(3, Math.min(cap, 5)));
      if (ccK && ccK.kho) viec[1].con.push(C(id + ':khot', 'Kho từ HSK 3.0 cấp ' + ccK.cap + ' · ' + (ccK.cap === 3 ? 20 : 30) + ' từ mới', urlKhoa(ccK.kho.khoa, ccK.kho.duongDan)));
      // 🧩 Ôn tổng ngữ pháp tháng (4 tuần/lần): trộn mọi chủ điểm đã học từ đầu – kể cả ngữ pháp trong từng bài SGK
      if (tuan % 4 === 0 && gHet.length) {
        var gM = [], buocG = Math.max(1, gHet.length / 16);
        for (var qg = 0; qg < gHet.length && gM.length < 16; qg += buocG) gM.push(gHet[Math.floor(qg)]);
        var capG = Math.min(cap, 5);
        viec.splice(1, 0, V(id + ':npthang', '🧩', 'Ôn tổng ngữ pháp tháng', 'Mọi chủ điểm đã học từ đầu lộ trình (HSK 1 → hiện tại) + ngữ pháp trong các bài SGK đã học', '', 50, { kn: { dich: .6, doc: .4 }, con: [
          conDich(id + ':npt-dich', capG, gM, 20, 'mix', 'Dịch 20 câu · trộn chủ điểm đã học'),
          C(id + ':npt-cau', 'Ôn câu ngữ pháp · trộn chủ điểm đã học', '#/on-tap/np-tron/' + Math.min(capG, 4)),
          C(id + ':npt-bai', 'Ngữ pháp trong các bài SGK đã học', '#/on-tap/np-bai/' + capG)
        ] }));
      }
      if (tuan % 2 === 0) {
        var npM = npCu.slice(mocNp), bM = baiCu.slice(mocBai);
        if (!bM.length) bM = baiCu.length ? baiCu : (CAP5 ? CAP5.bai.map(function (b) { return CAP5.sgk + ':' + b.so; }) : []);
        if (!npM.length) npM = npCu;
        var buocN = Math.max(1, npM.length / 12), chonN = [];
        for (var q = 0; q < npM.length && chonN.length < 12; q += buocN) chonN.push(npM[Math.floor(q)]);
        var buocB = Math.max(1, bM.length / 12), chonB = [];
        for (var qb = 0; qb < bM.length && chonB.length < 12; qb += buocB) chonB.push(bM[Math.floor(qb)]);
        var ma = 'w' + tuan, nd = { m: ma, t: (chang === 'de' ? 'Mini test tổng hợp · tuần ' : 'Mini test tuần ') + (tuan - 1) + '–' + tuan, b: chonB, n: chonN };
        mocNp = npCu.length; mocBai = baiCu.length;
        viec.push(V(id + ':mini', '📝', 'Mini test 2 tuần · 30 câu', chang === 'de' ? 'Trộn từ vựng, câu trong bài, ngữ pháp tổng hợp toàn bộ đã học' : 'Trộn từ vựng, câu trong bài, ngữ pháp của 2 tuần qua', '#/on-tap/mini/' + encodeURIComponent(JSON.stringify(nd)), 20, { nop: 'mini/' + ma, kn: { doc: .5, dich: .5 } }));
      }
      viec.push(V(id + ':bao', '📊', 'Báo cáo tuần ' + tuan, 'Xem tuần này: giờ học, kỹ năng, điểm thử thách, lỗi hay gặp – tự gửi vào Google Sheet', '#/bao-cao/' + tuan, 5, { nop: 'bao-cao/' + tuan }));
      ds.push({ chang: chang, loai: 'on', trum: 1, ma: id, ten: 'Ôn tổng tuần ' + tuan, viec: viec, cap: cap, tuan: tuan });
      gTuan = []; baiTuan = [];
    }
    // ===== Ngày ngữ pháp: ngữ pháp + dịch + viết câu + học đếm số + kho từ + quay là nói + viết chữ Hán + ôn cuối ngày =====
    function ngayNp(chang, cap, nhan, tat, moiNgay, tuCu) {
      var soNgay = Math.ceil(tat.length / moiNgay), capTu = capCua(Math.max(3, cap));
      for (var d = 0; d < soNgay; d++) {
        var phan = tat.slice(d * moiNgay, (d + 1) * moiNgay), id = 'np' + cap + ':' + (d + 1);
        var g = [].concat.apply([], phan.map(function (x) { return x.ld || [maNp(x)]; }));
        phan.forEach(function (x) { npCu.push(maNp(x)); });
        var phutNp = phan.length * (cap <= 2 ? 5 : 9);
        var baiSo = vtSo < SO_LICH.length
          ? V(id + ':demso', '🔢', 'Học Đếm Số (' + (vtSo + 1) + '/' + SO_LICH.length + ') · ' + SO_LICH[vtSo][0], SO_LICH[vtSo][1], '/kien-hoc-hanyu/khoa/kien-hoc-dem-so/', 15, { kn: { nghe: 1 } })
          : V(id + ':demso', '🔢', 'Ôn phản xạ Đếm Số · Luyện Bẫy', 'Chơi 1–2 ván Luyện Bẫy hoặc Tổng hợp Đời sống để giữ tốc độ nghe số', '/kien-hoc-hanyu/khoa/kien-hoc-dem-so/', 10, { kn: { nghe: 1 } });
        if (vtSo < SO_LICH.length) vtSo++;
        var viec = [
          V(id + ':hoc', '📘', (cap <= 2 ? 'Ôn nhanh ngữ pháp · ' : 'Học ngữ pháp · ') + phan.length + ' chủ điểm', cap <= 2 ? 'Lướt nhanh công thức & ví dụ; điểm nào quên mới làm kỹ bài tập – tick từng chủ điểm' : 'Mỗi chủ điểm: công thức, ví dụ, lỗi sai, làm phần luyện tập cuối trang – tick từng chủ điểm', '', phutNp, { kn: { doc: .6, viet: .4 },
            con: phan.map(function (x) { return C('np:' + x.duongDan, loiNp(x.ten) + (x.vi && x.vi !== loiNp(x.ten) ? ' · ' + x.vi : ''), urlKhoa('ngu-phap', x.duongDan)); }) }),
          V(id + ':dich', '🔤', 'Luyện dịch các chủ điểm hôm nay', 'Việt → Trung 15 câu + Trung → Việt 8 câu, đọc kỹ phần giảng câu sai', '', 40, { kn: { dich: 1 },
            con: [conDich(id + ':dich-vt', cap, g, 15, 'v2z', 'Việt → Trung · 15 câu'), conDich(id + ':dich-tv', cap, g, 8, 'z2v', 'Trung → Việt · 8 câu')] }),
          sViet(id, { loai: 'np', cap: cap, np: phan.map(function (x) { return loiNp(x.ten) + (x.vi ? ' (' + x.vi + ')' : ''); }) }, 'Viết 5 câu', 'Gõ bằng bàn phím pinyin, mỗi câu dùng một chủ điểm hôm nay', 15),
          baiSo,
          sOnCuoi(id, cap, tuCu ? { caps: '1-2', n: 15, vt: vtTu } : null)
        ];
        if (capTu && capTu.kho) viec.splice(4, 0, V(id + ':kho', '🗂️', 'Kho từ HSK 3.0 · 20 từ mới', 'Kho Chữ & Từ cấp ' + capTu.cap + ': học 20 từ mới theo thứ tự trong kho (từ của chuẩn 3.0)', urlKhoa(capTu.kho.khoa, capTu.kho.duongDan), 15, { kn: { doc: .5, viet: .5 } }));
        if (tuCu) vtTu += 15;
        them({ cap: cap, loai: 'np', ten: nhan + ' · phần ' + (d + 1) + '/' + soNgay, viec: viec, g: g, ma: id }, chang);
      }
    }
    // ===== Trạm của một bài SGK =====
    function tramBai(c, b) {
      var u = urlKhoa(c.sgk, b.duongDan), id = c.sgk + ':' + b.so, cap = c.cap, ld = b.ld || [], nguon = { khoa: c.sgk, duongDan: b.duongDan, cap: cap };
      baiCu.push(id); b.np.forEach(function (x) { npCu.push(maNp(x)); });
      var tu = V(id + ':tu', '📚', 'Từ mới', 'Nghĩa, pinyin, thanh điệu · nghe chọn chữ · đặt câu với 5 từ trọng điểm · bấm ☆ từ khó. Xong thì từ của bài tự vào lịch ôn', u + '#vocab', cap === 3 ? 40 : 35, { srs: nguon, kn: { doc: .5, viet: .5 } });
      if (c.kho) { var soK = cap === 3 ? 20 : 30; tu.con = [C(id + ':tu-bai', 'Từ mới của bài', u + '#vocab', { srs: nguon }), C(id + ':kho', 'Kho từ HSK 3.0 cấp ' + cap + ' · ' + soK + ' từ mới', urlKhoa(c.kho.khoa, c.kho.duongDan))]; tu.phut = cap === 3 ? 55 : 60; }
      return {
        tu: tu,
        khoa: V(id + ':khoa', '🎧', 'Bài khóa: nghe & hiểu', 'Nghe 2 lượt không nhìn chữ → 2 lượt nhìn chữ → tự dịch sang tiếng Việt, so với bản dịch', u + '#text', cap === 3 ? 45 : 40, { kn: { nghe: .6, doc: .4 } }),
        npdich: V(id + ':np', '🧩', 'Ngữ pháp + luyện dịch', 'Ngữ pháp trong bài' + (b.np.length ? ', mục Ngữ pháp: ' + b.np.map(function (x) { return loiNp(x.ten); }).join(', ') : '') + ' → dịch câu dùng đúng ngữ pháp đó', '', 40, { kn: { dich: .7, doc: .3 },
          con: [C(id + ':gram', 'Ngữ pháp trong bài', u + '#gram')].concat(b.np.map(function (x) { return C(id + ':np:' + x.duongDan, 'Mục Ngữ pháp: ' + loiNp(x.ten) + (x.vi && x.vi.indexOf(loiNp(x.ten)) !== 0 ? ' · ' + x.vi : ''), urlKhoa('ngu-phap', x.duongDan)); }),
            [conDich(id + ':dich', cap, ld, cap === 3 ? 12 : 10, 'v2z', 'Dịch Việt → Trung · ' + (cap === 3 ? 12 : 10) + ' câu')]) }),
        noi: sNoi(id + ':thuoc', cap >= 5 ? 'Đọc đuổi · tóm tắt & tự thuật' : 'Đọc đuổi · học thuộc · tự thuật', cap >= 5 ? 'Đọc đuổi đoạn chính → tóm tắt ý → kể lại cả bài, có ghi âm' : 'Đọc đuổi từng câu → che chữ nói lại → kể lại bài khóa, có ghi âm', { khoa: c.sgk, duongDan: b.duongDan, cap: cap }, cap >= 5 ? 'tomtat' : 'thuoc', 30),
        viet: sViet(id, { loai: 'bai', cap: cap, khoa: c.sgk, duongDan: b.duongDan, tenZh: b.tenZh, ten: b.ten }, 'Luyện viết đoạn văn', 'Gõ máy ' + (cap === 3 ? '60–80' : cap === 4 ? '80–100' : '~100') + ' chữ theo chủ đề bài, dùng các từ cho sẵn', cap >= 5 ? 25 : 20),
        sbt: b.sbt ? C(id + ':sbt', 'Sách bài tập bài ' + b.so, urlKhoa(c.sbt, b.sbt.duongDan), { nop: c.sbt + '/' + b.sbt.duongDan }) : null,
        them: sThem(id, nguon),
        nguon: nguon
      };
    }
    function ngayBai(c, b, viec, ten, baiTuanX) { them({ cap: c.cap, c: c, loai: 'hoc', bai: b, baiTuan: baiTuanX, ten: ten, viec: viec.filter(Boolean), g: b.ld || [], ma: c.sgk + ':' + b.so + ':' + ten }, 'c' + c.cap); }
    function cuoiCap(c, de) {
      var id = 'cuoi' + c.cap;
      them({ cap: c.cap, loai: 'on', trum: 1, ma: id, ten: 'Ải trùm · Ôn cuối HSK ' + c.cap, viec: [
        V(id + ':np', '🧩', 'Lướt lại ngữ pháp HSK ' + c.cap, 'Chủ điểm nào chưa chắc thì mở lại, làm lại phần luyện tập', '#/khoa/ngu-phap/h' + Math.min(c.cap, 6), 40, { kn: { doc: 1 } }),
        viecDich(id + ':dich', c.cap, [], 30, 'mix', 'Luyện dịch cả cấp · 30 câu', 'Câu HSK ' + c.cap + ' ngẫu nhiên, hai chiều'),
        V(id + ':yeu', '📉', 'Chủ điểm yếu', 'Dịch thêm đúng các chủ điểm hay sai', '#/on-tap/yeu', 20, { kn: { dich: 1 } }),
        sOnCuoi(id, c.cap)
      ] }, 'c' + c.cap);
      de.forEach(function (t, j) {
        them({ cap: c.cap, loai: 'thi', trum: 1, ma: 'thi:' + t.khoa + j, ten: 'Thi thử HSK ' + c.cap + ' · đề ' + (j + 1), viec: [
          V('thi:' + t.khoa + '/' + t.duongDan, '🏁', t.ten || 'Đề thi thử', 'Làm như thi thật trên máy: đủ giờ, không tra cứu', urlKhoa(t.khoa, t.duongDan), 120, { nop: t.khoa + '/' + t.duongDan, kn: { nghe: .35, doc: .35, viet: .3 } }),
          V('thi:' + t.khoa + '/' + t.duongDan + ':chua', '📒', 'Chữa đề', 'Xem giải thích từng câu sai, từ mới bấm ☆', urlKhoa(t.khoa, t.duongDan), 40, { kn: { doc: .5, nghe: .5 } })
        ] }, 'c' + c.cap);
      });
    }
    // ===== HSK 4–5: ngày học bài X → ngày học bài Y → ngày luyện X+Y =====
    function capHaiBai(c) {
      var bs = c.bai;
      for (var i = 0; i < bs.length; i += 2) {
        var cap2 = bs.slice(i, i + 2), tr = cap2.map(function (b) { return tramBai(c, b); });
        cap2.forEach(function (b, j) { var x = tr[j]; ngayBai(c, b, [x.tu, x.khoa, x.npdich, x.noi, sOnCuoi(c.sgk + ':' + b.so, c.cap)], 'Bài ' + b.so + ' · học bài'); });
        var X = cap2[0], Y = cap2[cap2.length - 1], idL = c.sgk + ':' + X.so + '-' + Y.so + ':luyen', soTen = cap2.map(function (b) { return b.so; }).join(' + ');
        ngayBai(c, Y, [
          V(idL + ':sbt', '✏️', 'Sách bài tập bài ' + soTen, 'Làm đủ nghe – đọc – viết, nộp xong xem giải thích câu sai', '', 30 * cap2.length, { kn: { nghe: .35, doc: .35, viet: .3 }, con: tr.map(function (x) { return x.sbt; }).filter(Boolean) }),
          V(idL + ':viet', '✍️', 'Luyện viết đoạn văn · bài ' + soTen, 'Mỗi bài một đoạn, gõ máy, dùng các từ cho sẵn', '', 20 * cap2.length, { kn: { viet: 1 }, con: tr.map(function (x, j) { return C(x.viet.id, 'Đoạn văn bài ' + cap2[j].so, x.viet.url, { nop: x.viet.nop, viet: x.viet.viet }); }) }),
          sDoc(idL, c.cap, c.cap >= 5),
          sOnCuoi(idL, c.cap)
        ].concat(tr[tr.length - 1].them), 'Luyện bài ' + soTen + ' · bài tập, viết, nói', cap2.map(function (b) { return { c: c, b: b }; }));
      }
    }
    var nhom = function (m) { return [].concat.apply([], (LT.onNp || []).filter(function (g) { return g.nhom === m; }).map(function (g) { return g.chuDiem; })); };
    var bdCap = (ST && ST.capDau) || 3;
    if (arguments.length && arguments[0]) bdCap = +arguments[0] || 3;

    // ===== Giai đoạn 1 · HSK 3 =====
    if (bdCap <= 3) {
      ngayNp('c3', 2, 'Ôn nhanh ngữ pháp HSK 1–2', nhom('h1').concat(nhom('h2')), 13, true);
      ngayNp('c3', 3, 'Ngữ pháp HSK 3', nhom('h3'), 4, true);
      if (CAP3) {
        CAP3.bai.forEach(function (b) {
          var x = tramBai(CAP3, b), id = CAP3.sgk + ':' + b.so;
          ngayBai(CAP3, b, [x.tu, x.khoa, x.npdich, x.noi, x.viet, sOnCuoi(id, 3, { caps: '1-2', n: 15, vt: vtTu })].concat(x.them), 'Bài ' + b.so + ' · ' + (b.tenZh || ''));
          vtTu += 15;
        });
        cuoiCap(CAP3, CAP3.thi.slice(0, 2));
      }
    }
    // ===== Giai đoạn 2 · HSK 4 =====
    if (bdCap <= 4) {
      ngayNp('c4', 4, 'Ngữ pháp HSK 4 + bổ ngữ', nhom('h4').concat(nhom('bn'), nhom('np4')), 5, false);
      if (CAP4) { capHaiBai(CAP4); cuoiCap(CAP4, CAP4.thi.filter(function (t) { return t.ban === '3.0'; }).concat(CAP4.thi.filter(function (t) { return t.ban !== '3.0'; }).slice(0, 1))); }
    }
    // ===== Giai đoạn 3 · HSK 5 =====
    if (CAP5) { capHaiBai(CAP5); cuoiCap(CAP5, CAP5.thi.slice(0, 1)); }
    // Căn tròn tuần trước khi sang GĐ4 để mỗi tuần luyện đề luôn liền mạch: Làm đề → Chữa đề → Kỹ năng (×2) → Ôn tổng
    if (dem % 6 !== 0) { if (dem % 6 >= 4) onTong('c5'); dem = 0; }
    // ===== Giai đoạn 4 · Luyện đề HSK 5 + HSKK (6 tuần) =====
    for (var t = 1; t <= 6; t++) {
      for (var k = 1; k <= 6; k++) {
        var id = 'de:' + t + ':' + k, loai = k === 1 || k === 4 ? 'de' : k === 2 || k === 5 ? 'chua' : 'kn', v;
        var vietDe = sViet(id, { loai: 'de', cap: 5 }, 'Viết đoạn văn dạng đề', 'Dùng đủ 5 từ cho sẵn, ~100 chữ, bấm giờ 15 phút', 20);
        if (loai === 'de') v = [V(id + ':de', '🏁', 'Làm 1 đề HSK 5 đúng giờ', 'Đề bạn có (PDF/giấy/máy) hoặc HSK Sample Tests của Mandarin Bean. Làm liền một mạch, không tra cứu', MB_DE, 125, { ngoai: 1, kn: { nghe: .35, doc: .35, viet: .3 } }), sOnCuoi(id, 5)];
        else if (loai === 'chua') v = [V(id + ':chua', '📒', 'Chữa đề hôm qua', 'Từng câu sai: vì sao sai, từ mới bấm ☆, câu ngữ pháp sai → xem lại chủ điểm', MB_DE, 60, { ngoai: 1, kn: { doc: .5, nghe: .5 } }), vietDe, sDoc(id, 5, true), sOnCuoi(id, 5)];
        else v = [V(id + ':nghe', '🎧', 'Nghe HSK 5', 'Mandarin Bean HSK 5: 2 bài, nghe không nhìn chữ, tóm tắt ý chính', MB(5), 30, { ngoai: 1, kn: { nghe: 1 } }), sDoc(id, 5, true), vietDe,
          V(id + ':yeu', '📉', 'Chủ điểm yếu', 'Dịch 15 câu đúng các chủ điểm hay sai', '#/on-tap/yeu', 25, { kn: { dich: 1 } }), sOnCuoi(id, 5)];
        them({ cap: 5, loai: loai === 'de' ? 'thi' : 'on', trum: loai === 'de' ? 1 : 0, ma: id, ten: loai === 'de' ? 'Đề HSK 5 · tuần ' + t : loai === 'chua' ? 'Chữa đề + viết + nói' : 'Kỹ năng: nghe, đọc, viết, nói', viec: v }, 'de');
      }
    }
    ds.push({ chang: 'de', loai: 'thi', trum: 1, ma: 'thi-that', cap: 5, ten: '🎯 Ngày thi HSK 5', viec: [V('thi-that', '🎯', 'Thi HSK 5', 'Ngủ đủ, mang giấy tờ, đến sớm 30 phút. Chúc bạn thi tốt!', '', 0)] });
    // Ôn cách quãng ngữ pháp (1 · 3 · 7 · 14 · 30 ngày trước) → gắn vào "Ôn cuối ngày"
    var KHOANG = [1, 3, 7, 14, 30, 60, 120];
    ds.forEach(function (d, i) {
      var oc = d.viec.filter(function (v) { return v.onCuoi; })[0]; if (!oc) return;
      var gCu = [], moc = [];
      KHOANG.forEach(function (k) { var x = ds[i - k]; if (x && x.g && x.g.length) { moc.push(k); x.g.forEach(function (t) { if (gCu.indexOf(t) < 0) gCu.push(t); }); } });
      oc.onCuoi.g = gCu.slice(0, 16); oc.onCuoi.moc = moc;
    });
    var ai = 0, truoc = null;
    ds.forEach(function (d, i) { d.so = i + 1; var key = d.bai ? d.cap + ':' + d.bai.so : 'n' + i; if (key !== truoc) { ai++; truoc = key; } d.ai = ai; });
    return ds;
  }
  var NGAY = null;
  function dsNgay() { if (!NGAY && ST) NGAY = dungNgay(ST.capDau || 3); return NGAY || []; }
  var DA_NOP = function () { return doc('kht_da_nop', {}); };
  var khoaManTruoc = function (d, hn) { return !!(hn && d.so > hn.so); };
  var conXong = function (c, dn) { return !!(ST.xong[c.id] || (c.nop && dn[c.nop])); };
  function viecXong(v, dn) {
    dn = dn || DA_NOP();
    if (v.onCuoi) return !!ST.xong[v.id];
    if (v.con && v.con.length) return v.con.every(function (c) { return conXong(c, dn); });
    return !!(ST.xong[v.id] || (v.nop && dn[v.nop]));
  }
  var viecChinh = function (d) { return d.viec.filter(function (v) { return !v.tuyChon; }); };
  function ngayXong(d, dn) { dn = dn || DA_NOP(); return viecChinh(d).every(function (v) { return viecXong(v, dn); }); }
  function ngayHienTai() { var ds = dsNgay(), dn = DA_NOP(); for (var i = 0; i < ds.length; i++) if (!ngayXong(ds[i], dn)) return ds[i]; return null; }
  function demXong(ds) { var dn = DA_NOP(); return ds.filter(function (d) { return ngayXong(d, dn); }).length; }
  // Tìm trạm / mục con theo id (trang viết, luyện nói, thử thách)
  function timTram(id) {
    var kq = null;
    dsNgay().some(function (d) { return d.viec.some(function (v) {
      if (v.id === id) { kq = { v: v, d: d }; return true; }
      return (v.con || []).some(function (c) { if (c.id === id) { kq = { v: c, d: d, cha: v }; return true; } });
    }); });
    return kq;
  }
  // Xong trạm "Từ mới" → đưa từ của bài vào lịch ôn
  function themTuBai(v) {
    var n = v && v.srs; if (!n || !window.KHT_SRS) return;
    taiBai(n.khoa, n.duongDan).then(function (L) {
      if (!L) return;
      var so = window.KHT_SRS.them((L.vocab || []).filter(function (w) { return w.zh && w.vi; }), n.khoa + ':' + n.duongDan);
      if (so) thongBao('🧠 Đã thêm ' + so + ' từ vào lịch ôn – hỏi lại từ ngày mai');
    });
  }

  // =====================================================================
  //  GIAO DIỆN
  // =====================================================================
  function chonTab(t) { [].forEach.call(document.querySelectorAll('#tabs a'), function (a) { a.classList.toggle('on', a.dataset.tab === t); }); }
  function duong(ds) {
    $('duong').innerHTML = ds.length ? ds.map(function (x, i) {
      return (i ? '<i>›</i>' : '') + (x[1] ? '<a href="' + x[1] + '">' + esc(x[0]) + '</a>' : '<span>' + esc(x[0]) + '</span>');
    }).join(' ') : '';
    $('duong').style.display = ds.length ? '' : 'none';
  }
  function thanh(phanTram) { return '<div class="thanh"><i style="width:' + Math.max(0, Math.min(100, phanTram)) + '%"></i></div>'; }

  // ---------- Chặng & biểu tượng ----------
  function tenChang(d) { return { c3: 'HSK 3', c4: 'HSK 4', c5: 'HSK 5', de: 'Luyện đề' }[d.chang] || 'HSK ' + d.cap; }
  function maChang(d) { return d.chang || 'c' + d.cap; }
  function icNgay(d) {
    if (d.loai === 'thi') return '🏁';
    if (d.loai === 'on') return '🔁';
    if (d.loai === 'np') return '🧩';
    return '📖';
  }
  // Ngày dương lịch dự kiến của ngày học thứ n (mỗi ngày học = 1 ngày, kể cả ngày ôn tổng)
  function ngayDuKien(n) { var b = new Date(ST.batDau + 'T00:00:00'); b.setDate(b.getDate() + n - 1 + (ST.lui || 0)); return b; }
  function dsChang(ds) {
    var out = [];
    ds.forEach(function (d) { var m = maChang(d), c = out[out.length - 1]; if (!c || c.ma !== m) out.push(c = { ma: m, ten: tenChang(d), ds: [] }); c.ds.push(d); });
    return out;
  }
  // Thanh chặng nằm ngang: ● Ôn NP 1–4 ── ● HSK 3 ── ● HSK 4 …
  function thanhChang(ds, d) {
    var dn = DA_NOP(), cs = dsChang(ds), dang = maChang(d);
    return '<div class="lt-chang">' + cs.map(function (c) {
      var x = c.ds.filter(function (y) { return ngayXong(y, dn); }).length, xong = x === c.ds.length;
      return '<a href="#/lo-trinh/tat-ca/' + c.ma + '" class="lt-ch' + (xong ? ' xong' : '') + (c.ma === dang ? ' dang' : '') + '">' +
        '<span class="cham">' + (xong ? '✓' : c.ma === 'de' ? '🏁' : c.ten.replace('HSK ', '')) + '</span><b>' + esc(c.ten) + '</b><small>' + x + '/' + c.ds.length + '</small>' +
        '<i style="--p:' + Math.round(x / c.ds.length * 100) + '%"></i></a>';
    }).join('<span class="noi"></span>') + '</div>';
  }

  // ---------- Bắt đầu lộ trình ----------
  function veBatDau() {
    var homNay = new Date();
    var iso = function (d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); };
    $('nd').innerHTML =
      '<section class="the-lon chao-mung"><h1>Lộ trình thi <u>HSK 5</u> tháng 7/2027</h1>' +
      '<p>Khoảng 3–3,5 tiếng mỗi ngày (chia sáng ~1 tiếng, tối ~2 tiếng) · 6 ngày học + 1 ngày ôn tổng mỗi tuần.</p>' +
      '<ol class="ba-buoc">' +
      '<li><b>Giai đoạn 1 · HSK 3 (~6 tuần)</b><small>Ôn nhanh ngữ pháp HSK 1–2 + ngữ pháp HSK 3 (lồng ghép trọn bộ 8 buổi 🔢 Học Đếm Số) → 18 bài SGK: từ vựng, bài khóa, ngữ pháp + dịch, viết đoạn văn.</small></li>' +
      '<li><b>Giai đoạn 2 · HSK 4 (~7 tuần)</b><small>Ngữ pháp HSK 4 + bổ ngữ → 20 bài theo nhịp 2 bài + 1 ngày luyện (SBT, viết, Mandarin Bean). Kho từ HSK 3.0: 30 từ mỗi bài.</small></li>' +
      '<li><b>Giai đoạn 3 · HSK 5 (~9 tuần)</b><small>36 bài theo cùng nhịp 2 bài + 1 ngày luyện: tóm tắt & tự thuật, ngữ pháp theo bài, Sách bài tập, viết đoạn văn.</small></li>' +
      '<li><b>Giai đoạn 4 · Luyện đề (~6 tuần)</b><small>2 đề HSK 5 mỗi tuần + chữa đề, đọc tính giờ, viết dạng đề.</small></li></ol>' +
      '<p class="nho">Hàng ngày đều có 🎙️ <b>Quay là nói</b> (20–30 phút: 4 ngày topic đời thường + 2 ngày/tuần luyện HSKK) và 🖌️ <b>Luyện Viết Chữ Hán</b> (1 ải/ngày, đồng bộ ⭐ Từ khó) + 🔁 <b>Ôn cuối ngày</b>. Cuối tuần: 🐉 thử thách trùm 5 kỹ năng + 📊 báo cáo tuần; 2 tuần có mini test; 4 tuần 🧩 ôn tổng ngữ pháp.</p>' +
      '<div class="chon">' +
      '<label>Bắt đầu từ <select id="capDau"><option value="3" selected>Giai đoạn 1 · HSK 3 (đầy đủ)</option><option value="4">Giai đoạn 2 · HSK 4 (đã vững HSK 3)</option><option value="5">Giai đoạn 3 · HSK 5 (đã vững HSK 4)</option></select></label>' +
      '<label>Ngày bắt đầu <input type="date" id="ngayBd" value="' + iso(homNay) + '"></label>' +
      '<label>Ngày thi HSK 5 <input type="date" id="ngayThi" value="2027-07-18"></label></div>' +
      '<p class="nho" id="duTinh"></p>' +
      '<button class="nut lon" id="batDau">🚀 Bắt đầu lộ trình</button></section>';
    var tinh = function () {
      var cap = +$('capDau').value || 3, n = dungNgay(cap).length;
      if (!$('ngayBd').value || !$('ngayThi').value) { $('duTinh').textContent = n + ' ngày học (chọn đủ ngày bắt đầu và ngày thi để tính dự phòng).'; return; }
      var bd = new Date($('ngayBd').value + 'T00:00:00'), thi = new Date($('ngayThi').value + 'T00:00:00');
      if (isNaN(bd.getTime()) || isNaN(thi.getTime())) return;
      var xong = new Date(bd); xong.setDate(bd.getDate() + n - 1);
      var du = Math.round((thi - xong) / 864e5);
      $('duTinh').innerHTML = '<b>' + n + ' ngày</b> (~' + Math.round(n / 7) + ' tuần) · học đều thì tới ngày thi dự kiến <b>' + ngayVN(xong) + '</b> → ' + (du >= 0 ? 'còn dư <b>' + du + ' ngày</b> dự phòng (Tết, ốm, bận)' : '<b style="color:var(--bad)">thiếu ' + (-du) + ' ngày</b> – nên bắt đầu sớm hơn hoặc chọn giai đoạn phù hợp');
    };
    $('capDau').onchange = tinh; $('ngayBd').onchange = tinh; $('ngayThi').onchange = tinh; tinh();
    $('batDau').onclick = function () {
      var bd = $('ngayBd').value || iso(homNay), thi = $('ngayThi').value || '2027-07-18';
      ST = { v: PHIEN_LT, capDau: +$('capDau').value || 3, batDau: bd, ngayThi: thi, xong: {}, gui: {}, ban: {} };
      luuST(); NGAY = null; thongBao('🎉 Đã tạo lộ trình – bắt đầu Màn 1 nhé!'); dinhTuyen();
    };
  }

  // ---------- Một ngày (Hôm nay / xem ngày bất kỳ) ----------
  function moTaNgay(d) {
    var gd = GIAI_DOAN[d.chang] || '';
    if (d.loai === 'hoc') return gd + ' · Bài ' + d.bai.so;
    if (d.loai === 'np') return gd + ' · Ngữ pháp + luyện dịch';
    return gd + (d.loai === 'thi' ? ' · Thi' : ' · Ôn tập');
  }
  // 🔁 Các phần của "Ôn cuối ngày" – chỉ những gì hôm nay thật sự có
  function phanOnCuoi(v, dn) {
    var o = v.onCuoi, r = [], S = window.KHT_SRS;
    var hnS = Math.floor((Date.now() + 7 * 3600e3) / 864e5);
    var den = S ? S.denHan().length : 0, daSrs = !!dn['srs/' + hnS];
    if (den || daSrs) r.push({ id: v.id + ':srs', ten: '🧠 Từ mới đến hạn ôn' + (den ? ' · ' + Math.min(30, den) + ' từ' + (den > 30 ? ' (còn ' + (den - 30) + ' để mai)' : '') : ''), url: '#/on-tap/srs', xong: !den || daSrs, so: Math.min(30, den), loai: 'srs' });
    var nK = khoDenHan();
    if (nK || ST.xong[v.id + ':kho']) r.push({ id: v.id + ':kho', ten: '🗂️ Kho Chữ & Từ HSK 3.0 đến hạn' + (nK ? ' · ' + nK + ' mục' : ''), url: '/kien-hoc-hanyu/khoa/kho-chu-tu/#on-tap', xong: !nK || !!ST.xong[v.id + ':kho'], tay: true, so: Math.min(40, nK), loai: 'kho' });
    if (o.tucu) { var k = 'tu-cu/' + o.tucu.caps + '/' + o.tucu.vt; r.push({ id: v.id + ':tucu', ten: '🔤 ' + o.tucu.n + ' từ HSK 1–2 (từ cũ)', url: '#/on-tap/tu-cu/' + o.tucu.caps + '/' + o.tucu.n + '/' + o.tucu.vt, xong: !!dn[k], so: o.tucu.n, loai: 'tucu' }); }
    var sai = (doc('kht_ot_cau_sai', []) || []).filter(function (x) { return x.han <= hnS; }).length + (doc('kht_ot_cau_dich', []) || []).length;
    if (sai || ST.xong[v.id + ':sai']) r.push({ id: v.id + ':sai', ten: '📝 Câu sai cần ôn' + (sai ? ' · ' + sai + ' câu' : ''), url: '#/on-tap/sai-hom-nay', xong: !!ST.xong[v.id + ':sai'], tay: true, so: Math.min(20, sai), loai: 'sai' });
    if (o.g && o.g.length) { var q = qDich(v.id + ':cq', o.cap, o.g, 8, 'mix'); r.push({ id: v.id + ':cq', ten: '🧩 Ôn cách quãng ngữ pháp · 8 câu dịch' + (o.moc && o.moc.length ? ' (chủ điểm ' + o.moc.join(' · ') + ' ngày trước)' : ''), url: '/kien-hoc-hanyu/khoa/luyen-dich/' + q, xong: !!dn['luyen-dich/' + q], so: 8, loai: 'cq' }); }
    return r;
  }
  // Số mục Kho Chữ & Từ đến hạn (cùng cách tính với kho-chu-tu: kho30-tien-do = { 'w…'|'c…': [mức, hạn, …] })
  function khoDenHan() {
    var m = doc('kho30-tien-do', {}) || {}, hom = Math.floor((Date.now() + 7 * 3600e3) / 864e5), n = 0;
    Object.keys(m).forEach(function (k) { var v = m[k]; if (Array.isArray(v) && v[0] >= 0 && v[1] <= hom) n++; });
    return n;
  }
  // ⏱ Ước giờ ôn cuối ngày theo số mục thật hôm nay
  function uocOnCuoi(v, dn) {
    var p = { srs: .4, kho: .3, tucu: .5, sai: .8, cq: 1.6 }, t = 0;
    phanOnCuoi(v, dn).forEach(function (r) { if (!r.xong) t += (r.so || 0) * (p[r.loai] || .5); });
    return Math.max(5, Math.round(t / 5) * 5);
  }
  function veNgay(soNgay) {
    if (!ST) return veBatDau();
    var ds = dsNgay(), hn = ngayHienTai();
    var d = soNgay ? ds[soNgay - 1] : hn;
    var laHomNay = !soNgay || (hn && d && d.so === hn.so);
    if (!d) {
      $('nd').innerHTML = '<section class="the-lon chao-mung"><h1>🎓 Hoàn thành lộ trình!</h1><p>Bạn đã đi hết ' + ds.length + ' ngày. Chúc bạn thi HSK 5 thật tốt!</p><a class="nut" href="#/">📚 Học</a></section>';
      return;
    }
    var dn = DA_NOP(), xongTong = demXong(ds);
    // 😮‍💨 Ngày bận: chỉ hiện bản tối thiểu ~45 phút (ôn câu sai, từ, nghe) – ngày vẫn chưa xong nên mai học tiếp đúng chỗ
    var ban = laHomNay && ST.ban && ST.ban[d.so] === ngayVN(new Date());
    var chinh = viecChinh(d), tuyChon = d.viec.filter(function (v) { return v.tuyChon; });
    var dsViec = chinh;
    if (ban) { // Ôn cuối ngày + vài trạm đầu cho đủ ~45 phút
      dsViec = chinh.filter(function (v) { return v.onCuoi; });
      var tg = dsViec.reduce(function (a, v) { return a + (v.phut || 0); }, 0);
      chinh.forEach(function (v) { if (tg < 40 && dsViec.indexOf(v) < 0 && v.phut && v.phut <= 50) { dsViec.push(v); tg += v.phut; } });
      dsViec.sort(function (a, b) { return d.viec.indexOf(a) - d.viec.indexOf(b); });
    }
    var phutCua = function (v) { return v.onCuoi && laHomNay && !khoaManTruoc(d, hn) && !viecXong(v, dn) ? uocOnCuoi(v, dn) : (v.phut || 0); };
    var phut = dsViec.reduce(function (a, v) { return a + phutCua(v); }, 0);
    var conNgay = ds.length - xongTong, duKien = new Date(Math.max(Date.now(), new Date(ST.batDau + 'T00:00:00').getTime()) + Math.max(0, conNgay - 1) * 864e5);
    var thi = ST.ngayThi ? new Date(ST.ngayThi + 'T00:00:00') : null, duPhong = thi ? Math.round((thi - duKien) / 864e5) : null;
    var khoaMan = !!(hn && d.so > hn.so); // màn chưa tới: chỉ xem trước
    var dangLam = -1; if (!khoaMan) dsViec.some(function (v, i) { if (!viecXong(v, dn)) { dangLam = i; return true; } });
    // 🔁 Ôn cuối ngày đến lượt mà không còn gì đến hạn → tự xong
    var oc = dsViec[dangLam];
    if (oc && oc.onCuoi && laHomNay && phanOnCuoi(oc, dn).every(function (r) { return r.xong; })) {
      ST.xong[oc.id] = Date.now(); luuST(); kiemTraXong(d); return veNgay(soNgay);
    }
    var xongNgay = ngayXong(d, dn);
    var soXong = dsViec.filter(function (v) { return viecXong(v, dn); }).length;
    var tieuDeBai = d.bai && d.loai === 'hoc' ? '<div class="bai-hoc"><span class="zh">' + esc(d.bai.tenZh || '') + '</span><small>Bài ' + d.bai.so + ' · ' + esc(d.bai.ten) + '</small></div>' : '';
    var sao = saoNgay(d, dn), xpNgay = chinh.reduce(function (a, v) { return a + xpViec(v); }, 0) + (d.trum ? 100 : 30);
    var tgChu = phut >= 60 ? Math.floor(phut / 60) + 'h' + (phut % 60 ? ('0' + phut % 60).slice(-2) : '') : phut + "'";
    var pct = Math.round(soXong / Math.max(1, dsViec.length) * 100);
    if (laHomNay) { var _hz = doc('kht_hub_zh', {}) || {}; _hz.todayDate = ngayCuaTs(Date.now()); _hz.todayDone = soXong; _hz.todayTotal = dsViec.length; _hz.ts = Date.now(); ghi('kht_hub_zh', _hz); }
    var nutBan = laHomNay && !xongNgay ? (ban ? '<button class="chip-nut on" id="banTat" title="Hiện đủ các trạm">😮‍💨 Ngày bận · bỏ</button>' : '<button class="chip-nut" id="banBat" title="Chỉ học bản tối thiểu ~45 phút, mai học tiếp ngày này">😮‍💨 Hôm nay bận?</button>') : '';
    var hien = dsViec.concat(ban ? [] : tuyChon);
    var veTram = function (v, i) {
      var them = !!v.tuyChon, x = viecXong(v, dn), daNop = v.nop && dn[v.nop], pHien = phutCua(v);
      var lk = !x && (khoaMan || (them ? !xongNgay : i > dangLam)), dang = !them && i === dangLam;
      var rows = v.onCuoi ? phanOnCuoi(v, dn) : (v.con || []).map(function (c) { return { id: c.id, ten: c.ten, url: c.url, xong: conXong(c, dn), tay: !c.nop }; });
      var coCon = !!(v.onCuoi || (v.con && v.con.length));
      var con = coCon ? '<ul class="con-ds">' + (rows.length ? rows.map(function (r) {
        return '<li class="' + (r.xong ? 'xong' : '') + '"><span class="cham">' + (r.xong ? '✓' : '○') + '</span><span class="ct">' + esc(r.ten) + '</span>' +
          (lk ? '' : (r.url ? '<a class="lk-con" href="' + esc(r.url) + '"' + (/^https?:/.test(r.url) ? ' target="_blank" rel="noopener"' : '') + '>Mở</a>' : '') +
            (r.tay && !r.xong ? '<button class="tick-con" data-con="' + esc(r.id) + '" data-tram="' + i + '">✓ Xong</button>' : '')) + '</li>';
      }).join('') : '<li class="xong"><span class="cham">✓</span><span class="ct">Hôm nay chưa có gì đến hạn ôn</span></li>') + '</ul>' : '';
      var hanh = lk ? '<span class="nut nho phu khoa-nut" title="' + (them ? 'Xong màn để mở phần tùy chọn' : 'Xong trạm trước để mở khóa') + '">🔒</span>'
        : (v.url ? '<a class="nut nho' + (dang ? '' : ' phu') + '" href="' + esc(v.url) + '" data-mo="' + i + '"' + (v.ngoai ? ' target="_blank" rel="noopener"' : '') + '>' + (dang ? 'Bắt đầu →' : x ? 'Xem lại' : 'Mở') + (v.ngoai ? ' ↗' : '') + '</a>' : '') +
          ((dang || them) && !x && !v.nop && !coCon ? '<button class="nut nho xong-tram" data-xong="' + i + '" title="Làm xong rồi thì bấm">✓ Xong</button>' : '');
      return '<li class="tram k-' + loaiTram(v) + (x ? ' xong' : '') + (dang ? ' dang' : '') + (lk ? ' khoa' : '') + (them ? ' tuy-chon' : '') + '">' +
        '<button class="moc" data-v="' + i + '"' + (daNop || lk || coCon ? ' disabled' : '') + ' title="' + (lk ? 'Xong trạm trước để mở khóa' : coCon ? 'Xong các mục bên trong là tự tick' : x ? 'Bỏ đánh dấu' : 'Đánh dấu đã xong') + '">' + (x ? '✓' : lk ? '🔒' : them ? '⭐' : i + 1) + '</button>' +
        '<div class="the-tram"><span class="ic">' + v.ic + '</span><div class="nd-viec"><b>' + esc(v.ten) + '</b><small>' + esc(v.mo || '') + '</small>' +
        '<span class="tram-chip">' + (pHien ? '<i>⏱ ' + pHien + "'</i>" : '') + '<i class="xp">+' + xpViec(v) + ' XP</i>' + (them ? '<i>tùy chọn</i>' : '') + (daNop ? '<i class="ok">✅ đã làm</i>' : '') + '</span>' + con + '</div>' +
        (hanh ? '<div class="tram-hanh">' + hanh + '</div>' : '') + '</div></li>';
    };
    var man = '<section class="man' + (xongNgay ? ' xong' : '') + (d.trum ? ' trum' : '') + '">' +
      '<div class="man-dau"><div class="so-ngay' + (d.trum ? ' trum' : '') + '"><small>' + (d.trum ? '👑 MÀN' : 'MÀN') + '</small><b>' + d.so + '</b><em>' + (d.bai ? 'Ải ' + d.ai : d.trum ? 'Trùm' : '&nbsp;') + '</em></div>' +
      '<div class="man-tt"><span class="nhan">' + (laHomNay ? 'HÔM NAY · ' : '') + esc(moTaNgay(d)) + '</span><h1>' + icNgay(d) + ' ' + esc(d.ten) + '</h1>' +
      '<div class="man-meta">' + veSao(sao) + '<span class="xp-thuong">🎁 +' + xpNgay + ' XP</span><span class="chip">⏱ ' + tgChu + '</span>' + (thi && !soNgay ? '<span class="chip">📅 ' + ngayVN(ngayDuKien(d.so)).slice(0, 5) + '</span>' : '') + nutBan + '</div></div>' +
      '<div class="man-phai"><div class="dieu-huong">' + (d.so > 1 ? '<a href="#/ngay/' + (d.so - 1) + '" title="Màn trước">‹</a>' : '') + (d.so < ds.length ? '<a href="#/ngay/' + (d.so + 1) + '" title="Màn sau">›</a>' : '') + '</div>' +
      '<div class="vong" style="--v:' + pct + '"><b>' + soXong + '<small>/' + dsViec.length + '</small></b><em>trạm</em></div></div></div>' +
      tieuDeBai + (khoaMan ? '<p class="khoa-man">🔒 Màn này chưa mở – đây là xem trước. Vượt màn ' + hn.so + ' để mở khóa. <a href="#/lo-trinh">Về màn ' + hn.so + ' →</a></p>' : '') + (ban ? '<p class="ban-ghi">😮‍💨 Bản ngày bận ~45 phút: làm xong mấy trạm này là đủ, mai học tiếp màn này.</p>' : '') +
      '<ol class="tram-ds">' + dsViec.map(function (v, i) { return veTram(v, i); }).join('') +
      '<li class="tram dich' + (xongNgay ? ' xong' : '') + '"><span class="moc">🏁</span><div class="the-tram cuoi-ngay">' + (xongNgay
        ? '<span class="da-xong">✅ Đã vượt màn ' + d.so + ' ' + veSao(sao) + '</span>' + (laHomNay || !hn ? '' : '<a class="nut" href="#/lo-trinh">Về màn đang chơi (' + hn.so + ') →</a>')
        : khoaMan ? '<span class="nho">🔒 Vượt màn ' + hn.so + ' để mở khóa màn này.</span>'
        : ban ? '<span class="nho">Bản ngày bận: xong mấy trạm trên là đủ cho hôm nay.</span>' : '<span class="nho">Làm lần lượt từng trạm – xong trạm cuối là vượt màn 🎉</span>') + '</div></li>' +
      (!ban && tuyChon.length ? '<li class="tram-sep">⭐ Thêm nếu còn sức · tùy chọn, không bắt buộc để vượt màn</li>' + tuyChon.map(function (v, j) { return veTram(v, dsViec.length + j); }).join('') : '') +
      '</ol></section>';
    var sau = ds[d.so];
    var ben = theNguoiChoi(true) +
      thanhChang(ds, d) +
      '<section class="tien-do">' +
      '<div class="o-td"><span>🗺️ Đã đi</span><b>' + xongTong + ' / ' + ds.length + ' màn</b>' + thanh(xongTong / ds.length * 100) + '</div>' +
      '<div class="o-td"><span>🎯 Học đều thì xong</span><b>' + ngayVN(duKien) + '</b><small>' + (thi ? 'thi ' + ngayVN(thi) + ' · ' + (duPhong >= 0 ? 'dư ' + duPhong + ' ngày' : '<b style="color:var(--bad)">chậm ' + (-duPhong) + ' ngày</b>') : '') + '</small></div>' +
      (sau && laHomNay ? '<a class="o-td ngay-mai" href="#/ngay/' + sau.so + '"><span>⏭️ Màn tiếp theo · ' + sau.so + '</span><b>' + icNgay(sau) + ' ' + esc(sau.ten) + '</b></a>' : '') + '</section>' +
      '<details class="cai-dat"><summary>⚙️ Cài đặt lộ trình</summary><div class="cd-nhom">' +
      '<label>Ngày bắt đầu <input type="date" id="doiBd" value="' + esc(ST.batDau || '') + '"></label>' +
      '<label>Ngày thi HSK 5 <input type="date" id="doiThi" value="' + esc(ST.ngayThi || '') + '"></label>' +
      '<p class="nho">Ngày học không theo lịch: bỏ một hôm thì hôm sau vẫn học tiếp đúng chỗ. Việc đã tick luôn được giữ.</p>' +
      '<button class="nut phu nho" id="lamLai">↺ Làm lại lộ trình từ đầu</button></div></details>';
    $('nd').innerHTML = '<div class="lt-bo"><aside class="lt-ben">' + ben + '</aside><div class="lt-chinh">' + man + '</div></div>';

    var nhanTram = function (v) { if (v.srs && viecXong(v, DA_NOP())) themTuBai(v); };
    [].forEach.call($('nd').querySelectorAll('[data-xong]'), function (o) {
      o.onclick = function () { var v = hien[+o.dataset.xong]; ST.xong[v.id] = Date.now(); luuST(); nhanTram(v); thongBao(v.tuyChon ? '⭐ Xong phần tùy chọn' : '✓ Xong trạm – đã mở trạm tiếp theo'); kiemTraXong(d); veLai(); };
    });
    [].forEach.call($('nd').querySelectorAll('[data-con]'), function (o) {
      o.onclick = function () {
        var v = hien[+o.dataset.tram], cid = o.dataset.con, c = (v.con || []).filter(function (x) { return x.id === cid; })[0];
        ST.xong[cid] = Date.now(); luuST();
        if (c && c.srs) themTuBai(c);
        kiemTraXong(d); veLai();
      };
    });
    [].forEach.call($('nd').querySelectorAll('button.moc[data-v]'), function (o) {
      o.onclick = function () {
        var v = hien[+o.dataset.v];
        if (ST.xong[v.id]) delete ST.xong[v.id]; else ST.xong[v.id] = Date.now();
        luuST(); nhanTram(v); kiemTraXong(d); veLai();
      };
    });
    [].forEach.call($('nd').querySelectorAll('a[data-mo]'), function (a) {
      a.onclick = function () { DA_MO[a.getAttribute('href')] = Date.now(); ghi('kht_da_mo', DA_MO); };
    });
    // Màn xong ở trang khác (luyện dịch, viết, đề…) mà chưa ăn mừng → ăn mừng màn mới nhất
    if (laHomNay) { var chua = ds.filter(function (x) { return !ST.gui[x.so] && ngayXong(x, dn); }); if (chua.length) { chua.slice(0, -1).forEach(function (x) { ST.gui[x.so] = Date.now(); }); luuST(); kiemTraXong(chua[chua.length - 1]); } }
    $('doiBd').onchange = function () { if (!this.value) return; ST.batDau = this.value; luuST(); thongBao('Đã đổi ngày bắt đầu'); veLai(); };
    $('doiThi').onchange = function () { ST.ngayThi = this.value; luuST(); thongBao('Đã đổi ngày thi'); veLai(); };
    if ($('banBat')) $('banBat').onclick = function () { ST.ban = ST.ban || {}; ST.ban[d.so] = ngayVN(new Date()); luuST(); veLai(); };
    if ($('banTat')) $('banTat').onclick = function () { delete ST.ban[d.so]; luuST(); veLai(); };
    var lan = 0;
    $('lamLai').onclick = function () {
      if (!lan++) { this.textContent = '⚠️ Bấm lần nữa để xóa tiến độ và làm lại'; return; }
      localStorage.removeItem('kht_lt'); ST = null; NGAY = null; dinhTuyen();
    };
  }
  function veLai() { var y = window.scrollY; dinhTuyen(); window.scrollTo(0, y); }
  function kiemTraXong(d) {
    if (!ngayXong(d) || ST.gui[d.so]) return;
    ST.gui[d.so] = Date.now(); luuST();
    anMung(d);
    guiSheet({ thoiGian: new Date().toISOString(), khoa: 'lo-trinh', trang: 'ngay-' + d.so, tieuDe: 'Ngày ' + d.so + ' · ' + d.ten, loai: 'lo-trinh',
      duLieu: { lesson: 'Ngày ' + d.so, note: moTaNgay(d) + ' · ' + d.ten + ' — ' + d.viec.map(function (v) { return v.ten; }).join('; ') } });
  }

  // Loại trạm → màu thẻ
  function loaiTram(v) {
    var k = String(v.id).split(':').pop();
    if (v.noi || k === 'qln') return 'noi';
    if (v.viet || k === 'vietchu') return 'viet';
    if (v.onCuoi || k === 'sai' || k === 'xem' || k === 'yeu' || k === 'ontuan') return 'sai';
    if (v.ngoai) return 'ngoai';
    if (k === 'khoa' || k === 'nghe' || k === 'demso') return 'nghe';
    if (/^np:/.test(v.id) || k === 'gram' || k === 'np' || k === 'hoc' || k === 'npthang') return 'np';
    if (/dich|^cq/.test(k) || /^cq:/.test(v.id)) return 'dich';
    if (/tucu|^kho$|tu$|nham/.test(k)) return 'tu';
    if (/sbt|de|chua|mini|trum/.test(k) || /^thi/.test(v.id)) return 'bt';
    return 'khac';
  }
  // ---------- 🎮 GAME: mỗi ngày là một màn · sao · XP · cấp độ · chuỗi ngày · huy hiệu ----------
  var xpViec = function (v) { return Math.max(5, v.phut || 5); };
  var tsViec = function (v, dn) {
    if (v.con && v.con.length && !v.onCuoi) { if (!viecXong(v, dn)) return 0; return Math.max.apply(null, v.con.map(function (c) { return ST.xong[c.id] || (c.nop && dn[c.nop]) || 0; })); }
    return ST.xong[v.id] || (v.nop && dn[v.nop]) || 0;
  };
  var ngayCuaTs = function (t) { var d = new Date(t); return d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate(); };
  // ★ hoàn thành · ★ đúng lịch (≤ ngày dự kiến + 1) · ★ làm liền trong 1 ngày (chỉ tính trạm chính)
  function saoNgay(d, dn) {
    dn = dn || DA_NOP();
    if (!ngayXong(d, dn)) return 0;
    var ts = viecChinh(d).map(function (v) { return tsViec(v, dn); }).filter(Boolean), cuoi = Math.max.apply(null, ts.concat([0])), dau = Math.min.apply(null, ts.length ? ts : [0]);
    var han = ngayDuKien(d.so); han.setDate(han.getDate() + 2);
    return 1 + (cuoi && cuoi < han.getTime() ? 1 : 0) + (ts.length && ngayCuaTs(dau) === ngayCuaTs(cuoi) ? 1 : 0);
  }
  var veSao = function (n, to) { return '<span class="sao' + (to ? ' to' : '') + '">' + [1, 2, 3].map(function (i) { return '<i class="' + (i <= n ? 'co' : '') + '">★</i>'; }).join('') + '</span>'; };
  var DANH_HIEU = ['Kiến con', 'Kiến tập sự', 'Kiến thợ', 'Kiến chăm chỉ', 'Kiến chiến binh', 'Kiến đội trưởng', 'Kiến hiệp sĩ', 'Kiến tướng quân', 'Kiến đại tướng', 'Kiến vương'];
  // Liên kết dữ liệu tiến độ từ 3 công cụ tích hợp: Quay là nói (qln-zh-hist), Luyện viết (kien_hsk3_duel_v1), Học đếm số (kien_highscores)
  function duLieuCongCu() {
    var qh = doc('qln-zh-hist', {}) || {}, qDe = 0, qLuot = 0, qNgay = {};
    Object.keys(qh).forEach(function (id) {
      var x = qh[id]; if (!x || typeof x !== 'object') return;
      if (x.at) { qDe++; qNgay[ngayCuaTs(x.at)] = 1; }
      (x.runs || []).forEach(function (r) { if (r && r.at) { qLuot++; qNgay[ngayCuaTs(r.at)] = 1; } });
    });
    var kv = doc('kien_hsk3_duel_v1', {}) || {};
    var vChu = Object.keys(kv.masteredWords || {}).length;
    var pkKeys = Object.keys(kv.packStars || {});
    var vAi = pkKeys.filter(function (k) { return k.indexOf('sgk:') !== 0; }).length;
    var vBai = pkKeys.length - vAi;
    var hs = doc('kien_highscores', {}) || {}, sGame = 0, sCao = 0;
    Object.keys(hs).forEach(function (k) { var v = +hs[k] || 0; if (v > 0) { sGame++; if (v > sCao) sCao = v; } });
    var dn = DA_NOP();
    ['quay-la-noi/', 'kien-viet-hanyu/', 'kien-hoc-dem-so/'].forEach(function (k) { if (dn[k]) qNgay[ngayCuaTs(dn[k])] = 1; });
    return {
      qln: { de: qDe, luot: qLuot },
      viet: { chu: vChu, ai: vAi, bai: vBai, boss: kv.bossDefeats || 0 },
      so: { game: sGame, cao: sCao },
      ngay: qNgay
    };
  }
  function hoSo() {
    var ds = dsNgay(), dn = DA_NOP(), cc = duLieuCongCu(), xp = 0, sao = 0, xongNgay = 0, trum = 0, ngayHoc = {};
    ds.forEach(function (d) {
      d.viec.forEach(function (v) { var t = tsViec(v, dn); if (t) { xp += xpViec(v); ngayHoc[ngayCuaTs(t)] = 1; } });
      var s = saoNgay(d, dn); if (s) { sao += s; xongNgay++; xp += d.trum ? 100 : 30; if (d.trum) trum++; }
    });
    // Cộng XP và ngày học từ các công cụ liên kết (Quay là nói, Luyện viết, Học đếm số)
    xp += cc.qln.luot * 5 + cc.viet.chu * 2 + cc.viet.ai * 10 + cc.so.game * 10;
    Object.keys(cc.ngay).forEach(function (k) { ngayHoc[k] = 1; });
    var cap = Math.floor(Math.sqrt(xp / 80)) + 1, xpCap = 80 * (cap - 1) * (cap - 1), xpSau = 80 * cap * cap;
    // Chuỗi ngày: số ngày liên tiếp (tính đến hôm nay / hôm qua) có làm ít nhất 1 trạm
    var chuoi = 0, n = new Date(); if (!ngayHoc[ngayCuaTs(n.getTime())]) n.setDate(n.getDate() - 1);
    while (ngayHoc[ngayCuaTs(n.getTime())]) { chuoi++; n.setDate(n.getDate() - 1); }
    var xongChang = function (m) { var c = ds.filter(function (d) { return d.chang === m; }); return c.length && c.every(function (d) { return ngayXong(d, dn); }); };
    var viet = Object.keys(doc('kht_viet', {})).length, mini = doc('kht_ot_mini', {}), miniTot = Object.keys(mini).some(function (k) { return mini[k].dung >= mini[k].tong * 0.8; });
    var HH = [
      ['🌱', 'Bước đầu tiên', 'Vượt màn đầu tiên', xongNgay >= 1],
      ['🔥', 'Lửa 7 ngày', 'Học 7 ngày liên tiếp', chuoi >= 7],
      ['🐉', 'Hạ trùm', 'Vượt một màn trùm (ôn tổng / thi)', trum >= 1],
      ['✍️', 'Cây bút', 'Lưu 10 bài luyện viết', viet >= 10],
      ['🎙️', 'Quay là nói', 'Luyện nói 10 đề HSKK', cc.qln.de >= 10],
      ['🖌️', 'Thư pháp gia', 'Thuộc 50 chữ Hán trong Luyện viết', cc.viet.chu >= 50],
      ['🎯', 'Thiện xạ', 'Mini test đạt từ 80%', miniTot],
      ['⭐', '100 sao', 'Gom đủ 100 sao', sao >= 100],
      ['🔥', 'Lửa 30 ngày', 'Học 30 ngày liên tiếp', chuoi >= 30],
      ['🥉', 'Xong HSK 3', 'Vượt hết giai đoạn 1', xongChang('c3')],
      ['🥈', 'Xong HSK 4', 'Vượt hết giai đoạn 2', xongChang('c4')],
      ['🥇', 'Xong HSK 5', 'Vượt hết giai đoạn 3', xongChang('c5')],
      ['🏆', 'Sẵn sàng thi', 'Xong 6 tuần luyện đề', xongChang('de')]
    ];
    var _prevHub = doc('kht_hub_zh', {}) || {};
    ghi('kht_hub_zh', {
      doneDays: xongNgay,
      totalDays: ds.length,
      pct: ds.length ? Math.round(xongNgay / ds.length * 100) : 0,
      streak: chuoi,
      todayDate: _prevHub.todayDate || null,
      todayDone: _prevHub.todayDone || 0,
      todayTotal: _prevHub.todayTotal || 0,
      ts: Date.now()
    });
    return { xp: xp, sao: sao, cap: cap, ten: DANH_HIEU[Math.min(cap - 1, DANH_HIEU.length - 1)], phan: (xp - xpCap) / (xpSau - xpCap) * 100, conXp: xpSau - xp, chuoi: chuoi, xongNgay: xongNgay, huyHieu: HH };
  }
  function theNguoiChoi(gon) {
    if (!ST) return '';
    var h = hoSo(), co = h.huyHieu.filter(function (x) { return x[3]; }).length;
    return '<section class="nguoi-choi' + (gon ? ' gon' : '') + '"><div class="nc-anh"><img src="/kien-hoc-hanyu/logo-kien.png" alt=""><span class="nc-cap">' + h.cap + '</span></div>' +
      '<div class="nc-chu"><small>CẤP ' + h.cap + ' · ' + esc(h.ten.toUpperCase()) + '</small><b>' + h.xp.toLocaleString('vi-VN') + ' XP</b>' + thanh(h.phan) + '<em>còn ' + h.conXp.toLocaleString('vi-VN') + ' XP lên cấp ' + (h.cap + 1) + '</em></div>' +
      '<div class="nc-so"><span title="Chuỗi ngày học liên tiếp">🔥<b>' + h.chuoi + '</b><small>ngày</small></span><span title="Tổng số sao">⭐<b>' + h.sao + '</b><small>sao</small></span><span title="Huy hiệu">🏅<b>' + co + '</b><small>/' + h.huyHieu.length + '</small></span></div>' +
      (gon ? '' : '<div class="nc-hh">' + h.huyHieu.map(function (x) { return '<span class="hh' + (x[3] ? ' co' : '') + '" title="' + esc(x[1] + ': ' + x[2]) + '"><i>' + x[0] + '</i><small>' + esc(x[1]) + '</small></span>'; }).join('') + '</div>') + '<div class="nc-radar">' + veRadar(kyNang(), gon ? 150 : 190) + '</div></section>';
  }
  // 🎉 Vượt màn: pháo giấy + hộp thưởng
  function anMung(d) {
    var dn = DA_NOP(), s = saoNgay(d, dn), xp = d.viec.filter(function (v) { return !v.tuyChon || viecXong(v, dn); }).reduce(function (a, v) { return a + xpViec(v); }, 0) + (d.trum ? 100 : 30), sau = dsNgay()[d.so];
    var cu = $('anMung'); if (cu) cu.remove();
    var mau = ['#0b74b5', '#27a0d2', '#4fd0d6', '#f2a93b', '#e0522a', '#43c58e', '#ffd166'], giay = '';
    for (var i = 0; i < 70; i++) giay += '<i style="left:' + Math.random() * 100 + '%;background:' + mau[i % mau.length] + ';animation-delay:' + (Math.random() * .8).toFixed(2) + 's;animation-duration:' + (2.2 + Math.random() * 1.6).toFixed(2) + 's;transform:rotate(' + Math.random() * 360 + 'deg)"></i>';
    var o = document.createElement('div'); o.id = 'anMung'; o.className = 'an-mung';
    o.innerHTML = '<div class="phao">' + giay + '</div><div class="am-hop"><div class="am-kien">🐜</div><small>' + (d.trum ? '👑 HẠ TRÙM!' : 'VƯỢT MÀN!') + '</small><h2>Màn ' + d.so + ' hoàn thành</h2>' + veSao(s, 1) +
      '<p class="am-xp">+' + xp + ' XP</p><p class="nho">' + (s === 3 ? 'Ba sao! Đúng lịch và làm liền một mạch 💪' : s === 2 ? 'Hai sao – làm liền trong một ngày hoặc đúng lịch để lấy đủ 3 sao.' : 'Một sao – lần sau làm đúng lịch, liền một mạch để lấy thêm sao.') + '</p>' +
      '<div class="am-nut">' + (sau ? '<a class="nut" href="#/ngay/' + sau.so + '" id="amTiep">Màn ' + sau.so + ' →</a>' : '') + '<button class="nut phu" id="amDong">Đóng</button></div></div>';
    document.body.appendChild(o);
    var dong = function () { o.classList.add('tat'); setTimeout(function () { o.remove(); }, 250); };
    $('amDong').onclick = dong; if ($('amTiep')) $('amTiep').onclick = dong;
    o.onclick = function (e) { if (e.target === o) dong(); };
  }

  // ---------- ✍️ Luyện viết đoạn văn (gõ máy như thi HSK trên máy) – #/viet/<id trạm> ----------
  var DL_BAI = {};
  function taiBai(khoa, duongDan) {
    var u = urlKhoa(khoa, duongDan).replace(/index\.html?$/i, '').replace(/\/?$/, '/') + 'data.js';
    if (DL_BAI[u]) return DL_BAI[u];
    return (DL_BAI[u] = fetch(u, { cache: 'force-cache' }).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (t) {
      var w = new Function('window', t + '\n;return window;')({});
      for (var k in w) if (w[k] && typeof w[k] === 'object' && (w[k].vocab || w[k].grammar)) return w[k];
      return null;
    }).catch(function () { return null; }));
  }
  var demHan = function (s) { return (String(s).match(/[\u3400-\u9fff]/g) || []).length; };
  var bamSo = function (s) { var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) >>> 0; return h; };
  function chon5(vocab, hat) {
    var ds = (vocab || []).filter(function (w) { var z = String(w.zh || '').replace(/<[^>]+>/g, ''); return /^[\u3400-\u9fff]{2,4}$/.test(z); });
    if (!ds.length) return [];
    var out = [], buoc = Math.max(1, Math.floor(ds.length / 5));
    for (var i = 0; i < 5 && i < ds.length; i++) out.push(ds[(hat + i * buoc) % ds.length]);
    return out.filter(function (w, i, a) { return a.indexOf(w) === i; }).map(function (w) { return { zh: String(w.zh).replace(/<[^>]+>/g, ''), py: w.py || '', vi: String(w.vi || '').split(/[;；]/)[0] }; });
  }
  function veViet(id) {
    var v = null, d = null;
    var tt = timTram(id); if (tt) { v = tt.v; d = tt.d; }
    if (!v || !v.viet) { $('nd').innerHTML = '<p class="trong">Không tìm thấy bài viết này. <a href="#/lo-trinh">Về lộ trình</a></p>'; return; }
    duong([['Lộ trình', '#/lo-trinh'], ['Màn ' + d.so, '#/ngay/' + d.so], ['Luyện viết']]);
    document.title = 'Luyện viết · Kiến Học Tập';
    var w = v.viet, cap = w.cap, LUU = doc('kht_viet', {}), cu = LUU[id];
    var muc = w.loai === 'np' ? null : cap <= 3 ? [60, 80] : cap === 4 ? [80, 100] : [90, 110];
    var phutMuc = w.loai === 'de' ? 15 : 20;
    $('nd').innerHTML = '<section class="the-lon viet-trang"><div class="viet-dau"><span class="viet-ic">✍️</span><div><small>MÀN ' + d.so + ' · ' + esc(moTaNgay(d)) + '</small><h1>' + esc(v.ten) + '</h1></div></div>' +
      '<div id="vietDe" class="viet-de"><p class="trong">Đang chuẩn bị đề…</p></div>' +
      '<div class="viet-cc"><span id="vietDem">0 chữ</span><span id="vietGio">⏱ 00:00 / ' + phutMuc + ':00</span></div>' +
      '<textarea id="vietO" class="viet-o zh" rows="9" placeholder="Gõ bằng bộ gõ pinyin (Microsoft Pinyin, Sogou…). Không viết nháp ra giấy – tập như thi trên máy." spellcheck="false">' + esc(cu ? cu.text : '') + '</textarea>' +
      '<div class="viet-nut"><button class="nut" id="vietLuu">💾 Lưu & hoàn thành</button><button class="nut phu" id="vietChep">📋 Chép để nhờ Claude sửa</button><a class="nut phu" href="#/ngay/' + d.so + '">← Về màn ' + d.so + '</a></div>' +
      '<p class="nho" id="vietTb">' + (cu ? 'Đã lưu lúc ' + new Date(cu.luc).toLocaleString('vi-VN') + ' · ' + cu.chu + ' chữ' : '') + '</p>' +
      '<details class="viet-mo"><summary>💡 Mẹo viết đoạn văn</summary><ul>' +
      '<li>Dàn ý 3 phần: câu mở (chủ đề) → 2–3 câu triển khai (dùng từ cho sẵn + ngữ pháp vừa học) → câu kết.</li>' +
      '<li>Dùng từ nối: 首先、然后、因为……所以……、虽然……但是……、总之.</li>' +
      '<li>Viết xong đọc lại 1 lượt: thiếu 了/的/得? trật tự trạng ngữ (thời gian → nơi chốn → động từ)?</li>' +
      '<li>Bấm "Chép để nhờ Claude sửa" rồi dán vào Claude: sẽ được sửa lỗi + giải thích bằng tiếng Việt.</li></ul></details></section>';
    var tu = [], np = [], deBai = '';
    var ve = function () {
      var html;
      if (w.loai === 'np') {
        deBai = 'Gõ 5 câu tiếng Trung, mỗi câu dùng một chủ điểm ngữ pháp: ' + w.np.join('; ') + '.';
        html = '<b>Đề:</b> Gõ <b>5 câu</b>, mỗi câu dùng một chủ điểm hôm nay:<ul class="viet-np">' + w.np.map(function (x) { return '<li class="zh">' + esc(x) + '</li>'; }).join('') + '</ul>';
      } else {
        deBai = (w.loai === 'de' ? 'Đề dạng HSK 5: dùng đủ 5 từ sau viết một đoạn văn khoảng ' + muc[0] + '–' + muc[1] + ' chữ: ' : 'Viết đoạn văn ' + muc[0] + '–' + muc[1] + ' chữ về chủ đề bài «' + (w.tenZh || '') + '» (' + (w.ten || '') + '), dùng ít nhất 4 từ: ') + tu.map(function (x) { return x.zh; }).join('、') + (np.length ? '; dùng ít nhất 1 cấu trúc: ' + np.join('、') : '') + '.';
        html = '<b>Đề:</b> ' + (w.loai === 'de' ? 'Dùng <b>đủ 5 từ</b> dưới đây, viết một đoạn văn khoảng <b>' + muc[0] + '–' + muc[1] + ' chữ</b> (bấm giờ ' + phutMuc + ' phút).'
          : 'Viết đoạn văn <b>' + muc[0] + '–' + muc[1] + ' chữ</b> về chủ đề bài <span class="zh">' + esc(w.tenZh || '') + '</span> <small>(' + esc(w.ten || '') + ')</small> – có thể kể lại bài khóa hoặc viết về chính bạn. Dùng <b>ít nhất 4</b> từ:') +
          '<div class="viet-tu">' + tu.map(function (x) { return '<span class="viet-chip" data-zh="' + esc(x.zh) + '"><b class="zh">' + esc(x.zh) + '</b><small>' + esc(x.py) + ' · ' + esc(x.vi) + '</small></span>'; }).join('') + '</div>' +
          (np.length ? '<p class="nho">Ngữ pháp nên dùng: <span class="zh">' + np.map(esc).join(' · ') + '</span></p>' : '');
      }
      $('vietDe').innerHTML = html; dem();
    };
    var dem = function () {
      var t = $('vietO').value, n = demHan(t);
      var dung = tu.filter(function (x) { return t.indexOf(x.zh) >= 0; }).length;
      [].forEach.call(document.querySelectorAll('.viet-chip'), function (c) { c.classList.toggle('co', t.indexOf(c.dataset.zh) >= 0); });
      var cau = w.loai === 'np' ? (t.match(/[。！？!?]/g) || []).length : 0;
      $('vietDem').innerHTML = n + ' chữ' + (muc ? ' / ' + muc[0] + '–' + muc[1] : '') + (tu.length ? ' · đã dùng ' + dung + '/' + tu.length + ' từ' : '') + (w.loai === 'np' ? ' · ' + cau + '/5 câu' : '');
      $('vietDem').className = muc && n >= muc[0] ? 'du' : w.loai === 'np' && cau >= 5 ? 'du' : '';
    };
    var batDauGio = 0, hen = null;
    $('vietO').oninput = function () {
      if (!batDauGio) { batDauGio = Date.now(); hen = setInterval(function () { if (!$('vietGio')) return clearInterval(hen); var s = Math.floor((Date.now() - batDauGio) / 1000); $('vietGio').textContent = '⏱ ' + ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2) + ' / ' + phutMuc + ':00'; $('vietGio').className = s > phutMuc * 60 ? 'qua' : ''; }, 1000); }
      dem();
    };
    $('vietLuu').onclick = function () {
      var t = $('vietO').value.trim(); if (demHan(t) < 10) { thongBao('Viết thêm đã nhé (ít nhất 10 chữ).'); return; }
      var L = doc('kht_viet', {}); L[id] = { text: t, luc: Date.now(), chu: demHan(t), de: deBai }; ghi('kht_viet', L);
      var dn = DA_NOP(); dn[v.nop] = Date.now(); ghi('kht_da_nop', dn);
      guiSheet({ thoiGian: new Date().toISOString(), khoa: 'luyen-viet', trang: id, tieuDe: 'Luyện viết · Ngày ' + d.so, loai: 'luyen-viet', duLieu: { lesson: 'Ngày ' + d.so + ' · ' + v.ten, note: deBai + '\n---\n' + t } });
      kiemTraXong(d);
      $('vietTb').textContent = '✅ Đã lưu (' + demHan(t) + ' chữ) – trạm viết đã được tick.';
      thongBao('✅ Đã lưu bài viết');
    };
    $('vietChep').onclick = function () {
      var t = $('vietO').value.trim(); if (!t) { thongBao('Chưa có gì để chép.'); return; }
      var p = 'Bạn là giáo viên tiếng Trung. Hãy sửa đoạn văn HSK ' + cap + ' của tôi: liệt kê từng lỗi (sai → đúng, giải thích ngắn bằng tiếng Việt), rồi viết lại bản đã sửa, cuối cùng chấm điểm /100 theo tiêu chí HSK (nội dung, ngữ pháp, từ vựng, mạch lạc).\n\nĐề: ' + deBai + '\n\nBài của tôi:\n' + t;
      (navigator.clipboard ? navigator.clipboard.writeText(p) : Promise.reject()).then(function () { thongBao('📋 Đã chép – dán vào Claude để được sửa'); }, function () { thongBao('Không chép được – hãy bôi đen và chép tay'); });
    };
    if (w.loai === 'np') return ve();
    var nguon = w.loai === 'de'
      ? (function () { var c5 = LT.cap.filter(function (c) { return c.cap === 5; })[0]; if (!c5) return null; var b = c5.bai[bamSo(id) % c5.bai.length]; return { khoa: c5.sgk, duongDan: b.duongDan }; })()
      : { khoa: w.khoa, duongDan: w.duongDan };
    if (!nguon) return ve();
    taiBai(nguon.khoa, nguon.duongDan).then(function (L) {
      if (!$('vietDe')) return;
      tu = L ? chon5(L.vocab, bamSo(id)) : [];
      np = L && w.loai === 'bai' ? (L.grammar || []).map(function (g) { return String(g.zh || '').replace(/<[^>]+>/g, '').trim(); }).filter(function (x) { return x && x.length <= 14; }).slice(0, 3) : [];
      ve();
    });
  }

  // ---------- 🎙️ Luyện nói có ghi âm – #/noi/<id trạm> ----------
  //  Đọc đuổi (nghe audio gốc từng câu → ghi âm giọng mình → so) · Học thuộc (che chữ Hán) · Tự thuật / HSKK (ghi âm cả bài, lưu, gửi Drive)
  //  Bản ghi lưu trong trình duyệt (IndexedDB "kht" → "ghi_am"); bấm "Gửi lên Google Drive" để có bản trên Drive (qua Apps Script).
  var IDB = null;
  function moIdb() {
    if (IDB) return IDB;
    return (IDB = new Promise(function (ok, loi) {
      var r = indexedDB.open('kht', 1);
      r.onupgradeneeded = function () { r.result.createObjectStore('ghi_am'); };
      r.onsuccess = function () { ok(r.result); }; r.onerror = function () { loi(r.error); };
    }));
  }
  function idb(cach, khoa, gt) {
    return moIdb().then(function (db) { return new Promise(function (ok, loi) {
      var tx = db.transaction('ghi_am', cach === 'lay' ? 'readonly' : 'readwrite'), st = tx.objectStore('ghi_am');
      var rq = cach === 'lay' ? st.get(khoa) : st.put(gt, khoa);
      rq.onsuccess = function () { ok(rq.result); }; rq.onerror = function () { loi(rq.error); };
    }); });
  }
  // Máy ghi âm: bat() → promise; dung() → promise<Blob>
  function mayGhi() {
    var rec = null, manh = [], luong = null;
    return {
      bat: function () {
        return navigator.mediaDevices.getUserMedia({ audio: true }).then(function (s) {
          luong = s; manh = [];
          rec = new MediaRecorder(s); rec.ondataavailable = function (e) { if (e.data.size) manh.push(e.data); }; rec.start();
        });
      },
      dung: function () {
        return new Promise(function (ok) {
          if (!rec) return ok(null);
          rec.onstop = function () { luong.getTracks().forEach(function (t) { t.stop(); }); ok(new Blob(manh, { type: rec.mimeType || 'audio/webm' })); rec = null; };
          rec.stop();
        });
      },
      dang: function () { return !!rec; }
    };
  }
  var giayChu = function (s) { s = Math.round(s); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); };

  // So câu gõ với câu gốc (theo chuỗi con chung dài nhất): tô đỏ chữ sai / thiếu, điểm %
  function soSanhCau(goc, go) {
    var la = function (ch) { return /[\u3400-\u9fff0-9a-zA-Z]/.test(ch); };
    var A = String(goc).split('').filter(la), B = String(go).split('').filter(la), n = A.length, m = B.length, T = [];
    for (var i = 0; i <= n; i++) { T.push([]); for (var j = 0; j <= m; j++) T[i].push(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) T[i][j] = A[i] === B[j] ? T[i + 1][j + 1] + 1 : Math.max(T[i + 1][j], T[i][j + 1]);
    var dung = []; i = 0; j = 0;
    while (i < n && j < m) { if (A[i] === B[j]) { dung[i] = 1; i++; j++; } else if (T[i + 1][j] >= T[i][j + 1]) i++; else j++; }
    var k = 0, html = String(goc).split('').map(function (ch) { if (!la(ch)) return esc(ch); var ok = dung[k++]; return ok ? esc(ch) : '<em class="sai">' + esc(ch) + '</em>'; }).join('');
    var khop = T[0][0], pt = n + m ? Math.round(2 * khop / (n + m) * 100) : 0;
    return { pt: pt, html: html };
  }  function veNoi(id) {
    var v = null, d = null;
    var tt = timTram(id); if (tt) { v = tt.v; d = tt.d; }
    if (!v || !v.noi) { $('nd').innerHTML = '<p class="trong">Không tìm thấy bài luyện nói này. <a href="#/lo-trinh">Về lộ trình</a></p>'; return; }
    var n = v.noi, che = n.che;
    duong([['Lộ trình', '#/lo-trinh'], ['Màn ' + d.so, '#/ngay/' + d.so], ['Luyện nói']]);
    document.title = 'Luyện nói · Kiến Học Tập';
    var TAB = che === 'chep' ? [['chep', '🎧 Nghe chép chính tả']] : che === 'nguoc' ? [['nguoc', '🔄 Dịch ngược']]
      : che === 'hskk' ? [['nhac', '🎧 Nghe & nhắc lại'], ['noi', '🗣️ Nói 2 phút']]
      : che === 'tuthuat' ? [['noi', '🗣️ Tự thuật'], ['duoi', '🎧 Đọc đuổi']]
      : che === 'tomtat' ? [['duoi', '🎧 Đọc đuổi'], ['noi', '🗣️ Tóm tắt & tự thuật']]
      : [['duoi', '🎧 Đọc đuổi'], ['thuoc', '🙈 Học thuộc'], ['noi', '🗣️ Tự thuật']];
    var tab = TAB[0][0], phan = 0, hienPy = true, hienVi = false, L = null, goc = '';
    // Nghe chép / dịch ngược: kết quả lưu ở kht_cc[id] = { "<phần>:<câu>": {pt, html, go} }; làm ≥ 5 câu = xong phần tùy chọn
    var KQ_CC = (doc('kht_cc', {}) || {})[id] || {};
    var luuCC = function () {
      var all = doc('kht_cc', {}) || {}; all[id] = KQ_CC; ghi('kht_cc', all);
      if (Object.keys(KQ_CC).length >= 5 && v.nop) { var dn = DA_NOP(); if (!dn[v.nop]) { dn[v.nop] = Date.now(); ghi('kht_da_nop', dn); thongBao('⭐ Xong phần tùy chọn – đã cộng XP'); } }
    };
    var diemCC = function () {
      var ks = Object.keys(KQ_CC); if (!ks.length) return 'Làm ít nhất 5 câu để hoàn thành phần tùy chọn này.';
      var tb = Math.round(ks.reduce(function (a, k) { return a + KQ_CC[k].pt; }, 0) / ks.length);
      return 'Đã làm <b>' + ks.length + '</b> câu · trung bình <b>' + tb + '%</b>' + (ks.length >= 5 ? ' · ✅ đã hoàn thành' : ' · còn ' + (5 - ks.length) + ' câu nữa để hoàn thành');
    };
    $('nd').innerHTML = '<section class="noi-trang"><div class="noi-dau"><span class="noi-ic">🎙️</span><div><small>MÀN ' + d.so + ' · ' + esc(moTaNgay(d)) + '</small><h1>' + esc(v.ten) + '</h1></div>' +
      '<a class="nut phu nho" href="/kien-hoc-hanyu/khoa/quay-la-noi/" style="margin-left:auto;white-space:nowrap">🎙️ Quay là nói (HSKK) →</a></div>' +
      '<div class="noi-tab" id="noiTab"></div><div id="noiNd"><p class="trong">Đang tải bài khóa…</p></div></section>';
    var amThanh = null, henDung = null;
    function dungAm() { if (amThanh) { amThanh.pause(); } clearInterval(henDung); }
    window.addEventListener('hashchange', dungAm, { once: true });
    function phat(file, t0, t1, nut) {
      if (!file) { thongBao('Bài khóa này chưa có file audio.'); return; }
      dungAm();
      if (!amThanh || amThanh.dataset.f !== file) { amThanh = new Audio(goc + file); amThanh.dataset.f = file; }
      [].forEach.call(document.querySelectorAll('.dang-phat'), function (b) { b.classList.remove('dang-phat'); });
      if (nut) nut.classList.add('dang-phat');
      var batDau = function () { amThanh.currentTime = t0 || 0; var p = amThanh.play(); if (p && p.catch) p.catch(function () { if (nut) nut.classList.remove('dang-phat'); }); };
      if (amThanh.readyState >= 1) batDau(); else amThanh.addEventListener('loadedmetadata', batDau, { once: true });
      if (t1) henDung = setInterval(function () { if (amThanh.currentTime >= t1) { amThanh.pause(); clearInterval(henDung); if (nut) nut.classList.remove('dang-phat'); } }, 80);
    }
    var cauPhan = function () { return ((L.lesson || {}).sentences || []).filter(function (s) { return (s.part || 0) === phan; }); };
    var fileCua = function () { var p = ((L.lesson || {}).parts || [])[phan] || {}, ds = ((L.meta || {}).audio || {}).texts || []; return ds[p.audio || 0] || ds[0] || ''; };
    var ghiCau = {}, mayCau = null;

    function ve() {
      $('noiTab').innerHTML = TAB.map(function (t) { return '<button class="' + (t[0] === tab ? 'on' : '') + '" data-tab="' + t[0] + '">' + t[1] + '</button>'; }).join('');
      [].forEach.call($('noiTab').querySelectorAll('[data-tab]'), function (b) { b.onclick = function () { tab = b.dataset.tab; ve(); }; });
      var parts = (L.lesson || {}).parts || [];
      var chonPhan = parts.length > 1 ? '<div class="noi-phan">' + parts.map(function (p, i) { return '<button class="' + (i === phan ? 'on' : '') + '" data-phan="' + i + '">' + esc(p.title_vi || p.title_zh || 'Bài khóa ' + (i + 1)) + '</button>'; }).join('') + '</div>' : '';
      var p = parts[phan] || {}, cs = cauPhan(), html = chonPhan;
      if (tab === 'duoi' || tab === 'nhac') {
        var an = tab === 'nhac';
        html += '<p class="noi-goi">' + (an ? 'Nghe từng câu (chữ đã che) → bấm 🎙️ nhắc lại → ▶ nghe lại giọng mình. Bấm 👁 nếu cần xem chữ.' : 'Nghe câu gốc → bấm 🎙️ đọc đuổi theo → ▶ nghe lại giọng mình, so với bản gốc. Mỗi câu 3–5 lượt.') + '</p>' +
          '<div class="noi-cong"><label><input type="checkbox" id="nPy"' + (hienPy ? ' checked' : '') + '> Pinyin</label><label><input type="checkbox" id="nVi"' + (hienVi ? ' checked' : '') + '> Dịch</label><button class="nut phu nho" id="nCa">▶ Nghe cả đoạn</button></div>' +
          '<ol class="noi-cau">' + cs.map(function (c, i) {
            return '<li class="' + (an ? 'an' : '') + '"><button class="nc-nghe" data-i="' + i + '" title="Nghe câu gốc">🔊</button><div class="nc-chu">' + (c.sp ? '<small class="sp">' + esc(c.sp) + '</small>' : '') +
              '<span class="zh">' + esc(c.zh) + '</span>' + (hienPy ? '<small class="py">' + esc(c.py || '') + '</small>' : '') + (hienVi ? '<small class="vi">' + esc(c.vi || '') + '</small>' : '') + '</div>' +
              (an ? '<button class="nc-mo" data-mo="' + i + '" title="Xem chữ">👁</button>' : '') +
              '<button class="nc-ghi' + (mayCau && mayCau.i === i ? ' dang' : '') + '" data-ghi="' + i + '" title="Ghi âm câu này">' + (mayCau && mayCau.i === i ? '⏹' : '🎙️') + '</button>' +
              '<button class="nc-minh" data-minh="' + i + '" title="Nghe lại giọng mình"' + (ghiCau[phan + ':' + i] ? '' : ' disabled') + '>▶</button></li>';
          }).join('') + '</ol>';
      } else if (tab === 'chep' || tab === 'nguoc') {
        var nghe = tab === 'chep';
        html += '<p class="noi-goi">' + (nghe ? 'Bấm 🔊 nghe câu (nghe lại bao nhiêu lần cũng được) → gõ lại bằng chữ Hán → Kiểm tra. Chữ đỏ là chữ sai hoặc thiếu.' : 'Nhìn câu tiếng Việt → gõ lại câu tiếng Trung của bài khóa → Kiểm tra. Chữ đỏ là chỗ khác với câu gốc.') + '</p>' +
          '<div class="noi-diem" id="ccDiem">' + diemCC() + '</div><ol class="noi-cau cc">' + cs.map(function (c, i) {
            var k = phan + ':' + i, kq = KQ_CC[k];
            return '<li>' + (nghe ? '<button class="nc-nghe" data-i="' + i + '" title="Nghe câu">🔊</button>' : '') + '<div class="nc-chu">' + (nghe ? '' : '<span class="vi-to">' + esc(c.vi || '') + '</span>') +
              '<div class="cc-go"><input class="zh" data-cc="' + i + '" autocomplete="off" placeholder="Gõ chữ Hán…"' + (kq ? ' value="' + esc(kq.go) + '" disabled' : '') + '><button class="nut nho" data-kt="' + i + '"' + (kq ? ' disabled' : '') + '>Kiểm tra</button></div>' +
              (kq ? '<div class="cc-kq ' + (kq.pt >= 100 ? 'dung' : '') + '"><b>' + kq.pt + '%</b> <span class="zh">' + kq.html + '</span><small class="py">' + esc(c.py || '') + '</small>' + (nghe ? '<small class="vi">' + esc(c.vi || '') + '</small>' : '') + '</div>' : '') + '</div></li>';
          }).join('') + '</ol>';
      } else if (tab === 'thuoc') {
        var doan = {}; cs.forEach(function (c) { (doan[c.para || 0] = doan[c.para || 0] || []).push(c); });
        html += '<p class="noi-goi">Nhìn tiếng Việt, nói lại bằng tiếng Trung từng đoạn. Bấm vào đoạn để xem chữ Hán đối chiếu. Thuộc rồi thì sang "Tự thuật".</p>' +
          Object.keys(doan).map(function (k, j) {
            return '<div class="noi-doan" data-doan="' + j + '"><b>Đoạn ' + (j + 1) + '</b><p class="vi">' + doan[k].map(function (c) { return esc(c.vi || ''); }).join(' ') + '</p><p class="zh an">' + doan[k].map(function (c) { return esc(c.zh); }).join('') + '</p><small>👆 Bấm để hiện / ẩn chữ Hán</small></div>';
          }).join('');
      } else {
        var tu = chon5(L.vocab, bamSo(id)).map(function (w) { return w.zh; });
        var goiY = che === 'hskk' ? 'Nói khoảng 2 phút: kể lại câu chuyện trong bài, hoặc nói về trải nghiệm của chính bạn liên quan tới chủ đề này.'
          : che === 'tomtat' ? 'Tóm tắt ý chính từng đoạn rồi kể lại cả bài bằng lời của bạn (1,5–3 phút).'
          : 'Không nhìn chữ, kể lại bài khóa bằng lời của bạn (1–2 phút). Quên thì quay lại "Học thuộc".';
        html += '<div class="noi-de"><b>' + (che === 'hskk' ? '🎤 Đề nói' : '🗣️ Yêu cầu') + '</b><p>' + goiY + '</p>' +
          (p.scene_vi || p.title_zh ? '<p class="nho">Chủ đề: <span class="zh">' + esc(p.title_zh || '') + '</span> ' + esc(p.scene_vi || '') + '</p>' : '') +
          (tu.length ? '<div class="noi-tu">Nên dùng: ' + tu.map(function (z) { return '<span class="zh">' + esc(z) + '</span>'; }).join('') + '</div>' : '') + '</div>' +
          '<div class="may-ghi" id="mayGhi"><button class="ghi-to" id="ghiTo"><span>🎙️</span></button><div class="ghi-tt"><b id="ghiGio">0:00</b><small id="ghiNhan">Bấm để bắt đầu ghi âm</small></div></div>' +
          '<div id="banGhi"></div>';
      }
      $('noiNd').innerHTML = html;
      gan();
    }
    function gan() {
      [].forEach.call($('noiNd').querySelectorAll('[data-phan]'), function (b) { b.onclick = function () { phan = +b.dataset.phan; ve(); }; });
      var cs = cauPhan(), file = fileCua();
      if ($('nPy')) $('nPy').onchange = function () { hienPy = this.checked; ve(); };
      if ($('nVi')) $('nVi').onchange = function () { hienVi = this.checked; ve(); };
      if ($('nCa')) $('nCa').onclick = function () { var c0 = cs[0], c1 = cs[cs.length - 1]; phat(file, c0 && c0.t ? c0.t[0] : 0, c1 && c1.t ? c1.t[1] : 0, this); };
      [].forEach.call($('noiNd').querySelectorAll('[data-i]'), function (b) { b.onclick = function () { var c = cs[+b.dataset.i]; phat(file, c.t ? c.t[0] : 0, c.t ? c.t[1] : 0, b); }; });
      [].forEach.call($('noiNd').querySelectorAll('[data-mo]'), function (b) { b.onclick = function () { b.closest('li').classList.toggle('an'); }; });
      [].forEach.call($('noiNd').querySelectorAll('[data-doan]'), function (b) { b.onclick = function () { b.querySelector('.zh').classList.toggle('an'); }; });
      [].forEach.call($('noiNd').querySelectorAll('[data-ghi]'), function (b) {
        b.onclick = function () {
          var i = +b.dataset.ghi;
          if (mayCau && mayCau.i === i) { mayCau.may.dung().then(function (blob) { ghiCau[phan + ':' + i] = blob; mayCau = null; ve(); new Audio(URL.createObjectURL(blob)).play(); }); return; }
          if (mayCau) return thongBao('Đang ghi câu khác – bấm ⏹ trước đã.');
          var m = mayGhi(); m.bat().then(function () { mayCau = { i: i, may: m }; ve(); }, function () { thongBao('Không mở được micro – hãy cho phép trình duyệt dùng micro.'); });
        };
      });
      [].forEach.call($('noiNd').querySelectorAll('[data-minh]'), function (b) { b.onclick = function () { var bl = ghiCau[phan + ':' + b.dataset.minh]; if (bl) new Audio(URL.createObjectURL(bl)).play(); }; });
      if ($('ghiTo')) ganMayTo();
      [].forEach.call($('noiNd').querySelectorAll('[data-kt]'), function (b) {
        var i = +b.dataset.kt, o = $('noiNd').querySelector('[data-cc="' + i + '"]');
        var kt = function () { if (!o.value.trim()) return; var kq = soSanhCau(cs[i].zh, o.value); kq.go = o.value; KQ_CC[phan + ':' + i] = kq; luuCC(); ve(); };
        b.onclick = kt; o.onkeydown = function (e) { if (e.key === 'Enter' && !e.isComposing) kt(); };
      });
    }
    function veBanGhi() {
      idb('lay', id).then(function (x) {
        if (!$('banGhi')) return;
        if (!x) { $('banGhi').innerHTML = ''; return; }
        $('banGhi').innerHTML = '<div class="ban-ghi-am"><b>💾 Bản ghi đã lưu</b><small>' + new Date(x.luc).toLocaleString('vi-VN') + ' · ' + giayChu(x.giay) + (x.gui ? ' · ☁️ đã gửi Drive' : '') + '</small><audio controls src="' + URL.createObjectURL(x.blob) + '"></audio>' +
          '<div class="bga-nut">' + (window.KHT_SHEET_URL ? '<button class="nut phu nho" id="bgaGui">☁️ Gửi lên Google Drive</button>' : '<small class="nho">Gắn Google Sheet để gửi bản ghi lên Drive.</small>') + '</div></div>';
        if ($('bgaGui')) $('bgaGui').onclick = function () {
          var nut = this; nut.disabled = true; nut.textContent = 'Đang gửi…';
          var fr = new FileReader();
          fr.onload = function () {
            guiSheet({ thoiGian: new Date().toISOString(), khoa: 'luyen-noi', trang: id, tieuDe: 'Luyện nói · Màn ' + d.so + ' · ' + v.ten, loai: 'luyen-noi',
              duLieu: { lesson: 'Màn ' + d.so + ' · ' + v.ten, note: giayChu(x.giay) + ' · ' + moTaNgay(d), recordings: [{ key: che, data: fr.result, mime: x.blob.type || 'audio/webm', ext: /mp4/.test(x.blob.type) ? 'm4a' : 'webm' }] } });
            x.gui = Date.now(); idb('luu', id, x).then(veBanGhi);
            thongBao('☁️ Đã gửi – bản ghi sẽ nằm trong thư mục Drive "Kiến Học Tập - Ghi âm"');
          };
          fr.readAsDataURL(x.blob);
        };
      });
    }
    function ganMayTo() {
      var m = null, bd = 0, hen = null, blob = null;
      veBanGhi();
      $('ghiTo').onclick = function () {
        if (m && m.dang()) {
          clearInterval(hen); var giay = (Date.now() - bd) / 1000;
          m.dung().then(function (b) {
            blob = b; $('mayGhi').classList.remove('dang');
            $('ghiNhan').innerHTML = 'Đã ghi ' + giayChu(giay) + ' · <button class="lk" id="ghiNghe">▶ Nghe</button> · <button class="lk" id="ghiLuu">💾 Lưu bản này</button> · <button class="lk" id="ghiBo">Ghi lại</button>';
            $('ghiNghe').onclick = function () { new Audio(URL.createObjectURL(blob)).play(); };
            $('ghiBo').onclick = function () { blob = null; $('ghiGio').textContent = '0:00'; $('ghiNhan').textContent = 'Bấm để bắt đầu ghi âm'; };
            $('ghiLuu').onclick = function () {
              idb('luu', id, { blob: blob, luc: Date.now(), giay: giay }).then(function () {
                var dn = DA_NOP(); dn[v.nop] = Date.now(); ghi('kht_da_nop', dn); kiemTraXong(d);
                thongBao('💾 Đã lưu bản ghi – trạm nói đã được tick'); $('ghiNhan').textContent = 'Đã lưu. Muốn ghi bản mới thì bấm micro.'; veBanGhi();
              }, function () { thongBao('Không lưu được bản ghi trên máy này.'); });
            };
          });
          return;
        }
        m = mayGhi();
        m.bat().then(function () {
          bd = Date.now(); $('mayGhi').classList.add('dang'); $('ghiNhan').textContent = 'Đang ghi… bấm lần nữa để dừng';
          hen = setInterval(function () { if (!$('ghiGio')) return clearInterval(hen); $('ghiGio').textContent = giayChu((Date.now() - bd) / 1000); }, 250);
        }, function () { thongBao('Không mở được micro – hãy cho phép trình duyệt dùng micro.'); });
      };
    }
    taiBai(n.khoa, n.duongDan).then(function (x) {
      if (!$('noiNd')) return;
      if (!x || !x.lesson) { $('noiNd').innerHTML = '<p class="trong">Không tải được bài khóa. <a href="' + esc(urlKhoa(n.khoa, n.duongDan)) + '#text">Mở bài học</a></p>'; return; }
      L = x; goc = urlKhoa(n.khoa, n.duongDan).replace(/index\.html?$/i, '').replace(/\/?$/, '/');
      ve();
    });
  }

  // ---------- 📊 Kỹ năng: XP theo nghe · nói · đọc · viết · dịch (từ trạm đã xong, theo v.kn) ----------
  var KY_NANG = [['nghe', '🎧 Nghe'], ['noi', '🗣️ Nói'], ['doc', '📖 Đọc'], ['viet', '✍️ Viết'], ['dich', '🔤 Dịch']];
  function kyNang(dsD) {
    var dn = DA_NOP(), kq = { nghe: 0, noi: 0, doc: 0, viet: 0, dich: 0 }, ds = dsD || dsNgay(), trumIds = {};
    ds.forEach(function (d) { d.viec.forEach(function (v) {
      if (v.trumTuan) trumIds[v.id] = 1;
      if (!v.kn || !tsViec(v, dn)) return;
      var xp = xpViec(v); for (var k in v.kn) if (k in kq) kq[k] += xp * v.kn[k];
    }); });
    var tt = doc('kht_trum', {}); // điểm thử thách trùm cộng thêm vào đúng kỹ năng (chỉ tính các tuần trong ds)
    Object.keys(tt).forEach(function (k) { if (!trumIds[k]) return; var x = tt[k]; if (x.nghe) kq.nghe += x.nghe.d * 3; if (x.doc) kq.doc += x.doc.d * 3; });
    if (!dsD) {
      var cc = duLieuCongCu();
      kq.noi += cc.qln.luot * 5;
      kq.viet += cc.viet.chu * 2 + cc.viet.ai * 10;
      kq.nghe += cc.so.game * 10;
    }
    for (var k in kq) kq[k] = Math.round(kq[k]);
    return kq;
  }
  function veRadar(kq, co) {
    co = co || 180;
    var c = co / 2, r = co / 2 - 34, max = Math.max(30, Math.max.apply(null, KY_NANG.map(function (x) { return kq[x[0]]; })));
    var diem = function (i, t) { var g = -Math.PI / 2 + i * 2 * Math.PI / 5; return [c + Math.cos(g) * r * t, c + Math.sin(g) * r * t]; };
    var luoi = [0.33, 0.66, 1].map(function (t) { return '<polygon points="' + KY_NANG.map(function (x, i) { return diem(i, t).join(','); }).join(' ') + '" class="rd-luoi"/>'; }).join('');
    var truc = KY_NANG.map(function (x, i) { var p = diem(i, 1); return '<line x1="' + c + '" y1="' + c + '" x2="' + p[0] + '" y2="' + p[1] + '" class="rd-truc"/>'; }).join('');
    var vung = '<polygon points="' + KY_NANG.map(function (x, i) { return diem(i, Math.max(0.06, kq[x[0]] / max)).join(','); }).join(' ') + '" class="rd-vung"/>';
    var nhan = KY_NANG.map(function (x, i) { var p = diem(i, 1.28); return '<text x="' + p[0] + '" y="' + (p[1] + 4) + '" text-anchor="middle" class="rd-chu">' + x[1].split(' ')[1] + '</text>'; }).join('');
    var yeu = KY_NANG.slice().sort(function (a, b) { return kq[a[0]] - kq[b[0]]; })[0];
    return '<svg class="radar" viewBox="0 0 ' + co + ' ' + co + '" width="' + co + '" height="' + co + '" role="img" aria-label="Biểu đồ 5 kỹ năng">' + luoi + truc + vung + nhan + '</svg>' +
      '<small class="rd-yeu">' + (max > 30 ? 'Cần luyện thêm: <b>' + yeu[1] + '</b>' : 'Làm bài để biểu đồ hiện dần') + '</small>';
  }

  // ---------- 🐉 Thử thách trùm cuối tuần · 5 kỹ năng – #/trum/<id> ----------
  function phatDoan(url, t0, t1) {
    var a = phatDoan.a; if (a) a.pause();
    if (!a || a.dataset.u !== url) { a = phatDoan.a = new Audio(url); a.dataset.u = url; }
    var bd = function () { a.currentTime = t0 || 0; var p = a.play(); if (p && p.catch) p.catch(function () {}); };
    if (a.readyState >= 1) bd(); else a.addEventListener('loadedmetadata', bd, { once: true });
    clearInterval(phatDoan.h); if (t1) phatDoan.h = setInterval(function () { if (a.currentTime >= t1) { a.pause(); clearInterval(phatDoan.h); } }, 80);
  }
  var tronDs = function (a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; };
  function veTrum(id) {
    var tt = timTram(id); if (!tt || !tt.v.trumTuan) { $('nd').innerHTML = '<p class="trong">Không tìm thấy thử thách này. <a href="#/lo-trinh">Về lộ trình</a></p>'; return; }
    var v = tt.v, d = tt.d, T = v.trumTuan, KQ = (doc('kht_trum', {}) || {})[id] || {};
    var luu = function () { var all = doc('kht_trum', {}) || {}; all[id] = KQ; ghi('kht_trum', all); };
    duong([['Lộ trình', '#/lo-trinh'], ['Màn ' + d.so, '#/ngay/' + d.so], ['Thử thách trùm']]);
    document.title = 'Thử thách trùm · Kiến Học Tập';
    var qDichT = qDich(id + ':dich', T.cap, T.g, 10, 'mix'), dn = DA_NOP();
    var PHAN = [['nghe', '🎧', 'Nghe 10 câu', 'Nghe câu trong bài khóa của tuần, chọn nghĩa đúng'], ['doc', '📖', 'Đọc hiểu', 'Đọc một đoạn bài khóa, trả lời câu hỏi'],
      ['dich', '🔤', 'Dịch 10 câu', 'Hai chiều, chủ điểm ngữ pháp của tuần'], ['viet', '✍️', 'Viết 1 đoạn', 'Gõ máy, dùng 5 từ của tuần'], ['noi', '🗣️', 'Nói 1 phút', 'Ghi âm, kể về một bài khóa trong tuần']];
    var xongPhan = function (k) { return k === 'dich' ? !!dn['luyen-dich/' + qDichT] : !!KQ[k]; };
    var Ls = [];
    function nen() {
      var xong = PHAN.filter(function (p) { return xongPhan(p[0]); }).length;
      $('nd').innerHTML = '<section class="trum-trang"><div class="trum-dau"><span class="trum-ic">🐉</span><div><small>MÀN ' + d.so + ' · ÔN TỔNG TUẦN ' + T.tuan + '</small><h1>Thử thách trùm · 5 kỹ năng</h1><p>Hạ đủ 5 phần để hạ trùm. Điểm từng kỹ năng ghi vào báo cáo tuần.</p></div>' +
        '<div class="vong" style="--v:' + xong * 20 + '"><b>' + xong + '<small>/5</small></b><em>phần</em></div></div>' +
        '<div class="trum-luoi">' + PHAN.map(function (p) {
          var x = xongPhan(p[0]), kq = KQ[p[0]];
          var ghiChu = !x ? '' : p[0] === 'nghe' || p[0] === 'doc' ? kq.d + '/' + kq.t + ' đúng' : p[0] === 'viet' ? kq.chu + ' chữ' : p[0] === 'noi' ? giayChu(kq.giay) : 'đã làm';
          return '<div class="trum-o' + (x ? ' xong' : '') + '"><span class="to-ic">' + p[1] + '</span><b>' + p[2] + '</b><small>' + p[3] + '</small>' +
            (x ? '<span class="to-kq">✅ ' + ghiChu + '</span>' : '') +
            (p[0] === 'dich' ? '<a class="nut nho' + (x ? ' phu' : '') + '" href="/kien-hoc-hanyu/khoa/luyen-dich/' + qDichT + '">' + (x ? 'Làm lại' : 'Làm →') + '</a>' : '<button class="nut nho' + (x ? ' phu' : '') + '" data-phan="' + p[0] + '">' + (x ? 'Làm lại' : 'Làm →') + '</button>') + '</div>';
        }).join('') + '</div><div id="trumNd"></div></section>';
      [].forEach.call($('nd').querySelectorAll('[data-phan]'), function (b) { b.onclick = function () { mo(b.dataset.phan); }; });
      if (xong === 5 && !dn['trum/' + id]) {
        dn['trum/' + id] = Date.now(); ghi('kht_da_nop', dn);
        var pt = function (k) { return KQ[k] && KQ[k].t ? Math.round(KQ[k].d / KQ[k].t * 100) + '%' : ''; };
        guiSheet({ thoiGian: new Date().toISOString(), khoa: 'lo-trinh', trang: 'trum-' + T.tuan, tieuDe: 'Thử thách trùm tuần ' + T.tuan, loai: 'trum',
          duLieu: { lesson: 'Tuần ' + T.tuan, note: 'Nghe ' + pt('nghe') + ' · Đọc ' + pt('doc') + ' · Viết ' + (KQ.viet ? KQ.viet.chu + ' chữ' : '') + ' · Nói ' + (KQ.noi ? giayChu(KQ.noi.giay) : '') + ' · Dịch: đã làm' + (KQ.viet ? '\n---\n' + KQ.viet.text : '') } });
        kiemTraXong(d);
      }
    }
    function cauCua(L) { return ((L && L.lesson || {}).sentences || []).filter(function (s) { return s.zh && s.vi; }); }
    function urlAm(x, L, part) { var ds = ((L.meta || {}).audio || {}).texts || [], p = ((L.lesson || {}).parts || [])[part || 0] || {}; return urlKhoa(x.khoa, x.duongDan).replace(/index\.html?$/i, '').replace(/\/?$/, '/') + (ds[p.audio || 0] || ds[0] || ''); }
    function mo(k) {
      var nd = $('trumNd'); nd.scrollIntoView({ behavior: 'smooth', block: 'start' });
      if (k === 'nghe') {
        var pool = []; Ls.forEach(function (L, j) { cauCua(L).forEach(function (s) { if (s.t) pool.push({ s: s, x: T.bai[j], L: L }); }); });
        var cau = tronDs(pool).slice(0, 10); if (cau.length < 3) { nd.innerHTML = '<p class="trong">Bài khóa của tuần chưa có audio theo câu.</p>'; return; }
        var i = 0, dung = 0;
        var ve1 = function () {
          if (i >= cau.length) { KQ.nghe = { d: dung, t: cau.length, luc: Date.now() }; luu(); nen(); return; }
          var c = cau[i], sai = tronDs(pool.filter(function (p) { return p.s.vi !== c.s.vi; })).slice(0, 3).map(function (p) { return p.s.vi; }), lc = tronDs([c.s.vi].concat(sai));
          nd.innerHTML = '<div class="trum-lam"><div class="tl-dau"><b>🎧 Nghe · câu ' + (i + 1) + '/' + cau.length + '</b><span>✅ ' + dung + '</span></div><button class="ghi-to nho" id="tlPhat">🔊</button><p class="nho">Bấm để nghe (nghe lại thoải mái), rồi chọn nghĩa đúng.</p>' +
            '<div class="tl-chon">' + lc.map(function (t, j) { return '<button data-c="' + j + '">' + esc(t) + '</button>'; }).join('') + '</div><div id="tlGiai"></div></div>';
          var phat = function () { phatDoan(urlAm(c.x, c.L, c.s.part), c.s.t[0], c.s.t[1]); }; $('tlPhat').onclick = phat; phat();
          [].forEach.call(nd.querySelectorAll('[data-c]'), function (b) { b.onclick = function () {
            var dg = lc[+b.dataset.c] === c.s.vi; if (dg) dung++;
            [].forEach.call(nd.querySelectorAll('[data-c]'), function (x) { x.disabled = true; if (lc[+x.dataset.c] === c.s.vi) x.classList.add('dung'); else if (x === b) x.classList.add('sai'); });
            $('tlGiai').innerHTML = '<p class="zh">' + esc(c.s.zh) + '</p>'; setTimeout(function () { i++; ve1(); }, dg ? 1200 : 2600);
          }; });
        };
        ve1();
      } else if (k === 'doc') {
        var nguon = null; Ls.some(function (L) { return ((L && L.lesson || {}).parts || []).some(function (p, pi) { if (p.listen && p.listen.length) { nguon = { L: L, p: p, pi: pi }; return true; } }); });
        var hoi = [];
        if (nguon) {
          var van = cauCua(nguon.L).filter(function (s) { return (s.part || 0) === nguon.pi; }).map(function (s) { return (s.sp ? s.sp + '：' : '') + s.zh; }).join('\n');
          hoi = nguon.p.listen.map(function (q) { return { q: q.q, chon: q.opts, dung: (q.opts || []).findIndex(function (o) { return o.trim().indexOf(q.a) === 0; }) }; }).filter(function (q) { return q.dung >= 0; });
          if (hoi.length) nd.innerHTML = '<div class="trum-lam"><div class="tl-dau"><b>📖 Đọc hiểu</b></div><div class="tl-van zh">' + esc(van).replace(/\n/g, '<br>') + '</div><div id="tlHoi"></div></div>';
        }
        if (!hoi.length) {
          var tatCau = [].concat.apply([], Ls.map(cauCua)), cs = tronDs(tatCau).slice(0, 6);
          hoi = cs.map(function (s) { var sai = tronDs(tatCau.filter(function (x) { return x.vi !== s.vi; })).slice(0, 3).map(function (x) { return x.vi; }), lc = tronDs([s.vi].concat(sai)); return { q: s.zh, chon: lc, dung: lc.indexOf(s.vi), zh: 1 }; });
          nd.innerHTML = '<div class="trum-lam"><div class="tl-dau"><b>📖 Đọc hiểu · đọc câu, chọn nghĩa đúng</b></div><div id="tlHoi"></div></div>';
        }
        if (!hoi.length) { nd.innerHTML = '<p class="trong">Chưa có dữ liệu đọc hiểu cho tuần này.</p>'; return; }
        var tl = {}, veHoi = function () {
          $('tlHoi').innerHTML = hoi.map(function (q, qi) { return '<div class="tl-q"><b class="zh">' + (qi + 1) + '. ' + esc(q.q) + '</b><div class="tl-chon">' + q.chon.map(function (o, oi) { return '<button data-q="' + qi + '" data-o="' + oi + '" class="' + (tl[qi] === oi ? 'chon' : '') + '">' + esc(o) + '</button>'; }).join('') + '</div></div>'; }).join('') +
            '<button class="nut" id="tlNop"' + (Object.keys(tl).length < hoi.length ? ' disabled' : '') + '>Nộp bài đọc</button>';
          [].forEach.call($('tlHoi').querySelectorAll('[data-q]'), function (b) { b.onclick = function () { tl[+b.dataset.q] = +b.dataset.o; veHoi(); }; });
          $('tlNop').onclick = function () { var dg = hoi.filter(function (q, qi) { return tl[qi] === q.dung; }).length; KQ.doc = { d: dg, t: hoi.length, luc: Date.now() }; luu(); thongBao('📖 Đọc hiểu: ' + dg + '/' + hoi.length); nen(); };
        };
        veHoi();
      } else if (k === 'viet') {
        var tu = []; Ls.forEach(function (L, j) { if (L) tu = tu.concat(chon5(L.vocab, bamSo(id + j)).slice(0, 2)); });
        tu = tu.slice(0, 5); var muc = T.cap <= 3 ? 60 : T.cap === 4 ? 80 : 90;
        nd.innerHTML = '<div class="trum-lam"><div class="tl-dau"><b>✍️ Viết 1 đoạn (' + muc + '+ chữ)</b></div><p>Viết về một chủ đề trong tuần (hoặc về bạn), dùng các từ: ' + tu.map(function (w) { return '<span class="zh viet-chip-nho">' + esc(w.zh) + '</span>'; }).join(' ') + '</p>' +
          '<textarea id="tlViet" class="viet-o zh" rows="7" placeholder="Gõ bằng bộ gõ pinyin…">' + esc(KQ.viet ? KQ.viet.text : '') + '</textarea><div class="viet-cc"><span id="tlDem">0 chữ</span></div><button class="nut" id="tlLuuViet">💾 Lưu đoạn văn</button></div>';
        var dem = function () { var n = demHan($('tlViet').value); $('tlDem').textContent = n + ' / ' + muc + ' chữ'; $('tlDem').className = n >= muc ? 'du' : ''; };
        $('tlViet').oninput = dem; dem();
        $('tlLuuViet').onclick = function () { var t = $('tlViet').value.trim(), n = demHan(t); if (n < muc) return thongBao('Viết thêm đã nhé: cần ít nhất ' + muc + ' chữ.'); KQ.viet = { chu: n, text: t, luc: Date.now() }; luu(); thongBao('✍️ Đã lưu đoạn văn'); nen(); };
      } else if (k === 'noi') {
        var b0 = T.bai[Math.floor(Math.random() * T.bai.length)] || {};
        nd.innerHTML = '<div class="trum-lam"><div class="tl-dau"><b>🗣️ Nói 1 phút</b></div><p>Kể lại bài khóa bài ' + (b0.so || '') + ' của tuần, hoặc nói về trải nghiệm của bạn với chủ đề đó. Cố nói liền ít nhất 1 phút.</p>' +
          '<div class="may-ghi" id="tlMay"><button class="ghi-to" id="tlGhi"><span>🎙️</span></button><div class="ghi-tt"><b id="tlGio">0:00</b><small id="tlNhan">Bấm để bắt đầu ghi âm</small></div></div></div>';
        var m = null, bd = 0, hen = null;
        $('tlGhi').onclick = function () {
          if (m && m.dang()) {
            clearInterval(hen); var giay = (Date.now() - bd) / 1000;
            m.dung().then(function (blob) {
              $('tlMay').classList.remove('dang');
              if (giay < 40) { $('tlNhan').textContent = 'Mới ' + giayChu(giay) + ' – cố nói ít nhất 40 giây nhé. Bấm micro để ghi lại.'; return; }
              idb('luu', id + ':noi', { blob: blob, luc: Date.now(), giay: giay }).catch(function () {});
              KQ.noi = { giay: Math.round(giay), luc: Date.now() }; luu(); thongBao('🗣️ Đã lưu bài nói ' + giayChu(giay)); nen();
            });
            return;
          }
          m = mayGhi(); m.bat().then(function () { bd = Date.now(); $('tlMay').classList.add('dang'); $('tlNhan').textContent = 'Đang ghi… bấm lần nữa để dừng'; hen = setInterval(function () { if (!$('tlGio')) return clearInterval(hen); $('tlGio').textContent = giayChu((Date.now() - bd) / 1000); }, 250); },
            function () { thongBao('Không mở được micro – hãy cho phép trình duyệt dùng micro.'); });
        };
      }
    }
    $('nd').innerHTML = '<p class="trong">Đang chuẩn bị thử thách…</p>';
    Promise.all(T.bai.map(function (x) { return taiBai(x.khoa, x.duongDan); })).then(function (r) { Ls = r; nen(); });
  }

  // ---------- 📊 Báo cáo tuần – #/bao-cao/<tuần> ----------
  function veBaoCao(tuan) {
    var ds = dsNgay(), cuoi = ds.filter(function (d) { return d.tuan === tuan; })[0];
    if (!cuoi) { $('nd').innerHTML = '<p class="trong">Chưa có tuần ' + tuan + '.</p>'; return; }
    var truoc = ds.filter(function (d) { return d.tuan === tuan - 1; })[0], tu = truoc ? truoc.so : 0;
    var coSau = ds.some(function (d) { return d.tuan === tuan + 1; });
    var tuanD = ds.slice(tu, cuoi.so), dn = DA_NOP();
    duong([['Lộ trình', '#/lo-trinh'], ['Báo cáo tuần ' + tuan]]);
    document.title = 'Báo cáo tuần ' + tuan + ' · Kiến Học Tập';
    var xongD = tuanD.filter(function (d) { return ngayXong(d, dn); }), sao = tuanD.reduce(function (a, d) { return a + saoNgay(d, dn); }, 0);
    var phut = 0, xp = 0; tuanD.forEach(function (d) { d.viec.forEach(function (v) { if (tsViec(v, dn)) { phut += v.phut || 0; xp += xpViec(v); } }); });
    var kn = kyNang(tuanD), trumId = (cuoi.viec.filter(function (v) { return v.trumTuan; })[0] || {}).id, tr = (doc('kht_trum', {}) || {})[trumId] || {};
    var mini = (doc('kht_ot_mini', {}) || {})['w' + tuan], yeu = doc('kht_ot_yeu', {}) || {};
    var topYeu = Object.keys(yeu).map(function (k) { return { k: k, s: yeu[k].s || 0, d: yeu[k].d || 0 }; }).filter(function (x) { return x.s >= 2; }).sort(function (a, b) { return (b.s - b.d / 2) - (a.s - a.d / 2); }).slice(0, 5);
    var tenNpK = function (k) { var b = (DM.BAI['ngu-phap'] || []).filter(function (x) { return String(x.duongDan).split('/').pop() === k + '.html'; })[0]; return b ? loiNp(b.ten) : k; };
    var S = window.KHT_SRS, pt = function (x) { return x && x.t ? Math.round(x.d / x.t * 100) + '%' : '–'; };
    var dong = [['🗺️ Màn đã vượt', xongD.length + ' / ' + tuanD.length], ['⭐ Sao', sao + ' / ' + tuanD.length * 3], ['✨ XP', xp], ['⏱ Thời gian (ước)', Math.floor(phut / 60) + ' giờ ' + phut % 60 + ' phút'],
      ['🧠 Từ trong lịch ôn', S ? S.tong() + ' từ · thuộc ' + S.thuoc() + ' · đến hạn ' + S.denHan().length : '–'],
      ['🐉 Thử thách trùm', 'Nghe ' + pt(tr.nghe) + ' · Đọc ' + pt(tr.doc) + ' · Viết ' + (tr.viet ? tr.viet.chu + ' chữ' : '–') + ' · Nói ' + (tr.noi ? giayChu(tr.noi.giay) : '–')],
      ['📝 Mini test', mini ? mini.dung + '/' + mini.tong + ' (' + Math.round(mini.dung / mini.tong * 100) + '%)' : '–']];
    $('nd').innerHTML = '<section class="bao-cao"><div class="bc-dau"><span>📊</span><div><small>BÁO CÁO TUẦN</small><h1>Tuần ' + tuan + ' · màn ' + (tu + 1) + '–' + cuoi.so + '</h1></div>' +
      '<div class="bc-nav">' + (tuan > 1 ? '<a href="#/bao-cao/' + (tuan - 1) + '" title="Tuần trước">‹</a>' : '') + (coSau ? '<a href="#/bao-cao/' + (tuan + 1) + '" title="Tuần sau">›</a>' : '') + '</div></div>' +
      '<div class="bc-luoi"><div class="bc-so">' + dong.map(function (x) { return '<div><span>' + x[0] + '</span><b>' + esc(String(x[1])) + '</b></div>'; }).join('') + '</div>' +
      '<div class="bc-radar"><b>Kỹ năng tuần này</b>' + veRadar(kn, 200) + '<div class="bc-kn">' + KY_NANG.map(function (x) { return '<span>' + x[1] + ' <b>' + kn[x[0]] + '</b></span>'; }).join('') + '</div></div></div>' +
      '<div class="bc-yeu"><b>📉 Chủ điểm hay sai</b>' + (topYeu.length ? '<ol>' + topYeu.map(function (x) { return '<li><span class="zh">' + esc(tenNpK(x.k)) + '</span> <small>sai ' + x.s + ' · đúng ' + x.d + '</small></li>'; }).join('') + '</ol>' : '<p class="nho">Chưa đủ dữ liệu.</p>') + '</div>' +
      '<p class="nho" id="bcGui"></p></section>';
    ST.baoCao = ST.baoCao || {};
    var hnBc = ngayHienTai();
    if (hnBc && cuoi.so > hnBc.so) { $('bcGui').textContent = '🔒 Tuần này chưa tới – báo cáo sẽ tự gửi khi bạn học đến màn ' + cuoi.so + '.'; return; }
    if (!dn['bao-cao/' + tuan]) { dn['bao-cao/' + tuan] = Date.now(); ghi('kht_da_nop', dn); kiemTraXong(cuoi); }
    if (!ST.baoCao[tuan] && window.KHT_SHEET_URL) {
      ST.baoCao[tuan] = Date.now(); luuST();
      guiSheet({ thoiGian: new Date().toISOString(), khoa: 'lo-trinh', trang: 'bao-cao-' + tuan, tieuDe: 'Báo cáo tuần ' + tuan, loai: 'bao-cao',
        duLieu: { lesson: 'Tuần ' + tuan, note: dong.map(function (x) { return x[0] + ': ' + x[1]; }).join('\n') + '\nKỹ năng: ' + KY_NANG.map(function (x) { return x[1] + ' ' + kn[x[0]]; }).join(' · ') + '\nChủ điểm hay sai: ' + topYeu.map(function (x) { return tenNpK(x.k); }).join(', ') } });
      $('bcGui').textContent = '☁️ Đã gửi báo cáo này vào Google Sheet.';
    } else $('bcGui').textContent = window.KHT_SHEET_URL ? '☁️ Báo cáo đã được gửi vào Google Sheet.' : 'Gắn Google Sheet để báo cáo tự gửi đi.';
  }

  // ---------- Toàn bộ lộ trình: con đường uốn lượn, mỗi ngày là một trạm ----------
  function veLoTrinh(cuonToi) {
    if (!ST) return veBatDau();
    var ds = dsNgay(), dn = DA_NOP(), hn = ngayHienTai();
    var R = 100, W = 340, BIEN = 66; // khoảng cách dọc, bề rộng, biên độ uốn
    var html = theNguoiChoi(false) + (hn ? thanhChang(ds, hn) : '') + '<div class="tieu-de"><span class="ic">🗺️</span><div><h1>Con đường tới HSK 5</h1><p>' + ds.length + ' ngày · 6 ngày học + 1 ngày ôn tổng · bấm vào một trạm để xem việc của ngày đó</p></div></div>';
    var buoc = 0;
    dsChang(ds).forEach(function (c, ci) {
      var x = c.ds.filter(function (y) { return ngayXong(y, dn); }).length;
      var moTa = { c3: 'Ngữ pháp HSK 1–3 + luyện dịch → 18 bài: từ vựng kỹ, bài khóa thuộc & tự thuật, viết đoạn văn', c4: 'Ngữ pháp HSK 4 + bổ ngữ → 20 bài có Sách bài tập, Kho từ, nghe – đọc ngoài, HSKK', c5: '36 bài: tóm tắt & tự thuật, Sách bài tập, viết, HSKK', de: '2 đề / tuần, chữa đề, đọc tính giờ, viết dạng đề, HSKK 30 phút' }[c.ma] || '';
      html += '<section class="lt-doan" id="' + c.ma + '"><div class="bien-chang"><span class="so-chang">' + (ci + 1) + '</span><div><small>CHẶNG</small><h2>' + esc(c.ten) + '</h2><p>' + moTa + '</p></div>' +
        '<div class="tien-chang"><b>' + x + '/' + c.ds.length + '</b><small>ngày</small>' + thanh(x / c.ds.length * 100) + '</div></div>';
      var pts = [], nodes = '', bien = '', baiTruoc = null;
      c.ds.forEach(function (d, i) {
        var dx = Math.round(Math.sin((buoc + i) * 0.62) * BIEN), cx = W / 2 + dx, cy = i * R + 64;
        pts.push([cx, cy]);
        var cls = ngayXong(d, dn) ? 'xong' : hn && hn.so === d.so ? 'nay' : hn && d.so > hn.so ? 'khoa' : '';
        var loai = (d.loai === 'thi' ? ' thi' : d.loai === 'on' ? ' on' : '') + (d.trum ? ' trum' : '');
        nodes += '<a class="tram-ngay ' + cls + loai + '" href="#/ngay/' + d.so + '" style="left:' + cx + 'px;top:' + cy + 'px" title="Màn ' + d.so + ' · ' + esc(d.ten) + '">' +
          '<span class="tron">' + (cls === 'xong' ? (d.trum ? '👑' : '★') : d.trum ? (d.loai === 'thi' ? '🏁' : '🐉') : icNgay(d)) + '</span><span class="so">' + d.so + '</span>' + (cls === 'xong' ? veSao(saoNgay(d, dn)) : '') + (cls === 'nay' ? '<span class="bong">🐜 BẠN Ở ĐÂY</span>' : '') + '</a>';
        // Biển tên bài / tên ngày đặc biệt ở phía đối diện
        var nhan = d.bai ? (d.bai.so !== baiTruoc ? '<small>MÀN ' + d.so + ' · ẢI ' + d.ai + '</small><b>Bài ' + d.bai.so + '</b><span class="zh">' + esc(d.bai.tenZh || '') + '</span>' : '')
          : '<small>' + (d.trum ? '👑 MÀN TRÙM ' : 'MÀN ') + d.so + '</small><b>' + esc(d.ten.replace('Ải trùm · ', '').replace('Ôn ngữ pháp ', 'Ngữ pháp ').replace(' · phần ', ' · ')) + '</b>';
        if (d.bai) baiTruoc = d.bai.so;
        if (nhan) bien += '<div class="bien' + (dx >= 0 ? ' trai' : ' phai') + loai + '" style="top:' + cy + 'px">' + nhan + '</div>';
      });
      buoc += c.ds.length;
      var cao = (c.ds.length - 1) * R + 108;
      var dXong = '', dTat = '';
      pts.forEach(function (p, i) {
        if (!i) { dTat = 'M' + p[0] + ' ' + p[1]; return; }
        var q = pts[i - 1], my = (q[1] + p[1]) / 2, seg = ' C' + q[0] + ' ' + my + ' ' + p[0] + ' ' + my + ' ' + p[0] + ' ' + p[1];
        dTat += seg;
        if (ngayXong(c.ds[i], dn)) dXong += ' M' + q[0] + ' ' + q[1] + seg;
      });
      html += '<div class="duong-di" style="height:' + cao + 'px;width:' + W + 'px">' +
        '<svg width="' + W + '" height="' + cao + '" viewBox="0 0 ' + W + ' ' + cao + '" aria-hidden="true"><path class="nen" d="' + dTat + '"/><path class="vach" d="' + dTat + '"/>' + (dXong ? '<path class="da-di" d="' + dXong + '"/>' : '') + '</svg>' +
        bien + nodes + '</div></section>';
    });
    html += '<div class="dich-den">🏆 <b>Đích: thi HSK 5' + (ST.ngayThi ? ' · ' + ngayVN(new Date(ST.ngayThi + 'T00:00:00')) : '') + '</b></div>';
    $('nd').innerHTML = html;
    var nay = cuonToi ? $(cuonToi) : $('nd').querySelector('.tram-ngay.nay'); if (nay) setTimeout(function () { nay.scrollIntoView({ block: cuonToi ? 'start' : 'center' }); }, 30);
  }

  // ---------- Trang chủ Học: hero + lưới các mục + học theo cấp ----------
  var MAU_MUC = { sgk: 'm-sgk', sbt: 'm-sbt', np: 'm-np', dich: 'm-dich', thi: 'm-thi', kho: 'm-kho' };
  var daMoCua = function (khoa) { var bs = DM.BAI[khoa] || []; return bs.filter(function (b) { return DA_MO[urlKhoa(khoa, b.duongDan)]; }).length; };
  function baiGanNhat() {
    var tot = null;
    Object.keys(DA_MO).forEach(function (u) { if (!tot || DA_MO[u] > DA_MO[tot]) tot = u; });
    if (!tot) return null;
    var congCuTen = {
      'quay-la-noi': 'Quay là nói (HSKK)',
      'kien-viet-hanyu': 'Luyện Viết Chữ Hán',
      'kien-hoc-dem-so': 'Học Đếm Số Tiếng Trung'
    };
    var mc = tot.match(/^(?:\/kien-hoc-hanyu)?\/khoa\/(quay-la-noi|kien-viet-hanyu|kien-hoc-dem-so)\/?$/);
    if (mc) return { url: '/kien-hoc-hanyu/khoa/' + mc[1] + '/', ten: congCuTen[mc[1]], zh: '' };
    var m = tot.match(/^(?:\/kien-hoc-hanyu)?\/khoa\/([^/]+)\/(.+)$/); if (!m) return null;
    var k = khoaId(m[1]), dd = decodeURIComponent(m[2]), b = (DM.BAI[m[1]] || []).filter(function (x) { return x.duongDan === dd; })[0];
    if (!k || !b) return null;
    var mm = DM.MUC.filter(function (x) { return x.id === k.muc; })[0] || {};
    return { url: tot, ten: (k.loai === 'np' ? 'Ngữ pháp · ' + loiNp(b.ten) : mm.ten + ' ' + tenKhoa(k) + ' · Bài ' + b.so), zh: b.tenZh || '' };
  }
  function demMuc(m) {
    var ks = DM.KHOA.filter(function (k) { return k.muc === m.id && k.coSan; });
    if (m.id === 'np') return (DM.BAI['ngu-phap'] || []).length + ' chủ điểm';
    if (m.id === 'dich') return 'HSK 1–6 · máy chấm';
    var n = ks.reduce(function (a, k) { return a + (DM.BAI[k.id] || []).length; }, 0);
    return (m.id === 'kho' ? ks.length + ' kho' : ks.length + ' cấp') + ' · ' + n + (m.id === 'thi' ? ' đề' : ' bài');
  }
  function veCacMuc() {
    var hn = ST ? ngayHienTai() : null, ds = ST ? dsNgay() : [], x = ST ? demXong(ds) : 0, gn = baiGanNhat(), cc = duLieuCongCu();
    var soNoi = cc.qln.de || cc.qln.luot ? ('Đã luyện ' + cc.qln.de + ' đề · ' + cc.qln.luot + ' lượt nói →') : 'HSK 3–6 · HSKK →';
    var soViet = (cc.viet.chu || cc.viet.ai || cc.viet.bai) ? ('Đã thuộc ' + cc.viet.chu + ' chữ · ' + cc.viet.ai + '/224 ải' + (cc.viet.bai ? ' · ' + cc.viet.bai + ' bài SGK' : '') + ' →') : 'HSK 1–9 · 224 ải & bài SGK →';
    var soDem = cc.so.game ? ('Đã chơi ' + cc.so.game + ' chế độ · Cao nhất ' + cc.so.cao + ' →') : 'Tiếng Trung · 6 game →';
    var html = '<section class="hoc-hero"><img src="/kien-hoc-hanyu/logo-kien.png" alt=""><div class="hh-chu"><small>你好！Chào bạn 👋</small><h1>Hôm nay học gì nào?</h1>' +
      (ST ? '<p>🗺️ Lộ trình: ' + (hn ? '<b>Ngày ' + hn.so + '</b> · ' + esc(hn.ten) : 'đã hoàn thành 🎉') + ' · xong ' + x + '/' + ds.length + ' ngày</p>' + thanh(ds.length ? x / ds.length * 100 : 0)
        : '<p>Chọn một mục bên dưới, hoặc để Lộ trình gợi ý xếp bài cho bạn từng ngày.</p>') + (ST ? (function () { var h = hoSo(); return '<div class="hh-chip"><span>🐜 Cấp ' + h.cap + ' · ' + esc(h.ten) + '</span><span>✨ ' + h.xp.toLocaleString('vi-VN') + ' XP</span><span>🔥 ' + h.chuoi + ' ngày</span><span>⭐ ' + h.sao + '</span></div>'; })() : '') +
      '<div class="hh-nut">' + (ST ? '<a class="nut sang" href="#/lo-trinh">Học tiếp lộ trình →</a>' : '<a class="nut sang" href="#/lo-trinh">🗺️ Tạo lộ trình</a>') +
      '<a class="nut kinh" href="#/on-tap/nhanh">⚡ 5 phút rảnh</a>' + (gn ? '<a class="nut kinh" href="' + esc(gn.url) + '" title="' + esc(gn.ten) + '">↩ Mở lại: ' + esc(gn.ten) + '</a>' : '') + '</div></div></section>';
    html += '<h2 class="hoc-tieu">📚 Các mục học</h2><div class="luoi-muc">' + DM.MUC.map(function (m) {
      var href = m.id === 'dich' ? '/kien-hoc-hanyu/khoa/luyen-dich/' : '#/muc/' + m.id;
      return '<a class="o-muc ' + (MAU_MUC[m.id] || '') + '" href="' + href + '"><span class="om-ic">' + esc(m.ic) + '</span><b>' + esc(m.ten) + '</b><small>' + esc(m.mota || '') + '</small><span class="om-so">' + esc(demMuc(m)) + ' →</span></a>';
    }).join('') +
      '<a class="o-muc m-on" href="#/on-tap"><span class="om-ic">🎮</span><b>Ôn tập</b><small>5 phút rảnh · từ vựng · ngữ pháp · theo bài · tổng hợp lỗi</small><span class="om-so">Ôn ngay →</span></a>' +
      '<a class="o-muc m-noi" href="/kien-hoc-hanyu/khoa/quay-la-noi/"><span class="om-ic">🎙️</span><b>Quay là nói (HSKK)</b><small>Quay đề nói tiếng Trung ngẫu nhiên · đếm giờ, ghi âm, bài mẫu &amp; bộ đề HSKK Sơ–Trung–Cao</small><span class="om-so">' + esc(soNoi) + '</span></a>' +
      '<a class="o-muc m-viet" href="/kien-hoc-hanyu/khoa/kien-viet-hanyu/"><span class="om-ic">🖌️</span><b>Luyện Viết Chữ Hán</b><small>Thư Pháp Chiến Ký HSK 3.0 · rèn nét chữ Hán, đồng bộ ⭐ Từ khó &amp; chinh phục 7 Đại Boss</small><span class="om-so">' + esc(soViet) + '</span></a>' +
      '<a class="o-muc m-so" href="/kien-hoc-hanyu/khoa/kien-hoc-dem-so/"><span class="om-ic">🔢</span><b>Học Đếm Số</b><small>Số đếm 0 → chục tỷ, ngày giờ, giá tiền, số âm, % &amp; 6 game phản xạ tiếng Trung</small><span class="om-so">' + esc(soDem) + '</span></a>' +
      '</div>';
    html += '<h2 class="hoc-tieu">🎯 Học theo cấp HSK</h2><div class="luoi-cap">' + [1, 2, 3, 4, 5, 6].map(function (c) {
      var sgk = DM.KHOA.filter(function (k) { return k.muc === 'sgk' && k.cap === c; })[0], n = sgk ? (DM.BAI[sgk.id] || []).length : 0, da = sgk ? daMoCua(sgk.id) : 0;
      return '<a class="o-cap c' + c + '" href="#/thu-vien/' + c + '"><span class="oc-hsk">HSK</span><span class="oc-so">' + c + '</span><small>' + (n ? da + '/' + n + ' bài' : '') + '</small></a>';
    }).join('') + '<a class="o-cap ck" href="#/thu-vien/khac"><span class="oc-hsk">Thêm</span><span class="oc-so">✦</span><small>Công cụ</small></a></div>';
    $('nd').innerHTML = html;
  }

  // ---------- Một mục: các cấp dạng ô ----------
  function veMuc(id) {
    var m = DM.MUC.filter(function (x) { return x.id === id; })[0];
    if (!m) return veCacMuc();
    duong([['Học', '#/'], [m.ten]]);
    document.title = m.ten + ' · Kiến Học Tập';
    var o = [];
    var oKhoa = function (k, ten, phu) {
      var n = (DM.BAI[k.id] || []).length, da = daMoCua(k.id), c = k.cap || 0;
      if (!k.coSan) return '<div class="o-khoa tat c' + c + '"><span class="ok-so">' + (c || '•') + '</span><div class="ok-chu"><b>' + esc(ten) + '</b><small>Đang cập nhật</small></div></div>';
      var href = n || !k.coIndex ? '#/khoa/' + k.id : '/kien-hoc-hanyu/khoa/' + k.id + '/';
      return '<a class="o-khoa c' + c + '" href="' + href + '"><span class="ok-so">' + (c ? '<i>HSK</i>' + c : esc(phu || '📚')) + '</span><div class="ok-chu"><b>' + esc(ten) + '</b>' +
        '<small>' + esc(k.cap ? (k.ban ? 'Bản ' + k.ban + ' · ' : '') + (k.moTa || '') : (k.moTa || '')) + '</small>' +
        (n ? '<span class="ok-tien"><span>' + (id === 'thi' ? n + ' đề' : da ? da + '/' + n + ' bài đã mở' : n + ' bài') + '</span>' + (id !== 'thi' && da ? thanh(da / n * 100) : '') + '</span>' : '') + '</div></a>';
    };
    if (id === 'np') {
      o.push('<a class="o-khoa c0" href="#/khoa/ngu-phap"><span class="ok-so">🧩</span><div class="ok-chu"><b>Tất cả ngữ pháp</b><small>HSK 1–9, bổ ngữ, lộ trình 21 ngày</small><span class="ok-tien"><span>' + (DM.BAI['ngu-phap'] || []).length + ' chủ điểm</span></span></div></a>');
      NHOM_NP.forEach(function (x) {
        var bs = (DM.BAI['ngu-phap'] || []).filter(function (b) { return nhomCua(b.duongDan) === x[0]; }), n = bs.length;
        if (!n) return;
        var c = /^h[1-6]$/.test(x[0]) ? +x[0].slice(1) : 0, da = bs.filter(function (b) { return DA_MO[urlKhoa('ngu-phap', b.duongDan)]; }).length;
        o.push('<a class="o-khoa c' + c + '" href="#/khoa/ngu-phap/' + x[0] + '"><span class="ok-so">' + (c ? '<i>HSK</i>' + c : { bn: '🧱', np4: '➕', h79: '🧩', t21: '📆' }[x[0]] || '🧩') + '</span><div class="ok-chu"><b>' + esc(x[1]) + '</b>' +
          '<span class="ok-tien"><span>' + (da ? da + '/' + n + ' đã mở' : n + ' chủ điểm') + '</span>' + (da ? thanh(da / n * 100) : '') + '</span></div></a>');
      });
    } else DM.KHOA.filter(function (k) { return k.muc === id; }).forEach(function (k) {
      o.push(oKhoa(k, k.cap ? 'HSK ' + k.cap + (id === 'thi' && k.ban === '2.0' ? ' (2.0)' : '') : tenKhoa(k), k.id === 'kho-thanh-ngu' ? '🀄' : '🗂️'));
    });
    $('nd').innerHTML = '<div class="muc-dau ' + (MAU_MUC[id] || '') + '"><span class="om-ic">' + esc(m.ic) + '</span><div><h1>' + esc(m.ten) + '</h1><p>' + esc(m.mota || '') + '</p></div></div>' +
      '<div class="luoi-khoa2">' + o.join('') + '</div>';
  }

  // ---------- Thư viện theo cấp ----------
  function veThuVien(capChon) {
    var capNay = ST && ngayHienTai() ? (ngayHienTai().cap || ngayHienTai().capNp || 3) : 3;
    capChon = capChon || String(capNay);
    var caps = ['1', '2', '3', '4', '5', '6', 'khac'];
    var html = '<div class="tieu-de"><span class="ic">📚</span><div><h1>Thư viện</h1><p>Toàn bộ tài liệu, xếp theo cấp HSK</p></div></div>' +
      '<div class="tab-cap">' + caps.map(function (c) { return '<a href="#/thu-vien/' + c + '" class="' + (c === capChon ? 'on' : '') + '">' + (c === 'khac' ? 'Công cụ & nâng cao' : 'HSK ' + c) + '</a>'; }).join('') + '</div>';
    var the = function (ic, ten, mo, href, so) {
      return '<a class="the-khoa" href="' + href + '"><span class="ic-nho">' + ic + '</span><b>' + esc(ten) + '</b>' + (mo ? '<small>' + esc(mo) + '</small>' : '') + (so ? '<span class="so">' + so + '</span>' : '') + '</a>';
    };
    var o = [];
    if (capChon === 'khac') {
      o.push(the('🎙️', 'Quay là nói tiếng Trung · HSKK', 'Quay đề nói ngẫu nhiên, đếm giờ, ghi âm, bài mẫu & bộ đề HSKK Sơ–Trung–Cao', '/kien-hoc-hanyu/khoa/quay-la-noi/', 'Vào luyện nói →'));
      o.push(the('🖌️', 'Luyện Viết Chữ Hán · Thư Pháp Chiến Ký', 'Rèn bút lông chuẩn nét HSK 1–9 chuẩn 3.0 · 10.969 từ · 224 ải', '/kien-hoc-hanyu/khoa/kien-viet-hanyu/', 'Vào luyện →'));
      o.push(the('🔢', 'Học Đếm Số Tiếng Trung', 'Số đếm 0 → chục tỷ, ngày giờ, giá tiền, số âm, % & 6 game phản xạ', '/kien-hoc-hanyu/khoa/kien-hoc-dem-so/', 'Vào học →'));
      var k = khoaId('luyen-dich'); if (k && k.coSan) o.push(the('🔤', 'Luyện dịch', 'Dịch Việt ⇄ Trung HSK 1–6, máy chấm từng câu', '/kien-hoc-hanyu/khoa/luyen-dich/', 'Vào học →'));
      k = khoaId('kho-thanh-ngu'); if (k && k.coSan) o.push(the('🀄', 'Thành ngữ HSK 3.0', k.moTa, '#/khoa/kho-thanh-ngu', (DM.BAI[k.id] || []).length + ' bài →'));
      k = khoaId('kho-chu-tu'); if (k && k.coSan) o.push(the('🗂️', 'Chữ & Từ HSK 3.0 (tất cả cấp)', k.moTa, '#/khoa/kho-chu-tu', (DM.BAI[k.id] || []).length + ' cấp →'));
      [['h79', '🧩'], ['t21', '📆'], ['bn', '🧱']].forEach(function (x) {
        var n = (DM.BAI['ngu-phap'] || []).filter(function (b) { return nhomCua(b.duongDan) === x[0]; }).length;
        if (n) o.push(the(x[1], 'Ngữ pháp · ' + tenNhom(x[0]), '', '#/khoa/ngu-phap/' + x[0], n + ' chủ điểm →'));
      });
      o.push(the('🧩', 'Tất cả ngữ pháp', 'HSK 1–9, bổ ngữ, lộ trình 21 ngày', '#/khoa/ngu-phap', (DM.BAI['ngu-phap'] || []).length + ' chủ điểm →'));
    } else {
      var c = +capChon;
      DM.KHOA.filter(function (k) { return k.cap === c && k.muc === 'sgk' && k.coSan; }).forEach(function (k) { o.push(the('📖', 'Sách giáo khoa HSK ' + c + ' (' + k.ban + ')', k.moTa, '#/khoa/' + k.id, (DM.BAI[k.id] || []).length + ' bài →')); });
      DM.KHOA.filter(function (k) { return k.cap === c && k.muc === 'sbt' && k.coSan; }).forEach(function (k) { o.push(the('✏️', 'Sách bài tập HSK ' + c + ' (' + k.ban + ')', k.moTa, '#/khoa/' + k.id, (DM.BAI[k.id] || []).length + ' bài →')); });
      var nhomC = { 1: ['h1'], 2: ['h2'], 3: ['h3'], 4: ['h4', 'bn', 'np4'], 5: ['h5'], 6: ['h6'] }[c] || [];
      nhomC.forEach(function (m) {
        var n = (DM.BAI['ngu-phap'] || []).filter(function (b) { return nhomCua(b.duongDan) === m; }).length;
        if (n) o.push(the('🧩', 'Ngữ pháp ' + (m.indexOf('h') === 0 ? 'HSK ' + c : tenNhom(m)), 'Công thức, ví dụ, lỗi sai, bài luyện', '#/khoa/ngu-phap/' + m, n + ' chủ điểm →'));
      });
      var kho = (DM.BAI['kho-chu-tu'] || []).filter(function (b) { return b.so === c; })[0];
      if (kho) o.push(the('🗂️', 'Chữ & Từ HSK ' + c, kho.ten, urlKhoa('kho-chu-tu', kho.duongDan), 'Mở →'));
      if (c >= 3) {
        var capHskk = c === 3 ? 'Sơ cấp (HSK 3)' : c === 4 ? 'Trung cấp (HSK 4)' : 'Cao cấp (HSK 5–6)';
        o.push(the('🎙️', 'Quay là nói · HSKK ' + capHskk, 'Quay đề nói ngẫu nhiên, ghi âm & bài mẫu theo chuẩn HSKK', '/kien-hoc-hanyu/khoa/quay-la-noi/', 'Luyện nói →'));
      }
      DM.KHOA.filter(function (k) { return k.cap === c && k.muc === 'thi'; }).forEach(function (k) {
        o.push(k.coSan ? the('🏁', 'Đề thi thử HSK ' + c + ' (' + k.ban + ')', k.moTa || 'Thi như thi máy, tính giờ', '#/khoa/' + k.id, (DM.BAI[k.id] || []).length + ' đề →')
          : '<div class="the-khoa tat"><span class="ic-nho">🏁</span><b>Đề thi thử HSK ' + c + '</b><span class="so">Đang cập nhật</span></div>');
      });
    }
    html += '<div class="luoi-khoa">' + (o.join('') || '<p class="trong">Chưa có tài liệu cho cấp này.</p>') + '</div>';
    $('nd').innerHTML = html;
  }

  // ---------- Danh sách bài của một khóa ----------
  function veKhoa(id, nhomLoc) {
    var k = khoaId(id);
    if (!k || !k.coSan) return veThuVien();
    var bai = DM.BAI[k.id] || [];
    if (!bai.length && k.coIndex) { location.replace('/kien-hoc-hanyu/khoa/' + k.id + '/'); return; }
    if (nhomLoc) bai = bai.filter(function (b) { return nhomCua(b.duongDan) === nhomLoc; });
    var m = DM.MUC.filter(function (x) { return x.id === k.muc; })[0] || {};
    var ten = k.loai === 'np' ? 'Ngữ pháp' + (nhomLoc ? ' · ' + tenNhom(nhomLoc) : '') : m.ten + ' · ' + tenKhoa(k);
    var capTv = k.cap ? String(k.cap) : nhomLoc && /^h[1-6]$/.test(nhomLoc) ? nhomLoc.slice(1) : 'khac';
    duong([['Học', '#/'], [m.ten || 'Mục', '#/muc/' + k.muc], [k.loai === 'np' ? (nhomLoc ? tenNhom(nhomLoc) : 'Tất cả') : tenKhoa(k)]]);
    document.title = ten + ' · Kiến Học Tập';
    $('nd').innerHTML = '<div class="tieu-de"><span class="ic">' + esc(m.ic || '📚') + '</span><div><h1>' + esc(ten) + (k.ban ? ' <small class="ban-nho">(' + esc(k.ban) + ')</small>' : '') + '</h1>' +
      (k.moTa && !nhomLoc ? '<p>' + esc(k.moTa) + '</p>' : '<p>' + bai.length + (k.loai === 'np' ? ' chủ điểm' : ' bài') + '</p>') + '</div></div>' +
      '<div class="cong-cu"><input id="tim" type="search" placeholder="Tìm bài (tiếng Việt hoặc chữ Hán)…" autocomplete="off">' +
      (k.coIndex ? '<a class="nut phu" href="/khoa/' + k.id + '/">📑 Mục lục gốc</a>' : '') + '</div><div id="ds"></div>';
    var veDs = function (loc) {
      loc = (loc || '').trim().toLowerCase();
      var ds = bai.filter(function (b) { return !loc || (String(b.ten) + ' ' + (b.tenZh || '') + ' ' + b.so).toLowerCase().indexOf(loc) >= 0; });
      var nhom = [];
      if (k.loai === 'np' && !nhomLoc) ds.forEach(function (b) {
        var t = tenNhom(nhomCua(b.duongDan)), g = nhom.filter(function (x) { return x.t === t; })[0];
        if (!g) nhom.push(g = { t: t, ds: [] }); g.ds.push(b);
      }); else nhom = [{ t: '', ds: ds }];
      $('ds').innerHTML = !ds.length ? '<p class="trong">Không có bài phù hợp.</p>' : nhom.map(function (g) {
        return '<div class="nhom">' + (g.t ? '<h3>' + esc(g.t) + ' <small>' + g.ds.length + '</small></h3>' : '') +
          '<div class="ds-bai">' + g.ds.map(function (b, i) {
            var u = urlKhoa(k.id, b.duongDan), da = DA_MO[u];
            var tenB = k.loai === 'np' ? loiNp(b.ten) : (b.tenZh || b.ten);
            return '<a class="bai' + (da ? ' da' : '') + '" href="' + esc(u) + '" data-u="' + esc(u) + '"><span class="stt">' + esc(b.so != null ? b.so : i + 1) + '</span>' +
              '<span class="ten"><span class="zh">' + esc(tenB) + '</span>' + (b.tenZh ? '<small>' + esc(b.ten) + '</small>' : '') + '</span>' +
              '<span class="mo">Mở bài →</span></a>';
          }).join('') + '</div></div>';
      }).join('');
    };
    veDs('');
    $('tim').oninput = function () { veDs(this.value); };
    $('ds').onclick = function (e) {
      var a = e.target.closest && e.target.closest('a[data-u]'); if (!a) return;
      DA_MO[a.dataset.u] = Date.now(); ghi('kht_da_mo', DA_MO);
    };
  }

  // ---------- Góc ôn tập (on-tap.js – chuyển từ website Tiếng Trung 123, lưu trong trình duyệt) ----------
  function veOnTap(mo) {
    var ve = function () { $('nd').innerHTML = '<div id="on-tap-goc"></div>'; window.KHT_ON_TAP.ve($('on-tap-goc'), DM, { mo: mo || '' }); };
    if (window.KHT_ON_TAP) return ve();
    $('nd').innerHTML = '<p class="trong">Đang tải Góc ôn tập…</p>';
    if (!document.querySelector('link[href^="/kien-hoc-hanyu/on-tap.css"]')) document.head.appendChild(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: '/kien-hoc-hanyu/on-tap.css?v=' + V_TC }));
    var sc = document.createElement('script'); sc.src = '/kien-hoc-hanyu/on-tap.js?v=' + V_TC;
    sc.onload = function () { if (window.KHT_ON_TAP) ve(); };
    sc.onerror = function () { $('nd').innerHTML = '<p class="trong">Không tải được Góc ôn tập. Hãy tải lại trang.</p>'; };
    document.body.appendChild(sc);
  }

  // ---------- Định tuyến ----------
  function dinhTuyen() {
    if (!DM || !LT) return;
    ST = doc('kht_lt', null); if (ST && ST.v !== PHIEN_LT) ST = null; if (ST) { ST.xong = ST.xong || {}; ST.gui = ST.gui || {}; ST.ban = ST.ban || {}; }
    var h = location.hash.replace(/^#\/?/, '').split('/');
    duong([]);
    var conLt = function (dang) { // thanh con trong tab Lộ trình gợi ý
      if (!ST) return;
      $('nd').insertAdjacentHTML('afterbegin', '<div class="tab-cap"><a href="#/lo-trinh" class="' + (dang === 'nay' ? 'on' : '') + '">📅 Hôm nay</a><a href="#/lo-trinh/tat-ca" class="' + (dang === 'tat' ? 'on' : '') + '">🗺️ Toàn bộ lộ trình</a></div>');
    };
    if (h[0] === 'on-tap') { chonTab('on-tap'); document.title = 'Ôn tập · Kiến Học Tập'; veOnTap(h.slice(1).join('/')); }
    else if (h[0] === 'noi' && h[1]) { chonTab('lo-trinh'); veNoi(decodeURIComponent(h.slice(1).join('/'))); }
    else if (h[0] === 'trum' && h[1]) { chonTab('lo-trinh'); veTrum(decodeURIComponent(h.slice(1).join('/'))); }
    else if (h[0] === 'bao-cao' && h[1]) { chonTab('lo-trinh'); veBaoCao(+h[1]); }
    else if (h[0] === 'viet' && h[1]) { chonTab('lo-trinh'); veViet(decodeURIComponent(h.slice(1).join('/'))); }
    else if (h[0] === 'muc' && h[1]) { chonTab('cac-muc'); veMuc(h[1]); }
    else if (h[0] === 'khoa' && h[1]) { chonTab('cac-muc'); veKhoa(h[1], h[2]); }
    else if (h[0] === 'thu-vien') { chonTab('cac-muc'); duong([['Học', '#/'], ['Theo cấp HSK']]); document.title = 'Theo cấp HSK · Kiến Học Tập'; veThuVien(h[1]); }
    else if (h[0] === 'lo-trinh' && h[1] === 'tat-ca') { chonTab('lo-trinh'); document.title = 'Lộ trình gợi ý · Kiến Học Tập'; veLoTrinh(h[2]); conLt('tat'); }
    else if (h[0] === 'lo-trinh') { chonTab('lo-trinh'); document.title = 'Lộ trình gợi ý · Kiến Học Tập'; veNgay(); conLt('nay'); }
    else if (h[0] === 'ngay' && +h[1]) { chonTab('lo-trinh'); document.title = 'Ngày ' + h[1] + ' · Kiến Học Tập'; veNgay(+h[1]); conLt(''); }
    else { chonTab('cac-muc'); document.title = 'Kiến Học Tập · Học tiếng Trung'; veCacMuc(); }
    if (h[0] !== 'lo-trinh') window.scrollTo(0, 0);
  }
  window.addEventListener('hashchange', dinhTuyen);
  // Quay lại từ trang bài (bfcache) → cập nhật dấu "đã nộp"
  window.addEventListener('pageshow', function (e) { if (e.persisted) dinhTuyen(); });
  Promise.all([
    fetch('/kien-hoc-hanyu/danh-muc.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }),
    fetch('/kien-hoc-hanyu/lo-trinh.json', { cache: 'no-cache' }).then(function (r) { return r.json(); })
  ]).then(function (x) { DM = x[0]; LT = x[1]; window.KHT_LT = LT; dinhTuyen(); })
    .catch(function () { $('nd').innerHTML = '<p class="trong">Không tải được dữ liệu. Hãy tải lại trang.</p>'; });
})();
