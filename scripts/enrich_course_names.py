"""
Backfill course names in class schedules from exam data.

The class timetable PDF only contains course codes; the exam timetable PDF
carries full course names. This script builds a code -> name map from all
exam JSONs and fills in empty courseName fields across the class schedule
JSONs, matching on normalized codes (section letters and "(P)" suffixes
stripped).

Usage:
    python enrich_course_names.py            # in-place update
    python enrich_course_names.py --dry-run  # report only
"""

import argparse
import glob
import json
import os
import re

CODE_NORMALIZE = re.compile(r"\s*\((P|[A-Z])\)\s*$")
SECTION_SUFFIX = re.compile(r"\s+[A-Z]$")


def normalize(code):
    """'MATH 152 A' / 'ME 157 (P)' -> 'MATH 152' / 'ME 157'."""
    code = CODE_NORMALIZE.sub("", code.strip())
    code = SECTION_SUFFIX.sub("", code)
    return re.sub(r"\s+", " ", code).upper()


def title_case(name):
    """'COMMUNICATION SKILLS II' -> 'Communication Skills II' (keeps roman numerals)."""
    small = {"and", "of", "the", "in", "for", "to", "with"}
    words = name.strip().split()
    out = []
    for i, w in enumerate(words):
        if re.fullmatch(r"[IVX]+", w):        # roman numeral
            out.append(w)
        elif re.fullmatch(r"[A-Z]{1,4}\d*", w) and len(w) <= 4 and w.isupper() and not w.isalpha():
            out.append(w)                       # codes like GIS3
        elif w.lower() in small and i != 0:
            out.append(w.lower())
        elif re.fullmatch(r"[A-Z]{2,4}", w) and w in {"GIS", "VLSI", "CAD", "II", "III", "IV"}:
            out.append(w)
        else:
            out.append(w.capitalize())
    return " ".join(out)


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--exams", default="../data/exams/")
    parser.add_argument("--schedules", default="../data/schedules/")
    parser.add_argument("--dry-run", action="store_true")
    args = parser.parse_args()

    # Build code -> name map from exam data
    names = {}
    for path in glob.glob(os.path.join(args.exams, "*.json")):
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        for e in data.get("exams", []):
            code = normalize(e["courseCode"])
            name = (e.get("courseName") or "").strip()
            if code and name and code not in names:
                names[code] = title_case(name)

    print(f"Name map: {len(names)} unique course codes from exam data")

    filled = 0
    total_empty = 0
    for path in sorted(glob.glob(os.path.join(args.schedules, "*.json"))):
        with open(path, encoding="utf-8") as f:
            data = json.load(f)
        changed = False
        for c in data.get("courses", []):
            if not (c.get("courseName") or "").strip():
                total_empty += 1
                name = names.get(normalize(c["courseCode"]))
                if name:
                    c["courseName"] = name
                    filled += 1
                    changed = True
        if changed and not args.dry_run:
            with open(path, "w", encoding="utf-8") as f:
                json.dump(data, f, indent=2, ensure_ascii=False)

    pct = (filled / total_empty * 100) if total_empty else 0
    print(f"Filled {filled} of {total_empty} empty course names ({pct:.0f}%)"
          + (" [dry-run]" if args.dry_run else ""))


if __name__ == "__main__":
    main()
