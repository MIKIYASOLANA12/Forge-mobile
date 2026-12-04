export const ETHIOPIAN_PERIODS = {
  EARLY_MORNING: { code: "EARLY_MORNING", amharic: "ጠዋት", prefix: "ከጠዋቱ", english: "Morning" },
  LATE_MORNING: { code: "LATE_MORNING", amharic: "ረፋድ", prefix: "ከረፋዱ", english: "Late Morning" },
  MIDDAY: { code: "MIDDAY", amharic: "ቀትር", prefix: "እኩለ ቀን", english: "Midday" },
  AFTERNOON: { code: "AFTERNOON", amharic: "ከሰዓት", prefix: "ከሰዓት", english: "Afternoon" },
  EVENING: { code: "EVENING", amharic: "ምሽት", prefix: "ከምሽቱ", english: "Evening" },
  NIGHT: { code: "NIGHT", amharic: "ሌሊት", prefix: "ከሌሊቱ", english: "Night" },
  MIDNIGHT: { code: "MIDNIGHT", amharic: "እኩለ ሌሊት", prefix: "እኩለ ሌሊት", english: "Midnight" },
  DAWN: { code: "DAWN", amharic: "ንጋት", prefix: "ከንጋቱ", english: "Dawn" },
} as const;

export type EthiopianPeriodCode = keyof typeof ETHIOPIAN_PERIODS;

export interface EthiopianTimeResult {
  hour: number;
  minute: number;
  second: number;
  periodCode: EthiopianPeriodCode;
  periodAmharic: string;
  prefixAmharic: string;
  periodEnglish: string;
  formattedAmharic: string;
  formattedCompact: string;
  isDaytime: boolean;
}

export function convertToEthiopianTraditionalTime(
  hour24: number,
  minute = 0,
  second = 0
): EthiopianTimeResult {
  let ethHour = (hour24 + 6) % 12;
  if (ethHour === 0) ethHour = 12;

  const minStr = String(minute).padStart(2, "0");
  const isDaytime = hour24 >= 6 && hour24 < 18;

  let periodInfo: (typeof ETHIOPIAN_PERIODS)[EthiopianPeriodCode] = ETHIOPIAN_PERIODS.NIGHT;

  if (hour24 === 0 && minute === 0) {
    periodInfo = ETHIOPIAN_PERIODS.MIDNIGHT;
  } else if (hour24 === 12 && minute === 0) {
    periodInfo = ETHIOPIAN_PERIODS.MIDDAY;
  } else if (hour24 >= 4 && hour24 < 6) {
    periodInfo = ETHIOPIAN_PERIODS.DAWN;
  } else if (hour24 >= 6 && hour24 < 9) {
    periodInfo = ETHIOPIAN_PERIODS.EARLY_MORNING;
  } else if (hour24 >= 9 && hour24 < 12) {
    periodInfo = ETHIOPIAN_PERIODS.LATE_MORNING;
  } else if (hour24 >= 12 && hour24 < 18) {
    periodInfo = ETHIOPIAN_PERIODS.AFTERNOON;
  } else if (hour24 >= 18 && hour24 < 21) {
    periodInfo = ETHIOPIAN_PERIODS.EVENING;
  }

  let formattedAmharic = `${periodInfo.prefix} ${ethHour}:${minStr}`;
  if (periodInfo.code === "MIDDAY" && minute === 0) {
    formattedAmharic = "እኩለ ቀን";
  } else if (periodInfo.code === "MIDNIGHT" && minute === 0) {
    formattedAmharic = "እኩለ ሌሊት";
  }

  return {
    hour: ethHour,
    minute,
    second,
    periodCode: periodInfo.code,
    periodAmharic: periodInfo.amharic,
    prefixAmharic: periodInfo.prefix,
    periodEnglish: periodInfo.english,
    formattedAmharic,
    formattedCompact: `${ethHour}:${minStr} ET (${periodInfo.english})`,
    isDaytime,
  };
}
