import fs from "fs";
import path from "path";
import type { Program, Schedule, SemesterConfig } from "./types";

export type { Course, Schedule, Program, SemesterConfig } from "./types";
export { DAYS, timeToMinutes } from "./types";

const dataDir = path.join(process.cwd(), "data");

export function getPrograms(): Program[] {
  const filePath = path.join(dataDir, "programs.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw);
}

export function getSemesterConfig(): SemesterConfig {
  const filePath = path.join(dataDir, "semesterConfig.json");
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw);
}

export function getSchedule(
  programCode: string,
  year: number
): Schedule | null {
  const filePath = path.join(
    dataDir,
    "schedules",
    `${programCode.toUpperCase()}-${year}.json`
  );
  if (!fs.existsSync(filePath)) {
    return null;
  }
  const raw = fs.readFileSync(filePath, "utf-8");
  return JSON.parse(raw);
}
