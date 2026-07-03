"use client";

import { Exam } from "@/lib/types";
import {
  courseHue,
  daysUntil,
  fmtExamDate,
  fmtTimeRange,
} from "@/lib/format";
import { Icon } from "./Icon";

export default function ExamSheet({
  exam,
  onClose,
}: {
  exam: Exam | null;
  onClose: () => void;
}) {
  if (!exam) return null;
  const hue = courseHue(exam.courseCode);
  const { label } = fmtExamDate(exam.date);
  const d = daysUntil(exam.date);
  const countdown =
    d < 0 ? "Past" : d === 0 ? "Today" : d === 1 ? "Tomorrow" : `In ${d} days`;

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        <div className="sheet-h" style={{ borderBottom: "none" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "start",
              gap: 12,
            }}
          >
            <div style={{ flex: 1, minWidth: 0 }}>
              <div
                className="mono"
                style={{
                  fontSize: 12,
                  color: `oklch(60% 0.12 ${hue})`,
                  fontWeight: 600,
                  letterSpacing: "-0.01em",
                }}
              >
                {exam.courseCode}
              </div>
              <div className="sheet-title" style={{ marginTop: 4 }}>
                {exam.courseName || exam.courseCode}
              </div>
              <div className="sheet-sub">
                {label} · {fmtTimeRange(exam.startTime, exam.endTime)} · {countdown}
              </div>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon.X />
            </button>
          </div>
        </div>
        <div className="sheet-body">
          <div
            style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}
          >
            <div className="card-flat">
              <div className="field-label">Venue</div>
              <div style={{ fontWeight: 500, marginTop: 4 }}>
                {exam.venue || "TBA"}
              </div>
            </div>
            <div className="card-flat">
              <div className="field-label">Session</div>
              <div style={{ fontWeight: 500, marginTop: 4 }} className="mono">
                {exam.session ? `Session ${exam.session}` : "—"}
              </div>
            </div>
            <div className="card-flat" style={{ gridColumn: "1 / -1" }}>
              <div className="field-label">Examiner</div>
              <div style={{ fontWeight: 500, marginTop: 4 }}>
                {exam.examiner || "—"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
