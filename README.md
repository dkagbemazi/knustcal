This is a [Next.js](https://nextjs.org) project bootstrapped with [`create-next-app`](https://nextjs.org/docs/app/api-reference/cli/create-next-app).

## Getting Started

First, run the development server:

```bash
npm run dev
# or
yarn dev
# or
pnpm dev
# or
bun dev
```

Open [http://localhost:3000](http://localhost:3000) with your browser to see the result.

You can start editing the page by modifying `app/page.tsx`. The page auto-updates as you edit the file.

This project uses [`next/font`](https://nextjs.org/docs/app/building-your-application/optimizing/fonts) to automatically optimize and load [Geist](https://vercel.com/font), a new font family for Vercel.

## Learn More

To learn more about Next.js, take a look at the following resources:

- [Next.js Documentation](https://nextjs.org/docs) - learn about Next.js features and API.
- [Learn Next.js](https://nextjs.org/learn) - an interactive Next.js tutorial.

You can check out [the Next.js GitHub repository](https://github.com/vercel/next.js) - your feedback and contributions are welcome!

## Deploy on Vercel

The easiest way to deploy your Next.js app is to use the [Vercel Platform](https://vercel.com/new?utm_medium=default-template&filter=next.js&utm_source=create-next-app&utm_campaign=create-next-app-readme) from the creators of Next.js.

Check out our [Next.js deployment documentation](https://nextjs.org/docs/app/building-your-application/deploying) for more details.

## Ingestion portal (V3)

`/submit` lets an admin upload a timetable PDF, preview the parsed data per
program, and publish — no dev machine needed.

How it works:

1. **Parse** — the PDF posts to `api/parse.py`, a Python (Flask) serverless
   function on Vercel that runs the same parsers as the CLI scripts
   (shared package in `parsers/`). Nothing is persisted at this step.
2. **Preview** — the portal renders the extracted schedule per program-year
   for human review. Bad parse → don't publish.
3. **Publish** — `/api/publish` (Node) commits the JSON files plus the
   source PDF to `main` via the GitHub API. Vercel redeploys automatically
   and subscribed calendars pick up the new data on their next poll.
   Versioning and rollback come from git history (`git revert`).

Required environment variables (see `.env.example`): `ADMIN_PASSPHRASE`,
`GITHUB_TOKEN` (fine-grained PAT, Contents read/write), `GITHUB_REPO`.

Local development: run `python api/parse.py` (Flask on :5328) alongside
`next dev` — a dev-only rewrite proxies `/api/parse` to Flask.
