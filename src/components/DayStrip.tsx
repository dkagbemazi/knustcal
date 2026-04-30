"use client";

import { DAYS } from "@/lib/types";
import { DAYS_SHORT } from "@/lib/format";

export default function DayStrip({
  counts,
  selected,
  onSelect,
  todayName,
}: {
  counts: Record<string, number>;
  selected: string;
  onSelect: (day: string) => void;
  todayName: string;
}) {
  // Generate fake "this week" dates anchored to Monday Jan 15 2024 (the demo semester start)
  const weekStart = new Date(2024, 0, 15);

  return (
    <div className="day-strip">
      {DAYS.map((day, i) => {
        const isActive = day === selected;
        const isToday = day === todayName;
        const date = new Date(weekStart);
        date.setDate(date.getDate() + i);
        return (
          <button
            key={day}
            className={`day-pill ${isActive ? "is-active" : ""} ${
              isToday && !isActive ? "is-today" : ""
            }`}
            onClick={() => onSelect(day)}
          >
            <div className="d-name">{DAYS_SHORT[i]}</div>
            <div className="d-num mono">{date.getDate()}</div>
            <div className="d-count">
              {counts[day] || 0} {counts[day] === 1 ? "class" : "classes"}
            </div>
          </button>
        );
      })}
    </div>
  );
}
