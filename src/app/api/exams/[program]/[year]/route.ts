import { NextRequest, NextResponse } from "next/server";
import { getExamSchedule, getPrograms } from "@/lib/timetable";
import { generateExamIcal } from "@/lib/ical";

export async function GET(
  request: NextRequest,
  { params }: { params: { program: string; year: string } }
) {
  // Strip .ics extension if present
  let yearStr = params.year;
  if (yearStr.endsWith(".ics")) {
    yearStr = yearStr.replace(".ics", "");
  }

  const programCode = params.program.toUpperCase();
  const year = parseInt(yearStr, 10);

  if (isNaN(year) || year < 1 || year > 4) {
    return NextResponse.json({ error: "Invalid year" }, { status: 400 });
  }

  const examSchedule = getExamSchedule(programCode, year);
  if (!examSchedule) {
    return NextResponse.json({ error: "Exam schedule not found" }, { status: 404 });
  }

  const programs = getPrograms();
  const programInfo = programs.find((p) => p.code === programCode);
  const programName = programInfo?.name || programCode;

  const ical = generateExamIcal(
    examSchedule.exams,
    programCode,
    year,
    programName,
    examSchedule.examType
  );

  return new NextResponse(ical, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="knustcal-exams-${programCode.toLowerCase()}-${year}.ics"`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
