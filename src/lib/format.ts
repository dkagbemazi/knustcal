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

const MONTHS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

// "2026-07-06" -> { weekday: "Mon", day: 6, month: "Jul", label: "Mon, 6 Jul" }
export function fmtExamDate(dateStr: string): {
  weekday: string;
  day: number;
  month: string;
  label: string;
} {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  const weekday = WEEKDAYS[dt.getDay()];
  const month = MONTHS[m - 1];
  return { weekday, day: d, month, label: `${weekday}, ${d} ${month}` };
}

// Days from today until an exam date (0 = today, 1 = tomorrow, negative = past).
export function daysUntil(dateStr: string, now: Date = new Date()): number {
  const [y, m, d] = dateStr.split("-").map(Number);
  const target = new Date(y, m - 1, d).getTime();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  return Math.round((target - today) / 86400000);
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

// Largest gap (minutes) between two periods still treated as the same continuous
// class. KNUST periods run e.g. 8:00-8:55 then 9:00-9:55 — a 5-minute changeover —
// so back-to-back periods are never exactly adjacent. 10 minutes catches the
// changeover but excludes real breaks (the next block starts 30+ min later).
const CONSECUTIVE_GAP_MAX = 10;

// Group consecutive same-course slots into one block. Same course code and venue,
// with the next period starting within CONSECUTIVE_GAP_MAX minutes of this one ending.
export function groupConsecutive(courses: Course[]): Course[] {
  const sorted = [...courses].sort((a, b) =>
    a.startTime.localeCompare(b.startTime)
  );
  const groups: Course[] = [];
  for (const c of sorted) {
    const last = groups[groups.length - 1];
    const gap = last ? toMinutes(c.startTime) - toMinutes(last.endTime) : Infinity;
    if (
      last &&
      last.courseCode === c.courseCode &&
      last.venue === c.venue &&
      gap >= 0 &&
      gap <= CONSECUTIVE_GAP_MAX
    ) {
      last.endTime = c.endTime;
    } else {
      groups.push({ ...c });
    }
  }
  return groups;
}

// Count classes per day AFTER grouping consecutive periods, so a course meeting
// two back-to-back periods counts as one class — matching what the user sees.
export function classesPerDay(courses: Course[]): Record<string, number> {
  const byDay: Record<string, Course[]> = Object.fromEntries(
    DAYS.map((d) => [d, [] as Course[]])
  );
  for (const c of courses) {
    if (c.day in byDay) byDay[c.day].push(c);
  }
  const map: Record<string, number> = {};
  for (const d of DAYS) {
    map[d] = groupConsecutive(byDay[d]).length;
  }
  return map;
}

// Total distinct classes across the week, with consecutive periods grouped.
export function totalClasses(courses: Course[]): number {
  const counts = classesPerDay(courses);
  return Object.values(counts).reduce((a, b) => a + b, 0);
}

export function clashKey(c: Course): string {
  return `${c.day}|${c.courseCode}|${c.startTime}`;
}

// Find overlapping class blocks (same day, time ranges intersect), computed
// on grouped blocks so back-to-back periods of one course never self-clash.
// Returns the clashKey of every block involved in at least one overlap.
export function findClashKeys(courses: Course[]): Set<string> {
  const keys = new Set<string>();
  for (const day of DAYS) {
    const blocks = groupConsecutive(courses.filter((c) => c.day === day));
    for (let i = 0; i < blocks.length; i++) {
      for (let j = i + 1; j < blocks.length; j++) {
        const a = blocks[i];
        const b = blocks[j];
        if (
          toMinutes(a.startTime) < toMinutes(b.endTime) &&
          toMinutes(b.startTime) < toMinutes(a.endTime)
        ) {
          keys.add(clashKey(a));
          keys.add(clashKey(b));
        }
      }
    }
  }
  return keys;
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
