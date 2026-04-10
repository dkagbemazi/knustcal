"use client";

import { useState, useEffect } from "react";
import { Course } from "@/lib/types";
import WeekTimeline from "@/components/WeekTimeline";
import DayView from "@/components/DayView";

export default function ScheduleView({ courses }: { courses: Course[] }) {
  const [view, setView] = useState<"day" | "week">("day");
  const [isMobile, setIsMobile] = useState(true);

  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  // Default to day view on mobile, week view on desktop
  useEffect(() => {
    setView(isMobile ? "day" : "week");
  }, [isMobile]);

  return (
    <div>
      {/* View toggle */}
      <div className="flex gap-1 mb-4">
        <button
          onClick={() => setView("day")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            view === "day"
              ? "bg-gray-900 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Day
        </button>
        <button
          onClick={() => setView("week")}
          className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
            view === "week"
              ? "bg-gray-900 text-white"
              : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Week
        </button>
      </div>

      {view === "day" ? (
        <DayView courses={courses} />
      ) : (
        <WeekTimeline courses={courses} />
      )}
    </div>
  );
}
