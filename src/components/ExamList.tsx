"use client";

import { CSSProperties } from "react";
import { Exam } from "@/lib/types";
import {
  courseHue,
  daysUntil,
  fmtExamDate,
  fmtTimeRange,
} from "@/lib/format";
import { Icon } from "./Icon";

function CountdownPill({ dateStr }: { dateStr: string }) {
  const d = daysUntil(dateStr);
  let text: string;
  if (d < 0) text = "Done";
  else if (d === 0) text = "Today";
  else if (d === 1) text = "Tomorrow";
  else text = `${d} days`;
  return (
    <span className={`exam-countdown ${d < 0 ? "is-past" : d <= 1 ? "is-soon" : ""}`}>
      {text}
    </span>
  );
}

export default function ExamList({
  exams,
  onExamClick,
}: {
  exams: Exam[];
  onExamClick?: (e: Exam) => void;
}) {
  if (exams.length === 0) {
    return (
      <div className="empty">
        <div className="empty-emoji">
          <Icon.Sparkle />
        </div>
        <div className="empty-title">No exams found</div>
        <div className="empty-sub">
          No papers are listed for this program and year yet.
        </div>
      </div>
    );
  }

  // Group by date, preserving chronological order.
  const sorted = [...exams].sort(
    (a, b) =>
      a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
  );
  const groups: { date: string; dayExams: Exam[] }[] = [];
  for (const e of sorted) {
    let group = groups[groups.length - 1];
    if (!group || group.date !== e.date) {
      group = { date: e.date, dayExams: [] };
      groups.push(group);
    }
    group.dayExams.push(e);
  }

  return (
    <div className="exam-list">
      {groups.map(({ date, dayExams }) => {
        const { label } = fmtExamDate(date);
        return (
          <div key={date} className="exam-day">
            <div className="exam-day-head">
              <span className="exam-day-label mono">{label}</span>
              <CountdownPill dateStr={date} />
            </div>
            <div className="exam-day-body">
              {dayExams.map((exam, i) => {
                const hue = courseHue(exam.courseCode);
                return (
                  <button
                    key={`${exam.courseCode}-${i}`}
                    className="exam-card"
                    style={{ "--hue": hue } as CSSProperties}
                    onClick={() => onExamClick?.(exam)}
                    type="button"
                  >
                    <div className="exam-card-row">
                      <span className="chip-code mono">{exam.courseCode}</span>
                      <span className="exam-time mono">
                        {fmtTimeRange(exam.startTime, exam.endTime)}
                      </span>
                    </div>
                    {exam.courseName && (
                      <div className="chip-name">{exam.courseName}</div>
                    )}
                    <div className="chip-meta">
                      {exam.venue && (
                        <span className="chip-meta-item">
                          <Icon.Pin /> {exam.venue}
                        </span>
                      )}
                      {exam.examiner && (
                        <span className="chip-meta-item">
                          <Icon.User /> {exam.examiner}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
