import { Course, SemesterConfig } from "./types";

const DAY_OFFSETS: Record<string, number> = {
  Monday: 0,
  Tuesday: 1,
  Wednesday: 2,
  Thursday: 3,
  Friday: 4,
};

const DAY_RRULE: Record<string, string> = {
  Monday: "MO",
  Tuesday: "TU",
  Wednesday: "WE",
  Thursday: "TH",
  Friday: "FR",
};

function formatDateTimeLocal(dateStr: string, time: string): string {
  const [y, m, d] = dateStr.split("-");
  const [h, min] = time.split(":");
  return `${y}${m.padStart(2, "0")}${d.padStart(2, "0")}T${h.padStart(2, "0")}${min.padStart(2, "0")}00`;
}

function formatDateUTC(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}${m.padStart(2, "0")}${d.padStart(2, "0")}T235959Z`;
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00");
  d.setDate(d.getDate() + days);
  return d.toISOString().split("T")[0];
}

function getDayOfWeek(dateStr: string): number {
  const d = new Date(dateStr + "T00:00:00");
  return d.getDay(); // 0=Sun, 1=Mon, ...
}

function getFirstOccurrence(semesterStart: string, dayName: string): string {
  const startDow = getDayOfWeek(semesterStart); // 0=Sun
  const targetJs = DAY_OFFSETS[dayName] + 1; // Mon=1, Tue=2, Wed=3, Thu=4, Fri=5
  let diff = targetJs - startDow;
  if (diff < 0) diff += 7;
  return addDays(semesterStart, diff);
}

function escapeIcal(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}

export function generateIcal(
  courses: Course[],
  programCode: string,
  year: number,
  programName: string,
  config: SemesterConfig
): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KNUSTCal//Class Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${programName} Year ${year}`,
  ];

  for (const course of courses) {
    const dayOffset = DAY_OFFSETS[course.day];
    if (dayOffset === undefined) continue;

    const uid_base = `${programCode.toLowerCase()}-${course.courseCode.replace(/\s+/g, "").toLowerCase()}-${course.day.toLowerCase()}-${course.startTime.replace(":", "")}`;

    // Block 1: teachingStart to midsemStart (day before midsem)
    const block1Start = getFirstOccurrence(config.teachingStart, course.day);
    const block1UntilDate = addDays(config.midsemStart, -1);

    // Block 2: teachingResumes to teachingEnd
    const block2Start = getFirstOccurrence(config.teachingResumes, course.day);
    const block2UntilDate = config.teachingEnd;

    // Block 1 VEVENT
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid_base}-block1@knustcal`);
    lines.push(
      `SUMMARY:${escapeIcal(course.courseCode)}${course.courseName ? " – " + escapeIcal(course.courseName) : ""}`
    );
    lines.push(`DTSTART:${formatDateTimeLocal(block1Start, course.startTime)}`);
    lines.push(`DTEND:${formatDateTimeLocal(block1Start, course.endTime)}`);
    lines.push(
      `RRULE:FREQ=WEEKLY;BYDAY=${DAY_RRULE[course.day]};UNTIL=${formatDateUTC(block1UntilDate)}`
    );
    lines.push(`LOCATION:${escapeIcal(course.venue)}`);
    lines.push(
      `DESCRIPTION:Lecturer: ${escapeIcal(course.lecturer)}\\nCourse Code: ${escapeIcal(course.courseCode)}`
    );
    lines.push("END:VEVENT");

    // Block 2 VEVENT
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid_base}-block2@knustcal`);
    lines.push(
      `SUMMARY:${escapeIcal(course.courseCode)}${course.courseName ? " – " + escapeIcal(course.courseName) : ""}`
    );
    lines.push(`DTSTART:${formatDateTimeLocal(block2Start, course.startTime)}`);
    lines.push(`DTEND:${formatDateTimeLocal(block2Start, course.endTime)}`);
    lines.push(
      `RRULE:FREQ=WEEKLY;BYDAY=${DAY_RRULE[course.day]};UNTIL=${formatDateUTC(block2UntilDate)}`
    );
    lines.push(`LOCATION:${escapeIcal(course.venue)}`);
    lines.push(
      `DESCRIPTION:Lecturer: ${escapeIcal(course.lecturer)}\\nCourse Code: ${escapeIcal(course.courseCode)}`
    );
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
