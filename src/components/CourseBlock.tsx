"use client";

import { Course } from "@/lib/types";

const COLORS = [
  "bg-blue-100 border-blue-300 text-blue-900",
  "bg-green-100 border-green-300 text-green-900",
  "bg-purple-100 border-purple-300 text-purple-900",
  "bg-orange-100 border-orange-300 text-orange-900",
  "bg-pink-100 border-pink-300 text-pink-900",
  "bg-teal-100 border-teal-300 text-teal-900",
  "bg-indigo-100 border-indigo-300 text-indigo-900",
  "bg-yellow-100 border-yellow-300 text-yellow-900",
  "bg-red-100 border-red-300 text-red-900",
  "bg-cyan-100 border-cyan-300 text-cyan-900",
];

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash);
}

export default function CourseBlock({
  course,
  compact = false,
}: {
  course: Course;
  compact?: boolean;
}) {
  const colorClass = COLORS[hashCode(course.courseCode) % COLORS.length];

  if (compact) {
    return (
      <div className={`p-3 rounded-lg border ${colorClass}`}>
        <div className="font-semibold text-sm">{course.courseCode}</div>
        {course.courseName && (
          <div className="text-xs mt-0.5 opacity-80">{course.courseName}</div>
        )}
        <div className="text-xs mt-1 opacity-70">{course.venue}</div>
        <div className="text-xs opacity-70">{course.lecturer}</div>
      </div>
    );
  }

  return (
    <div className={`p-2 rounded border text-xs ${colorClass} overflow-hidden`}>
      <div className="font-bold leading-tight">{course.courseCode}</div>
      {course.courseName && (
        <div className="opacity-80 leading-tight">{course.courseName}</div>
      )}
      <div className="mt-0.5 opacity-70">{course.venue}</div>
      <div className="opacity-70 truncate">{course.lecturer}</div>
    </div>
  );
}
