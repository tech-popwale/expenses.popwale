import { format, isValid, parseISO } from "date-fns";

export function projectDate(value: string) {
  const date = parseISO(value);
  return isValid(date) ? date : undefined;
}

export function changeProjectDate(value: string, day: Date) {
  const current = projectDate(value);
  const next = new Date(day);
  next.setHours(current?.getHours() ?? 0, current?.getMinutes() ?? 0, 0, 0);
  return format(next, "yyyy-MM-dd'T'HH:mm");
}

export function changeProjectTime(value: string, time: string) {
  const current = projectDate(value);
  if (!current || !/^\d{2}:\d{2}$/.test(time)) return value;
  const [hours, minutes] = time.split(":").map(Number);
  if (hours === undefined || minutes === undefined || hours > 23 || minutes > 59) return value;
  current.setHours(hours, minutes, 0, 0);
  return format(current, "yyyy-MM-dd'T'HH:mm");
}