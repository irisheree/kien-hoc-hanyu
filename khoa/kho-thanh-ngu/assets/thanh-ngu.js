/* Khóa Thành ngữ – Kho HSK 3.0 · Kiến Học Tập
   Đọc window.LESSON (bai-NN/data.js). Tab: 总览 成语 典故 辨析 练习 游戏 小结 */
(function () {
  var L = window.LESSON, IT = L.items, $ = function (s, r) { return (r || document).querySelector(s); };
  var KEY = 'tn_' + (L.course.id || 'thanh-ngu') + '_' + L.meta.num;
  var PY = false, mode = 'luoi', fcI = 0, fcLat = false, fcChe = false, chiSao = false, tim = '';
  var store = function (k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(KEY + k) || 'null'); localStorage.setItem(KEY + k, JSON.stringify(v)); } catch (e) { return null; } };
  var sao = store('sao') || {};
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var HAN = /[㐀-鿿]/;
  var mimi = function (f, zh) { try { if (window.MiMi && MiMi[f]) MiMi[f](zh ? [zh, ''] : undefined); } catch (e) {} };

  // ---------- chữ Hán + pinyin (ruby) + tô thành ngữ ----------
  function rt(raw, cy) {
    var s = cy ? String(raw).replace(/～/g, cy) : String(raw);
    var py = (L.pym && L.pym[s]) || [], hl = [];
    if (cy) { var i = s.indexOf(cy); while (i >= 0) { for (var k = 0; k < cy.length; k++) hl[i + k] = 1; i = s.indexOf(cy, i + cy.length); } }
    var out = '', on = false;
    for (var j = 0; j < s.length; j++) {
      var c = s[j];
      if (hl[j] && !on) { out += '<span class="hl">'; on = true; }
      if (!hl[j] && on) { out += '</span>'; on = false; }
      out += (PY && py[j] && HAN.test(c)) ? '<ruby>' + esc(c) + '<rt>' + esc(py[j]) + '</rt></ruby>' : esc(c);
    }
    return out + (on ? '</span>' : '');
  }
  var stCls = function (st) { return st === '褒义' ? 'bao' : st === '贬义' ? 'bian' : 'zx'; };
  var nhan = function (it) { return (it.hsk ? '<span class="nhan cap">HSK ' + (it.hsk >= 7 ? '七—九' : it.hsk) + '级</span>' : '') + (it.st ? '<span class="nhan ' + stCls(it.st) + '">' + it.st + '</span>' : '') + (it.bs ? '<span class="nhan" title="词典未收，释义、例句为补充内容">补充</span>' : ''); };
  var ngan = function (s, n) { s = String(s || '').replace(/^[^。]*?：[^。]*?。(?=.)/, ''); var m = s.split(/[。；]/)[0]; return m.length > n ? m.slice(0, n) + '…' : m; };

  // ---------- âm thanh: mp3 nếu có, không thì giọng trình duyệt ----------
  var au = new Audio(), hang = [], dangDoc = false;
  function noi(text, file, xong) {
    au.onended = au.onerror = null; try { au.pause(); speechSynthesis.cancel(); } catch (e) {}
    var tts = function () {
      try {
        var u = new SpeechSynthesisUtterance(text); u.lang = 'zh-CN'; u.rate = .85;
        var v = speechSynthesis.getVoices().filter(function (x) { return /zh[-_]CN/i.test(x.lang); })[0]; if (v) u.voice = v;
        u.onend = function () { xong && xong(); }; speechSynthesis.speak(u);
      } catch (e) { xong && xong(); }
    };
    if (file) { au.src = file; au.onended = function () { xong && xong(); }; au.onerror = tts; au.play().catch(tts); } else tts();
  }
  function ngheCy(i, xong) { var it = IT[i]; noi(it.cy, it.au, xong); }
  function ngheLanLuot() {
    dangDoc = true; var ds = loc(), k = 0;
    var tiep = function () {
      document.querySelectorAll('.the.dang-doc').forEach(function (e) { e.classList.remove('dang-doc'); });
      if (!dangDoc || k >= ds.length) { dangDoc = false; return; }
      var i = ds[k++]; var el = document.querySelector('.the[data-i="' + i + '"]'); if (el) { el.classList.add('dang-doc'); el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
      if (mode === 'fc') { fcI = ds.indexOf(i); fcLat = false; veFc(); }
      ngheCy(i, function () { setTimeout(tiep, 700); });
    };
    tiep();
  }
  function dung() { dangDoc = false; try { au.pause(); speechSynthesis.cancel(); } catch (e) {} document.querySelectorAll('.the.dang-doc').forEach(function (e) { e.classList.remove('dang-doc'); }); }

  // ---------- khung trang ----------
  var TABS = [['tq', '总览', 'Tổng quan'], ['cy', '成语', 'Thành ngữ'], ['dg', '典故', 'Điển tích'], ['bx', '辨析', 'Phân biệt'], ['lt', '练习', 'Luyện tập'], ['tc', '游戏', 'Trò chơi'], ['xj', '小结', 'Tổng kết']];
  if (!IT.some(function (x) { return x.dg; })) TABS = TABS.filter(function (t) { return t[0] !== 'dg'; });
  if (!(L.bianxi || []).length) TABS = TABS.filter(function (t) { return t[0] !== 'bx'; });
  var tab = (location.hash || '').slice(1); if (!TABS.some(function (t) { return t[0] === tab; })) tab = 'tq';
  function hd(t, huong) { var x = TABS.filter(function (a) { return a[0] === t; })[0]; return '<div class="hd"><h2><span class="zh">' + x[1] + '</span><small>' + x[2] + '</small></h2><p class="zh">' + huong + '</p></div>'; }

  function veNav() {
    $('nav').innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (t[0] === tab ? 'on' : '') + '"><span class="zh">' + t[1] + '</span></button>'; }).join('');
  }
  function ve() {
    veNav(); var m = $('main');
    var f = { tq: veTq, cy: veCy, dg: veDg, bx: veBx, lt: veLt, tc: veTc, xj: veXj }[tab];
    m.innerHTML = f(); if (tab === 'cy' && mode === 'fc') veFc(); if (tab === 'lt') khoiLt(); if (tab === 'tc') khoiTc();
  }

  // 总览
  function veTq() {
    return hd('tq', '本课共' + IT.length + '个成语。点击成语可查看详细内容。') +
      '<div class="card"><h3 class="zh" style="margin-top:0">' + esc(L.meta.title_zh) + '</h3>' +
      '<p class="zh"><span class="nhan cap">' + esc(L.meta.cap_zh || '') + '</span> 共' + IT.length + '个成语 · 褒义' + IT.filter(function (x) { return x.st === '褒义'; }).length + ' · 贬义' + IT.filter(function (x) { return x.st === '贬义'; }).length + ' · 中性' + IT.filter(function (x) { return x.st === '中性'; }).length + '</p>' +
      '<h4 class="zh" style="color:var(--p)">学习目标</h4><ul class="mt">' + (L.meta.muc_tieu || []).map(function (x) { return '<li>' + rt(x) + '</li>'; }).join('') + '</ul></div>' +
      '<div class="card"><h4 class="zh" style="margin-top:0;color:var(--p)">本课成语</h4><div class="ds-cy">' + IT.map(function (it, i) { return '<a data-ct="' + i + '">' + (i + 1) + '. ' + rt(it.cy) + '</a>'; }).join('') + '</div></div>';
  }
  // 成语
  function loc() {
    var q = tim.trim().toLowerCase(), qn = q.replace(/[\s̀-ͯ]/g, '');
    var bo = function (s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ\s]/g, '').toLowerCase(); };
    return IT.map(function (_, i) { return i; }).filter(function (i) {
      var it = IT[i]; if (chiSao && !sao[it.cy]) return false; if (!q) return true;
      return it.cy.indexOf(q) >= 0 || (it.sy || '').indexOf(q) >= 0 || bo(it.py).indexOf(bo(qn)) >= 0;
    });
  }
  function veCy() {
    return hd('cy', '网格：点卡片看详情；闪卡：点卡片翻面。☆可收藏，方便复习。') +
      '<div class="tb"><input id="tim" placeholder="搜索：汉字 / 拼音 / 释义" value="' + esc(tim) + '">' +
      '<button data-m="luoi" class="' + (mode === 'luoi' ? 'on' : '') + '">▦ 网格</button><button data-m="fc" class="' + (mode === 'fc' ? 'on' : '') + '">🃏 闪卡</button>' +
      '<button id="ngheLL">▶ 依次朗读</button><button id="dung">■ 停止</button><button id="locSao" class="' + (chiSao ? 'on' : '') + '">☆ 只看收藏</button></div>' +
      (mode === 'luoi' ? veLuoi() : '<div id="fcBox"></div>');
  }
  function veLuoi() {
    var ds = loc(); if (!ds.length) return '<p class="zh" style="color:var(--muted)">没有找到。</p>';
    return '<div class="luoi">' + ds.map(function (i) {
      var it = IT[i];
      return '<div class="the" data-i="' + i + '" data-ct="' + i + '"><span class="so">' + (i + 1) + '</span><button class="sao" data-sao="' + i + '" title="收藏">' + (sao[it.cy] ? '★' : '☆') + '</button>' +
        '<div class="py">' + esc(it.py) + '</div><div class="cy">' + esc(it.cy) + '</div><div class="sy">' + esc(ngan(it.sy, 14)) + '</div><div class="nh">' + nhan(it) + '</div></div>';
    }).join('') + '</div>';
  }
  function cheCy(it) { var c = it.cy, k = it.che != null ? it.che : (c.length > 2 ? (it.cy.charCodeAt(0) % (c.length - 1)) + 1 : 0); return c.split('').map(function (x, j) { return j === k ? '<span class="che">□</span>' : esc(x); }).join(''); }
  function veFc() {
    var box = $('#fcBox'); if (!box) return; var ds = loc(); if (!ds.length) { box.innerHTML = '<p class="zh">没有找到。</p>'; return; }
    if (fcI >= ds.length) fcI = 0; var i = ds[fcI], it = IT[i];
    var lj = it.lj2 || (!it.lj_bo && it.lj) || '';
    box.innerHTML = '<div class="fc-wrap"><div class="fc' + (fcLat ? ' lat' : '') + '" id="fc"><div class="fc-in">' +
      '<div class="fc-m"><div class="cy">' + (fcChe ? cheCy(it) : esc(it.cy)) + '</div><div class="goi">' + (fcChe ? '想一想：缺的是哪个字？' : '点击翻面') + '</div></div>' +
      '<div class="fc-m sau"><div class="cy" style="font-size:34px">' + esc(it.cy) + '</div><div class="py">' + esc(it.py) + '</div><div class="sy">' + rt(it.sy) + '</div><div class="lj">' + rt(lj, it.cy) + '</div></div>' +
      '</div></div><div class="fc-nav"><button class="btn" id="fcT">← 上一张</button><button class="btn" id="fcN">🔊</button><b>' + (fcI + 1) + ' / ' + ds.length + '</b><button class="btn" id="fcS">下一张 →</button></div>' +
      '<div class="fc-nav"><button class="btn" id="fcTron">🔀 打乱</button><button class="btn' + (fcChe ? ' on' : '') + '" id="fcChe">□ 挖空模式</button><button class="btn" id="fcCt">📖 详情</button><button class="btn" data-sao="' + i + '">' + (sao[it.cy] ? '★ 已收藏' : '☆ 收藏') + '</button></div></div>';
    $('#fc').onclick = function () { fcLat = !fcLat; this.classList.toggle('lat', fcLat); };
    $('#fcT').onclick = function () { fcI = (fcI - 1 + ds.length) % ds.length; fcLat = false; veFc(); };
    $('#fcS').onclick = function () { fcI = (fcI + 1) % ds.length; fcLat = false; veFc(); };
    $('#fcN').onclick = function () { ngheCy(i); };
    $('#fcTron').onclick = function () { for (var a = IT.length - 1; a > 0; a--) { var b = Math.floor(Math.random() * (a + 1)), t = IT[a]; IT[a] = IT[b]; IT[b] = t; } fcI = 0; fcLat = false; veFc(); };
    $('#fcChe').onclick = function () { fcChe = !fcChe; fcLat = false; veFc(); };
    $('#fcCt').onclick = function () { moCt(it); };
  }

  // ---------- thẻ Chi tiết: 7 phần ----------
  function timCy(c) { for (var i = 0; i < IT.length; i++) if (IT[i].cy === c) return IT[i]; return (L.ref || {})[c] || null; }
  function lienKet(ds) { return (ds || []).map(function (c) { return timCy(c) ? '<a class="lien" data-cy="' + esc(c) + '">' + rt(c) + '</a>' : '<span class="lien">' + rt(c) + '</span>'; }).join(''); }
  function moCt(it) {
    if (typeof it === 'number') it = IT[it];
    var lj = (!it.lj_bo && it.lj) ? '<div>' + rt(it.lj, it.cy) + '</div>' : '';
    var lj2 = it.lj2 ? '<div style="margin-top:6px"><span class="moi">现代例句</span>' + rt(it.lj2, it.cy) + ' <button class="xemthem" id="ljN" title="朗读">🔊</button></div>' : '';
    var cc = it.cc ? '<div class="muc"><h4>【出处】</h4><div class="nd thu' + (it.cc.length < 90 ? ' mo' : '') + '" id="ccT">' + rt(it.cc) + '</div>' + (it.cc.length >= 90 ? '<button class="xemthem" id="ccX">展开 ▾</button>' : '') + '</div>' : '';
    $('#mbox').innerHTML = '<button class="x" id="dong">×</button>' +
      '<div class="ct-dau"><div><div class="py">' + esc(it.py) + '</div><div class="cy">' + esc(it.cy) + '</div></div><button class="nghe" id="ctN" title="朗读">🔊</button><div>' + nhan(it) + '</div></div>' +
      (it.zi ? '<div class="muc"><h4>【字义】</h4><div class="zi">' + it.zi.map(function (z) { return '<span><b>' + esc(z[0]) + '</b>' + rt(z[1]) + '</span>'; }).join('') + '</div></div>' : '') +
      (it.sy ? '<div class="muc"><h4>【释义】</h4><div class="nd">' + rt(it.sy) + '</div></div>' : '') + cc +
      ((lj || lj2) ? '<div class="muc"><h4>【例句】</h4><div class="nd">' + lj + lj2 + '</div></div>' : '') +
      (it.yf ? '<div class="muc"><div class="yf">💡 ' + rt(it.yf) + '</div></div>' : '') +
      ((it.jy && it.jy.length) || (it.fy && it.fy.length) ? '<div class="muc"><h4>【近义】【反义】</h4><div class="nd">' + (it.jy && it.jy.length ? '近义：' + lienKet(it.jy) + '<br>' : '') + (it.fy && it.fy.length ? '反义：' + lienKet(it.fy) : '') + '</div></div>' : '') +
      (it.bx ? '<div class="muc"><h4>【辨析】</h4><div class="nd bxk">' + rt(it.bx, it.cy) + '</div></div>' : '') +
      (it.dg ? '<div class="muc"><h4>【典故】</h4><div class="nd">' + rt(it.dg) + (it.dg_nguon ? '<div style="color:var(--muted);font-size:13px">——' + esc(it.dg_nguon) + '</div>' : '') + '</div></div>' : '');
    $('#modal').classList.add('on'); $('#modal').scrollTop = 0;
    $('#dong').onclick = dongCt; $('#ctN').onclick = function () { noi(it.cy, it.au); };
    if ($('#ljN')) $('#ljN').onclick = function () { noi(it.lj2.replace(/～/g, it.cy), it.au2); };
    if ($('#ccX')) $('#ccX').onclick = function () { $('#ccT').classList.toggle('mo'); this.textContent = $('#ccT').classList.contains('mo') ? '收起 ▴' : '展开 ▾'; };
    $('#mbox').querySelectorAll('a.lien').forEach(function (a) { a.onclick = function () { moCt(timCy(a.dataset.cy)); }; });
  }
  function dongCt() { $('#modal').classList.remove('on'); }

  // 典故
  function veDg() {
    return hd('dg', '读一读成语背后的故事，理解成语的来历。') + IT.filter(function (x) { return x.dg; }).map(function (it) {
      return '<div class="dg"><h3>' + rt(it.cy) + ' <button class="btn" data-ct="' + IT.indexOf(it) + '">详情</button></h3><div class="ng">出处：' + esc(it.dg_nguon || '') + '</div><p>' + rt(it.dg) + '</p>' + (it.cc ? '<div class="ng">原文：' + rt(it.cc) + '</div>' : '') + '</div>';
    }).join('');
  }
  // 辨析
  function veBx() {
    return hd('bx', '比较意思相近、容易用错的成语。') + L.bianxi.map(function (p) {
      var li = (p.li || []);
      return '<table class="bx"><thead><tr><th></th><th>' + rt(p.a) + '</th><th>' + rt(p.b) + '</th></tr></thead><tbody>' +
        p.rows.map(function (r) { return '<tr><th>' + rt(r[0]) + '</th><td>' + rt(r[1]) + '</td><td>' + rt(r[2]) + '</td></tr>'; }).join('') +
        '<tr><th>例句</th><td>' + rt(li[0] || '', p.a) + '</td><td>' + rt(li[1] || '', p.b) + '</td></tr></tbody></table><div class="bx-li"></div>';
    }).join('');
  }
  // 练习
  var DANG = { tk: '一、选词填空', sy: '二、选择释义', bq: '三、补全成语', pd: '四、判断对错' };
  var tl = {}, daNop = false, t0 = Date.now();
  function veLt() {
    var h = hd('lt', '共' + L.luyen.length + '题。做完后点“提交”看分数和解析。'), cur = '';
    L.luyen.forEach(function (c, k) {
      if (c.t !== cur) { cur = c.t; h += '<h3 class="dang">' + DANG[c.t] + '</h3>'; }
      var op = c.t === 'pd' ? ['对', '错'] : c.o;
      h += '<div class="cau" id="c' + k + '"><div class="q"><i>' + (k + 1) + '.</i>' + (c.t === 'bq' ? '<span class="bq">' + esc(c.q) + '</span>' : rt(c.q)) + '</div><div class="op">' +
        op.map(function (o, j) { return '<button data-k="' + k + '" data-j="' + j + '">' + (c.t === 'pd' ? (j ? '✗ 错' : '✓ 对') : rt(o)) + '</button>'; }).join('') + '</div><div class="gt">' + rt(c.g) + '</div></div>';
    });
    return h + '<div class="diem"><span class="zh" id="ltTT">已做 0 / ' + L.luyen.length + '</span><span><button class="btn" id="ltLai">重做</button> <button class="btn pri" id="ltNop">提交</button></span></div>';
  }
  function dapAn(c) { return c.t === 'pd' ? (c.a ? 0 : 1) : c.a; }
  function khoiLt() {
    tl = {}; daNop = false;
    document.querySelectorAll('.cau .op button').forEach(function (b) {
      b.onclick = function () {
        if (daNop) return; var k = +b.dataset.k, j = +b.dataset.j; tl[k] = j;
        b.parentNode.querySelectorAll('button').forEach(function (x) { x.classList.toggle('chon', x === b); });
        $('#ltTT').textContent = '已做 ' + Object.keys(tl).length + ' / ' + L.luyen.length;
      };
    });
    $('#ltLai').onclick = function () { ve(); };
    $('#ltNop').onclick = nop;
  }
  function nop() {
    if (daNop) return; daNop = true; var dung = 0, sai = [], tra = {};
    L.luyen.forEach(function (c, k) {
      var el = $('#c' + k), bs = el.querySelectorAll('.op button'), d = dapAn(c);
      bs[d].classList.add('dung'); if (tl[k] != null && tl[k] !== d) bs[tl[k]].classList.add('sai');
      el.classList.add('xong'); var ok = tl[k] === d; if (ok) dung++; else sai.push(k + 1);
      tra['c' + (k + 1)] = { a: tl[k] == null ? '' : (c.t === 'pd' ? (tl[k] ? '错' : '对') : c.o[tl[k]]), ok: ok };
    });
    var n = L.luyen.length, pt = Math.round(dung / n * 100);
    $('#ltTT').innerHTML = '得分 <b>' + dung + ' / ' + n + '</b>（' + pt + '%）';
    if (pt >= 80) mimi('cheer', pt === 100 ? '全对！太棒了！' : '很好！继续加油！'); else mimi('cry', '没关系，看看解析，再试一次！');
    var body = { lesson: 'bai-' + String(L.meta.num).padStart(2, '0'), lessonTitle: L.meta.title_zh, submittedAt: new Date().toISOString(), durationMin: Math.round((Date.now() - t0) / 60000),
      score: dung, total: n, percent: pt, blank: n - Object.keys(tl).length, wrong: sai.join(','), order: L.luyen.map(function (_, k) { return 'c' + (k + 1); }), answers: tra };
    if (window.HSK_SHEET_URL) { try { fetch(window.HSK_SHEET_URL, { method: 'POST', mode: 'no-cors', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(body) }).catch(function () {}); } catch (e) {} }
    window.__ketQua = body;
  }
  // 游戏
  var gGhep = null, gDien = null;
  function veTc() {
    return hd('tc', '玩一玩：连接成语前后两半、补出缺少的字、转盘点名。') +
      '<div class="card"><h3 class="zh" style="margin-top:0">🔗 成语接龙配对 <button class="btn" id="gLai1">换一组</button></h3><p class="zh" style="color:var(--muted);margin-top:0">先点左边的前半部分，再点右边的后半部分。</p><div class="gh" id="gGhep"></div></div>' +
      '<div class="card"><h3 class="zh" style="margin-top:0">✏️ 补字游戏 <span class="nhan" id="gDiem">0</span></h3><div class="dien" id="gDienQ"></div><div class="op" id="gDienO" style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"></div></div>' +
      '<div class="card vq"><h3 class="zh" style="margin:0">🎡 转盘点名</h3><div class="o" id="vqO">？</div><div><button class="btn pri" id="vqQ">转一转</button> <button class="btn" id="vqCt">看详情</button></div></div>';
  }
  function tron(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function khoiTc() {
    // ghép
    var batGhep = function () {
      var ds = tron(IT.filter(function (x) { return x.cy.length === 4; })).slice(0, 6), trai = ds.map(function (x) { return x.cy.slice(0, 2); }), phai = tron(ds.map(function (x) { return x.cy.slice(2); }));
      var g = $('#gGhep'), chon = null, con = ds.length;
      g.innerHTML = ''; for (var r = 0; r < ds.length; r++) g.innerHTML += '<button data-l="' + r + '">' + trai[r] + '</button><button data-r="' + r + '">' + phai[r] + '</button>';
      g.querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          if (b.dataset.l != null) { g.querySelectorAll('[data-l]').forEach(function (x) { x.classList.remove('chon'); }); b.classList.add('chon'); chon = b; return; }
          if (!chon) return; var cy = chon.textContent + b.textContent;
          if (ds.some(function (x) { return x.cy === cy; })) { chon.classList.add('xong'); b.classList.add('xong'); noi(cy, (timCy(cy) || {}).au); chon = null; if (--con === 0) mimi('cheer', '全部配对成功！'); else mimi('cheer'); }
          else { b.classList.add('sai'); setTimeout(function () { b.classList.remove('sai'); }, 450); mimi('cry'); }
        };
      });
    };
    batGhep(); $('#gLai1').onclick = batGhep;
    // điền chữ
    var diem = 0, allZi = IT.map(function (x) { return x.cy; }).join('').split('');
    var cauMoi = function () {
      var it = IT[Math.floor(Math.random() * IT.length)], k = Math.floor(Math.random() * it.cy.length), dz = it.cy[k];
      var nh = tron(allZi.filter(function (z) { return z !== dz && it.cy.indexOf(z) < 0; })).filter(function (z, i, a) { return a.indexOf(z) === i; }).slice(0, 3);
      $('#gDienQ').innerHTML = it.cy.split('').map(function (z, j) { return j === k ? '<span style="color:var(--gold)">□</span>' : esc(z); }).join('');
      $('#gDienO').innerHTML = tron(nh.concat(dz)).map(function (z) { return '<button class="btn" style="font-size:26px;padding:6px 18px">' + z + '</button>'; }).join('');
      $('#gDienO').querySelectorAll('button').forEach(function (b) {
        b.onclick = function () {
          if (b.textContent === dz) { diem++; $('#gDiem').textContent = diem; $('#gDienQ').textContent = it.cy; mimi('cheer'); noi(it.cy, it.au); setTimeout(cauMoi, 1100); }
          else { b.disabled = true; mimi('cry'); }
        };
      });
    };
    cauMoi();
    // vòng quay
    var vqI = -1;
    $('#vqQ').onclick = function () {
      var n = 0, t = setInterval(function () { vqI = Math.floor(Math.random() * IT.length); $('#vqO').textContent = IT[vqI].cy; if (++n > 14) { clearInterval(t); noi(IT[vqI].cy, IT[vqI].au); } }, 90);
    };
    $('#vqCt').onclick = function () { if (vqI >= 0) moCt(vqI); };
  }
  // 小结
  function veXj() {
    return hd('xj', '复习本课全部成语。可以打印出来。') + '<p class="inan"><button class="btn pri" onclick="print()">🖨 打印</button></p>' +
      '<table class="tk"><thead><tr><th>#</th><th>成语</th><th>拼音</th><th>释义</th><th>色彩</th></tr></thead><tbody>' +
      IT.map(function (it, i) { return '<tr><td>' + (i + 1) + '</td><td class="c">' + esc(it.cy) + '</td><td>' + esc(it.py) + '</td><td>' + rt(ngan(it.sy, 40)) + '</td><td>' + (it.st || '') + '</td></tr>'; }).join('') + '</tbody></table>';
  }

  // ---------- nổi: vòng quay nhanh, ghi chú, trang chủ ----------
  function veNoi() {
    var d = document.createElement('div'); d.className = 'noi phai';
    d.innerHTML = '<button id="nQuay" title="转盘点名">🎡</button>'; document.body.appendChild(d);
    var t = document.createElement('div'); t.className = 'noi trai';
    t.innerHTML = '<button id="nGc" title="笔记">📝</button><a href="../index.html" title="目录">🏠</a>'; document.body.appendChild(t);
    var g = document.createElement('div'); g.className = 'ghichu'; g.innerHTML = '<b class="zh">📝 笔记</b><textarea id="gcT" placeholder="在这里记笔记（保存在本机）"></textarea>'; document.body.appendChild(g);
    $('#gcT').value = store('gc') || ''; $('#gcT').oninput = function () { store('gc', this.value); };
    $('#nGc').onclick = function () { g.classList.toggle('on'); };
    $('#nQuay').onclick = function () { var i = Math.floor(Math.random() * IT.length); moCt(i); noi(IT[i].cy, IT[i].au); };
  }

  // ---------- sự kiện chung ----------
  document.addEventListener('click', function (e) {
    var t = e.target.closest('[data-t]'); if (t && t.parentNode.tagName === 'NAV') { tab = t.dataset.t; history.replaceState(null, '', '#' + tab); dung(); ve(); scrollTo(0, 0); try { MiMi.hop(); } catch (x) {} return; }
    var s = e.target.closest('[data-sao]'); if (s) { e.stopPropagation(); var c = IT[+s.dataset.sao].cy; if (sao[c]) delete sao[c]; else sao[c] = 1; store('sao', sao); ve(); return; }
    var m = e.target.closest('[data-m]'); if (m) { mode = m.dataset.m; fcI = 0; fcLat = false; ve(); return; }
    var ct = e.target.closest('[data-ct]'); if (ct && tab !== 'lt') { moCt(+ct.dataset.ct); return; }
    if (e.target.id === 'ngheLL') ngheLanLuot(); if (e.target.id === 'dung') dung();
    if (e.target.id === 'locSao') { chiSao = !chiSao; ve(); }
    if (e.target.id === 'modal') dongCt();
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'tim') { tim = e.target.value; var p = e.target.selectionStart; if (mode === 'luoi') { var w = $('.luoi') || $('main p'); var h = document.createElement('div'); h.innerHTML = veLuoi(); w.replaceWith(h.firstChild); } else veFc(); } });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') dongCt();
    if (tab === 'cy' && mode === 'fc' && !$('#modal').classList.contains('on') && e.target.tagName !== 'INPUT') {
      if (e.key === 'ArrowRight') $('#fcS') && $('#fcS').click(); if (e.key === 'ArrowLeft') $('#fcT') && $('#fcT').click(); if (e.key === ' ') { e.preventDefault(); $('#fc') && $('#fc').click(); }
    }
  });
  $('#tpy').onclick = function () { PY = !PY; this.classList.toggle('on', PY); var o = $('#modal').classList.contains('on'); ve(); if (o) dongCt(); };
  $('#tfs').onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen().catch(function () {}); };
  // thanh trên: ☰ mục lục · › bài sau
  var nx = L.meta.next, pv = L.meta.prev;
  $('#hnav').innerHTML = '<a href="../index.html" title="目录">☰</a>' + (pv ? '<a href="../' + pv + '/index.html" title="上一课">‹</a>' : '') + (nx ? '<a href="../' + nx + '/index.html" title="下一课">›</a>' : '');
  $('#htitle').textContent = L.course.short + ' · ' + L.meta.title_zh;
  document.title = L.meta.title_zh + ' · Kiến Học Tập';
  veNoi(); ve();
  if (window.MiMi) { MiMi.lines = [['喵～我是咪咪！', ''], ['一起学成语吧！', ''], ['点我，我就跳！', '']]; }
})();
