"""
Core class-timetable parser: PDF bytes/path -> per program-year schedule dicts.

Used by scripts/parse_class_timetable.py (CLI) and api/parse.py (portal).
"""

import io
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

DAY_ORDER = {
    "Monday": 0,
    "Tuesday": 1,
    "Wednesday": 2,
    "Thursday": 3,
    "Friday": 4,
}


def parse_title(title_text):
    """Extract year and day from a title row."""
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
    if not text:
        return ""
    return re.sub(r"\s+", " ", text.strip())


def extract_course_info(course_cell, venue_cell, lecturer_cell):
    """Extract course code and name from a cell triplet."""
    course_text = clean_text(course_cell)
    venue_text = clean_text(venue_cell)
    lecturer_text = clean_text(lecturer_cell)

    if not course_text:
        return None

    code_match = re.match(
        r"([A-Z]{2,5}\s+\d{3}(?:\s+[A-Z])?(?:\s*\([A-Z]\))?)", course_text
    )
    if code_match:
        course_code = code_match.group(1).strip()
        course_name = course_text[code_match.end():].strip()
    else:
        course_code = course_text
        course_name = ""

    return {
        "courseCode": course_code,
        "courseName": course_name,
        "lecturer": lecturer_text,
        "venue": venue_text,
    }


def split_table_into_sections(table):
    """Split a table that may contain multiple day sections.

    Yields (year, day, col_map, rows) tuples; a new section starts at each
    title row.
    """
    sections = []
    current_year = None
    current_day = None
    current_col_map = None
    current_rows = []

    for row in table:
        cell0 = row[0] if row[0] else ""

        if "COLLEGE OF ENGINEERING" in cell0.upper() or "TIMETABLE" in cell0.upper():
            if current_year and current_day and current_col_map and current_rows:
                sections.append((current_year, current_day, current_col_map, current_rows))
                current_rows = []
            year, day = parse_title(cell0)
            if year and day:
                current_year = year
                current_day = day
                current_col_map = None
            continue

        if cell0.strip() == "PERIOD":
            current_col_map = parse_header(row)
            continue

        if current_year and current_day and current_col_map:
            current_rows.append(row)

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
                            entries[program_code].append(
                                {
                                    **info,
                                    "day": day,
                                    "startTime": start_time,
                                    "endTime": end_time,
                                }
                            )

        row_idx += 1

    return entries


def normalize_time(t):
    parts = t.split(":")
    return f"{int(parts[0]):02d}:{parts[1]}"


def deduplicate_courses(courses):
    seen = set()
    unique = []
    for c in courses:
        key = (c["courseCode"], c["day"], c["startTime"], c["endTime"])
        if key not in seen:
            seen.add(key)
            unique.append(c)
    return unique


def parse_class_pdf(source, semester_start, semester_end, last_updated=None, name_map=None):
    """Parse a class-timetable PDF.

    source: path string, bytes, or file-like object.
    name_map: optional {normalized course code -> course name} to backfill names.
    Returns {"PROG-YEAR": schedule_dict} keyed like the output filenames.
    """
    if isinstance(source, (bytes, bytearray)):
        source = io.BytesIO(source)
    last_updated = last_updated or date.today().isoformat()

    all_data = defaultdict(lambda: defaultdict(list))

    with pdfplumber.open(source) as pdf:
        for page in pdf.pages:
            for table in page.extract_tables() or []:
                if len(table) < 3:
                    continue
                for year, day, col_map, rows in split_table_into_sections(table):
                    entries = parse_section(rows, year, day, col_map)
                    for program_code, courses in entries.items():
                        all_data[(program_code, year)][day].extend(courses)

    results = {}
    for (program_code, year) in sorted(all_data.keys()):
        day_data = all_data[(program_code, year)]
        all_courses = []
        for day_courses in day_data.values():
            all_courses.extend(day_courses)

        all_courses = deduplicate_courses(all_courses)
        all_courses.sort(key=lambda c: (DAY_ORDER.get(c["day"], 5), c["startTime"]))

        if name_map:
            for c in all_courses:
                if not c["courseName"]:
                    c["courseName"] = name_map.get(normalize_code(c["courseCode"]), "")

        results[f"{program_code}-{year}"] = {
            "program": program_code,
            "programName": HEADER_TO_NAME.get(program_code, program_code),
            "year": year,
            "semesterStart": semester_start,
            "semesterEnd": semester_end,
            "lastUpdated": last_updated,
            "courses": all_courses,
        }

    return results


_CODE_SUFFIX = re.compile(r"\s*\((P|[A-Z])\)\s*$")
_SECTION = re.compile(r"\s+[A-Z]$")


def normalize_code(code):
    """'MATH 152 A' / 'ME 157 (P)' -> 'MATH 152' / 'ME 157'."""
    code = _CODE_SUFFIX.sub("", code.strip())
    code = _SECTION.sub("", code)
    return re.sub(r"\s+", " ", code).upper()


def title_case(name):
    """'COMMUNICATION SKILLS II' -> 'Communication Skills II'."""
    small = {"and", "of", "the", "in", "for", "to", "with"}
    out = []
    for i, w in enumerate(name.strip().split()):
        if re.fullmatch(r"[IVX]+", w):
            out.append(w)  # roman numeral
        elif w in {"GIS", "VLSI", "CAD"}:
            out.append(w)
        elif w.lower() in small and i != 0:
            out.append(w.lower())
        else:
            out.append(w.capitalize())
    return " ".join(out)


def build_name_map(exams_dir=None, schedules_dir=None):
    """Course-name lookup from existing repo data.

    Exam data carries full (uppercase) names; existing schedules carry
    already-enriched names. Existing schedule names win so casing stays
    stable across re-ingests.
    """
    import glob
    import json
    import os

    names = {}
    if exams_dir and os.path.isdir(exams_dir):
        for path in glob.glob(os.path.join(exams_dir, "*.json")):
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            for e in data.get("exams", []):
                code = normalize_code(e.get("courseCode", ""))
                name = (e.get("courseName") or "").strip()
                if code and name and code not in names:
                    names[code] = title_case(name)
    if schedules_dir and os.path.isdir(schedules_dir):
        for path in glob.glob(os.path.join(schedules_dir, "*.json")):
            with open(path, encoding="utf-8") as f:
                data = json.load(f)
            for c in data.get("courses", []):
                code = normalize_code(c.get("courseCode", ""))
                name = (c.get("courseName") or "").strip()
                if code and name:
                    names[code] = name  # enriched names override
    return names
