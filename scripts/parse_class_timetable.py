"""
CLI for the class-timetable parser. Core logic lives in parsers/class_tt.py
(shared with the ingestion portal's api/parse.py).

Usage:
    python parse_class_timetable.py --pdf="../old_timetables/....pdf" \
      --output="../data/schedules/" --semester-start=2026-05-25 --semester-end=2026-09-04
"""

import argparse
import json
import os
import sys

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))
from parsers.class_tt import parse_class_pdf  # noqa: E402


def main():
    parser = argparse.ArgumentParser(description="Parse KNUST CoE class timetable PDF")
    parser.add_argument("--pdf", required=True, help="Path to the timetable PDF")
    parser.add_argument("--output", default="../data/schedules/")
    parser.add_argument("--semester-start", default="2026-05-25")
    parser.add_argument("--semester-end", default="2026-09-04")
    parser.add_argument("--last-updated", default=None)
    args = parser.parse_args()

    os.makedirs(args.output, exist_ok=True)

    print(f"Parsing {args.pdf}...")
    results = parse_class_pdf(
        args.pdf, args.semester_start, args.semester_end, args.last_updated
    )

    total = 0
    for key, schedule in results.items():
        path = os.path.join(args.output, f"{key}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(schedule, f, indent=2, ensure_ascii=False)
        n = len(schedule["courses"])
        days = len({c["day"] for c in schedule["courses"]})
        total += n
        print(f"  {key}.json: {n} courses across {days} days")

    print(f"\nDone! Generated {len(results)} files with {total} total course entries.")


if __name__ == "__main__":
    main()
