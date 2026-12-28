// Kiến Học Tập: không dùng mèo MiMi (linh vật của thương hiệu khác).
// Giữ một đối tượng MiMi "câm" để code bài học gọi MiMi.say / cheer / cry … không bị lỗi.
(function () {
  var goc = { el: null, lines: [] };
  window.MiMi = typeof Proxy === 'function'
    ? new Proxy(goc, { get: function (t, k) { return k in t ? t[k] : function () {}; }, set: function (t, k, v) { t[k] = v; return true; } })
    : { el: null, lines: [], say: function () {}, hop: function () {}, init: function () {}, cheer: function () {}, cry: function () {}, lac: function () {}, nhay: function () {}, mat: function () {} };
})();
