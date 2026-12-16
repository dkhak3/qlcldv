const TIME_ZONE = 7;
const SYNODIC_MONTH = 29.530588853;

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function jdFromDate(day, month, year) {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  let jd = day + Math.floor((153 * m + 2) / 5) + 365 * y
    + Math.floor(y / 4) - Math.floor(y / 100) + Math.floor(y / 400) - 32045;
  if (jd < 2299161) {
    jd = day + Math.floor((153 * m + 2) / 5) + 365 * y
      + Math.floor(y / 4) - 32083;
  }
  return jd;
}

function newMoonDay(k) {
  const t = k / 1236.85;
  const t2 = t * t;
  const t3 = t2 * t;
  const dr = Math.PI / 180;
  let jd = 2415020.75933 + 29.53058868 * k + 0.0001178 * t2
    - 0.000000155 * t3;
  jd += 0.00033 * Math.sin((166.56 + 132.87 * t - 0.009173 * t2) * dr);
  const m = 359.2242 + 29.10535608 * k - 0.0000333 * t2 - 0.00000347 * t3;
  const mPrime = 306.0253 + 385.81691806 * k + 0.0107306 * t2 + 0.00001236 * t3;
  const f = 21.2964 + 390.67050646 * k - 0.0016528 * t2 - 0.00000239 * t3;
  let c1 = (0.1734 - 0.000393 * t) * Math.sin(m * dr)
    + 0.0021 * Math.sin(2 * m * dr)
    - 0.4068 * Math.sin(mPrime * dr)
    + 0.0161 * Math.sin(2 * mPrime * dr)
    - 0.0004 * Math.sin(3 * mPrime * dr)
    + 0.0104 * Math.sin(2 * f * dr)
    - 0.0051 * Math.sin((m + mPrime) * dr)
    - 0.0074 * Math.sin((m - mPrime) * dr)
    + 0.0004 * Math.sin((2 * f + m) * dr)
    - 0.0004 * Math.sin((2 * f - m) * dr)
    - 0.0006 * Math.sin((2 * f + mPrime) * dr)
    + 0.0010 * Math.sin((2 * f - mPrime) * dr)
    + 0.0005 * Math.sin((2 * mPrime + m) * dr);
  const deltaT = t < -11
    ? 0.001 + 0.000839 * t + 0.0002261 * t2 - 0.00000845 * t3 - 0.000000081 * t * t3
    : -0.000278 + 0.000265 * t + 0.000262 * t2;
  const jdNew = jd + c1 - deltaT;
  return Math.floor(jdNew + 0.5 + TIME_ZONE / 24);
}

function sunLongitudeSector(dayNumber) {
  const t = (dayNumber - 2451545.5 - TIME_ZONE / 24) / 36525;
  const t2 = t * t;
  const dr = Math.PI / 180;
  const m = 357.52910 + 35999.05030 * t - 0.0001559 * t2 - 0.00000048 * t * t2;
  const l0 = 280.46645 + 36000.76983 * t + 0.0003032 * t2;
  let delta = (1.914600 - 0.004817 * t - 0.000014 * t2) * Math.sin(dr * m);
  delta += (0.019993 - 0.000101 * t) * Math.sin(2 * dr * m)
    + 0.000290 * Math.sin(3 * dr * m);
  let longitude = (l0 + delta) * dr;
  longitude -= Math.PI * 2 * Math.floor(longitude / (Math.PI * 2));
  return Math.floor(longitude / Math.PI * 6);
}

function lunarMonth11(year) {
  const off = jdFromDate(31, 12, year) - 2415021;
  const k = Math.floor(off / SYNODIC_MONTH);
  let nm = newMoonDay(k);
  if (sunLongitudeSector(nm) >= 9) nm = newMoonDay(k - 1);
  return nm;
}

function leapMonthOffset(a11) {
  const k = Math.floor((a11 - 2415021.076998695) / SYNODIC_MONTH + 0.5);
  let last = 0;
  let i = 1;
  let arc = sunLongitudeSector(newMoonDay(k + i));
  do {
    last = arc;
    i += 1;
    arc = sunLongitudeSector(newMoonDay(k + i));
  } while (arc !== last && i < 14);
  return i - 1;
}

/** Convert a YYYY-MM-DD Gregorian date to the Vietnamese lunar calendar (UTC+7). */
export function solarToVietnameseLunar(dateString) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(dateString || ""));
  if (!match) throw new TypeError("Ngày phải có định dạng YYYY-MM-DD");
  const [, yearText, monthText, dayText] = match;
  const year = Number(yearText);
  const month = Number(monthText);
  const day = Number(dayText);
  const dayNumber = jdFromDate(day, month, year);
  let k = Math.floor((dayNumber - 2415021.076998695) / SYNODIC_MONTH);
  let monthStart = newMoonDay(k + 1);
  if (monthStart > dayNumber) monthStart = newMoonDay(k);
  let a11 = lunarMonth11(year);
  let b11 = a11;
  let lunarYear;
  if (a11 >= monthStart) {
    lunarYear = year;
    a11 = lunarMonth11(year - 1);
  } else {
    lunarYear = year + 1;
    b11 = lunarMonth11(year + 1);
  }
  const lunarDay = dayNumber - monthStart + 1;
  const diff = Math.floor((monthStart - a11) / 29);
  let lunarMonth = diff + 11;
  let isLeapMonth = false;
  if (b11 - a11 > 365) {
    const leapDiff = leapMonthOffset(a11);
    if (diff >= leapDiff) {
      lunarMonth = diff + 10;
      if (diff === leapDiff) isLeapMonth = true;
    }
  }
  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;
  return { day: lunarDay, month: lunarMonth, year: lunarYear, isLeapMonth };
}
