"""
Vercel Python serverless function: parse an uploaded timetable PDF.

POST multipart/form-data:
    file        — the PDF
    type        — "class" | "exam"
    passphrase  — must match ADMIN_PASSPHRASE env var
    # class-type extras
    semesterStart, semesterEnd (YYYY-MM-DD)
    # exam-type extras
    examType (e.g. "Mid-Semester"), semester (e.g. "2025/2026 Semester 2")

Returns {"files": {"COE-1": {...}, ...}, "summary": {...}} — parse preview
only; nothing is persisted. Publishing happens via /api/publish (Node),
which commits approved data to the repo.
"""

import json
import os
import sys

from flask import Flask, jsonify, request

ROOT = os.path.join(os.path.dirname(__file__), "..")
sys.path.insert(0, ROOT)
from parsers.class_tt import build_name_map, parse_class_pdf  # noqa: E402
from parsers.exam_tt import parse_exam_pdf  # noqa: E402

app = Flask(__name__)

MAX_PDF_BYTES = 15 * 1024 * 1024  # 15 MB


@app.post("/api/parse")
def parse():
    passphrase = os.environ.get("ADMIN_PASSPHRASE")
    if not passphrase:
        return jsonify({"error": "Server is missing ADMIN_PASSPHRASE"}), 500
    if request.form.get("passphrase") != passphrase:
        return jsonify({"error": "Wrong passphrase"}), 401

    pdf = request.files.get("file")
    if not pdf:
        return jsonify({"error": "No PDF uploaded"}), 400
    blob = pdf.read()
    if len(blob) > MAX_PDF_BYTES:
        return jsonify({"error": "PDF larger than 15 MB"}), 413
    if not blob.startswith(b"%PDF"):
        return jsonify({"error": "File does not look like a PDF"}), 400

    kind = request.form.get("type", "class")

    try:
        if kind == "class":
            semester_start = request.form.get("semesterStart", "")
            semester_end = request.form.get("semesterEnd", "")
            if not semester_start or not semester_end:
                return jsonify({"error": "semesterStart and semesterEnd are required"}), 400
            # Backfill course names from existing repo data so a portal
            # publish never wipes the name enrichment.
            name_map = build_name_map(
                exams_dir=os.path.join(ROOT, "data", "exams"),
                schedules_dir=os.path.join(ROOT, "data", "schedules"),
            )
            files = parse_class_pdf(blob, semester_start, semester_end, name_map=name_map)
            count_key = "courses"
        elif kind == "exam":
            exam_type = request.form.get("examType", "Mid-Semester")
            semester = request.form.get("semester", "")
            if not semester:
                return jsonify({"error": "semester label is required"}), 400
            files = parse_exam_pdf(blob, exam_type, semester)
            count_key = "exams"
        else:
            return jsonify({"error": f"Unknown type {kind!r}"}), 400
    except Exception as exc:  # surfacing parser failures to the reviewer is the point
        return jsonify({"error": f"Parse failed: {exc}"}), 422

    if not files:
        return (
            jsonify({"error": "Parsed zero program-years — is this the right PDF layout?"}),
            422,
        )

    programs = sorted({v["program"] for v in files.values()})
    total = sum(len(v[count_key]) for v in files.values())

    return jsonify(
        {
            "files": files,
            "summary": {
                "type": kind,
                "fileCount": len(files),
                "programs": programs,
                "totalEntries": total,
            },
        }
    )


if __name__ == "__main__":
    app.run(port=5328, debug=True)
