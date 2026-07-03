import { Course, Exam, SemesterConfig } from "./types";
import { groupConsecutive } from "./format";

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

// Two reminders per class: 1 day before and 30 minutes before.
function alarmLines(course: Course): string[] {
  const summary = `${course.courseCode}${course.courseName ? " – " + course.courseName : ""}`;
  const mk = (trigger: string, label: string) => [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcal(`${label}: ${summary} @ ${course.venue}`)}`,
    `TRIGGER:${trigger}`,
    "END:VALARM",
  ];
  return [...mk("-P1D", "Tomorrow"), ...mk("-PT30M", "In 30 min")];
}

function eventLines(
  course: Course,
  uid: string,
  startDate: string,
  untilDate: string
): string[] {
  return [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `SUMMARY:${escapeIcal(course.courseCode)}${course.courseName ? " – " + escapeIcal(course.courseName) : ""}`,
    `DTSTART:${formatDateTimeLocal(startDate, course.startTime)}`,
    `DTEND:${formatDateTimeLocal(startDate, course.endTime)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${DAY_RRULE[course.day]};UNTIL=${formatDateUTC(untilDate)}`,
    `LOCATION:${escapeIcal(course.venue)}`,
    `DESCRIPTION:Lecturer: ${escapeIcal(course.lecturer)}\\nCourse Code: ${escapeIcal(course.courseCode)}`,
    ...alarmLines(course),
    "END:VEVENT",
  ];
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
    `X-WR-CALNAME:${escapeIcal(programName)} Year ${year}`,
  ];

  // Group per day so consecutive same-course periods (e.g. 8:00-8:55 + 9:00-9:55)
  // become a single calendar event (8:00-9:55) with a single set of reminders.
  const byDay: Record<string, Course[]> = {};
  for (const c of courses) {
    if (DAY_OFFSETS[c.day] === undefined) continue;
    (byDay[c.day] ||= []).push(c);
  }

  for (const day of Object.keys(byDay)) {
    const merged = groupConsecutive(byDay[day]);

    for (const course of merged) {
      const uidBase = `${programCode.toLowerCase()}-${course.courseCode.replace(/\s+/g, "").toLowerCase()}-${course.day.toLowerCase()}-${course.startTime.replace(":", "")}`;

      // Block 1: teachingStart → day before midsem
      const block1Start = getFirstOccurrence(config.teachingStart, course.day);
      const block1Until = addDays(config.midsemStart, -1);
      lines.push(
        ...eventLines(course, `${uidBase}-block1@knustcal`, block1Start, block1Until)
      );

      // Block 2: teachingResumes → teachingEnd
      const block2Start = getFirstOccurrence(config.teachingResumes, course.day);
      const block2Until = config.teachingEnd;
      lines.push(
        ...eventLines(course, `${uidBase}-block2@knustcal`, block2Start, block2Until)
      );
    }
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}

// Two reminders per exam: 1 day before and 30 minutes before.
function examAlarmLines(exam: Exam, summary: string): string[] {
  const mk = (trigger: string, label: string) => [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcal(`${label}: ${summary} @ ${exam.venue || "venue TBA"}`)}`,
    `TRIGGER:${trigger}`,
    "END:VALARM",
  ];
  return [...mk("-P1D", "Exam tomorrow"), ...mk("-PT30M", "Exam in 30 min")];
}

export function generateExamIcal(
  exams: Exam[],
  programCode: string,
  year: number,
  programName: string,
  examType: string
): string {
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KNUSTCal//Exam Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcal(programName)} Year ${year} ${escapeIcal(examType)} Exams`,
  ];

  for (const exam of exams) {
    if (!exam.date || !exam.startTime || !exam.endTime) continue;

    const summary = `${exam.courseCode} Exam${exam.courseName ? " – " + exam.courseName : ""}`;
    const uid = `exam-${programCode.toLowerCase()}-${year}-${exam.courseCode.replace(/\s+/g, "").toLowerCase()}-${exam.date.replace(/-/g, "")}@knustcal`;

    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${uid}`);
    lines.push(`SUMMARY:${escapeIcal(summary)}`);
    lines.push(`DTSTART:${formatDateTimeLocal(exam.date, exam.startTime)}`);
    lines.push(`DTEND:${formatDateTimeLocal(exam.date, exam.endTime)}`);
    if (exam.venue) lines.push(`LOCATION:${escapeIcal(exam.venue)}`);
    const descParts = [
      `Course Code: ${exam.courseCode}`,
      exam.examiner ? `Examiner: ${exam.examiner}` : "",
      exam.session ? `Session ${exam.session}` : "",
      `${examType} Exam`,
    ].filter(Boolean);
    lines.push(`DESCRIPTION:${escapeIcal(descParts.join("\n"))}`);
    lines.push(...examAlarmLines(exam, summary));
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return lines.join("\r\n");
}
