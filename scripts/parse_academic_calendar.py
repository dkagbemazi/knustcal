"""
Scrape the KNUST academic calendar page and propose a semesterConfig.json.

The calendar page is a numbered table — rows `1.N` belong to Semester 1 and
`2.N` to Semester 2, each with a label, a start date, and an end date:

    2.5  | Lectures Start             | Monday, May 25, 2026  | Monday, May 25, 2026
    2.11 | Mid-Semester Examinations  | Monday, July 6, 2026  | Friday, July 10, 2026
    2.14 | Second Semester Examinations | Monday, August 17, 2026 | Friday, September 4, 2026

Dry-run by default — inspect the output, then pass --write to update
../data/semesterConfig.json. The page layout can change between years, so
always eyeball the dry run first.

Usage:
    python parse_academic_calendar.py --semester=2 \
      --url="https://www.knust.edu.gh/academics/20252026-academic-calendar" \
      --semester-label="2025/2026 Semester 2"
    python parse_academic_calendar.py --semester=2 --write
"""

import argparse
import json
import re
import sys
from datetime import datetime, timedelta

import requests
from bs4 import BeautifulSoup

DATE_RE = re.compile(r"([A-Z][a-z]+)\s+(\d{1,2})\s*,\s*(\d{4})")


def parse_date(text):
    """First 'Month D, YYYY' in text -> 'YYYY-MM-DD', else None."""
    m = DATE_RE.search(text or "")
    if not m:
        return None
    for fmt in ("%B %d %Y", "%b %d %Y"):
        try:
            return datetime.strptime(
                f"{m.group(1)} {m.group(2)} {m.group(3)}", fmt
            ).strftime("%Y-%m-%d")
        except ValueError:
            continue
    return None


def next_monday(date_str):
    d = datetime.strptime(date_str, "%Y-%m-%d")
    d += timedelta(days=(7 - d.weekday()) % 7 or 7)
    return d.strftime("%Y-%m-%d")


def fetch_rows(url, semester):
    """Return [(label, startDate, endDate)] for the requested semester."""
    resp = requests.get(url, timeout=30, headers={"User-Agent": "KNUSTCal/1.0"})
    resp.raise_for_status()
    soup = BeautifulSoup(resp.text, "html.parser")

    prefix = re.compile(rf"^{semester}\.\d+$")
    rows = []
    for tr in soup.find_all("tr"):
        cells = [c.get_text(" ", strip=True) for c in tr.find_all(["td", "th"])]
        if len(cells) >= 4 and prefix.match(cells[0]):
            rows.append((cells[1], parse_date(cells[2]), parse_date(cells[3])))
    return rows


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument(
        "--url",
        default="https://www.knust.edu.gh/academics/20252026-academic-calendar",
    )
    parser.add_argument("--semester", type=int, choices=[1, 2], default=2)
    parser.add_argument("--semester-label", default=None)
    parser.add_argument("--write", action="store_true")
    parser.add_argument("--output", default="../data/semesterConfig.json")
    args = parser.parse_args()

    print(f"Fetching {args.url} (semester {args.semester}) ...", file=sys.stderr)
    rows = fetch_rows(args.url, args.semester)
    if not rows:
        print("No calendar rows found — page layout may have changed.", file=sys.stderr)
        sys.exit(1)

    teaching_start = teaching_end = None
    midsem_start = midsem_end = None
    exams_start = exams_end = None

    for label, start, end in rows:
        low = label.lower()
        if re.search(r"lectures?\s+start", low):
            teaching_start = start
        elif "mid-semester examination" in low or "mid semester examination" in low:
            midsem_start, midsem_end = start, end
        elif "teaching period" in low:
            teaching_end = end
        elif re.search(r"semester examinations", low):  # not mid-sem (matched above)
            exams_start, exams_end = start, end
        print(f"  {label:45s} {start}  {end}", file=sys.stderr)

    if teaching_end and exams_start:
        # Teaching officially ends the Friday before exams; prefer explicit row.
        pass

    config = {
        "semester": args.semester_label
        or f"{re.search(r'(\\d{4})(\\d{4})', args.url).group(1) if re.search(r'(\\d{4})(\\d{4})', args.url) else ''} Semester {args.semester}".strip(),
        "teachingStart": teaching_start,
        "midsemStart": midsem_start,
        "midsemEnd": midsem_end,
        "teachingResumes": next_monday(midsem_end) if midsem_end else None,
        "teachingEnd": teaching_end,
        "examsStart": exams_start,
        "examsEnd": exams_end,
    }

    print(json.dumps(config, indent=2))

    if args.write:
        if any(v is None for v in config.values()):
            print("Refusing to write: config has missing values.", file=sys.stderr)
            sys.exit(1)
        with open(args.output, "w", encoding="utf-8") as f:
            json.dump(config, f, indent=2)
            f.write("\n")
        print(f"Wrote {args.output}", file=sys.stderr)


if __name__ == "__main__":
    main()
