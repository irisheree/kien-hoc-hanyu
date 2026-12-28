/* Luyện dịch HSK – Kiến Học Tập. Dữ liệu: window.LD = {grammar:{id:{...}}, items:[...]} */
(function () {
  "use strict";
  var LD = window.LD || { grammar: {}, items: [] };
  var G = LD.grammar, ITEMS = LD.items;
  // Bài ngữ pháp đầy đủ (web NguPhap_HSK đặt trong thư mục nguphap/ cùng site). Để "" nếu không có.
  var NGUPHAP = window.NGUPHAP_URL != null ? window.NGUPHAP_URL : "nguphap/np/";
  var OK = 0.85, HALF = 0.6;
  var $ = function (s) { return document.querySelector(s); };
  var LVNAME = ["", "Sơ cấp", "Sơ cấp", "Trung cấp", "Trung cấp", "Cao cấp", "Cao cấp"];

  /* ---------- tiện ích ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k)); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  var CJK = /[㐀-鿿豈-﫿]/;
  // bọc chữ Hán bằng span.zh để dùng đúng phông
  function zh(s) { return esc(s).replace(/[㐀-鿿豈-﫿　-〿＀-￯…·]+/g, function (m) { return CJK.test(m) ? '<span class="zh">' + m + "</span>" : m; }); }

  /* ---------- chuẩn hoá & chấm ---------- */
  var DIG = "零一二三四五六七八九";
  function num2zh(n) {
    n = parseInt(n, 10); if (isNaN(n) || n > 99999) return null;
    if (n < 10) return DIG[n];
    var units = ["", "十", "百", "千", "万"], s = "", str = String(n), zero = false;
    for (var i = 0; i < str.length; i++) {
      var d = +str[i], u = units[str.length - 1 - i];
      if (d === 0) { zero = true; continue; }
      if (zero && s) s += "零"; zero = false;
      s += (d === 1 && u === "十" && i === 0 ? "" : DIG[d]) + u;
    }
    return s;
  }
  function normZh(s) {
    s = String(s || "").replace(/[０-９]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 65248); });
    s = s.replace(/\d+/g, function (m) { return num2zh(m) || m; });
    return s.replace(/[^㐀-鿿豈-﫺-zA-Z0-9]/g, "").toLowerCase();
  }
  function lcs(a, b) { // trả về [độ dài, dấu khớp của a, dấu khớp của b]
    var n = a.length, m = b.length, dp = [], i, j;
    for (i = 0; i <= n; i++) { dp.push(new Array(m + 1).fill(0)); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    var ma = new Array(n).fill(false), mb = new Array(m).fill(false); i = 0; j = 0;
    while (i < n && j < m) { if (a[i] === b[j]) { ma[i] = mb[j] = true; i++; j++; } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++; }
    return [dp[0][0], ma, mb];
  }
  function gradeZh(user, it) {
    var u = Array.from(normZh(user)), best = null;
    [it.zh].concat(it.alt || []).forEach(function (ref) {
      var r = Array.from(normZh(ref)); if (!r.length) return;
      var L = lcs(u, r), sc = u.length + r.length ? 2 * L[0] / (u.length + r.length) : 0;
      if (!best || sc > best.score) best = { score: sc, ref: ref, r: r, u: u, mu: L[1], mr: L[2], miss: r.length - L[0], extra: u.length - L[0] };
    });
    best = best || { score: 0, ref: it.zh, r: Array.from(normZh(it.zh)), u: u, mu: [], mr: [], miss: 99, extra: 0 };
    // Đúng: không thiếu chữ nào (thừa ≤ 2 chữ như 了/的), hoặc câu dài lệch rất ít (≥ 95%)
    // Đoạn văn dài: chấm theo % (≥ 85% đúng), không đòi đủ từng chữ
    if (it.kind === "dv") best.pt = best.score >= 0.88 && best.miss <= best.r.length * 0.08 ? 1 : best.score >= HALF ? 0.5 : 0;
    else best.pt = (best.miss === 0 && best.extra <= 2) || best.score >= 0.95 ? 1 : best.score >= HALF ? 0.5 : 0;
    return best;
  }
  function deacc(s) { return s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").replace(/Đ/g, "D"); }
  function normVi(s) { return " " + deacc(String(s || "").toLowerCase()).replace(/[^a-z0-9\s]/g, " ").replace(/\s+/g, " ").trim() + " "; }
  function gradeVi(user, it) {
    var u = normVi(user), kws = (it.kw || []).filter(Boolean), res = [];
    kws.forEach(function (k) {
      var alts = k.split("|"), hit = alts.some(function (a) { var n = normVi(a); return n.trim() && u.indexOf(n) >= 0; });
      res.push({ k: alts[0], hit: hit });
    });
    var us = u.trim().split(" ").filter(Boolean), rs = normVi(it.vi).trim().split(" ").filter(Boolean), cnt = {}, common = 0;
    rs.forEach(function (w) { cnt[w] = (cnt[w] || 0) + 1; });
    us.forEach(function (w) { if (cnt[w] > 0) { cnt[w]--; common++; } });
    var ov = us.length + rs.length ? 2 * common / (us.length + rs.length) : 0;
    var kr = res.length ? res.filter(function (x) { return x.hit; }).length / res.length : null;
    var score = kr == null ? ov : 0.7 * kr + 0.3 * Math.min(1, ov * 1.4);
    if (!us.length) score = 0;
    return { score: score, kws: res, ov: ov };
  }

  /* ---------- trạng thái ---------- */
  var cfg = Object.assign({ lvs: [1], dir: "v2z", num: 10, kinds: ["cb"] }, store("ld-cfg") || {});
  if (!Array.isArray(cfg.kinds) || !cfg.kinds.length) cfg.kinds = ["cb"];
  var KNAME = { cb: "Câu cơ bản", nc: "Câu nâng cao", dv: "Đoạn văn" };
  var Q = [], qi = 0, R = [], cur = null;

  /* ---------- pinyin bật / tắt ---------- */
  var pyOn = store("ld-py"); if (pyOn == null) pyOn = true;
  function applyPy() {
    document.body.classList.toggle("nopy", !pyOn);
    document.querySelectorAll(".pytg").forEach(function (b) { b.setAttribute("aria-pressed", pyOn ? "true" : "false"); });
  }
  document.querySelectorAll(".pytg").forEach(function (b) { b.addEventListener("click", function () { pyOn = !pyOn; store("ld-py", pyOn); applyPy(); }); });
  applyPy();

  /* ---------- màn chọn bài ---------- */
  var KHT = (function () { try { var q = new URLSearchParams(location.search), g = q.get("g"), lv = +q.get("lv") || 0; if (!g && !lv) return null; return { g: g ? g.split(",") : [], lv: lv, n: +q.get("n") || 10, dir: q.get("dir") || "" }; } catch (e) { return null; } })();
  if (KHT) { cfg = Object.assign({}, cfg, { num: KHT.n }); if (KHT.dir) cfg.dir = KHT.dir; if (KHT.lv) cfg.lvs = [KHT.lv]; }
  function khtG(x) { return !!(KHT && KHT.g.length && (!KHT.lv || x.lv <= KHT.lv) && (x.g || []).some(function (t) { return KHT.g.indexOf(t) >= 0; })); }
  function khtLv(x) { return !!(KHT && KHT.lv && x.lv === KHT.lv && (x.kind || "cb") === "cb" && !khtG(x)); }
  function poolOf(c) { if (KHT) return ITEMS.filter(function (x) { return khtG(x) || khtLv(x); }); return ITEMS.filter(function (x) { return c.lvs.indexOf(x.lv) >= 0 && c.kinds.indexOf(x.kind || "cb") >= 0; }); }
  function renderSetup() {
    var ch = $("#lv-chips"); ch.innerHTML = "";
    for (var l = 1; l <= 6; l++) {
      var n = ITEMS.filter(function (x) { return x.lv === l; }).length;
      var b = document.createElement("button"); b.type = "button"; b.className = "chip" + (cfg.lvs.indexOf(l) >= 0 ? " on" : "");
      b.style.setProperty("--c", "var(--l" + l + ")");
      b.dataset.lv = l; b.innerHTML = '<span class="n">HSK</span><b>' + l + "</b><small>" + LVNAME[l] + " · " + n + " câu</small>";
      ch.appendChild(b);
    }
    segOn("#dir-seg", cfg.dir);
    document.querySelectorAll("#kind-chips button").forEach(function (b) {
      var k = b.dataset.v, n = ITEMS.filter(function (x) { return (x.kind || "cb") === k && cfg.lvs.indexOf(x.lv) >= 0; }).length;
      b.classList.toggle("on", cfg.kinds.indexOf(k) >= 0); b.classList.toggle("dis", !n);
      b.title = n ? n + " bài ở cấp đã chọn" : "Cấp đã chọn chưa có dạng này";
    });
    var std = [5, 10, 15, 20, 30].indexOf(+cfg.num) >= 0;
    segOn("#num-seg", std ? String(cfg.num) : "");
    $("#num-seg .custom").classList.toggle("on", !std);
    $("#num-custom").value = std ? "" : cfg.num;
    var p = poolOf(cfg).length;
    $("#pool-info").innerHTML = cfg.lvs.length
      ? (p ? "🎲 Lấy ngẫu nhiên <b>" + Math.min(p, cfg.num) + " bài</b> từ " + cfg.lvs.map(function (x) { return "HSK " + x; }).join(", ") + " · " + cfg.kinds.map(function (k) { return KNAME[k]; }).join(", ") + " (" + p + " bài)" + (p < cfg.num ? ". Chưa đủ " + cfg.num + " bài nên lấy hết." : ".")
        : "Cấp đã chọn chưa có dạng bài này. Hãy chọn thêm cấp hoặc dạng khác (nâng cao: HSK 4–6, đoạn văn: HSK 5–6).")
      : "Hãy chọn ít nhất một cấp độ.";
    $("#btn-start").disabled = !cfg.lvs.length || !p;
    if (KHT) { var tenG = KHT.g.map(function (k) { return G[k] ? G[k].name : k; }); var st = document.querySelectorAll(".setup .step"); if (st[0]) st[0].hidden = true; if (st[2]) st[2].hidden = true;
      $("#pool-info").innerHTML = "🎯 <b>Theo lộ trình</b>: " + (tenG.length ? "chủ điểm " + esc(tenG.join(" · ")) : "câu HSK " + KHT.lv) + " · lấy <b>" + Math.min(p, cfg.num) + " câu</b>" + (KHT.lv && tenG.length ? " (thiếu thì thêm câu HSK " + KHT.lv + ")" : "") + ".";
      $("#btn-start").disabled = !p; }
  }
  function segOn(sel, v) { document.querySelectorAll(sel + " button").forEach(function (b) { b.classList.toggle("on", b.dataset.v === v); }); }
  function saveCfg() { if (!KHT) store("ld-cfg", cfg); renderSetup(); }

  $("#lv-chips").addEventListener("click", function (e) {
    var b = e.target.closest(".chip"); if (!b) return; var l = +b.dataset.lv, i = cfg.lvs.indexOf(l);
    if (i >= 0) cfg.lvs.splice(i, 1); else cfg.lvs.push(l); cfg.lvs.sort(); saveCfg();
  });
  $("#lv-all").onclick = function () { cfg.lvs = [1, 2, 3, 4, 5, 6]; saveCfg(); };
  $("#lv-none").onclick = function () { cfg.lvs = []; saveCfg(); };
  $("#dir-seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { cfg.dir = b.dataset.v; saveCfg(); } });
  $("#kind-chips").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var k = b.dataset.v, i = cfg.kinds.indexOf(k);
    if (i >= 0) { if (cfg.kinds.length > 1) cfg.kinds.splice(i, 1); } else cfg.kinds.push(k);
    saveCfg();
  });
  $("#num-seg").addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { cfg.num = +b.dataset.v; saveCfg(); } });
  $("#num-custom").addEventListener("change", function () { var v = Math.max(1, Math.min(300, parseInt(this.value, 10) || 10)); cfg.num = v; saveCfg(); });
  $("#btn-start").onclick = function () { start(pick(cfg)); };

  function pick(c) {
    if (KHT) { var out = shuffle(ITEMS.filter(khtG)).concat(shuffle(ITEMS.filter(khtLv))).slice(0, c.num); var dd = shuffle(out.map(function (_, i) { return i % 2 ? "z2v" : "v2z"; })); return shuffle(out).map(function (it, i) { return { it: it, dir: c.dir === "mix" ? dd[i] : c.dir }; }); }
    // chia đều giữa các cấp đã chọn
    var by = {}, out = [];
    // chia đều theo (cấp × dạng bài)
    poolOf(c).forEach(function (x) { var key = x.lv + (x.kind || "cb"); (by[key] = by[key] || []).push(x); });
    var lists = Object.keys(by).map(function (k) { return shuffle(by[k]); });
    lists = shuffle(lists);
    var n = Math.min(c.num, poolOf(c).length), k = 0;
    while (out.length < n) { var L = lists[k % lists.length]; if (L.length) out.push(L.pop()); k++; if (k > 10000) break; }
    out = shuffle(out);
    var dirs;
    if (c.dir === "mix") { dirs = shuffle(out.map(function (_, i) { return i % 2 ? "z2v" : "v2z"; })); }
    return out.map(function (it, i) { return { it: it, dir: c.dir === "mix" ? dirs[i] : c.dir }; });
  }

  /* ---------- làm bài ---------- */
  function show(v) { ["#v-setup", "#v-quiz", "#v-sum"].forEach(function (s) { $(s).hidden = s !== v; }); window.scrollTo(0, 0); }
  function start(list) {
    if (!list.length) return;
    Q = list; qi = 0; R = []; show("#v-quiz"); renderQ();
    if (window.MiMi) { MiMi.hop(); setTimeout(function () { MiMi.say(["开始吧！加油！", "Bắt đầu nào! Cố lên!"]); }, 600); }
  }
  function renderQ() {
    cur = Q[qi]; var it = cur.it, v2z = cur.dir === "v2z";
    $("#prog-fill").style.width = (qi / Q.length * 100) + "%";
    $("#qcount").textContent = (qi + 1) + " / " + Q.length;
    var kind = it.kind || "cb", long = kind !== "cb";
    $("#qmeta").innerHTML = '<span class="tag lv" style="--c:var(--l' + it.lv + ')">HSK ' + it.lv + "</span>" +
      (kind !== "cb" ? '<span class="tag kind-' + kind + '">' + (kind === "nc" ? "🔥 " : "📜 ") + KNAME[kind] + "</span>" : "") +
      (it.topic ? '<span class="tag">' + zh(it.topic) + "</span>" : "");
    $("#qdir").textContent = (kind === "dv" ? "Dịch cả đoạn sang " : "Dịch sang ") + (v2z ? "tiếng Trung (chữ Hán)" : "tiếng Việt");
    var qt = $("#qtext"); qt.className = "qtext" + (v2z ? "" : " zhq") + (long ? " long" : ""); qt.innerHTML = v2z ? esc(it.vi) : zh(it.zh);
    $("#qpy").textContent = v2z ? "" : it.py;
    var a = $("#ans"); a.value = ""; a.readOnly = false; a.className = v2z ? "zhin" : ""; a.rows = kind === "dv" ? 7 : kind === "nc" ? 4 : 3;
    a.placeholder = v2z ? "Gõ chữ Hán… (bật bộ gõ tiếng Trung)" : "Gõ bản dịch tiếng Việt…";
    $("#result").hidden = true; $("#acts-next").hidden = true; $("#acts-ask").hidden = false;
    $("#btn-override").hidden = false;
    $("#gpanel").innerHTML = '<div class="gp-empty"><div class="zh big">怎么翻译？</div><p>Dịch xong bấm <b>Kiểm tra</b>, máy sẽ giảng <b>cách dịch từng vế</b> và <b>ngữ pháp</b> của câu này ở đây.</p></div>';
    setTimeout(function () { a.focus(); }, 50);
  }
  function check(skip) {
    var it = cur.it, v2z = cur.dir === "v2z", user = $("#ans").value.trim();
    if (!skip && !user) { $("#ans").focus(); if (window.MiMi) MiMi.say(["写点儿什么吧～", "Bạn gõ bản dịch trước nhé!"]); return; }
    if (!skip && v2z && !CJK.test(user)) { if (window.MiMi) MiMi.say(["请写汉字哦！", "Hãy gõ bằng chữ Hán nhé (không gõ pinyin)!"], "sad"); return; }
    var g = skip ? null : (v2z ? gradeZh(user, it) : gradeVi(user, it));
    var sc = skip ? 0 : g.score, pt = skip ? 0 : g.pt != null ? g.pt : sc >= OK ? 1 : sc >= HALF ? 0.5 : 0;
    var rec = { it: it, dir: cur.dir, user: user, score: sc, pt: pt, skip: !!skip, over: false };
    R.push(rec);
    renderResult(rec, g);
    renderGrammar(it, $("#gpanel"), true);
    if (window.LD_HOOK && LD_HOOK.cham) try { LD_HOOK.cham(rec); } catch (e) {} // website: 🔖 Câu cần ôn
    $("#ans").readOnly = true; $("#acts-ask").hidden = true; $("#acts-next").hidden = false;
    $("#btn-override").hidden = pt === 1;
    $("#btn-next").textContent = qi + 1 < Q.length ? "Câu tiếp ▶" : "Xem tổng kết 🏁";
    $("#btn-next").focus();
    if (window.MiMi) { if (pt === 1) MiMi.cheer(); else if (pt === 0.5) MiMi.say(["差一点儿！", "Gần đúng rồi! Xem phần còn thiếu nhé."], "happy"); else MiMi.cry(); }
  }
  function renderResult(rec, g) {
    var it = rec.it, v2z = rec.dir === "v2z", box = $("#result"), h = "";
    var cls = rec.pt === 1 ? "r-ok" : rec.pt === 0.5 ? "r-half" : "r-bad";
    var lab = rec.skip ? "😶 Chưa trả lời" : rec.pt === 1 ? "✅ Đúng" + (rec.over ? " (bạn tự chấm)" : "") : rec.pt === 0.5 ? "🟡 Gần đúng" : "❌ Chưa đúng";
    h += '<div class="verdict">' + lab + (rec.skip ? "" : '<span class="pct">' + Math.round(rec.score * 100) + "%</span>") + "</div>";
    if (v2z) {
      if (g && !rec.skip) {
        h += '<div class="rlab">Bản dịch của bạn</div><div class="diff">' + g.u.map(function (c, i) { return '<span class="' + (g.mu[i] ? "h" : "x") + '">' + esc(c) + "</span>"; }).join("") + "</div>";
        h += '<div class="rlab">Đáp án gần nhất' + (g.ref !== it.zh ? " (cách dịch khác)" : "") + ' – chữ đỏ là chỗ bạn thiếu / sai</div><div class="diff">' + g.r.map(function (c, i) { return '<span class="' + (g.mr[i] ? "h" : "m") + '">' + esc(c) + "</span>"; }).join("") + "</div>";
      }
      h += '<div class="rlab">Đáp án</div><div class="diff">' + zh(it.zh) + '</div><div class="refpy">' + esc(it.py) + "</div>";
      if (it.alt && it.alt.length) h += '<div class="rlab">Cũng đúng</div><div class="alts">' + it.alt.map(zh).join("<br>") + "</div>";
    } else {
      h += '<div class="rlab">Câu gốc</div><div class="diff">' + zh(it.zh) + '</div><div class="refpy">' + esc(it.py) + "</div>";
      h += '<div class="rlab">Bản dịch tham khảo</div><div class="diff vi">' + esc(it.vi) + "</div>";
      if (g && g.kws && g.kws.length) h += '<div class="rlab">Ý chính cần có</div><div class="kws">' + g.kws.map(function (k) { return '<span class="kw ' + (k.hit ? "h" : "m") + '">' + (k.hit ? "✓ " : "✗ ") + esc(k.k) + "</span>"; }).join("") + "</div>";
    }
    box.className = cls; box.innerHTML = h; box.hidden = false;
  }
  function gItem(id, open, extra) {
    var x = G[id]; if (!x) return "";
    var h = '<details class="gitem"' + (open ? " open" : "") + "><summary><b>" + zh(x.name) + "</b>" + '<span class="glv">HSK ' + (x.lv || "") + "</span>" + (extra || "") + '</summary><div class="gbody">';
    if (x.formula) h += '<div class="formula">' + zh(x.formula) + "</div>";
    if (x.explain) h += "<p>" + zh(x.explain) + "</p>";
    if (x.tip) h += '<p class="gt">💡 ' + zh(x.tip) + "</p>";
    if (x.pitfall) h += '<p class="pit">⚠ ' + zh(x.pitfall) + "</p>";
    if (x.ex && x.ex.length) h += '<ul class="ex">' + x.ex.map(function (e) { return '<li><span class="zh">' + esc(e[0]) + '</span><span class="py">' + esc(e[1] || "") + "</span>" + esc(e[2] || "") + "</li>"; }).join("") + "</ul>";
    if (NGUPHAP && /^h\d-\d\d$/.test(id)) h += '<a class="more" href="' + NGUPHAP + id + '.html" target="_blank" rel="noopener">📖 Xem bài ngữ pháp đầy đủ →</a>';
    return h + "</div></details>";
  }
  // Phân tích kiểu sách: câu đề → cấu trúc → công thức → từng vế → lưu ý → ⇒ đáp án
  function bookHtml(it, dir, no) {
    var v2z = dir !== "z2v", p = it.pt || {}, h = '<div class="book">';
    h += '<div class="book-h">' + (no ? '<span class="no">' + no + "</span>" : "") +
      (it.kind === "dv" ? "<h3>📜 " + zh(it.topic || "Đoạn văn") + "</h3>" : v2z ? "<h3>" + esc(it.vi) + "</h3>" : '<h3 class="zhh">' + esc(it.zh) + "</h3>") + "</div>";
    if (p.ct) h += '<p class="ct">' + zh(p.ct) + "</p>";
    if (p.f) h += '<div class="f"><span>' + zh(p.f) + "</span></div>";
    (p.ve || []).forEach(function (v) {
      var t = String(v.t || ""), m = t.match(/^([^:：]{1,24}[:：])\s*(.*)$/);
      h += '<div class="ve"><h4>' + (m ? esc(m[1]) + " <b>" + zh(m[2]) + "</b>" : "<b>" + zh(t) + "</b>") + "</h4>" +
        [].concat(v.g || []).map(function (s) { return "<p>" + zh(s) + "</p>"; }).join("") + "</div>";
    });
    if (!p.ve && it.guide) h += '<p class="ct">' + zh(it.guide) + "</p>";
    if (p.luu_y) h += '<div class="luuy">⚠ ' + zh(p.luu_y) + "</div>";
    h += '<div class="final"><span class="arr">⇒</span>' + (v2z
      ? '<span class="zh' + (it.kind === "dv" ? " long" : "") + '">' + esc(it.zh) + '</span><span class="py">' + esc(it.py) + "</span>"
      : '<span class="vi" style="display:inline;color:var(--pd);font-weight:600">' + esc(it.vi) + '</span><span class="py">' + esc(it.py) + "</span>");
    if (v2z && it.alt && it.alt.length) h += '<div class="also">Cũng có thể nói: ' + it.alt.map(function (a) { return '<span class="zh">' + esc(a) + "</span>"; }).join(" / ") + "</div>";
    if (it.note) h += '<div class="also">📝 ' + zh(it.note) + "</div>";
    return h + "</div></div>";
  }
  function renderGrammar(it, el) {
    var h = bookHtml(it, cur ? cur.dir : "v2z", qi + 1);
    if (it.g && it.g.length) h += '<div class="gram"><h4>📚 Ngữ pháp trong câu</h4>' + it.g.map(function (id, i) { return gItem(id, i === 0); }).join("") + "</div>";
    el.innerHTML = h; el.scrollTop = 0;
  }
  $("#btn-check").onclick = function () { check(false); };
  $("#btn-skip").onclick = function () { check(true); };
  $("#btn-override").onclick = function () {
    var r = R[R.length - 1]; if (!r) return; r.pt = 1; r.over = true; r.skip = false;
    var it = r.it; renderResult(r, r.dir === "v2z" ? gradeZh(r.user, it) : gradeVi(r.user, it));
    this.hidden = true; if (window.MiMi) MiMi.cheer();
    if (window.LD_HOOK && LD_HOOK.cham) try { LD_HOOK.cham(r); } catch (e) {}
  };
  $("#btn-next").onclick = next;
  function next() { qi++; if (qi < Q.length) renderQ(); else summary(); }
  $("#ans").addEventListener("keydown", function (e) {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault(); if (!$("#acts-ask").hidden) check(false); else next();
    }
  });
  $("#btn-quit").onclick = function () {
    if (!R.length) { show("#v-setup"); renderSetup(); return; }
    // Hỏi ngay trong trang (confirm() bị chặn trong Zalo / Facebook / app)
    if (document.getElementById("ld-hoi")) return;
    var o = document.createElement("div"); o.id = "ld-hoi";
    o.style.cssText = "position:fixed;inset:0;z-index:2147483600;background:rgba(32,49,65,.45);display:flex;align-items:center;justify-content:center;padding:16px";
    o.innerHTML = '<div style="background:#fff;border-radius:18px;padding:20px 20px 16px;max-width:360px;width:100%;box-shadow:0 20px 50px rgba(32,49,65,.35);font-family:inherit">' +
      '<b style="font-size:17px">Thoát bài đang làm?</b><p style="margin:8px 0 16px;color:#637688">Bạn đã làm ' + R.length + " câu. Thoát sẽ chuyển sang bảng tổng kết các câu đã làm.</p>" +
      '<div style="display:flex;gap:8px;justify-content:flex-end;flex-wrap:wrap"><button type="button" class="btn ghost" data-k="0">Làm tiếp</button><button type="button" class="btn" data-k="1">Thoát &amp; xem tổng kết</button></div></div>';
    o.addEventListener("click", function (e) {
      var b = e.target.closest("[data-k]"); if (!b && e.target !== o) return;
      o.remove(); if (b && b.dataset.k === "1") summary();
    });
    document.body.appendChild(o);
    var nut = o.querySelector('[data-k="0"]'); if (nut) nut.focus();
  };

  /* ---------- tổng kết ---------- */
  function summary() {
    $("#prog-fill").style.width = "100%";
    var n = R.length, tot = R.reduce(function (s, r) { return s + r.pt; }, 0);
    var ten = n ? Math.round(tot / n * 100) / 10 : 0, pct = n ? Math.round(tot / n * 100) : 0;
    var nOk = R.filter(function (r) { return r.pt === 1; }).length, nHalf = R.filter(function (r) { return r.pt === 0.5; }).length, nBad = n - nOk - nHalf;
    var wrong = R.filter(function (r) { return r.pt < 1; });
    var msg = pct >= 90 ? "Xuất sắc! 太棒了！" : pct >= 75 ? "Rất tốt! 很好！" : pct >= 50 ? "Khá ổn, ôn thêm chút nữa nhé! 加油！" : "Đừng nản, ôn lại phần dưới rồi làm lại nhé! 没关系！";
    var h = '<div class="card">';
    h += '<div class="sum-top"><div class="score" style="--v:' + pct + '"><div><b>' + ten + '</b><small>/ 10 điểm</small></div></div><div><h2>' + zh(msg) + "</h2>" +
      '<div>Bạn đạt <b>' + tot + " / " + n + "</b> câu (" + pct + "%) · " + dirText() + "</div>" +
      '<div class="stats"><span class="stat o">✅ Đúng ' + nOk + '</span><span class="stat h">🟡 Gần đúng ' + nHalf + '</span><span class="stat b">❌ Sai ' + nBad + "</span></div></div></div>";

    // theo cấp & theo chiều
    var rows = {}; R.forEach(function (r) { var k = r.it.lv; rows[k] = rows[k] || { n: 0, p: 0 }; rows[k].n++; rows[k].p += r.pt; });
    var dv = { v2z: { n: 0, p: 0 }, z2v: { n: 0, p: 0 } }; R.forEach(function (r) { dv[r.dir].n++; dv[r.dir].p += r.pt; });
    h += '<div class="sec"><h3>📊 Kết quả theo cấp độ</h3><table class="lvtable"><tr><th>Cấp</th><th>Số câu</th><th>Điểm</th><th style="width:40%"></th></tr>';
    Object.keys(rows).sort().forEach(function (k) { var x = rows[k], p = Math.round(x.p / x.n * 100); h += "<tr><td><b>HSK " + k + "</b></td><td>" + x.n + "</td><td>" + x.p + " (" + p + '%)</td><td><div class="bar"><i style="width:' + p + '%"></i></div></td></tr>'; });
    ["v2z", "z2v"].forEach(function (d) { var x = dv[d]; if (!x.n) return; var p = Math.round(x.p / x.n * 100); h += "<tr><td>" + (d === "v2z" ? "Việt → Trung" : "Trung → Việt") + "</td><td>" + x.n + "</td><td>" + x.p + " (" + p + '%)</td><td><div class="bar"><i style="width:' + p + '%"></i></div></td></tr>'; });
    var kv = {}; R.forEach(function (r) { var k = r.it.kind || "cb"; kv[k] = kv[k] || { n: 0, p: 0 }; kv[k].n++; kv[k].p += r.pt; });
    if (Object.keys(kv).length > 1) ["cb", "nc", "dv"].forEach(function (k) { var x = kv[k]; if (!x) return; var p = Math.round(x.p / x.n * 100); h += "<tr><td>" + KNAME[k] + "</td><td>" + x.n + "</td><td>" + x.p + " (" + p + '%)</td><td><div class="bar"><i style="width:' + p + '%"></i></div></td></tr>'; });
    h += "</table></div>";

    // ngữ pháp cần ôn
    var gc = {}; wrong.forEach(function (r) { (r.it.g || []).forEach(function (id, i) { gc[id] = gc[id] || { w: 0, n: 0, items: [] }; gc[id].w += (1 - r.pt) * (i === 0 ? 1 : 0.6); gc[id].n++; gc[id].items.push(r); }); });
    var gl = Object.keys(gc).sort(function (a, b) { return gc[b].w - gc[a].w; });

    // kế hoạch ôn
    h += '<div class="sec"><h3>🎯 Cần học lại</h3><div class="plan">';
    if (!wrong.length) h += "Bạn làm đúng hết! Thử tăng cấp độ hoặc chọn chiều dịch khác để thử thách hơn nhé.";
    else {
      h += "<ol>";
      gl.slice(0, 5).forEach(function (id) { var x = G[id]; h += "<li>Ôn <b>" + zh(x.name) + "</b>" + (x.formula ? " – " + zh(x.formula) : "") + " (sai " + gc[id].n + " câu)</li>"; });
      if (dv.v2z.n && dv.z2v.n) {
        var a = dv.v2z.p / dv.v2z.n, b = dv.z2v.p / dv.z2v.n;
        if (a + 0.15 < b) h += "<li>Chiều <b>Việt → Trung</b> yếu hơn: luyện viết chữ Hán và <b>trật tự từ</b> (thời gian, nơi chốn đứng trước động từ).</li>";
        else if (b + 0.15 < a) h += "<li>Chiều <b>Trung → Việt</b> yếu hơn: ôn lại <b>nghĩa từ vựng</b> và đọc hiểu cả câu trước khi dịch.</li>";
      }
      var skips = R.filter(function (r) { return r.skip; }).length;
      if (skips) h += "<li>Có " + skips + " câu bạn chưa trả lời: chép lại đáp án 2–3 lần rồi làm lại.</li>";
      h += "<li>Bấm <b>“Làm lại các câu sai”</b> để luyện lại ngay " + wrong.length + " câu chưa đúng.</li></ol>";
    }
    h += "</div></div>";

    // câu sai
    if (wrong.length) {
      h += '<div class="sec"><h3>📝 Các câu chưa đúng (' + wrong.length + ") <small style=\"font-weight:400;color:var(--muted);font-size:14px\">bấm vào câu để xem cách dịch</small></h3>";
      wrong.forEach(function (r) {
        var it = r.it, v2z = r.dir === "v2z";
        h += '<details class="wrong" data-id="' + esc(it.id) + '" data-dir="' + r.dir + '"><summary><div class="wq">' + (r.pt === 0.5 ? "🟡" : "❌") + ' <span class="tag lv" style="--c:var(--l' + it.lv + ')">HSK ' + it.lv + "</span> " + (it.kind === "dv" ? '<span class="tag kind-dv">📜 ' + esc(it.topic) + "</span> " : "") + (v2z ? esc(it.vi) : zh(it.zh)) + "</div>" +
          '<div class="wa you">Bạn dịch: ' + (r.skip ? "<i>(chưa trả lời)</i>" : (v2z ? zh(r.user) : esc(r.user))) + "</div>" +
          '<div class="wa key">Đáp án: ' + (v2z ? zh(it.zh) + ' <span class="py">' + esc(it.py) + "</span>" : esc(it.vi)) + "</div>" +
          '<div class="wg">' + (it.g || []).map(function (id) { return G[id] ? '<span class="gchip">' + zh(G[id].name) + "</span>" : ""; }).join("") + '<span class="open-pt">Xem cách dịch ▾</span></div></summary>' +
          bookHtml(it, r.dir) + "</details>";
      });
      h += "</div>";
      h += '<div class="sec review"><h3>📚 Ngữ pháp bạn cần ôn lại</h3>';
      gl.forEach(function (id, i) { h += gItem(id, i < 2, '<span class="cnt">sai ' + gc[id].n + " câu</span>"); });
      h += "</div>";
    }
    h += '<div class="sum-acts">' + (wrong.length ? '<button class="btn" id="s-redo" type="button">🔁 Làm lại các câu sai</button>' : "") +
      '<button class="btn' + (wrong.length ? " ghost" : "") + '" id="s-new" type="button">🎲 Bài mới (cùng cài đặt)</button><button class="btn ghost" id="s-setup" type="button">⚙ Đổi cấp độ / số câu</button><button class="btn ghost" id="s-print" type="button">🖨 In kết quả</button></div>';
    h += "</div>";
    var el = $("#v-sum"); el.innerHTML = h; show("#v-sum");
    var hist = store("ld-hist") || []; hist.push({ t: Date.now(), n: n, p: tot, lvs: cfg.lvs, dir: cfg.dir, g: gl.slice(0, 8) }); store("ld-hist", hist.slice(-50));
    var w = wrong.slice();
    if ($("#s-redo")) $("#s-redo").onclick = function () { start(shuffle(w.map(function (r) { return { it: r.it, dir: r.dir }; }))); };
    $("#s-new").onclick = function () { start(pick(cfg)); };
    $("#s-setup").onclick = function () { show("#v-setup"); renderSetup(); };
    $("#s-print").onclick = function () { document.querySelectorAll("#v-sum details").forEach(function (d) { d.open = true; }); window.print(); };
    if (window.LD_HOOK && LD_HOOK.tongKet) try { LD_HOOK.tongKet(el); } catch (e) {}
    if (window.MiMi) { MiMi.hop(); setTimeout(function () { if (pct >= 75) MiMi.cheer(); else if (pct >= 50) MiMi.say(["不错！继续加油！", "Khá lắm! Cố thêm chút nữa!"], "happy"); else MiMi.cry(["没关系，复习一下再来！", "Không sao, ôn lại rồi làm tiếp nhé!"]); }, 600); }
  }
  function dirText() {
    var a = R.filter(function (r) { return r.dir === "v2z"; }).length, b = R.length - a;
    return a && b ? "Việt ⇄ Trung" : a ? "Việt → Trung" : "Trung → Việt";
  }

  renderSetup();
  // Cho website gọi: bắt đầu với danh sách câu cho trước (🔖 Ôn câu đã lưu) – [{id, dir}]
  window.LD_APP = {
    batDau: function (ds) {
      var byId = {}; ITEMS.forEach(function (x) { byId[x.id] = x; });
      var list = ds.map(function (d) { return byId[d.id] ? { it: byId[d.id], dir: d.dir === "z2v" ? "z2v" : "v2z" } : null; }).filter(Boolean);
      if (list.length) start(shuffle(list));
      return list.length;
    },
    hien: function (v) { show(v); if (v === "#v-setup") renderSetup(); }
  };
  if (window.LD_HOOK && LD_HOOK.sanSang) try { LD_HOOK.sanSang(); } catch (e) {}
})();
