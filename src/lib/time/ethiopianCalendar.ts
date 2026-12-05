import { getAddisTimeComponents } from "./addisTime";

export const FIXED_GOAL_YEAR_EC = 2019;
export const TARGET_EXAM_GREGORIAN = "2027-06-21";
export const TARGET_EXAM_ETHIOPIAN = "Sene 14, 2019 E.C.";
export const TARGET_EXAM_ETHIOPIAN_AMHARIC = "ሰኔ 14, 2019 ዓ.ም.";
export const GOAL_MOTTO = "This is the year I must become the person I planned to become.";

export const ETHIOPIAN_MONTHS = [
  { id: 1, english: "Meskerem", amharic: "መስከረም" },
  { id: 2, english: "Tikimt", amharic: "ጥቅምት" },
  { id: 3, english: "Hidar", amharic: "ኅዳር" },
  { id: 4, english: "Tahsas", amharic: "ታኅሣሥ" },
  { id: 5, english: "Tir", amharic: "ጥር" },
  { id: 6, english: "Yakatit", amharic: "የካቲት" },
  { id: 7, english: "Megabit", amharic: "መጋቢት" },
  { id: 8, english: "Miazia", amharic: "ሚያዝያ" },
  { id: 9, english: "Ginbot", amharic: "ግንቦት" },
  { id: 10, english: "Sene", amharic: "ሰኔ" },
  { id: 11, english: "Hamle", amharic: "ሐምሌ" },
  { id: 12, english: "Nehase", amharic: "ነሐሴ" },
  { id: 13, english: "Pagume", amharic: "ጳጉሜን" },
] as const;

export function isEthiopianLeapYear(ethYear: number): boolean {
  return ethYear % 4 === 3;
}

export function getDaysInEthiopianYear(ethYear: number): number {
  return isEthiopianLeapYear(ethYear) ? 366 : 365;
}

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

export function ethiopianToJdn(ethYear: number, ethMonth: number, ethDay: number): number {
  return (
    1723856 +
    365 * ethYear +
    Math.floor(ethYear / 4) +
    30 * (ethMonth - 1) +
    ethDay -
    1
  );
}

export function getEthiopianDate(customDate?: Date) {
  const comp = getAddisTimeComponents(customDate);
  const jdn = gregorianToJdn(comp.year, comp.month, comp.day);
  const { ethYear, ethMonth, ethDay } = jdnToEthiopian(jdn);
  const monthObj = ETHIOPIAN_MONTHS[ethMonth - 1] || ETHIOPIAN_MONTHS[0];

  return {
    ethYear,
    ethMonth,
    ethDay,
    monthNameEnglish: monthObj.english,
    monthNameAmharic: monthObj.amharic,
    formattedEnglish: `${monthObj.english} ${ethDay}, ${ethYear} E.C.`,
    formattedAmharic: `${monthObj.amharic} ${ethDay} ቀን ${ethYear} ዓ.ም.`,
  };
}

export function getGoalYearStatus(customDate?: Date) {
  const comp = getAddisTimeComponents(customDate);
  const currentEthiopianDate = getEthiopianDate(customDate);

  const [examY, examM, examD] = TARGET_EXAM_GREGORIAN.split("-").map(Number);
  const examJdn = gregorianToJdn(examY, examM, examD);
  const currentJdn = gregorianToJdn(comp.year, comp.month, comp.day);
  const diffDays = examJdn - currentJdn;

  const examDaysRemaining = Math.max(0, diffDays);
  const examCountdownBadge =
    diffDays > 0 ? `${diffDays} DAYS LEFT` : diffDays === 0 ? "EXAM DAY" : "EXAM COMPLETED";

  const goalYearStartJdn = ethiopianToJdn(FIXED_GOAL_YEAR_EC, 1, 1);
  const goalYearTotalDays = getDaysInEthiopianYear(FIXED_GOAL_YEAR_EC);
  const goalYearDaysElapsed = Math.min(
    goalYearTotalDays,
    Math.max(0, currentJdn - goalYearStartJdn + 1)
  );
  const goalYearProgressPercent =
    Math.round((goalYearDaysElapsed / goalYearTotalDays) * 1000) / 10;

  return {
    fixedGoalYearLabel: `${FIXED_GOAL_YEAR_EC} E.C.`,
    currentEthiopianDate,
    examTargetGregorian: "June 21, 2027",
    examTargetEthiopian: TARGET_EXAM_ETHIOPIAN,
    examTargetEthiopianAmharic: TARGET_EXAM_ETHIOPIAN_AMHARIC,
    examDaysRemaining,
    examCountdownBadge,
    goalYearTotalDays,
    goalYearDaysElapsed,
    goalYearProgressPercent,
    motto: GOAL_MOTTO,
  };
}
