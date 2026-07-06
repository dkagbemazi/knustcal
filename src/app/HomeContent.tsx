"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Program } from "@/lib/types";
import TopBar from "@/components/TopBar";
import { Icon } from "@/components/Icon";

export default function HomeContent({
  programs,
  semesterLabel,
}: {
  programs: Program[];
  semesterLabel: string;
}) {
  const router = useRouter();
  const defaultProgram = programs[0]?.code ?? "";
  const [program, setProgram] = useState(defaultProgram);
  const [year, setYear] = useState("2");

  const handleLaunch = () => {
    if (program && year) {
      router.push(`/schedule/${program.toLowerCase()}/${year}`);
    }
  };

  return (
    <div className="scroll-y">
      <TopBar title="KNUSTCal" subtitle={semesterLabel} showBrand />

      <div className="hero">
        <div className="hero-eyebrow">College of Engineering · 18 programs</div>
        <h1 className="hero-title">
          Your timetable,
          <br />
          <em>in your calendar.</em>
        </h1>
        <p className="hero-sub">
          Classes and exam papers for every CoE program — as a clean weekly
          view and a one-tap calendar subscription with reminders built in.
        </p>
      </div>

      <div className="onboard-card">
        <div className="field">
          <div className="field-label">Program</div>
          <div className="select-wrap">
            <select
              value={program}
              onChange={(e) => setProgram(e.target.value)}
            >
              {programs.map((p) => (
                <option key={p.code} value={p.code}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div className="field">
          <div className="field-label">Year</div>
          <div className="select-wrap">
            <select value={year} onChange={(e) => setYear(e.target.value)}>
              {[1, 2, 3, 4].map((y) => (
                <option key={y} value={y}>
                  Year {y}
                </option>
              ))}
            </select>
          </div>
        </div>
        <button
          className="btn btn-primary btn-block btn-lg"
          style={{ marginTop: 4 }}
          onClick={handleLaunch}
          disabled={!program || !year}
        >
          View schedule
          <Icon.ChevronRight />
        </button>
      </div>

      <div className="feature-row">
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Calendar />
          </div>
          <div className="feature-tile-title">Auto-sync</div>
          <div className="feature-tile-sub">
            Subscribe once. Timetable revisions flow into your calendar
            automatically.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Bell />
          </div>
          <div className="feature-tile-title">Reminders</div>
          <div className="feature-tile-sub">
            1-day and 30-minute alerts on every class and exam paper.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Sparkle />
          </div>
          <div className="feature-tile-title">Exam timetables</div>
          <div className="feature-tile-sub">
            Every paper with date, venue and a countdown — on the Exams tab.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Pin />
          </div>
          <div className="feature-tile-title">Share in one tap</div>
          <div className="feature-tile-sub">
            Send your class group the link on WhatsApp — no setup for them.
          </div>
        </div>
      </div>

      <div style={{ padding: "0 20px" }}>
        <a href="/submit" className="submit-link">
          <span
            style={{
              display: "grid",
              placeItems: "center",
              width: 34,
              height: 34,
              borderRadius: 10,
              background: "var(--bg-elev)",
              border: "1px solid var(--line)",
              color: "var(--fg-muted)",
              flexShrink: 0,
            }}
          >
            <Icon.Calendar style={{ width: 16, height: 16 }} />
          </span>
          <span style={{ flex: 1, minWidth: 0 }}>
            <span style={{ display: "block", fontSize: 13, fontWeight: 500 }}>
              Course rep or admin?
            </span>
            <span
              style={{
                display: "block",
                fontSize: 12,
                color: "var(--fg-muted)",
                marginTop: 1,
              }}
            >
              Submit a new timetable PDF — parse, preview and publish.
            </span>
          </span>
          <Icon.ChevronRight
            style={{ width: 15, height: 15, color: "var(--fg-subtle)", flexShrink: 0 }}
          />
        </a>
      </div>

      <div
        style={{
          padding: "14px 20px 24px",
          textAlign: "center",
          color: "var(--fg-faint)",
          fontSize: 11,
          fontFamily: "var(--font-mono)",
        }}
      >
        18 CoE programs · classes + exams · {semesterLabel}
      </div>
    </div>
  );
}
