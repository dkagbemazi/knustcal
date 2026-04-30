"use client";

import { CSSProperties } from "react";
import { Course } from "@/lib/types";
import { courseHue, courseType, durationMin, fmtDuration } from "@/lib/format";
import { Icon } from "./Icon";

export default function CourseChip({
  course,
  onClick,
  compact = false,
}: {
  course: Course;
  onClick?: () => void;
  compact?: boolean;
}) {
  const hue = courseHue(course.courseCode);
  const type = courseType(course);
  return (
    <button
      className="chip"
      style={{ "--hue": hue } as CSSProperties}
      onClick={onClick}
      type="button"
    >
      <div className="chip-row">
        <span className="chip-code mono">{course.courseCode}</span>
        <span className="type-pill" style={{ "--hue": hue } as CSSProperties}>
          {type}
        </span>
      </div>
      {course.courseName && <div className="chip-name">{course.courseName}</div>}
      <div className="chip-meta">
        <span className="chip-meta-item">
          <Icon.Pin /> {course.venue}
        </span>
        {course.lecturer && (
          <span className="chip-meta-item">
            <Icon.User /> {course.lecturer}
          </span>
        )}
        {!compact && (
          <span className="chip-meta-item mono">
            <Icon.Clock /> {fmtDuration(durationMin(course.startTime, course.endTime))}
          </span>
        )}
      </div>
    </button>
  );
}
