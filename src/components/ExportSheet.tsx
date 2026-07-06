"use client";

import { useState } from "react";
import { track } from "@vercel/analytics";
import { Icon } from "./Icon";

export default function ExportSheet({
  program,
  year,
  onClose,
  kind = "classes",
}: {
  program: string;
  year: number;
  onClose: () => void;
  kind?: "classes" | "exams";
}) {
  const [toast, setToast] = useState<string | null>(null);

  const isExams = kind === "exams";
  const apiBase = isExams ? "exams" : "calendar";
  const path = `/api/${apiBase}/${program.toLowerCase()}/${year}`;
  const fullUrl =
    typeof window !== "undefined" ? `${window.location.origin}${path}` : path;
  const subscribeUrl = fullUrl.replace(/^https?:\/\//, "webcal://");

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 1800);
  };

  const evt = (name: string) =>
    track(name, { program: program.toUpperCase(), year, kind });

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(fullUrl);
    } catch {
      // ignore
    }
    evt("subscribe_copy");
    showToast("Link copied");
  };

  const handleDownload = () => {
    window.location.href = path;
    evt("download_ics");
    showToast("Downloading .ics");
  };

  const openGoogle = () => {
    // Google Calendar's add-by-URL endpoint
    const url = `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(fullUrl)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    evt("provider_google");
    showToast("Opening Google Calendar");
  };

  const openApple = () => {
    // Apple Calendar uses webcal:// to subscribe
    window.location.href = subscribeUrl;
    evt("provider_apple");
    showToast("Opening Apple Calendar");
  };

  const openOutlook = () => {
    const url = `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(fullUrl)}&name=${encodeURIComponent(`KNUSTCal ${program.toUpperCase()} Y${year}${isExams ? " Exams" : ""}`)}`;
    window.open(url, "_blank", "noopener,noreferrer");
    evt("provider_outlook");
    showToast("Opening Outlook");
  };

  const shareWhatsApp = () => {
    const scheduleUrl =
      typeof window !== "undefined"
        ? `${window.location.origin}/schedule/${program.toLowerCase()}/${year}`
        : "";
    const msg = isExams
      ? `📝 KNUST CoE ${program.toUpperCase()} Year ${year} exam timetable — see every paper and add reminders to your calendar: ${scheduleUrl}`
      : `📅 KNUST CoE ${program.toUpperCase()} Year ${year} class timetable — view it and subscribe so it lands in your calendar: ${scheduleUrl}`;
    window.open(
      `https://wa.me/?text=${encodeURIComponent(msg)}`,
      "_blank",
      "noopener,noreferrer"
    );
    evt("whatsapp_share");
    showToast("Opening WhatsApp");
  };

  const handlePrint = () => {
    evt("print_schedule");
    onClose();
    // Let the sheet close before the print dialog snapshots the page.
    setTimeout(() => window.print(), 150);
  };

  return (
    <>
      <div className="sheet-backdrop" onClick={onClose} />
      <div className="sheet" role="dialog" aria-modal="true">
        <div className="sheet-handle" />
        <div className="sheet-h">
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "start",
              gap: 12,
            }}
          >
            <div>
              <div className="sheet-title">
                {isExams ? "Add exams to your calendar" : "Add to your calendar"}
              </div>
              <div className="sheet-sub">
                {isExams
                  ? "Every paper as a timed event with 1-day and 30-minute reminders."
                  : "Subscribe once — events update automatically when the timetable is revised."}
              </div>
            </div>
            <button className="icon-btn" onClick={onClose} aria-label="Close">
              <Icon.X />
            </button>
          </div>
        </div>

        <div className="sheet-body">
          <div className="field-label" style={{ marginBottom: 8 }}>
            Subscription URL
          </div>
          <div className="url-field">
            <span
              style={{
                minWidth: 0,
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {fullUrl}
            </span>
            <button
              className="btn btn-ghost"
              style={{
                padding: "6px 10px",
                fontSize: 12,
                borderRadius: 8,
                flexShrink: 0,
              }}
              onClick={handleCopy}
            >
              <Icon.Copy /> Copy
            </button>
          </div>

          <div className="providers">
            <button className="provider" onClick={openGoogle}>
              <div
                className="provider-logo"
                style={{ background: "#4285F4", color: "white" }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  G
                </span>
              </div>
              <div className="provider-name">Google Calendar</div>
            </button>
            <button className="provider" onClick={openApple}>
              <div
                className="provider-logo"
                style={{ background: "var(--fg)", color: "var(--bg)" }}
              >
                <Icon.Calendar style={{ width: 14, height: 14 }} />
              </div>
              <div className="provider-name">Apple Calendar</div>
            </button>
            <button className="provider" onClick={openOutlook}>
              <div
                className="provider-logo"
                style={{ background: "#0078D4", color: "white" }}
              >
                <span
                  style={{
                    fontFamily: "var(--font-mono)",
                    fontWeight: 700,
                    fontSize: 14,
                  }}
                >
                  O
                </span>
              </div>
              <div className="provider-name">Outlook</div>
            </button>
            <button className="provider" onClick={handleDownload}>
              <div
                className="provider-logo"
                style={{
                  background: "var(--bg-elev)",
                  color: "var(--fg-muted)",
                  border: "1px solid var(--line)",
                }}
              >
                <Icon.Download style={{ width: 14, height: 14 }} />
              </div>
              <div className="provider-name">Download .ics</div>
            </button>
          </div>

          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button
              className="btn btn-block"
              style={{ background: "#25D366", color: "#fff" }}
              onClick={shareWhatsApp}
            >
              Share on WhatsApp
            </button>
            <button className="btn btn-ghost btn-block" onClick={handlePrint}>
              Print / Save PDF
            </button>
          </div>

          <div style={{ marginTop: 22 }}>
            <div className="field-label" style={{ marginBottom: 10 }}>
              How it works
            </div>
            <div className="steps">
              <div className="step">
                <div className="step-num mono">1</div>
                <div className="step-body">
                  Copy the link above.
                  <small>Or tap a calendar provider for a one-tap import.</small>
                </div>
              </div>
              <div className="step">
                <div className="step-num mono">2</div>
                <div className="step-body">
                  Paste into your calendar&apos;s &quot;Subscribe from URL&quot; option.
                  <small>Settings → Add calendar → From URL.</small>
                </div>
              </div>
              <div className="step">
                <div className="step-num mono">3</div>
                <div className="step-body">
                  Apple Calendar &amp; Outlook: reminders work out of the box.
                  <small>
                    Every event ships with 1-day and 30-minute alerts built in.
                  </small>
                </div>
              </div>
              <div className="step">
                <div className="step-num mono">4</div>
                <div className="step-body">
                  Google Calendar: turn on notifications once.
                  <small>
                    Google ignores built-in reminders on subscribed calendars.
                    On calendar.google.com open Settings → click this calendar
                    under &quot;Settings for other calendars&quot; → Event
                    notifications → add &quot;30 minutes&quot; and &quot;1
                    day&quot;. Notifications then fire for every event.
                  </small>
                </div>
              </div>
            </div>
          </div>

          <div
            className="card-flat"
            style={{
              marginTop: 18,
              display: "flex",
              gap: 10,
              alignItems: "start",
            }}
          >
            <div
              style={{
                width: 24,
                height: 24,
                borderRadius: 8,
                background: "var(--bg-elev)",
                border: "1px solid var(--line)",
                display: "grid",
                placeItems: "center",
                flexShrink: 0,
                color: "var(--accent)",
              }}
            >
              <Icon.Sparkle style={{ width: 13, height: 13 }} />
            </div>
            <div
              style={{
                fontSize: 12.5,
                color: "var(--fg-muted)",
                lineHeight: 1.4,
              }}
            >
              {isExams ? (
                <>
                  <strong style={{ color: "var(--fg)", fontWeight: 500 }}>
                    Heads up:
                  </strong>{" "}
                  exam dates and venues can change — always confirm with your
                  department before each paper.
                </>
              ) : (
                <>
                  <strong style={{ color: "var(--fg)", fontWeight: 500 }}>
                    Tip:
                  </strong>{" "}
                  add your exams too — tap the Exams tab, then Add to calendar.
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <div className="toast">
          <Icon.Check /> {toast}
        </div>
      )}
    </>
  );
}
