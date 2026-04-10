# KNUSTCal — Product Spec (V1)
**College of Engineering Timetable Viewer + iCal Export**
*Author: Dickson Agbemazi | Last updated: April 2026*

---

## Problem Statement

KNUST students in the College of Engineering receive their class and exam timetables as dense, multi-page PDF files covering all programs simultaneously. A student must manually scan through 30–40 pages, locate their program's column or class code, transcribe relevant entries onto paper or into Excel, and then manually add events to their phone calendar — all with no reminders, no update notifications, and a high risk of transcription error. This costs every student 1–2 hours per semester and causes missed exams or wrong-venue appearances when timetables are revised.

---

## Goals

1. A CoE student can get their personal weekly class schedule on-screen in under 30 seconds by selecting Program + Year.
2. A student can subscribe to a calendar URL that adds all their classes to Google Calendar (or Apple Calendar) and stays up-to-date when timetables are revised.
3. Every CoE undergraduate program (all years) is supported from day one.
4. The product works well on mobile — the primary device for KNUST students.
5. When a revised timetable PDF is ingested, subscribed calendars update automatically on the student's next calendar sync.

---

## Non-Goals (V1)

- **Exam schedule** — out of scope for V1; will be V2. The exam PDF has a different data structure and the parser should be built separately.
- **Other KNUST colleges** (Science, CBAS, etc.) — different PDF formats; scale after CoE is proven.
- **User accounts / login** — no auth in V1. The subscription URL itself is the persistent link.
- **Push notifications** — calendar sync handles this natively; no need to build a notification system.
- **Clash detection** — useful but not core to V1 job-to-be-done.
- **Admin PDF ingestion portal** — in V1 and V2, new timetable PDFs are ingested by running the Python parser script manually. A web UI for admins and course reps to submit PDFs, preview parsed data, and publish to live is a V3 feature. This is the piece that eventually removes Dickson as the operational bottleneck.

---

## User Stories

### Primary User: CoE Undergraduate Student

**Discovery & Onboarding**
- As a CoE student, I want to select my program and year from a simple homepage so that I can get to my schedule without knowing any codes or abbreviations.
- As a Year 1 student new to campus, I want to see full program names (e.g. "Computer Engineering") not abbreviations (e.g. "COE") so that I can find my program without guessing.

**Viewing the Schedule**
- As a student, I want to see my weekly class schedule as a visual timetable (time on X-axis, days on Y-axis) so that I can understand my week at a glance.
- As a student on my phone, I want to view today's classes in a clean list so that I don't have to scroll a wide horizontal grid.
- As a student, I want to see the course code, course name, lecturer, and venue on each schedule block so that I have everything I need in one place.

**Calendar Export**
- As a student, I want to copy a subscription URL and paste it into Google Calendar so that my KNUST classes appear as recurring events and update automatically if the timetable changes.
- As a student, I want each calendar event to include the course name, course code, lecturer, and venue so that the event is as useful as a physical timetable.
- As a student, I want to download a one-time .ics file as a fallback if I don't want a subscription so that I can import to any calendar app.

**Sharing**
- As a student, I want to share a link to my timetable with a classmate (e.g. via WhatsApp) so that they can view or subscribe to the same schedule without setting it up themselves.

---

## Requirements

### P0 — Must Have (V1 cannot ship without these)

#### Timetable Data
- [ ] Parsed data for all CoE undergraduate programs (all years) sourced from the 2023/2024 Semester 1 timetable PDFs.
- [ ] Data stored as versioned JSON files in the repository. Each file covers one program-year combination.
- [ ] Data includes for each course slot: `courseCode`, `courseName`, `lecturer`, `venue`, `day` (Mon–Fri), `startTime`, `endTime`.

#### Homepage
- [ ] Program dropdown showing full program names (e.g. "Computer Engineering") mapped to internal codes (e.g. "COE").
- [ ] Year dropdown (Year 1 – Year 4).
- [ ] "View Schedule" button navigates to `/schedule/[program]/[year]`.
- [ ] Page is mobile-responsive.

#### Schedule Page (`/schedule/[program]/[year]`)
- [ ] Horizontal week timeline view: time on X-axis (7am–6pm), days (Mon–Fri) on Y-axis, course blocks positioned by time.
- [ ] Each block shows: course code + name, lecturer, venue.
- [ ] Daily view toggle: shows a vertical list of today's classes by default; user can navigate to other days.
- [ ] Back button returns to homepage with selections preserved.
- [ ] Page title shows program name and year (e.g. "Computer Engineering – Year 2").
- [ ] Shareable URL — the `/schedule/[program]/[year]` URL is the share link.

#### iCal Subscription (KEY DIFFERENTIATOR)
- [ ] API endpoint at `/api/calendar/[program]/[year].ics` returns a valid iCalendar (.ics) file.
- [ ] Each course generates a `VEVENT` with `RRULE:FREQ=WEEKLY` scoped to the semester date range.
- [ ] `SUMMARY` = Course name + code (e.g. "EE 287 – Circuit Theory").
- [ ] `LOCATION` = Venue.
- [ ] `DESCRIPTION` = Lecturer name + course code.
- [ ] `DTSTART` and `DTEND` use the semester start date + correct day-of-week + time.
- [ ] `RRULE` `UNTIL` = last day of semester.
- [ ] The endpoint returns fresh data on every request (so calendar apps that poll the URL get updates).
- [ ] A "Subscribe to Calendar" button on the schedule page copies the subscription URL to clipboard.
- [ ] A "Download .ics" button triggers a one-time file download of the same endpoint.

#### Mobile
- [ ] Homepage and schedule page are fully usable on a 375px wide screen.
- [ ] Daily view is the default on mobile (week timeline is available but secondary).

---

### P1 — Nice to Have (ship in fast-follow after V1)

- [ ] "Today's classes" banner at top of schedule page highlighting today's sessions.
- [ ] Color-coding of course blocks by course type (lecture vs. lab vs. tutorial).
- [ ] "Next Paper" / "Next Class" button (like EaseChaos) jumping to the next upcoming event.
- [ ] Semester selector (e.g. 2023/2024 Sem 1 vs. 2023/2024 Sem 2) when multiple datasets exist.
- [ ] Download schedule as PDF or image (for students who want to print/screenshot).
- [ ] "Copy WhatsApp share message" button that generates a text like: "Here's my KNUST CoE timetable: [URL]"

---

### P2 — Future / V2

- [ ] Exam schedule viewer and iCal export (separate PDF structure, separate parser).
- [ ] Clash detection — flag if two events overlap.
- [ ] Other KNUST colleges (Science, CBAS, SBE etc.) after CoE parser is stable.
- [ ] **[V3] PDF Ingestion Portal** — see full description below.
- [ ] "Timetable updated" badge shown when the admin has pushed a new version since a student last visited.
- [ ] WhatsApp bot integration for quick schedule lookup.

---

### V3 Feature Detail: PDF Ingestion Portal

**Problem it solves**: In V1 and V2, only a developer can ingest a new timetable PDF (by running the Python parser script locally). This is a bottleneck — every semester revision requires Dickson to be available. As the product scales to more colleges, this becomes unsustainable.

**Who can submit PDFs**: Two actor types —
- **Admin** (Dickson or a trusted maintainer): full access, can publish immediately.
- **Course Rep / Department Rep**: can submit a PDF for review; changes go live only after admin approval.

**Workflow**:
1. Submitter visits `/submit` (password-protected or invite-only in V3).
2. Selects: College, Semester, PDF type (Class Schedule or Exam).
3. Uploads PDF.
4. System runs the parser automatically on the uploaded file and shows a **preview** of the extracted data (table view, one program at a time).
5. Submitter (or admin) reviews the preview for errors — wrong venue, missing courses, garbled text.
6. Admin approves → data is published and all subscribed calendars update on next poll.
7. Admin rejects → submitter is notified with a comment explaining what to fix.

**Why the preview step is critical**: PDF parsing is never 100% reliable, especially when KNUST changes their timetable layout slightly between semesters. A human review gate before publishing prevents bad data going live to thousands of subscribed calendars.

**Data versioning**: Each ingestion creates a new version snapshot (e.g. `COE-2-v2.json`). The live endpoint always serves the latest approved version. Rollback to a previous version must be possible in case a bad approval slips through.

**Auth approach for V3**: Keep it simple — a shared admin passphrase for V3 (no full OAuth). Course reps get a single-use upload token generated by admin. Full user accounts are V4 if ever needed.

---

## Tech Stack

| Layer | Choice | Reason |
|---|---|---|
| Framework | Next.js 14 (App Router) + TypeScript | Clean URL routing, API routes for .ics endpoint, easy Vercel deploy |
| Styling | Tailwind CSS | Fast mobile-responsive layout |
| PDF Parsing | Python + `pdfplumber` | Best-in-class for table extraction from PDFs |
| iCal Generation | `ical-generator` (npm) | Simple, well-maintained, RFC-compliant .ics output |
| Data Storage | JSON files in `/data/` folder | No DB needed for V1; versioned with git; fast to serve |
| Hosting | Vercel (free tier) | Zero-config Next.js deploy, HTTPS included |

---

## Data Model

### Parsed Timetable JSON (`/data/schedules/[PROGRAM]-[YEAR].json`)

```json
{
  "program": "COE",
  "programName": "Computer Engineering",
  "year": 2,
  "semesterStart": "2024-01-15",
  "semesterEnd": "2024-05-10",
  "lastUpdated": "2024-01-10",
  "courses": [
    {
      "courseCode": "COE 251",
      "courseName": "Data Structures and Algorithms",
      "lecturer": "Akowuah Emmanuel Kofi",
      "venue": "VCR",
      "day": "Monday",
      "startTime": "07:00",
      "endTime": "07:55"
    }
  ]
}
```

### Semester Config (`/data/semesterConfig.json`)

```json
{
  "semester": "2023/2024 Semester 1",
  "teachingStart": "2024-01-15",
  "midsemStart": "2024-02-26",
  "midsemEnd": "2024-03-01",
  "teachingResumes": "2024-03-04",
  "teachingEnd": "2024-04-12",
  "examsStart": "2024-04-15",
  "examsEnd": "2024-05-03"
}
```
> Dates are illustrative. Update with real KNUST academic calendar dates before launch.

### Programs Registry (`/data/programs.json`)

```json
[
  { "code": "COE", "name": "Computer Engineering", "college": "Engineering" },
  { "code": "EE",  "name": "Electrical Engineering", "college": "Engineering" },
  { "code": "BME", "name": "Biomedical Engineering", "college": "Engineering" },
  { "code": "ME",  "name": "Mechanical Engineering", "college": "Engineering" },
  { "code": "CHE", "name": "Chemical Engineering", "college": "Engineering" },
  { "code": "CE",  "name": "Civil Engineering", "college": "Engineering" },
  { "code": "PETE","name": "Petroleum Engineering", "college": "Engineering" },
  { "code": "PCE", "name": "Petrochemical Engineering", "college": "Engineering" },
  { "code": "TEL", "name": "Telecommunications Engineering", "college": "Engineering" },
  { "code": "METE","name": "Metallurgical Engineering", "college": "Engineering" },
  { "code": "MSE", "name": "Materials Science Engineering", "college": "Engineering" },
  { "code": "MARI","name": "Marine Engineering", "college": "Engineering" },
  { "code": "AUTO","name": "Automobile Engineering", "college": "Engineering" },
  { "code": "IND", "name": "Industrial Engineering", "college": "Engineering" },
  { "code": "GEOL","name": "Geological Engineering", "college": "Engineering" },
  { "code": "AE",  "name": "Agricultural Engineering", "college": "Engineering" }
]
```

---

## Folder Structure

```
knustcal/
├── data/
│   ├── programs.json              # Program registry
│   ├── semesterConfig.json        # Semester dates (hardcoded V1, auto-generated V2+)
│   └── schedules/
│       ├── COE-1.json
│       ├── COE-2.json
│       ├── COE-3.json
│       ├── COE-4.json
│       ├── EE-1.json
│       └── ...                    # One file per program-year
├── scripts/
│   ├── parse_class_timetable.py   # PDF → JSON for class schedule
│   ├── parse_academic_calendar.py # V2: scrape KNUST website → semesterConfig.json
│   └── requirements.txt           # pdfplumber, pandas, requests, beautifulsoup4
├── src/
│   └── app/
│       ├── page.tsx               # Homepage (program + year selector)
│       ├── schedule/
│       │   └── [program]/
│       │       └── [year]/
│       │           └── page.tsx   # Schedule viewer
│       └── api/
│           └── calendar/
│               └── [program]/
│                   └── [year]/
│                       └── route.ts  # .ics subscription endpoint
├── src/components/
│   ├── WeekTimeline.tsx           # Horizontal week grid
│   ├── DayView.tsx                # Vertical single-day list
│   ├── CourseBlock.tsx            # Individual course card
│   ├── ProgramSelector.tsx        # Homepage dropdowns
│   └── CalendarExport.tsx         # Subscribe + Download buttons
└── src/lib/
    ├── timetable.ts               # Data loading + types
    └── ical.ts                    # iCal generation logic
```

---

## URL Structure

| URL | Description |
|---|---|
| `/` | Homepage — program + year selector |
| `/schedule/coe/2` | Class schedule for Computer Engineering Year 2 |
| `/schedule/ee/1` | Class schedule for Electrical Engineering Year 1 |
| `/api/calendar/coe/2.ics` | iCal subscription endpoint for COE Year 2 |

The `/api/calendar/[program]/[year].ics` URL is the one students paste into Google Calendar as a subscription. It must remain stable — do not change the URL structure after launch.

---

## Semester Date Model

### V1 — Hardcoded Assumption

KNUST's academic calendar is not machine-readable in V1. Use a fixed assumed window and encode it in `semesterConfig` in the data layer.

**Semester structure (16 weeks total):**
```
Week 1–6:   Teaching
Week 7:     Midsemester exams (classes SUSPENDED — no RRULE events this week)
Week 8–13:  Teaching resumes
Week 14–16: End-of-semester exams (classes SUSPENDED)
```

So teaching weeks are **1–6 and 8–13 = 12 weeks**. The iCal events must cover only these windows. This means two sets of `VEVENT` entries per course (before midsem break and after), or one `RRULE` with `EXDATE` entries excluding the suspended weeks. The cleaner approach is **two separate VEVENTs per course** — one block before midsem, one block after.

**Config object to hardcode per semester in `/data/semesterConfig.json`:**
```json
{
  "semester": "2023/2024 Semester 1",
  "teachingStart": "2024-01-15",
  "midsemStart": "2024-02-26",
  "midsemEnd": "2024-03-01",
  "teachingResumes": "2024-03-04",
  "teachingEnd": "2024-04-12",
  "examsStart": "2024-04-15",
  "examsEnd": "2024-05-03"
}
```
> **Note**: The exact dates above are placeholders. Before launch, Dickson must check the KNUST academic calendar and update these values. Everything else in the iCal generation is automated.

### V2 — Academic Calendar Parser

KNUST publishes academic calendars on their website (usually as a PDF or HTML table). In V2, add a scraper/parser that:
1. Fetches the academic calendar page (or PDF) from the KNUST website.
2. Extracts semester start, midsem week, and exam period dates.
3. Writes them to `semesterConfig.json` automatically.
4. Runs as a scheduled job (e.g. GitHub Actions cron) at the start of each semester.

This removes the only manual step remaining after V1.

---

## iCal Subscription — Technical Detail

Google Calendar's "From URL" subscription polls the URL approximately every 24 hours. The endpoint must:

1. Return `Content-Type: text/calendar; charset=utf-8`
2. Return `Content-Disposition: attachment; filename="knustcal-[program]-[year].ics"`
3. Generate **two `VEVENT` blocks per course** — one for the pre-midsem teaching block, one for the post-midsem teaching block — each with `RRULE:FREQ=WEEKLY;UNTIL=[blockEndDate]`
4. Use `DTSTART` with the correct day-of-week within the first teaching week
5. Include a `PRODID` and `VERSION:2.0` header

Example — a Monday 7:00am course produces two events:
```
BEGIN:VEVENT
UID:coe-251-block1@knustcal
SUMMARY:COE 251 – Data Structures and Algorithms (Block 1)
DTSTART:20240115T070000
DTEND:20240115T075500
RRULE:FREQ=WEEKLY;UNTIL=20240223T235959Z
LOCATION:VCR
DESCRIPTION:Lecturer: Akowuah Emmanuel Kofi\nCourse Code: COE 251
END:VEVENT

BEGIN:VEVENT
UID:coe-251-block2@knustcal
SUMMARY:COE 251 – Data Structures and Algorithms (Block 2)
DTSTART:20240304T070000
DTEND:20240304T075500
RRULE:FREQ=WEEKLY;UNTIL=20240412T235959Z
LOCATION:VCR
DESCRIPTION:Lecturer: Akowuah Emmanuel Kofi\nCourse Code: COE 251
END:VEVENT
```

**`DTSTART` day alignment**: The first occurrence must land on the correct day of week. E.g. if `teachingStart` is a Monday and the course is on Wednesday, `DTSTART` = `teachingStart + 2 days`.

---

## Source PDF Inventory

All source PDFs live in `old_timetables/` in the project root. This folder is the reference dataset for V1.

| File | Type | Use |
|---|---|---|
| `old_timetables/DRAFT 4 PART 2.pdf` | Class schedule | **Primary source for V1 parser** — most recent draft |
| `old_timetables/DRAFT 3 PART 2 indus.pdf` | Class schedule (Industrial Eng revision) | Supplementary — may contain corrected Industrial Eng data |
| `old_timetables/DRAFT 2 PART 2.pdf` | Class schedule | Earlier draft — use only to cross-check if DRAFT 4 has gaps |
| `old_timetables/DRAFT TIMETABLE FOR FIRST SEMESTER END OF SEMESTER EXAMINATION.pdf` | End-of-semester exams | V2 source |
| `old_timetables/FINAL MIDSEMESTER TIMETABLE.pdf` | Midsemester exams | V2 source |
| `old_timetables/FINAL MIDSEMESTER TIMETABLE 2(1).pdf` | Midsemester exams (revision) | V2 source — use this over the non-revised version |
| `old_timetables/MID SEMESTER DRAFT TIMETABLE 2023_24.pdf` | Midsemester exams (draft) | V2 reference — earlier draft, cross-check only |

> **Parser note on Industrial Eng**: `DRAFT 3 PART 2 indus.pdf` suggests Industrial Engineering had a separate revision. After running the main parser on DRAFT 4, manually verify the IND program output and cross-check against DRAFT 3 if anything looks off.

---

## PDF Parsing Strategy

The class timetable PDF (`old_timetables/DRAFT 4 PART 2.pdf`) is a **program-as-column, time-as-row matrix**. Each page covers one day or part of a day. The Python script must:

1. Use `pdfplumber` to extract tables page by page.
2. Identify the header row to map column index → program code.
3. Identify time column (first column) to extract `startTime` and `endTime`.
4. Identify day headers (spanning rows) to assign the correct day.
5. For each cell at `(time_row, program_column)`: extract course code, course name, lecturer, venue.
6. Handle merged cells (courses that span multiple time rows = longer duration).
7. Output one JSON file per program-year combination into `data/schedules/`.

**Run the parser once per timetable revision:**
```bash
cd scripts/
pip install -r requirements.txt
python parse_class_timetable.py \
  --pdf="../old_timetables/DRAFT 4 PART 2.pdf" \
  --output="../data/schedules/"
```

---

## Success Metrics

### Leading (measure within 2 weeks of launch)
- 100+ unique visitors in first week (shared via CoE WhatsApp groups).
- 50+ iCal subscription URL copies (tracked via a simple click counter on the button).
- < 3 seconds page load on mobile (Vercel analytics).

### Lagging (measure after 1 month)
- Students sharing the URL unprompted in WhatsApp groups (qualitative signal).
- Zero "wrong timetable" complaints (accuracy signal — the hardest one).
- Requests from students in other colleges asking for their college to be added (growth signal).

---

## Open Questions

| Question | Owner | Blocking? |
|---|---|---|
| Does the class timetable PDF have consistent column ordering across all pages? | Dickson (test parser) | Yes — affects parser design |
| Are there any programs in CoE that have group splits (Group A / Group B) at the class schedule level? | Dickson (check PDF) | Yes — if yes, identity model needs a third selector |
| What domain/name to use? (knustcal.com, knusttimetable.com, etc.) | Dickson | No — can launch on Vercel subdomain first |
| Should the .ics endpoint be rate-limited to prevent abuse? | Engineering | No — low traffic for V1, add later if needed |

---

## Build Order (Recommended Sequence for Claude Code)

1. **Set up Next.js project** with TypeScript + Tailwind. Initialize folder structure above.
2. **Write the Python PDF parser** and run it on `DRAFT 2 PART 2.pdf`. Produce the `/data/schedules/` JSON files. Verify accuracy for at least 3 programs manually.
3. **Build the data layer** (`src/lib/timetable.ts`) — functions to load and type the JSON data.
4. **Build the homepage** (`/`) — Program + Year dropdowns, "View Schedule" button.
5. **Build the WeekTimeline component** — horizontal grid with positioned course blocks.
6. **Build the DayView component** — vertical list for mobile.
7. **Build the schedule page** (`/schedule/[program]/[year]`) — wire up both views with a toggle.
8. **Build the iCal API route** (`/api/calendar/[program]/[year].ics`) — generate and return .ics.
9. **Build the CalendarExport component** — "Subscribe" (copy URL) + "Download .ics" buttons.
10. **Mobile polish** — test on 375px, ensure DayView is default on small screens.
11. **Deploy to Vercel** — connect GitHub repo, set up automatic deploys on push.
12. **Manual QA** — verify 3–4 programs against the original PDF for accuracy.

---

## Reference

- **Inspiration**: [EaseCHAOS](https://www.easechaos.xyz) (UMaT equivalent — same concept, different university)
- EaseCHAOS uses `/timetable/{dept}/{year}` and `/exam/{dept}/{year}` URL patterns.
- EaseCHAOS offers iCal download for exams only, and no iCal at all for class schedules — this is the gap KNUSTCal fills.
- All source PDFs are in `old_timetables/`. V1 parser targets `DRAFT 4 PART 2.pdf`. V2 exam parser targets `DRAFT TIMETABLE FOR FIRST SEMESTER END OF SEMESTER EXAMINATION.pdf` and `FINAL MIDSEMESTER TIMETABLE 2(1).pdf`.
