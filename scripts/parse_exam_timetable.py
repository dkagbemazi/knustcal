"""
Parse KNUST College of Engineering EXAM timetable PDF into per-program JSON files.

The exam timetable is structured differently from the class timetable:
- Each page is one exam session (a date + a time window).
- The title rows give the day/date and the session time.
- Each data row is one paper: CODE, COURSE NAME, EXAMINER, CLASS, # STDS, ROOM, TO PRT
- The CLASS column encodes program + year as `ED{year}-{PROGRAM}` (e.g. ED1-COE).

Usage:
    python parse_exam_timetable.py \
      --pdf="../old_timetables/FINAL MIDSEM TIMETABLE SS 2025-2026.pdf" \
      --output="../data/exams/" \
      --exam-type="Mid-Semester" \
      --semester="2025/2026 Semester 2"
"""

import argparse
import json
import os
import re
from collections import defaultdict
from datetime import date, datetime

import pdfplumber

# Map exam-timetable program codes to the app's canonical program codes.
# Most match directly; two differ from the class-timetable codes.
EXAM_CODE_TO_CODE = {
    "AERO": "AERO",
    "AE": "AE",
    "AUTO": "AUTO",
    "BME": "BME",
    "CE": "CE",
    "CHE": "CHE",
    "COE": "COE",
    "EE": "EE",
    "GEOL": "GEOL",
    "GEOM": "GME",   # Geomatic
    "IND": "IND",
    "MARI": "MARI",
    "ME": "ME",
    "METE": "METE",
    "MSE": "MSE",
    "PCE": "PCE",
    "PE": "PETE",    # Petroleum
    "TEL": "TEL",
}

CLASS_PATTERN = re.compile(r"^ED(\d)-([A-Z]+)")
SESSION_PATTERN = re.compile(
    r"Session[,\s]*(\d+)\s*\(\s*([\d:]+\s*[AP]M)\s*-\s*([\d:]+\s*[AP]M)\s*\)",
    re.IGNORECASE,
)
DATE_PATTERN = re.compile(r"(\d{1,2})\s+([A-Za-z]+)\s+(\d{4})")


def clean(text):
    if not text:
        return ""
    return re.sub(r"\s+", " ", str(text)).strip()


def clean_venue(text):
    """Normalize a venue cell and drop duplicated room tokens.

    PDF cells sometimes wrap and repeat rooms, e.g. 'NEB-SF/NEB-TF NEB-SF'.
    Splits on '/', then drops any word that already appeared as a room
    token — while preserving multi-word venues like 'Computer Based'.
    """
    text = clean(text)
    if not text:
        return ""
    seen = set()
    parts_out = []
    for part in text.split("/"):
        words = [w for w in part.split() if w.upper() not in seen]
        for w in words:
            seen.add(w.upper())
        if words:
            parts_out.append(" ".join(words))
    return "/".join(parts_out)


def parse_date(day_text):
    """'Monday, 6 July 2026' -> ('2026-07-06', 'Monday')."""
    day_text = clean(day_text)
    weekday = day_text.split(",")[0].strip() if "," in day_text else ""
    m = DATE_PATTERN.search(day_text)
    if not m:
        return None, weekday
    d, month_name, y = m.group(1), m.group(2), m.group(3)
    for fmt in ("%d %B %Y", "%d %b %Y"):
        try:
            dt = datetime.strptime(f"{d} {month_name} {y}", fmt)
            return dt.strftime("%Y-%m-%d"), dt.strftime("%A")
        except ValueError:
            continue
    return None, weekday


def to_24h(t):
    """'8:15 AM' -> '08:15'."""
    t = clean(t).upper().replace(" ", "")
    for fmt in ("%I:%M%p", "%I%p"):
        try:
            return datetime.strptime(t, fmt).strftime("%H:%M")
        except ValueError:
            continue
    return ""


def parse_session(sess_text):
    """'Session, 1 (8:15 AM - 9:15 AM)' -> (1, '08:15', '09:15')."""
    m = SESSION_PATTERN.search(clean(sess_text))
    if not m:
        return None, "", ""
    return int(m.group(1)), to_24h(m.group(2)), to_24h(m.group(3))


def parse_pdf(pdf_path):
    """Return {(code, year): [exam, ...]}."""
    data = defaultdict(list)

    with pdfplumber.open(pdf_path) as pdf:
        for page in pdf.pages:
            tables = page.extract_tables()
            if not tables:
                continue
            for table in tables:
                parse_table(table, data)

    return data


def parse_table(table, data):
    exam_date = None
    weekday = None
    session_no = None
    start = end = ""

    for row in table:
        cell0 = clean(row[0]) if row and row[0] else ""

        # Title rows: date and session (may appear anywhere if a page holds >1 session)
        if DATE_PATTERN.search(cell0) and "SESSION" not in cell0.upper():
            exam_date, weekday = parse_date(cell0)
            continue
        if cell0.upper().startswith("SESSION"):
            session_no, start, end = parse_session(cell0)
            continue
        if cell0 == "CODE":
            continue
        if cell0.upper().startswith("TOTAL") or cell0.upper().startswith("KINDLY"):
            continue

        # Data row: need a CLASS in column 3
        cls = clean(row[3]) if len(row) > 3 else ""
        m = CLASS_PATTERN.match(cls)
        if not m or not exam_date:
            continue

        year = int(m.group(1))
        exam_prog = m.group(2)
        code = EXAM_CODE_TO_CODE.get(exam_prog)
        if not code:
            continue  # unknown program abbreviation

        course_code = clean(row[0])
        course_name = clean(row[1]) if len(row) > 1 else ""
        examiner = clean(row[2]) if len(row) > 2 else ""
        venue = clean_venue(row[5]) if len(row) > 5 else ""

        data[(code, year)].append(
            {
                "courseCode": course_code,
                "courseName": course_name,
                "examiner": examiner,
                "venue": venue,
                "date": exam_date,
                "day": weekday or "",
                "startTime": start,
                "endTime": end,
                "session": session_no,
            }
        )


def main():
    parser = argparse.ArgumentParser(description="Parse KNUST CoE exam timetable PDF")
    parser.add_argument(
        "--pdf",
        default="../old_timetables/FINAL MIDSEM TIMETABLE SS 2025-2026.pdf",
        help="Path to the exam timetable PDF",
    )
    parser.add_argument("--output", default="../data/exams/", help="Output directory")
    parser.add_argument(
        "--exam-type", default="Mid-Semester", help="Exam type label (e.g. Mid-Semester, End-of-Semester)"
    )
    parser.add_argument(
        "--semester", default="2025/2026 Semester 2", help="Semester label"
    )
    args = parser.parse_args()

    os.makedirs(args.output, exist_ok=True)
    last_updated = date.today().isoformat()

    print(f"Parsing {args.pdf}...")
    data = parse_pdf(args.pdf)

    day_order = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]

    file_count = 0
    total = 0
    for (code, year) in sorted(data.keys()):
        exams = data[(code, year)]
        # Deduplicate identical papers (same course, date, time)
        seen = set()
        unique = []
        for e in exams:
            key = (e["courseCode"], e["date"], e["startTime"])
            if key not in seen:
                seen.add(key)
                unique.append(e)
        unique.sort(key=lambda e: (e["date"], e["startTime"]))

        out = {
            "program": code,
            "year": year,
            "examType": args.exam_type,
            "semester": args.semester,
            "lastUpdated": last_updated,
            "exams": unique,
        }
        path = os.path.join(args.output, f"{code}-{year}.json")
        with open(path, "w", encoding="utf-8") as f:
            json.dump(out, f, indent=2, ensure_ascii=False)
        file_count += 1
        total += len(unique)
        print(f"  {code}-{year}.json: {len(unique)} papers")

    print(f"\nDone! {file_count} files, {total} exam entries.")


if __name__ == "__main__":
    main()
