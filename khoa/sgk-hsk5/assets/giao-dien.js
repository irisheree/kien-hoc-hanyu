/* GIAO DIỆN CHUNG SGK – Kiến Học Tập (bản nháp 4, 18/11/2026)
   Nạp sau app.js/app2.js của từng bộ. Chỉ thêm lớp hiển thị, không sửa dữ liệu bài.
   Ngôn ngữ chữ giao diện: bản 3 ngôn ngữ (body.l3 – HSK 4 trở lên) = TIẾNG TRUNG (nút Tiếng Việt/English hiện bản dịch);
   bản thường (HSK 1–3) = tiếng Việt. */
(function () {
  var L3 = function () { return document.body.classList.contains('l3'); };
  /* T(vi, zh, en): HTML chữ giao diện; Tt: chữ thuần (title, placeholder, thông báo) */
  var T = function (vi, zh, en) { return L3() ? '<span class="t3"><span class="t-zh">' + zh + '</span><span class="t-vi">' + vi + '</span><span class="t-en">' + (en || vi) + '</span></span>' : vi; };
  var Tt = function (vi, zh) { return L3() ? zh : vi; };
  var PHAN = {
    home: { ic: '🏠', vi: 'Tổng quan', zh: '概览', mm: [['今天我们一起学习吧！', 'Hôm nay mình cùng học nhé!'], 'nhay-mat'] },
    review: { ic: '🔁', vi: 'Kiểm tra bài cũ', zh: '复习旧课', mm: [['还记得上节课的生词吗？', 'Còn nhớ từ bài trước không?'], 'nghi'] },
    warm: { ic: '🔥', vi: 'Khởi động', zh: '热身', mm: [['先热热身！', 'Khởi động trước nào!'], 'vui'] },
    vocab: { ic: '📚', vi: 'Từ vựng', zh: '生词', mm: [['点一下就能听发音哦！', 'Bấm vào từ để nghe đọc nhé!'], 'nhay-mat'] },
    text: { ic: '📖', vi: 'Bài khóa', zh: '课文', mm: [['认真听，跟着读！', 'Nghe kỹ rồi đọc theo nhé!'], 'vui'] },
    gram: { ic: '🧩', vi: 'Ngữ pháp', zh: '注释', mm: [['语法来了，慢慢看～', 'Ngữ pháp đây, xem từ từ nha~'], 'nghi'] },
    prac: { ic: '✏️', vi: 'Luyện tập', zh: '练习', mm: [['做练习，我帮你加油！', 'Làm bài đi, mình cổ vũ bạn!'], 'tu-hao'] },
    apply: { ic: '💬', vi: 'Vận dụng', zh: '运用', mm: [['用中文说一说！', 'Thử nói bằng tiếng Trung nào!'], 'vui'] },
    quiz: { ic: '🎮', vi: 'Trò chơi', zh: '游戏', mm: [['游戏时间到！', 'Đến giờ chơi rồi!'], 'cuoi'] },
    sum: { ic: '⭐', vi: 'Tổng kết', zh: '小结', mm: [['今天你学得真好！', 'Hôm nay bạn học giỏi lắm!'], 'yeu'] },
    table: { ic: '🔎', vi: 'Bảng tra', zh: '生词表', mm: [['忘了就来查一查！', 'Quên từ thì vào đây tra nhé!'], 'ngac'] }
  };
  var KIEU = [['📐', 'cong-thuc'], ['📝', 'vi-du'], ['⚖', 'so-sanh'], ['💡', 'meo'], ['🚫', 'loi-sai'], ['📖', 'giao-trinh'], ['✍', 'luyen'], ['🧭', 'mo-rong']];
  var TAB_NP = {
    'cong-thuc': ['📐 Công thức', '📐 格式与用法'], 'vi-du': ['📝 Ví dụ', '📝 例句'], 'so-sanh': ['⚖ Phân biệt', '⚖ 辨析'], meo: ['💡 Mẹo nhớ', '💡 窍门'],
    'loi-sai': ['🚫 Lỗi sai', '🚫 常见错误'], 'giao-trinh': ['📖 Giáo trình', '📖 课本'], luyen: ['✍ Luyện tập', '✍ 练一练'], 'mo-rong': ['🧭 Mở rộng', '🧭 拓展']
  };
  /* Chữ tiếng Việt còn sót trong bản 3 ngôn ngữ (bản nháp vá tại đây; bản thật bổ sung vào ui_tr.js / tr.js của skill) */
  var VA = [
    ['Trộn', '打乱', 'Shuffle'], ['🔀 Đổi', '🔀 换一换', '🔀 Change'], ['Bấm vào một vòng tròn để kiểm tra.', '点击一个圆圈开始检查。', 'Tap a circle to check.'],
    ['Bấm vào ô để chọn ✓ (dùng được) hoặc × (không dùng được).', '点击方格选择 ✓（可以用）或 ×（不能用）。', 'Tap a box to choose ✓ (usable) or × (not usable).'],
    ['Nối mỗi từ bên trái với một từ trong khung:', '把左边的每个词和框里的一个词连起来：', 'Match each word on the left with one in the box:'],
    ['Hiện đáp án nối', '显示连线答案', 'Show matching answers'], ['Hiện hình minh họa', '显示插图', 'Show illustrations'], ['Nguồn ảnh', '图片来源', 'Image credits'],
    ['. Nhấn vào câu để nghe câu đó; chữ gạch chân là từ mới (nhấn để xem chi tiết).', '。点击句子可听该句；带下划线的是生词（点击查看详情）。', '. Click a sentence to hear it; underlined words are new words.'],
    ['Nhấn vào câu để nghe câu đó; chữ gạch chân là từ mới (nhấn để xem chi tiết).', '点击句子可听该句；带下划线的是生词（点击查看详情）。', 'Click a sentence to hear it; underlined words are new words.'],
    [' · Tên riêng', '', ' · Proper nouns'], ['Giáo trình · ', '课本 · ', 'Textbook · '],
    ['© Kiến Học Tập · Bài giảng HSK 5 · Nội dung theo Giáo trình chuẩn HSK 5', '© Kiến Học Tập · HSK 5 课件 · 内容依据《HSK标准教程5》', '© Kiến Học Tập · HSK 5 courseware · Based on HSK Standard Course 5'],
    ['© Kiến Học Tập · Bài giảng HSK 6 · Nội dung theo Giáo trình chuẩn HSK 6', '© Kiến Học Tập · HSK 6 课件 · 内容依据《HSK标准教程6》', '© Kiến Học Tập · HSK 6 courseware · Based on HSK Standard Course 6']
  ];
  var VA_RX = [
    [/^Giải thích từ ngữ – (\d+) điểm$/, '词语解释 – $1项', 'Word notes – $1 points'],
    [/^(\d+) từ mới – nhấn vào thẻ để xem đầy đủ.*$/, '$1个生词 – 点击卡片查看完整内容：词性、用法、结构、例句、汉字分析、整体解释、近义词辨析及练习、小结。按 ▶ 听读音。', '$1 new words – click a card for full details. Press ▶ to listen.']
  ];
  /* câu ghi nhớ trong Tổng kết (khối có chữ Hán xen giữa → so cả khối) */
  var VA_KHOI = {
    '“Nhiều người – ai nấy một phần → 各自; chỉ một mình → 自己”.': ['“多人、各人一份 → 各自；只是一个人 → 自己”。', '“Many people, each their own → 各自; just oneself → 自己”.'],
    '“包括 … 在内 – kể cả … nằm trong đó”.': ['“包括……在内 —— 把……也算在里面”。', '“包括…在内 – including … within it”.'],
    '“Biển báo nói 勿, bạn bè nói 别”.': ['“标牌上说‘勿’，朋友之间说‘别’”。', '“Signs say 勿, friends say 别”.'],
    '“Sau 的 là khoảnh khắc, trước động từ là luôn luôn”.': ['“‘的’后面是‘时刻’（名词），动词前面是‘时刻’（总是）”。', '“After 的 it means a moment; before a verb it means always”.']
  };

  var duong = location.pathname.split('/').filter(Boolean);
  var BO = duong[duong.length - 3] || 'SGK', BAI = duong[duong.length - 2] || 'bai';
  var KHOA_XEM = 'tt123_xem|' + BO + '|' + BAI, KHOA_GHI = 'tt123_ghi|';
  var $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var doc = function (k, md) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : md; } catch (e) { return md; } };
  var ghi = function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var tbT; function tb(s) { var t = $('.tb-nho'); if (!t) { t = document.createElement('div'); t.className = 'tb-nho'; document.body.appendChild(t); } t.textContent = s; t.classList.add('hien'); clearTimeout(tbT); tbT = setTimeout(function () { t.classList.remove('hien'); }, 2600); }
  var span3 = function (zh, vi, en) { var t = document.createElement('template'); t.innerHTML = '<span class="t3">' + (zh ? '<span class="t-zh">' + esc(zh) + '</span>' : '') + '<span class="t-vi">' + esc(vi) + '</span><span class="t-en">' + esc(en || vi) + '</span></span>'; return t.content; };
  var chuThuan = function (el) { var s = ''; el.childNodes.forEach(function (n) { s += n.nodeType === 3 ? n.nodeValue : (n.nodeType === 1 && n.tagName !== 'RT') ? chuThuan(n) : ''; }); return s; };

  /* ---- vá chữ tiếng Việt còn sót (chỉ bản 3 ngôn ngữ) ---- */
  var VA_PH = { 'Tìm chữ Hán, pinyin hoặc nghĩa…': '搜索汉字、拼音或词义…', 'Gõ câu tiếng Trung của bạn…': '输入你的中文句子…', 'Viết đoạn văn của bạn ở đây…': '在这里写你的短文…', 'Tìm…': '搜索…' };
  function vaChu(goc) {
    if (!L3() || !goc) return;
    $$('[placeholder]', goc).forEach(function (e) { if (VA_PH[e.placeholder]) e.placeholder = VA_PH[e.placeholder]; });
    /* tiêu đề trên cùng: "HSK 5 · Bài 3 · …" → 第3课 */
    var ht = $('#htitle'); if (ht && !$('.t3', ht)) ht.childNodes.forEach(function (n) { if (n.nodeType === 3 && /Bài \d+/.test(n.nodeValue)) { var m = n.nodeValue.match(/^(.*?)Bài (\d+)(.*)$/); var f = document.createDocumentFragment(); f.appendChild(document.createTextNode(m[1])); f.appendChild(span3('第' + m[2] + '课', 'Bài ' + m[2], 'Lesson ' + m[2])); f.appendChild(document.createTextNode(m[3])); n.replaceWith(f); } });
    $$('small, td, div, p, li, span', goc).forEach(function (el) {
      if (el.closest('.t3') || el.querySelector('.t3,button,input')) return;
      var k = chuThuan(el).trim(); if (VA_KHOI[k]) { el.textContent = ''; el.appendChild(span3(VA_KHOI[k][0], k, VA_KHOI[k][1])); }
    });
    var tw = document.createTreeWalker(goc, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return /[à-ỹÀ-Ỹđ]/.test(n.nodeValue) && !n.parentNode.closest('.t3,script,style,textarea,.ghi-khung,.mm-bong,ruby') ? 1 : 2; } });
    var ns = []; while (tw.nextNode()) ns.push(tw.currentNode);
    ns.forEach(function (n) {
      var v = n.nodeValue, s = v.trim();
      for (var i = 0; i < VA_RX.length; i++) if (VA_RX[i][0].test(s)) { n.replaceWith(span3(s.replace(VA_RX[i][0], VA_RX[i][1]), s, s.replace(VA_RX[i][0], VA_RX[i][2]))); return; }
      for (var j = 0; j < VA.length; j++) {
        var x = v.indexOf(VA[j][0]); if (x < 0) continue;
        var f = document.createDocumentFragment();
        if (x) f.appendChild(document.createTextNode(v.slice(0, x)));
        f.appendChild(span3(VA[j][1], VA[j][0], VA[j][2]));
        if (x + VA[j][0].length < v.length) f.appendChild(document.createTextNode(v.slice(x + VA[j][0].length)));
        n.replaceWith(f); return;
      }
    });
  }

  /* ---- bản dịch gọn: đoạn có nhiều mẩu dịch → gom thành MỘT dòng dịch dưới đoạn (thay vì mỗi mẩu một dòng) ---- */
  var KHOI_CON = 'div,p,li,ul,ol,table,h2,h3,details,section,input,textarea,select,button';
  function gopDich(goc) {
    if (!L3() || !goc) return;
    $$('p, li, td, small, .lead, .muted-s, .zv, div', goc).forEach(function (el) {
      if (el.classList.contains('gop-dich') || el.closest('nav,.np-tab,.muc-nhanh,.chuyen-buoc,.mtabs,.mhead,.bia-buoc,.ghi-khung,.dich-gop,.vi-q,.lab,.tag,summary,h2,h3,th,.btn,button,.step')) return;
      if (el.querySelector(KHOI_CON)) return;
      // hàng thẻ từ (chip/thẻ) – mỗi thẻ tự hiện nghĩa của nó, không gom thành một dòng
      if (el.querySelector('.chip,.vcard,.mtile,.dc')) return;
      var t3 = $$('.t3', el); if (t3.length < 2) return;
      var vi = '', en = '';
      (function di(node) {
        node.childNodes.forEach(function (n) {
          if (n.nodeType === 3) { var s = n.nodeValue; if (!/[㐀-鿿]/.test(s)) { vi += s; en += s; } return; }
          if (n.nodeType !== 1 || n.tagName === 'RT') return;
          if (n.classList.contains('t3')) { var a = $('.t-vi', n), b = $('.t-en', n); vi += a ? a.textContent : ''; en += b ? b.textContent : ''; return; }
          if (n.tagName === 'RUBY' || n.classList.contains('nopy')) return;
          if (n.tagName === 'BR') { vi += ' '; en += ' '; return; }
          di(n);
        });
      })(el);
      var gon = function (s) { return s.replace(/[（(]\s*[·,，、\s]*[）)]/g, '').replace(/(\s*[·,，;；]\s*){2,}/g, ' · ').replace(/\s+([.,:;。，：；])/g, '$1').replace(/\s+/g, ' ').trim(); };
      vi = gon(vi); en = gon(en); if (!vi && !en) return;
      el.classList.add('gop-dich');
      var d = document.createElement('span'); d.className = 'dich-gop t3';
      d.innerHTML = '<span class="dg-vi">' + esc(vi) + '</span><span class="dg-en">' + esc(en) + '</span>';
      el.appendChild(d);
    });
  }

  /* ---- đầu bài: bỏ dòng "x từ mới · Audio…" và "KIẾN HỌC TẬP · khẩu hiệu"; câu dịch tên bài chỉ hiện khi bật Tiếng Việt ---- */
  function donDauBai() {
    var hero = $('#home .hero'); if (!hero) return;
    $$('.meta', hero).forEach(function (e) { e.remove(); });
    $$('.t3', hero).forEach(function (e) { var v = $('.t-vi', e); if (v && /từ mới|Audio/.test(v.textContent)) e.remove(); });
    var tw = document.createTreeWalker(hero, NodeFilter.SHOW_TEXT), ns = []; while (tw.nextNode()) ns.push(tw.currentNode);
    ns.forEach(function (n) {
      if (n.parentNode.closest('.t3,ruby')) return;
      var dong = n.nodeValue.split('\n'), giu = [], doi = null;
      dong.forEach(function (d) {
        var s = d.trim();
        if (/từ mới|Audio|KIẾN HỌC TẬP ·/.test(s)) return;
        if (L3() && /^Bài \d+ · /.test(s)) { doi = s; return; }
        giu.push(d);
      });
      if (giu.length === dong.length && !doi) return;
      var f = document.createDocumentFragment(); f.appendChild(document.createTextNode(giu.join('\n')));
      if (doi) { var b = document.createElement('div'); b.className = 'ten-dich'; b.appendChild(span3('', doi, '')); f.appendChild(b); }
      n.replaceWith(f);
    });
    /* bản 3 ngôn ngữ: đầu bài là các dòng chữ trơn → tách thành nhãn giáo trình + tên bài to (giống HSK 1–3) */
    var khung = $(':scope > div', hero);
    if (khung && !$('.big', khung)) {
      var tenDich = $('.ten-dich', khung); if (tenDich) tenDich.remove();
      var dongs = khung.innerHTML.split('\n').map(function (x) { return x.trim(); }).filter(Boolean);
      var iTen = -1; dongs.forEach(function (d, j) { if (iTen < 0 && /第(<rt>[^<]*<\/rt>)?<\/ruby>\s*\d+\s*<ruby>课/.test(d)) iTen = j; });
      if (iTen > -1) {
        khung.innerHTML = dongs.map(function (d, j) { return j === iTen ? '<div class="big zh">' + d + '</div>' : j < iTen ? '<div class="nhan-gt"><span class="tag gold">' + d + '</span></div>' : '<div>' + d + '</div>'; }).join('');
      }
      if (tenDich) khung.appendChild(tenDich);
    }
  }

  /* ---- khung chi tiết từ: gom mỗi mục (nhãn + nội dung) thành một khối ---- */
  function gomKhoi() {
    var than = $('#mbox .mbody'); if (!than || !$(':scope > .lab', than)) return;
    var kids = [].slice.call(than.children), khoi = null;
    kids.forEach(function (e) {
      if (e.classList.contains('lab')) { khoi = document.createElement('div'); khoi.className = 'tv-khoi'; than.insertBefore(khoi, e); khoi.appendChild(e); return; }
      if (e.matches('details,.row,.chbox')) { khoi = null; return; }
      if (khoi) khoi.appendChild(e);
    });
  }

  function chay() {
    var trang = $$('main > section.page');
    if (!trang.length || !$('nav [data-p]')) return setTimeout(chay, 80);
    var ds = trang.map(function (s) { return s.id; });
    vaChu($('main')); vaChu($('header'));
    var ten = function (id) { var p = PHAN[id]; return p ? (L3() ? p.zh : p.vi) : id; };
    var tenHtml = function (id) { var p = PHAN[id]; return p ? T(p.vi, p.zh) : id; };
    var di = function (id) { var b = $('nav [data-p="' + id + '"]'); if (b) { b.click(); window.scrollTo({ top: 0, behavior: 'smooth' }); } };
    var buoc = function (n) { return T('Bước ' + n, '第' + n + '步', 'Step ' + n); };

    var datCao = function () { document.documentElement.style.setProperty('--cao-dau', ($('header').offsetHeight + 8) + 'px'); };
    datCao(); addEventListener('resize', datCao);

    var td = document.createElement('div'); td.className = 'tien-do'; td.innerHTML = '<i></i>'; $('header').appendChild(td);
    var daXem = doc(KHOA_XEM, {});
    var veTienDo = function () {
      $$('nav [data-p]').forEach(function (b) { b.classList.toggle('da-xem', !!daXem[b.dataset.p]); });
      $$('#home .step[data-go]').forEach(function (b) { b.classList.toggle('da-xem', !!daXem[b.dataset.go]); });
      var n = ds.filter(function (id) { return daXem[id]; }).length; $('i', td).style.width = (n / ds.length * 100) + '%';
      td.title = Tt('Đã xem ' + n + '/' + ds.length + ' phần', '已学 ' + n + '/' + ds.length + ' 部分');
    };

    trang.forEach(function (s, i) {
      var p = PHAN[s.id] || { ic: '📄' };
      var h = $('h2.sec', s);
      if (h && !h.closest('.bia')) {
        var bia = document.createElement('div'); bia.className = 'bia';
        bia.innerHTML = '<div class="bia-ic">' + p.ic + '</div><div class="bia-nd"><span class="bia-buoc">' + T('Bước ' + (i + 1) + ' / ' + trang.length, '第' + (i + 1) + '步 / 共' + trang.length + '步', 'Step ' + (i + 1) + ' / ' + trang.length) + '</span></div>';
        s.insertBefore(bia, h); var nd = $('.bia-nd', bia); nd.appendChild(h);
        var ld = bia.nextElementSibling; if (ld && ld.matches('p.lead')) nd.appendChild(ld);
      }
      $$('details.gsub', s).forEach(function (d) {
        var sm = $('summary', d), t = sm ? sm.textContent : '';
        for (var k = 0; k < KIEU.length; k++) if (t.indexOf(KIEU[k][0]) > -1) { d.dataset.kieu = KIEU[k][1]; break; }
      });
      /* ngữ pháp: mục con → hàng tab */
      $$('details.gblock > .gbody', s).forEach(function (than) {
        var con = $$(':scope > details.gsub', than); if (con.length < 2) return;
        than.classList.add('co-tab');
        var hang = document.createElement('div'); hang.className = 'np-tab';
        var chon = function (j) { con.forEach(function (d, x) { d.classList.toggle('dang', x === j); d.open = true; }); $$('button', hang).forEach(function (b, x) { b.classList.toggle('dang', x === j); }); };
        con.forEach(function (d, j) {
          var ban = $('summary', d).cloneNode(true);
          $$('rt, .t-en', ban).forEach(function (x) { x.remove(); });
          if (L3()) $$('.t-vi', ban).forEach(function (x) { x.remove(); }); else $$('.t3 .t-zh', ban).forEach(function (x) { if (x.nextElementSibling) x.remove(); });
          var nhan = ban.textContent.replace(/\s+/g, ' ').replace(/([㐀-鿿])\s(?=[㐀-鿿])/g, '$1').trim();
          nhan = nhan.split(/\s[–—-]{1,2}\s|——|：|:/)[0].trim(); if (nhan.length > 26) nhan = nhan.slice(0, 25) + '…';
          var gon = TAB_NP[d.dataset.kieu];
          var b = document.createElement('button'); b.type = 'button'; b.innerHTML = gon ? (L3() ? T(gon[0], gon[1]) : gon[0]) : esc(nhan); if (d.dataset.kieu) b.dataset.kieu = d.dataset.kieu;
          b.onclick = function () { chon(j); }; hang.appendChild(b);
        });
        than.insertBefore(hang, con[0]); chon(0);
      });
      /* đi nhanh */
      var khoi = $$(':scope > details.gblock', s), muc = khoi.length >= 3 ? khoi : $$(':scope > h3, :scope > h3.gsec', s);
      if (muc.length >= 3) {
        var mn = document.createElement('div'); mn.className = 'muc-nhanh';
        mn.innerHTML = '<b>' + T('Đi nhanh:', '快速跳转：', 'Jump to:') + '</b><div class="mn-ds"></div>' + (khoi.length ? '<button class="mn-nut" data-mo="1" title="' + Tt('Mở tất cả', '全部展开') + '">⊕<span class="chu"> ' + T('Mở hết', '全部展开', 'Expand all') + '</span></button><button class="mn-nut" data-mo="0" title="' + Tt('Thu gọn tất cả', '全部收起') + '">⊖<span class="chu"> ' + T('Thu gọn', '全部收起', 'Collapse all') + '</span></button>' : '');
        muc.forEach(function (m, j) {
          var goc = m.tagName === 'DETAILS' ? ($('.gz', m) || $('summary', m)) : m, ban = goc.cloneNode(true);
          $$('rt, .t-en, .gpy', ban).forEach(function (x) { x.remove(); });
          if (L3()) $$('.t-vi', ban).forEach(function (x) { x.remove(); }); else $$('.t3 .t-zh', ban).forEach(function (x) { if (x.nextElementSibling) x.remove(); });
          var nhan = ban.textContent.replace(/\s+/g, ' ').trim(); if (nhan.length > 18) nhan = nhan.slice(0, 17) + '…';
          var b = document.createElement('button'); b.className = 'mn'; b.textContent = (m.tagName === 'DETAILS' ? (j + 1) + '. ' : '') + nhan;
          b.onclick = function () {
            if (m.tagName === 'DETAILS') m.open = true;
            var y = m.getBoundingClientRect().top + scrollY - $('header').offsetHeight - mn.offsetHeight - 20; scrollTo({ top: y, behavior: 'smooth' });
            $$('.mn', mn).forEach(function (x) { x.classList.toggle('dang', x === b); });
          };
          $('.mn-ds', mn).appendChild(b);
        });
        $$('[data-mo]', mn).forEach(function (b) { b.onclick = function () { var mo = b.dataset.mo === '1'; $$('details.gblock', s).forEach(function (d) { d.open = mo; }); }; });
        var sau = $('.bia', s); s.insertBefore(mn, sau ? sau.nextSibling : s.firstChild);
        if (khoi.length) $$(':scope > .row button', s).forEach(function (b) { if (/Mở tất cả|Đóng tất cả|Thu gọn tất cả|全部展开|全部收起|展开全部|收起全部|Expand all|Collapse all/i.test(b.textContent)) b.style.display = 'none'; });
      }
      /* chuyển bước */
      var cb = document.createElement('div'); cb.className = 'chuyen-buoc';
      var truoc = ds[i - 1], tiep = ds[i + 1];
      cb.innerHTML = (truoc ? '<button class="truoc"><small>← ' + buoc(i) + '</small><b>' + tenHtml(truoc) + '</b></button>' : '<span></span>') +
        (tiep ? '<button class="sau"><small>' + buoc(i + 2) + ' →</small><b>' + tenHtml(tiep) + '</b></button>' : '<button class="sau" data-xong><small>' + T('Hết bài', '本课完', 'Lesson complete') + ' 🎉</small><b>' + T('Về tổng quan', '回到概览', 'Back to overview') + '</b></button>');
      if (truoc) $('.truoc', cb).onclick = function () { di(truoc); };
      $('.sau', cb).onclick = function () { di(tiep || ds[0]); };
      s.appendChild(cb);
    });

    /* "Cô dặn" – ghi chú giáo viên gửi cả lớp. Website đặt window.CO_DAN = [{nd, ten}] (chưa có thì không hiện) */
    var home = $('#home');
    if (home && !$('.co-dan', home) && Array.isArray(window.CO_DAN) && window.CO_DAN.length) {
      var bh = $('.hero', home) || home.firstElementChild;
      window.CO_DAN.forEach(function (x) {
        var cd = document.createElement('div'); cd.className = 'co-dan';
        cd.innerHTML = '<span class="cd-ic">📌</span><div><b>' + T('Cô dặn:', '老师叮嘱：', 'Teacher\'s note:') + '</b> ' + esc(x.nd || '') +
          (x.ten ? '<small>' + esc(x.ten) + '</small>' : '') + '</div>';
        home.insertBefore(cd, bh ? bh.nextSibling : null); bh = cd;
      });
    }
    $$('#home .step[data-go]').forEach(function (st) {
      var s = $('#' + st.dataset.go); if (!s) return; var cs = getComputedStyle(s);
      st.style.setProperty('--kc', cs.getPropertyValue('--kc')); st.style.setProperty('--ks', cs.getPropertyValue('--ks'));
      var ic = document.createElement('span'); ic.className = 'st-ic'; ic.textContent = (PHAN[st.dataset.go] || {}).ic || '📄'; st.insertBefore(ic, st.firstChild);
    });
    donDauBai();

    /* đổi phần → MiMi nói + ghi đã xem + vá chữ */
    var dangO = null;
    var khiDoi = function () {
      var s = $('main > section.page.on'); if (!s || s.id === dangO) return; dangO = s.id;
      daXem[s.id] = 1; ghi(KHOA_XEM, daXem); veTienDo(); capNhatSoGhi(); vaChu(s); gopDich(s);
      var p = PHAN[s.id]; if (p && window.MiMi && MiMi.el) { MiMi.hop(); MiMi.say(p.mm[0], p.mm[1]); }
      cuoiDaKhen = false;
    };
    trang.forEach(function (s) { new MutationObserver(khiDoi).observe(s, { attributes: true, attributeFilter: ['class'] }); });
    setTimeout(function () { khiDoi(); vaChu($('main')); vaChu($('footer')); }, 600); veTienDo();
    /* nội dung vẽ lại (đổi tab, mở thẻ từ…) → vá chữ + gom khối chi tiết từ */
    var tVa; new MutationObserver(function () { clearTimeout(tVa); tVa = setTimeout(function () { var s = $('main > section.page.on'); vaChu(s); gomKhoi(); vaChu($('#modal')); gopDich(s); gopDich($('#modal')); }, 120); })
      .observe(document.body, { childList: true, subtree: true });

    var cuoiDaKhen = false, nutLen = document.createElement('button');
    nutLen.className = 'nut-noi nut-len'; nutLen.title = Tt('Lên đầu trang', '回到顶部'); nutLen.textContent = '↑'; nutLen.onclick = function () { scrollTo({ top: 0, behavior: 'smooth' }); };
    document.body.appendChild(nutLen);
    addEventListener('scroll', function () {
      nutLen.classList.toggle('hien', scrollY > 600);
      if (!cuoiDaKhen && innerHeight + scrollY >= document.body.scrollHeight - 40 && document.body.scrollHeight > innerHeight * 1.6) {
        cuoiDaKhen = true; if (window.MiMi && MiMi.el) MiMi.say(['这部分学完了！', 'Xong phần này rồi, giỏi quá!'], 'tu-hao');
      }
    }, { passive: true });

    /* đúng / sai → MiMi */
    var vuaBam = 0, tPhan = 0;
    ['click', 'keydown', 'change'].forEach(function (ev) { document.addEventListener(ev, function () { vuaBam = Date.now(); }, true); });
    new MutationObserver(function (ls) {
      if (Date.now() - vuaBam > 1500 || Date.now() - tPhan < 1200 || !window.MiMi || !MiMi.el) return;
      var dung = 0, sai = 0;
      ls.forEach(function (l) {
        var e = l.target, cu = ' ' + (l.oldValue || '') + ' ';
        if (!e.classList || e.closest('nav,.ghi-khung,.mimi')) return;
        var moi = function (c) { return e.classList.contains(c) && cu.indexOf(' ' + c + ' ') < 0; };
        if (moi('ok') || moi('right')) dung++;
        if (moi('bad') || moi('wrong')) sai++;
      });
      if (sai) { tPhan = Date.now(); MiMi.cry(); } else if (dung) { tPhan = Date.now(); MiMi.cheer(); }
    }).observe($('main'), { subtree: true, attributes: true, attributeFilter: ['class'], attributeOldValue: true });

    var tNgu, henNgu = function () { clearTimeout(tNgu); if (window.MiMi && MiMi.el && MiMi.el.dataset.mat === 'ngu') MiMi.mat('vui'); tNgu = setTimeout(function () { if (window.MiMi && MiMi.el) { MiMi.mat('ngu', true); MiMi.say(['休息一下吧～', 'Nghỉ một chút rồi học tiếp nhé~'], 'ngu'); } }, 4 * 60 * 1000); };
    ['click', 'scroll', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, henNgu, { passive: true }); }); henNgu();

    /* ===== GHI CHÚ (笔记 ở bản 3 ngôn ngữ) ===== */
    var nutGhi = document.createElement('button'); nutGhi.className = 'nut-noi nut-ghi';
    nutGhi.innerHTML = '📝 <span class="chu">' + Tt('Ghi chú', '笔记') + '</span> <span class="so" hidden>0</span>'; document.body.appendChild(nutGhi);
    var kg = document.createElement('div'); kg.className = 'ghi-khung';
    kg.innerHTML = '<div class="ghi-dau"><b>📝 ' + Tt('Ghi chú', '笔记') + '</b><button class="phong"></button><button class="dong" title="' + Tt('Đóng', '关闭') + '">✕</button></div>' +
      '<div class="ghi-tab"><button data-t="nay" class="dang">' + Tt('Phần này', '本部分') + '</button><button data-t="tat">' + Tt('Tất cả ghi chú', '全部笔记') + '</button></div><div class="ghi-than"></div>';
    document.body.appendChild(kg);
    var tabGhi = 'nay';
    var tenBai = function (bo, bai) { var so = String(bai).replace(/\D/g, '').replace(/^0+/, ''); return bo.replace('HSK', 'HSK ') + ' · ' + Tt('Bài ' + so, '第' + so + '课'); };
    var tatCa = function () { var o = []; try { for (var i = 0; i < localStorage.length; i++) { var k = localStorage.key(i); if (k.indexOf(KHOA_GHI) === 0) { var v = doc(k, null); if (v && v.nd && v.nd.trim()) o.push(Object.assign({ k: k }, v)); } } } catch (e) {} return o.sort(function (a, b) { return b.luc - a.luc; }); };
    function capNhatSoGhi() { var n = tatCa().filter(function (x) { return x.bo === BO && x.bai === BAI; }).length, so = $('.so', nutGhi); so.hidden = !n; so.textContent = n; }
    var veGhi = function () {
      $$('.ghi-tab button', kg).forEach(function (b) { b.classList.toggle('dang', b.dataset.t === tabGhi); });
      var than = $('.ghi-than', kg), s = $('main > section.page.on'), id = s ? s.id : 'home', khoa = KHOA_GHI + BO + '|' + BAI + '|' + id;
      if (tabGhi === 'nay') {
        var v = doc(khoa, { nd: '' });
        than.innerHTML = '<p class="noi">' + esc(tenBai(BO, BAI)) + ' · <b>' + esc(ten(id)) + '</b></p>' +
          '<textarea placeholder="' + Tt('Ghi lại điều cần nhớ, câu chưa hiểu, mẹo của riêng bạn…', '记下要记住的内容、没懂的句子、你自己的小窍门……') + '">' + esc(v.nd) + '</textarea><div class="ghi-trang">' + (v.luc ? Tt('Đã lưu lúc ', '保存于 ') + new Date(v.luc).toLocaleString(L3() ? 'zh-CN' : 'vi-VN') : '') + '</div>' +
          '<div class="ghi-hang">' + (typeof window.GUI_CHO_LOP === 'function' ? '<button class="gui">📤 ' + Tt('Gửi cho lớp', '发给全班') + '</button>' : '') + '<button class="xoa">🗑 ' + Tt('Xóa ghi chú', '删除笔记') + '</button></div>' +
          '<p class="noi" style="margin-top:14px">' + Tt('Tự lưu khi gõ.', '输入时自动保存。') + '</p>';
        var ta = $('textarea', than), tg, luu = function () { ghi(khoa, { nd: ta.value, luc: Date.now(), bo: BO, bai: BAI, phan: id }); $('.ghi-trang', than).textContent = Tt('Đã lưu ✓', '已保存 ✓'); capNhatSoGhi(); };
        ta.oninput = function () { clearTimeout(tg); $('.ghi-trang', than).textContent = Tt('Đang lưu…', '保存中…'); tg = setTimeout(luu, 500); };
        /* Xóa: hỏi ngay trong khung (không dùng confirm() – bị chặn trong Zalo/Facebook) */
        var xoaHan = function () { clearTimeout(tg); ta.value = ''; try { localStorage.removeItem(khoa); } catch (e) {} $('.ghi-trang', than).textContent = Tt('Đã xóa', '已删除'); capNhatSoGhi(); };
        $('.xoa', than).onclick = function () {
          if (!ta.value.trim()) return xoaHan();
          var hang = $('.ghi-hang', than), cu = Array.prototype.slice.call(hang.children), hoi = document.createElement('div');
          hoi.className = 'ghi-hoi'; hoi.style.cssText = 'display:flex;flex-wrap:wrap;align-items:center;gap:8px;width:100%';
          hoi.innerHTML = '<span style="flex:1 1 100%;font-weight:600">' + Tt('Xóa ghi chú của phần này?', '删除本部分的笔记？') + '</span>' +
            '<button class="xoa co">🗑 ' + Tt('Xóa', '删除') + '</button><button class="thoi">' + Tt('Thôi', '取消') + '</button>';
          cu.forEach(function (e) { e.hidden = true; }); hang.appendChild(hoi);
          var traLai = function () { hoi.remove(); cu.forEach(function (e) { e.hidden = false; }); };
          $('.co', hoi).onclick = function () { traLai(); xoaHan(); };
          $('.thoi', hoi).onclick = traLai;
        };
        if ($('.gui', than)) $('.gui', than).onclick = function () { if (!ta.value.trim()) return; Promise.resolve(window.GUI_CHO_LOP({ nd: ta.value, bo: BO, bai: BAI, phan: id })).then(function () { tb(Tt('Đã gửi cho lớp ✓', '已发给全班 ✓')); }, function () { tb(Tt('Chưa gửi được, thử lại sau.', '发送失败，请稍后再试。')); }); };
        setTimeout(function () { ta.focus(); }, 250);
      } else {
        var ds2 = tatCa();
        than.innerHTML = '<input class="ghi-tim" placeholder="🔍 ' + Tt('Tìm trong ghi chú…', '搜索笔记…') + '"><div class="ghi-ds"></div>';
        var ve = function (q) {
          var l = ds2.filter(function (x) { return !q || x.nd.toLowerCase().indexOf(q) > -1; });
          $('.ghi-ds', than).innerHTML = l.length ? l.map(function (x) {
            return '<div class="ghi-muc" data-k="' + esc(x.k) + '"><div class="gm-dau"><b>' + esc(tenBai(x.bo, x.bai)) + ' · ' + esc(ten(x.phan)) + '</b><span>' + new Date(x.luc).toLocaleDateString(L3() ? 'zh-CN' : 'vi-VN') + '</span></div><div class="gm-nd">' + esc(x.nd) + '</div></div>';
          }).join('') : '<div class="ghi-trong">' + (q ? Tt('Không thấy ghi chú nào khớp.', '没有找到相关笔记。') : Tt('Chưa có ghi chú nào.', '还没有笔记。')) + '</div>';
          $$('.ghi-muc', than).forEach(function (m) {
            var x = ds2.filter(function (y) { return y.k === m.dataset.k; })[0];
            var kc = PHAN[x.phan] && $('#' + x.phan); if (kc) m.style.setProperty('--kc', getComputedStyle(kc).getPropertyValue('--kc'));
            m.onclick = function () { if (x.bo === BO && x.bai === BAI) { di(x.phan); tabGhi = 'nay'; setTimeout(veGhi, 300); } else tb(Tt('Trên website: bấm là mở đúng bài đó', '正式网站上：点击即可打开该课')); };
          });
        };
        ve(''); $('.ghi-tim', than).oninput = function (e) { ve(e.target.value.trim().toLowerCase()); };
      }
    };
    nutGhi.onclick = function () { datTo(false); kg.classList.add('mo'); veGhi(); }; // luôn mở khung nhỏ bên phải, bấm ⤢ mới phóng to
    $('.ghi-dau .dong', kg).onclick = function () { kg.classList.remove('mo'); };
    /* Khung mặc định nhỏ (góc dưới phải / nửa dưới điện thoại) để không che bài; nút ⤢ phóng to, nhớ lựa chọn */
    var KHOA_TO = 'tt123_ghi_to', nutTo = $('.ghi-dau .phong', kg);
    var datTo = function (to) {
      kg.classList.toggle('to', to); ghi(KHOA_TO, to);
      nutTo.textContent = to ? '⤡' : '⤢'; nutTo.title = to ? Tt('Thu nhỏ', '缩小') : Tt('Phóng to', '放大');
    };
    datTo(false);
    nutTo.onclick = function () { datTo(!kg.classList.contains('to')); };
    $$('.ghi-tab button', kg).forEach(function (b) { b.onclick = function () { tabGhi = b.dataset.t; veGhi(); }; });
    addEventListener('keydown', function (e) { if (e.key === 'Escape') kg.classList.remove('mo'); });
    capNhatSoGhi();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', chay); else chay();
})();
