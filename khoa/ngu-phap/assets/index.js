/* Trang mục lục Ngữ pháp HSK · Kiến Học Tập. Dữ liệu: window.NP_INDEX (từ _idx.js). Tiến độ học lưu ở localStorage "np-prog". */
(function () {
  "use strict";
  const IDX = window.NP_INDEX || [];
  const esc = s => String(s == null ? "" : s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const strip = s => String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d").toLowerCase();
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const prog = get("np-prog", {});
  const LV = { 1: "Nhập môn", 2: "Sơ cấp", 3: "Trung cấp", 4: "Trung cấp nâng cao" };
  let lv = +get("np-lv", 0) || 0;
  const tabs = document.getElementById("lvtabs"), list = document.getElementById("list"), q = document.getElementById("q");

  // thống kê tiến độ
  const seen = IDX.filter(x => prog[x.id] && prog[x.id].seen).length;
  const done = IDX.filter(x => prog[x.id] && prog[x.id].total && prog[x.id].done >= prog[x.id].total).length;
  document.getElementById("wstats").innerHTML =
    '<div class="wstat"><b>' + IDX.length + '</b><small>chủ điểm</small></div>' +
    '<div class="wstat"><b>' + seen + " / " + IDX.length + '</b><small>đã mở học</small><div class="bar"><i style="width:' + (100 * seen / IDX.length) + '%"></i></div></div>' +
    '<div class="wstat"><b>' + done + '</b><small>đã luyện tập xong</small><div class="bar"><i style="width:' + (100 * done / IDX.length) + '%"></i></div></div>';

  const SITE = window.NP_SITE || {};   // bộ web riêng: "flat" = 1 nhóm, không có tab cấp
  if (SITE.flat) { lv = 0; tabs.style.display = "none"; }
  // các nhóm/tab: HSK 1–4 + nhóm thêm (vd. 5 = Bổ ngữ) do build_site ghi vào NP_LEVELS
  const LVS = window.NP_LEVELS || [1, 2, 3, 4].map(l => ({ level: l, tab: "HSK " + l, name: LV[l] }));
  LVS.forEach(g => { LV[g.level] = g.name; });
  if (!LVS.some(g => g.level === lv)) lv = 0;
  tabs.innerHTML = '<button data-lv="0">Tất cả</button>' + LVS.map(g => '<button data-lv="' + g.level + '"' + (g.level > 4 ? ' class="xtra"' : "") + ">" + esc(g.tab) + " <small>(" + IDX.filter(x => x.level === g.level).length + ")</small></button>").join("");
  function markTab() { [...tabs.children].forEach(b => b.classList.toggle("on", +b.dataset.lv === lv)); }
  tabs.onclick = e => { const b = e.target.closest("button"); if (!b) return; lv = +b.dataset.lv; set("np-lv", lv); markTab(); draw(); if (window.MiMi) window.MiMi.hop(); };
  q.oninput = draw;

  function status(x) {
    const p = prog[x.id];
    if (!p) return '<span class="st">Chưa học</span>';
    if (p.total && p.done >= p.total) { const r = p.right / p.total, s = r >= .9 ? 3 : r >= .7 ? 2 : r >= .4 ? 1 : 0; return '<span class="st done">' + ("★".repeat(s) || "✓") + " " + p.right + "/" + p.total + "</span>"; }
    if (p.done) return '<span class="st seen">✏️ ' + p.done + "/" + p.total + "</span>";
    return '<span class="st seen">👀 Đã xem</span>';
  }
  function card(x) {
    return '<a class="pcard lv' + x.level + '" href="np/' + x.id + '.html"><div class="top"><span class="n">' + esc(x.level_label || ("HSK " + x.level)) + " · " + x.no + "</span>" + status(x) + '</div><div class="w">' + esc(x.zh) + '</div><div class="pyc">' + esc(x.py) + '</div><div class="m">' + esc(x.vi) + "</div>" +
      (x.main ? '<div class="f">' + esc(x.main.replace(/\[([^|\]]+)\|[^\]]+\]/g, "$1").replace(/\s+/g, " ")) + "</div>" : "") +
      (x.extra && x.extra.length ? '<div class="x">📈 Có phần nâng cao: ' + x.extra.map(esc).join(" · ") + "</div>" : "") + "</a>";
  }
  function draw() {
    const kw = strip(q.value.trim()); let h = "", n = 0;
    if (SITE.flat) {
      const items = IDX.filter(x => !kw || strip(x.zh + " " + x.py + " " + x.vi).includes(kw));
      list.innerHTML = items.length ? '<section class="lvsec lv' + (IDX[0] ? IDX[0].level : 3) + '"><div class="lvh"><span class="lvb">' + esc(SITE.level_label || "") + "</span><h2>" + esc(SITE.group || "") + " <small>· " + items.length + " chủ điểm</small></h2></div>" +
        '<div class="pgrid">' + items.map(card).join("") + "</div></section>" : '<p class="empty">Không tìm thấy chủ điểm nào.</p>';
      return;
    }
    LVS.forEach(g => {
      const l = g.level;
      if (lv && lv !== l && !kw) return;
      const items = IDX.filter(x => x.level === l && (!kw || strip(x.zh + " " + x.py + " " + x.vi + " " + (x.extra || []).join(" ")).includes(kw)));
      if (!items.length) return; n += items.length;
      h += '<section class="lvsec lv' + l + '"><div class="lvh"><span class="lvb">' + esc(g.tab) + "</span><h2>" + esc(LV[l]) + " <small>· " + items.length + " chủ điểm</small></h2></div>" +
        '<div class="pgrid">' + items.map(card).join("") + "</div></section>";
    });
    list.innerHTML = h || '<p class="empty">Không tìm thấy chủ điểm nào. Thử gõ chữ Hán, pinyin hoặc tiếng Việt khác nhé!</p>';
  }
  markTab(); draw();

  const tpy = document.getElementById("tpy");
  if (get("np-py", 0) === 1) tpy.classList.add("on");
  tpy.onclick = () => { const on = tpy.classList.toggle("on"); set("np-py", on ? 1 : 0); };

  if (window.MiMi) {
    window.MiMi.lines = [["喵～我是咪咪！", "Meo~ Mình là MiMi!"], SITE.flat ? ["先看视频吧！", "Mỗi bài có video, xem trước rồi học nhé!"] : ["从HSK 1开始吧！", "Mới học thì bắt đầu từ HSK 1 nhé!"], ["每天学一点儿！", "Mỗi ngày học một chủ điểm thôi!"], ["点我，我就跳！", "Bấm mình là mình nhảy!"]];
    window.MiMi.init();
    setTimeout(() => window.MiMi.say(seen ? ["欢迎回来！", "Chào mừng bạn quay lại! Học tiếp nào!"] : ["大家好！我是咪咪！", "Chào bạn! Mình là MiMi, cùng học ngữ pháp nhé!"]), 900);
  }
})();
