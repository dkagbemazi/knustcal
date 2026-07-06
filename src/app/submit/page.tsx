import type { Metadata } from "next";
import SubmitPortal from "./SubmitPortal";

export const metadata: Metadata = {
  title: "KNUSTCal — Timetable Ingestion Portal",
  robots: { index: false },
};

export default function SubmitPage() {
  return <SubmitPortal />;
}
