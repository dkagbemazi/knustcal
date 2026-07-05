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

// Ghana runs on UTC year-round (no DST), so local wall-clock time == UTC.
// Emitting UTC ("Z") timestamps keeps DTSTART and RRULE UNTIL in the same
// time form, as RFC 5545 requires, and removes floating-time ambiguity.
function formatDateTimeUTC(dateStr: string, time: string): string {
  const [y, m, d] = dateStr.split("-");
  const [h, min] = time.split(":");
  return `${y}${m.padStart(2, "0")}${d.padStart(2, "0")}T${h.padStart(2, "0")}${min.padStart(2, "0")}00Z`;
}

function formatDateUTC(dateStr: string): string {
  const [y, m, d] = dateStr.split("-");
  return `${y}${m.padStart(2, "0")}${d.padStart(2, "0")}T235959Z`;
}

// DTSTAMP is REQUIRED on every VEVENT by RFC 5545. Computed once per
// generation; value is the moment the feed was produced.
function dtstampNow(): string {
  return new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

function addDays(dateStr: string, days: number): string {
  const d = new Date(dateStr + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().split("T")[0];
}

function getDayOfWeek(dateStr: string): number {
  return new Date(dateStr + "T00:00:00Z").getUTCDay(); // 0=Sun, 1=Mon, ...
}

function getFirstOccurrence(semesterStart: string, dayName: string): string {
  const startDow = getDayOfWeek(semesterStart); // 0=Sun
  const targetJs = DAY_OFFSETS[dayName] + 1; // Mon=1 ... Fri=5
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

// RFC 5545 §3.1: content lines longer than 75 octets MUST be folded with
// CRLF + single space. Splits on UTF-8 octet count without breaking
// multi-byte characters.
const encoder = new TextEncoder();

function foldLine(line: string): string[] {
  if (encoder.encode(line).length <= 75) return [line];
  const out: string[] = [];
  let current = "";
  let currentOctets = 0;
  // First line gets 75 octets; continuation lines get 74 (space prefix).
  let limit = 75;
  for (const ch of line) {
    const chOctets = encoder.encode(ch).length;
    if (currentOctets + chOctets > limit) {
      out.push(current);
      current = " " + ch;
      currentOctets = 1 + chOctets;
      limit = 75;
    } else {
      current += ch;
      currentOctets += chOctets;
    }
  }
  if (current) out.push(current);
  return out;
}

function serialize(lines: string[]): string {
  const folded: string[] = [];
  for (const line of lines) {
    folded.push(...foldLine(line));
  }
  return folded.join("\r\n");
}

// Two reminders per class: 1 day before and 30 minutes before.
// NOTE: Apple Calendar and Outlook honor these. Google Calendar strips
// VALARMs from URL-subscribed calendars — Google users must enable
// per-calendar notifications in Google Calendar settings instead (the
// export sheet walks them through it).
function alarmLines(summary: string, venue: string, labels: [string, string]): string[] {
  const mk = (trigger: string, label: string) => [
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcal(`${label}: ${summary} @ ${venue || "venue TBA"}`)}`,
    `TRIGGER:${trigger}`,
    "END:VALARM",
  ];
  return [...mk("-P1D", labels[0]), ...mk("-PT30M", labels[1])];
}

function eventLines(
  course: Course,
  uid: string,
  startDate: string,
  untilDate: string,
  dtstamp: string
): string[] {
  const summary = `${course.courseCode}${course.courseName ? " – " + course.courseName : ""}`;
  return [
    "BEGIN:VEVENT",
    `UID:${uid}`,
    `DTSTAMP:${dtstamp}`,
    `SUMMARY:${escapeIcal(summary)}`,
    `DTSTART:${formatDateTimeUTC(startDate, course.startTime)}`,
    `DTEND:${formatDateTimeUTC(startDate, course.endTime)}`,
    `RRULE:FREQ=WEEKLY;BYDAY=${DAY_RRULE[course.day]};UNTIL=${formatDateUTC(untilDate)}`,
    `LOCATION:${escapeIcal(course.venue)}`,
    `DESCRIPTION:${escapeIcal(`Lecturer: ${course.lecturer}\nCourse Code: ${course.courseCode}`)}`,
    ...alarmLines(summary, course.venue, ["Tomorrow", "In 30 min"]),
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
  const dtstamp = dtstampNow();
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KNUSTCal//Class Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcal(programName)} Year ${year}`,
    "X-WR-TIMEZONE:Africa/Accra",
    // Hint calendar clients to re-poll twice a day so revisions land fast.
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];

  // Group per day so consecutive same-course periods (e.g. 8:00-8:55 +
  // 9:00-9:55) become a single calendar event with one set of reminders.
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
        ...eventLines(course, `${uidBase}-block1@knustcal`, block1Start, block1Until, dtstamp)
      );

      // Block 2: teachingResumes → teachingEnd
      const block2Start = getFirstOccurrence(config.teachingResumes, course.day);
      const block2Until = config.teachingEnd;
      lines.push(
        ...eventLines(course, `${uidBase}-block2@knustcal`, block2Start, block2Until, dtstamp)
      );
    }
  }

  lines.push("END:VCALENDAR");
  return serialize(lines);
}

export function generateExamIcal(
  exams: Exam[],
  programCode: string,
  year: number,
  programName: string,
  examType: string
): string {
  const dtstamp = dtstampNow();
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//KNUSTCal//Exam Schedule//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcal(programName)} Year ${year} ${escapeIcal(examType)} Exams`,
    "X-WR-TIMEZONE:Africa/Accra",
    "REFRESH-INTERVAL;VALUE=DURATION:PT12H",
    "X-PUBLISHED-TTL:PT12H",
  ];

  for (const exam of exams) {
    if (!exam.date || !exam.startTime || !exam.endTime) continue;

    const summary = `${exam.courseCode} Exam${exam.courseName ? " – " + exam.courseName : ""}`;
    const uid = `exam-${programCode.toLowerCase()}-${year}-${exam.courseCode.replace(/\s+/g, "").toLowerCase()}-${exam.date.replace(/-/g, "")}@knustcal`;

    const descParts = [
      `Course Code: ${exam.courseCode}`,
      exam.examiner ? `Examiner: ${exam.examiner}` : "",
      exam.session ? `Session ${exam.session}` : "",
      `${examType} Exam`,
    ].filter(Boolean);

    lines.push(
      "BEGIN:VEVENT",
      `UID:${uid}`,
      `DTSTAMP:${dtstamp}`,
      `SUMMARY:${escapeIcal(summary)}`,
      `DTSTART:${formatDateTimeUTC(exam.date, exam.startTime)}`,
      `DTEND:${formatDateTimeUTC(exam.date, exam.endTime)}`
    );
    if (exam.venue) lines.push(`LOCATION:${escapeIcal(exam.venue)}`);
    lines.push(
      `DESCRIPTION:${escapeIcal(descParts.join("\n"))}`,
      ...alarmLines(summary, exam.venue, ["Exam tomorrow", "Exam in 30 min"]),
      "END:VEVENT"
    );
  }

  lines.push("END:VCALENDAR");
  return serialize(lines);
}
