// GÓC ÔN TẬP – Kiến Học Tập (bản Netlify, 1 người dùng, không máy chủ).
// Chuyển từ hoc-vien.js của website gốc; mọi thứ máy chủ làm được thay bằng localStorage (lớp "api cục bộ" bên dưới).
// Gọi: KHT_ON_TAP.ve(el, DM, opt)   – DM = nội dung /danh-muc.json
//   opt.mo (tùy chọn) mở thẳng một màn sau khi vẽ:
//     'tu-kho'      → quiz Ôn từ khó (⭐)        'ds-tu-kho' → danh sách Từ khó
//     'loi'|'tu-vung'|'ngu-phap'|'cau' → mở tab      'ngau-nhien' → Ôn ngẫu nhiên
//     'bai/<khoa>/<id bài>' → chọn trò chơi của một bài SGK đã học
//   Không truyền opt: tự đọc hash dạng  #/on-tap/<mo>  (vd /#/on-tap/tu-kho).
// Khóa localStorage (đọc / ghi):
//   kht_ot_hoc       {"<khoa>/<duongDan>": giây}   – kht.js đếm thời gian học từng trang
//   kht_da_nop       {"<khoa>/<đường dẫn>": thời điểm} – kht.js ghi khi nộp bài
//   kht_ot_kq        {"<khoa>/<duongDan>": {luc, pt, sai:[câu], tong}} – kết quả nộp gần nhất (SBT, đề thi)
//   kht_ot_tu_kho    [{zh, py, vi, luc}]          – ⭐ Từ khó (chung với nút ☆ trong bài SGK)
//   kht_ot_cau_dich  [{id, dir, luc, dung, tay}]  – 🔖 Câu dịch cần ôn (Luyện dịch)
//   kht_ot_thu_thach {"YYYY-MM-DD": {dung, tong, luc}}
//   kht_ot_kl|…      kỷ lục trò đua 60 giây
//   kho30-tien-do    (chỉ đọc) tiến độ trang Kho Chữ & Từ
//   kht_lt           (chỉ đọc) lộ trình: việc "Từ mới / Bài khóa / Luyện tập" đã tick → coi như đã học
(function () {
'use strict';
const $ = id => document.getElementById(id);
const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const docLS = (k, md) => { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? md : v; } catch (e) { return md; } };
const ghiLS = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
const K = { hoc: 'kht_ot_hoc', nop: 'kht_da_nop', kq: 'kht_ot_kq', kho: 'kht_ot_tu_kho', dich: 'kht_ot_cau_dich', tt: 'kht_ot_thu_thach', khoTu: 'kho30-tien-do', lt: 'kht_lt' };
const GIAY_DA_HOC = 600, GIAY_DA_XEM_NP = 60;

// Biểu tượng thay cho mèo MiMi
const kien = (vui, w) => `<span class="kien" style="font-size:${Math.round((w || 92) * .6)}px">${vui ? '🐜' : '🐜'}<i>${vui ? '🎉' : '💪'}</i></span>`;
const meo = () => {};

let DM = null;
const hopMo = () => { const d = $('ot-hop'); return !!(d && d.open); };
// Mỗi màn / trò chơi mở ra là một "phiên": hẹn giờ của trò cũ (đã đóng hoặc bị thay) không được vẽ đè lên màn mới
let PHIEN = 0;
const phienMoi = () => { const p = ++PHIEN; return () => p === PHIEN && hopMo(); };
function moHop(html) { const d = $('ot-hop'); if (!d) return; $('ot-hop-nd').innerHTML = html; if (!d.open) d.showModal(); d.scrollTop = 0; }
const dongHop = () => { const d = $('ot-hop'); if (d && d.open) d.close(); };
function thongBao(s, ms) { const t = document.createElement('div'); t.className = 'ot-tb'; t.textContent = s; document.body.appendChild(t); setTimeout(() => t.remove(), ms || 3500); }
const nutDong = '<button class="nut phu nho x" data-dong>✕</button>';
const dangTai = '<div class="dang-tai">Đang tải…</div>';

// =====================================================================
// LỚP "MÁY CHỦ" CỤC BỘ
// =====================================================================
const pad = n => ('0' + n).slice(-2);
const ngayCua = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const homNay = () => ngayCua(new Date());
const chuanDd = d => { d = String(d || '').replace(/(^|\/)index\.html?$/i, '$1'); return d; };
const urlBai = (khoa, dd) => '/kien-hoc-hanyu/khoa/' + khoa + '/' + String(dd || '').split('/').map(encodeURIComponent).join('/');
const khoaId = id => DM.KHOA.find(k => k.id === id);
const dsSgk = () => DM.KHOA.filter(k => k.loai === 'sgk' && k.cap && k.coSan !== false && (DM.BAI[k.id] || []).length);
const tenKhoa = k => k ? ({ sgk: 'SGK', sbt: 'Sách bài tập', thi: 'Đề thi', np: 'Ngữ pháp', dich: 'Luyện dịch' }[k.loai] || k.ten) + (k.cap ? ' HSK ' + k.cap : '') : '';
function coNop(dn, khoa, dd) { const a = khoa + '/' + dd, b = khoa + '/' + chuanDd(dd); return Object.keys(dn).some(k => k === a || k === b || k.indexOf(a) === 0 && /^(index\.html)?([?#].*)?$/.test(k.slice(a.length))); }
// Bài SGK đã học: học ≥ 10 phút, hoặc nộp bài tập SGK / SBT cùng cấp cùng số, hoặc đã tick "Từ mới / Bài khóa / Luyện tập" trong lộ trình
function daHocFn() {
  const hoc = docLS(K.hoc, {}), dn = docLS(K.nop, {}), kq = docLS(K.kq, {}), lt = docLS(K.lt, null), xong = (lt && lt.xong) || {};
  return (k, b) => {
    if ((hoc[k.id + '/' + chuanDd(b.duongDan)] || 0) >= GIAY_DA_HOC) return true;
    if (coNop(dn, k.id, b.duongDan)) return true;
    if (['tu', 'tu-bai', 'khoa', 'prac'].some(x => xong[k.id + ':' + b.so + ':' + x])) return true;
    const sbt = DM.KHOA.find(x => x.loai === 'sbt' && x.cap === k.cap), bs = sbt && (DM.BAI[sbt.id] || []).find(x => x.so === b.so);
    return !!(bs && (coNop(dn, sbt.id, bs.duongDan) || kq[sbt.id + '/' + chuanDd(bs.duongDan)]));
  };
}
function demKhoTu() {
  if (!khoaId('kho-chu-tu')) return null;
  const m = docLS(K.khoTu, {}), hom = Math.floor((Date.now() + 7 * 3600e3) / 864e5);
  const tk = { tu: 0, chu: 0, hocTu: 0, hocChu: 0, sao: 0, denHan: 0, url: '/kien-hoc-hanyu/khoa/kho-chu-tu/#on-tap' };
  Object.entries(m).forEach(([k, v]) => {
    if (!Array.isArray(v)) return;
    const laTu = k[0] === 'w';
    if (v[0] >= 5) tk[laTu ? 'tu' : 'chu']++; else if (v[0] >= 0) tk[laTu ? 'hocTu' : 'hocChu']++;
    if (v[5] === 1) tk.sao++;
    if (v[0] >= 0 && v[1] <= hom) tk.denHan++;
  });
  return tk;
}
function chuoiThuThach() {
  const tt = docLS(K.tt, {}); let n = 0; const d = new Date();
  if (!tt[ngayCua(d)]) d.setDate(d.getDate() - 1);
  while (tt[ngayCua(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function layOnTap() {
  const daHoc = daHocFn(), bai = [], chuaHoc = [], tat = [];
  dsSgk().forEach(k => {
    const con = [];
    DM.BAI[k.id].forEach(b => {
      const x = { khoa: k.id, cap: k.cap, bai: b.id, so: b.so, ten: b.ten, tenZh: b.tenZh, url: urlBai(k.id, b.duongDan), duongDan: b.duongDan, da: daHoc(k, b) };
      tat.push(x);
      if (x.da) bai.push(x);
      else con.push({ bai: b.id, so: b.so, ten: b.tenZh || b.ten, url: x.url });
    });
    chuaHoc.push({ khoa: k.id, cap: k.cap, con: con.slice(0, 3) });
  });
  const kq = docLS(K.kq, {});
  const sai = Object.entries(kq).map(([key, x]) => {
    const i = key.indexOf('/'), khoa = key.slice(0, i), dd = key.slice(i + 1), k = khoaId(khoa);
    if (!k || !x || !Array.isArray(x.sai) || !x.sai.length) return null;
    const b = (DM.BAI[khoa] || []).find(y => chuanDd(y.duongDan) === dd);
    return { khoa, tenKhoa: tenKhoa(k), ten: b ? (k.loai === 'thi' ? 'Đề ' : 'Bài ') + b.so + ' · ' + (b.tenZh || b.ten) : dd, cau: x.sai.map(String), url: urlBai(khoa, b ? b.duongDan : dd), phanTram: Math.round(+x.pt || 0), luc: x.luc };
  }).filter(Boolean).sort((a, b) => a.phanTram - b.phanTram);
  const hoc = docLS(K.hoc, {}), lt = docLS(K.lt, null), xong = (lt && lt.xong) || {};
  const np = khoaId('ngu-phap') ? (DM.BAI['ngu-phap'] || []).map(b => {
    const ma = String(b.duongDan).split('/').pop(), m = ma.match(/^(h([1-6])|bn|np4)-/);
    const nhom = m ? m[1] : null, cap = m ? (m[2] ? Number(m[2]) : 4) : null;
    return { id: b.id, nhom, cap, ten: b.ten, url: urlBai('ngu-phap', b.duongDan), daXem: (hoc['ngu-phap/' + chuanDd(b.duongDan)] || 0) >= GIAY_DA_XEM_NP || !!xong['np:' + b.duongDan] };
  }).filter(x => x.cap) : [];
  return {
    thuThach: { homNay: docLS(K.tt, {})[homNay()] || null },
    bai, cap: [...new Set(bai.map(x => x.cap))].sort((a, b) => a - b), sai, chuaHoc, np,
    tat, capTat: [...new Set(tat.map(x => x.cap))].sort((a, b) => a - b),
    khoTu: demKhoTu(),
    cauDich: khoaId('luyen-dich') ? docLS(K.dich, []).length : null
  };
}
// Từ vựng 1 bài SGK (giống danh-muc.js: zh + py + nghĩa đầu tiên)
async function tuCuaBai(b) {
  const L = await taiDuLieuBai(b.url);
  return L ? (L.vocab || []).filter(v => v.zh && v.vi).map(v => ({ zh: String(v.zh), py: v.py || '', vi: String(v.vi).split(/[;；]/)[0].trim() })) : [];
}
async function tuNhieuBai(ds) { const r = await Promise.all(ds.map(tuCuaBai)); return r; }
function taoCauHoi(tu, nguon, so) {
  const pool = nguon.length >= 4 ? nguon : tu;
  return tron(tu).slice(0, so).map((w, i) => {
    const kieu = i % 2 ? 'zh-vi' : 'vi-zh';
    const sai = tron(pool.filter(x => x.zh !== w.zh && x.vi !== w.vi)).filter((x, j, a) => a.findIndex(y => y.zh === x.zh) === j).slice(0, 3);
    const lc = tron([w, ...sai]);
    return kieu === 'zh-vi'
      ? { kieu, hoi: w.zh, py: w.py, chon: lc.map(x => x.vi), dung: lc.indexOf(w), tu: { zh: w.zh, py: w.py, vi: w.vi } }
      : { kieu, hoi: w.vi, chon: lc.map(x => x.zh), pyChon: lc.map(x => x.py), dung: lc.indexOf(w), tu: { zh: w.zh, py: w.py, vi: w.vi } };
  });
}
// api(url, body) – cùng dạng dữ liệu máy chủ gốc trả về
// Bài dùng cho thử thách / từ khó: bài đã học; chưa học bài nào thì lấy cả SGK HSK 3 (cấp bắt đầu lộ trình)
function baiOn() {
  const o = OT || layOnTap(); if (o.bai.length) return o.bai;
  const lt = docLS(K.lt, null), c = (lt && lt.capDau) || 3;
  return o.tat.filter(x => x.cap === c).length ? o.tat.filter(x => x.cap === c) : o.tat;
}
async function api(url, body) {
  const u = new URL(url, location.origin), P = u.pathname, q = u.searchParams;
  if (P === '/api/hv/on-tap') return layOnTap();
  if (P === '/api/hv/thu-thach' && body === undefined) {
    const bo = baiOn(); if (!bo.length) return { cau: [] };
    const bs = tron(bo).slice(0, 8), tuBs = await tuNhieuBai(bs), tat = tuBs.flat();
    const kho = tron(docLS(K.kho, [])).slice(0, 2);
    const chon = [...kho, ...tuBs.flatMap(t => tron(t).slice(0, 2)).filter(w => !kho.some(k => k.zh === w.zh))].slice(0, 5);
    return { cau: taoCauHoi(chon.length >= 5 ? chon : tat, tat.length ? tat : chon, 5) };
  }
  if (P === '/api/hv/thu-thach') {
    const tt = docLS(K.tt, {});
    tt[homNay()] = { dung: Math.max(0, Math.min(10, +body.dung || 0)), tong: Math.max(1, Math.min(10, +body.tong || 5)), luc: new Date().toISOString() };
    ghiLS(K.tt, tt);
    return { ok: true, chuoi: { hienTai: chuoiThuThach() } };
  }
  if (P === '/api/hv/on-tu') {
    const bo = (OT || layOnTap()).tat, b = bo.find(x => x.khoa === q.get('khoa') && x.bai === q.get('bai'));
    if (!b) throw new Error('Không tìm thấy bài này.');
    const khac = tron(bo.filter(x => x.cap === b.cap && x !== b)).slice(0, 6);
    const [tu, ...ks] = await tuNhieuBai([b, ...khac]), tat = [...tu, ...ks.flat()];
    return { ten: 'Bài ' + b.so + ' · ' + (b.tenZh || b.ten), cau: taoCauHoi(tu, tat.length >= 8 ? tat : tu, Math.min(10, tu.length)), tu, nhieu: tron(tat.length >= 8 ? tat : tu).slice(0, 150) };
  }
  if (P === '/api/hv/tu-kho' && body === undefined) {
    const ds = docLS(K.kho, []);
    if (q.get('on') !== '1') return { tu: ds };
    let tat = [];
    if (ds.length) { const bo = baiOn(); tat =(await tuNhieuBai(tron(bo).slice(0, 6))).flat(); }
    return { tu: ds, cau: ds.length ? taoCauHoi(ds, tat.length >= 8 ? [...ds, ...tat] : ds, Math.min(10, ds.length)) : [] };
  }
  if (P === '/api/hv/tu-kho') {
    const zh = String(body.zh || '').trim().slice(0, 20); if (!zh) throw new Error('Thiếu từ.');
    let ds = docLS(K.kho, []).filter(x => x.zh !== zh);
    if (!body.bo) ds.unshift({ zh, py: String(body.py || '').slice(0, 60), vi: String(body.vi || '').slice(0, 120), luc: new Date().toISOString() });
    ds = ds.slice(0, 300); ghiLS(K.kho, ds);
    return { ok: true, tu: ds };
  }
  throw new Error('Không có chức năng này.');
}

// =====================================================================
// GÓC ÔN TẬP
// =====================================================================
let OT = null, capOt = null;
let capCau = null, nhomNp = null, VI_NP = null;
// Tên tiếng Việt của chủ điểm ngữ pháp (lấy từ lo-trinh.json mà trang chủ đã tải: window.KHT_LT)
function viNp(url) {
  if (!VI_NP) { VI_NP = {}; ((window.KHT_LT && window.KHT_LT.onNp) || []).forEach(g => (g.chuDiem || []).forEach(c => { VI_NP[String(c.duongDan).split('/').pop()] = c.vi; })); }
  return VI_NP[String(url).split('/').pop()] || '';
}
const NHOM_NP_OT = [['h1', 'HSK 1'], ['h2', 'HSK 2'], ['h3', 'HSK 3'], ['h4', 'HSK 4'], ['bn', 'Bổ ngữ'], ['np4', 'NP khác HSK 4'], ['h5', 'HSK 5'], ['h6', 'HSK 6']];
const tenNhomNp = m => (NHOM_NP_OT.find(x => x[0] === m) || [m, m])[1];
let tabOT = null, npKieu = 'cd';
// Ngữ pháp của từng bài SGK: chủ điểm mục Ngữ pháp gắn với bài (lo-trinh.json → window.KHT_LT)
const npCuaBai = b => { const c = ((window.KHT_LT || {}).cap || []).find(x => x.cap === b.cap), x = c && c.bai.find(y => y.so === b.so); return (x && x.np) || []; };
// 🧩 Ôn ngữ pháp theo bài: câu ngữ pháp + sắp xếp câu + bài tập ngữ pháp trong sách của bài, cộng câu luyện của chủ điểm gắn với bài
async function onNpBai(ds, ten) {
  PHIEN++;
  ds = ds.filter(Boolean);
  moHop(`<div class="hop-dau"><h3>🧩 ${esc(ten)}</h3>${nutDong}</div>${dangTai}`);
  const Ls = await Promise.all(ds.map(b => taiDuLieuBai(b.url)));
  const ok = ds.map((b, j) => ({ b, L: Ls[j] })).filter(x => x.L), td = tuDienCua(ok.map(x => x.L));
  const npU = [...new Set(ds.flatMap(b => npCuaBai(b).map(x => urlBai('ngu-phap', x.duongDan))))];
  const Ns = (await Promise.all(tron(npU).slice(0, 6).map(taiChuDiem))).filter(Boolean);
  const cauBai = ok.flatMap(({ b, L }) => boCauBai(L, b.cap, 'Bài ' + b.so + ' · ngữ pháp trong bài', td)).filter(c => c.nhom === 'np');
  const cau = layCau(cauBai, Ns.length ? 7 : 12).concat(layCau(Ns.flatMap(N => boCauNP(N, td)), 12)).slice(0, 12);
  if (cau.length < 2) { dongHop(); thongBao('Bài này chưa đủ câu ngữ pháp – thử "Trộn" nhiều bài.'); return; }
  chayOn('🧩 ' + ten, tron(cau), { quayLai: () => onNpBai(ds, ten) });
}
const baiDaHocDen = cap => { const da = OT.bai.filter(b => b.cap <= cap); return da.length ? da : OT.tat.filter(b => b.cap === Math.min(cap, OT.capTat[OT.capTat.length - 1] || cap)); };
const npDaXemDen = cap => { const ds = (OT.np || []).filter(x => x.cap <= cap), xem = ds.filter(x => x.daXem); return xem.length >= 3 ? xem : ds; };
async function veOnTap() {
  const s = $('ot-trang'); if (!s) return;
  if (!OT) s.innerHTML = dangTai;
  OT = await api('/api/hv/on-tap');
  KHO = null; await layKho();
  const soSai = OT.sai.reduce((a, x) => a + x.cau.length, 0), den = cauDenHan(), tongSai = docLS(KS.sai, []).length;
  const S = window.KHT_SRS, srsDen = S ? S.denHan().length : 0, srsTong = S ? S.tong() : 0, srsThuoc = S ? S.thuoc() : 0;
  const yeu = dsYeu(), cd = OT.cauDich || 0;
  if (capCau == null || !OT.capTat.includes(capCau)) {
    const lt = docLS(K.lt, null), c = OT.cap.length ? OT.cap[OT.cap.length - 1] : (lt && lt.capDau) || 3;
    capCau = OT.capTat.includes(c) ? c : OT.capTat[0];
  }
  if (!nhomNp || !(OT.np || []).some(x => x.nhom === nhomNp)) nhomNp = 'h' + Math.min(4, Math.max(1, capCau || 3));
  const soLoi = den.length + cd + OT.sai.length;
  if (!tabOT) tabOT = soLoi ? 'loi' : 'tu';
  const baiCap = OT.tat.filter(b => b.cap === capCau), daCap = baiCap.filter(b => b.da).length;
  const npNhom = (OT.np || []).filter(x => x.nhom === nhomNp);
  const dong = (ic, ten, mo, nut) => `<div class="sh-o"><span class="sh-ic">${ic}</span><div><b>${ten}</b><small>${mo}</small></div>${nut || '<span class="sh-ok">✓</span>'}</div>`;
  const soTuCu = Object.keys(docLS(K.nop, {})).filter(k => k.startsWith('tu-cu/1-2/')).length;
  const TAB = [['tu', '🧠', 'Từ vựng', srsDen ? srsDen + ' đến hạn' : ''], ['np', '📗', 'Ngữ pháp', yeu.length ? yeu.length + ' yếu' : ''], ['bai', '📝', 'Theo bài', ''], ['loi', '🔁', 'Tổng hợp lỗi', soLoi ? String(soLoi) : '']];
  const npBaiHtml = () => `<div class="tab-cap">${OT.capTat.map(c => `<button class="${c === capCau ? 'dang' : ''}" data-cap="${c}">HSK ${c}</button>`).join('')}</div>
    <div class="ot-np-dau"><span class="ot-goi nho">Câu ngữ pháp, sắp xếp câu, bài tập ngữ pháp trong sách của từng bài + câu luyện của chủ điểm gắn với bài</span><button class="nut nho" id="npBaiTron">🎯 Trộn ${daCap ? 'các bài đã học' : '4 bài'}</button></div>
    <div class="ot-npb-ds">${baiCap.map(b => { const np = npCuaBai(b); return `<div class="ot-npb${b.da ? ' da' : ''}"><button data-npbai="${esc(b.bai)}"><span class="so">${b.so}</span><span class="t"><b class="zh">${esc(b.tenZh || b.ten)}</b><small>${np.length ? esc(np.map(x => String(x.ten).split(' · ')[0]).join(' · ')) : 'Ngữ pháp trong bài'}</small></span></button><a class="lk" href="${esc(b.url)}#gram" title="Xem lại phần ngữ pháp của bài">📖</a></div>`; }).join('')}</div>`;
  let nd = '';
  if (tabOT === 'tu') nd = `<div class="sh-ds">
      ${dong('🧠', `Từ mới theo lịch · ${srsDen} từ đến hạn`, `Đang theo dõi ${srsTong} từ · đã thuộc ${srsThuoc}. Hỏi lại sau 1 · 3 · 7 · 14 · 30 ngày, từ lần 2 phải gõ chữ Hán.`, srsDen ? '<button class="nut nho" id="nutSrs">Ôn ngay</button>' : '')}
      ${dong('⭐', `Từ đánh dấu sao · ${KHO.length} từ`, 'Từ bấm ☆ trong bài SGK và từ trả lời sai.', KHO.length ? '<button class="nut nho" id="nutOnKho">Ôn 10 từ</button><button class="nut phu nho" id="nutXemKho">Danh sách</button>' : '')}
      ${dong('🔤', 'Từ vựng HSK 1–2', `Mỗi lượt 15 từ, lần lượt hết sách rồi quay lại · đã ôn ${soTuCu} lượt. Từ sai tự vào ⭐.`, '<button class="nut nho phu" id="nutTuCu">Ôn 15 từ</button>')}
      ${OT.khoTu ? dong('📚', `Kho Chữ & Từ HSK 3.0 · ${OT.khoTu.denHan ? OT.khoTu.denHan + ' mục đến hạn' : 'chưa đến hạn'}`, `Đã thuộc ${OT.khoTu.tu} từ · ${OT.khoTu.chu} chữ.`, `<a class="nut${OT.khoTu.denHan ? '' : ' phu'} nho" href="${esc(OT.khoTu.url)}">${OT.khoTu.denHan ? 'Ôn ngay' : 'Mở kho'}</a>`) : ''}
    </div>`;
  else if (tabOT === 'np') nd = `
    <div class="tab-cap ot-kieu"><button class="${npKieu === 'cd' ? 'dang' : ''}" data-npk="cd">📗 Theo chủ điểm</button><button class="${npKieu === 'bai' ? 'dang' : ''}" data-npk="bai">📖 Ngữ pháp từng bài SGK</button></div>
    ${npKieu === 'bai' ? npBaiHtml() : ''}<div class="ot-yeu"${npKieu === 'bai' ? ' hidden' : ''}>
      <div class="ot-yeu-dau"><b>📉 Chủ điểm yếu</b>${yeu.length ? '<button class="nut nho" id="nutYeu">Ôn chủ điểm yếu</button>' : ''}</div>
      ${yeu.length ? `<div class="ot-yeu-ds">${yeu.slice(0, 6).map(x => `<span><b class="zh">${esc(tenCd(x.ma))}</b> <small>sai ${x.s}</small></span>`).join('')}</div>` : '<p class="ot-goi nho" style="margin:4px 0 0">Chủ điểm nào sai từ 2 lần trở lên (Ôn tập + Luyện dịch) sẽ hiện ở đây.</p>'}
    </div>
    ${(OT.np || []).length && npKieu === 'cd' ? `<div class="tab-cap">${NHOM_NP_OT.filter(([m]) => (OT.np || []).some(x => x.nhom === m)).map(([m, t]) => `<button class="${m === nhomNp ? 'dang' : ''}" data-npn="${m}">${t}</button>`).join('')}</div>
    <div class="ot-np-dau"><span class="ot-goi nho">${npNhom.length} chủ điểm · bấm để ôn câu chọn đúng, hiểu câu, dịch, sắp xếp</span><button class="nut nho" id="npTron">🎯 Trộn 10 câu · ${esc(tenNhomNp(nhomNp))}</button></div>
    <div class="ot-np-ds">${npNhom.map(x => `<button class="ot-np${x.daXem ? ' da' : ''}" data-np="${esc(x.url)}"><b>${esc(String(x.ten).split(' · ')[0])}</b><small>${esc(viNp(x.url) || String(x.ten).split(' · ').slice(1).join(' · '))}</small></button>`).join('')}</div>` : ''}`;
  else if (tabOT === 'bai') nd = `
    <div class="tab-cap">${OT.capTat.map(c => `<button class="${c === capCau ? 'dang' : ''}" data-cap="${c}">HSK ${c}</button>`).join('')}</div>
    <div class="ot-np-dau"><span class="ot-goi nho">HSK ${capCau}: ${baiCap.length} bài${daCap ? ` · ✓ đã học ${daCap}` : ''} · chọn bài để điền từ, sắp xếp câu, đua 60 giây…</span><button class="nut nho" id="nutNN">🎲 Trộn cả cấp</button></div>
    <div class="ot-bai-luoi" id="ot-cau">${baiCap.map(b => `<button class="ot-bai${b.da ? ' da' : ''}" data-on="${b.khoa}|${b.bai}"><span class="so">${b.so}</span><span class="t"><b class="zh">${esc(b.tenZh || b.ten)}</b><small>${b.tenZh ? esc(b.ten) : ''}</small></span>${b.da ? '<span class="dau">✓</span>' : ''}</button>`).join('')}</div>`;
  else nd = `${soLoi ? `<div class="ot-loi-dau"><span>Mọi câu bạn làm sai đều về đây. Đúng 2 lần liên tiếp thì rời danh sách.</span>${den.length ? '<button class="nut" id="nutSaiHn">▶ Ôn ' + Math.min(20, den.length) + ' câu sai đến hạn</button>' : ''}</div>` : `<div class="ot-loi-dau xong">${kien(true, 44)}<span><b>${tongSai ? 'Hôm nay đã hết lỗi đến hạn ✓' : 'Không có lỗi nào cần ôn ✓'}</b><br>${tongSai ? tongSai + ' câu sai đang chờ đến ngày hỏi lại – muốn ôn sớm thì bấm nút bên cạnh.' : 'Câu sai trong Ôn tập, Luyện dịch, Sách bài tập, Đề thi sẽ tự gom về đây.'}</span>${tongSai ? '<button class="nut phu nho" id="nutSaiSom">Ôn sớm ' + Math.min(20, tongSai) + ' câu</button>' : ''}</div>`}
    <div class="sh-ds">
      ${dong('📝', `Câu sai trong Ôn tập · ${den.length} câu đến hạn`, `${tongSai} câu đang theo dõi · hỏi lại sau 1 → 3 → 7 ngày.`, den.length ? '<button class="nut nho" id="nutSaiCau">Ôn ngay</button>' : '')}
      ${OT.cauDich != null ? dong('🔖', `Câu dịch sai · ${cd} câu`, 'Câu dịch sai trong Luyện dịch.', cd ? '<a class="nut nho" href="/kien-hoc-hanyu/khoa/luyen-dich/?on=1">Ôn ngay</a>' : '') : ''}
      ${dong('✏️', `Sai ở Sách bài tập / Đề thi · ${OT.sai.length} bài (${soSai} câu)`, OT.sai.slice(0, 3).map(x => esc(x.tenKhoa + ' · ' + x.ten + ' (câu ' + x.cau.slice(0, 6).join(', ') + ')')).join('<br>') || 'Chưa có', OT.sai.length ? '<button class="nut nho phu" id="nutSaiHet">Xem & làm lại</button>' : '')}
      ${dong('⭐', `Từ trả lời sai / đánh dấu sao · ${KHO.length} từ`, 'Từ làm sai và từ bấm ☆ tự vào đây.', KHO.length ? '<button class="nut nho" id="nutOnKho">Ôn 10 từ</button>' : '')}
      ${dong('📉', `Chủ điểm ngữ pháp hay sai · ${yeu.length}`, yeu.slice(0, 4).map(x => esc(tenCd(x.ma))).join(' · ') || 'Chưa có', yeu.length ? '<button class="nut nho phu" id="nutYeu">Xem</button>' : '')}
    </div>`;
  s.innerHTML = `
    <div class="ot-hero"><div><h2>🎮 Ôn tập</h2><p>Từ vựng, ngữ pháp, câu theo bài và mọi lỗi sai gom một chỗ.</p></div>
      <div class="ot-chip"><span>🧠 ${srsDen} từ đến hạn</span><span>⭐ ${KHO.length} từ</span><span>🔁 ${soLoi} lỗi cần ôn</span></div></div>
    <button class="ot-5p" id="nutNhanh"><span class="ot-5p-ic">⚡</span><span><b>5 phút rảnh</b><small>10 thẻ trộn ngẫu nhiên: từ vựng, từ ⭐, câu sai, ngữ pháp, điền từ, sắp xếp, dịch câu</small></span><span class="ot-5p-nut">Bắt đầu ▶</span></button>
    <div class="ot-tab">${TAB.map(([k, ic, t, so]) => `<button class="${k === tabOT ? 'dang' : ''}" data-tab="${k}"><span>${ic}</span>${t}${so ? `<em>${so}</em>` : ''}</button>`).join('')}</div>
    <div class="ot-tab-nd">${nd}</div>`;
  const gan = (id, fn) => { if ($(id)) $(id).onclick = fn; };
  gan('nutNhanh', moNhanh); gan('nutSrs', moSrs); gan('nutOnKho', onTuKho); gan('nutXemKho', xemKho);
  gan('nutTuCu', () => onTuCu('1-2', 15, soTuCu * 15));
  gan('nutYeu', moYeu); gan('nutNN', moOnNgauNhien); gan('nutSaiHet', xemSaiHet);
  const onSai = () => chayOn('🔁 Câu sai đến hạn', tron(den).slice(0, 20).map(x => x.q), { onSai: true, quayLai: () => { dongHop(); veOnTap(); } });
  gan('nutSaiHn', onSai); gan('nutSaiCau', onSai);
  gan('nutSaiSom', () => chayOn('🔁 Ôn sớm câu sai', tron(docLS(KS.sai, [])).slice(0, 20).map(x => x.q), { onSai: true, quayLai: () => { dongHop(); veOnTap(); } }));
  s.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { tabOT = b.dataset.tab; veOnTap(); });
  s.querySelectorAll('[data-npk]').forEach(b => b.onclick = () => { npKieu = b.dataset.npk; veOnTap(); });
  s.querySelectorAll('[data-npbai]').forEach(b => b.onclick = () => { const x = baiCap.find(y => y.bai === b.dataset.npbai); onNpBai([x], 'Bài ' + x.so + ' · ' + (x.tenZh || x.ten)); });
  gan('npBaiTron', () => { const da = baiCap.filter(b => b.da); onNpBai(tron(da.length ? da : baiCap).slice(0, 4), 'Trộn ngữ pháp HSK ' + capCau + (da.length ? ' · bài đã học' : '')); });
  s.querySelectorAll('[data-cap]').forEach(b => b.onclick = () => { capCau = +b.dataset.cap; veOnTap(); });
  s.querySelectorAll('[data-npn]').forEach(b => b.onclick = () => { nhomNp = b.dataset.npn; veOnTap(); });
  s.querySelectorAll('[data-on]').forEach(b => b.onclick = () => { const [k, bai] = b.dataset.on.split('|'); onTu(k, bai); });
  s.querySelectorAll('[data-np]').forEach(b => b.onclick = () => onCauNP([npNhom.find(x => x.url === b.dataset.np)], b.querySelector('b').textContent));
  gan('npTron', () => onCauNP(tron(npNhom).slice(0, 6), 'Trộn ' + tenNhomNp(nhomNp)));
}
// 📗 Ôn câu ngữ pháp: 1 chủ điểm hoặc trộn nhiều chủ điểm
async function onCauNP(ds, ten) {
  PHIEN++;
  ds = ds.filter(Boolean);
  moHop(`<div class="hop-dau"><h3>📗 ${esc(ten)}</h3>${nutDong}</div>${dangTai}`);
  const Ns = (await Promise.all(ds.map(x => taiChuDiem(x.url)))).filter(Boolean);
  const cau = layCau(Ns.flatMap(N => boCauNP(N, new Set())), 10);
  if (cau.length < 2) { dongHop(); thongBao('Chủ điểm này chưa có đủ câu luyện – thử chủ điểm khác hoặc "Trộn 10 câu".'); return; }
  chayOn('📗 ' + ten, cau, { quayLai: () => onCauNP(ds, ten) });
}
function xemSaiHet() {
  PHIEN++;
  moHop(`<div class="hop-dau"><h3>🔁 Ôn câu sai</h3>${nutDong}</div>${OT.sai.map(x => `<div class="sai-dong"><span><b>${esc(x.tenKhoa)} · ${esc(x.ten)}</b><small>Câu ${esc(x.cau.slice(0, 20).join(', '))}${x.cau.length > 20 ? '…' : ''} · lần cuối ${x.phanTram}%</small></span><a class="nut phu nho" href="${esc(x.url)}">Làm lại</a></div>`).join('')}`);
}

// ---------- ⭐ Từ khó của tôi ----------
let KHO = null; // danh sách {zh, py, vi}
async function layKho() { if (!KHO) KHO = (await api('/api/hv/tu-kho')).tu; return KHO; }
const laKho = zh => !!(KHO && KHO.some(x => x.zh === zh));
async function datKho(w, bo) {
  const r = await api('/api/hv/tu-kho', { zh: w.zh, py: w.py, vi: w.vi, bo: !!bo });
  KHO = r.tu;
  thongBao(bo ? 'Đã bỏ khỏi Từ khó' : '⭐ Đã thêm vào Từ khó', 1500);
  if ($('soKho')) $('soKho').textContent = KHO.length + ' từ';
}
const nutSao = w => `<button class="nut-sao ${laKho(w.zh) ? 'co' : ''}" data-sao="${esc(JSON.stringify({ zh: w.zh, py: w.py, vi: w.vi }))}" title="Từ khó">${laKho(w.zh) ? '⭐' : '☆'}</button>`;
function ganSao(goc) {
  goc.querySelectorAll('[data-sao]').forEach(b => b.onclick = async e => {
    e.preventDefault(); e.stopPropagation();
    const w = JSON.parse(b.dataset.sao), bo = laKho(w.zh);
    await datKho(w, bo);
    b.classList.toggle('co', !bo); b.textContent = bo ? '☆' : '⭐';
  });
}
async function onTuKho() {
  const r = await api('/api/hv/tu-kho?on=1');
  if (!r.cau.length) { thongBao('Chưa có từ khó nào. Bấm ☆ trên thẻ từ vựng trong bài hoặc khi ôn tập để đánh dấu nhé!'); return false; }
  chayQuiz('⭐ Ôn từ khó', r.cau, false, true);
  return true;
}
async function xemKho() {
  PHIEN++;
  const ds = await layKho();
  moHop(`<div class="hop-dau"><h3>⭐ Từ khó của tôi</h3>${nutDong}</div>
    ${ds.length ? `<p class="mo" style="margin:0 0 10px;font-size:14px">${ds.length} từ · bấm ⭐ để bỏ khỏi danh sách</p><div class="tu-ds">${ds.map(w => `<div class="tu-dong"><span class="zh">${esc(w.zh)}</span><span class="g"><small>${esc(w.py)}</small><span>${esc(w.vi)}</span></span>
      <button class="nut-loa" data-doc="${esc(w.zh)}" title="Nghe">🔊</button>${nutSao(w)}</div>`).join('')}</div>
      <div style="display:flex;justify-content:flex-end;margin-top:14px"><button class="nut" id="khoOn">Ôn các từ này</button></div>`
      : '<p class="trong">Chưa có từ nào. Bấm ☆ trên thẻ từ vựng trong bài Sách giáo khoa hoặc ở câu ôn tập.</p>'}`);
  $('ot-hop-nd').querySelectorAll('[data-doc]').forEach(b => b.onclick = () => doc(b.dataset.doc));
  ganSao($('ot-hop-nd'));
  if ($('khoOn')) $('khoOn').onclick = onTuKho;
}

// ---------- Ôn tập theo nội dung bài giảng (đọc thẳng /khoa/<khóa>/bai-xx/data.js) ----------
const BAI_DL = {};
async function taiDuLieuBai(url) {
  if (!url) return null;
  if (BAI_DL[url] !== undefined) return BAI_DL[url];
  try {
    const r = await fetch(url.replace(/\/?$/, '/') + 'data.js', { cache: 'force-cache' });
    if (!r.ok) throw new Error(r.status);
    const w = new Function('window', (await r.text()) + '\n;return window;')({});
    const L = Object.values(w).find(x => x && typeof x === 'object' && (x.vocab || x.grammar)) || null;
    BAI_DL[url] = L;
  } catch (e) { BAI_DL[url] = null; }
  return BAI_DL[url];
}
const DAU_CAU = /[。！？!?，,；;：:、…“”"'（）()《》\s]/;
const sachZh = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, '').trim();
const phanNP = zh => sachZh(zh).replace(/[（(][^）)]*[）)]/g, '').split(/……|…|\.\.\.|～|~/).map(x => x.trim()).filter(Boolean);
function tachCau(cau, tuDien) {
  const s = sachZh(cau), cuoi = (s.match(/[。！？!?]+$/) || [''])[0], than = s.slice(0, s.length - cuoi.length);
  const dai = Math.min(6, Math.max(...[...tuDien].map(x => x.length), 1));
  const o = []; let i = 0;
  while (i < than.length) {
    let lay = 1;
    if (!DAU_CAU.test(than[i])) for (let n = Math.min(dai, than.length - i); n > 1; n--) if (tuDien.has(than.slice(i, i + n))) { lay = n; break; }
    let manh = than.slice(i, i + lay); i += lay;
    while (i < than.length && DAU_CAU.test(than[i])) manh += than[i++];
    o.push(manh);
  }
  let m = [];
  o.forEach(x => { const t = m[m.length - 1]; if (t && x.length === 1 && t.length === 1 && !DAU_CAU.test(t)) m[m.length - 1] = t + x; else m.push(x); });
  while (m.length > 9) { let k = 0, nho = 99; for (let j = 0; j < m.length - 1; j++) { const n = m[j].length + m[j + 1].length; if (n < nho) { nho = n; k = j; } } m.splice(k, 2, m[k] + m[k + 1]); }
  return m.length >= 3 ? { manh: m, cuoi } : null;
}
function boCauBai(L, cap, tenBai, tuDien) {
  const cau = [];
  const vocab = (L.vocab || []).filter(w => w.zh), gram = (L.grammar || []).filter(g => g.zh);
  const tuBai = vocab.map(w => sachZh(w.zh));
  const nguon = tenBai ? '<small class="gm-nguon">' + esc(tenBai) + '</small>' : '';
  vocab.forEach(w => (w.examples || []).forEach(e => {
    const zh = sachZh(e.zh), t = sachZh(w.zh);
    if (!t || zh.indexOf(t) < 0 || zh.length > 40) return;
    const sai = tron(tuBai.filter(x => x !== t && zh.indexOf(x) < 0 && Math.abs(x.length - t.length) <= 1)).slice(0, 3);
    if (sai.length < 3) return;
    const lc = tron([t, ...sai]);
    cau.push({ kieu: 'chon', nhom: 'tu', loai: '📝 Điền từ vào câu', hoi: `<div class="gm-cau zh">${esc(zh.replace(t, '＿＿'))}</div>`, goiY: e.vi, chon: lc, dung: lc.indexOf(t), zhChon: 1,
      giai: `<b class="zh">${esc(zh)}</b><br>${esc(e.vi || '')}${w.vi ? `<br><span class="mo">${esc(t)} ${esc(w.py || '')}: ${esc(w.vi)}</span>` : ''}`, nguon });
  }));
  const diem = gram.map(g => ({ g, phan: phanNP(g.zh) })).filter(x => x.phan.length && x.phan.length <= 3 && x.phan.every(p => p.length <= 6));
  const ssCua = g => (g.compare || []).map(c => sachZh((c.zh || '').split(/[：:]/)[0])).filter(x => x && x.length <= 6 && /\p{Script=Han}/u.test(x));
  diem.forEach(({ g, phan }) => (g.examples || []).forEach(e => {
    const zh = sachZh(e.zh);
    let pos = 0, che = zh, duoc = true;
    for (const p of phan) { const i = che.indexOf(p, pos); if (i < 0) { duoc = false; break; } che = che.slice(0, i) + '＿＿' + che.slice(i + p.length); pos = i + 2; }
    if (!duoc) return;
    const dung = phan.join(' … ');
    let sai = diem.filter(x => x.g !== g && x.phan.length === phan.length).map(x => x.phan.join(' … '));
    if (phan.length === 1) sai = sai.concat(ssCua(g), ...diem.filter(x => x.g !== g).map(x => ssCua(x.g)));
    sai = tron([...new Set(sai)].filter(x => x !== dung && zh.indexOf(x.replace(/ … /g, '')) < 0)).slice(0, 3);
    if (sai.length < 2) return;
    const lc = tron([dung, ...sai]);
    cau.push({ kieu: 'chon', nhom: 'np', loai: '🧩 Ngữ pháp', hoi: `<div class="gm-cau zh">${esc(che)}</div>`, goiY: e.vi, chon: lc, dung: lc.indexOf(dung), zhChon: 1,
      giai: `<b class="zh">${esc(zh)}</b><br>${esc(e.vi || '')}<br><span class="mo">📐 ${esc(sachZh(g.zh))}${g.vi ? ': ' + esc(g.vi) : ''}${g.formula ? '<br>' + esc(g.formula) : ''}</span>`, nguon });
  }));
  const vd = [...gram.flatMap(g => (g.examples || []).map(e => ({ e, nhom: 'np' }))), ...vocab.flatMap(w => (w.examples || []).map(e => ({ e, nhom: 'tu' })))];
  vd.forEach(({ e, nhom }) => {
    const zh = sachZh(e.zh); if (zh.length < (cap <= 2 ? 5 : 8) || zh.length > 30) return;
    const t = tachCau(zh, tuDien); if (!t || t.manh.length < 4) return;
    cau.push({ kieu: 'xep', nhom: nhom === 'np' ? 'np' : 'xep', loai: '🔀 Sắp xếp câu', goiY: e.vi, manh: t.manh, cuoi: t.cuoi, dapAn: zh, nguon });
  });
  const ex = L.exercises || {};
  if (ex.A && Array.isArray(ex.A.items) && Array.isArray(ex.A.bank)) ex.A.items.forEach(it => {
    const a = sachZh(it.a); if (!a || !it.q) return;
    const sai = tron(ex.A.bank.map(sachZh).filter(x => x && x !== a)).slice(0, 3); if (sai.length < 2) return;
    const lc = tron([a, ...sai]);
    cau.push({ kieu: 'chon', nhom: 'tu', loai: '📘 Bài tập trong sách', hoi: `<div class="gm-cau zh">${esc(sachZh(it.q).replace(/_{2,}|＿+/g, '＿＿'))}</div>`, chon: lc, dung: lc.indexOf(a), zhChon: 1,
      giai: `<b class="zh">${esc(sachZh(it.q).replace(/_{2,}|＿+/g, a))}</b>`, nguon });
  });
  if (ex.B && Array.isArray(ex.B.items)) ex.B.items.forEach(it => {
    const a = sachZh(it.a), opts = (it.opts || []).map(sachZh); if (!a || opts.indexOf(a) < 0) return;
    const lc = tron(opts);
    cau.push({ kieu: 'chon', nhom: 'np', loai: '📘 Bài tập trong sách', hoi: `<div class="gm-cau zh">${esc(sachZh(it.q).replace(/_{2,}|＿+/g, '＿＿'))}</div>`, chon: lc, dung: lc.indexOf(a), zhChon: 1,
      giai: `<b class="zh">${esc(sachZh(it.q).replace(/_{2,}|＿+/g, a))}</b>`, nguon });
  });
  return cau;
}
// ---------- Ngữ pháp 1–4: bài tập của từng chủ điểm (np/hX-YY.js, window.NP) ----------
async function taiChuDiem(url) {
  const u = String(url || '').replace(/\.html$/, '.js');
  if (BAI_DL[u] !== undefined) return BAI_DL[u];
  try {
    const r = await fetch(u, { cache: 'force-cache' }); if (!r.ok) throw new Error(r.status);
    const w = {}; new Function('window', await r.text())(w); BAI_DL[u] = w.NP || null;
    if (BAI_DL[u]) BAI_DL[u].__ma = u.split('/').pop().replace(/\.js$/, '');
  } catch (e) { BAI_DL[u] = null; }
  return BAI_DL[u];
}
const gonNP = s => sachZh(s).replace(/\.{2,}|…+|……/g, '…');
function boCauNP(N, tuDien) {
  const cau = [], nguon = `<small class="gm-nguon">📗 Ngữ pháp HSK ${esc(N.level)} · ${esc(N.zh)} ${esc(N.vi || '')}</small>`;
  const td = new Set(tuDien); Object.keys(N.pinyin || {}).forEach(k => { const t = sachZh(k); if (/^\p{Script=Han}{2,4}$/u.test(t)) td.add(t); });
  const tachGoiY = q => { const m = String(q).match(/^(.*?)\s*[（(]([^（()）]*)[）)]\s*$/); return m ? [m[1].trim(), m[2].trim()] : [String(q).trim(), '']; };
  const nhomCua = () => [...(N.exercises || []), ...(N.extra || []).flatMap(x => x.exercises || [])];
  const truoc = cau.length;
  nhomCua().forEach(g => {
    const tieuDe = String(g.title || '').replace(/^Bài \d+[:.]\s*/, '').replace(/\(.*$/, '').trim(), items = g.items || [];
    const mc = tieuDe.match(/^Chọn (.+?)(?: điền vào chỗ trống| cho phù hợp)?$/);
    if (mc && !/đúng\/sai/.test(tieuDe)) {
      const lua = mc[1].split(/\s*\/\s*|\s+hay\s+/).map(x => x.trim()).filter(Boolean);
      items.forEach(it => {
        const [q, goi] = tachGoiY(it.q), a = gonNP(it.a);
        let chon = lua, hoi = q;
        if (!/_{2,}/.test(q)) { if (!/\s\/\s/.test(q)) return; chon = q.split(/\s*\/\s*/).map(x => x.trim()); hoi = ''; }
        const dung = chon.findIndex(x => { const g2 = gonNP(x); return g2 === a || a.startsWith(g2.replace(/…$/, '')) && g2.length >= 1 && chon.filter(y => a.startsWith(gonNP(y).replace(/…$/, ''))).length === 1; });
        if (dung < 0) return;
        cau.push({ kieu: 'chon', nhom: 'np', loai: '📗 Ngữ pháp', hoi: (hoi ? `<div class="gm-cau zh">${esc(sachZh(hoi).replace(/_{2,}/g, '＿＿'))}</div>` : '<p style="font-weight:600;margin:8px 0 0">Câu nào đúng?</p>') + (goi ? `<p class="mo" style="margin:6px 0 0">(${esc(goi)})</p>` : ''),
          chon, dung, zhChon: 1, giai: `<b class="zh">${esc(it.a)}</b>`, nguon });
      });
      return;
    }
    if (/^Dịch sang tiếng Việt/.test(tieuDe)) items.forEach((it, k) => {
      const sai = tron(items.filter((x, j) => j !== k && x.a && x.a !== it.a).map(x => x.a)).slice(0, 3); if (sai.length < 2) return;
      const lc = tron([it.a, ...sai]);
      cau.push({ kieu: 'chon', nhom: 'np', loai: '📗 Ngữ pháp · hiểu câu', hoi: `<div class="gm-cau zh">${esc(sachZh(it.q))}</div><p class="mo" style="margin:6px 0 0">Câu này nghĩa là gì?</p>`, chon: lc, dung: lc.indexOf(it.a), giai: `<b class="zh">${esc(sachZh(it.q))}</b><br>${esc(it.a)}`, nguon });
    });
    if (/^Dịch sang tiếng Trung/.test(tieuDe)) items.forEach(it => {
      const zh = sachZh(String(it.a).split(/\s*\/\s*/)[0]); if (zh.length < 4 || zh.length > 30 || !/\p{Script=Han}/u.test(zh)) return;
      const t = tachCau(zh, td); if (!t || t.manh.length < 3) return;
      cau.push({ kieu: 'xep', nhom: 'np', loai: '📗 Ngữ pháp · dịch câu', goiY: it.q, manh: t.manh, cuoi: t.cuoi, dapAn: zh, nguon });
    });
    if (/^Sắp xếp câu/.test(tieuDe)) items.forEach(it => {
      const manh = String(it.q).split('/').map(sachZh).filter(Boolean), zh = sachZh(String(it.a).split(/\s*\/\s*/)[0]), cuoi = (zh.match(/[。！？!?]+$/) || [''])[0];
      const than = zh.slice(0, zh.length - cuoi.length).replace(/[，,]/g, ''), xep = s => [...s].sort().join('');
      if (manh.length < 3 || xep(manh.join('').replace(/[，,]/g, '')) !== xep(than)) return;
      cau.push({ kieu: 'xep', nhom: 'np', loai: '📗 Ngữ pháp · sắp xếp câu', goiY: 'Sắp xếp thành câu đúng', manh: manh.map(x => x.replace(/[，,]/g, '')), cuoi, dapAn: than + cuoi, nguon });
    });
  });
  if (N.__ma) for (let j = truoc; j < cau.length; j++) cau[j].cd = N.__ma;
  return cau;
}
const tuDienCua = Ls => { const s = new Set(); Ls.forEach(L => { (L.vocab || []).forEach(w => s.add(sachZh(w.zh))); (L.quick || []).forEach(w => s.add(sachZh(w.zh))); (L.grammar || []).forEach(g => phanNP(g.zh).forEach(p => s.add(p))); }); s.delete(''); return s; };
function layCau(ds, n, nhom) {
  const theo = {}; tron(ds).filter(c => !nhom || nhom.includes(c.nhom)).forEach(c => (theo[c.loai] = theo[c.loai] || []).push(c));
  const ra = [], loai = tron(Object.keys(theo));
  while (ra.length < n && loai.some(k => theo[k].length)) for (const k of loai) { if (ra.length >= n) break; const c = theo[k].shift(); if (c) ra.push(c); }
  return tron(ra);
}
// Chạy một lượt câu hỏi (chọn đáp án / sắp xếp câu). opt.giay: đua giờ
function chayOn(ten, ds, opt) {
  opt = opt || {};
  let i = 0, dung = 0, sai = 0, dh = null, daXong = false;
  const het = opt.giay ? Date.now() + opt.giay * 1000 : 0, conMo = phienMoi();
  const hn = () => $('ot-hop-nd');
  const xong = () => { if (daXong) return; daXong = true; clearInterval(dh); if (opt.xong) return opt.xong(dung, het ? dung + sai : ds.length); ketGame(ten, dung, het ? 0 : ds.length, het ? `Đúng ${dung} câu, sai ${sai} câu trong ${opt.giay} giây` : '', opt.quayLai, het ? 'kht_ot_kl2|' + ten : null); };
  const dau = () => het
    ? `<div class="qz-dau"><span class="mo" style="font-size:14px" id="gmGio">⏱ ${opt.giay}</span><span class="thanh"><i id="gmThanh" style="width:100%"></i></span><span class="mo" style="font-size:14px">✅ ${dung} · ❌ ${sai}</span></div>`
    : `<div class="qz-dau"><span class="mo" style="font-size:14px">${i + 1}/${ds.length}</span><span class="thanh"><i style="width:${i / ds.length * 100}%"></i></span><span class="mo" style="font-size:14px">✅ ${dung}</span></div>`;
  const tiep = (dg, cho) => { if (dg) dung++; else sai++; meo(dg); try { ghiCauSai(ds[i], dg, opt); } catch (e) {} setTimeout(() => { if (daXong || !conMo()) return; i++; if (het && Date.now() >= het) return xong(); if (!het && i >= ds.length) return xong(); if (het && i >= ds.length) { ds = ds.concat(tron(ds)); } ve(); }, cho); };
  const goiY = q => q.goiY && !opt.anGoiY ? `<details class="gm-goiy"><summary>💡 Xem nghĩa câu</summary>${esc(q.goiY)}</details>` : '';
  const ve = () => {
    const q = ds[i], dauHop = `<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div>` + dau();
    if (q.kieu === 'xep') {
      const o = tron(q.manh.map((t, k) => ({ t, k }))); let da = [];
      moHop(dauHop + `<div class="qz-hoi" style="padding-bottom:8px"><small class="mo">${q.loai}</small>${q.nguon || ''}<p style="font-size:17px;font-weight:600;margin:8px 0">${esc(q.goiY || 'Sắp xếp thành câu đúng')}</p>
        <div class="gm-xep" id="gmDap"><span class="mo">Bấm các cụm từ theo đúng thứ tự…</span></div></div>
        <div class="gm-chu" id="gmManh">${o.map((x, j) => `<button class="gm-o zh gm-manh" data-j="${j}">${esc(x.t)}</button>`).join('')}</div>
        <div style="display:flex;gap:8px;justify-content:center;margin-top:12px"><button class="nut phu nho" id="gmXoa">↺ Xếp lại</button><button class="nut nho" id="gmKt" disabled>Kiểm tra</button></div>`);
      const veDap = () => { $('gmDap').innerHTML = da.length ? da.map(j => `<button class="gm-o zh gm-manh" data-bo="${j}">${esc(o[j].t)}</button>`).join('') + (da.length === o.length ? `<span class="zh">${esc(q.cuoi)}</span>` : '') : '<span class="mo">Bấm các cụm từ theo đúng thứ tự…</span>';
        $('gmDap').querySelectorAll('[data-bo]').forEach(b => b.onclick = () => { const j = +b.dataset.bo; da = da.filter(x => x !== j); $('gmManh').querySelector(`[data-j="${j}"]`).disabled = false; veDap(); });
        $('gmKt').disabled = da.length !== o.length; };
      $('gmManh').querySelectorAll('[data-j]').forEach(b => b.onclick = () => { da.push(+b.dataset.j); b.disabled = true; veDap(); });
      $('gmXoa').onclick = () => { da = []; $('gmManh').querySelectorAll('[data-j]').forEach(b => { b.disabled = false; }); veDap(); };
      $('gmKt').onclick = () => {
        const dg = da.map(j => o[j].t).join('') + q.cuoi === q.dapAn;
        $('gmDap').classList.add(dg ? 'dung' : 'sai'); $('gmKt').disabled = true; $('gmXoa').disabled = true;
        $('gmDap').querySelectorAll('button').forEach(b => { b.disabled = true; });
        $('gmDap').insertAdjacentHTML('afterend', `<div class="gm-giai ${dg ? 'dung' : 'sai'}">${dg ? '✓ Chính xác!' : '✗ Câu đúng:'} <b class="zh">${esc(q.dapAn)}</b></div>`);
        tiep(dg, dg ? 1300 : 3200);
      };
      return;
    }
    if (q.kieu === 'go') { // gõ chữ Hán (ôn từ – nhớ chủ động)
      moHop(dauHop + `<div class="qz-hoi" style="padding-bottom:10px"><small class="mo">${q.loai}</small>${q.hoi}
        <div class="gm-go"><input id="gmGo" class="zh" autocomplete="off" placeholder="Gõ chữ Hán (bộ gõ pinyin)…"><button class="nut nho" id="gmGoKt">Kiểm tra</button></div>
        <div style="display:flex;gap:12px;justify-content:center;align-items:center;margin-top:6px;flex-wrap:wrap">
          <button class="lk" id="gmGoLoa" type="button">🔊 Nghe từ</button>
          ${q.py ? `<button class="lk" id="gmGoPy" type="button">💡 Gợi ý pinyin</button>` : ''}
        </div></div><div id="gmGiai"></div>`);
      const o = $('gmGo'); o.focus();
      const chuan = s => String(s || '').replace(/[\s，。！？、,.!?…·]/g, '');
      if ($('gmGoLoa')) $('gmGoLoa').onclick = () => doc(q.dapAn);
      if ($('gmGoPy')) $('gmGoPy').onclick = function () { this.outerHTML = `<span class="py">${esc(q.py)}</span>`; };
      const kt = () => {
        if (!o.value.trim()) return;
        const dg = chuan(o.value) === chuan(q.dapAn);
        o.disabled = true; $('gmGoKt').disabled = true; o.classList.add(dg ? 'dung' : 'sai');
        $('gmGiai').innerHTML = `<div class="gm-giai ${dg ? 'dung' : 'sai'}">${dg ? '✓ Chính xác!' : '✗ Đáp án:'} <b class="zh">${esc(q.dapAn)}</b> ${esc(q.py || '')}</div>`;
        doc(q.dapAn);
        tiep(dg, dg ? 1300 : 3400);
      };
      $('gmGoKt').onclick = kt; o.onkeydown = e => { if (e.key === 'Enter' && !e.isComposing) kt(); };
      return;
    }
    moHop(dauHop + `<div class="qz-hoi" style="padding-bottom:12px"><small class="mo">${q.loai}</small>${q.nguon || ''}${q.hoi}${q.srs ? `<div style="margin-top:6px"><button class="lk" id="gmChonLoa" type="button">🔊 Nghe phát âm</button></div>` : ''}${goiY(q)}</div>
      <div class="qz-chon">${q.chon.map((c, k) => `<button data-c="${k}">${q.zhChon ? `<span class="zh">${esc(c)}</span>` : esc(c)}</button>`).join('')}</div><div id="gmGiai"></div>`);
    if ($('gmChonLoa') && q.srs) $('gmChonLoa').onclick = () => doc(q.srs);
    hn().querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const k = +b.dataset.c, dg = k === q.dung;
      hn().querySelectorAll('[data-c]').forEach((x, j) => { x.disabled = true; if (j === q.dung) x.classList.add('dung'); else if (j === k) x.classList.add('sai'); });
      if (q.giai && !het) $('gmGiai').innerHTML = `<div class="gm-giai ${dg ? 'dung' : 'sai'}">${q.giai}</div>`;
      if (q.srs) doc(q.srs);
      tiep(dg, het ? (dg ? 350 : 1100) : dg ? 1500 : 3200);
    });
  };
  if (het) dh = setInterval(() => {
    if (!conMo()) { clearInterval(dh); return; }
    const con = Math.max(0, het - Date.now()); if ($('gmGio')) { $('gmGio').textContent = '⏱ ' + Math.ceil(con / 1000); $('gmThanh').style.width = con / (opt.giay * 10) + '%'; }
    if (!con) xong();
  }, 250);
  ve();
}

const cauChuoi = r => `🔥 Đã làm thử thách hôm nay · chuỗi ${r.chuoi.hienTai} ngày liên tiếp`;
async function batDauThachThuc() {
  PHIEN++;
  moHop(`<div class="hop-dau"><h3>🐜 Thử thách mỗi ngày</h3>${nutDong}</div>${dangTai}`);
  const d = await api('/api/hv/thu-thach');
  if (!d.cau.length) { dongHop(); thongBao('Chưa có từ để ôn – học một bài Sách giáo khoa trước nhé.'); return; }
  let them = [];
  const bo = baiOn(), capCao = Math.max(0, ...bo.map(b => b.cap));
  if (capCao >= 3) {
    const bs = tron(bo.filter(b => b.cap >= 3)).slice(0, 2), Ls = (await Promise.all(bs.map(b => taiDuLieuBai(b.url)))).filter(Boolean);
    const td = tuDienCua(Ls); them = layCau(Ls.flatMap((L, j) => boCauBai(L, bs[j].cap, '', td)), 3, ['np', 'tu']);
  }
  const cau = [...d.cau.map(q => ({ kieu: 'chon', nhom: 'tu', loai: '🧠 Từ vựng', hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:40px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div><div class="py">${esc(q.py)}</div>` : `<div class="vi" style="font-size:24px;font-weight:700">${esc(q.hoi)}</div>`,
    chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh' })), ...them];
  chayOn('🐜 Thử thách mỗi ngày', cau, { xong: async (dung, tong) => {
    const r = await api('/api/hv/thu-thach', { dung, tong });
    moHop(`<div class="hop-dau"><h3>🐜 Thử thách mỗi ngày</h3>${nutDong}</div><div class="qz-ket">${kien(dung >= tong * .6, 110)}<div><b>${dung}/${tong}</b></div>
      <p style="font-size:17px">${dung === tong ? '太棒了！Tuyệt vời, đúng hết!' : dung >= tong * .6 ? '很好！Rất tốt!' : '加油！Ôn thêm chút nữa nhé!'}</p><p class="mo">${cauChuoi(r)}</p><button class="nut" data-dong>Xong</button></div>`);
    veOnTap();
  } });
}

// Bấm 1 bài → chọn trò chơi (HSK 3–6: trò theo câu/ngữ pháp lên đầu)
async function onTu(khoa, bai) {
  PHIEN++;
  const b0 = (OT && OT.tat.find(x => x.khoa === khoa && x.bai === bai)) || {}, cap = b0.cap || 1;
  moHop(`<div class="hop-dau"><h3>📖 ${esc(b0.tenZh || b0.ten || '')}</h3>${nutDong}</div>${dangTai}`);
  let d; try { d = await api(`/api/hv/on-tu?khoa=${encodeURIComponent(khoa)}&bai=${encodeURIComponent(bai)}`); } catch (e) { dongHop(); thongBao(e.message); return; }
  const L = await taiDuLieuBai(b0.url), cauBai = L ? boCauBai(L, cap, '', tuDienCua([L])) : [];
  const dem = f => cauBai.filter(f).length;
  const tu = (d.tu || []).filter(w => w.zh && w.vi), nhieu = (d.nhieu || []).filter(w => w.zh && w.vi);
  const coGiong = 'speechSynthesis' in window, coThanh = tu.filter(w => bienThanh(w.py).length >= 3).length >= 3, coGhep = tu.filter(w => hanCua(w.zh).length >= 2).length >= 3;
  const nCau = dem(c => c.loai === '📝 Điền từ vào câu'), nNp = dem(c => c.loai === '🧩 Ngữ pháp'), nXep = dem(c => c.kieu === 'xep'), nBt = dem(c => c.loai === '📘 Bài tập trong sách');
  const KHO_TRO = [
    ['tron', '🎯', 'Tổng hợp cả bài', 'Trộn điền từ, ngữ pháp, sắp xếp câu, bài tập sách – 10 câu', cauBai.length >= 5],
    ['cau', '📝', 'Điền từ vào câu', `Câu ví dụ trong bài, chọn từ đúng · ${nCau} câu`, nCau >= 3],
    ['np', '🧩', 'Ngữ pháp', `Điền điểm ngữ pháp vào câu · ${nNp} câu`, nNp >= 2],
    ['xep', '🔀', 'Sắp xếp câu', `Xếp cụm từ thành câu đúng · ${nXep} câu`, nXep >= 2],
    ['bt', '📘', 'Bài tập trong sách', `Câu điền từ / chọn từ của bài · ${nBt} câu`, nBt >= 2],
    ['dua2', '⏱', 'Đua 60 giây', 'Điền từ & ngữ pháp, trả lời càng nhiều càng tốt', nCau + nNp + nBt >= 5]
  ];
  const DE = [
    ['quiz', '🧠', 'Trắc nghiệm nghĩa', 'Xem chữ chọn nghĩa, xem nghĩa chọn chữ', tu.length >= 2],
    ['noi', '🔗', 'Nối cặp', 'Nối chữ Hán với nghĩa', tu.length >= 3],
    ['nghe', '🎧', 'Nghe chọn chữ', 'Nghe đọc, chọn chữ Hán đúng', coGiong && tu.length >= 3],
    ['thanh', '🎵', 'Chọn thanh điệu', 'Chọn pinyin đúng dấu thanh', coThanh],
    ['ghep', '🧱', 'Ghép chữ thành từ', 'Xem nghĩa, bấm chữ theo đúng thứ tự', coGhep],
    ['dua', '⚡', 'Đúng hay sai 60 giây', 'Nghĩa của từ đúng hay sai', tu.length >= 4]
  ];
  const nut = ([k, ic, ten, mt, co]) => `<button class="the game" data-tro="${k}" ${co ? '' : 'disabled'}><span class="ic">${ic}</span><span><b>${ten}</b><small>${co ? mt : k === 'nghe' ? 'Máy này chưa đọc được tiếng Trung' : 'Bài này chưa đủ nội dung cho trò này'}</small></span></button>`;
  const khoTruoc = cap >= 3;
  const khoiKho = `<h4 class="gm-nhom">${khoTruoc ? '💪 Luyện theo câu & ngữ pháp' : '💪 Nâng cao: câu & ngữ pháp'}</h4><div class="gm-chon">${KHO_TRO.map(nut).join('')}</div>`;
  const khoiDe = `<h4 class="gm-nhom">${khoTruoc ? '🌱 Ôn nhanh từ vựng' : '🌱 Từ vựng'}</h4><div class="gm-chon">${DE.map(nut).join('')}</div>`;
  moHop(`<div class="hop-dau"><h3>📖 ${esc(d.ten)}</h3>${nutDong}</div><p class="mo" style="margin:0 0 4px">${tu.length} từ · ${(L && L.grammar || []).length} điểm ngữ pháp · chọn một trò chơi:</p>
    ${khoTruoc ? khoiKho + khoiDe : khoiDe + khoiKho}`);
  $('ot-hop-nd').querySelectorAll('[data-tro]').forEach(b => b.onclick = () => {
    const ten = '📖 ' + d.ten, k = b.dataset.tro, quayLai = () => onTu(khoa, bai);
    if (k === 'quiz') return chayQuiz(ten, d.cau, false);
    if (k === 'tron') return chayOn(ten, layCau(cauBai, 10), { quayLai });
    if (k === 'cau') return chayOn(ten, layCau(cauBai.filter(c => c.loai === '📝 Điền từ vào câu'), 10), { quayLai });
    if (k === 'np') return chayOn(ten, layCau(cauBai.filter(c => c.loai === '🧩 Ngữ pháp'), 10), { quayLai });
    if (k === 'xep') return chayOn(ten, layCau(cauBai.filter(c => c.kieu === 'xep'), 8), { quayLai });
    if (k === 'bt') return chayOn(ten, layCau(cauBai.filter(c => c.loai === '📘 Bài tập trong sách'), 10), { quayLai });
    if (k === 'dua2') return chayOn(ten, tron(cauBai.filter(c => c.kieu === 'chon')), { quayLai, giay: 60, anGoiY: true });
    ({ noi: gameNoi, nghe: gameNghe, thanh: gameThanh, ghep: gameGhep, dua: gameDua })[k](ten, tu, nhieu.length >= 8 ? nhieu : tu, quayLai);
  });
}

// 🎲 Ôn ngẫu nhiên: trộn các bài đã học của một cấp
const onNN = { nhom: 'tron', so: 10 };
const npCuaCap = cap => { const ds = (OT.np || []).filter(x => x.cap === cap), da = ds.filter(x => x.daXem); return { ds: da.length ? da : ds, daXem: da.length }; };
function moOnNgauNhien() {
  PHIEN++;
  const caps = OT.capTat.slice();
  if (!caps.length) { thongBao('Chưa có bài Sách giáo khoa nào.'); return; }
  const baiCap = c => { const da = OT.bai.filter(b => b.cap === c); return da.length ? da : OT.tat.filter(b => b.cap === c); };
  if (!onNN.cap || !caps.includes(onNN.cap)) onNN.cap = caps[caps.length - 1];
  const ve = () => {
    const soDa = OT.bai.filter(b => b.cap === onNN.cap).length, np = npCuaCap(onNN.cap);
    const moTaNp = !np.ds.length ? '' : np.daXem ? ` · ${np.daXem} chủ điểm Ngữ pháp đã xem` : ` · ${np.ds.length} chủ điểm Ngữ pháp HSK ${onNN.cap}`;
    moHop(`<div class="hop-dau"><h3>🎲 Ôn ngẫu nhiên</h3>${nutDong}</div>
      <p class="mo" style="margin:0 0 10px">Câu hỏi lấy ngẫu nhiên từ các bài của cấp đã chọn (ưu tiên bài đã học) – mỗi lần một khác.</p>
      <label class="gm-nhan">Cấp</label><div class="tab-cap">${caps.map(c => `<button class="${c === onNN.cap ? 'dang' : ''}" data-nncap="${c}">HSK ${c}</button>`).join('')}</div>
      <label class="gm-nhan">Ôn phần nào</label><div class="tab-cap">${[['tron', '🎯 Trộn tất cả'], ['tu', '📝 Từ vựng'], ['np', '🧩 Ngữ pháp']].map(([k, t]) => `<button class="${k === onNN.nhom ? 'dang' : ''}" data-nnnhom="${k}">${t}</button>`).join('')}</div>
      <label class="gm-nhan">Số câu</label><div class="tab-cap">${[10, 20, 30].map(n => `<button class="${n === onNN.so ? 'dang' : ''}" data-nnso="${n}">${n} câu</button>`).join('')}</div>
      <p class="mo" style="font-size:13px">HSK ${onNN.cap}: ${soDa ? soDa + ' bài đã học' : 'tất cả ' + baiCap(onNN.cap).length + ' bài'}${moTaNp}</p>
      <div style="display:flex;gap:10px;justify-content:flex-end;margin-top:12px"><button class="nut" id="nnBat">Bắt đầu</button></div>`);
    const hn = $('ot-hop-nd');
    hn.querySelectorAll('[data-nncap]').forEach(b => b.onclick = () => { onNN.cap = +b.dataset.nncap; ve(); });
    hn.querySelectorAll('[data-nnnhom]').forEach(b => b.onclick = () => { onNN.nhom = b.dataset.nnnhom; ve(); });
    hn.querySelectorAll('[data-nnso]').forEach(b => b.onclick = () => { onNN.so = +b.dataset.nnso; ve(); });
    $('nnBat').onclick = async () => {
      $('nnBat').disabled = true; $('nnBat').textContent = 'Đang chuẩn bị…';
      const bs = tron(baiCap(onNN.cap)).slice(0, 6);
      const Ls = await Promise.all(bs.map(b => taiDuLieuBai(b.url)));
      const ok = bs.map((b, j) => ({ b, L: Ls[j] })).filter(x => x.L), td = tuDienCua(ok.map(x => x.L));
      const tat = ok.flatMap(({ b, L }) => boCauBai(L, b.cap, 'Bài ' + b.so + ' · ' + (b.tenZh || b.ten), td));
      if (onNN.nhom !== 'tu') {
        const cd = tron(npCuaCap(onNN.cap).ds).slice(0, 5), Ns = (await Promise.all(cd.map(x => taiChuDiem(x.url)))).filter(Boolean);
        Ns.forEach(N => tat.push(...boCauNP(N, td)));
      }
      const nhom = { tron: null, tu: ['tu', 'xep'], np: ['np'] }[onNN.nhom];
      const ds = layCau(tat, onNN.so, nhom);
      if (ds.length < 3) { $('nnBat').disabled = false; $('nnBat').textContent = 'Bắt đầu'; return thongBao('Các bài đã học chưa đủ câu cho phần này – thử chọn phần khác nhé.'); }
      chayOn(`🎲 Ôn ngẫu nhiên · HSK ${onNN.cap}`, ds, { quayLai: moOnNgauNhien });
    };
  };
  ve();
}

// ---------- Trò chơi ôn tập ----------
const tron = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const hanCua = s => (String(s).match(/\p{Script=Han}/gu) || []);
function doc(zh) {
  try {
    const u = new SpeechSynthesisUtterance(zh); u.lang = 'zh-CN'; u.rate = .8;
    const g = speechSynthesis.getVoices().find(v => /^zh(-|_)?(CN|Hans)?/i.test(v.lang)); if (g) u.voice = g;
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  } catch (e) {}
}
const THANH = ['āáǎàa', 'ēéěèe', 'īíǐìi', 'ōóǒòo', 'ūúǔùu', 'ǖǘǚǜü'];
function bienThanh(py) {
  py = String(py || '').trim(); if (!py) return [];
  const vt = []; [...py].forEach((c, i) => { const n = THANH.findIndex(t => t.slice(0, 4).includes(c)); if (n >= 0) vt.push([i, n, THANH[n].indexOf(c)]); });
  if (!vt.length) return [];
  const ds = new Set();
  for (let lan = 0; lan < 40 && ds.size < 3; lan++) {
    const a = [...py];
    tron(vt).slice(0, Math.random() < .5 || vt.length < 2 ? 1 : 2).forEach(([i, n, t]) => { const moi = [0, 1, 2, 3].filter(x => x !== t); a[i] = THANH[n][moi[Math.floor(Math.random() * moi.length)]]; });
    const s = a.join(''); if (s !== py) ds.add(s);
  }
  return [...ds];
}
const dauGame = (ten, i, tong, diem, them) => `<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div>
  <div class="qz-dau"><span class="mo" style="font-size:14px">${i}/${tong}</span><span class="thanh"><i style="width:${tong ? i / tong * 100 : 0}%"></i></span><span class="mo" style="font-size:14px">${them || '✅ ' + diem}</span></div>`;
function ketGame(ten, dung, tong, loi, quayLai, khoaKyLuc) {
  let kl = '';
  if (khoaKyLuc) { let cu = 0; try { cu = +localStorage.getItem(khoaKyLuc) || 0; if (dung > cu) localStorage.setItem(khoaKyLuc, dung); } catch (e) {} kl = dung > cu ? `<p class="mo">🏆 Kỷ lục mới của bạn!${cu ? ' (cũ: ' + cu + ')' : ''}</p>` : `<p class="mo">Kỷ lục của bạn: ${cu}</p>`; }
  const tot = tong ? dung >= tong * .6 : dung >= 8;
  moHop(`<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div><div class="qz-ket">${kien(tot, 110)}<div><b>${tong ? dung + '/' + tong : dung}</b></div>
    <p style="font-size:17px">${loi || (tot ? '很好！Rất tốt!' : '加油！Ôn thêm chút nữa nhé!')}</p>${kl}
    <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${quayLai ? '<button class="nut phu" id="gmKhac">Chọn trò khác</button>' : ''}<button class="nut" data-dong>Xong</button></div></div>`);
  if (quayLai) $('gmKhac').onclick = quayLai;
}
// 1. Nối cặp
function gameNoi(ten, tu, nhieu, quayLai) {
  const ds = tron(tu).slice(0, 6), batDau = Date.now(), conMo = phienMoi();
  let chon = null, xong = 0, sai = 0;
  const trai = tron(ds.map((w, i) => ({ i, t: w.zh }))), phai = tron(ds.map((w, i) => ({ i, t: w.vi })));
  moHop(dauGame(ten, 0, ds.length, 0, '❌ 0') + `<p class="mo" style="text-align:center;margin:0 0 10px">Bấm 1 chữ Hán rồi bấm nghĩa của nó</p>
    <div class="gm-noi"><div>${trai.map(x => `<button class="gm-o zh" data-ben="t" data-i="${x.i}">${esc(x.t)}</button>`).join('')}</div><div>${phai.map(x => `<button class="gm-o" data-ben="p" data-i="${x.i}">${esc(x.t)}</button>`).join('')}</div></div>`);
  const hn = $('ot-hop-nd'), capNhat = () => { const q = hn.querySelector('.qz-dau'); q.children[0].textContent = xong + '/' + ds.length; q.querySelector('i').style.width = xong / ds.length * 100 + '%'; q.children[2].textContent = '❌ ' + sai; };
  hn.querySelectorAll('.gm-o').forEach(b => b.onclick = () => {
    if (b.classList.contains('xong')) return;
    if (!chon || chon.dataset.ben === b.dataset.ben) { if (chon) chon.classList.remove('dang'); chon = b; b.classList.add('dang'); if (b.dataset.ben === 't') doc(b.textContent); return; }
    const a = chon; chon = null; a.classList.remove('dang');
    if (a.dataset.i === b.dataset.i) {
      [a, b].forEach(x => x.classList.add('xong')); xong++;
      if (xong === ds.length) setTimeout(() => conMo() && ketGame(ten, ds.length - Math.min(sai, ds.length), ds.length, `Nối xong trong ${Math.round((Date.now() - batDau) / 1000)} giây · sai ${sai} lần`, quayLai), 500);
    } else { sai++; [a, b].forEach(x => { x.classList.add('sai'); setTimeout(() => x.classList.remove('sai'), 600); }); }
    capNhat();
  });
}
// 2. Nghe chọn chữ
function gameNghe(ten, tu, nhieu, quayLai) {
  const cau = tron(tu).slice(0, Math.min(8, tu.length)), conMo = phienMoi();
  let i = 0, dung = 0;
  const ve = () => {
    if (i && !conMo()) return;
    if (i >= cau.length) return ketGame(ten, dung, cau.length, '', quayLai);
    const w = cau[i], lc = tron([w, ...tron(nhieu.filter(x => x.zh !== w.zh)).slice(0, 3)]);
    moHop(dauGame(ten, i, cau.length, dung) + `<div class="qz-hoi"><button class="nut gm-loa" id="gmLoa">🔊</button><p class="mo">Nghe rồi chọn chữ Hán đúng · bấm loa để nghe lại</p></div>
      <div class="qz-chon">${lc.map((x, k) => `<button data-c="${k}"><span class="zh">${esc(x.zh)}</span></button>`).join('')}</div>`);
    $('gmLoa').onclick = () => doc(w.zh); setTimeout(() => doc(w.zh), 250);
    $('ot-hop-nd').querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const dg = lc[+b.dataset.c] === w;
      $('ot-hop-nd').querySelectorAll('[data-c]').forEach((x, j) => { x.disabled = true; if (lc[j] === w) { x.classList.add('dung'); x.insertAdjacentHTML('beforeend', `<small>${esc(w.py)} · ${esc(w.vi)}</small>`); } else if (x === b) x.classList.add('sai'); });
      if (dg) dung++;
      setTimeout(() => { i++; ve(); }, dg ? 1100 : 2000);
    });
  };
  ve();
}
// 3. Chọn thanh điệu
function gameThanh(ten, tu, nhieu, quayLai) {
  const cau = tron(tu.filter(w => bienThanh(w.py).length >= 3)).slice(0, 8), conMo = phienMoi();
  let i = 0, dung = 0;
  const ve = () => {
    if (i && !conMo()) return;
    if (i >= cau.length) return ketGame(ten, dung, cau.length, '', quayLai);
    const w = cau[i], lc = tron([w.py, ...bienThanh(w.py).slice(0, 3)]);
    moHop(dauGame(ten, i, cau.length, dung) + `<div class="qz-hoi"><div class="zh">${esc(w.zh)}</div><p class="mo">${esc(w.vi)} · pinyin nào đúng thanh điệu?</p></div>
      <div class="qz-chon">${lc.map((p, k) => `<button data-c="${k}" style="font-family:Inter,system-ui,sans-serif">${esc(p)}</button>`).join('')}</div>`);
    $('ot-hop-nd').querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const dg = lc[+b.dataset.c] === w.py;
      $('ot-hop-nd').querySelectorAll('[data-c]').forEach((x, j) => { x.disabled = true; if (lc[j] === w.py) x.classList.add('dung'); else if (x === b) x.classList.add('sai'); });
      if (dg) dung++; doc(w.zh);
      setTimeout(() => { i++; ve(); }, dg ? 1000 : 1900);
    });
  };
  ve();
}
// 4. Ghép chữ thành từ
function gameGhep(ten, tu, nhieu, quayLai) {
  const cau = tron(tu.filter(w => hanCua(w.zh).length >= 2 && hanCua(w.zh).length <= 5)).slice(0, 8), conMo = phienMoi();
  let i = 0, dung = 0;
  const ve = () => {
    if (i && !conMo()) return;
    if (i >= cau.length) return ketGame(ten, dung, cau.length, '', quayLai);
    const w = cau[i], dungChu = hanCua(w.zh), them = tron(nhieu.flatMap(x => hanCua(x.zh)).filter(c => !dungChu.includes(c))).filter((c, j, a) => a.indexOf(c) === j).slice(0, 2);
    const o = tron([...dungChu, ...them]); let da = [];
    moHop(dauGame(ten, i, cau.length, dung) + `<div class="qz-hoi"><div class="vi">${esc(w.vi)}</div><p class="mo">${esc(w.py)} · bấm các chữ theo đúng thứ tự</p>
      <div class="gm-ghep" id="gmDap">${dungChu.map(() => '<span class="gm-khe"></span>').join('')}</div></div>
      <div class="gm-chu">${o.map((c, k) => `<button class="gm-o zh" data-k="${k}">${esc(c)}</button>`).join('')}</div>
      <div style="text-align:center;margin-top:10px"><button class="nut phu nho" id="gmXoa">↺ Làm lại câu này</button></div>`);
    const veDap = () => { $('gmDap').innerHTML = dungChu.map((_, j) => `<span class="gm-khe ${da[j] != null ? 'co' : ''}">${da[j] != null ? esc(o[da[j]]) : ''}</span>`).join(''); };
    $('gmXoa').onclick = () => { if (da.length >= dungChu.length) return; da = []; $('ot-hop-nd').querySelectorAll('.gm-chu .gm-o').forEach(x => { x.disabled = false; }); veDap(); };
    $('ot-hop-nd').querySelectorAll('.gm-chu .gm-o').forEach(b => b.onclick = () => {
      if (da.length >= dungChu.length) return;
      da.push(+b.dataset.k); b.disabled = true; veDap();
      if (da.length < dungChu.length) return;
      const dg = da.map(k => o[k]).join('') === dungChu.join('');
      $('gmDap').classList.add(dg ? 'dung' : 'sai');
      if (!dg) $('gmDap').insertAdjacentHTML('afterend', `<p class="mo" style="margin:8px 0 0">Đáp án: <b class="zh" style="font-size:22px">${esc(w.zh)}</b></p>`);
      if (dg) dung++; doc(w.zh);
      setTimeout(() => { i++; ve(); }, dg ? 1100 : 2200);
    });
  };
  ve();
}
// 5. Đúng hay sai 60 giây
function gameDua(ten, tu, nhieu, quayLai) {
  const het = Date.now() + 60000, conMo = phienMoi(); let dung = 0, sai = 0, dh = null;
  const ve = () => {
    const w = tu[Math.floor(Math.random() * tu.length)], la = Math.random() < .5;
    const kh = tron(nhieu.filter(x => x.vi !== w.vi))[0] || w, nghia = la ? w.vi : kh.vi, thatDung = nghia === w.vi;
    moHop(`<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div>
      <div class="qz-dau"><span class="mo" style="font-size:14px" id="gmGio">⏱ 60</span><span class="thanh"><i id="gmThanh" style="width:100%"></i></span><span class="mo" style="font-size:14px">✅ ${dung} · ❌ ${sai}</span></div>
      <div class="qz-hoi"><div class="zh">${esc(w.zh)}</div><div class="py">${esc(w.py)}</div><p style="font-size:20px;font-weight:700;margin:12px 0 0">= ${esc(nghia)} ?</p></div>
      <div class="qz-chon"><button data-c="1" class="gm-dung">✓ Đúng</button><button data-c="0" class="gm-sai">✗ Sai</button></div>`);
    const tick = () => { const con = Math.max(0, het - Date.now()); if ($('gmGio')) { $('gmGio').textContent = '⏱ ' + Math.ceil(con / 1000); $('gmThanh').style.width = con / 600 + '%'; } };
    tick();
    $('ot-hop-nd').querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const dg = (b.dataset.c === '1') === thatDung;
      if (dg) dung++; else sai++;
      b.classList.add(dg ? 'dung' : 'sai'); $('ot-hop-nd').querySelectorAll('[data-c]').forEach(x => { x.disabled = true; });
      setTimeout(() => { if (Date.now() < het && conMo()) ve(); }, dg ? 250 : 900);
    });
  };
  dh = setInterval(() => {
    if (!conMo()) { clearInterval(dh); return; }
    if (Date.now() >= het) { clearInterval(dh); ketGame(ten, dung, 0, `Đúng ${dung} câu, sai ${sai} câu trong 60 giây`, quayLai, 'kht_ot_kl|' + ten); return; }
    const con = Math.max(0, het - Date.now()); if ($('gmGio')) { $('gmGio').textContent = '⏱ ' + Math.ceil(con / 1000); $('gmThanh').style.width = con / 600 + '%'; }
  }, 250);
  ve();
}
// Trắc nghiệm nghĩa (có nút ☆ đánh dấu từ khó). laTuKho: cuối lượt có nút "Ôn lượt nữa"
function chayQuiz(ten, cau, laThachThuc, laTuKho) {
  let i = 0, dung = 0;
  const hn = () => $('ot-hop-nd'), conMo = phienMoi();
  const ve = () => {
    if (i && !conMo()) return;
    if (i >= cau.length) return ketThuc();
    const q = cau[i];
    moHop(`<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div>
      <div class="qz-dau"><span class="mo" style="font-size:14px">${i + 1}/${cau.length}</span><span class="thanh"><i style="width:${i / cau.length * 100}%"></i></span><span class="mo" style="font-size:14px">✅ ${dung}</span>${q.tu && KHO ? nutSao(q.tu) : ''}</div>
      <div class="qz-hoi">${q.kieu === 'zh-vi' ? `<div class="zh">${esc(q.hoi)}</div><div class="py">${esc(q.py)}</div><p class="mo">Nghĩa là gì?</p>` : `<div class="vi">${esc(q.hoi)}</div><p class="mo">Chữ Hán nào đúng?</p>`}</div>
      <div class="qz-chon">${q.chon.map((c, k) => `<button data-c="${k}">${q.kieu === 'vi-zh' ? `<span class="zh">${esc(c)}</span>` : esc(c)}</button>`).join('')}</div>`);
    ganSao(hn());
    hn().querySelectorAll('[data-c]').forEach(b => b.onclick = () => {
      const k = +b.dataset.c, dg = k === q.dung;
      hn().querySelectorAll('[data-c]').forEach((x, j) => { x.disabled = true; if (j === q.dung) { x.classList.add('dung'); if (q.pyChon) x.insertAdjacentHTML('beforeend', `<small>${esc(q.pyChon[j])}</small>`); } else if (j === k) x.classList.add('sai'); });
      if (dg) dung++; else if (!laTuKho && q.tu) ghiCauSai({ tu: q.tu }, false);
      if (q.kieu === 'vi-zh' || dg) doc(q.tu ? q.tu.zh : '');
      setTimeout(() => { i++; ve(); }, dg ? 900 : 1700);
    });
  };
  const ketThuc = async () => {
    let them = '';
    if (laThachThuc) { const r = await api('/api/hv/thu-thach', { dung, tong: cau.length }); them = `<p class="mo">${cauChuoi(r)}</p>`; }
    moHop(`<div class="hop-dau"><h3>${esc(ten)}</h3>${nutDong}</div><div class="qz-ket">${kien(dung >= cau.length * 0.6, 110)}<div><b>${dung}/${cau.length}</b></div>
      <p style="font-size:17px">${dung === cau.length ? '太棒了！Tuyệt vời, đúng hết!' : dung >= cau.length * 0.6 ? '很好！Rất tốt!' : '加油！Ôn thêm chút nữa nhé!'}</p>${them}
      <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">${laTuKho ? '<button class="nut phu" id="qzLai">Ôn lượt nữa</button><button class="nut phu" id="qzDs">Xem danh sách</button>' : ''}<button class="nut" data-dong>Xong</button></div></div>`);
    if (laTuKho) { $('qzLai').onclick = onTuKho; $('qzDs').onclick = xemKho; }
    if (laThachThuc || laTuKho) veOnTap();
  };
  layKho().catch(() => {}).then(ve);
}

// =====================================================================
// ÔN CÂU SAI THEO LỊCH · TỪ CŨ · CHỦ ĐIỂM YẾU · MINI TEST (12/2026)
//   kht_ot_cau_sai [{k, q, han, b, dung}] – câu sai trong Ôn tập, hỏi lại sau 1 → 3 → 7 ngày, đúng 2 lần liên tiếp thì rời
//   kht_ot_yeu     {"h3-04": {s, d}}       – số lần sai / đúng theo chủ điểm ngữ pháp (Ôn tập + Luyện dịch)
//   kht_ot_mini    {"<mã>": {dung, tong, luc}} – điểm mini test 2 tuần
// =====================================================================
const KS = { sai: 'kht_ot_cau_sai', yeu: 'kht_ot_yeu', mini: 'kht_ot_mini' };
const ngaySo = () => Math.floor((Date.now() + 7 * 3600e3) / 864e5);
const KHOANG_ON = [1, 3, 7];
const khoaCau = q => q.loai + '|' + (q.dapAn || (q.hoi || '') + '→' + ((q.chon || [])[q.dung] || ''));
function ghiCauSai(q, dg, opt) {
  if (!q) return;
  if (q.srs) { if (window.KHT_SRS) window.KHT_SRS.capNhat(q.srs, dg); return; }
  if (q.tu) { // câu hỏi từ vựng: sai → tự vào ⭐ Từ khó
    if (!dg) { const ds = docLS(K.kho, []); if (!ds.some(x => x.zh === q.tu.zh)) { ds.unshift({ zh: q.tu.zh, py: q.tu.py || '', vi: q.tu.vi || '', luc: new Date().toISOString() }); ghiLS(K.kho, ds.slice(0, 300)); KHO = null; } }
    return;
  }
  if (q.cd) { const y = docLS(KS.yeu, {}), x = y[q.cd] || { s: 0, d: 0 }; if (dg) x.d++; else x.s++; x.luc = Date.now(); y[q.cd] = x; ghiLS(KS.yeu, y); }
  if (opt && opt.khongLuu) return;
  const k = khoaCau(q), ds = docLS(KS.sai, []), i = ds.findIndex(x => x.k === k), hn = ngaySo();
  if (!dg) {
    const luu = Object.assign({}, q); delete luu.giaiTam;
    const x = { k, q: luu, han: hn + 1, b: 0, dung: 0, luc: Date.now() };
    if (i >= 0) ds.splice(i, 1);
    ds.unshift(x);
  } else if (i >= 0 && (opt && opt.onSai || ds[i].han <= hn)) {
    const x = ds[i]; x.dung++; x.b = Math.min(x.b + 1, KHOANG_ON.length - 1);
    if (x.dung >= 2) ds.splice(i, 1); else x.han = hn + KHOANG_ON[x.b];
  } else return;
  ghiLS(KS.sai, ds.slice(0, 400));
}
const cauDenHan = () => docLS(KS.sai, []).filter(x => x.han <= ngaySo());
function guiSheetOT(tieuDe, note) {
  if (!window.KHT_SHEET_URL) return;
  fetch(window.KHT_SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ thoiGian: new Date().toISOString(), khoa: 'on-tap', trang: 'on-tap', tieuDe, loai: 'on-tap', duLieu: { lesson: tieuDe, note } }) }).catch(() => {});
}
const danhDauNop = key => { const dn = docLS(K.nop, {}); dn[key] = Date.now(); ghiLS(K.nop, dn); };

// 🔁 Ôn câu sai hôm nay: gom 4 nguồn
function moSaiHomNay() {
  PHIEN++;
  if (!OT) OT = layOnTap();
  const den = cauDenHan(), tong = docLS(KS.sai, []).length, cd = docLS(K.dich, []).length, kho = docLS(K.kho, []);
  moHop(`<div class="hop-dau"><h3>🔁 Ôn câu sai hôm nay</h3>${nutDong}</div>
    <p class="mo" style="margin:0 0 12px">Khoảng 15–20 phút. Làm lần lượt từ trên xuống, phần nào trống thì bỏ qua.</p>
    <div class="sh-ds">
      <div class="sh-o"><span class="sh-ic">📝</span><div><b>Câu sai trong Ôn tập · ${den.length} câu đến hạn</b><small>${tong} câu đang theo dõi · hỏi lại sau 1 → 3 → 7 ngày, đúng 2 lần liên tiếp thì rời danh sách</small></div>${den.length ? '<button class="nut nho" id="shCau">Ôn ngay</button>' : '<span class="sh-ok">✓</span>'}</div>
      <div class="sh-o"><span class="sh-ic">🔖</span><div><b>Câu dịch cần ôn · ${cd} câu</b><small>Câu dịch sai trong Luyện dịch</small></div>${cd ? '<a class="nut nho" href="/kien-hoc-hanyu/khoa/luyen-dich/?on=1">Ôn ngay</a>' : '<span class="sh-ok">✓</span>'}</div>
      <div class="sh-o"><span class="sh-ic">✏️</span><div><b>Câu sai Sách bài tập / Đề thi · ${OT.sai.length} bài</b><small>${OT.sai.slice(0, 3).map(x => esc(x.tenKhoa + ' · ' + x.ten + ' (câu ' + x.cau.slice(0, 6).join(', ') + ')')).join('<br>') || 'Chưa có'}</small></div>${OT.sai.length ? '<button class="nut nho phu" id="shSbt">Xem & làm lại</button>' : '<span class="sh-ok">✓</span>'}</div>
      <div class="sh-o"><span class="sh-ic">⭐</span><div><b>Từ đánh dấu sao · ${kho.length} từ</b><small>Từ bấm ☆ và từ trả lời sai</small></div>${kho.length ? '<button class="nut nho" id="shKho">Ôn 10 từ</button>' : '<span class="sh-ok">✓</span>'}</div>
    </div>`);
  if ($('shCau')) $('shCau').onclick = () => chayOn('🔁 Câu sai đến hạn', tron(den).slice(0, 20).map(x => x.q), { onSai: true, quayLai: moSaiHomNay });
  if ($('shSbt')) $('shSbt').onclick = xemSaiHet;
  if ($('shKho')) $('shKho').onclick = onTuKho;
}

// 🔤 Từ cũ: n từ của SGK các cấp (vd "1-2"), lấy lần lượt theo ngày (vòng lặp) → sai thì tự vào ⭐
async function onTuCu(caps, n, vt) {
  PHIEN++;
  if (!OT) OT = layOnTap();
  const [a, b] = String(caps || '1-2').split('-').map(Number), ds = OT.tat.filter(x => x.cap >= a && x.cap <= (b || a));
  moHop(`<div class="hop-dau"><h3>🔤 Từ vựng HSK ${a}${b && b !== a ? '–' + b : ''}</h3>${nutDong}</div>${dangTai}`);
  const tat = (await tuNhieuBai(ds)).flat().filter((w, i, m) => m.findIndex(y => y.zh === w.zh) === i);
  if (tat.length < 4) { dongHop(); thongBao('Chưa tải được từ vựng.'); return; }
  const vtGoc = +vt || 0;
  n = Math.min(+n || 15, tat.length); vt = vtGoc % tat.length;
  const phan = tat.slice(vt, vt + n).concat(vt + n > tat.length ? tat.slice(0, vt + n - tat.length) : []);
  const cau = taoCauHoi(phan, tat, n).map(q => ({ kieu: 'chon', nhom: 'tu', loai: '🔤 Từ HSK ' + a + (b && b !== a ? '–' + b : '') + ' · từ ' + (vt + 1) + '–' + Math.min(vt + n, tat.length) + '/' + tat.length,
    hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:40px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div><div class="py">${esc(q.py)}</div>` : `<div class="vi" style="font-size:24px;font-weight:700">${esc(q.hoi)}</div>`,
    chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh', tu: q.tu, giai: `<b class="zh">${esc(q.tu.zh)}</b> ${esc(q.tu.py)} – ${esc(q.tu.vi)}` }));
  chayOn('🔤 Từ vựng HSK ' + a + (b && b !== a ? '–' + b : ''), cau, { xong: (dung, tong) => {
    danhDauNop('tu-cu/' + caps + '/' + vtGoc);
    moHop(`<div class="hop-dau"><h3>🔤 Từ vựng cũ</h3>${nutDong}</div><div class="qz-ket">${kien(dung >= tong * .8, 100)}<div><b>${dung}/${tong}</b></div><p class="mo">${dung < tong ? 'Từ trả lời sai đã vào ⭐ Từ khó để ôn lại.' : 'Đúng hết, tuyệt vời!'}</p><button class="nut" data-dong>Xong</button></div>`);
  } });
}

// 📉 Chủ điểm yếu: sai nhiều nhất (Ôn tập + Luyện dịch)
function dsYeu() {
  const y = docLS(KS.yeu, {});
  return Object.entries(y).map(([ma, x]) => ({ ma, s: x.s || 0, d: x.d || 0, diem: (x.s || 0) - (x.d || 0) * 0.5 }))
    .filter(x => x.s >= 2 && x.diem > 0).sort((a, b) => b.diem - a.diem).slice(0, 10);
}
const tenCd = ma => { const b = (DM.BAI['ngu-phap'] || []).find(x => String(x.duongDan).split('/').pop() === ma + '.html'); return b ? String(b.ten).split(' · ')[0] : ma; };
function moYeu() {
  PHIEN++;
  const ds = dsYeu(), cap = Math.max(3, ...ds.map(x => +(x.ma.match(/^h(\d)/) || [0, 3])[1]));
  moHop(`<div class="hop-dau"><h3>📉 Chủ điểm yếu</h3>${nutDong}</div>
    ${ds.length ? `<p class="mo" style="margin:0 0 10px">Xếp theo số lần sai (trừ bớt khi làm đúng) trong Ôn tập và Luyện dịch.</p>
      <div class="sh-ds">${ds.map(x => `<div class="sh-o"><span class="sh-ic">🧩</span><div><b class="zh">${esc(tenCd(x.ma))}</b><small>${esc(viNp(x.ma + '.html'))} · sai ${x.s} · đúng ${x.d}</small></div><a class="nut phu nho" href="${esc(urlBai('ngu-phap', 'np/' + x.ma + '.html'))}">Xem lại</a></div>`).join('')}</div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:12px"><a class="nut" href="/kien-hoc-hanyu/khoa/luyen-dich/?g=${ds.map(x => x.ma).join(',')}&lv=${cap}&n=15&dir=v2z&lt=yeu">🔤 Dịch 15 câu các chủ điểm yếu</a><button class="nut phu" id="yeuNp">📗 Ôn câu ngữ pháp</button></div>`
      : '<p class="trong">Chưa đủ dữ liệu. Làm thêm Luyện dịch và Ôn câu ngữ pháp, chủ điểm nào sai từ 2 lần trở lên sẽ hiện ở đây.</p>'}`);
  if ($('yeuNp')) $('yeuNp').onclick = () => onCauNP(ds.slice(0, 6).map(x => ({ url: urlBai('ngu-phap', 'np/' + x.ma + '.html') })), 'Chủ điểm yếu');
}

// 📝 Mini test 2 tuần: 30 câu trộn từ vựng, câu trong bài, ngữ pháp của các bài / chủ điểm đã học
async function moMini(maHoa) {
  PHIEN++;
  if (!OT) OT = layOnTap();
  let c; try { c = JSON.parse(decodeURIComponent(maHoa)); } catch (e) { thongBao('Không đọc được mini test.'); return; }
  moHop(`<div class="hop-dau"><h3>📝 Mini test</h3>${nutDong}</div>${dangTai}`);
  const bs = (c.b || []).map(s => { const [k, so] = s.split(':'); return OT.tat.find(x => x.khoa === k && String(x.so) === so); }).filter(Boolean);
  const Ls = await Promise.all(bs.map(b => taiDuLieuBai(b.url))), ok = bs.map((b, j) => ({ b, L: Ls[j] })).filter(x => x.L), td = tuDienCua(ok.map(x => x.L));
  const Ns = (await Promise.all(tron(c.n || []).slice(0, 10).map(m => taiChuDiem(urlBai('ngu-phap', 'np/' + m + '.html'))))).filter(Boolean);
  const tu = (await tuNhieuBai(bs)).flat();
  const cauTu = taoCauHoi(tron(tu).slice(0, 8), tu, Math.min(8, tu.length)).map(q => ({ kieu: 'chon', nhom: 'tu', loai: '🧠 Từ vựng',
    hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:36px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div>` : `<div class="vi" style="font-size:22px;font-weight:700">${esc(q.hoi)}</div>`, chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh', tu: q.tu }));
  const cBai = layCau(ok.flatMap(({ b, L }) => boCauBai(L, b.cap, 'Bài ' + b.so, td)), Ns.length ? 12 : 22);
  const cau = tron(cauTu.concat(cBai, layCau(Ns.flatMap(N => boCauNP(N, td)), 30 - cauTu.length - cBai.length))).slice(0, 30);
  if (cau.length < 5) { dongHop(); thongBao('Chưa đủ câu cho mini test.'); return; }
  chayOn('📝 ' + (c.t || 'Mini test'), cau, { anGoiY: true, xong: (dung, tong) => {
    const m = docLS(KS.mini, {}); m[c.m] = { dung, tong, luc: Date.now(), t: c.t }; ghiLS(KS.mini, m);
    danhDauNop('mini/' + c.m);
    guiSheetOT('Mini test · ' + (c.t || c.m), dung + '/' + tong + ' câu (' + Math.round(dung / tong * 100) + '%)');
    const cu = Object.values(m).sort((a, b) => a.luc - b.luc).slice(-5);
    moHop(`<div class="hop-dau"><h3>📝 ${esc(c.t || 'Mini test')}</h3>${nutDong}</div><div class="qz-ket">${kien(dung >= tong * .8, 100)}<div><b>${dung}/${tong} · ${Math.round(dung / tong * 100)}%</b></div>
      <p class="mo">${dung >= tong * .85 ? 'Rất chắc! Giữ nhịp này nhé.' : dung >= tong * .7 ? 'Khá ổn. Câu sai đã vào danh sách ôn.' : 'Cần ôn lại: câu sai đã vào "Ôn câu sai hôm nay", xem thêm Chủ điểm yếu.'}</p>
      ${cu.length > 1 ? `<p class="mo" style="font-size:13px">Các lần gần đây: ${cu.map(x => Math.round(x.dung / x.tong * 100) + '%').join(' → ')}</p>` : ''}<button class="nut" data-dong>Xong</button></div>`);
  } });
}

// 🧠 Ôn từ theo lịch (kht_srs – srs.js): lần đầu chọn đáp án, từ lần 2 gõ chữ Hán
function cauSrs(w, pool) {
  if (!w.lan) {
    const q = taoCauHoi([w], pool.length >= 4 ? pool : [w].concat(pool), 1)[0];
    return { kieu: 'chon', nhom: 'tu', loai: '🧠 Từ mới · lần đầu', srs: w.zh, chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh',
      hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:40px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div><div class="py">${esc(q.py)}</div>` : `<div class="vi" style="font-size:24px;font-weight:700">${esc(q.hoi)}</div>`,
      giai: `<b class="zh">${esc(w.zh)}</b> ${esc(w.py)} – ${esc(w.vi)}` };
  }
  return { kieu: 'go', nhom: 'tu', loai: '🧠 Từ mới · gõ chữ Hán (lần ' + (w.lan + 1) + ')', srs: w.zh, dapAn: w.zh, py: w.py,
    hoi: `<div class="vi" style="font-size:24px;font-weight:700;margin:8px 0">${esc(w.vi)}</div>` };
}
function moSrs() {
  PHIEN++;
  if (!window.KHT_SRS) return thongBao('Chưa tải được lịch ôn từ.');
  const den = tron(window.KHT_SRS.denHan()).sort((a, b) => (a.lv - b.lv) || (a.lan - b.lan)).slice(0, 30), tat = window.KHT_SRS.tatCa(), pool = Object.keys(tat).map(z => ({ zh: z, py: tat[z].py, vi: tat[z].vi }));
  if (!den.length) { moHop(`<div class="hop-dau"><h3>🧠 Ôn từ theo lịch</h3>${nutDong}</div><div class="qz-ket">${kien(true, 90)}<p>Hôm nay không có từ đến hạn ôn ✓</p><p class="mo">Đang theo dõi ${pool.length} từ. Từ mới của mỗi bài tự vào lịch khi bạn xong trạm "Từ mới" hoặc hoàn thành ải Luyện Viết.</p><button class="nut" data-dong>Xong</button></div>`); danhDauNop('srs/' + ngaySo()); return; }
  chayOn('🧠 Ôn từ theo lịch · ' + den.length + ' từ', den.map(w => cauSrs(w, pool)), { xong: (dung, tong) => {
    danhDauNop('srs/' + ngaySo());
    const conLai = window.KHT_SRS.denHan().length;
    moHop(`<div class="hop-dau"><h3>🧠 Ôn từ theo lịch</h3>${nutDong}</div><div class="qz-ket">${kien(dung >= tong * .8, 100)}<div><b>${dung}/${tong}</b></div>
      <p class="mo">Từ đúng được hẹn ôn lại xa hơn (3 → 7 → 14 → 30 ngày…), từ sai hỏi lại ngày mai.${conLai ? `<br>Vẫn còn <b>${conLai}</b> từ đến hạn hôm nay.` : ''}</p>
      <div style="display:flex;gap:8px;justify-content:center;flex-wrap:wrap">${conLai ? `<button class="nut" id="srsTiep">🧠 Ôn tiếp ${Math.min(30, conLai)} từ nữa</button>` : ''}<button class="nut${conLai ? ' phu' : ''}" data-dong>Xong</button></div></div>`);
    if ($('srsTiep')) $('srsTiep').onclick = moSrs;
  } });
}
// ⚡ 5 phút rảnh: 10 thẻ trộn ngẫu nhiên đủ loại – từ đến hạn, từ ⭐, câu sai, từ trong bài, điền từ, ngữ pháp, sắp xếp, dịch câu
function cauDich(L, cap) {
  const cs = [...((L.lesson && L.lesson.sentences) || []), ...(L.vocab || []).flatMap(w => w.examples || []), ...(L.grammar || []).flatMap(g => g.examples || [])]
    .map(c => ({ zh: sachZh(c.zh || ''), vi: String(c.vi || '').trim() })).filter(c => c.zh.length >= (cap <= 2 ? 4 : 6) && c.zh.length <= 30 && c.vi);
  const uniq = cs.filter((c, i) => cs.findIndex(x => x.zh === c.zh) === i);
  return uniq.map((c, i) => {
    const sai = tron(uniq.filter(x => x.zh !== c.zh)).sort((a, b) => Math.abs(a.zh.length - c.zh.length) - Math.abs(b.zh.length - c.zh.length)).slice(0, 3);
    if (sai.length < 3) return null;
    const v2z = i % 2 === 0, dung = v2z ? c.zh : c.vi, lc = tron([dung, ...sai.map(x => v2z ? x.zh : x.vi)]);
    return { kieu: 'chon', nhom: 'dich', loai: v2z ? '🔤 Dịch Việt → Trung' : '🔤 Dịch Trung → Việt', chon: lc, dung: lc.indexOf(dung), zhChon: v2z,
      hoi: v2z ? `<div class="vi" style="font-size:20px;font-weight:700;margin:6px 0">${esc(c.vi)}</div>` : `<div class="gm-cau zh">${esc(c.zh)}</div>`,
      giai: `<b class="zh">${esc(c.zh)}</b><br>${esc(c.vi)}` };
  }).filter(Boolean);
}
async function moNhanh() {
  PHIEN++;
  if (!OT) OT = layOnTap();
  moHop(`<div class="hop-dau"><h3>⚡ 5 phút rảnh</h3>${nutDong}</div>${dangTai}`);
  const S = window.KHT_SRS, tat = S ? S.tatCa() : {}, pool = Object.keys(tat).map(z => ({ zh: z, py: tat[z].py, vi: tat[z].vi }));
  // 1) Của riêng bạn: tối đa 2 từ đến hạn, 2 câu sai đến hạn, 1 từ ⭐
  const rieng = [];
  if (S) rieng.push(...tron(S.denHan()).slice(0, 2).map(w => cauSrs(w, pool)));
  rieng.push(...tron(cauDenHan()).slice(0, 2).map(x => x.q));
  const kho = docLS(K.kho, []);
  if (kho.length) rieng.push(...taoCauHoi(tron(kho).slice(0, 1), kho.concat(pool), 1).map(q => ({ kieu: 'chon', nhom: 'tu', loai: '⭐ Từ khó', tu: q.tu, chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh',
    hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:40px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div>` : `<div class="vi" style="font-size:24px;font-weight:700">${esc(q.hoi)}</div>` })));
  // 2) Trộn ngẫu nhiên: 2 bài SGK (ưu tiên bài đã học) + 2 chủ điểm ngữ pháp
  const cap = capCau || 3, daHoc = OT.bai.filter(b => b.cap <= cap);
  const bs = tron(daHoc.length >= 2 ? daHoc : OT.tat.filter(b => b.cap === cap)).slice(0, 2);
  const npDs = (OT.np || []).filter(x => x.cap <= Math.min(4, cap)), npXem = npDs.filter(x => x.daXem);
  const nps = tron(npXem.length >= 2 ? npXem : npDs).slice(0, 2);
  const [Ls, Ns, tuB] = await Promise.all([Promise.all(bs.map(b => taiDuLieuBai(b.url))), Promise.all(nps.map(x => taiChuDiem(x.url))), tuNhieuBai(bs)]);
  const ok = bs.map((b, j) => ({ b, L: Ls[j] })).filter(x => x.L), td = tuDienCua(ok.map(x => x.L)), tu = tuB.flat();
  const cauTu = tu.length >= 4 ? taoCauHoi(tron(tu).slice(0, 2), tu, 2).map(q => ({ kieu: 'chon', nhom: 'tu', loai: '🧠 Từ vựng', tu: q.tu, chon: q.chon, dung: q.dung, zhChon: q.kieu === 'vi-zh',
    hoi: q.kieu === 'zh-vi' ? `<div class="zh" style="font-size:40px;font-weight:700;color:var(--pd)">${esc(q.hoi)}</div>` : `<div class="vi" style="font-size:24px;font-weight:700">${esc(q.hoi)}</div>` })) : [];
  const dich = tron(ok.flatMap(({ b, L }) => cauDich(L, b.cap))).slice(0, 2);
  const khac = layCau(ok.flatMap(({ b, L }) => boCauBai(L, b.cap, 'Bài ' + b.so, td)).concat(Ns.filter(Boolean).flatMap(N => boCauNP(N, td))), 10);
  const ds = [];
  [rieng, cauTu, dich].forEach(a => a.forEach(c => { if (ds.length < 10) ds.push(c); }));
  khac.forEach(c => { if (ds.length < 10) ds.push(c); });
  if (!ds.length) { moHop(`<div class="hop-dau"><h3>⚡ 5 phút rảnh</h3>${nutDong}</div><div class="qz-ket">${kien(true, 90)}<p>Chưa tải được câu hỏi</p><button class="nut" data-dong>Xong</button></div>`); return; }
  chayOn('⚡ 5 phút rảnh · ' + ds.length + ' thẻ', tron(ds), { onSai: true, quayLai: moNhanh });
}

// =====================================================================
// ĐIỂM VÀO
// =====================================================================
async function moThang(mo) {
  mo = String(mo || '').replace(/^\/+|\/+$/g, '');
  if (!mo) return;
  if (mo === 'tu-kho') { if (!await onTuKho()) xemKho(); return; }
  if (mo === 'ds-tu-kho') return xemKho();
  if (mo === 'thu-thach') return moNhanh();
  const TABM = { cau: 'bai', 'tu-vung': 'tu', 'ngu-phap': 'np', loi: 'loi' };
  if (TABM[mo]) { tabOT = TABM[mo]; return veOnTap(); }
  if (mo === 'ngau-nhien') return moOnNgauNhien();
  if (mo === 'sai-hom-nay') return moSaiHomNay();
  if (mo === 'srs') return moSrs();
  if (mo === 'nhanh') return moNhanh();
  if (mo === 'yeu') return moYeu();
  let xn = mo.match(/^np-bai\/(\d)$/); if (xn) { if (!OT) OT = layOnTap(); return onNpBai(tron(baiDaHocDen(+xn[1])).slice(0, 5), 'Ngữ pháp các bài đã học'); }
  xn = mo.match(/^np-tron\/(\d)$/); if (xn) { if (!OT) OT = layOnTap(); return onCauNP(tron(npDaXemDen(+xn[1])).slice(0, 8), 'Trộn chủ điểm đã học'); }
  let x = mo.match(/^tu-cu\/([\d-]+)\/(\d+)\/(\d+)$/); if (x) return onTuCu(x[1], x[2], x[3]);
  x = mo.match(/^mini\/(.+)$/); if (x) return moMini(x[1]);
  const m = mo.match(/^bai\/([^/]+)\/(.+)$/); if (m) return onTu(decodeURIComponent(m[1]), decodeURIComponent(m[2]));
}
async function ve(el, dm, opt) {
  if (!el) return;
  DM = dm; OT = null;
  const cu = $('ot-hop'); if (cu && cu.open) cu.close();
  PHIEN++;
  el.innerHTML = '<div id="on-tap-goc"><div id="ot-trang"></div><dialog id="ot-hop"><div id="ot-hop-nd"></div></dialog></div>';
  const d = $('ot-hop');
  d.addEventListener('click', e => { if (e.target === d || e.target.closest('[data-dong]')) d.close(); });
  d.addEventListener('close', () => { if (!d.isConnected) return; PHIEN++; try { speechSynthesis.cancel(); } catch (e) {} veOnTap().catch(() => {}); });
  try { await veOnTap(); } catch (e) {
    $('ot-trang').innerHTML = `<div class="the trong-hop">${kien(false, 80)}<div><b>Có lỗi khi tải Góc ôn tập</b><p class="mo">${esc(e.message)}</p></div></div>`;
    return;
  }
  let mo = opt && opt.mo;
  if (mo == null) { const h = location.hash.match(/^#\/?on-tap\/(.+)$/); if (h) mo = h[1]; }
  if (mo) moThang(mo);
}
window.KHT_ON_TAP = { ve, mo: moThang };
})();
