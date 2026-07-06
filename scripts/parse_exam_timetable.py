"""
CLI for the exam-timetable parser. Core logic lives in parsers/exam_tt.py
(shared with the ingestion portal's api/parse.py).

Usage:
    python parse_exam_timetable.py --pdf="../old_timetables/....pdf" \
      --output="../data/exams/" --exam-type="Mid-Semester" --semester="2025/2026 Semester 2"
"""

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from parsers.exam_tt import parse_exam_pdf  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description="Parse KNUST CoE exam timetable PDF")
    parser.add_argument("--pdf", required=True, help="Path to the exam timetable PDF")
    parser.add_argument("--output", default="../data/exams/")
    parser.add_argument("--exam-type", default="Mid-Semester")
    parser.add_argument("--semester", default="2025/2026 Semester 2")
    args = parser.parse_args()

    os.makedirs(args.output, exist_ok=True)

    print(f"Parsing {args.pdf}...")
    results = parse_exam_pdf(args.pdf, args.exam_type, args.semester)

    total = 0
    for key, schedule in results.items():
        path = os.path.join(args.output, f"{key}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(schedule, f, indent=2, ensure_ascii=False)
        total += len(schedule["exams"])
        print(f"  {key}.json: {len(schedule['exams'])} papers")

    print(f"\nDone! {len(results)} files, {total} exam entries.")


if __name__ == "__main__":
    main()
