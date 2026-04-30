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
        <div className="hero-eyebrow">College of Engineering</div>
        <h1 className="hero-title">
          Your timetable,
          <br />
          <em>in your calendar.</em>
        </h1>
        <p className="hero-sub">
          Pick your program — we&apos;ll generate a clean weekly view and a
          one-tap subscription link for Google or Apple Calendar.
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
            Subscribe once. Updates flow into your calendar when timetables
            change.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Bell />
          </div>
          <div className="feature-tile-title">Reminders</div>
          <div className="feature-tile-sub">
            Native pings before each class — no extra app to install.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Pin />
          </div>
          <div className="feature-tile-title">Venue + lecturer</div>
          <div className="feature-tile-sub">
            Each event carries everything from the original PDF.
          </div>
        </div>
        <div className="feature-tile">
          <div className="feature-tile-icon">
            <Icon.Sparkle />
          </div>
          <div className="feature-tile-title">Exams next</div>
          <div className="feature-tile-sub">
            Mid-sem and end-of-sem schedules are coming to the same feed.
          </div>
        </div>
      </div>

      <div
        style={{
          padding: "8px 20px 24px",
          textAlign: "center",
          color: "var(--fg-faint)",
          fontSize: 11,
          fontFamily: "var(--font-mono)",
        }}
      >
        v1 · CoE undergrad · {semesterLabel}
      </div>
    </div>
  );
}
