"use client";

import { CSSProperties } from "react";
import { Course, DAYS } from "@/lib/types";
import {
  courseHue,
  DAYS_SHORT,
  durationMin,
  groupConsecutive,
  toMinutes,
} from "@/lib/format";

const START_H = 7;
const END_H = 19;
const TOTAL_MIN = (END_H - START_H) * 60;

export default function WeekMap({
  courses,
  onCourseClick,
}: {
  courses: Course[];
  onCourseClick?: (c: Course) => void;
}) {
  const hours = [8, 10, 12, 14, 16, 18];

  return (
    <div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "32px repeat(5, 1fr)",
          gap: 4,
          padding: "0 20px",
          marginBottom: 4,
        }}
      >
        <div></div>
        {DAYS_SHORT.map((d) => (
          <div
            key={d}
            style={{
              fontFamily: "var(--font-mono)",
              fontSize: 10,
              color: "var(--fg-subtle)",
              textAlign: "center",
              letterSpacing: "0.04em",
              padding: "4px 0",
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "32px repeat(5, 1fr)",
          gap: 4,
          padding: "0 20px",
        }}
      >
        <div style={{ position: "relative", height: 360 }}>
          {hours.map((h) => (
            <div
              key={h}
              style={{
                fontFamily: "var(--font-mono)",
                fontSize: 9.5,
                color: "var(--fg-faint)",
                position: "absolute",
                top: `${((h - START_H) / (END_H - START_H)) * 100}%`,
                right: 4,
                transform: "translateY(-50%)",
              }}
            >
              {h > 12 ? `${h - 12}p` : `${h}a`}
            </div>
          ))}
        </div>
        {DAYS.map((day) => {
          const dayCourses = groupConsecutive(
            courses.filter((c) => c.day === day)
          );
          return (
            <div
              key={day}
              style={{
                position: "relative",
                background: "var(--bg-sunken)",
                borderRadius: 6,
                height: 360,
              }}
            >
              {dayCourses.map((c, idx) => {
                const top =
                  ((toMinutes(c.startTime) - START_H * 60) / TOTAL_MIN) * 100;
                const height =
                  (durationMin(c.startTime, c.endTime) / TOTAL_MIN) * 100;
                const hue = courseHue(c.courseCode);
                return (
                  <button
                    key={`${c.courseCode}-${c.startTime}-${idx}`}
                    onClick={() => onCourseClick?.(c)}
                    title={`${c.courseCode} · ${c.venue}`}
                    style={
                      {
                        "--hue": hue,
                        position: "absolute",
                        left: 2,
                        right: 2,
                        top: `${top}%`,
                        height: `${height}%`,
                        borderRadius: 4,
                        background: `oklch(var(--chip-l) var(--chip-c) ${hue})`,
                        borderLeft: `2px solid oklch(var(--chip-fg-l) var(--chip-fg-c) ${hue})`,
                        padding: "2px 4px",
                        overflow: "hidden",
                        fontFamily: "var(--font-mono)",
                        fontSize: 9,
                        color: `oklch(var(--chip-fg-l) var(--chip-fg-c) ${hue})`,
                        fontWeight: 600,
                        lineHeight: 1.1,
                        textAlign: "left",
                        cursor: "pointer",
                        transition: "transform 0.15s",
                      } as CSSProperties
                    }
                  >
                    {c.courseCode.split(" ").slice(0, 2).join(" ")}
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
