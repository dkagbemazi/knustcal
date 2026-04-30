"use client";

import { CSSProperties } from "react";
import { courseHue, EnrichedCourse, fmtTimeRange } from "@/lib/format";

export default function UpNextCard({
  course,
  isCurrent,
}: {
  course: EnrichedCourse | null;
  isCurrent: boolean;
}) {
  if (!course) {
    return (
      <div className="upnext" style={{ "--hue": 252 } as CSSProperties}>
        <div className="upnext-eyebrow">No more classes</div>
        <div className="upnext-name" style={{ marginTop: 12 }}>
          Enjoy the rest of your day.
        </div>
      </div>
    );
  }
  const hue = courseHue(course.courseCode);
  const whenLabel = isCurrent
    ? "Happening now"
    : course._when === "today"
      ? "Up next today"
      : course._when === "tomorrow"
        ? "Tomorrow"
        : `Next on ${course._when}`;

  return (
    <div className="upnext" style={{ "--hue": hue } as CSSProperties}>
      <div className="upnext-eyebrow">
        {isCurrent && <span className="upnext-pulse" />}
        {whenLabel}
      </div>
      <div className="upnext-code mono">{course.courseCode}</div>
      <div className="upnext-name">{course.courseName || course.courseCode}</div>
      <div className="upnext-meta">
        <div className="upnext-meta-item">
          <div className="label">Time</div>
          <div className="value mono">
            {fmtTimeRange(course.startTime, course.endTime)}
          </div>
        </div>
        <div className="upnext-meta-item">
          <div className="label">Venue</div>
          <div className="value">{course.venue}</div>
        </div>
        {course.lecturer && (
          <div className="upnext-meta-item">
            <div className="label">Lecturer</div>
            <div
              className="value"
              style={{
                maxWidth: 130,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {course.lecturer}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
