"use client";

import { Course } from "@/lib/types";
import {
  courseHue,
  durationMin,
  fmtDuration,
  fmtTimeRange,
} from "@/lib/format";
import { Icon } from "./Icon";

export default function CourseSheet({
  course,
  onClose,
}: {
  course: Course | null;
  onClose: () => void;
}) {
  if (!course) return null;
  const hue = courseHue(course.courseCode);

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
                {course.courseCode}
              </div>
              <div className="sheet-title" style={{ marginTop: 4 }}>
                {course.courseName || course.courseCode}
              </div>
              <div className="sheet-sub">
                {course.day} · {fmtTimeRange(course.startTime, course.endTime)}
              </div>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon.X />
            </button>
          </div>
        </div>
        <div className="sheet-body">
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "1fr 1fr",
              gap: 8,
            }}
          >
            <div className="card-flat">
              <div className="field-label">Venue</div>
              <div style={{ fontWeight: 500, marginTop: 4 }}>{course.venue}</div>
            </div>
            <div className="card-flat">
              <div className="field-label">Duration</div>
              <div
                style={{ fontWeight: 500, marginTop: 4 }}
                className="mono"
              >
                {fmtDuration(durationMin(course.startTime, course.endTime))}
              </div>
            </div>
            <div className="card-flat" style={{ gridColumn: "1 / -1" }}>
              <div className="field-label">Lecturer</div>
              <div style={{ fontWeight: 500, marginTop: 4 }}>
                {course.lecturer || "—"}
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
