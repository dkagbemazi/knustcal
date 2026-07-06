"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import TopBar from "@/components/TopBar";
import { Icon } from "@/components/Icon";

type Kind = "class" | "exam";
type Stage = "form" | "parsing" | "preview" | "publishing" | "done";

interface ClassRow {
  courseCode: string;
  courseName: string;
  lecturer: string;
  venue: string;
  day: string;
  startTime: string;
  endTime: string;
}
interface ExamRow {
  courseCode: string;
  courseName: string;
  examiner: string;
  venue: string;
  date: string;
  startTime: string;
  endTime: string;
}
interface ParseResult {
  files: Record<string, Record<string, unknown>>;
  summary: {
    type: Kind;
    fileCount: number;
    programs: string[];
    totalEntries: number;
  };
}

function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const url = reader.result as string;
      resolve(url.slice(url.indexOf(",") + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function SubmitPortal() {
  const router = useRouter();
  const [stage, setStage] = useState<Stage>("form");
  const [error, setError] = useState<string | null>(null);

  // form state
  const [passphrase, setPassphrase] = useState("");
  const [kind, setKind] = useState<Kind>("class");
  const [semesterStart, setSemesterStart] = useState("2026-05-25");
  const [semesterEnd, setSemesterEnd] = useState("2026-09-04");
  const [examType, setExamType] = useState("Mid-Semester");
  const [semesterLabel, setSemesterLabel] = useState("2025/2026 Semester 2");
  const [file, setFile] = useState<File | null>(null);

  // parse + publish state
  const [result, setResult] = useState<ParseResult | null>(null);
  const [selectedKey, setSelectedKey] = useState<string>("");
  const [commitUrl, setCommitUrl] = useState<string>("");

  const fileKeys = useMemo(
    () => (result ? Object.keys(result.files).sort() : []),
    [result]
  );

  const handleParse = async () => {
    if (!file || !passphrase) return;
    setError(null);
    setStage("parsing");
    try {
      const form = new FormData();
      form.append("file", file);
      form.append("passphrase", passphrase);
      form.append("type", kind);
      if (kind === "class") {
        form.append("semesterStart", semesterStart);
        form.append("semesterEnd", semesterEnd);
      } else {
        form.append("examType", examType);
        form.append("semester", semesterLabel);
      }
      const res = await fetch("/api/parse", { method: "POST", body: form });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Parse failed (${res.status})`);
      setResult(json);
      setSelectedKey(Object.keys(json.files).sort()[0] || "");
      setStage("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("form");
    }
  };

  const handlePublish = async () => {
    if (!result || !file) return;
    setError(null);
    setStage("publishing");
    try {
      const pdfBase64 = await fileToBase64(file);
      const res = await fetch("/api/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          passphrase,
          kind,
          files: result.files,
          pdf: { name: file.name, base64: pdfBase64 },
          message: `Publish ${kind} timetable via ingestion portal: ${file.name}`,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || `Publish failed (${res.status})`);
      setCommitUrl(json.url);
      setStage("done");
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
      setStage("preview");
    }
  };

  const selected = result?.files[selectedKey] as
    | { courses?: ClassRow[]; exams?: ExamRow[] }
    | undefined;
  const rows: (ClassRow | ExamRow)[] =
    (selected?.courses as ClassRow[]) || (selected?.exams as ExamRow[]) || [];

  return (
    <div className="scroll-y">
      <TopBar
        title="Ingestion Portal"
        subtitle="Upload · Preview · Publish"
        onBack={() => router.push("/")}
      />

      {error && (
        <div className="portal-error" role="alert">
          {error}
        </div>
      )}

      {(stage === "form" || stage === "parsing") && (
        <div className="onboard-card">
          <div className="field">
            <div className="field-label">Admin passphrase</div>
            <input
              className="input"
              type="password"
              value={passphrase}
              onChange={(e) => setPassphrase(e.target.value)}
              placeholder="Required to parse and publish"
            />
          </div>

          <div className="field">
            <div className="field-label">Timetable type</div>
            <div className="select-wrap">
              <select value={kind} onChange={(e) => setKind(e.target.value as Kind)}>
                <option value="class">Class schedule</option>
                <option value="exam">Exam timetable</option>
              </select>
            </div>
          </div>

          {kind === "class" ? (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <div className="field">
                <div className="field-label">Teaching starts</div>
                <input
                  className="input"
                  type="date"
                  value={semesterStart}
                  onChange={(e) => setSemesterStart(e.target.value)}
                />
              </div>
              <div className="field">
                <div className="field-label">Semester ends</div>
                <input
                  className="input"
                  type="date"
                  value={semesterEnd}
                  onChange={(e) => setSemesterEnd(e.target.value)}
                />
              </div>
            </div>
          ) : (
            <>
              <div className="field">
                <div className="field-label">Exam type</div>
                <div className="select-wrap">
                  <select value={examType} onChange={(e) => setExamType(e.target.value)}>
                    <option value="Mid-Semester">Mid-Semester</option>
                    <option value="End-of-Semester">End-of-Semester</option>
                  </select>
                </div>
              </div>
              <div className="field">
                <div className="field-label">Semester label</div>
                <input
                  className="input"
                  value={semesterLabel}
                  onChange={(e) => setSemesterLabel(e.target.value)}
                  placeholder="e.g. 2025/2026 Semester 2"
                />
              </div>
            </>
          )}

          <div className="field">
            <div className="field-label">Timetable PDF</div>
            <label className="file-drop">
              <input
                type="file"
                accept="application/pdf"
                style={{ display: "none" }}
                onChange={(e) => setFile(e.target.files?.[0] ?? null)}
              />
              {file ? (
                <span className="mono" style={{ fontSize: 13 }}>
                  {file.name} · {(file.size / 1024).toFixed(0)} KB
                </span>
              ) : (
                <span style={{ color: "var(--fg-subtle)", fontSize: 13 }}>
                  Tap to choose a PDF
                </span>
              )}
            </label>
          </div>

          <button
            className="btn btn-primary btn-block btn-lg"
            onClick={handleParse}
            disabled={!file || !passphrase || stage === "parsing"}
          >
            {stage === "parsing" ? "Parsing…" : "Parse & preview"}
            <Icon.ChevronRight />
          </button>

          <p style={{ fontSize: 12, color: "var(--fg-subtle)", margin: 0, lineHeight: 1.45 }}>
            Nothing goes live at this step. You&apos;ll review the extracted
            data per program before publishing.
          </p>
        </div>
      )}

      {(stage === "preview" || stage === "publishing") && result && (
        <>
          <div className="todaystrip">
            <span className="todaystrip-dot" />
            <div className="todaystrip-text" style={{ flex: 1 }}>
              <strong>{result.summary.fileCount} program-years</strong> ·{" "}
              {result.summary.totalEntries} entries ·{" "}
              {result.summary.programs.length} programs
            </div>
          </div>

          <div className="section-h">
            <div className="title">Preview</div>
            <div className="meta mono">{selectedKey}</div>
          </div>

          <div style={{ padding: "0 20px" }}>
            <div className="select-wrap" style={{ marginBottom: 12 }}>
              <select
                value={selectedKey}
                onChange={(e) => setSelectedKey(e.target.value)}
              >
                {fileKeys.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div className="preview-table-wrap">
              <table className="preview-table">
                <thead>
                  <tr>
                    {kind === "class" ? (
                      <>
                        <th>Day</th>
                        <th>Time</th>
                        <th>Course</th>
                        <th>Venue</th>
                        <th>Lecturer</th>
                      </>
                    ) : (
                      <>
                        <th>Date</th>
                        <th>Time</th>
                        <th>Course</th>
                        <th>Venue</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i}>
                      {kind === "class" ? (
                        <>
                          <td>{(r as ClassRow).day.slice(0, 3)}</td>
                          <td className="mono">
                            {r.startTime}–{r.endTime}
                          </td>
                          <td>
                            <span className="mono">{r.courseCode}</span>
                            {r.courseName ? ` ${r.courseName}` : ""}
                          </td>
                          <td>{r.venue}</td>
                          <td>{(r as ClassRow).lecturer}</td>
                        </>
                      ) : (
                        <>
                          <td className="mono">{(r as ExamRow).date}</td>
                          <td className="mono">
                            {r.startTime}–{r.endTime}
                          </td>
                          <td>
                            <span className="mono">{r.courseCode}</span>
                            {r.courseName ? ` ${r.courseName}` : ""}
                          </td>
                          <td>{r.venue}</td>
                        </>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", gap: 8, margin: "16px 0 8px" }}>
              <button
                className="btn btn-ghost btn-block"
                onClick={() => {
                  setResult(null);
                  setStage("form");
                }}
                disabled={stage === "publishing"}
              >
                Back
              </button>
              <button
                className="btn btn-accent btn-block"
                onClick={handlePublish}
                disabled={stage === "publishing"}
              >
                {stage === "publishing" ? "Publishing…" : "Publish to live"}
              </button>
            </div>
            <p style={{ fontSize: 12, color: "var(--fg-subtle)", lineHeight: 1.45 }}>
              Publishing commits this data to the repository. The site
              redeploys automatically and subscribed calendars update on
              their next poll. Rollback is a git revert.
            </p>
          </div>
        </>
      )}

      {stage === "done" && (
        <div className="onboard-card" style={{ textAlign: "center" }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 16,
              background: "var(--accent-soft)",
              color: "var(--accent)",
              display: "grid",
              placeItems: "center",
              margin: "4px auto 2px",
            }}
          >
            <Icon.Check style={{ width: 24, height: 24 }} />
          </div>
          <div style={{ fontSize: 17, fontWeight: 600 }}>Published</div>
          <p style={{ fontSize: 13, color: "var(--fg-muted)", margin: 0, lineHeight: 1.5 }}>
            The commit is on its way to production. Vercel redeploys in about
            a minute; calendars refresh on their next poll.
          </p>
          <a
            href={commitUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn btn-outline btn-block"
          >
            View commit
          </a>
          <button
            className="btn btn-ghost btn-block"
            onClick={() => {
              setStage("form");
              setResult(null);
              setFile(null);
              setCommitUrl("");
            }}
          >
            Ingest another PDF
          </button>
        </div>
      )}

      <div className="spacer-lg" />
    </div>
  );
}
