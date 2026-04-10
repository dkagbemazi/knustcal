"use client";

import { Course, DAYS, timeToMinutes } from "@/lib/types";
import CourseBlock from "./CourseBlock";

const START_HOUR = 7;
const END_HOUR = 19;
const TOTAL_MINUTES = (END_HOUR - START_HOUR) * 60;

export default function WeekTimeline({ courses }: { courses: Course[] }) {
  const hours = Array.from(
    { length: END_HOUR - START_HOUR },
    (_, i) => START_HOUR + i
  );

  return (
    <div className="overflow-x-auto">
      <div className="min-w-[800px]">
        {/* Time header */}
        <div className="flex border-b border-gray-200">
          <div className="w-24 shrink-0" />
          <div className="flex-1 flex relative">
            {hours.map((h) => (
              <div
                key={h}
                className="text-xs text-gray-500 absolute"
                style={{
                  left: `${((h - START_HOUR) / (END_HOUR - START_HOUR)) * 100}%`,
                }}
              >
                {h > 12 ? `${h - 12}pm` : h === 12 ? "12pm" : `${h}am`}
              </div>
            ))}
          </div>
        </div>

        {/* Day rows */}
        {DAYS.map((day) => {
          const dayCourses = courses.filter((c) => c.day === day);
          return (
            <div key={day} className="flex border-b border-gray-100 min-h-[70px]">
              <div className="w-24 shrink-0 py-3 pr-2 text-sm font-medium text-gray-700 text-right">
                {day}
              </div>
              <div className="flex-1 relative bg-gray-50/50">
                {/* Hour gridlines */}
                {hours.map((h) => (
                  <div
                    key={h}
                    className="absolute top-0 bottom-0 border-l border-gray-100"
                    style={{
                      left: `${((h - START_HOUR) / (END_HOUR - START_HOUR)) * 100}%`,
                    }}
                  />
                ))}

                {/* Course blocks */}
                {dayCourses.map((course, idx) => {
                  const startMin = timeToMinutes(course.startTime) - START_HOUR * 60;
                  const endMin = timeToMinutes(course.endTime) - START_HOUR * 60;
                  const left = (startMin / TOTAL_MINUTES) * 100;
                  const width = ((endMin - startMin) / TOTAL_MINUTES) * 100;

                  return (
                    <div
                      key={`${course.courseCode}-${course.startTime}-${idx}`}
                      className="absolute top-1 bottom-1"
                      style={{ left: `${left}%`, width: `${width}%` }}
                    >
                      <CourseBlock course={course} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
