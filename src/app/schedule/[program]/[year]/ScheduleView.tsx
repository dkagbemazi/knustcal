"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Course, DAYS, Exam } from "@/lib/types";
import {
  classesPerDay,
  currentDayName,
  daysUntil,
  findClashKeys,
  findCurrentClass,
  findNextClass,
  groupConsecutive,
  totalClasses,
} from "@/lib/format";
import TopBar from "@/components/TopBar";
import UpNextCard from "@/components/UpNextCard";
import DayStrip from "@/components/DayStrip";
import Agenda from "@/components/Agenda";
import WeekMap from "@/components/WeekMap";
import CourseSheet from "@/components/CourseSheet";
import ExamList from "@/components/ExamList";
import ExamSheet from "@/components/ExamSheet";
import ExportSheet from "@/components/ExportSheet";
import { Icon } from "@/components/Icon";

export default function ScheduleView({
  programCode,
  programName,
  year,
  courses,
  semesterLabel,
  exams,
  examType,
  lastUpdated,
}: {
  programCode: string;
  programName: string;
  year: number;
  courses: Course[];
  semesterLabel: string;
  exams: Exam[];
  examType: string | null;
  lastUpdated?: string;
}) {
  const router = useRouter();
  const today = currentDayName();
  const [mode, setMode] = useState<"classes" | "exams">("classes");
  const [selectedDay, setSelectedDay] = useState(today);
  const [layout, setLayout] = useState<"agenda" | "week">("agenda");
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [exportKind, setExportKind] = useState<"classes" | "exams" | null>(null);
  const [showUpdated, setShowUpdated] = useState(false);

  // "Timetable updated" badge: show once per revision, per program-year.
  useEffect(() => {
    if (!lastUpdated) return;
    const key = `knustcal-seen-${programCode}-${year}`;
    try {
      const seen = localStorage.getItem(key);
      if (seen && seen !== lastUpdated) setShowUpdated(true);
      localStorage.setItem(key, lastUpdated);
    } catch {
      // storage unavailable — skip the badge
    }
  }, [lastUpdated, programCode, year]);

  const counts = useMemo(() => classesPerDay(courses), [courses]);
  const dayCourses = useMemo(
    () => courses.filter((c) => c.day === selectedDay),
    [courses, selectedDay]
  );
  const dayClassCount = useMemo(
    () => groupConsecutive(dayCourses).length,
    [dayCourses]
  );
  const weekClassCount = useMemo(() => totalClasses(courses), [courses]);

  const groupedCourses = useMemo(() => {
    const out: Course[] = [];
    for (const day of DAYS) {
      out.push(...groupConsecutive(courses.filter((c) => c.day === day)));
    }
    return out;
  }, [courses]);

  const current = useMemo(
    () => findCurrentClass(groupedCourses),
    [groupedCourses]
  );
  const next = useMemo(
    () => current || findNextClass(groupedCourses),
    [groupedCourses, current]
  );

  const hasExams = exams.length > 0;
  const upcomingExams = useMemo(
    () => exams.filter((e) => daysUntil(e.date) >= 0).length,
    [exams]
  );
  const clashKeys = useMemo(() => findClashKeys(courses), [courses]);

  return (
    <div className="scroll-y">
      <TopBar
        title={programName}
        subtitle={`Year ${year} · ${semesterLabel}`}
        onBack={() => router.push("/")}
        rightSlot={
          <>
            {mode === "classes" && (
              <button
                className="icon-btn"
                onClick={() => setLayout(layout === "agenda" ? "week" : "agenda")}
                aria-label="Toggle layout"
              >
                {layout === "agenda" ? <Icon.Grid /> : <Icon.List />}
              </button>
            )}
            <button
              className="icon-btn"
              onClick={() => setExportKind(mode)}
              aria-label="Calendar export"
            >
              <Icon.Download />
            </button>
          </>
        }
      />

      {/* Classes / Exams segmented toggle */}
      <div className="segmented">
        <button
          className={`seg-tab ${mode === "classes" ? "is-active" : ""}`}
          onClick={() => setMode("classes")}
        >
          <Icon.Calendar /> Classes
        </button>
        <button
          className={`seg-tab ${mode === "exams" ? "is-active" : ""}`}
          onClick={() => setMode("exams")}
        >
          <Icon.Sparkle /> Exams
          {hasExams && <span className="seg-badge mono">{exams.length}</span>}
        </button>
      </div>

      {showUpdated && (
        <div className="updated-banner" role="status">
          <span className="updated-dot" />
          Timetable updated{lastUpdated ? ` on ${lastUpdated}` : ""} — check
          your classes below.
          <button
            className="updated-dismiss mono"
            onClick={() => setShowUpdated(false)}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      )}

      {mode === "classes" ? (
        <>
          <UpNextCard course={next} isCurrent={!!current} />

          <div className="todaystrip">
            <span className="todaystrip-dot" />
            <div className="todaystrip-text" style={{ flex: 1 }}>
              <strong>
                {weekClassCount} {weekClassCount === 1 ? "class" : "classes"}
              </strong>{" "}
              this week
            </div>
            <button
              className="btn btn-outline"
              style={{ padding: "8px 12px", fontSize: 12, borderRadius: 10 }}
              onClick={() => setExportKind("classes")}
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
                  {dayClassCount} {dayClassCount === 1 ? "class" : "classes"}
                </div>
              </div>

              <Agenda
            courses={dayCourses}
            onCourseClick={setSelectedCourse}
            clashKeys={clashKeys}
          />
            </>
          ) : (
            <>
              <div className="section-h">
                <div className="title">Week overview</div>
                <div className="meta mono">
                  {weekClassCount} {weekClassCount === 1 ? "class" : "classes"}
                </div>
              </div>
              <WeekMap courses={courses} onCourseClick={setSelectedCourse} />
            </>
          )}
        </>
      ) : (
        <>
          {hasExams && (
            <div className="todaystrip">
              <span className="todaystrip-dot" />
              <div className="todaystrip-text" style={{ flex: 1 }}>
                <strong>
                  {upcomingExams} upcoming
                </strong>{" "}
                of {exams.length} {examType ? examType.toLowerCase() + " " : ""}
                papers
              </div>
              <button
                className="btn btn-outline"
                style={{ padding: "8px 12px", fontSize: 12, borderRadius: 10 }}
                onClick={() => setExportKind("exams")}
              >
                Add to calendar
              </button>
            </div>
          )}

          <div className="section-h">
            <div className="title">{examType ? `${examType} exams` : "Exams"}</div>
            <div className="meta mono">
              {exams.length} {exams.length === 1 ? "paper" : "papers"}
            </div>
          </div>

          <ExamList exams={exams} onExamClick={setSelectedExam} />
        </>
      )}

      <div className="spacer-lg" />

      {selectedCourse && (
        <CourseSheet
          course={selectedCourse}
          onClose={() => setSelectedCourse(null)}
        />
      )}

      {selectedExam && (
        <ExamSheet exam={selectedExam} onClose={() => setSelectedExam(null)} />
      )}

      {exportKind && (
        <ExportSheet
          program={programCode}
          year={year}
          kind={exportKind}
          onClose={() => setExportKind(null)}
        />
      )}
    </div>
  );
}
