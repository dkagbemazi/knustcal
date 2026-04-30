"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Course } from "@/lib/types";
import {
  classesPerDay,
  currentDayName,
  findCurrentClass,
  findNextClass,
} from "@/lib/format";
import TopBar from "@/components/TopBar";
import UpNextCard from "@/components/UpNextCard";
import DayStrip from "@/components/DayStrip";
import Agenda from "@/components/Agenda";
import WeekMap from "@/components/WeekMap";
import CourseSheet from "@/components/CourseSheet";
import ExportSheet from "@/components/ExportSheet";
import { Icon } from "@/components/Icon";

export default function ScheduleView({
  programCode,
  programName,
  year,
  courses,
  semesterLabel,
}: {
  programCode: string;
  programName: string;
  year: number;
  courses: Course[];
  semesterLabel: string;
}) {
  const router = useRouter();
  const today = currentDayName();
  const [selectedDay, setSelectedDay] = useState(today);
  const [layout, setLayout] = useState<"agenda" | "week">("agenda");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [exportOpen, setExportOpen] = useState(false);

  const counts = useMemo(() => classesPerDay(courses), [courses]);
  const dayCourses = useMemo(
    () => courses.filter((c) => c.day === selectedDay),
    [courses, selectedDay]
  );

  // Up Next — based on real "now"; if today has no classes, look forward
  const current = useMemo(() => findCurrentClass(courses), [courses]);
  const next = useMemo(() => current || findNextClass(courses), [courses, current]);

  return (
    <div className="scroll-y">
      <TopBar
        title={programName}
        subtitle={`Year ${year} · ${semesterLabel}`}
        onBack={() => router.push("/")}
        rightSlot={
          <>
            <button
              className="icon-btn"
              onClick={() => setLayout(layout === "agenda" ? "week" : "agenda")}
              aria-label="Toggle layout"
            >
              {layout === "agenda" ? <Icon.Grid /> : <Icon.List />}
            </button>
            <button
              className="icon-btn"
              onClick={() => setExportOpen(true)}
              aria-label="Calendar export"
            >
              <Icon.Download />
            </button>
          </>
        }
      />

      {/* Up Next hero */}
      <UpNextCard course={next} isCurrent={!!current} />

      {/* Subscribe CTA strip */}
      <div className="todaystrip">
        <span className="todaystrip-dot" />
        <div className="todaystrip-text" style={{ flex: 1 }}>
          <strong>{courses.length} sessions</strong> this week
        </div>
        <button
          className="btn btn-outline"
          style={{ padding: "8px 12px", fontSize: 12, borderRadius: 10 }}
          onClick={() => setExportOpen(true)}
        >
          Add to calendar
        </button>
      </div>

      {layout === "agenda" ? (
        <>
          <div className="section-h">
            <div className="title">This week</div>
            <div className="meta mono">Mon – Fri</div>
          </div>
          <DayStrip
            counts={counts}
            selected={selectedDay}
            onSelect={setSelectedDay}
            todayName={today}
          />

          <div className="section-h">
            <div className="title">{selectedDay}</div>
            <div className="meta mono">
              {dayCourses.length} {dayCourses.length === 1 ? "class" : "classes"}
            </div>
          </div>

          <Agenda courses={dayCourses} onCourseClick={setSelectedCourse} />
        </>
      ) : (
        <>
          <div className="section-h">
            <div className="title">Week overview</div>
            <div className="meta mono">{courses.length} sessions</div>
          </div>
          <WeekMap courses={courses} onCourseClick={setSelectedCourse} />
        </>
      )}

      <div className="spacer-lg" />

      {selectedCourse && (
        <CourseSheet
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}

      {exportOpen && (
        <ExportSheet
          program={programCode}
          year={year}
          onClose={() => setExportOpen(false)}
        />
      )}
    </div>
  );
}
