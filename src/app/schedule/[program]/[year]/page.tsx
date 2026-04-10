import { notFound } from "next/navigation";
import Link from "next/link";
import { getSchedule, getPrograms } from "@/lib/timetable";
import ScheduleView from "./ScheduleView";
import CalendarExport from "@/components/CalendarExport";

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

  return (
    <main className="min-h-screen bg-white">
      {/* Header */}
      <div className="border-b border-gray-200 bg-white sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Link
                href="/"
                className="text-gray-500 hover:text-gray-700 transition-colors"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M15 19l-7-7 7-7"
                  />
                </svg>
              </Link>
              <div>
                <h1 className="text-lg font-semibold text-gray-900">
                  {programName}
                </h1>
                <p className="text-sm text-gray-500">Year {year}</p>
              </div>
            </div>
            <div className="hidden md:block">
              <CalendarExport program={programCode} year={year} />
            </div>
          </div>
          <div className="mt-3 md:hidden">
            <CalendarExport program={programCode} year={year} />
          </div>
        </div>
      </div>

      {/* Schedule content */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <ScheduleView courses={schedule.courses} />
      </div>
    </main>
  );
}
