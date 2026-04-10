import { getPrograms } from "@/lib/timetable";
import ProgramSelector from "@/components/ProgramSelector";

export default function HomePage() {
  const programs = getPrograms();

  return (
    <main className="min-h-screen bg-gradient-to-b from-blue-50 to-white">
      <div className="max-w-md mx-auto px-4 py-12">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900">KNUSTCal</h1>
          <p className="mt-2 text-gray-600">
            College of Engineering Class Schedule
          </p>
          <p className="mt-1 text-sm text-gray-400">
            2023/2024 Semester 1
          </p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <ProgramSelector programs={programs} />
        </div>

        <p className="mt-6 text-center text-xs text-gray-400">
          Select your program and year to view your weekly class schedule and
          subscribe to calendar updates.
        </p>
      </div>
    </main>
  );
}
