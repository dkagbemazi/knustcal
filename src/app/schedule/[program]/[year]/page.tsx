import { notFound } from "next/navigation";
import {
  getSchedule,
  getPrograms,
  getSemesterConfig,
  getExamSchedule,
} from "@/lib/timetable";
import ScheduleView from "./ScheduleView";

export function generateStaticParams() {
  const programs = getPrograms();
  const params: { program: string; year: string }[] = [];
  for (const p of programs) {
    for (let y = 1; y <= 4; y++) {
      params.push({ program: p.code.toLowerCase(), year: y.toString() });
    }
  }
  return params;
}

export default function SchedulePage({
  params,
}: {
  params: { program: string; year: string };
}) {
  const programCode = params.program.toUpperCase();
  const year = parseInt(params.year, 10);

  if (isNaN(year) || year < 1 || year > 4) {
    notFound();
  }

  const schedule = getSchedule(programCode, year);
  if (!schedule) {
    notFound();
  }

  const programs = getPrograms();
  const programInfo = programs.find((p) => p.code === programCode);
  const programName = programInfo?.name || schedule.programName;
  const config = getSemesterConfig();
  const examSchedule = getExamSchedule(programCode, year);

  return (
    <ScheduleView
      programCode={programCode}
      programName={programName}
      year={year}
      courses={schedule.courses}
      semesterLabel={config.semester}
      exams={examSchedule?.exams ?? []}
      examType={examSchedule?.examType ?? null}
      lastUpdated={schedule.lastUpdated}
    />
  );
}
