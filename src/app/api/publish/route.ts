import { NextRequest, NextResponse } from "next/server";

export const maxDuration = 60;

/**
 * Publish parsed timetable data by committing it to the repo.
 *
 * Vercel's filesystem is read-only, and the app's data layer is JSON in
 * git — so "publish" = one commit to main. Vercel then redeploys and
 * subscribed calendars pick the new data up on their next poll. Git
 * history doubles as the version log; rollback = git revert.
 *
 * Body: {
 *   passphrase: string,
 *   kind: "class" | "exam",
 *   files: { "COE-1": {...}, ... },       // parsed schedule/exam JSONs
 *   pdf?: { name: string, base64: string } // source PDF, archived in old_timetables/
 *   message?: string,
 *   branch?: string,                       // default "main" (tests use a scratch branch)
 * }
 */

const GITHUB_API = "https://api.github.com";

interface PublishBody {
  passphrase?: string;
  kind?: "class" | "exam";
  files?: Record<string, unknown>;
  pdf?: { name: string; base64: string };
  message?: string;
  branch?: string;
}

async function gh(
  token: string,
  path: string,
  init?: RequestInit
): Promise<Response> {
  return fetch(`${GITHUB_API}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
    },
  });
}

function sanitizeFileKey(key: string): string | null {
  // PROG-YEAR, e.g. COE-1 — reject anything path-like
  return /^[A-Z]{2,5}-[1-4]$/.test(key) ? key : null;
}

function sanitizePdfName(name: string): string {
  return name.replace(/[^A-Za-z0-9 ._()-]/g, "_").slice(0, 120);
}

export async function POST(request: NextRequest) {
  const adminPass = process.env.ADMIN_PASSPHRASE;
  const token = process.env.GITHUB_TOKEN;
  const repo = process.env.GITHUB_REPO || "dkagbemazi/knustcal";

  if (!adminPass || !token) {
    return NextResponse.json(
      { error: "Server is missing ADMIN_PASSPHRASE or GITHUB_TOKEN" },
      { status: 500 }
    );
  }

  let body: PublishBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  if (body.passphrase !== adminPass) {
    return NextResponse.json({ error: "Wrong passphrase" }, { status: 401 });
  }

  const kind = body.kind === "exam" ? "exam" : body.kind === "class" ? "class" : null;
  if (!kind) {
    return NextResponse.json({ error: "kind must be 'class' or 'exam'" }, { status: 400 });
  }
  if (!body.files || Object.keys(body.files).length === 0) {
    return NextResponse.json({ error: "No files to publish" }, { status: 400 });
  }

  const dir = kind === "class" ? "data/schedules" : "data/exams";
  const branch = body.branch || "main";

  // Build tree entries from the parsed files
  const tree: {
    path: string;
    mode: "100644";
    type: "blob";
    content?: string;
    sha?: string;
  }[] = [];

  for (const [key, data] of Object.entries(body.files)) {
    const safe = sanitizeFileKey(key);
    if (!safe) {
      return NextResponse.json({ error: `Bad file key: ${key}` }, { status: 400 });
    }
    tree.push({
      path: `${dir}/${safe}.json`,
      mode: "100644",
      type: "blob",
      content: JSON.stringify(data, null, 2) + "\n",
    });
  }

  try {
    // Archive the source PDF as a binary blob, if provided
    if (body.pdf?.base64 && body.pdf.name) {
      const blobRes = await gh(token, `/repos/${repo}/git/blobs`, {
        method: "POST",
        body: JSON.stringify({ content: body.pdf.base64, encoding: "base64" }),
      });
      if (!blobRes.ok) throw new Error(`blob: ${blobRes.status} ${await blobRes.text()}`);
      const blob = await blobRes.json();
      tree.push({
        path: `old_timetables/${sanitizePdfName(body.pdf.name)}`,
        mode: "100644",
        type: "blob",
        sha: blob.sha,
      });
    }

    // Base commit of the target branch
    const refRes = await gh(token, `/repos/${repo}/git/ref/heads/${branch}`);
    if (!refRes.ok) throw new Error(`ref: ${refRes.status} ${await refRes.text()}`);
    const baseSha: string = (await refRes.json()).object.sha;

    const baseCommitRes = await gh(token, `/repos/${repo}/git/commits/${baseSha}`);
    if (!baseCommitRes.ok) throw new Error(`base commit: ${baseCommitRes.status}`);
    const baseTreeSha: string = (await baseCommitRes.json()).tree.sha;

    // New tree on top of base
    const treeRes = await gh(token, `/repos/${repo}/git/trees`, {
      method: "POST",
      body: JSON.stringify({ base_tree: baseTreeSha, tree }),
    });
    if (!treeRes.ok) throw new Error(`tree: ${treeRes.status} ${await treeRes.text()}`);
    const newTreeSha: string = (await treeRes.json()).sha;

    // Commit + advance the ref
    const message =
      body.message ||
      `Publish ${kind} timetable via ingestion portal (${Object.keys(body.files).length} files)`;
    const commitRes = await gh(token, `/repos/${repo}/git/commits`, {
      method: "POST",
      body: JSON.stringify({ message, tree: newTreeSha, parents: [baseSha] }),
    });
    if (!commitRes.ok) throw new Error(`commit: ${commitRes.status} ${await commitRes.text()}`);
    const commit = await commitRes.json();

    const updateRes = await gh(token, `/repos/${repo}/git/refs/heads/${branch}`, {
      method: "PATCH",
      body: JSON.stringify({ sha: commit.sha, force: false }),
    });
    if (!updateRes.ok) throw new Error(`ref update: ${updateRes.status} ${await updateRes.text()}`);

    return NextResponse.json({
      ok: true,
      commit: commit.sha,
      url: `https://github.com/${repo}/commit/${commit.sha}`,
      branch,
      fileCount: Object.keys(body.files).length,
    });
  } catch (err) {
    return NextResponse.json(
      { error: `Publish failed — ${err instanceof Error ? err.message : String(err)}` },
      { status: 502 }
    );
  }
}
