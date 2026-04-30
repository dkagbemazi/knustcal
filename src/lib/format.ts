import { Course, DAYS } from "./types";

export function fmtTime(hhmm: string): string {
  if (!hhmm) return "";
  const [h, m] = hhmm.split(":").map(Number);
  const period = h >= 12 ? "pm" : "am";
  const hh = h % 12 || 12;
  return m === 0 ? `${hh}${period}` : `${hh}:${String(m).padStart(2, "0")}${period}`;
}

export function fmtTimeRange(start: string, end: string): string {
  return `${fmtTime(start)} – ${fmtTime(end)}`;
}

export function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function durationMin(start: string, end: string): number {
  return toMinutes(end) - toMinutes(start);
}

export function fmtDuration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

// Deterministic hash → hue. Each course code gets a stable hue.
export function courseHue(code: string): number {
  let hash = 0;
  for (let i = 0; i < code.length; i++) {
    hash = (hash * 31 + code.charCodeAt(i)) | 0;
  }
  // Spread across the wheel, biased away from muddy yellows
  const hues = [22, 48, 142, 178, 215, 252, 290, 332];
  return hues[Math.abs(hash) % hues.length];
}

export type CourseType = "lab" | "tutorial" | "practical" | "lecture";

export function courseType(course: Course): CourseType {
  const n = (course.courseName || "").toLowerCase();
  const c = course.courseCode.toLowerCase();
  if (n.includes("lab") || course.venue.toLowerCase() === "lab") return "lab";
  if (n.includes("tut") || c.includes("tut")) return "tutorial";
  if (c.includes("(p)")) return "practical";
  return "lecture";
}

// Group consecutive same-course slots (same code, same venue, end-of-one == start-of-next)
export function groupConsecutive(courses: Course[]): Course[] {
  const sorted = [...courses].sort((a, b) => a.startTime.localeCompare(b.startTime));
  const groups: Course[] = [];
  for (const c of sorted) {
    const last = groups[groups.length - 1];
    if (
      last &&
      last.courseCode === c.courseCode &&
      last.endTime === c.startTime &&
      last.venue === c.venue
    ) {
      last.endTime = c.endTime;
    } else {
      groups.push({ ...c });
    }
  }
  return groups;
}

export function classesPerDay(courses: Course[]): Record<string, number> {
  const map: Record<string, number> = Object.fromEntries(DAYS.map((d) => [d, 0]));
  for (const c of courses) {
    if (c.day in map) map[c.day] = (map[c.day] || 0) + 1;
  }
  return map;
}

export type EnrichedCourse = Course & { _when?: string };

export function findCurrentClass(courses: Course[], now: Date = new Date()): Course | null {
  const dayName = currentDayName(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  return (
    courses.find(
      (c) =>
        c.day === dayName && toMinutes(c.startTime) <= nowMin && toMinutes(c.endTime) > nowMin
    ) || null
  );
}

export function findNextClass(
  courses: Course[],
  now: Date = new Date()
): EnrichedCourse | null {
  const dayName = currentDayName(now);
  const dayIdx = DAYS.indexOf(dayName);
  const nowMin = now.getHours() * 60 + now.getMinutes();

  // Today, after now
  if (dayIdx >= 0) {
    const todayLater = courses
      .filter((c) => c.day === dayName && toMinutes(c.startTime) >= nowMin)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (todayLater.length) return { ...todayLater[0], _when: "today" };
  }

  // Search forward through the week
  const startIdx = dayIdx >= 0 ? dayIdx : 0;
  for (let i = 1; i <= 5; i++) {
    const d = DAYS[(startIdx + i) % 5];
    const list = courses
      .filter((c) => c.day === d)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
    if (list.length) {
      const when = i === 1 ? "tomorrow" : d.toLowerCase();
      return { ...list[0], _when: when };
    }
  }
  return null;
}

export function currentDayName(now: Date = new Date()): string {
  // JS getDay: 0=Sun, 1=Mon, ..., 6=Sat
  const dow = now.getDay();
  if (dow >= 1 && dow <= 5) return DAYS[dow - 1];
  // Weekend → null-ish, return Monday as fallback
  return DAYS[0];
}

export const DAYS_SHORT = ["Mon", "Tue", "Wed", "Thu", "Fri"];
