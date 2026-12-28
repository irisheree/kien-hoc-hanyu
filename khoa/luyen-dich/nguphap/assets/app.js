/* Ngữ pháp HSK · Kiến Học Tập – trang một chủ điểm (bản cho học sinh).
   Dữ liệu: window.NP (chủ điểm), window.SUPP (tóm tắt, mẹo, ví dụ thêm, quiz, liên quan), window.NP_INDEX (mục lục).
   Thứ tự trang: Đầu trang + công thức chính → Ghi nhớ nhanh → các mục bài học → Ví dụ thêm → Nâng cao → Liên quan → LUYỆN TẬP (cuối). */
(function () {
  "use strict";
  const NP = window.NP, S = window.SUPP || {}, IDX = window.NP_INDEX || [], SITE = window.NP_SITE || {};
  const LVL = x => x.level_label || ("HSK " + x.level);   // bộ web riêng có thể ghi "HSK 3–5"
  const PY = NP.pinyin || {};
  const CJK = "\\u3400-\\u9fff";
  const SEG = new RegExp("[" + CJK + "][" + CJK + "，。！？：；、“”‘’（）…—《》0-9A-Za-z ]*[" + CJK + "。！？”）]|[" + CJK + "]", "g");
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const hasCJK = s => /[㐀-鿿]/.test(s);
  const PYCH = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;
  const KEEP_UP = /^(HSK|ADJ|VS|OK|TV|SVO|S|V|O|A|B|C|N|V1|V2|O1|O2)$/;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } }
  };

  // chữ IN HOA trong lời giảng → chữ đậm thường (đỡ "la hét"), giữ viết tắt HSK, S, V, O, A, B…
  function soften(html) {
    return html.replace(/(^|[^\p{L}])(\p{Lu}{2,}(?:\s+\p{Lu}{2,})*)(?![\p{L}])/gu, (m, pre, run) => {
      if (run.split(/\s+/).every(w => KEEP_UP.test(w))) return m;
      return pre + '<strong class="em">' + run.toLowerCase() + "</strong>";
    });
  }
  // bọc chữ Hán + pinyin (ẩn/hiện); không thêm pinyin khi ngay sau đã có "(pinyin)"
  function zh(text, big, plain) {
    let out = "", last = 0; const s = String(text == null ? "" : text);
    s.replace(SEG, (m, i) => {
      out += plain ? esc(s.slice(last, i)) : soften(esc(s.slice(last, i)));
      const seg = m.trim(); const after = s.slice(i + m.length, i + m.length + 40);
      const am = after.match(/^\s*\(([^)]*)\)/);
      const py = PY[seg];
      out += '<span class="z' + (big ? " big" : "") + '">' + esc(m) + (py && !(am && PYCH.test(am[1])) ? '<span class="py">' + esc(py) + "</span>" : "") + "</span>";
      last = i + m.length; return m;
    });
    return out + (plain ? esc(s.slice(last)) : soften(esc(s.slice(last))));
  }
  function titleCase(t) {
    const words = String(t).trim().split(/(\s+)/).map(w => {
      if (/^\s+$/.test(w) || hasCJK(w)) return w;
      const core = w.replace(/[^\p{L}\d]/gu, "");
      if (KEEP_UP.test(core)) return w;
      return w.toLowerCase();
    });
    const s = words.join("");
    const i = s.search(/\p{L}/u);
    return i < 0 ? s : s.slice(0, i) + s[i].toUpperCase() + s.slice(i + 1);
  }

  // ---------- màu thành phần câu ----------
  function roleOfZh(t) {
    t = t || "";
    if (/中心语/.test(t)) return "c"; if (/定语/.test(t)) return "d"; if (/状语|副词/.test(t)) return "z";
    if (/补语/.test(t)) return "b"; if (/主语/.test(t)) return "s"; if (/宾语/.test(t)) return "o";
    if (/谓语|动词/.test(t)) return "v"; if (/形容词/.test(t)) return "a"; if (/数|量/.test(t)) return "q";
    if (/分句|主句|句/.test(t)) return "cl"; if (/名词|代词|处所|时间|方位|对象|地点/.test(t)) return "n";
    return "x";
  }
  function roleOfVi(t) {
    t = (t || "").toLowerCase();
    if (/trung tâm ngữ/.test(t)) return "c"; if (/định ngữ/.test(t)) return "d"; if (/trạng ngữ|phó từ/.test(t)) return "z";
    if (/bổ ngữ/.test(t)) return "b"; if (/chủ ngữ/.test(t)) return "s"; if (/tân ngữ/.test(t)) return "o";
    if (/vị ngữ|động từ/.test(t)) return "v"; if (/tính từ/.test(t)) return "a"; if (/lượng từ|số từ|^số/.test(t)) return "q";
    if (/vế|phân câu/.test(t)) return "cl"; if (/danh từ|đại từ|nơi|địa điểm|thời gian|phương vị|vị trí/.test(t)) return "n";
    if (/trợ từ|giới từ|liên từ|năng nguyện/.test(t)) return "k";
    return "x";
  }

  // ---------- công thức ----------
  function formulaToks(toks) {
    let h = '<div class="formula">';
    toks.forEach(t => {
      if (t.k === "slot") h += '<span class="fs r-' + roleOfZh(t.zh) + (t.opt ? " opt" : "") + '"><b>' + esc(t.vi) + "</b><small>" + esc(t.zh) + "</small></span>";
      else if (t.k === "kw") h += '<span class="fk' + (t.opt ? " opt" : "") + '"><span>' + esc(t.zh) + (PY[t.zh] ? '<span class="py">' + esc(PY[t.zh]) + "</span>" : "") + "</span></span>";
      else if (t.k === "op") h += '<span class="fop">+</span>';
      else if (t.k === "sep") h += '<span class="fsep">，</span>';
      else if (t.k === "or") h += '<span class="for">hoặc</span>';
      else if (t.k === "punct") h += '<span class="fpunct">' + esc(t.zh) + "</span>";
    });
    return h + "</div>";
  }
  function formulaRaw(s) {
    const main = s.trim().split(/\s{3,}(?=\S)/)[0];
    const toks = main.split(/\s*(\+|，|,|\/)\s*/).filter(x => x !== "");
    return '<div class="formula raw">' + toks.map(t => /^(\+|，|,|\/)$/.test(t) ? '<span class="fop">' + esc(t) + "</span>" : '<span class="ch">' + zh(t, false, true) + "</span>").join("") + "</div>";
  }

  // ---------- khối nội dung ----------
  function liClass(s) { if (/^❌/.test(s)) return "ex bad"; if (/^✅/.test(s)) return "ex good"; if (/^⚠/.test(s)) return "ex warnx"; return ""; }
  function exLine(s, extra) {
    const cls = (liClass(s) || "ex") + (extra ? " " + extra : "");
    const body = s.replace(/^[❌✅⚠]\s*/, "");
    let m = body.match(/^(.*?)\s*→\s*(.*)$/);
    if (m && hasCJK(m[1])) return '<div class="' + cls + '">' + zh(m[1]) + '<span class="v">' + zh(m[2]) + "</span></div>";
    m = body.match(/^(.*?[。！？”…])\s*\((.*)\)\s*$/);
    if (m && hasCJK(m[1])) return '<div class="' + cls + '">' + zh(m[1]) + ' <span class="cm">(' + zh(m[2]) + ")</span></div>";
    return '<div class="' + cls + '">' + zh(body) + "</div>";
  }
  function partLine(s) {
    let m = s.match(/^(.+?)\s*\(([^)]*)\)\s*=\s*(.*?)(?:\s*→\s*(.*))?$/), word, py = "", mean, role;
    if (m && hasCJK(m[1])) { word = m[1]; py = m[2]; mean = m[3]; role = m[4]; }
    else { m = s.match(/^(.+?)\s*=\s*(.*?)(?:\s*→\s*(.*))?$/); if (!(m && hasCJK(m[1]))) return null; word = m[1]; mean = m[2]; role = m[3]; }
    const r = role ? roleOfVi(role) : "x";
    return '<span class="pt r-' + r + '"><span class="z">' + esc(word) + "</span>" + (py ? '<span class="pp">' + esc(py) + "</span>" : "") + '<span class="mean">' + zh(mean) + "</span>" + (role ? '<span class="role">' + zh(role, false, true) + "</span>" : "") + "</span>";
  }
  function para(s) {
    if (/^⚠/.test(s)) return '<div class="note">' + zh(s.replace(/^⚠\s*/, "⚠️ ")) + "</div>";
    if (/^Cách giải thích/i.test(s)) return '<div class="explain"><b>💡 Giải thích:</b> ' + zh(s.replace(/^Cách giải thích\s*:?\s*/i, "")) + "</div>";
    if (/^(Dịch|Nghĩa|Cách phát âm)\s*:/.test(s)) { const m = s.match(/^(.*?):\s*(.*)$/); return '<div class="kv"><b>' + esc(m[1]) + "</b><span>" + zh(m[2]) + "</span></div>"; }
    if (hasCJK(s) && /[。！？]/.test(s) && !/[a-zà-ỹ]{3,}/i.test(s.replace(/\(.*?\)/g, ""))) return exLine(s);
    return "<p>" + zh(s) + "</p>";
  }
  function table(rows) {
    if (!rows || !rows.length) return "";
    let h = '<div class="tscroll"><table class="t"><tr>' + rows[0].map(c => "<th>" + esc(c) + "</th>").join("") + "</tr>";
    rows.slice(1).forEach(r => { h += "<tr>" + r.map(c => "<td>" + zh(c) + "</td>").join("") + "</tr>"; });
    return h + "</table></div>";
  }
  function renderBlocks(blocks) {
    let h = "", i = 0;
    while (i < blocks.length) {
      const b = blocks[i];
      if (b.t === "formula2") { h += formulaToks(b.toks) + (b.note ? '<div class="fnote">' + zh(b.note) + "</div>" : ""); i++; continue; }
      if (b.t === "formula") { h += formulaRaw(b.s); i++; continue; }
      if (b.t === "table") { h += table(b.rows); i++; continue; }
      if (b.t === "h2" || b.t === "h1") {
        const e = b.s.match(/^❌\s*Lỗi\s*(\d+)\s*[:：]\s*(.*)$/);
        if (e) h += '<div class="errh"><span class="no">' + e[1] + "</span>" + zh(e[2], false, true) + "</div>";
        else h += "<h4>" + zh(titleCase(b.s), false, true) + "</h4>";
        i++; continue;
      }
      const cau = b.t === "p" && b.s.match(/^Câu\s*(\d+)\s*[:：]\s*(.*)$/);
      if (cau) {
        let j = i + 1, parts = [], tr = "", more = [];
        while (j < blocks.length && blocks[j].t === "li") {
          const s = blocks[j].s;
          if (/^Dịch\s*:/.test(s)) tr = s.replace(/^Dịch\s*:\s*/, "");
          else { const p = partLine(s); if (p) parts.push(p); else more.push(s); }
          j++;
        }
        h += '<div class="ana"><div class="head"><span class="n">Câu ' + cau[1] + '</span><span class="z">' + zh(cau[2], true) + "</span></div>";
        if (parts.length) h += '<div class="parts">' + parts.join("") + "</div>";
        more.forEach(s => { h += '<div class="more">' + (liClass(s) ? exLine(s) : zh(s)) + "</div>"; });
        if (tr) h += '<div class="tr"><b>Dịch:</b> ' + zh(tr) + "</div>";
        h += "</div>"; i = j; continue;
      }
      if (b.t === "li" || b.t === "item") {
        let j = i, items = [];
        while (j < blocks.length && (blocks[j].t === "li" || blocks[j].t === "item")) { items.push(blocks[j].s); j++; }
        const allEx = items.every(s => liClass(s) || (hasCJK(s) && /→|[。！？]/.test(s)));
        if (allEx) items.forEach(s => { h += exLine(s); });
        else {
          h += '<ul class="li">';
          items.forEach(s => { const p = partLine(s); h += "<li>" + (liClass(s) ? exLine(s) : (p ? '<div class="parts" style="display:inline-flex">' + p + "</div>" : zh(s))) + "</li>"; });
          h += "</ul>";
        }
        i = j; continue;
      }
      if (b.t === "zv") { h += '<div class="zv"><div class="zz">' + zh(b.s, false, true) + '</div>' + (b.v ? '<div class="vv">' + zh(b.v, false, true) + "</div>" : "") + "</div>"; i++; continue; }   // câu giảng tiếng Trung + dịch Việt
      h += para(b.s); i++;
    }
    return h;
  }
  function iconOf(t) {
    const u = t.toUpperCase();
    if (/LỖI/.test(u)) return ["⚠️", "t-err"];
    if (/SO SÁNH|PHÂN BIỆT/.test(u)) return ["⚖️", "t-cmp"];
    if (/PHÂN TÍCH/.test(u)) return ["🔍", "t-ana"];
    if (/VÍ DỤ/.test(u)) return ["📝", ""];
    if (/TỪ VỰNG/.test(u)) return ["📚", ""];
    if (/KHI NÀO|DÙNG KHI/.test(u)) return ["🎯", ""];
    if (/PHỦ ĐỊNH/.test(u)) return ["🚫", ""];
    if (/CÂU HỎI|NGHI VẤN/.test(u)) return ["❓", ""];
    if (/MỨC ĐỘ|THÊM|MỞ RỘNG/.test(u)) return ["➕", ""];
    if (/ÔN TẬP|TÓM TẮT|TỔNG/.test(u)) return ["📌", ""];
    if (/CẤU TRÚC|CÔNG THỨC|LÀ GÌ|CÁCH DÙNG|CÁC LOẠI/.test(u)) return ["🧩", "t-str"];
    return ["📖", ""];
  }
  function secHead(id, ic, title, sub) { return '<div class="sech"><span class="ic">' + ic + '</span><h2>' + title + (sub ? "<small>" + sub + "</small>" : "") + "</h2></div>"; }

  // ---------- dựng trang ----------
  const toc = [];
  let h = "";
  // đầu trang
  const mainF = NP.main && NP.main.length ? '<div class="mainf"><div class="lab">Công thức chính</div>' + formulaToks(NP.main) + "</div>" : "";
  const nEx = (S.quiz || []).length + NP.exercises.reduce((a, g) => a + g.items.length, 0) + (NP.extra || []).reduce((a, x) => a + x.exercises.reduce((b, g) => b + g.items.length, 0), 0);
  const byId = {}; IDX.forEach(x => { byId[x.id] = x; });
  // thanh liên kết cả bộ (vd. 6 loại bổ ngữ + trang tổng hợp) – đặt trên đầu trang để chuyển qua lại, so sánh
  const SER = S.series || SITE.series;
  if (SER && SER.ids && SER.ids.length) {
    // bộ dài (> 10 bài, vd. HSK 5 có 47 trang) → 1 hàng vuốt ngang ở mọi màn hình, tự cuộn tới bài đang học
    h += '<nav class="series' + (SER.ids.length > 10 ? " long" : "") + '"><span class="lab">' + zh(SER.title || "", false, true) + "</span>" + SER.ids.map(id => byId[id]).filter(Boolean).map(x =>
      '<a href="' + x.id + '.html"' + (x.id === NP.id ? ' class="on"' : "") + '><span class="z">' + esc(x.zh) + "</span><small>" + esc(x.vi) + "</small></a>").join("") + "</nav>";
  }
  h += '<section class="hero" id="top" data-zh="' + esc(NP.zh.replace(/……|…/g, "")) + '"><div class="badges"><span class="badge">' + esc(LVL(NP)) + '</span><span class="badge soft">Chủ điểm ' + NP.no + '</span>' +
    (nEx ? '<span class="badge gold">✏️ ' + nEx + " câu luyện tập</span>" : "") + "</div>" +
    "<h1>" + esc(NP.zh) + '</h1><div class="pyh">' + esc(NP.py) + '</div><div class="vih">' + esc(NP.vi) + "</div>" + mainF +
    '<div class="go">' + (nEx ? '<a class="btn gold" href="#luyentap">🏆 Vào luyện tập</a>' : "") + (S.summary ? '<a class="btn ghost" href="#ghinho">📌 Ghi nhớ nhanh</a>' : "") + "</div></section>";
  toc.push(["top", "🏠", "Đầu trang"]);

  // video dẫn nhập (tùy chọn): NP.video = {src (tính từ thư mục web), title, vi, qs: [[câu hỏi Trung, dịch Việt], …]}
  if (NP.video && NP.video.src) {
    const V = NP.video;
    toc.push(["video", "🎬", "Xem video"]);
    h += '<section class="sec" id="video">' + secHead("video", "🎬", "Xem video" + (V.title ? " · " + zh(V.title, false, true) : ""), V.vi ? esc(V.vi) : "") +
      '<div class="card vcard"><video controls preload="metadata" playsinline src="../' + esc(V.src) + '#t=' + (V.poster_t || 1) + '"></video>' +
      (V.qs && V.qs.length ? '<div class="vqs"><b>🤔 Xem xong, trả lời nhé:</b>' + V.qs.map((q, i) => '<div class="zv"><div class="zz">' + (i + 1) + ". " + zh(q[0], false, true) + '</div>' + (q[1] ? '<div class="vv">' + esc(q[1]) + "</div>" : "") + "</div>").join("") + "</div>" : "") +
      "</div></section>";
  }

  // ghi nhớ nhanh (tóm tắt + mẹo)
  if (S.summary || (S.tips && S.tips.length)) {
    toc.push(["ghinho", "📌", "Ghi nhớ nhanh"]);
    const sm = Array.isArray(S.summary) ? S.summary : (S.summary ? [S.summary] : []);
    const vi = sm.filter(x => !/^🇨🇳/.test(x)), cn = sm.filter(x => /^🇨🇳/.test(x));
    h += '<section class="sec" id="ghinho">' + secHead("ghinho", "📌", "Ghi nhớ nhanh") + '<div class="memo"><h3>Nhớ 3 ý này là đủ dùng!</h3><ul>' + vi.map(x => "<li>" + zh(x) + "</li>").join("") + "</ul>" +
      cn.map(x => '<div class="zhline">' + zh(x.replace(/^🇨🇳\s*/, "🇨🇳 ")) + "</div>").join("") + "</div>" +
      (S.tips && S.tips.length ? '<div class="tips">' + S.tips.map(t => '<div class="tip">' + zh(t) + "</div>").join("") + "</div>" : "") + "</section>";
  }
  // các mục bài học
  NP.sections.forEach((sec, i) => {
    const raw = sec.title.replace(/^[一二三四五六七八九十]+、\s*/, "") || "Giới thiệu";
    const [ic, cls] = iconOf(raw); const id = "s" + i; const title = titleCase(raw);
    toc.push([id, ic, title]);
    h += '<section class="sec ' + cls + '" id="' + id + '">' + secHead(id, ic, zh(title, false, true)) + '<div class="card">' + renderBlocks(sec.blocks) + "</div></section>";
  });
  // ví dụ thêm + phân biệt thêm
  if ((S.examples && S.examples.length) || (S.compare && S.compare.length)) {
    toc.push(["vidu", "✨", "Luyện đọc câu mẫu"]);
    h += '<section class="sec" id="vidu">' + secHead("vidu", "✨", "Luyện đọc câu mẫu", "Đọc to từng câu, bật pinyin nếu cần") + '<div class="card">' +
      (S.examples || []).map(e => '<div class="ex more">' + zh(e[0]) + '<span class="v">' + zh(e[1]) + "</span></div>").join("") +
      (S.compare && S.compare.length ? "<h4>Phân biệt thêm</h4>" + table(S.compare) : "") + "</div></section>";
  }
  // nâng cao / ôn tập ở cấp khác (phần bài tập chuyển xuống Luyện tập)
  if (NP.extra && NP.extra.length) {
    toc.push(["nangcao", "📈", "Nâng cao"]);
    h += '<section class="sec" id="nangcao">' + secHead("nangcao", "📈", "Nâng cao", "Cùng cấu trúc này ở cấp HSK khác");
    NP.extra.forEach(x => {
      h += '<details class="xt"><summary><span class="badge">HSK ' + x.level + "</span> " + esc(x.zh) + (x.vi ? ' <small style="color:var(--muted);font-weight:500">– ' + esc(x.vi) + "</small>" : "") + '</summary><div class="in">';
      x.sections.forEach(sec => { h += "<h3>" + zh(titleCase(sec.title.replace(/^[一二三四五六七八九十]+、\s*/, "")), false, true) + "</h3>" + renderBlocks(sec.blocks); });
      h += "</div></details>";
    });
    h += "</section>";
  }
  // liên quan
  const rel = (S.related || []).map(r => byId[r]).filter(Boolean);
  if (rel.length) {
    toc.push(["lienquan", "🔗", "Chủ điểm liên quan"]);
    h += '<section class="sec" id="lienquan">' + secHead("lienquan", "🔗", "Chủ điểm liên quan") + '<div class="rel">' +
      rel.map(x => '<a href="' + x.id + '.html"><span class="z">' + esc(x.zh) + "</span><small>" + esc(LVL(x)) + " · " + x.no + " · " + esc(x.vi) + "</small></a>").join("") + "</div></section>";
  }

  // ---------- LUYỆN TẬP (cuối trang) ----------
  const PT = /[\s，。！？、：；,.!?:;"'“”‘’（）()…\-–—_·]/g;
  const nz = s => String(s || "").replace(/\([^)]*[a-zà-ỹāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ][^)]*\)/gi, "").replace(/（[^）]*）/g, "").toLowerCase().replace(PT, "");
  const alts = a => String(a || "").split(/\s+\/\s+|\s*\/\s*(?=[㐀-鿿])/).map(nz).filter(Boolean);
  const groups = [];
  if (S.quiz && S.quiz.length) groups.push({ title: "Khởi động: chọn đáp án đúng", kind: "quiz", items: S.quiz.map(q => ({ q: q[0], opts: q[1], a: q[2], why: q[3] })) });
  NP.exercises.forEach(g => groups.push({ title: g.title, items: g.items, note: g.note, tables: g.tables }));
  (NP.extra || []).forEach(x => x.exercises.forEach(g => groups.push({ title: g.title, items: g.items, note: g.note, tables: g.tables, lv: x.level, from: x.zh })));

  function kindOf(g) {
    if (g.kind) return g.kind;
    const t = g.title;
    if (/Dịch sang tiếng Việt/i.test(t)) return "vi";
    if (/sắp xếp câu/i.test(t) || (g.items.length && g.items.every(it => /\//.test(it.q) && hasCJK(it.q) && !/[a-zà-ỹ]{2,}|→/i.test(it.q)))) return "sort";
    if (/đúng\s*\/\s*sai|đúng hay sai/i.test(t) || (g.items.length && g.items.every(it => /^(Đúng|Sai)/i.test(it.a)))) return "tf";
    if (/^(Bài\s*\d+\s*[:：]\s*)?Chọn\b/i.test(t)) return "choose";
    return "zh";
  }
  function chooseOpts(t) {
    const m = t.replace(/^Bài\s*\d+\s*[:：]\s*/, "").replace(/^Chọn\s*/i, "").replace(/\s+(điền|cho phù hợp|cho|vào).*$/i, "");
    return m.split(/\s*\/\s*|\s+hay\s+/).map(x => x.replace(/[①②③④⑤]/g, "").trim()).filter(x => hasCJK(x));
  }
  const KIND = { quiz: ["Trắc nghiệm", "Bấm vào đáp án bạn chọn."], vi: ["Dịch sang tiếng Việt", "Viết bản dịch, bấm Xem đáp án rồi tự chấm."], zh: ["Viết tiếng Trung", "Gõ câu trả lời (có thể dùng bàn phím pinyin), rồi bấm Kiểm tra."],
    sort: ["Sắp xếp câu", "Bấm lần lượt các ô chữ để ghép thành câu đúng."], tf: ["Đúng hay sai", "Chọn Đúng hoặc Sai, rồi xem câu sửa."], choose: ["Chọn từ", "Bấm vào từ đúng để điền chỗ trống."] };
  let qn = 0; const Q = [];
  function qHead(it, k) { return '<div class="qh"><span class="qn">' + k + '</span><span class="qt">' + zh(String(it.q).replace(/\s*\(\s*\)\s*$/, "")) + "</span></div>" + (it.hint ? '<div class="hint">' + zh(it.hint) + "</div>" : ""); }
  function ansBox(a) { return '<div class="ans"><span class="lab">Đáp án</span>' + zh(a) + "</div>"; }
  let ph = "";
  groups.forEach((g, gi) => {
    const kind = kindOf(g); const [kname, how] = KIND[kind];
    const opts = kind === "choose" ? chooseOpts(g.title) : null;
    ph += '<div class="xg" data-g="' + gi + '"><h3>' + zh(g.title.replace(/^Bài\s*(\d+)\s*[:：]\s*/, "Bài $1 · "), false, true) + '<span class="kind">' + kname + "</span>" + (g.lv ? '<span class="badge soft">HSK ' + g.lv + " · " + esc(g.from) + "</span>" : "") + '</h3><p class="how">' + how + "</p>";
    (g.note || []).forEach(n => { ph += '<div class="note">' + zh(n) + "</div>"; });
    (g.tables || []).forEach(t => { ph += table(t); });
    g.items.forEach((it, k) => {
      const id = Q.length; let ik = kind;
      if (ik === "choose" && !(opts.length >= 2 && opts.some(o => nz(it.a).startsWith(nz(o))))) ik = "zh";
      Q.push({ g: gi, kind: ik, a: it.a, state: null });
      ph += '<div class="q" data-q="' + id + '">' + qHead(it, k + 1) + '<div class="ar">';
      if (ik === "quiz") ph += '<div class="opts">' + it.opts.map(o => '<button class="opt" data-pick="' + esc(o) + '">' + zh(o, false, true) + "</button>").join("") + "</div>";
      else if (ik === "choose") ph += '<div class="opts">' + opts.map(o => '<button class="opt" data-pick="' + esc(o) + '">' + esc(o) + "</button>").join("") + "</div>";
      else if (ik === "tf") ph += '<div class="opts"><button class="opt" data-pick="Đúng">✓ Đúng</button><button class="opt" data-pick="Sai">✗ Sai</button></div>';
      else if (ik === "sort") {
        const toks = String(it.q).split(/\s*\/\s*/).filter(Boolean);
        const order = toks.map((t, n) => n).sort(() => Math.random() - 0.5);
        ph += '<div class="built" data-built></div><div class="chips">' + order.map(n => '<button class="chip" data-tok="' + esc(toks[n]) + '">' + esc(toks[n]) + "</button>").join("") + '<button class="btn sm ghost" data-undo>⌫ Xoá</button></div>';
      } else ph += '<textarea rows="1" placeholder="' + (ik === "vi" ? "Viết bản dịch tiếng Việt…" : "Nhập câu trả lời bằng chữ Hán…") + '"></textarea>';
      ph += "</div>";
      if (ik === "zh" || ik === "sort") ph += '<div class="acts"><button class="btn sm" data-check>Kiểm tra</button><button class="btn sm ghost" data-show>Xem đáp án</button></div>';
      if (ik === "vi") ph += '<div class="acts"><button class="btn sm" data-reveal>Xem đáp án</button></div>';
      ph += ansBox(it.a);
      if (ik === "vi") ph += '<div class="self on">Bạn dịch đúng ý chưa? <button class="btn sm" data-self="1">✓ Đúng rồi</button><button class="btn sm ghost" data-self="0">✗ Chưa đúng</button></div>';
      if (ik === "zh" || ik === "sort") ph += '<div class="self">Câu của bạn khác đáp án nhưng vẫn đúng ý? <button class="btn sm ghost" data-self="1">✓ Tính là đúng</button></div>';
      if (it.why) ph += '<div class="why">💡 ' + zh(it.why) + "</div>";
      ph += "</div>";
    });
    ph += '<div class="acts" style="margin:4px 0 8px"><button class="btn sm ghost" data-reset="' + gi + '">↺ Làm lại phần này</button></div></div>';
  });
  if (Q.length) {
    toc.push(["luyentap", "🏆", "Luyện tập", "ex"]);
    h += '<section class="sec" id="luyentap">' + secHead("luyentap", "🏆", "Luyện tập", Q.length + " câu · làm xong máy sẽ chấm sao cho bạn") +
      '<div class="practice-top"><span class="sc" id="sc">Đúng 0 / ' + Q.length + '</span><span class="bar"><i id="scbar"></i></span><span class="stars" id="stars">☆☆☆</span></div>' + ph +
      '<div class="donebox" id="donebox"></div></section>';
  }
  // trước / sau
  const pos = IDX.findIndex(x => x.id === NP.id);
  if (pos >= 0) {
    const pv = IDX[pos - 1], nx = IDX[pos + 1];
    h += '<div class="pager">' + (pv ? '<a href="' + pv.id + '.html"><small>‹ Bài trước · ' + esc(LVL(pv)) + " · " + pv.no + '</small><span class="z">' + esc(pv.zh) + "</span></a>" : "<span></span>") +
      (nx ? '<a class="next" href="' + nx.id + '.html"><small>Bài tiếp · ' + esc(LVL(nx)) + " · " + nx.no + ' ›</small><span class="z">' + esc(nx.zh) + "</span></a>" : "") + "</div>";
  }
  document.getElementById("main").innerHTML = h;
  { const on = document.querySelector(".series a.on"); if (on) on.parentNode.scrollLeft = Math.max(0, on.offsetLeft - 70); }   // điện thoại: thanh bộ bài cuộn tới bài đang học
  document.getElementById("toc").innerHTML = '<div class="tt">Trong bài này</div>' + toc.map(([id, ic, t, c]) => '<a href="#' + id + '" data-to="' + id + '"' + (c ? ' class="' + c + '"' : "") + '><span class="i">' + ic + "</span><span>" + zh(t, false, true) + "</span></a>").join("");
  document.getElementById("mnav").innerHTML = toc.map(([id, ic, t]) => '<a href="#' + id + '" data-to="' + id + '">' + ic + " " + zh(t, false, true) + "</a>").join("");
  document.getElementById("crumb").innerHTML = esc(LVL(NP)) + " · " + NP.no + ' · <span class="z">' + esc(NP.zh) + "</span>";
  document.title = NP.zh + " · " + LVL(NP) + " · " + (SITE.title || "Ngữ pháp HSK") + " · Kiến Học Tập";

  // ---------- chấm điểm ----------
  const prog = store.get("np-prog", {});
  prog[NP.id] = Object.assign({ total: Q.length }, prog[NP.id] || {}, { seen: 1, total: Q.length }); store.set("np-prog", prog);
  const M = () => window.MiMi;
  function setState(i, ok, quiet) {
    const q = Q[i]; const el = document.querySelector('.q[data-q="' + i + '"]');
    q.state = ok ? "right" : "wrong"; el.classList.remove("right", "wrong"); el.classList.add(q.state, "show");
    if (!quiet && M()) ok ? M().cheer() : M().cry();
    score();
  }
  function score() {
    const right = Q.filter(q => q.state === "right").length, done = Q.filter(q => q.state).length;
    const sc = document.getElementById("sc"); if (!sc) return;
    sc.textContent = "Đúng " + right + " / " + Q.length + (done < Q.length ? " · còn " + (Q.length - done) + " câu" : "");
    document.getElementById("scbar").style.width = (100 * right / Q.length) + "%";
    const pct = right / Q.length, st = pct >= .9 ? 3 : pct >= .7 ? 2 : pct >= .4 ? 1 : 0;
    document.getElementById("stars").textContent = "★".repeat(st) + "☆".repeat(3 - st);
    const p = store.get("np-prog", {}); p[NP.id] = Object.assign(p[NP.id] || {}, { right, done, total: Q.length, seen: 1 }); store.set("np-prog", p);
    const box = document.getElementById("donebox");
    if (done === Q.length && !box.classList.contains("on")) {
      box.innerHTML = '<div class="big">' + "⭐".repeat(Math.max(1, st)) + "</div><h3>" + (st >= 3 ? "Xuất sắc! Bạn nắm chắc 「" + esc(NP.zh) + "」 rồi!" : st >= 2 ? "Làm tốt lắm! Xem lại vài câu sai là ổn." : "Cố lên! Đọc lại phần Ghi nhớ nhanh rồi làm lại nhé.") +
        "</h3><p>Đúng " + right + " / " + Q.length + " câu.</p>" + (pos >= 0 && IDX[pos + 1] ? '<a class="btn" href="' + IDX[pos + 1].id + '.html">Học tiếp: ' + esc(IDX[pos + 1].zh) + " ›</a>" : "");
      box.classList.add("on");
      if (M()) setTimeout(() => M().cheer(st >= 2 ? ["太棒了！全部完成！🎉", "Tuyệt vời! Bạn làm xong hết rồi!"] : ["加油！再练一次！💪", "Cố lên! Luyện thêm lần nữa nhé!"]), 400);
    } else if (done < Q.length) box.classList.remove("on");
  }
  function checkText(i) {
    const q = Q[i], el = document.querySelector('.q[data-q="' + i + '"]');
    const ta = el.querySelector("textarea"), bu = el.querySelector("[data-built]");
    const val = nz(ta ? ta.value : bu ? bu.textContent : "");
    if (!val) { if (M()) M().say(["先写答案吧～", "Bạn viết câu trả lời trước nhé!"]); return; }
    const ok = alts(q.a).some(a => a === val);
    setState(i, ok);
    el.querySelector(".self").classList.toggle("on", !ok);
  }
  document.addEventListener("click", e => {
    const b = e.target.closest("button"); if (!b) return;
    const el = b.closest(".q"); const i = el ? +el.dataset.q : -1; const q = Q[i];
    if (b.dataset.check !== undefined) checkText(i);
    else if (b.dataset.show !== undefined) { el.classList.add("show"); if (!q.state) { setState(i, false, true); el.querySelector(".self").classList.add("on"); } }
    else if (b.dataset.reveal !== undefined) { el.classList.add("show"); }
    else if (b.dataset.self !== undefined) { setState(i, b.dataset.self === "1"); el.querySelectorAll(".self").forEach(x => x.classList.remove("on")); }
    else if (b.dataset.pick !== undefined) {
      if (q.state) return;
      const pick = b.dataset.pick; let ok;
      if (q.kind === "tf") ok = String(q.a).trim().toLowerCase().startsWith(pick.toLowerCase());
      else if (q.kind === "choose") {
        // đáp án đúng = lựa chọn dài nhất mà đáp án bắt đầu bằng nó (vd 太...了 trước 太)
        const best = [...el.querySelectorAll(".opt")].filter(o => nz(q.a).startsWith(nz(o.dataset.pick))).sort((x, y) => nz(y.dataset.pick).length - nz(x.dataset.pick).length)[0];
        ok = best === b;
        if (!ok && best) best.classList.add("right");
      }
      else ok = pick === q.a;
      b.classList.add(ok ? "right" : "wrong");
      if (!ok && q.kind === "quiz") el.querySelectorAll(".opt").forEach(o => { if (o.dataset.pick === q.a) o.classList.add("right"); });
      el.querySelectorAll(".opt").forEach(o => { o.disabled = true; });
      setState(i, ok);
    }
    else if (b.dataset.tok !== undefined) { const bu = el.querySelector("[data-built]"); bu.textContent += b.dataset.tok; b.classList.add("used"); b.dataset.pos = bu.textContent.length; }
    else if (b.dataset.undo !== undefined) {
      const last = [...el.querySelectorAll(".chip.used")].sort((x, y) => (+x.dataset.pos) - (+y.dataset.pos)).pop();
      if (last) { const bu = el.querySelector("[data-built]"); bu.textContent = bu.textContent.slice(0, bu.textContent.length - last.dataset.tok.length); last.classList.remove("used"); }
    }
    else if (b.dataset.reset !== undefined) {
      document.querySelectorAll('.xg[data-g="' + b.dataset.reset + '"] .q').forEach(x => {
        const k = +x.dataset.q; Q[k].state = null; x.classList.remove("right", "wrong", "show");
        x.querySelectorAll("textarea").forEach(t => { t.value = ""; });
        x.querySelectorAll("[data-built]").forEach(t => { t.textContent = ""; });
        x.querySelectorAll(".chip").forEach(c => c.classList.remove("used"));
        x.querySelectorAll(".opt").forEach(o => { o.disabled = false; o.classList.remove("right", "wrong"); });
        x.querySelectorAll(".self").forEach(s => s.classList.toggle("on", Q[k].kind === "vi"));
      });
      score(); if (M()) { M().hop(); M().say(["再来一次！", "Làm lại nào!"]); }
    }
  });
  document.addEventListener("input", e => { if (e.target.tagName === "TEXTAREA") { e.target.style.height = "auto"; e.target.style.height = e.target.scrollHeight + "px"; } });
  document.addEventListener("keydown", e => { if (e.key === "Enter" && !e.shiftKey && e.target.tagName === "TEXTAREA") { const el = e.target.closest(".q"); const i = +el.dataset.q; if (Q[i].kind === "zh") { e.preventDefault(); checkText(i); } } });

  // ---------- pinyin, mục lục theo cuộn, thanh đọc ----------
  const tpy = document.getElementById("tpy");
  if (store.get("np-py", 0) === 1 || store.get("np-py", "0") === "1") { document.body.classList.add("py-on"); tpy.classList.add("on"); }
  tpy.onclick = () => { const on = document.body.classList.toggle("py-on"); tpy.classList.toggle("on", on); store.set("np-py", on ? 1 : 0); };
  const links = [...document.querySelectorAll("[data-to]")];
  const secs = toc.map(t => document.getElementById(t[0])).filter(Boolean);
  function onScroll() {
    const d = document.documentElement, max = d.scrollHeight - d.clientHeight;
    document.getElementById("readbar").style.width = (max > 0 ? 100 * d.scrollTop / max : 0) + "%";
    let cur = secs[0] && secs[0].id;
    secs.forEach(s => { if (s.getBoundingClientRect().top < 160) cur = s.id; });
    links.forEach(a => a.classList.toggle("on", a.dataset.to === cur));
    const m = document.querySelector('.mnav a.on'); if (m && m.dataset.seen !== cur) { m.dataset.seen = cur; m.scrollIntoView({ inline: "center", block: "nearest" }); }
  }
  window.addEventListener("scroll", onScroll, { passive: true }); onScroll();

  // ---------- MiMi ----------
  if (window.MiMi) {
    const tips = (S.tips || []).map(t => ["小贴士 💡", t]);
    const sm = (Array.isArray(S.summary) ? S.summary : []).filter(x => !/^🇨🇳/.test(x)).map(t => ["记住哦！", t]);
    window.MiMi.lines = [["一起学「" + NP.zh + "」吧！", "Cùng học 「" + NP.zh + "」 nhé!"]].concat(sm, tips, [["做练习吧！✏️", "Kéo xuống cuối trang để luyện tập nhé!"]]);
    window.MiMi.init();
    setTimeout(() => window.MiMi.say(["你好！我是咪咪！", "Chào bạn! Hôm nay mình học 「" + NP.zh + "」 nhé!"]), 900);
    let saidEx = false;
    window.addEventListener("scroll", () => {
      const ex = document.getElementById("luyentap");
      if (!saidEx && ex && ex.getBoundingClientRect().top < window.innerHeight * 0.6) { saidEx = true; window.MiMi.hop(); setTimeout(() => window.MiMi.say(["加油！💪", "Đến phần luyện tập rồi, cố lên!"]), 700); }
    }, { passive: true });
  }
})();
