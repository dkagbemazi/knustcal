"use client";

import { useState } from "react";
import { Course, DAYS } from "@/lib/types";
import CourseBlock from "./CourseBlock";

export default function DayView({ courses }: { courses: Course[] }) {
  const today = new Date().toLocaleDateString("en-US", { weekday: "long" });
  const initialDay = DAYS.includes(today) ? today : "Monday";
  const [selectedDay, setSelectedDay] = useState(initialDay);

  const dayCourses = courses
    .filter((c) => c.day === selectedDay)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));

  return (
    <div>
      {/* Day tabs */}
      <div className="flex gap-1 mb-4 overflow-x-auto pb-1">
        {DAYS.map((day) => (
          <button
            key={day}
            onClick={() => setSelectedDay(day)}
            className={`px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-colors ${
              selectedDay === day
                ? "bg-blue-600 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            {day.slice(0, 3)}
          </button>
        ))}
      </div>

      {/* Course list */}
      {dayCourses.length === 0 ? (
        <div className="text-center py-8 text-gray-400">
          No classes on {selectedDay}
        </div>
      ) : (
        <div className="space-y-3">
          {dayCourses.map((course, idx) => (
            <div key={`${course.courseCode}-${course.startTime}-${idx}`} className="flex gap-3">
              <div className="w-16 shrink-0 text-right pt-3">
                <div className="text-sm font-medium text-gray-700">
                  {course.startTime}
                </div>
                <div className="text-xs text-gray-400">{course.endTime}</div>
              </div>
              <div className="flex-1">
                <CourseBlock course={course} compact />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
