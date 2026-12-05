export const ADDIS_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAY_OPEN_HOUR = 5;
export const TARGET_EXAM_GREGORIAN = "2027-06-21";
export const TARGET_EXAM_ETHIOPIAN = "Sene 14, 2019 E.C.";
export const BODY_TRANSFORMATION_START_KEY = "2026-08-31";
export const BODY_TRANSFORMATION_END_KEY = "2027-03-10";

export const DAY_NAMES = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const DAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;

const ETHIOPIAN_MONTHS = [
  { english: "Meskerem", amharic: "መስከረም" },
  { english: "Tikimt", amharic: "ጥቅምት" },
  { english: "Hidar", amharic: "ኅዳር" },
  { english: "Tahsas", amharic: "ታኅሣሥ" },
  { english: "Tir", amharic: "ጥር" },
  { english: "Yakatit", amharic: "የካቲት" },
  { english: "Megabit", amharic: "መጋቢት" },
  { english: "Miazia", amharic: "ሚያዝያ" },
  { english: "Ginbot", amharic: "ግንቦት" },
  { english: "Sene", amharic: "ሰኔ" },
  { english: "Hamle", amharic: "ሐምሌ" },
  { english: "Nehase", amharic: "ነሐሴ" },
  { english: "Pagume", amharic: "ጳጉሜን" },
] as const;

export function gregorianToJdn(year: number, month: number, day: number): number {
  const a = Math.floor((14 - month) / 12);
  const y = year + 4800 - a;
  const m = month + 12 * a - 3;
  return (
    day +
    Math.floor((153 * m + 2) / 5) +
    365 * y +
    Math.floor(y / 4) -
    Math.floor(y / 100) +
    Math.floor(y / 400) -
    32045
  );
}

export function jdnToEthiopian(jdn: number) {
  const r = (jdn - 1723856) % 1461;
  const n = (r % 365) + 365 * Math.floor(r / 1460);
  const ethYear =
    4 * Math.floor((jdn - 1723856) / 1461) +
    Math.floor(r / 365) -
    Math.floor(r / 1460);
  const ethMonth = Math.floor(n / 30) + 1;
  const ethDay = (n % 30) + 1;
  return { ethYear, ethMonth, ethDay };
}

export function getAddisNowParts(customDate?: Date) {
  const instantMs = customDate ? customDate.getTime() : Date.now();
  const shifted = new Date(instantMs + ADDIS_OFFSET_MS);

  const year = shifted.getUTCFullYear();
  const month = shifted.getUTCMonth() + 1;
  const day = shifted.getUTCDate();
  const hour = shifted.getUTCHours();
  const minute = shifted.getUTCMinutes();
  const dayOfWeek = shifted.getUTCDay();

  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour >= 12 ? "PM" : "AM";
  const formatted12h = `${h12}:${String(minute).padStart(2, "0")} ${ampm}`;

  let ethHour = (hour + 6) % 12;
  if (ethHour === 0) ethHour = 12;
  const periodLabel =
    hour >= 6 && hour < 12
      ? "ጠዋት"
      : hour >= 12 && hour < 18
        ? "ከሰዓት"
        : hour >= 18 && hour < 21
          ? "ምሽት"
          : "ሌሊት";

  let cycle = new Date(Date.UTC(year, month - 1, day));
  if (hour < DAY_OPEN_HOUR) {
    cycle = new Date(Date.UTC(year, month - 1, day - 1));
  }
  const cycleDateKey = `${cycle.getUTCFullYear()}-${String(cycle.getUTCMonth() + 1).padStart(2, "0")}-${String(cycle.getUTCDate()).padStart(2, "0")}`;

  const jdn = gregorianToJdn(year, month, day);
  const eth = jdnToEthiopian(jdn);
  const ethMonthObj = ETHIOPIAN_MONTHS[eth.ethMonth - 1] || ETHIOPIAN_MONTHS[0];

  const [exY, exM, exD] = TARGET_EXAM_GREGORIAN.split("-").map(Number);
  const examJdn = gregorianToJdn(exY, exM, exD);
  const examDaysRemaining = Math.max(0, examJdn - jdn);
  const examProgressPercent = Math.min(
    100,
    Math.max(0, Math.round(((300 - examDaysRemaining) / 300) * 100))
  );

  const [btSY, btSM, btSD] = BODY_TRANSFORMATION_START_KEY.split("-").map(Number);
  const [btEY, btEM, btED] = BODY_TRANSFORMATION_END_KEY.split("-").map(Number);
  const btStartJdn = gregorianToJdn(btSY, btSM, btSD);
  const btEndJdn = gregorianToJdn(btEY, btEM, btED);
  const btRemainingDays = Math.max(0, btEndJdn - jdn);
  const btProgressPercent = Math.min(
    100,
    Math.max(0, Math.round(((jdn - btStartJdn) / Math.max(1, btEndJdn - btStartJdn)) * 100))
  );

  return {
    dayOfWeek,
    dayName: DAY_NAMES[dayOfWeek],
    cycleDateKey,
    formatted12h,
    ethiopianTimeText: `${periodLabel} ${ethHour}:${String(minute).padStart(2, "0")}`,
    ethiopianDateText: `${ethMonthObj.english} ${eth.ethDay}, ${eth.ethYear} E.C.`,
    examDaysRemaining,
    examProgressPercent,
    btRemainingDays,
    btProgressPercent,
  };
}
