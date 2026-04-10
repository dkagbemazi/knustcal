"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Program } from "@/lib/types";

export default function ProgramSelector({
  programs,
  initialProgram,
  initialYear,
}: {
  programs: Program[];
  initialProgram?: string;
  initialYear?: number;
}) {
  const router = useRouter();
  const [program, setProgram] = useState(initialProgram || "");
  const [year, setYear] = useState(initialYear?.toString() || "");

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (program && year) {
      router.push(`/schedule/${program.toLowerCase()}/${year}`);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label
          htmlFor="program"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Program
        </label>
        <select
          id="program"
          value={program}
          onChange={(e) => setProgram(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">Select your program</option>
          {programs.map((p) => (
            <option key={p.code} value={p.code}>
              {p.name}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label
          htmlFor="year"
          className="block text-sm font-medium text-gray-700 mb-1"
        >
          Year
        </label>
        <select
          id="year"
          value={year}
          onChange={(e) => setYear(e.target.value)}
          className="w-full px-3 py-2.5 border border-gray-300 rounded-lg bg-white text-gray-900 focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
        >
          <option value="">Select your year</option>
          <option value="1">Year 1</option>
          <option value="2">Year 2</option>
          <option value="3">Year 3</option>
          <option value="4">Year 4</option>
        </select>
      </div>

      <button
        type="submit"
        disabled={!program || !year}
        className="w-full py-2.5 px-4 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
      >
        View Schedule
      </button>
    </form>
  );
}
