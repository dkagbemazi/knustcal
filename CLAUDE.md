# KNUSTCal — Build Instructions for Claude Code

You are building **KNUSTCal**, a web app that turns KNUST College of Engineering timetable PDFs into a personal visual schedule with Google Calendar subscription support. Read this file fully before writing any code.

Full product spec is in `SPEC.md`. This file is your build guide — it tells you *how* to work, `SPEC.md` tells you *what* to build.

---

## What Already Exists

```
old_timetables/          ← Source PDFs. Do not modify these.
  DRAFT 4 PART 2.pdf     ← Primary class schedule source (use this for V1 parser)
  DRAFT 3 PART 2 indus.pdf
  DRAFT 2 PART 2.pdf
  DRAFT TIMETABLE FOR FIRST SEMESTER END OF SEMESTER EXAMINATION.pdf
  FINAL MIDSEMESTER TIMETABLE 2(1).pdf
  FINAL MIDSEMESTER TIMETABLE.pdf
  MID SEMESTER DRAFT TIMETABLE 2023_24.pdf
SPEC.md                  ← Full PRD, data models, URL structure, feature requirements
CLAUDE.md                ← This file
```

Everything else needs to be built.

---

## Tech Stack

Use these exact tools — do not substitute:

| Layer | Tool |
|---|---|
| Framework | Next.js 14 with App Router + TypeScript |
| Styling | Tailwind CSS |
| iCal generation | `ical-generator` (npm package) |
| PDF parsing | Python 3 + `pdfplumber` (separate script, not part of Next.js) |
| Data storage | JSON files in `/data/` — no database |
| Deployment target | Vercel (free tier) |

---

## Build Order

Work through these steps in sequence. Do not skip ahead. Each step has a verification check — do not proceed until it passes.

---

### Step 1 — Scaffold the Next.js project

```bash
npx create-next-app@latest . --typescript --tailwind --app --no-src-dir --import-alias "@/*"
npm install ical-generator
```

Create the full folder structure from `SPEC.md` (Folder Structure section):
- `data/schedules/` — empty for now
- `scripts/` — for Python parser
- `app/schedule/[program]/[year]/` — schedule page route
- `app/api/calendar/[program]/[year]/` — iCal API route
- `components/` — UI components
- `lib/` — data + iCal utilities

Create two placeholder JSON files so the app doesn't crash before the parser runs:
- `data/programs.json` — populate immediately using the programs list in `SPEC.md`
- `data/semesterConfig.json` — use these placeholder dates for now (update before launch):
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

**Verify**: `npm run dev` starts without errors. `localhost:3000` loads.

---

### Step 2 — Write the PDF parser

Create `scripts/parse_class_timetable.py` and `scripts/requirements.txt`.

The class timetable PDF (`old_timetables/DRAFT 4 PART 2.pdf`) is a **program-as-column, time-as-row matrix**. The structure per page:
- First column = time slot (e.g. `7:00 - 7:55`)
- Remaining columns = one per program (e.g. COE, EE, BME, ME…)
- Day headers span full rows (e.g. "MONDAY", "TUESDAY")
- Each cell contains: course code, course name, lecturer name, venue — often on separate lines within the cell
- Some cells are empty (no class that period)
- Some courses span multiple time rows (longer sessions)

The parser must:
1. Open the PDF with `pdfplumber`
2. Extract tables page by page
3. Build a mapping of column index → program code from header rows
4. Track current day as it reads down the table
5. For each non-empty cell at (time_row, program_col): parse course code, name, lecturer, venue
6. Handle multi-row spans by checking if consecutive rows have the same course in the same column
7. Output one JSON file per program-year to `data/schedules/[PROGRAM]-[YEAR].json`

JSON schema for each output file is in `SPEC.md` (Data Model section).

```bash
# Run from project root
cd scripts
pip install -r requirements.txt
python parse_class_timetable.py \
  --pdf="../old_timetables/DRAFT 4 PART 2.pdf" \
  --output="../data/schedules/"
```

**Verify**: 
- `data/schedules/` contains multiple JSON files (expect ~60 files for ~15 programs × 4 years)
- Open `data/schedules/COE-2.json` and manually check 3–4 entries against the PDF
- Open `data/schedules/IND-1.json` — if it looks wrong or sparse, also run against `DRAFT 3 PART 2 indus.pdf` and merge

---

### Step 3 — Build the data layer

Create `lib/timetable.ts`:
- TypeScript types: `Course`, `ProgramSchedule`, `Program`, `SemesterConfig`
- `getPrograms()` — reads and returns `data/programs.json`
- `getSchedule(program: string, year: number)` — reads and returns the matching `data/schedules/[PROGRAM]-[YEAR].json`
- `getSemesterConfig()` — reads and returns `data/semesterConfig.json`

All functions should throw a clear error if the file doesn't exist (invalid program/year combo).

Create `lib/ical.ts`:
- `generateIcal(schedule: ProgramSchedule, config: SemesterConfig): string`
- Generates a valid `.ics` string using `ical-generator`
- Each course produces **two VEVENT entries** — one for the pre-midsem teaching block, one for the post-midsem block
- Block 1: `DTSTART` = first occurrence of that weekday on or after `teachingStart`, `RRULE UNTIL` = day before `midsemStart`
- Block 2: `DTSTART` = first occurrence of that weekday on or after `teachingResumes`, `RRULE UNTIL` = `teachingEnd`
- `SUMMARY` = `{courseCode} – {courseName}`
- `LOCATION` = venue
- `DESCRIPTION` = `Lecturer: {lecturer}\nCourse Code: {courseCode}`
- `UID` = `{courseCode}-{day}-block{1|2}@knustcal`

See `SPEC.md` (iCal Subscription — Technical Detail) for a worked example.

**Verify**: Write a quick test — call `generateIcal()` with mock data and `console.log` the output. Confirm `BEGIN:VCALENDAR`, two `VEVENT` blocks per course, correct `RRULE` dates.

---

### Step 4 — Build the homepage

`app/page.tsx`:
- Two dropdowns: Program (full names from `programs.json`) and Year (1–4)
- "View Schedule" button → navigates to `/schedule/[program]/[year]`
- Program dropdown values = lowercase program code (e.g. `coe`, `ee`)
- Show the product name: **KNUSTCal**
- Tagline: *"Your KNUST timetable, in your calendar."*
- Keep it clean — dark background, minimal UI, similar feel to EaseCHAOS

**Verify**: Selecting "Computer Engineering" + "Year 2" and clicking View Schedule navigates to `/schedule/coe/2`.

---

### Step 5 — Build the WeekTimeline component

`components/WeekTimeline.tsx`:
- Horizontal grid: time on X-axis (7:00am–6:00pm in 30-min increments), days Mon–Fri on Y-axis
- Course blocks positioned absolutely based on `startTime` and `endTime`
- Each block shows: course code + name (bold), lecturer (smaller), venue (smaller)
- Blocks are color-coded by course — use a consistent hash of the course code to pick from a palette of 6–8 colors
- Blocks should not overflow their time slot boundaries
- Horizontal scrolling on mobile if the timeline is too wide

---

### Step 6 — Build the DayView component

`components/DayView.tsx`:
- Vertical list of courses for a single day, sorted by start time
- Each card shows: time range, course code + name, lecturer, venue
- Navigation: previous/next day buttons, day name as heading
- Defaults to today's day of the week (Mon–Fri); if weekend, default to Monday

---

### Step 7 — Build the schedule page

`app/schedule/[program]/[year]/page.tsx`:
- Load schedule data using `getSchedule(program, year)` — return 404 if not found
- Page heading: `{programName} – Year {year}`
- Toggle between WeekTimeline and DayView — default to DayView on mobile (screen width < 768px), WeekTimeline on desktop
- Back button → returns to homepage
- Include the `CalendarExport` component (built in Step 9)
- The URL itself (`/schedule/coe/2`) is the share link — no extra share button needed

**Verify**: `/schedule/coe/2` loads with real course data. Check a few blocks against the PDF.

---

### Step 8 — Build the iCal API route

`app/api/calendar/[program]/[year]/route.ts`:

```ts
export async function GET(
  request: Request,
  { params }: { params: { program: string; year: string } }
) {
  // Load schedule + semesterConfig
  // Generate .ics string using lib/ical.ts
  // Return with correct headers:
  //   Content-Type: text/calendar; charset=utf-8
  //   Content-Disposition: attachment; filename="knustcal-{program}-{year}.ics"
}
```

This endpoint is the calendar subscription URL. It must return fresh data on every request — do not cache.

**Verify**: 
1. Open `http://localhost:3000/api/calendar/coe/2.ics` in browser — file should download
2. Open the downloaded file in a text editor — confirm `BEGIN:VCALENDAR`, `VEVENT` blocks, `RRULE` entries
3. Go to Google Calendar → Other calendars → From URL → paste `http://localhost:3000/api/calendar/coe/2.ics` — events should appear on correct days with correct names

---

### Step 9 — Build the CalendarExport component

`components/CalendarExport.tsx`:
- Two buttons side by side:
  - **"Subscribe to Calendar"** — copies the `.ics` subscription URL to clipboard, shows "Copied!" confirmation for 2 seconds
  - **"Download .ics"** — triggers a file download of the same URL
- Subscription URL format: `https://[domain]/api/calendar/[program]/[year].ics`
- On localhost, use `http://localhost:3000` as base; in production, use the actual domain (read from `NEXT_PUBLIC_BASE_URL` env var, fallback to `window.location.origin`)

---

### Step 10 — Mobile polish

- Test every page at 375px width (iPhone SE size) using browser DevTools
- DayView must be fully usable with no horizontal scroll
- WeekTimeline can horizontal-scroll on mobile — that's acceptable
- Dropdowns on homepage must be full-width on mobile
- Course blocks in DayView must not overflow their cards
- Touch targets (buttons, nav) must be at least 44px tall

---

### Step 11 — Pre-deploy checks

Run through every item in the pre-launch checklist in `SPEC.md` (Pre-launch checklist section). Fix anything that fails before proceeding.

Then:
```bash
npm run build
```
Fix all TypeScript errors and build warnings. The build must pass clean.

---

## Critical Constraints — Do Not Violate These

1. **The iCal API URL structure must never change after launch.** Students paste `/api/calendar/[program]/[year].ics` into Google Calendar. If the URL changes, their subscriptions break silently. The URL is a contract.

2. **No database in V1.** All data is JSON files in `/data/`. Simple, fast, version-controlled.

3. **No auth in V1.** All pages and API routes are public.

4. **No exam schedule in V1.** The exam PDFs are in `old_timetables/` for reference only. Do not build exam features — they are V2.

5. **Two VEVENT blocks per course, not one.** A single `RRULE` spanning the whole semester would show classes during midsem and end-of-semester exam weeks. Always generate block-1 (pre-midsem) and block-2 (post-midsem) separately.

6. **The `old_timetables/` folder is read-only.** The parser reads from it. Nothing writes to it.

---

## When You Get Stuck

- **Parser can't extract the table cleanly**: Try `pdfplumber`'s `page.debug_tablefinder()` to visualise what it's detecting. The table borders in KNUST PDFs can be inconsistent — experiment with `table_settings` parameters.
- **iCal events appear on wrong dates**: The `DTSTART` must land on the correct weekday. Use Python's `datetime` or JS `Date` to find the first Monday/Tuesday/etc. on or after `teachingStart`.
- **Program not found error**: Check that the program code in the URL is lowercase and matches a key in `programs.json`. The parser output filenames must match exactly.
- **Vercel build fails**: Most likely a TypeScript type error or a `fs.readFileSync` call that doesn't work in the Edge runtime — use Node.js runtime for any route that reads files.

---

## Environment Variables

Create `.env.local` in the project root:
```
NEXT_PUBLIC_BASE_URL=http://localhost:3000
```

For Vercel deployment, add this variable in the Vercel dashboard with the production URL.

---

## Definition of Done for V1

The build is complete when:
- [ ] All CoE undergraduate programs and years have populated schedule JSON files
- [ ] Homepage program/year selector works
- [ ] Schedule page shows correct weekly and daily views
- [ ] `/api/calendar/[program]/[year].ics` returns valid iCal with two VEVENT blocks per course
- [ ] Google Calendar subscription test passes (events appear on correct days)
- [ ] Mobile layout works at 375px
- [ ] `npm run build` passes with no errors
- [ ] Deployed to Vercel and accessible via public URL
