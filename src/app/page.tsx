import { getPrograms, getSemesterConfig } from "@/lib/timetable";
import HomeContent from "./HomeContent";

export default function HomePage() {
  const programs = getPrograms();
  const config = getSemesterConfig();

  return <HomeContent programs={programs} semesterLabel={config.semester} />;
}
