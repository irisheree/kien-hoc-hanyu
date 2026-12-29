/* =========================================================
   Kiến Học Tập — UI Controller & 6 Reflex Game Modes
   Uses window.NumberEngine from numbers-engine.js
   ========================================================= */

const NE = window.NumberEngine;

const VI_MAP_EN = {
  0: "không", 1: "một", 2: "hai", 3: "ba", 4: "bốn", 5: "năm",
  6: "sáu", 7: "bảy", 8: "tám", 9: "chín", 10: "mười",
  11: "mười một", 12: "mười hai", 13: "mười ba", 14: "mười bốn", 15: "mười lăm",
  16: "mười sáu", 17: "mười bảy", 18: "mười tám", 19: "mười chín",
  20: "hai mươi", 30: "ba mươi", 40: "bốn mươi", 50: "năm mươi",
  60: "sáu mươi", 70: "bảy mươi", 80: "tám mươi", 90: "chín mươi",
  100: "một trăm",
  1000: "một nghìn",
  10000: "mười nghìn",
  100000: "một trăm nghìn",
  1000000: "một triệu",
  100000000: "một trăm triệu",
  1000000000: "một tỷ",
  10000000000: "mười tỷ"
};

const VI_MAP_ZH = {
  ...VI_MAP_EN,
  10000: "mười nghìn (1 vạn)",
  100000: "một trăm nghìn (10 vạn)",
  100000000: "một trăm triệu (1 ức)",
  1000000000: "một tỷ (10 ức)",
  10000000000: "mười tỷ (100 ức)"
};

/* =========================================================
   Audio: Speech Synthesis + Arcade Sound FX
   ========================================================= */
let audioCtx = null;
function getAudioCtx() {
  if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    audioCtx = new Ctx();
  }
  return audioCtx;
}

function playSfx(type) {
  if (!state.sfxEnabled) return;
  try {
    const ctx = getAudioCtx();
    if (!ctx) return;
    if (ctx.state === "suspended") ctx.resume();

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (type === "ok") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now);
      osc.frequency.setValueAtTime(880, now + 0.08);
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "combo") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(659.25, now);
      osc.frequency.setValueAtTime(880, now + 0.07);
      osc.frequency.setValueAtTime(1174.66, now + 0.14);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.start(now);
      osc.stop(now + 0.32);
    } else if (type === "bad") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.linearRampToValueAtTime(135, now + 0.22);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
      osc.start(now);
      osc.stop(now + 0.24);
    } else if (type === "finish") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now);
      osc.frequency.setValueAtTime(659.25, now + 0.1);
      osc.frequency.setValueAtTime(783.99, now + 0.2);
      osc.frequency.setValueAtTime(1046.5, now + 0.3);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
      osc.start(now);
      osc.stop(now + 0.55);
    }
  } catch (_) {}
}

function speakText(text, langOverride, rateOverride) {
  if (!("speechSynthesis" in window)) return;
  const lang = langOverride || state.lang;
  window.speechSynthesis.cancel();

  const code = lang === "en" ? "en-US" : "zh-CN";
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = code;
  utter.rate = rateOverride || 0.96;

  const voices = window.speechSynthesis.getVoices();
  const prefix = code.split("-")[0].toLowerCase();
  const match =
    voices.find((v) => v.lang.toLowerCase().startsWith(code.toLowerCase())) ||
    voices.find((v) => v.lang.toLowerCase().startsWith(prefix));
  if (match) utter.voice = match;

  window.speechSynthesis.speak(utter);
}

function speakItem(item, rateOverride) {
  const txt = state.lang === "en" ? item.enText : item.zhHanzi;
  speakText(txt, state.lang, rateOverride);
}

function speakNumber(n, rateOverride) {
  const txt = state.lang === "en" ? NE.numberToEnglish(n) : NE.numberToChinese(n).hanzi;
  speakText(txt, state.lang, rateOverride);
}

/* =========================================================
   App State
   ========================================================= */
const state = {
  lang: "zh",
  view: "learn",
  extTab: "neg_deg",
  sfxEnabled: localStorage.getItem("kien_sfx") !== "0",
  corePlayTimer: null,
  topic: "integer",
  topicLabel: "1 – 10",
  rangeMin: 1,
  rangeMax: 10,
  rangeKey: "10",
  isCustomRange: false,
  selectedMode: "speed", // speed | listen | dictation | bubble | truefalse | compare
  selectedDuration: 120,
  highScores: JSON.parse(localStorage.getItem("kien_highscores") || "{}"),
  game: {
    active: false,
    timeLeft: 120,
    totalTime: 120,
    timerId: null,
    hearts: 3,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    total: 0,
    questionStartMs: 0,
    reactionSumMs: 0,
    currentAnswer: null,
    currentOptions: [],
    tfIsTrue: true,
    tfShown: null,
    cmpLeft: null,
    cmpRight: null,
    locked: false
  }
};

function getRecordKey() {
  return `${state.lang}_${state.selectedMode}_${state.rangeKey}_${state.selectedDuration}`;
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

function getDurationLabel(sec) {
  if (sec === 0) return "Không giới hạn";
  return `${Math.round(sec / 60)} phút`;
}

function getBestOverall() {
  const vals = Object.values(state.highScores);
  return vals.length ? Math.max(...vals) : 0;
}

function updateTopScores() {
  document.getElementById("bestScoreTop").textContent = getBestOverall();
  document.getElementById("lobbyBestScore").textContent = state.highScores[getRecordKey()] || 0;
  document.getElementById("lobbyRangeSummary").textContent = state.topicLabel;
}

/* =========================================================
   Language & View Switching
   ========================================================= */
function setLanguage() {
  const lang = "zh";
  state.lang = lang;
  localStorage.setItem("kien_lang", lang);
  stopCorePlayback();

  document.querySelectorAll(".lang-btn").forEach((b) => {
    b.classList.toggle("active", b.dataset.lang === lang);
  });

  const isEn = lang === "en";
  const learnBadge = document.getElementById("learnLangBadge");
  learnBadge.textContent = isEn ? "🇬🇧 Đang học: Tiếng Anh" : "🇨🇳 Đang học: Tiếng Trung";
  learnBadge.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;

  const gameBadge = document.getElementById("gameLangBadge");
  gameBadge.textContent = isEn ? "🇬🇧 Chế độ: Tiếng Anh" : "🇨🇳 Chế độ: Tiếng Trung";
  gameBadge.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;

  document.getElementById("tensRuleTip").textContent = isEn
    ? "Mẹo Tiếng Anh: Hàng chục kết thúc bằng -ty (twenty, thirty...). Số 13–19 kết thúc bằng -teen."
    : "Mẹo Tiếng Trung: Lấy số (2–9) + 十 (shí). Ví dụ: 30 = 三十 (sānshí).";

  document.getElementById("bigRuleTip").textContent = isEn
    ? "Tiếng Anh tách nhóm mỗi 3 chữ số: thousand (nghìn), million (triệu), billion (tỷ)."
    : "Tiếng Trung tách nhóm mỗi 4 chữ số: 万 wàn (10 nghìn), 亿 yì (100 triệu), 十亿 shíyì (1 tỷ), 百亿 bǎiyì (10 tỷ). Lưu ý biến điệu 一 (yì bǎi, yì qiān, yí wàn, yí yì).";

  document.getElementById("compoundRuleTip").textContent = isEn
    ? "Đọc từ lớn đến nhỏ: hàng trăm (hundred) + hàng chục-đơn vị. Nhấn từng ví dụ để nghe!"
    : "Ghép lần lượt từ hàng lớn đến nhỏ; nếu có số 0 ở giữa thì thêm 零 (líng), số 110 đọc 一百一十 (yìbǎi yīshí).";

  const hintOrd = document.getElementById("hintOrdinal");
  if (hintOrd) hintOrd.textContent = isEn ? "1st, 2nd, 3rd... 100th" : "第一, 第二, 第三... 第一百";
  const hintPhone = document.getElementById("hintPhone");
  if (hintPhone) hintPhone.textContent = isEn ? "Đọc từng số, 0 → oh" : "Đọc từng số, 1 → 幺 (yāo)";
  const hintTimes = document.getElementById("hintTimes");
  if (hintTimes) hintTimes.textContent = isEn ? "once, twice, 3 times..." : "一次, 两次, 三次...";
  const hintDisc = document.getElementById("hintDiscount");
  if (hintDisc) hintDisc.textContent = isEn ? "20% off, 50% off..." : "打八折 (giảm 20%), 打五折...";

  renderCoreNumbers();
  renderExtendedLearnTab();
  updateQuickTry();
  updateTopScores();

  if (state.game.active) {
    startGame();
  }
}

function setView(view) {
  state.view = view;
  stopCorePlayback();
  if (view === "learn" && state.game.active) {
    stopGameToLobby();
  }
  document.querySelectorAll(".nav-pill").forEach((btn) => {
    const active = btn.dataset.view === view;
    btn.classList.toggle("active", active);
    btn.setAttribute("aria-selected", String(active));
  });
  document.querySelectorAll(".view-panel").forEach((p) => {
    p.classList.toggle("active", p.id === `view-${view}`);
  });
}

/* =========================================================
   VIEW 1: CORE NUMBERS + EXTENDED TOPICS
   ========================================================= */
function createCoreCard(n, showDots = false) {
  const card = document.createElement("button");
  card.type = "button";
  card.className = "core-card";
  card.dataset.num = String(n);

  const isEn = state.lang === "en";
  const digitStr = NE.formatNum(n);
  const digitCls = digitStr.length >= 10 ? "core-digit digit-sm" : "core-digit";
  const zh = NE.numberToChinese(n, false);

  const mainWord = isEn
    ? `<div class="core-word">${NE.numberToEnglish(n)}</div>`
    : `<div class="core-word zh-font">${zh.hanzi}</div>
       <div class="core-pinyin">${zh.pinyin}</div>`;

  let dotsHtml = "";
  if (showDots && n > 0 && n <= 10) {
    dotsHtml = `<div class="core-dots">${'<span class="core-dot"></span>'.repeat(n)}</div>`;
  }

  const viLabel = (isEn ? VI_MAP_EN : VI_MAP_ZH)[n] || "";

  card.innerHTML = `
    <span class="core-sound-icon">🔊</span>
    <div class="${digitCls}">${digitStr}</div>
    ${mainWord}
    <div class="core-vi">${viLabel}</div>
    ${dotsHtml}
  `;

  card.addEventListener("click", () => {
    speakText(isEn ? NE.numberToEnglish(n) : zh.hanzi);
    card.classList.add("speaking");
    setTimeout(() => card.classList.remove("speaking"), 450);
  });

  return card;
}

const COMPOUND_EXAMPLES = [
  { num: 34, tag: "Số lẻ 2 chữ số", enRule: "30 (thirty) + 4 (four)", zhRule: "三十 sānshí (30) + 四 sì (4)" },
  { num: 110, tag: "Lưu ý số 110", enRule: "100 + 10", zhRule: "一百一十 yìbǎi yīshí (phải có 一 yī trước 十 shí!)" },
  { num: 743, tag: "Số lẻ 3 chữ số", enRule: "700 (seven hundred) + 43 (forty-three)", zhRule: "七百 qībǎi (700) + 四十 sìshí (40) + 三 sān (3)" },
  { num: 2508, tag: "Có số 0 ở giữa", enRule: "2.000 + 500 + 8", zhRule: "两千 liǎngqiān (2000) + 五百 wǔbǎi (500) + 零 líng (0) + 八 bā (8)" },
  { num: 1250000, tag: "Số lẻ hàng triệu", enRule: "1 million + 250 thousand", zhRule: "125 × 万 wàn (125 vạn = 1,25 triệu)" },
  { num: 24800000000, tag: "Hàng chục tỷ", enRule: "24 billion + 800 million", zhRule: "248 × 亿 yì (248 ức = 24,8 tỷ)" }
];

function renderCoreNumbers() {
  const g1 = document.getElementById("coreGrid0to10");
  const g1b = document.getElementById("coreGrid11to19");
  const g2 = document.getElementById("coreGridTens");
  const g3 = document.getElementById("coreGridBig");
  const g4 = document.getElementById("coreGridExamples");

  g1.innerHTML = "";
  [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].forEach((n) => g1.appendChild(createCoreCard(n, true)));

  g1b.innerHTML = "";
  [11, 12, 13, 14, 15, 16, 17, 18, 19].forEach((n) => g1b.appendChild(createCoreCard(n, false)));

  g2.innerHTML = "";
  [20, 30, 40, 50, 60, 70, 80, 90].forEach((n) => g2.appendChild(createCoreCard(n, false)));

  g3.innerHTML = "";
  [100, 1000, 10000, 100000, 1000000, 100000000, 1000000000, 10000000000].forEach((n) =>
    g3.appendChild(createCoreCard(n, false))
  );

  g4.innerHTML = "";
  const isEn = state.lang === "en";
  COMPOUND_EXAMPLES.forEach((ex) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "example-card";
    const zh = NE.numberToChinese(ex.num, true);

    const wordHtml = isEn
      ? `<div class="example-word">${NE.numberToEnglish(ex.num)}</div>`
      : `<div class="example-word zh-font">${zh.hanzi}</div>
         <div class="core-pinyin">${zh.pinyin}</div>`;

    card.innerHTML = `
      <div class="example-top">
        <span class="example-num">${NE.formatNum(ex.num)}</span>
        <span class="example-tag">${ex.tag} 🔊</span>
      </div>
      ${wordHtml}
      <div class="example-breakdown">💡 ${isEn ? ex.enRule : ex.zhRule}</div>
    `;
    card.addEventListener("click", () => speakText(isEn ? NE.numberToEnglish(ex.num) : zh.hanzi));
    g4.appendChild(card);
  });
}

/* ---------- Section 5: Extended Math, Daily Life & Traps (100% Language-Isolated) ---------- */
const EXT_CONTENT = {
  neg_deg: {
    ruleEn: "💡 <strong>Số âm:</strong> thêm <code>minus</code> (hoặc <code>negative</code>) trước số. <strong>Nhiệt độ / Góc:</strong> thêm <code>degrees</code> (hoặc <code>degrees Celsius</code>).",
    ruleZh: "💡 <strong>Số âm:</strong> thêm <code>负 (fù)</code> trước số. Riêng <strong>nhiệt độ âm</strong> người Trung nói <code>零下 (língxià) + số + 度 (dù)</code>!",
    itemsEn: [
      { disp: "-15", tag: "Số âm", word: "minus fifteen", tip: "Đọc minus + số đếm" },
      { disp: "-5°C", tag: "Nhiệt độ âm", word: "minus five degrees Celsius", tip: "Dùng minus + degrees Celsius" },
      { disp: "37.5°C", tag: "Nhiệt độ cơ thể", word: "thirty-seven point five degrees Celsius", tip: "Đọc số thập phân + degrees Celsius" },
      { disp: "90°", tag: "Góc vuông", word: "ninety degrees", tip: "Góc độ thêm degrees (số nhiều)" }
    ],
    itemsZh: [
      { disp: "-15", tag: "Số âm", word: "负十五", py: "fù shíwǔ", tip: "Dùng 负 (fù) + số đếm" },
      { disp: "-5°C", tag: "Nhiệt độ âm", word: "零下五度", py: "língxià wǔ dù", tip: "Nhiệt độ âm dùng 零下 (dưới 0 độ)" },
      { disp: "37.5°C", tag: "Nhiệt độ cơ thể", word: "三十七点五度", py: "sānshíqī diǎn wǔ dù", tip: "Số thập phân + 度 (dù)" },
      { disp: "90°", tag: "Góc vuông", word: "九十度", py: "jiǔshí dù", tip: "Góc độ thêm 度 (dù)" }
    ]
  },
  dec_pct: {
    ruleEn: "💡 <strong>Thập phân:</strong> Đọc <code>point</code> rồi đọc <strong>từng chữ số</strong> phía sau (<code>3.14</code> = three point one four). <strong>Phần trăm:</strong> số + <code>percent</code>.",
    ruleZh: "💡 <strong>Thập phân:</strong> Dùng <code>点 (diǎn)</code> + đọc từng chữ số. <strong>Phần trăm:</strong> Đọc <strong><code>百分之 (bǎi fēn zhī)</code> TRƯỚC</strong> rồi mới đọc số!",
    itemsEn: [
      { disp: "3.14", tag: "Thập phân", word: "three point one four", tip: "Đọc từng chữ số sau dấu chấm (one four, không đọc fourteen)" },
      { disp: "0.05", tag: "Thập phân nhỏ", word: "zero point zero five", tip: "Giữ nguyên số 0 sau dấu chấm" },
      { disp: "25%", tag: "Phần trăm", word: "twenty-five percent", tip: "Số đếm + percent" },
      { disp: "12.5%", tag: "% thập phân", word: "twelve point five percent", tip: "Số thập phân + percent" }
    ],
    itemsZh: [
      { disp: "3.14", tag: "Thập phân", word: "三点一四", py: "sān diǎn yī sì", tip: "Đọc từng chữ số sau 点 diǎn (yī sì, không đọc shísì)" },
      { disp: "0.05", tag: "Thập phân nhỏ", word: "零点零五", py: "líng diǎn líng wǔ", tip: "Giữ nguyên chữ 零 (líng) sau dấu chấm" },
      { disp: "25%", tag: "Phần trăm", word: "百分之二十五", py: "bǎi fēn zhī èrshíwǔ", tip: "Đọc 百分之 (bǎi fēn zhī) trước rồi mới đến số" },
      { disp: "12.5%", tag: "% thập phân", word: "百分之十二点五", py: "bǎi fēn zhī shí'èr diǎn wǔ", tip: "Kết hợp 百分之 (bǎi fēn zhī) + 点 (diǎn)" }
    ]
  },
  fraction: {
    ruleEn: "💡 <strong>Phân số Tiếng Anh:</strong> Tử số (số đếm) + Mẫu số (số thứ tự; thêm <code>s</code> nếu tử &gt; 1). Riêng <code>1/2 = half</code>, <code>1/4 = quarter</code>.",
    ruleZh: "💡 <strong>Phân số Tiếng Trung ĐỌC NGƯỢC:</strong> <strong><code>Mẫu số + 分之 (fēn zhī) + Tử số</code></strong>! VD: <code>3/4</code> đọc là <em>4 phần của 3</em> (四分之三).",
    itemsEn: [
      { disp: "1/2", tag: "Một nửa", word: "one half", tip: "Mẫu số 2 đọc là half" },
      { disp: "1/4", tag: "Một phần tư", word: "one quarter", tip: "Mẫu số 4 hay đọc là quarter (hoặc fourth)" },
      { disp: "3/4", tag: "Ba phần tư", word: "three quarters", tip: "Tử > 1 nên thêm s (quarters)" },
      { disp: "2/5", tag: "Hai phần năm", word: "two fifths", tip: "Tử số đếm (two) + mẫu số thứ tự thêm s (fifths)" }
    ],
    itemsZh: [
      { disp: "1/2", tag: "Một nửa", word: "二分之一", py: "èr fēn zhī yī", tip: "Đọc mẫu (二 èr) trước → 分之 (fēn zhī) → tử (一 yī)" },
      { disp: "1/4", tag: "Một phần tư", word: "四分之一", py: "sì fēn zhī yī", tip: "Mẫu (四 sì) + 分之 (fēn zhī) + Tử (一 yī)" },
      { disp: "3/4", tag: "Ba phần tư", word: "四分之三", py: "sì fēn zhī sān", tip: "Cẩn thận bẫy đọc ngược thành 4/3!" },
      { disp: "2/5", tag: "Hai phần năm", word: "五分之二", py: "wǔ fēn zhī èr", tip: "Mẫu (五 wǔ) + 分之 (fēn zhī) + Tử (二 èr)" }
    ]
  },
  ordinal: {
    ruleEn: "💡 <strong>Số thứ tự Tiếng Anh:</strong> Ngoại lệ <code>1st first</code>, <code>2nd second</code>, <code>3rd third</code>, <code>5th fifth</code>; còn lại thường thêm đuôi <code>-th</code>.",
    ruleZh: "💡 <strong>Số thứ tự Tiếng Trung cực dễ:</strong> Chỉ cần thêm <strong><code>第 (dì)</code></strong> trước bất kỳ con số nào!",
    itemsEn: [
      { disp: "1st", tag: "Thứ nhất", word: "first", tip: "Ngoại lệ: không dùng oneth" },
      { disp: "2nd", tag: "Thứ hai", word: "second", tip: "Ngoại lệ: không dùng twoth" },
      { disp: "3rd", tag: "Thứ ba", word: "third", tip: "Ngoại lệ: không dùng threeth" },
      { disp: "21st", tag: "Thứ 21", word: "twenty-first", tip: "Chỉ đổi chữ số hàng đơn vị sang thứ tự" }
    ],
    itemsZh: [
      { disp: "Thứ 1", tag: "Đứng đầu", word: "第一", py: "dì yī", tip: "第 (dì) + 一 (yī)" },
      { disp: "Thứ 2", tag: "Đứng hai", word: "第二", py: "dì èr", tip: "Số thứ tự luôn dùng 二 (èr), không dùng 两 (liǎng)" },
      { disp: "Thứ 3", tag: "Đứng ba", word: "第三", py: "dì sān", tip: "第 (dì) + 三 (sān)" },
      { disp: "Thứ 21", tag: "Số lớn", word: "第二十一", py: "dì èrshíyī", tip: "第 (dì) + 二十一 (èrshíyī)" }
    ]
  },
  measure: {
    ruleEn: "💡 <strong>Đo lường:</strong> Số + đơn vị (<code>km</code> kilometers, <code>kg</code> kilograms, <code>m</code> meters, <code>cm</code> centimeters, <code>L</code> liters). <strong>Phép tính:</strong> <code>+</code> plus, <code>−</code> minus, <code>×</code> times, <code>÷</code> divided by, <code>=</code> equals.",
    ruleZh: "💡 <strong>Đo lường:</strong> <code>公里 (gōnglǐ)</code> = km, <code>公斤 (gōngjīn)</code> = kg, <code>米 (mǐ)</code> = m, <code>厘米 (límǐ)</code> = cm, <code>升 (shēng)</code> = lít (số 2 dùng <code>两 liǎng</code>). <strong>Phép tính:</strong> <code>加 (jiā)</code> +, <code>减 (jiǎn)</code> −, <code>乘 (chéng)</code> ×, <code>除以 (chúyǐ)</code> ÷, <code>等于 (děngyú)</code> =.",
    itemsEn: [
      { disp: "2 km", tag: "Đo: km", word: "two kilometers", tip: "kilometer = kilômét (số nhiều thêm s)" },
      { disp: "75 kg", tag: "Đo: kg", word: "seventy-five kilograms", tip: "kilogram = kilôgam" },
      { disp: "10 m", tag: "Đo: m", word: "ten meters", tip: "meter = mét" },
      { disp: "170 cm", tag: "Đo: cm", word: "one hundred seventy centimeters", tip: "centimeter = xentimét" },
      { disp: "1.5 L", tag: "Đo: Lít", word: "one point five liters", tip: "liter = lít" },
      { disp: "12 + 8 = 20", tag: "Phép cộng (+)", word: "twelve plus eight equals twenty", tip: "plus = cộng (+); equals = bằng (=)" },
      { disp: "25 − 7 = 18", tag: "Phép trừ (−)", word: "twenty-five minus seven equals eighteen", tip: "minus = trừ (−); equals = bằng (=)" },
      { disp: "6 × 7 = 42", tag: "Phép nhân (×)", word: "six times seven equals forty-two", tip: "times = nhân (×); equals = bằng (=)" },
      { disp: "36 ÷ 4 = 9", tag: "Phép chia (÷)", word: "thirty-six divided by four equals nine", tip: "divided by = chia (÷); equals = bằng (=)" }
    ],
    itemsZh: [
      { disp: "2 km", tag: "Đo: km", word: "两公里", py: "liǎng gōnglǐ", tip: "公里 (gōnglǐ) = km; trước đơn vị dùng 两 (liǎng)" },
      { disp: "75 kg", tag: "Đo: kg", word: "七十五公斤", py: "qīshíwǔ gōngjīn", tip: "公斤 (gōngjīn) = kg" },
      { disp: "10 m", tag: "Đo: m", word: "十米", py: "shí mǐ", tip: "米 (mǐ) = mét" },
      { disp: "170 cm", tag: "Đo: cm", word: "一百七十厘米", py: "yìbǎi qīshí límǐ", tip: "厘米 (límǐ) = cm" },
      { disp: "1.5 L", tag: "Đo: Lít", word: "一点五升", py: "yī diǎn wǔ shēng", tip: "升 (shēng) = lít" },
      { disp: "12 + 8 = 20", tag: "Phép cộng (+)", word: "十二加八等于二十", py: "shí'èr jiā bā děngyú èrshí", tip: "加 (jiā) = cộng; 等于 (děngyú) = bằng" },
      { disp: "25 − 7 = 18", tag: "Phép trừ (−)", word: "二十五减七等于十八", py: "èrshíwǔ jiǎn qī děngyú shíbā", tip: "减 (jiǎn) = trừ; 等于 (děngyú) = bằng" },
      { disp: "6 × 7 = 42", tag: "Phép nhân (×)", word: "六乘七等于四十二", py: "liù chéng qī děngyú sìshí'èr", tip: "乘 (chéng) = nhân; 等于 (děngyú) = bằng" },
      { disp: "36 ÷ 4 = 9", tag: "Phép chia (÷)", word: "三十六除以四等于九", py: "sānshíliù chúyǐ sì děngyú jiǔ", tip: "除以 (chúyǐ) = chia; 等于 (děngyú) = bằng" }
    ]
  },
  date: {
    ruleEn: "💡 <strong>Ngày tháng năm Tiếng Anh (Mỹ):</strong> Đọc <strong>Tháng + Ngày (số thứ tự) + Năm</strong>. VD: <code>15/08/2026</code> → <em>August fifteenth, twenty twenty-six</em>.",
    ruleZh: "💡 <strong>Ngày tháng năm Tiếng Trung (TỪ LỚN ĐẾN NHỎ):</strong> <strong><code>Năm + 年 (nián) + Tháng + 月 (yuè) + Ngày + 号 (hào)</code></strong> (văn viết dùng <code>日 rì</code>).",
    itemsEn: [
      { disp: "15/08/2026", tag: "Ngày đầy đủ", word: "August fifteenth, twenty twenty-six", tip: "Tháng (August) → Ngày thứ tự (15th) → Năm" },
      { disp: "01/01/2000", tag: "Đầu năm", word: "January first, two thousand", tip: "Ngày mùng 1 đọc là first" },
      { disp: "20/11", tag: "Ngày & Tháng", word: "November twentieth", tip: "Tháng 11 (November) + ngày 20 (twentieth)" },
      { disp: "02/09/1945", tag: "Mốc lịch sử", word: "September second, nineteen forty-five", tip: "Ngày mùng 2 đọc là second" }
    ],
    itemsZh: [
      { disp: "15/08/2026", tag: "Ngày đầy đủ", word: "二零二六年八月十五号", py: "èr líng èr liù nián bā yuè shíwǔ hào", tip: "Thứ tự ngược với Việt: Năm (年 nián) → Tháng (月 yuè) → Ngày (号 hào)" },
      { disp: "01/01/2000", tag: "Đầu năm", word: "二零零零年一月一号", py: "èr líng líng líng nián yī yuè yī hào", tip: "Năm đọc từng chữ số + 年 (nián)" },
      { disp: "20/11", tag: "Ngày & Tháng", word: "十一月二十号", py: "shíyī yuè èrshí hào", tip: "Tháng 11 (十一月 shíyī yuè) trước → Ngày 20 (二十号 èrshí hào) sau" },
      { disp: "02/09/1945", tag: "Mốc lịch sử", word: "一九四五年九月二号", py: "yī jiǔ sì wǔ nián jiǔ yuè èr hào", tip: "Ngày mùng 2 dùng 二号 (èr hào), không dùng 两 (liǎng)" }
    ]
  },
  pow_roman: {
    ruleEn: "💡 <strong>Lũy thừa:</strong> mũ 2 là <code>squared</code>, mũ 3 là <code>cubed</code>, mũ n là <code>to the n-th power</code>. <strong>Căn bậc 2:</strong> <code>square root of...</code>. <strong>La Mã:</strong> đọc như số đếm bình thường.",
    ruleZh: "💡 <strong>Lũy thừa:</strong> mũ 2 là <code>的平方 (de píngfāng)</code>, mũ 3 là <code>的立方 (de lìfāng)</code>, mũ n là <code>的n次方 (de n cìfāng)</code>. <strong>Căn bậc 2:</strong> <code>根号 (gēnhào)</code>.",
    itemsEn: [
      { disp: "5²", tag: "Bình phương", word: "five squared", tip: "Mũ 2 đọc là squared" },
      { disp: "2³", tag: "Lập phương", word: "two cubed", tip: "Mũ 3 đọc là cubed" },
      { disp: "√9", tag: "Căn bậc hai", word: "square root of nine", tip: "Căn bậc 2 = square root of" },
      { disp: "XIV", tag: "Số La Mã (14)", word: "fourteen", tip: "X (10) + IV (4) = 14" }
    ],
    itemsZh: [
      { disp: "5²", tag: "Bình phương", word: "五的平方", py: "wǔ de píngfāng", tip: "平方 (píngfāng) = bình phương" },
      { disp: "2³", tag: "Lập phương", word: "二的立方", py: "èr de lìfāng", tip: "立方 (lìfāng) = lập phương" },
      { disp: "√9", tag: "Căn bậc hai", word: "根号九", py: "gēnhào jiǔ", tip: "根号 (gēnhào) = dấu căn" },
      { disp: "XIV", tag: "Số La Mã (14)", word: "十四", py: "shísì", tip: "Đọc theo giá trị số (14)" }
    ]
  },
  ratio_times: {
    ruleEn: "💡 <strong>Tỉ số (3:1):</strong> Dùng <code>to</code> (<em>three to one</em>). <strong>Số lần:</strong> 1 lần = <code>once</code>, 2 lần = <code>twice</code>, từ 3 lần trở lên = <code>số + times</code>.",
    ruleZh: "💡 <strong>Tỉ số (3:1):</strong> Dùng <code>比 (bǐ)</code> (<em>三比一</em>). <strong>Số lần:</strong> Dùng <code>次 (cì)</code> — lưu ý 2 lần là <code>两次 (liǎng cì)</code>!",
    itemsEn: [
      { disp: "3:1", tag: "Tỉ số / Tỉ lệ", word: "three to one", tip: "Dấu : đọc là to" },
      { disp: "1 lần", tag: "Một lần", word: "once", tip: "Ngoại lệ: không dùng one time" },
      { disp: "2 lần", tag: "Hai lần", word: "twice", tip: "Ngoại lệ: hay dùng twice" },
      { disp: "5 lần", tag: "Nhiều lần", word: "five times", tip: "Từ 3 trở lên: số + times" }
    ],
    itemsZh: [
      { disp: "3:1", tag: "Tỉ số / Tỉ lệ", word: "三比一", py: "sān bǐ yī", tip: "比 (bǐ) = tỉ số / so với" },
      { disp: "1 lần", tag: "Một lần", word: "一次", py: "yí cì", tip: "Biến điệu: 一 trước thanh 4 (cì) đọc yí" },
      { disp: "2 lần", tag: "Hai lần", word: "两次", py: "liǎng cì", tip: "Trước 次 phải dùng 两 (liǎng)!" },
      { disp: "5 lần", tag: "Nhiều lần", word: "五次", py: "wǔ cì", tip: "Số + 次 (cì)" }
    ]
  },
  discount_approx: {
    ruleEn: "💡 <strong>Giảm giá:</strong> <code>20% off</code> = giảm 20% (trả 80%). <strong>Ước lượng:</strong> <code>10–15</code> (ten to fifteen), <code>about</code> (khoảng), <code>over</code> (hơn), <code>under</code> (dưới).",
    ruleZh: "💡 <strong>Giảm giá ĐỌC NGƯỢC:</strong> <code>打八折 (dǎ bā zhé)</code> = trả 80% → <strong>GIẢM 20%</strong>! <strong>Ước lượng:</strong> <code>到 (dào)</code> = đến, <code>左右 (zuǒyòu)</code> = khoảng, <code>多 (duō)</code> = hơn, <code>不到 (búdào)</code> = chưa tới.",
    itemsEn: [
      { disp: "Giảm 20%", tag: "Giảm giá", word: "twenty percent off", tip: "Trả 80% giá gốc" },
      { disp: "Giảm 50%", tag: "Giảm một nửa", word: "fifty percent off", tip: "Hoặc half price (nửa giá)" },
      { disp: "10–15", tag: "Khoảng số", word: "ten to fifteen", tip: "Dùng to để nối khoảng" },
      { disp: "≈ 20", tag: "Khoảng chừng", word: "about twenty", tip: "about / around = khoảng chừng" },
      { disp: "100+", tag: "Hơn 100", word: "over one hundred", tip: "over / more than = hơn" }
    ],
    itemsZh: [
      { disp: "Giảm 20%", tag: "Bẫy giảm giá!", word: "打八折", py: "dǎ bā zhé", tip: "Trả 8 phần (80%) → giảm 20% (không phải giảm 80%!)" },
      { disp: "Giảm 25%", tag: "Giảm lẻ", word: "打七五折", py: "dǎ qī wǔ zhé", tip: "Trả 75% → giảm 25%" },
      { disp: "Giảm 50%", tag: "Giảm nửa giá", word: "打五折", py: "dǎ wǔ zhé", tip: "Trả 50% → giảm 50%" },
      { disp: "10–15", tag: "Khoảng số", word: "十到十五", py: "shí dào shíwǔ", tip: "到 (dào) = đến" },
      { disp: "≈ 20", tag: "Khoảng chừng", word: "二十左右", py: "èrshí zuǒyòu", tip: "左右 (zuǒyòu) đặt SAU số = khoảng" },
      { disp: "100+", tag: "Hơn 100", word: "一百多", py: "yìbǎi duō", tip: "多 (duō) đặt SAU số = hơn" }
    ]
  },
  room_floor: {
    ruleEn: "💡 <strong>Số tầng:</strong> Dùng số thứ tự + <code>floor</code> (<em>third floor</em>). <strong>Số phòng / Xe buýt:</strong> Đọc từng chữ số, số <code>0</code> đọc là <code>oh</code>.",
    ruleZh: "💡 <strong>Số tầng:</strong> Số + <code>楼 (lóu)</code> (tầng 2 dùng <code>二楼 èr lóu</code>). <strong>Số phòng (<code>室 shì</code>) &amp; Xe buýt (<code>路 lù</code>):</strong> Đọc từng chữ số, số <code>1</code> đọc là <code>幺 (yāo)</code>!",
    itemsEn: [
      { disp: "Tầng 3", tag: "Số tầng", word: "third floor", tip: "Số thứ tự (third) + floor" },
      { disp: "Tầng 12", tag: "Số tầng", word: "twelfth floor", tip: "Lưu ý cách viết twelfth" },
      { disp: "Phòng 402", tag: "Số phòng", word: "room four oh two", tip: "Số 0 đọc là oh" },
      { disp: "Xe buýt 108", tag: "Tuyến xe", word: "bus one oh eight", tip: "Đọc từng chữ số" }
    ],
    itemsZh: [
      { disp: "Tầng 2", tag: "Số tầng", word: "二楼", py: "èr lóu", tip: "Số tầng dùng 二 (èr), không dùng 两 (liǎng)" },
      { disp: "Tầng 3", tag: "Số tầng", word: "三楼", py: "sān lóu", tip: "楼 (lóu) = tầng / lầu" },
      { disp: "Phòng 201", tag: "Số phòng", word: "二零幺室", py: "èr líng yāo shì", tip: "室 (shì) = phòng; số 1 đọc 幺 (yāo)" },
      { disp: "Xe buýt 108", tag: "Tuyến xe", word: "幺零八路", py: "yāo líng bā lù", tip: "路 (lù) = tuyến xe buýt; số 1 đọc 幺 (yāo)" }
    ]
  },
  price: {
    ruleEn: "💡 <strong>Giá tiền Tiếng Anh:</strong> Trong giao tiếp thường đọc nhanh phần nguyên + phần xu lẻ (VD: <code>$3.50</code> → <em>three fifty</em>).",
    ruleZh: "💡 <strong>Giá tiền Tiếng Trung:</strong> Văn nói dùng <code>块 (kuài)</code> thay cho <code>元 (yuán)</code> và thường lược bỏ đơn vị cuối (<code>¥3.50</code> → <code>三块五</code>).",
    itemsEn: [
      { disp: "$3.50", tag: "Giá lẻ", word: "three fifty", tip: "Đọc gọn: phần đô + phần xu" },
      { disp: "$25.80", tag: "Giá phổ biến", word: "twenty-five eighty", tip: "Không cần đọc chữ dollars / cents" },
      { disp: "$2.50", tag: "Hai đô rưỡi", word: "two fifty", tip: "Hoặc two dollars and fifty cents" },
      { disp: "$100.00", tag: "Giá chẵn", word: "one hundred dollars", tip: "Số tròn thì thêm dollars ở cuối" }
    ],
    itemsZh: [
      { disp: "¥3.50", tag: "Giá lẻ", word: "三块五", py: "sān kuài wǔ", tip: "3 tệ 5 hào (lược bỏ chữ 毛 máo ở cuối)" },
      { disp: "¥25.80", tag: "Giá phổ biến", word: "二十五块八", py: "èrshíwǔ kuài bā", tip: "25 tệ 8 hào (块 kuài = tệ)" },
      { disp: "¥2.50", tag: "Lưu ý số 2", word: "两块五", py: "liǎng kuài wǔ", tip: "Trước 块 (kuài) phải dùng 两 (liǎng)!" },
      { disp: "¥100.00", tag: "Giá chẵn", word: "一百块", py: "yìbǎi kuài", tip: "Số tròn chỉ cần thêm 块 (kuài)" }
    ]
  },
  phone: {
    ruleEn: "💡 <strong>Số điện thoại Tiếng Anh:</strong> Đọc từng chữ số; số <code>0</code> thường đọc là <strong><code>oh</code></strong> thay vì <em>zero</em>.",
    ruleZh: "💡 <strong>Số điện thoại / Số phòng Tiếng Trung:</strong> Đọc từng chữ số, đặc biệt số <strong><code>1</code> đọc là <code>幺 (yāo)</code></strong> để không bị nhầm với <code>七 (qī - 7)</code>!",
    itemsEn: [
      { disp: "138 019", tag: "Có số 0", word: "one three eight oh one nine", tip: "Số 0 đọc nhanh là oh" },
      { disp: "911", tag: "Khẩn cấp", word: "nine one one", tip: "Đọc tách từng chữ số" },
      { disp: "090 502", tag: "Nhiều số 0", word: "oh nine oh five oh two", tip: "Mỗi số 0 đều đọc là oh" }
    ],
    itemsZh: [
      { disp: "138 019", tag: "Có số 1 & 0", word: "幺三八 零幺九", py: "yāo sān bā líng yāo jiǔ", tip: "Số 1 đổi thành 幺 (yāo)" },
      { disp: "110", tag: "Cảnh sát (TQ)", word: "幺幺零", py: "yāo yāo líng", tip: "Đọc từng số, không đọc một trăm mười!" },
      { disp: "171 502", tag: "Bẫy 1 và 7", word: "幺七幺 五零二", py: "yāo qī yāo wǔ líng èr", tip: "Phân biệt rõ 幺 (1) và 七 (7)" }
    ]
  },
  year_time: {
    ruleEn: "💡 <strong>Năm:</strong> Tách làm đôi (<code>1999</code> → <em>nineteen ninety-nine</em>). <strong>Giờ:</strong> <code>:15 = quarter past</code>, <code>:30 = half past</code>, <code>:45 = quarter to</code>.",
    ruleZh: "💡 <strong>Năm:</strong> Đọc từng chữ số + <code>年 (nián)</code>. <strong>Giờ:</strong> <code>点 (diǎn)</code> = giờ, <code>一刻 (yí kè)</code> = 15 phút, <code>半 (bàn)</code> = 30 phút. Riêng 2 giờ là <code>两点 (liǎng diǎn)</code>.",
    itemsEn: [
      { disp: "1999", tag: "Năm", word: "nineteen ninety-nine", tip: "Tách làm 2 cặp: 19 + 99" },
      { disp: "2026", tag: "Năm hiện tại", word: "twenty twenty-six", tip: "Tách làm 2 cặp: 20 + 26" },
      { disp: "3:15", tag: "Giờ (15 phút)", word: "quarter past three", tip: "quarter past = hơn 15 phút" },
      { disp: "2:30", tag: "Giờ rưỡi", word: "half past two", tip: "half past = rưỡi (30 phút)" }
    ],
    itemsZh: [
      { disp: "1999", tag: "Năm", word: "一九九九年", py: "yī jiǔ jiǔ jiǔ nián", tip: "Đọc từng chữ số + 年 (nián)" },
      { disp: "2026", tag: "Năm hiện tại", word: "二零二六年", py: "èr líng èr liù nián", tip: "Đọc từng chữ số + 年" },
      { disp: "3:15", tag: "Giờ (15 phút)", word: "三点一刻", py: "sān diǎn yí kè", tip: "一刻 (yí kè) = 1 khắc (15 phút)" },
      { disp: "2:30", tag: "Giờ rưỡi", word: "两点半", py: "liǎng diǎn bàn", tip: "2 giờ phải dùng 两点 (không dùng 二点)!" }
    ]
  },
  traps: {
    ruleEn: "💡 <strong>Bẫy kinh điển Tiếng Anh:</strong> <code>-teen</code> (nhấn âm cuối, kéo dài: <em>four-TEEN</em>) vs <code>-ty</code> (nhấn âm đầu, ngắn: <em>FOR-ty</em>).",
    ruleZh: "💡 <strong>Bẫy kinh điển Tiếng Trung:</strong> Thanh điệu <code>四 (sì - 4)</code> vs <code>十 (shí - 10)</code>; phân biệt <code>二 (èr - đếm)</code> vs <code>两 (liǎng - lượng từ / 2.000 / 20.000)</code>.",
    itemsEn: [
      { disp: "14 vs 40", tag: "Bẫy 14 / 40", word: "fourteen — forty", tip: "forty viết không có chữ u!" },
      { disp: "13 vs 30", tag: "Bẫy 13 / 30", word: "thirteen — thirty", tip: "Nghe kỹ trọng âm âm tiết cuối vs đầu" },
      { disp: "15 vs 50", tag: "Bẫy 15 / 50", word: "fifteen — fifty", tip: "Dùng fif- (không phải five-)" },
      { disp: "19 vs 90", tag: "Bẫy 19 / 90", word: "nineteen — ninety", tip: "Phân biệt đuôi -teen kéo dài và -ty ngắn" }
    ],
    itemsZh: [
      { disp: "14 vs 40", tag: "Bẫy 14 / 40", word: "十四 — 四十", py: "shísì — sìshí", tip: "Chú ý thanh 2 (shí) và thanh 4 (sì)" },
      { disp: "4 vs 10", tag: "Bẫy thanh điệu", word: "四 — 十", py: "sì — shí", tip: "Hai âm cực dễ nhầm khi nghe nhanh" },
      { disp: "2.000", tag: "Bẫy 二 (èr) vs 两 (liǎng)", word: "两千", py: "liǎngqiān", tip: "Người bản xứ nói 两千 (liǎngqiān) thay vì 二千 (èrqiān)" },
      { disp: "250.000", tag: "Bẫy hàng 万 (wàn)", word: "二十五万", py: "èrshíwǔ wàn", tip: "25 vạn = 250.000 (không phải 25.000!)" }
    ]
  }
};

function renderExtendedLearnTab() {
  const data = EXT_CONTENT[state.extTab];
  if (!data) return;
  const isEn = state.lang === "en";

  document.getElementById("extRuleBanner").innerHTML = isEn ? data.ruleEn : data.ruleZh;
  const grid = document.getElementById("extCardsGrid");
  grid.innerHTML = "";

  const list = isEn ? data.itemsEn : data.itemsZh;
  list.forEach((it) => {
    const card = document.createElement("button");
    card.type = "button";
    card.className = "example-card";

    const wordHtml = isEn
      ? `<div class="example-word">${it.word}</div>`
      : `<div class="example-word zh-font">${it.word}</div>
         <div class="core-pinyin">${it.py}</div>`;

    card.innerHTML = `
      <div class="example-top">
        <span class="example-num">${it.disp}</span>
        <span class="example-tag">${it.tag} 🔊</span>
      </div>
      ${wordHtml}
      <div class="example-breakdown">💡 ${it.tip}</div>
    `;
    card.addEventListener("click", () => speakText(it.word));
    grid.appendChild(card);
  });
}

function updateQuickTry() {
  const raw = document.getElementById("quickTryInput").value;
  const parsed = NE.parseAnyInput(raw);
  const out = document.getElementById("quickTryOutput");

  if (!parsed) {
    out.innerHTML = `<span class="muted">Hãy nhập số hợp lệ — VD: <code>743</code>, <code>-15</code>, <code>3.14</code>, <code>3/4</code>, <code>25%</code>, <code>-5C</code></span>`;
    return;
  }

  const isEn = state.lang === "en";
  if (isEn) {
    out.innerHTML = `
      <div>
        <span class="example-tag" style="margin-right:6px">${parsed.note}</span>
        <strong style="color:var(--kien-red);margin-right:8px">${parsed.display}</strong>
        <span style="font-weight:800">${parsed.en}</span>
      </div>
      <button type="button" class="outline-btn" id="btnQuickSpeak">🔊 Nghe</button>
    `;
  } else {
    out.innerHTML = `
      <div>
        <span class="example-tag" style="margin-right:6px">${parsed.note}</span>
        <strong style="color:var(--kien-red);margin-right:8px">${parsed.display}</strong>
        <span class="zh-font" style="font-weight:800;font-size:1.2rem;margin-right:8px">${parsed.zhHanzi}</span>
        <span style="color:var(--kien-blue);font-weight:700">${parsed.zhPinyin}</span>
      </div>
      <button type="button" class="outline-btn" id="btnQuickSpeak">🔊 Nghe</button>
    `;
  }
  document.getElementById("btnQuickSpeak").addEventListener("click", () => {
    speakText(isEn ? parsed.en : parsed.zhHanzi);
  });
}

function stopCorePlayback() {
  if (state.corePlayTimer) {
    clearInterval(state.corePlayTimer);
    state.corePlayTimer = null;
    const btn = document.getElementById("btnPlayCore10");
    if (btn) btn.textContent = "▶ Đọc lần lượt 1 → 10";
  }
  document.querySelectorAll(".core-card.speaking").forEach((c) => c.classList.remove("speaking"));
}

function toggleCorePlayback() {
  if (state.corePlayTimer) {
    stopCorePlayback();
    return;
  }
  const btn = document.getElementById("btnPlayCore10");
  btn.textContent = "⏹ Dừng đọc";
  let cur = 1;
  const playOne = (num) => {
    document.querySelectorAll(".core-card.speaking").forEach((c) => c.classList.remove("speaking"));
    const el = document.querySelector(`#coreGrid0to10 .core-card[data-num="${num}"]`);
    if (el) el.classList.add("speaking");
    speakNumber(num);
  };
  playOne(cur);
  state.corePlayTimer = setInterval(() => {
    cur += 1;
    if (cur > 10) {
      stopCorePlayback();
      return;
    }
    playOne(cur);
  }, 1150);
}

/* =========================================================
   VIEW 2: GAME LIFECYCLE & 6 MODES
   ========================================================= */
function updateHud() {
  const g = state.game;
  document.getElementById("hudHearts").textContent =
    "❤️".repeat(Math.max(0, g.hearts)) + "🤍".repeat(Math.max(0, 3 - g.hearts));

  if (g.totalTime === 0) {
    document.getElementById("hudTime").textContent = "♾️ Tự do";
    document.getElementById("timerFill").style.width = "100%";
  } else {
    document.getElementById("hudTime").textContent = formatTime(g.timeLeft);
    document.getElementById("timerFill").style.width = `${(Math.max(0, g.timeLeft) / g.totalTime) * 100}%`;
  }

  const mult = g.combo >= 8 ? 5 : g.combo >= 5 ? 3 : g.combo >= 3 ? 2 : 1;
  document.getElementById("hudCombo").textContent = `🔥 x${mult} (${g.combo})`;
  document.getElementById("hudScore").textContent = g.score;
}

function applyCustomRange(activateCheckbox = true) {
  let minVal = Math.floor(Number(document.getElementById("customMinInput").value) || 0);
  let maxVal = Math.floor(Number(document.getElementById("customMaxInput").value) || 100);

  minVal = Math.max(0, Math.min(NE.MAX_SUPPORTED - 10, minVal));
  maxVal = Math.max(0, Math.min(NE.MAX_SUPPORTED, maxVal));
  if (maxVal < minVal) [minVal, maxVal] = [maxVal, minVal];
  if (maxVal - minVal < 5) maxVal = Math.min(NE.MAX_SUPPORTED, minVal + 5);

  document.getElementById("customMinInput").value = minVal;
  document.getElementById("customMaxInput").value = maxVal;

  state.topic = "integer";
  state.rangeMin = minVal;
  state.rangeMax = maxVal;
  state.rangeKey = `custom_${minVal}_${maxVal}`;
  state.topicLabel = `${NE.formatNum(minVal)} – ${NE.formatNum(maxVal)}`;
  state.isCustomRange = true;

  if (activateCheckbox) document.getElementById("useCustomRange").checked = true;
  document.getElementById("customRangeBox").classList.add("active");
  document.querySelectorAll(".level-btn").forEach((b) => b.classList.remove("active"));
  document.getElementById("customRangeStatus").textContent = `✓ Đang dùng khoảng tự chọn: ${state.topicLabel}`;
  updateTopScores();
}

function startGame() {
  if (state.topic === "integer" && document.getElementById("useCustomRange").checked) {
    applyCustomRange(true);
  }
  if (state.game.timerId) clearInterval(state.game.timerId);

  state.game = {
    active: true,
    timeLeft: state.selectedDuration,
    totalTime: state.selectedDuration,
    timerId: null,
    hearts: 3,
    score: 0,
    combo: 0,
    maxCombo: 0,
    correct: 0,
    total: 0,
    questionStartMs: performance.now(),
    reactionSumMs: 0,
    currentAnswer: null,
    currentOptions: [],
    tfIsTrue: true,
    tfShown: null,
    cmpLeft: null,
    cmpRight: null,
    locked: false
  };

  document.getElementById("gameLobby").hidden = true;
  document.getElementById("gameResult").hidden = true;
  document.getElementById("gamePlay").hidden = false;
  window.scrollTo({ top: 0, behavior: "smooth" });

  const m = state.selectedMode;
  document.getElementById("arenaChoices").hidden = !(m === "speed" || m === "listen");
  document.getElementById("arenaDictation").hidden = m !== "dictation";
  document.getElementById("arenaBubbles").hidden = m !== "bubble";
  document.getElementById("arenaTrueFalse").hidden = m !== "truefalse";
  document.getElementById("arenaCompare").hidden = m !== "compare";

  updateHud();
  nextRound();

  if (state.selectedDuration > 0) {
    state.game.timerId = setInterval(() => {
      state.game.timeLeft -= 1;
      updateHud();
      if (state.game.timeLeft <= 0) {
        finishGame("⏰ Hết giờ rồi!");
      }
    }, 1000);
  }
}

function stopGameToLobby() {
  if (state.game.timerId) clearInterval(state.game.timerId);
  state.game.active = false;
  window.speechSynthesis?.cancel();

  document.getElementById("gamePlay").hidden = true;
  document.getElementById("gameResult").hidden = true;
  document.getElementById("gameLobby").hidden = false;
  updateTopScores();
}

function finishGame(reasonTitle) {
  if (state.game.timerId) clearInterval(state.game.timerId);
  state.game.active = false;
  playSfx("finish");

  const g = state.game;
  const key = getRecordKey();
  const prevBest = state.highScores[key] || 0;
  const isNewRecord = g.score > prevBest && g.score > 0;
  if (isNewRecord) {
    state.highScores[key] = g.score;
    localStorage.setItem("kien_highscores", JSON.stringify(state.highScores));
  }
  try {
    const now = Date.now();
    const dn = JSON.parse(localStorage.getItem("kht_da_nop") || "{}");
    dn["kien-hoc-dem-so/"] = now;
    localStorage.setItem("kht_da_nop", JSON.stringify(dn));
    const dm = JSON.parse(localStorage.getItem("kht_da_mo") || "{}");
    dm["/kien-hoc-hanyu/khoa/kien-hoc-dem-so/"] = now;
    localStorage.setItem("kht_da_mo", JSON.stringify(dm));
  } catch (e) {}
  updateTopScores();

  const acc = g.total > 0 ? Math.round((g.correct / g.total) * 100) : 0;
  const avgSec = g.correct > 0 ? (g.reactionSumMs / g.correct / 1000).toFixed(1) : "0.0";
  const stars = g.score >= 220 ? "⭐⭐⭐" : g.score >= 100 ? "⭐⭐" : "⭐";

  document.getElementById("resultStars").textContent = stars;
  document.getElementById("resultTitle").textContent = reasonTitle || "Hoàn thành!";
  document.getElementById("resultSub").textContent =
    acc >= 85 ? "Phản xạ cực kỳ sắc bén! Thử đổi sang chủ đề khó hơn nhé." : "Làm tốt lắm! Chơi thêm ván nữa để phá kỷ lục nào.";
  document.getElementById("newRecordBadge").hidden = !isNewRecord;

  document.getElementById("resScore").textContent = g.score;
  document.getElementById("resCorrect").textContent = `${g.correct}/${g.total} (${acc}%)`;
  document.getElementById("resCombo").textContent = `🔥 ${g.maxCombo}`;
  document.getElementById("resSpeed").textContent = `${avgSec}s`;

  document.getElementById("gamePlay").hidden = true;
  document.getElementById("gameResult").hidden = false;
}

function awardPoints(elapsedMs, basePts = 10, fastMs = 2500) {
  const g = state.game;
  g.correct += 1;
  g.combo += 1;
  g.maxCombo = Math.max(g.maxCombo, g.combo);
  g.reactionSumMs += elapsedMs;

  const mult = g.combo >= 8 ? 5 : g.combo >= 5 ? 3 : g.combo >= 3 ? 2 : 1;
  const speedBonus = elapsedMs < fastMs ? 10 : 0;
  const gained = basePts * mult + speedBonus;
  g.score += gained;
  playSfx(g.combo >= 3 ? "combo" : "ok");
  updateHud();
  return { gained, speedBonus };
}

function nextRound() {
  const g = state.game;
  if (!g.active) return;

  g.locked = false;
  g.questionStartMs = performance.now();

  const m = state.selectedMode;
  const optCount = m === "bubble" ? 6 : 4;
  const q = NE.generateQuestion(state.topic, {
    min: state.rangeMin,
    max: state.rangeMax,
    optionCount: optCount
  });

  g.currentAnswer = q.answer;
  g.currentOptions = q.options;

  if (m === "bubble") renderBubbleRound(q);
  else if (m === "dictation") renderDictationRound(q.answer);
  else if (m === "truefalse") renderTrueFalseRound(q);
  else if (m === "compare") renderCompareRound(q);
  else renderChoiceRound(q);
}

/* ---------- Mode 1 & 2: Speed & Listen (4 Choices) ---------- */
function renderChoiceRound(q) {
  const isEn = state.lang === "en";
  const mode = state.selectedMode;
  const ans = q.answer;

  document.getElementById("arenaFastBonus").textContent = "";
  const tagEl = document.getElementById("arenaModeTag");
  tagEl.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;

  const promptEl = document.getElementById("arenaPrompt");
  const optionsEl = document.getElementById("arenaOptions");
  optionsEl.innerHTML = "";

  const askWordToNum = mode === "listen" || state.topic === "math_ops" || (mode === "speed" && Math.random() < 0.5);

  if (mode === "listen") {
    tagEl.textContent = `🎧 Nghe & Bắt Số • ${state.topicLabel}`;
    promptEl.innerHTML = `
      <p class="muted" style="margin:0">Nghe và chọn ngay đáp án đúng!</p>
      <button id="btnListenAgain" class="listen-big-btn" type="button">🔊 Nghe lại</button>
    `;
    document.getElementById("btnListenAgain").addEventListener("click", () => speakItem(ans));
    setTimeout(() => speakItem(ans), 80);
  } else if (askWordToNum) {
    tagEl.textContent = `⚡ Nhìn chữ → Chọn số • ${state.topicLabel}`;
    if (isEn) {
      const cls = ans.enText.length > 26 ? "prompt-word-en word-long" : "prompt-word-en";
      promptEl.innerHTML = `<div class="${cls}">${ans.enText}</div>`;
    } else {
      const cls = ans.zhHanzi.length > 7 ? "prompt-word-zh word-long" : "prompt-word-zh";
      promptEl.innerHTML = `
        <div class="${cls}">${ans.zhHanzi}</div>
        <div class="prompt-pinyin">${ans.zhPinyin}</div>
      `;
    }
    setTimeout(() => speakItem(ans), 60);
  } else {
    tagEl.textContent = `⚡ Nhìn số → Chọn chữ • ${state.topicLabel}`;
    const cls = ans.display.length > 9 ? "prompt-big-num num-long" : "prompt-big-num";
    promptEl.innerHTML = `<div class="${cls}">${ans.display}</div>`;
  }

  q.options.forEach((opt, idx) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "game-opt-btn";
    btn.dataset.idx = String(idx);

    let inner = `<span class="opt-key-hint">${idx + 1}</span>`;
    if (askWordToNum) {
      const sm = opt.display.length > 9 ? " opt-sm" : "";
      inner += `<span class="game-opt-main${sm}">${opt.display}</span>`;
    } else if (isEn) {
      const sm = opt.enText.length > 18 ? " opt-sm" : "";
      inner += `<span class="game-opt-main${sm}">${opt.enText}</span>`;
    } else {
      const sm = opt.zhHanzi.length > 6 ? " opt-sm" : "";
      inner += `
        <span class="game-opt-main zh-font${sm}">${opt.zhHanzi}</span>
        <span class="game-opt-sub">${opt.zhPinyin}</span>
      `;
    }

    btn.innerHTML = inner;
    btn.addEventListener("click", () => handleChoiceClick(opt, btn));
    optionsEl.appendChild(btn);
  });
}

function handleChoiceClick(selectedOpt, btnEl) {
  const g = state.game;
  if (!g.active || g.locked) return;
  g.locked = true;
  g.total += 1;

  const elapsed = performance.now() - g.questionStartMs;
  if (selectedOpt.key === g.currentAnswer.key) {
    const { gained, speedBonus } = awardPoints(elapsed, 10, 2500);
    btnEl.classList.add("correct");
    document.getElementById("arenaFastBonus").textContent =
      speedBonus > 0 ? `⚡ Siêu nhanh! +${gained}` : `+${gained} điểm`;
    setTimeout(() => nextRound(), 320);
  } else {
    g.combo = 0;
    g.hearts -= 1;
    btnEl.classList.add("wrong");
    playSfx("bad");
    document.querySelectorAll(".game-opt-btn").forEach((b, idx) => {
      if (g.currentOptions[idx]?.key === g.currentAnswer.key) b.classList.add("correct");
    });
    document.getElementById("arenaFastBonus").textContent = `Đáp án đúng: ${g.currentAnswer.display}`;
    updateHud();
    if (g.hearts <= 0) setTimeout(() => finishGame("💔 Hết mạng rồi!"), 650);
    else setTimeout(() => nextRound(), 850);
  }
}

/* ---------- Mode 3: Dictation (Listen & Type) ---------- */
function renderDictationRound(ans) {
  const isEn = state.lang === "en";
  const tagEl = document.getElementById("dictationModeTag");
  tagEl.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;
  tagEl.textContent = `✍️ Nghe & Tự Viết • ${state.topicLabel}`;

  document.getElementById("dictationToast").textContent = "";
  const input = document.getElementById("dictationInput");
  input.value = "";
  input.className = "dictation-input";
  input.disabled = false;
  input.placeholder = ans.inputHint || "Gõ đáp án bạn nghe được...";
  document.getElementById("dictationPreview").textContent = `Gợi ý định dạng: ${ans.inputHint}`;

  const fb = document.getElementById("dictationFeedback");
  fb.textContent = "";
  fb.className = "dictation-feedback";

  setTimeout(() => {
    input.focus();
    speakItem(ans);
  }, 80);
}

function handleDictationSubmit(e) {
  e.preventDefault();
  const g = state.game;
  if (!g.active || g.locked || state.selectedMode !== "dictation") return;

  const input = document.getElementById("dictationInput");
  const raw = input.value.trim();
  if (!raw) {
    input.focus();
    return;
  }

  g.locked = true;
  g.total += 1;
  input.disabled = true;

  const ans = g.currentAnswer;
  const elapsed = performance.now() - g.questionStartMs;
  const fb = document.getElementById("dictationFeedback");
  const isEn = state.lang === "en";

  if (ans.matchInput(raw)) {
    const { gained, speedBonus } = awardPoints(elapsed, 15, 4000);
    input.classList.add("input-ok");
    document.getElementById("dictationToast").textContent =
      speedBonus > 0 ? `⚡ Chính xác siêu tốc! +${gained}` : `+${gained} điểm`;
    fb.className = "dictation-feedback ok";
    fb.textContent = `✓ Chuẩn xác! ${ans.display}`;
    setTimeout(() => nextRound(), 600);
  } else {
    g.combo = 0;
    g.hearts -= 1;
    input.classList.add("input-bad");
    playSfx("bad");
    const wordDesc = isEn ? ans.enText : `${ans.zhHanzi} (${ans.zhPinyin})`;
    fb.className = "dictation-feedback err";
    fb.textContent = `✕ Đáp án đúng: ${ans.display} — ${wordDesc}`;
    updateHud();
    if (g.hearts <= 0) setTimeout(() => finishGame("💔 Hết mạng rồi!"), 1200);
    else setTimeout(() => nextRound(), 1600);
  }
}

/* ---------- Mode 4: Bubble Pop ---------- */
const BUBBLE_COLORS = [
  "linear-gradient(135deg, #ff7043, #e84a27)",
  "linear-gradient(135deg, #2a9df4, #1668a3)",
  "linear-gradient(135deg, #f6b73c, #e58e00)",
  "linear-gradient(135deg, #26c6da, #00838f)",
  "linear-gradient(135deg, #66bb6a, #2e7d32)",
  "linear-gradient(135deg, #ab47bc, #6a1b9a)"
];

function renderBubbleRound(q) {
  const g = state.game;
  const isEn = state.lang === "en";
  const ans = q.answer;

  const targetEl = document.getElementById("bubbleTargetText");
  if (isEn) {
    targetEl.textContent = ans.enText;
  } else {
    targetEl.innerHTML = `<span class="zh-font">${ans.zhHanzi}</span> <span style="font-size:1rem;color:#1668a3">${ans.zhPinyin}</span>`;
  }
  setTimeout(() => speakItem(ans), 60);

  const field = document.getElementById("bubbleField");
  field.innerHTML = "";
  const colors = NE.shuffleArr(BUBBLE_COLORS);

  q.options.forEach((opt, idx) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = opt.display.length >= 7 ? "bubble-btn bubble-long" : "bubble-btn";
    b.style.background = colors[idx % colors.length];
    b.textContent = opt.display;

    b.addEventListener("click", () => {
      if (!g.active || g.locked) return;
      g.total += 1;
      if (opt.key === ans.key) {
        g.locked = true;
        awardPoints(performance.now() - g.questionStartMs, 10, 2500);
        b.classList.add("pop-ok");
        setTimeout(() => nextRound(), 260);
      } else {
        g.combo = 0;
        g.hearts -= 1;
        b.classList.add("pop-bad");
        b.disabled = true;
        playSfx("bad");
        updateHud();
        if (g.hearts <= 0) {
          g.locked = true;
          setTimeout(() => finishGame("💔 Hết mạng rồi!"), 500);
        }
      }
    });
    field.appendChild(b);
  });
}

/* ---------- Mode 5: True / False Blitz ---------- */
function renderTrueFalseRound(q) {
  const g = state.game;
  const isEn = state.lang === "en";
  const ans = q.answer;
  const isTrue = Math.random() < 0.5;
  const wrongPool = q.options.filter((o) => o.key !== ans.key);
  const shown = isTrue || !wrongPool.length ? ans : wrongPool[0];

  g.tfIsTrue = shown.key === ans.key;
  g.tfShown = shown;

  const tagEl = document.getElementById("tfModeTag");
  tagEl.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;
  tagEl.textContent = `✅ Đúng hay Sai • ${state.topicLabel}`;
  document.getElementById("tfToast").textContent = "";
  const fb = document.getElementById("tfFeedback");
  fb.textContent = "";
  fb.className = "dictation-feedback";

  const wordBlock = isEn
    ? `<div class="${ans.enText.length > 22 ? "prompt-word-en word-long" : "prompt-word-en"}">${ans.enText}</div>`
    : `<div>
         <div class="${ans.zhHanzi.length > 7 ? "prompt-word-zh word-long" : "prompt-word-zh"}">${ans.zhHanzi}</div>
         <div class="prompt-pinyin">${ans.zhPinyin}</div>
       </div>`;

  document.getElementById("tfPrompt").innerHTML = `
    <div class="tf-pair">
      ${wordBlock}
      <span class="tf-equals">=</span>
      <span class="tf-shown-num">${shown.display}</span>
    </div>
  `;

  document.getElementById("btnTfTrue").disabled = false;
  document.getElementById("btnTfFalse").disabled = false;
  setTimeout(() => speakItem(ans), 60);
}

function handleTrueFalse(userSaysTrue) {
  const g = state.game;
  if (!g.active || g.locked || state.selectedMode !== "truefalse") return;
  g.locked = true;
  g.total += 1;
  document.getElementById("btnTfTrue").disabled = true;
  document.getElementById("btnTfFalse").disabled = true;

  const elapsed = performance.now() - g.questionStartMs;
  const fb = document.getElementById("tfFeedback");

  if (userSaysTrue === g.tfIsTrue) {
    const { gained, speedBonus } = awardPoints(elapsed, 10, 2000);
    document.getElementById("tfToast").textContent = speedBonus > 0 ? `⚡ Siêu tốc! +${gained}` : `+${gained} điểm`;
    fb.className = "dictation-feedback ok";
    fb.textContent = g.tfIsTrue
      ? `✓ Chính xác! (${g.currentAnswer.display})`
      : `✓ Bắt bẫy chuẩn! Đúng phải là ${g.currentAnswer.display}`;
    setTimeout(() => nextRound(), 450);
  } else {
    g.combo = 0;
    g.hearts -= 1;
    playSfx("bad");
    fb.className = "dictation-feedback err";
    fb.textContent = `✕ Sai rồi! Đáp án thật là ${g.currentAnswer.display}`;
    updateHud();
    if (g.hearts <= 0) setTimeout(() => finishGame("💔 Hết mạng rồi!"), 700);
    else setTimeout(() => nextRound(), 950);
  }
}

/* ---------- Mode 6: Compare Blitz (Which is Bigger?) ---------- */
function renderCompareRound(q) {
  const g = state.game;
  const isEn = state.lang === "en";

  // Pick 2 distinct items with different numericValue
  const left = q.answer;
  let right = q.options.find((o) => o.numericValue !== left.numericValue);
  if (!right) {
    const q2 = NE.generateQuestion(state.topic, { min: state.rangeMin, max: state.rangeMax, optionCount: 4 });
    right = q2.options.find((o) => o.numericValue !== left.numericValue) || q2.answer;
  }

  const pair = Math.random() < 0.5 ? [left, right] : [right, left];
  g.cmpLeft = pair[0];
  g.cmpRight = pair[1];

  const tagEl = document.getElementById("cmpModeTag");
  tagEl.className = `badge ${isEn ? "badge-en" : "badge-zh"}`;
  tagEl.textContent = `⚖️ Số Nào Lớn Hơn? • ${state.topicLabel}`;
  document.getElementById("cmpToast").textContent = "";
  const fb = document.getElementById("cmpFeedback");
  fb.textContent = "";
  fb.className = "dictation-feedback";

  const renderCard = (btnId, item, keyHint) => {
    const btn = document.getElementById(btnId);
    btn.disabled = false;
    btn.className = "cmp-card";
    const wordHtml = isEn
      ? `<div class="${item.enText.length > 20 ? "prompt-word-en word-long" : "prompt-word-en"}">${item.enText}</div>`
      : `<div class="${item.zhHanzi.length > 7 ? "prompt-word-zh word-long" : "prompt-word-zh"}">${item.zhHanzi}</div>
         <div class="prompt-pinyin">${item.zhPinyin}</div>`;
    btn.innerHTML = `
      <span class="opt-key-hint">${keyHint}</span>
      ${wordHtml}
      <div class="cmp-reveal"></div>
    `;
  };

  renderCard("btnCmpLeft", g.cmpLeft, "←");
  renderCard("btnCmpRight", g.cmpRight, "→");
}

function handleCompare(side) {
  const g = state.game;
  if (!g.active || g.locked || state.selectedMode !== "compare") return;
  g.locked = true;
  g.total += 1;

  const leftBtn = document.getElementById("btnCmpLeft");
  const rightBtn = document.getElementById("btnCmpRight");
  leftBtn.disabled = true;
  rightBtn.disabled = true;

  // Reveal actual numbers!
  leftBtn.querySelector(".cmp-reveal").textContent = `= ${g.cmpLeft.display}`;
  rightBtn.querySelector(".cmp-reveal").textContent = `= ${g.cmpRight.display}`;

  const leftIsBigger = g.cmpLeft.numericValue >= g.cmpRight.numericValue;
  const userRight = (side === "left" && leftIsBigger) || (side === "right" && !leftIsBigger);
  const elapsed = performance.now() - g.questionStartMs;
  const fb = document.getElementById("cmpFeedback");

  if (userRight) {
    const { gained, speedBonus } = awardPoints(elapsed, 12, 2800);
    (side === "left" ? leftBtn : rightBtn).classList.add("correct");
    document.getElementById("cmpToast").textContent = speedBonus > 0 ? `⚡ Chuẩn nhanh! +${gained}` : `+${gained} điểm`;
    fb.className = "dictation-feedback ok";
    fb.textContent = `✓ Đúng! ${g.cmpLeft.display} ${leftIsBigger ? ">" : "<"} ${g.cmpRight.display}`;
    setTimeout(() => nextRound(), 650);
  } else {
    g.combo = 0;
    g.hearts -= 1;
    playSfx("bad");
    (side === "left" ? leftBtn : rightBtn).classList.add("wrong");
    (leftIsBigger ? leftBtn : rightBtn).classList.add("correct");
    fb.className = "dictation-feedback err";
    fb.textContent = `✕ Chưa đúng! ${g.cmpLeft.display} ${leftIsBigger ? ">" : "<"} ${g.cmpRight.display}`;
    updateHud();
    if (g.hearts <= 0) setTimeout(() => finishGame("💔 Hết mạng rồi!"), 800);
    else setTimeout(() => nextRound(), 1100);
  }
}

/* =========================================================
   Init & Event Bindings
   ========================================================= */
function init() {
  document.querySelectorAll(".lang-btn").forEach((btn) => {
    btn.addEventListener("click", () => setLanguage(btn.dataset.lang));
  });

  const sfxBtn = document.getElementById("btnSfxToggle");
  sfxBtn.textContent = state.sfxEnabled ? "🔊" : "🔇";
  sfxBtn.addEventListener("click", () => {
    state.sfxEnabled = !state.sfxEnabled;
    localStorage.setItem("kien_sfx", state.sfxEnabled ? "1" : "0");
    sfxBtn.textContent = state.sfxEnabled ? "🔊" : "🔇";
  });

  document.querySelectorAll(".nav-pill").forEach((btn) => {
    btn.addEventListener("click", () => setView(btn.dataset.view));
  });
  document.getElementById("btnGoPlay").addEventListener("click", () => setView("game"));
  document.getElementById("btnGoPlayBottom").addEventListener("click", () => setView("game"));
  document.getElementById("btnPlayCore10").addEventListener("click", toggleCorePlayback);
  document.getElementById("quickTryInput").addEventListener("input", updateQuickTry);

  // Section 5 Extended Learn Tabs
  document.querySelectorAll(".ext-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.extTab = btn.dataset.ext;
      document.querySelectorAll(".ext-tab").forEach((b) => b.classList.toggle("active", b === btn));
      renderExtendedLearnTab();
    });
  });

  // Lobby Topic Group Tabs (Numbers / Math / Life)
  document.querySelectorAll(".tg-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      const grp = btn.dataset.group;
      document.querySelectorAll(".tg-tab").forEach((b) => b.classList.toggle("active", b === btn));
      document.querySelectorAll(".topic-group-panel").forEach((p) => {
        p.classList.toggle("active", p.id === `group-${grp}`);
      });
      // Auto-select first topic in that group
      const firstBtn = document.querySelector(`#group-${grp} .level-btn`);
      if (firstBtn) firstBtn.click();
    });
  });

  // All Topic / Level buttons across the 3 groups
  document.querySelectorAll(".level-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.topic = btn.dataset.topic || "integer";
      state.rangeKey = btn.dataset.key;
      state.topicLabel = btn.dataset.label || btn.dataset.key;
      if (state.topic === "integer") {
        state.rangeMin = Number(btn.dataset.min || 1);
        state.rangeMax = Number(btn.dataset.max || 10);
      }
      state.isCustomRange = false;
      document.getElementById("useCustomRange").checked = false;
      document.getElementById("customRangeBox").classList.remove("active");
      document.getElementById("customRangeStatus").textContent = "";

      document.querySelectorAll(".level-btn").forEach((b) => b.classList.toggle("active", b === btn));
      updateTopScores();
    });
  });

  // Custom range controls
  document.getElementById("useCustomRange").addEventListener("change", (e) => {
    if (e.target.checked) {
      applyCustomRange(true);
    } else {
      document.getElementById("customRangeBox").classList.remove("active");
      document.getElementById("customRangeStatus").textContent = "";
      const first = document.querySelector("#group-numbers .level-btn");
      if (first) first.click();
    }
  });
  document.getElementById("btnApplyCustom").addEventListener("click", () => applyCustomRange(true));

  // Game modes
  document.querySelectorAll(".mode-card").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedMode = btn.dataset.mode;
      document.querySelectorAll(".mode-card").forEach((b) => b.classList.toggle("active", b === btn));
      updateTopScores();
    });
  });

  // Duration presets
  document.querySelectorAll(".dur-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedDuration = Number(btn.dataset.sec);
      document.querySelectorAll(".dur-btn").forEach((b) => b.classList.toggle("active", b === btn));
      document.getElementById("btnStartGame").textContent =
        `🚀 BẮT ĐẦU CHƠI (${getDurationLabel(state.selectedDuration)})`;
      updateTopScores();
    });
  });

  // Dictation controls
  document.getElementById("dictationForm").addEventListener("submit", handleDictationSubmit);
  document.getElementById("btnDictSpeak").addEventListener("click", () => {
    if (state.game.currentAnswer) speakItem(state.game.currentAnswer);
  });
  document.getElementById("btnDictSpeakSlow").addEventListener("click", () => {
    if (state.game.currentAnswer) speakItem(state.game.currentAnswer, 0.65);
  });
  document.getElementById("dictationInput").addEventListener("input", (e) => {
    if (state.topic !== "integer" && state.topic !== "traps") return;
    const cleaned = e.target.value.replace(/[\s.,_]/g, "");
    const prevEl = document.getElementById("dictationPreview");
    if (cleaned && /^-?\d+$/.test(cleaned)) {
      prevEl.textContent = `Bạn đang gõ: ${NE.formatNum(Number(cleaned))}`;
    } else if (state.game.currentAnswer) {
      prevEl.textContent = `Gợi ý định dạng: ${state.game.currentAnswer.inputHint}`;
    }
  });

  // True/False & Compare buttons
  document.getElementById("btnTfTrue").addEventListener("click", () => handleTrueFalse(true));
  document.getElementById("btnTfFalse").addEventListener("click", () => handleTrueFalse(false));
  document.getElementById("btnCmpLeft").addEventListener("click", () => handleCompare("left"));
  document.getElementById("btnCmpRight").addEventListener("click", () => handleCompare("right"));

  document.getElementById("btnStartGame").addEventListener("click", startGame);
  document.getElementById("btnExitGame").addEventListener("click", stopGameToLobby);
  document.getElementById("btnBubbleSpeak").addEventListener("click", () => {
    if (state.game.currentAnswer) speakItem(state.game.currentAnswer);
  });
  document.getElementById("btnPlayAgain").addEventListener("click", startGame);
  document.getElementById("btnChangeLevel").addEventListener("click", stopGameToLobby);
  document.getElementById("btnReviewCore").addEventListener("click", () => {
    stopGameToLobby();
    setView("learn");
  });

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (!state.game.active || state.game.locked) return;
    const m = state.selectedMode;
    if ((m === "speed" || m === "listen") && ["1", "2", "3", "4"].includes(e.key)) {
      const btn = document.querySelector(`.game-opt-btn[data-idx="${Number(e.key) - 1}"]`);
      if (btn) btn.click();
    } else if (m === "truefalse") {
      if (e.key === "ArrowLeft") handleTrueFalse(true);
      else if (e.key === "ArrowRight") handleTrueFalse(false);
    } else if (m === "compare") {
      if (e.key === "ArrowLeft") handleCompare("left");
      else if (e.key === "ArrowRight") handleCompare("right");
    }
  });

  setLanguage(state.lang);
}

document.addEventListener("DOMContentLoaded", init);
