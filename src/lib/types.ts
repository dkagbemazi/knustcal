export interface Course {
  courseCode: string;
  courseName: string;
  lecturer: string;
  venue: string;
  day: string;
  startTime: string;
  endTime: string;
}

export interface Schedule {
  program: string;
  programName: string;
  year: number;
  semesterStart: string;
  semesterEnd: string;
  lastUpdated: string;
  courses: Course[];
}

export interface Exam {
  courseCode: string;
  courseName: string;
  examiner: string;
  venue: string;
  date: string; // YYYY-MM-DD
  day: string;
  startTime: string;
  endTime: string;
  session: number | null;
}

export interface ExamSchedule {
  program: string;
  year: number;
  examType: string;
  semester: string;
  lastUpdated: string;
  exams: Exam[];
}

export interface Program {
  code: string;
  name: string;
  college: string;
}

export interface SemesterConfig {
  semester: string;
  teachingStart: string;
  midsemStart: string;
  midsemEnd: string;
  teachingResumes: string;
  teachingEnd: string;
  examsStart: string;
  examsEnd: string;
}

export const DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

export function timeToMinutes(time: string): number {
  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}
