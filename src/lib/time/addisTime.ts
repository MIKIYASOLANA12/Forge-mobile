import { convertToEthiopianTraditionalTime, type EthiopianTimeResult } from "./ethiopianTime";

export const TIMEZONE = "Africa/Addis_Ababa";
export const ADDIS_OFFSET_MS = 3 * 60 * 60 * 1000;
export const DAY_OPEN_HOUR = 5; // 05:00 AM Addis cycle boundary

export interface AddisTimeComponents {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
  dayOfWeek: number; // 0 = Sunday .. 6 = Saturday
  formatted12h: string;
  formatted24h: string;
  dateKey: string;
  cycleDateKey: string;
  ethiopianTime: EthiopianTimeResult;
}

export function getAddisTimeComponents(customDate?: Date): AddisTimeComponents {
  const instantMs = customDate ? customDate.getTime() : Date.now();
  const addisShifted = new Date(instantMs + ADDIS_OFFSET_MS);

  const year = addisShifted.getUTCFullYear();
  const month = addisShifted.getUTCMonth() + 1;
  const day = addisShifted.getUTCDate();
  const hour = addisShifted.getUTCHours();
  const minute = addisShifted.getUTCMinutes();
  const second = addisShifted.getUTCSeconds();
  const dayOfWeek = addisShifted.getUTCDay();

  const h12 = hour % 12 === 0 ? 12 : hour % 12;
  const ampm = hour >= 12 ? "PM" : "AM";
  const formatted12h = `${h12}:${String(minute).padStart(2, "0")} ${ampm}`;
  const formatted24h = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  const dateKey = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  // Active Forge day cycle starts at 05:00 AM Addis time
  let cycleDate = new Date(Date.UTC(year, month - 1, day));
  if (hour < DAY_OPEN_HOUR) {
    cycleDate = new Date(Date.UTC(year, month - 1, day - 1));
  }
  const cycleDateKey = `${cycleDate.getUTCFullYear()}-${String(cycleDate.getUTCMonth() + 1).padStart(2, "0")}-${String(cycleDate.getUTCDate()).padStart(2, "0")}`;

  return {
    year,
    month,
    day,
    hour,
    minute,
    second,
    dayOfWeek,
    formatted12h,
    formatted24h,
    dateKey,
    cycleDateKey,
    ethiopianTime: convertToEthiopianTraditionalTime(hour, minute, second),
  };
}

export function getCurrentAddisDateKey(customDate?: Date): string {
  return getAddisTimeComponents(customDate).cycleDateKey;
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + deltaDays));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

export function getDayOfWeekForDateKey(dateKey: string): number {
  const [y, m, d] = dateKey.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function getLastNDateKeys(days: number, endDateKey?: string): string[] {
  const anchor = endDateKey ?? getCurrentAddisDateKey();
  const keys: string[] = [];
  for (let i = days - 1; i >= 0; i--) {
    keys.push(shiftDateKey(anchor, -i));
  }
  return keys;
}

export const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"] as const;
export const DAY_SHORT_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
