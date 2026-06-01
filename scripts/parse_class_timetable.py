"""
Parse KNUST College of Engineering class timetable PDF into per-program JSON files.

Usage:
    python parse_class_timetable.py --pdf="../old_timetables/DRAFT 4 PART 2.pdf" --output="../data/schedules/"
"""

import argparse
import json
import os
import re
from collections import defaultdict
from datetime import date

import pdfplumber

# Map column header abbreviations to program codes.
# Covers both timetable parts: TT1 (Part 1) and TT2 (Part 2).
HEADER_TO_CODE = {
    # --- TT1 (Part 1) ---
    "AEROSPACE": "AERO",
    "AGRIC": "AE",
    "CHEMICAL": "CHE",
    "CIVIL": "CE",
    "COMPUTER": "COE",
    "ELECTRICAL": "EE",
    "GEOMATIC": "GME",
    "MECHANICAL": "ME",
    "MATERIALS": "MSE",
    "PETROLEUM": "PETE",
    # --- TT2 (Part 2) ---
    "GEOLOGICAL": "GEOL",
    "TELECOM": "TEL",
    "BIOMEDICAL": "BME",
    "PETROCHEM": "PCE",
    "METALLURG": "METE",
    "MARINE": "MARI",
    "AUTOMOBILE": "AUTO",
    "INDUSTRIAL": "IND",
}

HEADER_TO_NAME = {
    # --- TT1 (Part 1) ---
    "AERO": "Aerospace Engineering",
    "AE": "Agricultural Engineering",
    "CHE": "Chemical Engineering",
    "CE": "Civil Engineering",
    "COE": "Computer Engineering",
    "EE": "Electrical & Electronic Engineering",
    "GME": "Geomatic Engineering",
    "ME": "Mechanical Engineering",
    "MSE": "Materials Science & Engineering",
    "PETE": "Petroleum Engineering",
    # --- TT2 (Part 2) ---
    "GEOL": "Geological Engineering",
    "TEL": "Telecommunications Engineering",
    "BME": "Biomedical Engineering",
    "PCE": "Petrochemical Engineering",
    "METE": "Metallurgical Engineering",
    "MARI": "Marine Engineering",
    "AUTO": "Automobile Engineering",
    "IND": "Industrial Engineering",
}

YEAR_MAP = {
    "FIRST YEAR": 1,
    "SECOND YEAR": 2,
    "THIRD YEAR": 3,
    "FOURTH YEAR": 4,
}

DAY_MAP = {
    "MONDAY": "Monday",
    "TUESDAY": "Tuesday",
    "WEDNESDAY": "Wednesday",
    "THURSDAY": "Thursday",
    "FRIDAY": "Friday",
}

TIME_PATTERN = re.compile(r"(\d{1,2}:\d{2})-(\d{1,2}:\d{2})")


def parse_title(title_text):
    """Extract year and day from the title row."""
    title_text = title_text.upper()
    year = None
    day = None
    for key, val in YEAR_MAP.items():
        if key in title_text:
            year = val
            break
    for key, val in DAY_MAP.items():
        if key in title_text:
            day = val
            break
    return year, day


def parse_header(header_row):
    """Map column indices to program codes."""
    col_map = {}
    for col_idx, cell in enumerate(header_row):
        if cell and cell.strip() in HEADER_TO_CODE:
            col_map[col_idx] = HEADER_TO_CODE[cell.strip()]
    return col_map


def clean_text(text):
    """Clean and normalize extracted text."""
    if not text:
        return ""
    text = text.strip()
    # Replace multiple spaces/newlines
    text = re.sub(r"\s+", " ", text)
    return text


def extract_course_info(course_cell, venue_cell, lecturer_cell):
    """Extract course code and name from a cell triplet."""
    course_text = clean_text(course_cell)
    venue_text = clean_text(venue_cell)
    lecturer_text = clean_text(lecturer_cell)

    if not course_text:
        return None

    # Course code pattern: 2-5 uppercase letters + space + 3 digits, optional section letter/suffix
    code_match = re.match(
        r"([A-Z]{2,5}\s+\d{3}(?:\s+[A-Z])?(?:\s*\([A-Z]\))?)", course_text
    )
    if code_match:
        course_code = code_match.group(1).strip()
        # Remaining text after code is course name (often empty in these PDFs)
        course_name = course_text[code_match.end() :].strip()
    else:
        # Some cells have non-standard formats like "ACF", "GED 151", etc.
        course_code = course_text
        course_name = ""

    return {
        "courseCode": course_code,
        "courseName": course_name,
        "lecturer": lecturer_text,
        "venue": venue_text,
    }


def split_table_into_sections(table):
    """Split a table that may contain multiple day sections into separate sections.

    Each section is (year, day, col_map, rows) where rows are the data rows for that section.
    A new section starts when we encounter a title row (contains 'COLLEGE OF ENGINEERING').
    """
    sections = []
    current_year = None
    current_day = None
    current_col_map = None
    current_rows = []

    for row_idx, row in enumerate(table):
        cell0 = row[0] if row[0] else ""

        # Check if this is a title row
        if "COLLEGE OF ENGINEERING" in cell0.upper() or "TIMETABLE" in cell0.upper():
            # Save previous section if any
            if current_year and current_day and current_col_map and current_rows:
                sections.append((current_year, current_day, current_col_map, current_rows))
                current_rows = []

            year, day = parse_title(cell0)
            if year and day:
                current_year = year
                current_day = day
                current_col_map = None  # Will be set by next header row
            continue

        # Check if this is a header row (contains PERIOD)
        if cell0.strip() == "PERIOD":
            current_col_map = parse_header(row)
            continue

        # Regular data row
        if current_year and current_day and current_col_map:
            current_rows.append(row)

    # Don't forget the last section
    if current_year and current_day and current_col_map and current_rows:
        sections.append((current_year, current_day, current_col_map, current_rows))

    return sections


def parse_section(rows, year, day, col_map):
    """Parse data rows of a single day section."""
    entries = defaultdict(list)

    row_idx = 0
    while row_idx < len(rows):
        row = rows[row_idx]
        period_cell = clean_text(row[0]) if row[0] else ""
        time_match = TIME_PATTERN.search(period_cell)

        if time_match:
            start_time = normalize_time(time_match.group(1))
            end_time = normalize_time(time_match.group(2))

            # Three rows: code (row_idx - 1), venue (row_idx), lecturer (row_idx + 1)
            code_row_idx = row_idx - 1
            lect_row_idx = row_idx + 1

            if code_row_idx >= 0 and lect_row_idx < len(rows):
                code_row = rows[code_row_idx]
                venue_row = rows[row_idx]
                lect_row = rows[lect_row_idx]

                for col_idx, program_code in col_map.items():
                    if col_idx < len(code_row):
                        course_cell = code_row[col_idx] if col_idx < len(code_row) else ""
                        venue_cell = venue_row[col_idx] if col_idx < len(venue_row) else ""
                        lect_cell = lect_row[col_idx] if col_idx < len(lect_row) else ""

                        info = extract_course_info(course_cell, venue_cell, lect_cell)
                        if info:
                            entry = {
                                **info,
                                "day": day,
                                "startTime": start_time,
                                "endTime": end_time,
                            }
                            entries[program_code].append(entry)

        row_idx += 1

    return entries


def normalize_time(t):
    """Normalize time string to HH:MM format."""
    parts = t.split(":")
    h = int(parts[0])
    m = parts[1]
    return f"{h:02d}:{m}"


def parse_pdf(pdf_path):
    """Parse the entire PDF and return all course data organized by program and year."""
    all_data = defaultdict(lambda: defaultdict(list))

    with pdfplumber.open(pdf_path) as pdf:
        for page_num, page in enumerate(pdf.pages):
            tables = page.extract_tables()
            if not tables:
                continue

            for table in tables:
                if len(table) < 3:
                    continue

                # Split table into sections (handles multi-day pages)
                sections = split_table_into_sections(table)

                for year, day, col_map, rows in sections:
                    entries = parse_section(rows, year, day, col_map)
                    for program_code, courses in entries.items():
                        all_data[(program_code, year)][day].extend(courses)

    return all_data


def deduplicate_courses(courses):
    """Remove duplicate course entries (same course, same time, same day)."""
    seen = set()
    unique = []
    for c in courses:
        key = (c["courseCode"], c["day"], c["startTime"], c["endTime"])
        if key not in seen:
            seen.add(key)
            unique.append(c)
    return unique


def main():
    parser = argparse.ArgumentParser(description="Parse KNUST CoE timetable PDF")
    parser.add_argument(
        "--pdf",
        default="../old_timetables/DRAFT 4 PART 2.pdf",
        help="Path to the timetable PDF",
    )
    parser.add_argument(
        "--output", default="../data/schedules/", help="Output directory for JSON files"
    )
    parser.add_argument(
        "--semester-start", default="2026-05-25", help="Teaching start date (YYYY-MM-DD)"
    )
    parser.add_argument(
        "--semester-end", default="2026-09-04", help="Semester end date (YYYY-MM-DD)"
    )
    parser.add_argument(
        "--last-updated", default=None, help="lastUpdated date (defaults to today)"
    )
    args = parser.parse_args()

    last_updated = args.last_updated or date.today().isoformat()

    os.makedirs(args.output, exist_ok=True)

    print(f"Parsing {args.pdf}...")
    all_data = parse_pdf(args.pdf)

    file_count = 0
    total_courses = 0

    for (program_code, year) in sorted(all_data.keys()):
        day_data = all_data[(program_code, year)]
        all_courses = []
        for day_courses in day_data.values():
            all_courses.extend(day_courses)

        all_courses = deduplicate_courses(all_courses)

        # Sort by day order then time
        day_order = {
            "Monday": 0,
            "Tuesday": 1,
            "Wednesday": 2,
            "Thursday": 3,
            "Friday": 4,
        }
        all_courses.sort(key=lambda c: (day_order.get(c["day"], 5), c["startTime"]))

        program_name = HEADER_TO_NAME.get(program_code, program_code)
        output = {
            "program": program_code,
            "programName": program_name,
            "year": year,
            "semesterStart": args.semester_start,
            "semesterEnd": args.semester_end,
            "lastUpdated": last_updated,
            "courses": all_courses,
        }

        filename = f"{program_code}-{year}.json"
        filepath = os.path.join(args.output, filename)
        with open(filepath, "w", encoding="utf-8") as f:
            json.dump(output, f, indent=2, ensure_ascii=False)

        file_count += 1
        total_courses += len(all_courses)
        print(
            f"  {filename}: {len(all_courses)} courses across {len(day_data)} days"
        )

    print(f"\nDone! Generated {file_count} files with {total_courses} total course entries.")


if __name__ == "__main__":
    main()
