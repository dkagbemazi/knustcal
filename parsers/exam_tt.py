"""
Core exam-timetable parser: PDF bytes/path -> per program-year exam dicts.

Used by scripts/parse_exam_timetable.py (CLI) and api/parse.py (portal).
"""

import io
import re
from collections import defaultdict
from datetime import date, datetime

import pdfplumber

# Map exam-timetable program codes to the app's canonical program codes.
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
    t = clean(t).upper().replace(" ", "")
    for fmt in ("%I:%M%p", "%I%p"):
        try:
            return datetime.strptime(t, fmt).strftime("%H:%M")
        except ValueError:
            continue
    return ""


def parse_session(sess_text):
    m = SESSION_PATTERN.search(clean(sess_text))
    if not m:
        return None, "", ""
    return int(m.group(1)), to_24h(m.group(2)), to_24h(m.group(3))


def parse_table(table, data):
    exam_date = None
    weekday = None
    session_no = None
    start = end = ""

    for row in table:
        cell0 = clean(row[0]) if row and row[0] else ""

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

        cls = clean(row[3]) if len(row) > 3 else ""
        m = CLASS_PATTERN.match(cls)
        if not m or not exam_date:
            continue

        year = int(m.group(1))
        code = EXAM_CODE_TO_CODE.get(m.group(2))
        if not code:
            continue

        data[(code, year)].append(
            {
                "courseCode": clean(row[0]),
                "courseName": clean(row[1]) if len(row) > 1 else "",
                "examiner": clean(row[2]) if len(row) > 2 else "",
                "venue": clean_venue(row[5]) if len(row) > 5 else "",
                "date": exam_date,
                "day": weekday or "",
                "startTime": start,
                "endTime": end,
                "session": session_no,
            }
        )


def parse_exam_pdf(source, exam_type, semester, last_updated=None):
    """Parse an exam-timetable PDF.

    source: path string, bytes, or file-like object.
    Returns {"PROG-YEAR": exam_schedule_dict}.
    """
    if isinstance(source, (bytes, bytearray)):
        source = io.BytesIO(source)
    last_updated = last_updated or date.today().isoformat()

    data = defaultdict(list)
    with pdfplumber.open(source) as pdf:
        for page in pdf.pages:
            for table in page.extract_tables() or []:
                parse_table(table, data)

    results = {}
    for (code, year) in sorted(data.keys()):
        exams = data[(code, year)]
        seen = set()
        unique = []
        for e in exams:
            key = (e["courseCode"], e["date"], e["startTime"])
            if key not in seen:
                seen.add(key)
                unique.append(e)
        unique.sort(key=lambda e: (e["date"], e["startTime"]))

        results[f"{code}-{year}"] = {
            "program": code,
            "year": year,
            "examType": exam_type,
            "semester": semester,
            "lastUpdated": last_updated,
            "exams": unique,
        }

    return results
