"use client";

import { useMemo } from "react";
import { Course } from "@/lib/types";
import {
  clashKey,
  fmtDuration,
  fmtTime,
  groupConsecutive,
  toMinutes,
} from "@/lib/format";
import CourseChip from "./CourseChip";
import { Icon } from "./Icon";

export default function Agenda({
  courses,
  onCourseClick,
  clashKeys,
}: {
  courses: Course[];
  onCourseClick?: (c: Course) => void;
  clashKeys?: Set<string>;
}) {
  const sorted = useMemo(() => groupConsecutive(courses), [courses]);

  if (sorted.length === 0) {
    return (
      <div className="empty">
        <div className="empty-emoji">
          <Icon.Sparkle />
        </div>
        <div className="empty-title">Free day</div>
        <div className="empty-sub">No classes scheduled.</div>
      </div>
    );
  }

  const rows: React.ReactNode[] = [];
  for (let i = 0; i < sorted.length; i++) {
    const c = sorted[i];
    rows.push(
      <div className="agenda-row" key={`c-${i}`}>
        <div className="agenda-time mono">
          <div>{fmtTime(c.startTime)}</div>
          <div className="end">{fmtTime(c.endTime)}</div>
        </div>
        <CourseChip
          course={c}
          onClick={() => onCourseClick?.(c)}
          clash={clashKeys?.has(clashKey(c)) ?? false}
        />
      </div>
    );
    const next = sorted[i + 1];
    if (next) {
      const gap = toMinutes(next.startTime) - toMinutes(c.endTime);
      if (gap >= 30) {
        rows.push(
          <div className="agenda-gap" key={`g-${i}`}>
            <div className="agenda-gap-label mono">{fmtDuration(gap)}</div>
            <div className="agenda-gap-line" />
          </div>
        );
      }
    }
  }

  return <div className="agenda">{rows}</div>;
}
