/* =========================================================
   Kiến Học Tập — Modular Numbers Engine (English & Chinese)
   Supports:
   - Integers (0 -> 99,999,999,999) with Chinese 一 tone sandhi & 两
   - Math & Measurement: Negative, Degrees/Temp, Decimals, Fractions, Percentages, Ordinals
   - Daily Life & Traps: Prices, Phone Numbers (幺 yāo), Years, Time, Confusing Traps
   ========================================================= */

window.NumberEngine = (function () {
  const MAX_SUPPORTED = 99999999999;

  const EN_ONES = [
    "zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine",
    "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen",
    "seventeen", "eighteen", "nineteen"
  ];
  const EN_TENS = [
    "", "", "twenty", "thirty", "forty", "fifty", "sixty", "seventy", "eighty", "ninety"
  ];
  const EN_ORDINALS_SPECIAL = {
    1: "first", 2: "second", 3: "third", 5: "fifth", 8: "eighth",
    9: "ninth", 12: "twelfth"
  };

  function enUnder1000(n) {
    if (n < 20) return EN_ONES[n];
    if (n < 100) {
      const t = Math.floor(n / 10);
      const o = n % 10;
      return o === 0 ? EN_TENS[t] : `${EN_TENS[t]}-${EN_ONES[o]}`;
    }
    const h = Math.floor(n / 100);
    const rem = n % 100;
    return rem === 0 ? `${EN_ONES[h]} hundred` : `${EN_ONES[h]} hundred ${enUnder1000(rem)}`;
  }

  function numberToEnglish(n) {
    if (n < 0) return `minus ${numberToEnglish(Math.abs(n))}`;
    n = Math.floor(Math.max(0, Math.min(MAX_SUPPORTED, Number(n) || 0)));
    if (n === 0) return "zero";

    const units = [
      { val: 1e9, name: "billion" },
      { val: 1e6, name: "million" },
      { val: 1e3, name: "thousand" }
    ];
    const parts = [];
    let rem = n;
    for (const u of units) {
      if (rem >= u.val) {
        const q = Math.floor(rem / u.val);
        parts.push(`${enUnder1000(q)} ${u.name}`);
        rem = rem % u.val;
      }
    }
    if (rem > 0) parts.push(enUnder1000(rem));
    return parts.join(" ");
  }

  function numberToEnglishOrdinal(n) {
    n = Math.floor(Math.max(1, Number(n) || 1));
    if (EN_ORDINALS_SPECIAL[n]) return EN_ORDINALS_SPECIAL[n];
    if (n < 20) return `${EN_ONES[n]}th`;
    if (n === 100) return "one hundredth";
    if (n < 100) {
      const t = Math.floor(n / 10);
      const o = n % 10;
      if (o === 0) return EN_TENS[t].replace(/y$/, "ieth");
      return `${EN_TENS[t]}-${numberToEnglishOrdinal(o)}`;
    }
    return `${numberToEnglish(n)}th`;
  }

  function ordinalSuffix(n) {
    const mod100 = n % 100;
    if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
    const mod10 = n % 10;
    if (mod10 === 1) return `${n}st`;
    if (mod10 === 2) return `${n}nd`;
    if (mod10 === 3) return `${n}rd`;
    return `${n}th`;
  }

  /* ---------- Chinese Engine with Tone Sandhi for 一 & natural 两 ---------- */
  const ZH_DIGITS = ["零", "一", "二", "三", "四", "五", "六", "七", "八", "九"];
  const ZH_PINYIN = ["líng", "yī", "èr", "sān", "sì", "wǔ", "liù", "qī", "bā", "jiǔ"];

  // Tone sandhi for 一 before a unit:
  // Before 1st/2nd/3rd tone (千 qiān [1], 百 bǎi [3], 十 shí [2]) -> yì
  // Before 4th tone (万 wàn [4], 亿 yì [4]) -> yí
  function zhOnePinyin(nextTone) {
    if (nextTone === 4) return "yí";
    if (nextTone === 1 || nextTone === 2 || nextTone === 3) return "yì";
    return "yī";
  }

  function zhSection(n, isLeading, allowLiang) {
    const h = [];
    const p = [];
    const qian = Math.floor(n / 1000);
    const bai = Math.floor((n % 1000) / 100);
    const shi = Math.floor((n % 100) / 10);
    const ge = n % 10;

    let hasHigher = false;
    let pendingZero = false;

    if (qian > 0) {
      if (qian === 2 && allowLiang && isLeading) {
        h.push("两千");
        p.push("liǎngqiān");
      } else if (qian === 1) {
        h.push("一千");
        p.push(`${zhOnePinyin(1)}qiān`);
      } else {
        h.push(ZH_DIGITS[qian] + "千");
        p.push(ZH_PINYIN[qian] + "qiān");
      }
      hasHigher = true;
    }

    if (bai > 0) {
      if (bai === 1) {
        h.push("一百");
        p.push(`${zhOnePinyin(3)}bǎi`);
      } else {
        h.push(ZH_DIGITS[bai] + "百");
        p.push(ZH_PINYIN[bai] + "bǎi");
      }
      hasHigher = true;
    } else if (hasHigher && (shi > 0 || ge > 0)) {
      pendingZero = true;
    }

    if (shi > 0) {
      if (pendingZero) {
        h.push("零");
        p.push("líng");
        pendingZero = false;
      }
      if (shi === 1 && !hasHigher && isLeading) {
        h.push("十");
        p.push("shí");
      } else if (shi === 1) {
        h.push("一十");
        p.push("yīshí");
      } else {
        h.push(ZH_DIGITS[shi] + "十");
        p.push(ZH_PINYIN[shi] + "shí");
      }
      hasHigher = true;
    } else if (hasHigher && ge > 0) {
      pendingZero = true;
    }

    if (ge > 0) {
      if (pendingZero) {
        h.push("零");
        p.push("líng");
      }
      h.push(ZH_DIGITS[ge]);
      p.push(ZH_PINYIN[ge]);
    }

    return { hanzi: h.join(""), pinyin: p.join(" ") };
  }

  function numberToChinese(n, allowLiang = true) {
    if (n < 0) {
      const pos = numberToChinese(Math.abs(n), allowLiang);
      return { hanzi: "负" + pos.hanzi, pinyin: "fù " + pos.pinyin };
    }
    n = Math.floor(Math.max(0, Math.min(MAX_SUPPORTED, Number(n) || 0)));
    if (n === 0) return { hanzi: "零", pinyin: "líng" };

    const yi = Math.floor(n / 1e8);
    const wan = Math.floor((n % 1e8) / 1e4);
    const ge = n % 1e4;

    const hParts = [];
    const pParts = [];

    if (yi > 0) {
      if (yi === 1) {
        hParts.push("一亿");
        pParts.push(`${zhOnePinyin(4)} yì`);
      } else if (yi === 2 && allowLiang) {
        hParts.push("两亿");
        pParts.push("liǎng yì");
      } else {
        const s = zhSection(yi, true, false);
        hParts.push(s.hanzi + "亿");
        pParts.push(s.pinyin + " yì");
      }
    }

    if (wan > 0) {
      if (yi > 0 && wan < 1000) {
        hParts.push("零");
        pParts.push("líng");
      }
      if (wan === 1 && yi === 0) {
        hParts.push("一万");
        pParts.push(`${zhOnePinyin(4)} wàn`);
      } else if (wan === 2 && yi === 0 && allowLiang) {
        hParts.push("两万");
        pParts.push("liǎng wàn");
      } else {
        const s = zhSection(wan, yi === 0, false);
        hParts.push(s.hanzi + "万");
        pParts.push(s.pinyin + " wàn");
      }
    } else if (yi > 0 && ge > 0) {
      hParts.push("零");
      pParts.push("líng");
    }

    if (ge > 0) {
      if (wan > 0 && ge < 1000) {
        hParts.push("零");
        pParts.push("líng");
      }
      const s = zhSection(ge, yi === 0 && wan === 0, allowLiang && yi === 0 && wan === 0);
      hParts.push(s.hanzi);
      pParts.push(s.pinyin);
    }

    return { hanzi: hParts.join(""), pinyin: pParts.join(" ") };
  }

  /* ---------- Specialized Converters ---------- */
  function formatNum(n) {
    return Number(n).toLocaleString("vi-VN");
  }

  function decimalToWords(numStr) {
    const clean = String(numStr).replace(",", ".");
    const isNeg = clean.startsWith("-");
    const absStr = isNeg ? clean.slice(1) : clean;
    const [intPart, decPart = ""] = absStr.split(".");
    const intVal = Number(intPart) || 0;

    const enInt = numberToEnglish(intVal);
    const enDec = decPart.split("").map((d) => EN_ONES[Number(d)]).join(" ");
    const en = `${isNeg ? "minus " : ""}${enInt} point ${enDec}`;

    const zhInt = numberToChinese(intVal, false);
    const zhDecH = decPart.split("").map((d) => ZH_DIGITS[Number(d)]).join("");
    const zhDecP = decPart.split("").map((d) => ZH_PINYIN[Number(d)]).join(" ");
    const zhHanzi = `${isNeg ? "负" : ""}${zhInt.hanzi}点${zhDecH}`;
    const zhPinyin = `${isNeg ? "fù " : ""}${zhInt.pinyin} diǎn ${zhDecP}`;

    return { en, zhHanzi, zhPinyin };
  }

  function fractionToWords(num, den) {
    // English
    let enDen = "";
    if (den === 2) enDen = num === 1 ? "half" : "halves";
    else if (den === 4) enDen = num === 1 ? "quarter" : "quarters";
    else {
      const ord = numberToEnglishOrdinal(den);
      enDen = num === 1 ? ord : `${ord}s`;
    }
    const en = `${numberToEnglish(num)} ${enDen}`;

    // Chinese: Denominator + 分之 + Numerator
    const zhD = numberToChinese(den, false);
    const zhN = numberToChinese(num, false);
    const zhHanzi = `${zhD.hanzi}分之${zhN.hanzi}`;
    const zhPinyin = `${zhD.pinyin} fēn zhī ${zhN.pinyin}`;

    return { en, zhHanzi, zhPinyin };
  }

  function percentToWords(valStr) {
    const clean = String(valStr).replace(",", ".");
    if (clean.includes(".")) {
      const d = decimalToWords(clean);
      return {
        en: `${d.en} percent`,
        zhHanzi: `百分之${d.zhHanzi}`,
        zhPinyin: `bǎi fēn zhī ${d.zhPinyin}`
      };
    }
    const n = Number(clean);
    const zh = numberToChinese(n, false);
    return {
      en: `${numberToEnglish(n)} percent`,
      zhHanzi: `百分之${zh.hanzi}`,
      zhPinyin: `bǎi fēn zhī ${zh.pinyin}`
    };
  }

  function degreeToWords(val, isTemp) {
    const isNeg = val < 0;
    const absVal = Math.abs(val);
    const isDec = String(absVal).includes(".");
    const unitEn = isTemp ? (absVal === 1 ? "degree Celsius" : "degrees Celsius") : (absVal === 1 ? "degree" : "degrees");

    let en = "";
    let zhHanzi = "";
    let zhPinyin = "";

    if (isDec) {
      const d = decimalToWords(String(absVal));
      en = `${isNeg ? "minus " : ""}${d.en} ${unitEn}`;
      zhHanzi = `${isNeg ? (isTemp ? "零下" : "负") : ""}${d.zhHanzi}度`;
      zhPinyin = `${isNeg ? (isTemp ? "língxià " : "fù ") : ""}${d.zhPinyin} dù`;
    } else {
      en = `${isNeg ? "minus " : ""}${numberToEnglish(absVal)} ${unitEn}`;
      const zh = numberToChinese(absVal, false);
      zhHanzi = `${isNeg ? (isTemp ? "零下" : "负") : ""}${zh.hanzi}度`;
      zhPinyin = `${isNeg ? (isTemp ? "língxià " : "fù ") : ""}${zh.pinyin} dù`;
    }
    return { en, zhHanzi, zhPinyin };
  }

  function yearToWords(year) {
    // English: 1999 -> nineteen ninety-nine, 2005 -> two thousand five, 2026 -> twenty twenty-six
    let en = "";
    if (year >= 2000 && year <= 2009) {
      en = numberToEnglish(year);
    } else {
      const first = Math.floor(year / 100);
      const second = year % 100;
      if (second === 0) en = `${numberToEnglish(first)} hundred`;
      else if (second < 10) en = `${numberToEnglish(first)} oh ${numberToEnglish(second)}`;
      else en = `${numberToEnglish(first)} ${numberToEnglish(second)}`;
    }
    // Chinese: digit by digit + 年
    const digits = String(year).split("").map(Number);
    const zhHanzi = digits.map((d) => ZH_DIGITS[d]).join("") + "年";
    const zhPinyin = digits.map((d) => ZH_PINYIN[d]).join(" ") + " nián";
    return { en, zhHanzi, zhPinyin };
  }

  function timeToWords(h, m) {
    // English
    let en = "";
    const nextH = (h % 12) + 1;
    const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h;
    if (m === 0) en = `${numberToEnglish(h12)} o'clock`;
    else if (m === 15) en = `quarter past ${numberToEnglish(h12)}`;
    else if (m === 30) en = `half past ${numberToEnglish(h12)}`;
    else if (m === 45) en = `quarter to ${numberToEnglish(nextH)}`;
    else if (m < 10) en = `${numberToEnglish(h12)} oh ${numberToEnglish(m)}`;
    else en = `${numberToEnglish(h12)} ${numberToEnglish(m)}`;

    // Chinese
    const zhH = h === 2 ? { hanzi: "两", pinyin: "liǎng" } : numberToChinese(h, false);
    let zhHanzi = "";
    let zhPinyin = "";
    if (m === 0) {
      zhHanzi = `${zhH.hanzi}点`;
      zhPinyin = `${zhH.pinyin} diǎn`;
    } else if (m === 15) {
      zhHanzi = `${zhH.hanzi}点一刻`;
      zhPinyin = `${zhH.pinyin} diǎn yí kè`;
    } else if (m === 30) {
      zhHanzi = `${zhH.hanzi}点半`;
      zhPinyin = `${zhH.pinyin} diǎn bàn`;
    } else if (m < 10) {
      const zm = numberToChinese(m, false);
      zhHanzi = `${zhH.hanzi}点零${zm.hanzi}分`;
      zhPinyin = `${zhH.pinyin} diǎn líng ${zm.pinyin} fēn`;
    } else {
      const zm = numberToChinese(m, false);
      zhHanzi = `${zhH.hanzi}点${zm.hanzi}分`;
      zhPinyin = `${zhH.pinyin} diǎn ${zm.pinyin} fēn`;
    }
    return { en, zhHanzi, zhPinyin };
  }

  function priceToWords(dollars, cents) {
    // English: $3.50 -> three fifty; $12.00 -> twelve dollars
    let en = "";
    if (cents === 0) {
      en = `${numberToEnglish(dollars)} ${dollars === 1 ? "dollar" : "dollars"}`;
    } else {
      const cWord = cents < 10 ? `oh ${numberToEnglish(cents)}` : numberToEnglish(cents);
      en = `${numberToEnglish(dollars)} ${cWord}`;
    }

    // Chinese: ¥3.50 -> 三块五; ¥25.00 -> 二十五块; ¥2.50 -> 两块五
    const zhD = dollars === 2 ? { hanzi: "两", pinyin: "liǎng" } : numberToChinese(dollars, false);
    let zhHanzi = "";
    let zhPinyin = "";
    if (cents === 0) {
      zhHanzi = `${zhD.hanzi}块`;
      zhPinyin = `${zhD.pinyin} kuài`;
    } else if (cents % 10 === 0) {
      const jiao = cents / 10;
      zhHanzi = `${zhD.hanzi}块${ZH_DIGITS[jiao]}`;
      zhPinyin = `${zhD.pinyin} kuài ${ZH_PINYIN[jiao]}`;
    } else {
      const jiao = Math.floor(cents / 10);
      const fen = cents % 10;
      zhHanzi = `${zhD.hanzi}块${ZH_DIGITS[jiao]}毛${ZH_DIGITS[fen]}`;
      zhPinyin = `${zhD.pinyin} kuài ${ZH_PINYIN[jiao]} máo ${ZH_PINYIN[fen]}`;
    }
    return { en, zhHanzi, zhPinyin };
  }

  const EN_MONTHS = [
    "", "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December"
  ];

  function dateToWords(day, month, year) {
    const enMonth = EN_MONTHS[month] || "";
    const enDay = numberToEnglishOrdinal(day);
    const en = year
      ? `${enMonth} ${enDay}, ${yearToWords(year).en}`
      : `${enMonth} ${enDay}`;

    const zhM = numberToChinese(month, false);
    const zhD = numberToChinese(day, false);
    let zhHanzi = `${zhM.hanzi}月${zhD.hanzi}号`;
    let zhPinyin = `${zhM.pinyin} yuè ${zhD.pinyin} hào`;
    if (year) {
      const y = yearToWords(year);
      zhHanzi = `${y.zhHanzi}${zhHanzi}`;
      zhPinyin = `${y.zhPinyin} ${zhPinyin}`;
    }
    return { en, zhHanzi, zhPinyin };
  }

  function powerToWords(base, exp) {
    const enBase = numberToEnglish(base);
    let en = "";
    if (exp === 2) en = `${enBase} squared`;
    else if (exp === 3) en = `${enBase} cubed`;
    else en = `${enBase} to the ${numberToEnglishOrdinal(exp)} power`;

    const zhB = numberToChinese(base, false);
    const zhE = numberToChinese(exp, false);
    let zhHanzi = "";
    let zhPinyin = "";
    if (exp === 2) {
      zhHanzi = `${zhB.hanzi}的平方`;
      zhPinyin = `${zhB.pinyin} de píngfāng`;
    } else if (exp === 3) {
      zhHanzi = `${zhB.hanzi}的立方`;
      zhPinyin = `${zhB.pinyin} de lìfāng`;
    } else {
      zhHanzi = `${zhB.hanzi}的${zhE.hanzi}次方`;
      zhPinyin = `${zhB.pinyin} de ${zhE.pinyin} cìfāng`;
    }
    return { en, zhHanzi, zhPinyin };
  }

  function phoneToWords(digitsStr) {
    const clean = digitsStr.replace(/\D/g, "");
    const digits = clean.split("").map(Number);
    const en = digits.map((d) => (d === 0 ? "oh" : EN_ONES[d])).join(" ");
    const zhHanzi = digits.map((d) => (d === 1 ? "幺" : ZH_DIGITS[d])).join("");
    const zhPinyin = digits.map((d) => (d === 1 ? "yāo" : ZH_PINYIN[d])).join(" ");
    return { en, zhHanzi, zhPinyin };
  }

  /* ---------- Universal Quick Parser (for Quick Try Bar) ---------- */
  function parseAnyInput(raw) {
    const s = String(raw || "").trim();
    if (!s) return null;

    // Ratio e.g. 3:1 (not time like 14:30 if user types small ratio, keep quick parser smart: e.g. 3:1 or 2:0)
    // Power e.g. 5^2 or 2^3
    const powM = s.match(/^(\d{1,2})\s*\^\s*(\d{1,2})$/);
    if (powM) {
      const base = Number(powM[1]);
      const exp = Number(powM[2]);
      const w = powerToWords(base, exp);
      return { display: `${base}^${exp}`, ...w, note: "Lũy thừa" };
    }

    // Ordinal e.g. 1st, 2nd, 21st, 100th
    const ordM = s.match(/^(\d{1,3})(st|nd|rd|th)$/i);
    if (ordM) {
      const val = Math.max(1, Math.min(100, Number(ordM[1])));
      const zh = numberToChinese(val, false);
      return {
        display: ordinalSuffix(val),
        en: numberToEnglishOrdinal(val),
        zhHanzi: `第${zh.hanzi}`,
        zhPinyin: `dì ${zh.pinyin}`,
        note: "Số thứ tự"
      };
    }

    // Full date e.g. 15/08/2026 or 15-08-2026
    const dateFullM = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})$/);
    if (dateFullM) {
      const d = Number(dateFullM[1]);
      const m = Number(dateFullM[2]);
      const y = Number(dateFullM[3]);
      if (d >= 1 && d <= 31 && m >= 1 && m <= 12 && y >= 1000 && y <= 2999) {
        const w = dateToWords(d, m, y);
        const disp = `${String(d).padStart(2, "0")}/${String(m).padStart(2, "0")}/${y}`;
        return { display: disp, ...w, note: "Ngày tháng năm" };
      }
    }

    // Fraction e.g. 3/4
    const fracM = s.match(/^(\d{1,3})\s*\/\s*(\d{1,3})$/);
    if (fracM) {
      const num = Number(fracM[1]);
      const den = Number(fracM[2]);
      if (den > 0) {
        const w = fractionToWords(num, den);
        return { display: `${num}/${den}`, ...w, note: "Phân số" };
      }
    }

    // Temperature e.g. -5C or 37.5°C
    const tempM = s.match(/^(-?\d+(?:[.,]\d+)?)\s*°?\s*[cC]$/);
    if (tempM) {
      const val = Number(tempM[1].replace(",", "."));
      const w = degreeToWords(val, true);
      return { display: `${tempM[1].replace(",", ".")}°C`, ...w, note: "Nhiệt độ (°C)" };
    }

    // Percentage e.g. 25% or 12.5%
    const pctM = s.match(/^(\d+(?:[.,]\d+)?)\s*%$/);
    if (pctM) {
      const w = percentToWords(pctM[1]);
      return { display: `${pctM[1].replace(",", ".")}%`, ...w, note: "Phần trăm" };
    }

    // Decimal e.g. -3.14 or 3,14
    const decM = s.match(/^(-?\d+)[.,](\d{1,4})$/);
    if (decM) {
      const norm = `${decM[1]}.${decM[2]}`;
      const w = decimalToWords(norm);
      return { display: norm, ...w, note: "Số thập phân" };
    }

    // Negative integer e.g. -15
    const negM = s.match(/^-(\d{1,11})$/);
    if (negM) {
      const val = -Number(negM[1]);
      const zh = numberToChinese(val);
      return { display: `-${formatNum(Number(negM[1]))}`, en: numberToEnglish(val), zhHanzi: zh.hanzi, zhPinyin: zh.pinyin, note: "Số âm" };
    }

    // Plain integer
    const intClean = s.replace(/[\s.,_]/g, "");
    if (/^\d+$/.test(intClean)) {
      const val = Math.min(MAX_SUPPORTED, Number(intClean));
      const zh = numberToChinese(val);
      return { display: formatNum(val), en: numberToEnglish(val), zhHanzi: zh.hanzi, zhPinyin: zh.pinyin, note: "Số nguyên" };
    }

    return null;
  }

  /* ---------- Random Helpers & Smart Distractors ---------- */
  function randInt(min, max) {
    return Math.floor(Math.random() * (max - min + 1)) + min;
  }

  function shuffleArr(arr) {
    const a = [...arr];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function pickRandomInRange(min, max) {
    const span = max - min;
    if (span <= 1000) return randInt(min, max);
    if (Math.random() < 0.78) {
      const safeMin = Math.max(1, min);
      const logVal = Math.log10(safeMin) + Math.random() * (Math.log10(max) - Math.log10(safeMin));
      const raw = Math.pow(10, logVal);
      const mag = Math.pow(10, Math.max(0, Math.floor(Math.log10(raw)) - randInt(1, 2)));
      const rounded = Math.round(raw / mag) * mag;
      if (rounded >= min && rounded <= max) return rounded;
    }
    return randInt(min, max);
  }

  function makeIntDistractors(answer, min, max, count) {
    const set = new Set([answer]);
    const candidates = [];
    const addCand = (val) => {
      const v = Math.floor(val);
      if (Number.isFinite(v) && v >= min && v <= max && v !== answer) candidates.push(v);
    };

    const str = String(Math.abs(answer));
    const len = str.length;

    if (answer >= 13 && answer <= 19) {
      addCand((answer - 10) * 10);
      addCand(answer - 10);
    }
    if (answer >= 20 && answer <= 90 && answer % 10 === 0) {
      addCand(10 + answer / 10);
    }

    addCand(answer * 10);
    if (Math.abs(answer) >= 10) addCand(Math.trunc(answer / 10));
    addCand(answer * 100);
    if (Math.abs(answer) >= 100) addCand(Math.trunc(answer / 100));

    if (len >= 2) {
      for (let i = 0; i < len - 1; i++) {
        if (str[i] !== str[i + 1]) {
          const arr = str.split("");
          [arr[i], arr[i + 1]] = [arr[i + 1], arr[i]];
          if (arr[0] !== "0") addCand((answer < 0 ? -1 : 1) * Number(arr.join("")));
        }
      }
      const lead = Number(str[0]);
      const mag = Math.pow(10, len - 1);
      for (let p = 0; p < len - 1; p++) {
        const place = Math.pow(10, p);
        const digitAtP = Math.floor(Math.abs(answer) / place) % 10;
        addCand(answer + place);
        addCand(answer - place);
        if (digitAtP === 0) addCand(answer + (answer < 0 ? -1 : 1) * lead * place);
        else addCand(answer - (answer < 0 ? -1 : 1) * digitAtP * place);
      }
      for (const d of [-2, -1, 1, 2]) {
        const newLead = lead + d;
        if (newLead >= 1 && newLead <= 9) addCand(answer + (answer < 0 ? -1 : 1) * d * mag);
      }
    } else {
      for (const d of [-2, -1, 1, 2, 3, -3]) addCand(answer + d);
    }

    for (const c of shuffleArr(candidates)) {
      if (set.size >= count) break;
      set.add(c);
    }
    let attempts = 0;
    while (set.size < count && attempts < 100) {
      attempts++;
      const step = Math.max(1, Math.pow(10, Math.max(0, len - 2)));
      const cand = answer + randInt(-9, 9) * step;
      if (cand >= min && cand <= max) set.add(cand);
    }
    let fallback = min;
    while (set.size < count && fallback <= max) set.add(fallback++);
    return shuffleArr([...set]);
  }

  function makeItemFromInteger(n) {
    const zh = numberToChinese(n);
    const disp = n < 0 ? `-${formatNum(Math.abs(n))}` : formatNum(n);
    return {
      key: String(n),
      display: disp,
      numericValue: n,
      enText: numberToEnglish(n),
      zhHanzi: zh.hanzi,
      zhPinyin: zh.pinyin,
      inputHint: n < 0 ? "Gõ số âm kèm dấu trừ (VD: -15)" : "Gõ con số bạn nghe được (VD: 12500)",
      matchInput: (raw) => {
        const cleaned = raw.trim().replace(/[\s.,_]/g, "");
        return /^-?\d+$/.test(cleaned) && Number(cleaned) === n;
      }
    };
  }

  /* ---------- Unified Round Generator for ALL Topics ---------- */
  function generateQuestion(topic, opts = {}) {
    const count = opts.optionCount || 4;
    const min = opts.min ?? 1;
    const max = opts.max ?? 100;

    if (topic === "math_mix") {
      const pool = ["negative", "degree", "decimal", "fraction", "percent", "ordinal", "measure", "math_ops", "power", "roman"];
      return generateQuestion(pool[randInt(0, pool.length - 1)], opts);
    }

    if (topic === "life_mix") {
      const pool = ["price", "phone", "date", "year", "time", "ratio", "times", "discount", "approx", "room_floor", "traps"];
      return generateQuestion(pool[randInt(0, pool.length - 1)], opts);
    }

    // 1. Standard Integers (1 -> 99 Billion)
    if (topic === "integer") {
      const ans = pickRandomInRange(min, max);
      const nums = makeIntDistractors(ans, min, max, count);
      return {
        answer: makeItemFromInteger(ans),
        options: nums.map(makeItemFromInteger)
      };
    }

    // 2. Confusing Traps (4/10/14/40, 13/30, 15/50...)
    if (topic === "traps") {
      const trapSets = [
        [4, 10, 14, 40, 44, 41],
        [13, 30, 31, 33, 3, 14],
        [15, 50, 51, 55, 5, 14],
        [16, 60, 61, 66, 17, 70],
        [17, 70, 71, 77, 16, 60],
        [18, 80, 81, 88, 19, 90],
        [19, 90, 91, 99, 18, 80],
        [200, 2000, 20000, 200000, 2200, 2020]
      ];
      const chosenSet = trapSets[randInt(0, trapSets.length - 1)];
      const ans = chosenSet[randInt(0, Math.min(3, chosenSet.length - 1))];
      const optsNums = shuffleArr([ans, ...shuffleArr(chosenSet.filter((x) => x !== ans)).slice(0, count - 1)]);
      return {
        answer: makeItemFromInteger(ans),
        options: optsNums.map(makeItemFromInteger)
      };
    }

    // 3. Negative Numbers (-1 -> -999)
    if (topic === "negative") {
      const absAns = Math.random() < 0.65 ? randInt(1, 99) : randInt(100, 999);
      const ans = -absAns;
      const cands = new Set([ans, absAns]); // Always include positive trap!
      const near = makeIntDistractors(absAns, 1, 999, count + 2);
      for (const n of near) {
        if (cands.size >= count) break;
        cands.add(-n);
      }
      const list = shuffleArr([...cands].slice(0, count));
      return {
        answer: makeItemFromInteger(ans),
        options: list.map(makeItemFromInteger)
      };
    }

    // 4. Degrees & Temperatures (°C and °)
    if (topic === "degree") {
      const isTemp = Math.random() < 0.72;
      let val;
      if (isTemp) {
        const pool = [-25, -18, -15, -12, -8, -5, -3, -1, 0, 5, 12, 18, 24, 30, 36.5, 37.5, 38.5, 40];
        val = pool[randInt(0, pool.length - 1)];
      } else {
        const pool = [15, 30, 45, 60, 90, 120, 135, 180, 270, 360];
        val = pool[randInt(0, pool.length - 1)];
      }
      const makeDeg = (v) => {
        const w = degreeToWords(v, isTemp);
        const unit = isTemp ? "°C" : "°";
        return {
          key: `${v}${unit}`,
          display: `${v}${unit}`,
          numericValue: v,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: isTemp ? "Gõ số độ (VD: -5 hoặc 37.5)" : "Gõ số góc độ (VD: 90)",
          matchInput: (raw) => {
            const c = raw.trim().toLowerCase().replace(/[°c\s]/g, "").replace(",", ".");
            return c !== "" && !Number.isNaN(Number(c)) && Number(c) === v;
          }
        };
      };
      const cands = new Set([val]);
      if (val !== 0) cands.add(-val); // Sign trap!
      const deltas = isTemp ? [-10, -5, -1, 1, 5, 10] : [-30, -15, 15, 30, 45, 90];
      for (const d of shuffleArr(deltas)) {
        if (cands.size >= count) break;
        const cand = Number((val + d).toFixed(1));
        if (!isTemp && cand <= 0) continue;
        cands.add(cand);
      }
      while (cands.size < count) cands.add(isTemp ? randInt(-20, 42) : randInt(1, 12) * 30);
      return {
        answer: makeDeg(val),
        options: shuffleArr([...cands].slice(0, count)).map(makeDeg)
      };
    }

    // 5. Decimals
    if (topic === "decimal") {
      const intP = Math.random() < 0.4 ? 0 : randInt(1, 50);
      const decLen = Math.random() < 0.5 ? 1 : 2;
      const decStr = decLen === 1 ? String(randInt(1, 9)) : `${randInt(0, 9)}${randInt(1, 9)}`;
      const valStr = `${intP}.${decStr}`;
      const makeDec = (s) => {
        const w = decimalToWords(s);
        return {
          key: s,
          display: s,
          numericValue: Number(s),
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ số thập phân dùng dấu . hoặc , (VD: 3.14)",
          matchInput: (raw) => {
            const c = raw.trim().replace(",", ".").replace(/\s/g, "");
            return c !== "" && !Number.isNaN(Number(c)) && Number(c) === Number(s);
          }
        };
      };
      const cands = new Set([valStr]);
      // Swapped decimals / shifted dot traps
      if (decStr.length === 2 && decStr[0] !== decStr[1]) {
        cands.add(`${intP}.${decStr[1]}${decStr[0]}`);
      }
      cands.add(`${intP + 1}.${decStr}`);
      cands.add(`${Math.max(0, intP - 1)}.${decStr}`);
      cands.add(`${intP}.0${decStr[0]}`);
      cands.add(`${intP}.${randInt(1, 9)}${randInt(1, 9)}`);
      cands.add(`${intP}.${randInt(1, 9)}`);
      return {
        answer: makeDec(valStr),
        options: shuffleArr([...cands].slice(0, count)).map(makeDec)
      };
    }

    // 6. Fractions
    if (topic === "fraction") {
      const pairs = [
        [1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5],
        [1, 6], [5, 6], [1, 8], [3, 8], [5, 8], [7, 8], [3, 10], [7, 10]
      ];
      const [num, den] = pairs[randInt(0, pairs.length - 1)];
      const makeFrac = (a, b) => {
        const w = fractionToWords(a, b);
        return {
          key: `${a}/${b}`,
          display: `${a}/${b}`,
          numericValue: a / b,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ dạng phân số dùng dấu / (VD: 3/4)",
          matchInput: (raw) => raw.trim().replace(/\s/g, "") === `${a}/${b}`
        };
      };
      const cands = new Map([[`${num}/${den}`, [num, den]]]);
      // Inverted trap! (e.g. 3/4 -> 4/3) — killer trap for Chinese!
      if (num !== den) cands.set(`${den}/${num}`, [den, num]);
      for (const [a, b] of shuffleArr(pairs)) {
        if (cands.size >= count) break;
        if (a === num || b === den) cands.set(`${a}/${b}`, [a, b]);
      }
      for (const [a, b] of shuffleArr(pairs)) {
        if (cands.size >= count) break;
        cands.set(`${a}/${b}`, [a, b]);
      }
      return {
        answer: makeFrac(num, den),
        options: shuffleArr([...cands.values()].slice(0, count)).map(([a, b]) => makeFrac(a, b))
      };
    }

    // 7. Percentages
    if (topic === "percent") {
      const pool = [5, 10, 12.5, 14, 15, 20, 25, 30, 33, 40, 50, 60, 75, 80, 90, 99, 100];
      const val = pool[randInt(0, pool.length - 1)];
      const makePct = (v) => {
        const w = percentToWords(String(v));
        return {
          key: `${v}%`,
          display: `${v}%`,
          numericValue: v,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ số phần trăm (VD: 25 hoặc 25%)",
          matchInput: (raw) => {
            const c = raw.trim().replace(/[%\s]/g, "").replace(",", ".");
            return c !== "" && !Number.isNaN(Number(c)) && Number(c) === v;
          }
        };
      };
      const cands = new Set([val]);
      if (val === 14) cands.add(40);
      if (val === 40) cands.add(14);
      if (val === 15) cands.add(50);
      if (val === 50) cands.add(15);
      for (const p of shuffleArr(pool)) {
        if (cands.size >= count) break;
        cands.add(p);
      }
      return {
        answer: makePct(val),
        options: shuffleArr([...cands].slice(0, count)).map(makePct)
      };
    }

    // 8. Ordinals (1st -> 100th)
    if (topic === "ordinal") {
      const pool = [1, 2, 3, 4, 5, 8, 9, 10, 11, 12, 13, 14, 15, 20, 21, 22, 23, 30, 31, 40, 50, 60, 75, 90, 99, 100];
      const val = Math.random() < 0.7 ? pool[randInt(0, pool.length - 1)] : randInt(1, 100);
      const makeOrd = (n) => {
        const zh = numberToChinese(n, false);
        return {
          key: `${n}ord`,
          display: ordinalSuffix(n),
          numericValue: n,
          enText: numberToEnglishOrdinal(n),
          zhHanzi: `第${zh.hanzi}`,
          zhPinyin: `dì ${zh.pinyin}`,
          inputHint: "Gõ số thứ tự (VD: 3 hoặc 3rd, 21st)",
          matchInput: (raw) => {
            const c = raw.trim().toLowerCase().replace(/(st|nd|rd|th|\s)/g, "");
            return /^\d+$/.test(c) && Number(c) === n;
          }
        };
      };
      const nums = makeIntDistractors(val, 1, 100, count);
      return {
        answer: makeOrd(val),
        options: nums.map(makeOrd)
      };
    }

    // 9. Prices ($3.50 / ¥3.50)
    if (topic === "price") {
      const d = randInt(1, 95);
      const cPool = [0, 10, 20, 30, 50, 60, 80, 90, 25, 75];
      const c = cPool[randInt(0, cPool.length - 1)];
      const makePrice = (dl, ct) => {
        const w = priceToWords(dl, ct);
        const disp = `${dl}.${String(ct).padStart(2, "0")}`;
        const val = Number(disp);
        return {
          key: disp,
          display: disp,
          numericValue: val,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ giá tiền (VD: 25.80 hoặc 25.8)",
          matchInput: (raw) => {
            const cl = raw.trim().replace(/[$¥￥\s]/g, "").replace(",", ".");
            return cl !== "" && !Number.isNaN(Number(cl)) && Math.abs(Number(cl) - val) < 0.001;
          }
        };
      };
      const map = new Map([[`${d}.${c}`, [d, c]]]);
      map.set(`${d}.${(c + 30) % 100}`, [d, (c + 30) % 100]);
      map.set(`${d + 10}.${c}`, [d + 10, c]);
      map.set(`${Math.max(1, d - 1)}.${c}`, [Math.max(1, d - 1), c]);
      map.set(`${d}.${c === 50 ? 80 : 50}`, [d, c === 50 ? 80 : 50]);
      map.set(`${d + 1}.${c}`, [d + 1, c]);
      return {
        answer: makePrice(d, c),
        options: shuffleArr([...map.values()].slice(0, count)).map(([dl, ct]) => makePrice(dl, ct))
      };
    }

    // 10. Phone Numbers (6-digit chunks with 1 -> 幺 yāo!)
    if (topic === "phone") {
      const makePhoneStr = () => {
        // Ensure '1' and '0' appear frequently so learners practice yāo & oh!
        const prefixes = ["138", "186", "091", "150", "171", "012"];
        const p1 = prefixes[randInt(0, prefixes.length - 1)];
        const p2 = `${randInt(0, 9)}${randInt(0, 9)}${randInt(0, 9)}`;
        return `${p1} ${p2}`;
      };
      const ansStr = makePhoneStr();
      const makePhone = (s) => {
        const clean = s.replace(/\s/g, "");
        const w = phoneToWords(clean);
        return {
          key: clean,
          display: s,
          numericValue: Number(clean),
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ liền 6 chữ số bạn nghe được (VD: 138019)",
          matchInput: (raw) => raw.replace(/\D/g, "") === clean
        };
      };
      const set = new Set([ansStr]);
      const baseClean = ansStr.replace(/\s/g, "");
      // Mutate 1 digit (especially 1 <-> 7 trap!)
      while (set.size < count) {
        const arr = baseClean.split("");
        const pos = randInt(0, arr.length - 1);
        if (arr[pos] === "1") arr[pos] = "7";
        else if (arr[pos] === "7") arr[pos] = "1";
        else arr[pos] = String((Number(arr[pos]) + randInt(1, 3)) % 10);
        set.add(`${arr.slice(0, 3).join("")} ${arr.slice(3).join("")}`);
      }
      return {
        answer: makePhone(ansStr),
        options: shuffleArr([...set]).map(makePhone)
      };
    }

    // 11. Years (1945 -> 2035)
    if (topic === "year") {
      const ans = randInt(1945, 2035);
      const makeYear = (y) => {
        const w = yearToWords(y);
        return {
          key: String(y),
          display: String(y),
          numericValue: y,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ năm gồm 4 chữ số (VD: 1999)",
          matchInput: (raw) => raw.replace(/\D/g, "") === String(y)
        };
      };
      const nums = makeIntDistractors(ans, 1900, 2099, count);
      return {
        answer: makeYear(ans),
        options: nums.map(makeYear)
      };
    }

    // 12. Time (HH:MM)
    if (topic === "time") {
      const h = randInt(1, 12);
      const mPool = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];
      const m = mPool[randInt(0, mPool.length - 1)];
      const makeTime = (hr, mn) => {
        const w = timeToWords(hr, mn);
        const disp = `${hr}:${String(mn).padStart(2, "0")}`;
        return {
          key: disp,
          display: disp,
          numericValue: hr * 60 + mn,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ giờ dạng HH:MM (VD: 3:15 hoặc 03:15)",
          matchInput: (raw) => {
            const mt = raw.trim().match(/^0?(\d{1,2})\s*[:hH.]\s*(\d{1,2})$/);
            if (!mt) return false;
            return Number(mt[1]) === hr && Number(mt[2]) === mn;
          }
        };
      };
      const map = new Map([[`${h}:${m}`, [h, m]]]);
      map.set(`${h}:${(m + 15) % 60}`, [h, (m + 15) % 60]);
      map.set(`${h}:${(m + 30) % 60}`, [h, (m + 30) % 60]);
      map.set(`${(h % 12) + 1}:${m}`, [(h % 12) + 1, m]);
      map.set(`${h === 1 ? 12 : h - 1}:${m}`, [h === 1 ? 12 : h - 1, m]);
      map.set(`${h}:${(m + 45) % 60}`, [h, (m + 45) % 60]);
      return {
        answer: makeTime(h, m),
        options: shuffleArr([...map.values()].slice(0, count)).map(([hr, mn]) => makeTime(hr, mn))
      };
    }

    // 13. Full Dates (DD/MM/YYYY)
    if (topic === "date") {
      const y = randInt(1985, 2030);
      const m = randInt(1, 12);
      const maxDay = [0, 31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][m];
      const d = randInt(1, maxDay);
      const makeDate = (dy, mo, yr) => {
        const w = dateToWords(dy, mo, yr);
        const disp = `${String(dy).padStart(2, "0")}/${String(mo).padStart(2, "0")}/${yr}`;
        return {
          key: disp,
          display: disp,
          numericValue: yr * 10000 + mo * 100 + dy,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: "Gõ dạng DD/MM/YYYY (VD: 15/08/2026)",
          matchInput: (raw) => {
            const mt = raw.trim().match(/^0?(\d{1,2})[\/\-.\s]0?(\d{1,2})[\/\-.\s](\d{4})$/);
            if (!mt) return false;
            return Number(mt[1]) === dy && Number(mt[2]) === mo && Number(mt[3]) === yr;
          }
        };
      };
      const map = new Map([[`${d}/${m}/${y}`, [d, m, y]]]);
      // Swap day & month trap if valid!
      if (d <= 12 && d !== m) map.set(`${m}/${d}/${y}`, [m, d, y]);
      map.set(`${Math.min(28, d + 1)}/${m}/${y}`, [Math.min(28, d + 1), m, y]);
      map.set(`${d}/${(m % 12) + 1}/${y}`, [d, (m % 12) + 1, y]);
      map.set(`${d}/${m}/${y + 1}`, [d, m, y + 1]);
      map.set(`${Math.max(1, d - 1)}/${m}/${y}`, [Math.max(1, d - 1), m, y]);
      map.set(`${d}/${m === 1 ? 12 : m - 1}/${y}`, [d, m === 1 ? 12 : m - 1, y]);
      return {
        answer: makeDate(d, m, y),
        options: shuffleArr([...map.values()].slice(0, count)).map(([dy, mo, yr]) => makeDate(dy, mo, yr))
      };
    }

    // 14. Measurements (km, m, cm, kg, L)
    if (topic === "measure") {
      const units = [
        { sym: "km", enSg: "kilometer", enPl: "kilometers", zh: "公里", py: "gōnglǐ", pool: [2, 5, 10, 15, 25, 42, 100, 1.5, 3.5] },
        { sym: "kg", enSg: "kilogram", enPl: "kilograms", zh: "公斤", py: "gōngjīn", pool: [2, 5, 12, 20, 50, 65, 75, 1.5, 2.5] },
        { sym: "cm", enSg: "centimeter", enPl: "centimeters", zh: "厘米", py: "límǐ", pool: [10, 15, 30, 50, 120, 165, 175, 180] },
        { sym: "m", enSg: "meter", enPl: "meters", zh: "米", py: "mǐ", pool: [2, 5, 10, 50, 100, 400, 1.8, 2.5] },
        { sym: "L", enSg: "liter", enPl: "liters", zh: "升", py: "shēng", pool: [1, 2, 3, 5, 10, 1.5, 2.5] }
      ];
      const u = units[randInt(0, units.length - 1)];
      const val = u.pool[randInt(0, u.pool.length - 1)];
      const makeMeas = (v, unitObj) => {
        const isDec = String(v).includes(".");
        let enNum, zhNum;
        if (isDec) {
          const d = decimalToWords(String(v));
          enNum = d.en;
          zhNum = { hanzi: d.zhHanzi, pinyin: d.zhPinyin };
        } else {
          enNum = numberToEnglish(v);
          zhNum = v === 2 ? { hanzi: "两", pinyin: "liǎng" } : numberToChinese(v, false);
        }
        const enUnit = v === 1 ? unitObj.enSg : unitObj.enPl;
        return {
          key: `${v}${unitObj.sym}`,
          display: `${v} ${unitObj.sym}`,
          numericValue: v,
          enText: `${enNum} ${enUnit}`,
          zhHanzi: `${zhNum.hanzi}${unitObj.zh}`,
          zhPinyin: `${zhNum.pinyin} ${unitObj.py}`,
          inputHint: `Gõ số kèm đơn vị hoặc chỉ số (VD: ${v} ${unitObj.sym})`,
          matchInput: (raw) => {
            const cl = raw.trim().toLowerCase().replace(/\s+/g, "").replace(",", ".");
            const numOnly = cl.replace(/[a-z]+$/i, "");
            return numOnly !== "" && !Number.isNaN(Number(numOnly)) && Number(numOnly) === v;
          }
        };
      };
      const cands = new Set([val]);
      for (const p of shuffleArr(u.pool)) {
        if (cands.size >= count) break;
        cands.add(p);
      }
      return {
        answer: makeMeas(val, u),
        options: shuffleArr([...cands].slice(0, count)).map((v) => makeMeas(v, u))
      };
    }

    // 15. Basic Math Operations (+, -, x, /) — compute the result!
    if (topic === "math_ops") {
      const opType = randInt(0, 3);
      let a, b, res, sym, enOp, zhOp, pyOp;
      if (opType === 0) {
        a = randInt(3, 45);
        b = randInt(2, 35);
        res = a + b;
        sym = "+"; enOp = "plus"; zhOp = "加"; pyOp = "jiā";
      } else if (opType === 1) {
        a = randInt(12, 60);
        b = randInt(2, a - 1);
        res = a - b;
        sym = "−"; enOp = "minus"; zhOp = "减"; pyOp = "jiǎn";
      } else if (opType === 2) {
        a = randInt(2, 12);
        b = randInt(2, 9);
        res = a * b;
        sym = "×"; enOp = "times"; zhOp = "乘"; pyOp = "chéng";
      } else {
        b = randInt(2, 9);
        res = randInt(2, 12);
        a = b * res;
        sym = "÷"; enOp = "divided by"; zhOp = "除以"; pyOp = "chúyǐ";
      }
      const zhA = numberToChinese(a, false);
      const zhB = numberToChinese(b, false);
      const ansItem = {
        key: String(res),
        display: String(res),
        numericValue: res,
        enText: `${numberToEnglish(a)} ${enOp} ${numberToEnglish(b)}`,
        zhHanzi: `${zhA.hanzi}${zhOp}${zhB.hanzi}`,
        zhPinyin: `${zhA.pinyin} ${pyOp} ${zhB.pinyin}`,
        inputHint: `Gõ kết quả của phép tính (VD: ${res})`,
        matchInput: (raw) => {
          const cl = raw.trim().replace(/[\s.,_]/g, "");
          return /^\d+$/.test(cl) && Number(cl) === res;
        }
      };
      const distNums = makeIntDistractors(res, 1, Math.max(100, res + 30), count);
      return {
        answer: ansItem,
        options: distNums.map((n) => (n === res ? ansItem : makeItemFromInteger(n)))
      };
    }

    // 16. Ratios & Sports Scores (e.g. 3:1, 2:0, 5:4)
    if (topic === "ratio") {
      const a = randInt(0, 12);
      const b = randInt(0, 12);
      const makeRatio = (x, y) => {
        const zhX = numberToChinese(x, false);
        const zhY = numberToChinese(y, false);
        return {
          key: `${x}:${y}`,
          display: `${x}:${y}`,
          numericValue: x * 100 + y,
          enText: `${numberToEnglish(x)} to ${numberToEnglish(y)}`,
          zhHanzi: `${zhX.hanzi}比${zhY.hanzi}`,
          zhPinyin: `${zhX.pinyin} bǐ ${zhY.pinyin}`,
          inputHint: "Gõ tỉ số dạng A:B (VD: 3:1)",
          matchInput: (raw) => {
            const mt = raw.trim().match(/^(\d{1,2})\s*[:\-]\s*(\d{1,2})$/);
            return Boolean(mt) && Number(mt[1]) === x && Number(mt[2]) === y;
          }
        };
      };
      const map = new Map([[`${a}:${b}`, [a, b]]]);
      if (a !== b) map.set(`${b}:${a}`, [b, a]); // Reversed score trap!
      map.set(`${a + 1}:${b}`, [a + 1, b]);
      map.set(`${a}:${b + 1}`, [a, b + 1]);
      map.set(`${Math.max(0, a - 1)}:${b}`, [Math.max(0, a - 1), b]);
      map.set(`${a}:${Math.max(0, b - 1)}`, [a, Math.max(0, b - 1)]);
      return {
        answer: makeRatio(a, b),
        options: shuffleArr([...map.values()].slice(0, count)).map(([x, y]) => makeRatio(x, y))
      };
    }

    // 17. Powers & Square Roots (e.g. 5², 2³, 10⁴, √9)
    if (topic === "power") {
      const items = [
        { k: "2^2", disp: "2²", val: 4, base: 2, exp: 2 },
        { k: "3^2", disp: "3²", val: 9, base: 3, exp: 2 },
        { k: "5^2", disp: "5²", val: 25, base: 5, exp: 2 },
        { k: "10^2", disp: "10²", val: 100, base: 10, exp: 2 },
        { k: "2^3", disp: "2³", val: 8, base: 2, exp: 3 },
        { k: "3^3", disp: "3³", val: 27, base: 3, exp: 3 },
        { k: "10^3", disp: "10³", val: 1000, base: 10, exp: 3 },
        { k: "2^4", disp: "2⁴", val: 16, base: 2, exp: 4 },
        { k: "10^4", disp: "10⁴", val: 10000, base: 10, exp: 4 },
        { k: "sqrt4", disp: "√4", val: 2, sqrt: 4 },
        { k: "sqrt9", disp: "√9", val: 3, sqrt: 9 },
        { k: "sqrt16", disp: "√16", val: 4, sqrt: 16 },
        { k: "sqrt25", disp: "√25", val: 5, sqrt: 25 },
        { k: "sqrt100", disp: "√100", val: 10, sqrt: 100 }
      ];
      const makePow = (it) => {
        if (it.sqrt) {
          const zh = numberToChinese(it.sqrt, false);
          return {
            key: it.k,
            display: it.disp,
            numericValue: it.val,
            enText: `square root of ${numberToEnglish(it.sqrt)}`,
            zhHanzi: `根号${zh.hanzi}`,
            zhPinyin: `gēnhào ${zh.pinyin}`,
            inputHint: `Gõ dạng sqrt${it.sqrt} hoặc √${it.sqrt}`,
            matchInput: (raw) => {
              const cl = raw.trim().toLowerCase().replace(/\s+/g, "");
              return cl === `√${it.sqrt}` || cl === `sqrt${it.sqrt}` || cl === String(it.sqrt);
            }
          };
        }
        const w = powerToWords(it.base, it.exp);
        return {
          key: it.k,
          display: it.disp,
          numericValue: it.val,
          enText: w.en,
          zhHanzi: w.zhHanzi,
          zhPinyin: w.zhPinyin,
          inputHint: `Gõ dạng mũ như ${it.base}^${it.exp}`,
          matchInput: (raw) => {
            const cl = raw.trim().replace(/\s+/g, "");
            return cl === `${it.base}^${it.exp}` || cl === it.disp;
          }
        };
      };
      const picked = shuffleArr(items).slice(0, count);
      return {
        answer: makePow(picked[0]),
        options: shuffleArr(picked).map(makePow)
      };
    }

    // 18. Multipliers / Frequency (1× once, 2× twice, 3× three times...)
    if (topic === "times") {
      const pool = [1, 2, 3, 4, 5, 6, 8, 10, 12, 20, 50, 100];
      const ans = pool[randInt(0, pool.length - 1)];
      const makeTimes = (n) => {
        let en = `${numberToEnglish(n)} times`;
        if (n === 1) en = "once";
        else if (n === 2) en = "twice";
        const zh = n === 2 ? { hanzi: "两", pinyin: "liǎng" } : numberToChinese(n, false);
        return {
          key: `${n}x`,
          display: `${n} lần`,
          numericValue: n,
          enText: en,
          zhHanzi: `${zh.hanzi}次`,
          zhPinyin: `${zh.pinyin} cì`,
          inputHint: "Gõ số lần (VD: 2 hoặc 2x)",
          matchInput: (raw) => {
            const cl = raw.trim().toLowerCase().replace(/[x×lần\s]/g, "");
            return /^\d+$/.test(cl) && Number(cl) === n;
          }
        };
      };
      const cands = new Set([ans]);
      for (const p of shuffleArr(pool)) {
        if (cands.size >= count) break;
        cands.add(p);
      }
      return {
        answer: makeTimes(ans),
        options: shuffleArr([...cands].slice(0, count)).map(makeTimes)
      };
    }

    // 19. Roman Numerals (I -> C)
    if (topic === "roman") {
      const romans = [
        [1, "I"], [2, "II"], [3, "III"], [4, "IV"], [5, "V"], [6, "VI"],
        [7, "VII"], [8, "VIII"], [9, "IX"], [10, "X"], [12, "XII"], [14, "XIV"],
        [15, "XV"], [19, "XIX"], [20, "XX"], [21, "XXI"], [40, "XL"], [50, "L"], [90, "XC"], [100, "C"]
      ];
      const picked = shuffleArr(romans).slice(0, count);
      const makeRom = ([n, sym]) => {
        const zh = numberToChinese(n, false);
        return {
          key: sym,
          display: sym,
          numericValue: n,
          enText: numberToEnglish(n),
          zhHanzi: zh.hanzi,
          zhPinyin: zh.pinyin,
          inputHint: "Gõ số La Mã (VD: IV, IX) hoặc số thường (4, 9)",
          matchInput: (raw) => {
            const cl = raw.trim().toUpperCase();
            return cl === sym || cl === String(n);
          }
        };
      };
      return {
        answer: makeRom(picked[0]),
        options: shuffleArr(picked).map(makeRom)
      };
    }

    // 20. Discounts (20% off vs 打八折 dǎ bā zhé — famous Chinese trap!)
    if (topic === "discount") {
      const pool = [
        { off: 10, zh: "打九折", py: "dǎ jiǔ zhé" },
        { off: 15, zh: "打八五折", py: "dǎ bā wǔ zhé" },
        { off: 20, zh: "打八折", py: "dǎ bā zhé" },
        { off: 25, zh: "打七五折", py: "dǎ qī wǔ zhé" },
        { off: 30, zh: "打七折", py: "dǎ qī zhé" },
        { off: 40, zh: "打六折", py: "dǎ liù zhé" },
        { off: 50, zh: "打五折", py: "dǎ wǔ zhé" },
        { off: 60, zh: "打四折", py: "dǎ sì zhé" },
        { off: 70, zh: "打三折", py: "dǎ sān zhé" },
        { off: 80, zh: "打二折", py: "dǎ èr zhé" }
      ];
      const ans = pool[randInt(0, pool.length - 1)];
      const makeDisc = (it) => ({
        key: `-${it.off}%`,
        display: `Giảm ${it.off}%`,
        numericValue: it.off,
        enText: `${numberToEnglish(it.off)} percent off`,
        zhHanzi: it.zh,
        zhPinyin: it.py,
        inputHint: "Gõ mức % được giảm (VD: 20 hoặc 20%)",
        matchInput: (raw) => {
          const cl = raw.trim().replace(/[-%\s]/g, "");
          return /^\d+$/.test(cl) && Number(cl) === it.off;
        }
      });
      const picked = [ans];
      // Add the killer complement trap (e.g. 20% off <-> 80% off)!
      const comp = pool.find((p) => p.off === 100 - ans.off && p.off !== ans.off);
      if (comp) picked.push(comp);
      for (const p of shuffleArr(pool)) {
        if (picked.length >= count) break;
        if (!picked.some((x) => x.off === p.off)) picked.push(p);
      }
      return {
        answer: makeDisc(ans),
        options: shuffleArr(picked).map(makeDisc)
      };
    }

    // 21. Ranges & Approximations (10–15, ~20, 100+)
    if (topic === "approx") {
      const pool = [
        { k: "10-15", disp: "10–15", val: 12.5, en: "ten to fifteen", zh: "十到十五", py: "shí dào shíwǔ", hint: "10-15" },
        { k: "20-30", disp: "20–30", val: 25, en: "twenty to thirty", zh: "二十到三十", py: "èrshí dào sānshí", hint: "20-30" },
        { k: "5-10", disp: "5–10", val: 7.5, en: "five to ten", zh: "五到十", py: "wǔ dào shí", hint: "5-10" },
        { k: "~20", disp: "≈ 20", val: 20, en: "about twenty", zh: "二十左右", py: "èrshí zuǒyòu", hint: "20" },
        { k: "~50", disp: "≈ 50", val: 50, en: "about fifty", zh: "五十左右", py: "wǔshí zuǒyòu", hint: "50" },
        { k: "~100", disp: "≈ 100", val: 100, en: "about one hundred", zh: "一百左右", py: "yìbǎi zuǒyòu", hint: "100" },
        { k: "10+", disp: "10+", val: 11, en: "over ten", zh: "十多", py: "shí duō", hint: "10+" },
        { k: "30+", disp: "30+", val: 31, en: "over thirty", zh: "三十多", py: "sānshí duō", hint: "30+" },
        { k: "100+", disp: "100+", val: 101, en: "over one hundred", zh: "一百多", py: "yìbǎi duō", hint: "100+" },
        { k: "<10", disp: "< 10", val: 9, en: "under ten", zh: "不到十", py: "búdào shí", hint: "<10" }
      ];
      const picked = shuffleArr(pool).slice(0, count);
      const makeApp = (it) => ({
        key: it.k,
        display: it.disp,
        numericValue: it.val,
        enText: it.en,
        zhHanzi: it.zh,
        zhPinyin: it.py,
        inputHint: `Gõ khoảng/ước lượng (VD: ${it.hint})`,
        matchInput: (raw) => {
          const cl = raw.trim().replace(/\s+/g, "").replace(/[–—]/g, "-");
          return cl === it.k || cl === it.hint || cl.replace(/[~≈]/g, "") === it.k.replace(/[~≈]/g, "");
        }
      });
      return {
        answer: makeApp(picked[0]),
        options: shuffleArr(picked).map(makeApp)
      };
    }

    // 22. Floors, Room Numbers & Bus Lines
    if (topic === "room_floor") {
      const pool = [
        { k: "F2", disp: "Tầng 2", val: 2, en: "second floor", zh: "二楼", py: "èr lóu", hint: "2" },
        { k: "F3", disp: "Tầng 3", val: 3, en: "third floor", zh: "三楼", py: "sān lóu", hint: "3" },
        { k: "F5", disp: "Tầng 5", val: 5, en: "fifth floor", zh: "五楼", py: "wǔ lóu", hint: "5" },
        { k: "F12", disp: "Tầng 12", val: 12, en: "twelfth floor", zh: "十二楼", py: "shí'èr lóu", hint: "12" },
        { k: "R201", disp: "Phòng 201", val: 201, en: "room two oh one", zh: "二零幺室", py: "èr líng yāo shì", hint: "201" },
        { k: "R402", disp: "Phòng 402", val: 402, en: "room four oh two", zh: "四零二室", py: "sì líng èr shì", hint: "402" },
        { k: "R518", disp: "Phòng 518", val: 518, en: "room five one eight", zh: "五幺八室", py: "wǔ yāo bā shì", hint: "518" },
        { k: "B108", disp: "Xe buýt 108", val: 108, en: "bus one oh eight", zh: "幺零八路", py: "yāo líng bā lù", hint: "108" },
        { k: "B305", disp: "Xe buýt 305", val: 305, en: "bus three oh five", zh: "三零五路", py: "sān líng wǔ lù", hint: "305" }
      ];
      const picked = shuffleArr(pool).slice(0, count);
      const makeRF = (it) => ({
        key: it.k,
        display: it.disp,
        numericValue: it.val,
        enText: it.en,
        zhHanzi: it.zh,
        zhPinyin: it.py,
        inputHint: `Gõ số tầng / phòng / tuyến (VD: ${it.hint})`,
        matchInput: (raw) => raw.replace(/\D/g, "") === it.hint
      });
      return {
        answer: makeRF(picked[0]),
        options: shuffleArr(picked).map(makeRF)
      };
    }

    // Fallback
    return generateQuestion("integer", opts);
  }

  return {
    MAX_SUPPORTED,
    formatNum,
    numberToEnglish,
    numberToEnglishOrdinal,
    numberToChinese,
    decimalToWords,
    fractionToWords,
    percentToWords,
    degreeToWords,
    yearToWords,
    dateToWords,
    powerToWords,
    timeToWords,
    priceToWords,
    phoneToWords,
    parseAnyInput,
    generateQuestion,
    randInt,
    shuffleArr
  };
})();
