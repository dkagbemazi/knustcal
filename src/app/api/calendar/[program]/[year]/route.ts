import { NextRequest, NextResponse } from "next/server";
import { getSchedule, getSemesterConfig, getPrograms } from "@/lib/timetable";
import { generateIcal } from "@/lib/ical";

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

  const schedule = getSchedule(programCode, year);
  if (!schedule) {
    return NextResponse.json(
      { error: "Schedule not found" },
      { status: 404 }
    );
  }

  const config = getSemesterConfig();
  const programs = getPrograms();
  const programInfo = programs.find((p) => p.code === programCode);
  const programName = programInfo?.name || schedule.programName;

  const ical = generateIcal(
    schedule.courses,
    programCode,
    year,
    programName,
    config
  );

  return new NextResponse(ical, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="knustcal-${programCode.toLowerCase()}-${year}.ics"`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
