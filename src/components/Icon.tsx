import { SVGProps } from "react";

const baseProps = {
  fill: "none",
  stroke: "currentColor",
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

type Props = SVGProps<SVGSVGElement>;

export const Icon = {
  Calendar: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <rect x="3" y="5" width="18" height="16" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  ),
  Clock: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  ),
  Pin: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M12 21s7-7 7-12a7 7 0 1 0-14 0c0 5 7 12 7 12z" />
      <circle cx="12" cy="9" r="2.5" />
    </svg>
  ),
  User: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <circle cx="12" cy="8" r="3.5" />
      <path d="M5 21c1.5-3.5 4-5 7-5s5.5 1.5 7 5" />
    </svg>
  ),
  Sun: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2v2M12 20v2M4 12H2M22 12h-2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5" />
    </svg>
  ),
  Moon: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M21 13A9 9 0 1 1 11 3a7 7 0 0 0 10 10z" />
    </svg>
  ),
  ChevronRight: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M9 6l6 6-6 6" />
    </svg>
  ),
  ChevronLeft: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M15 6l-6 6 6 6" />
    </svg>
  ),
  Plus: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  ),
  Copy: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <rect x="9" y="9" width="11" height="11" rx="2" />
      <path d="M5 15V5a2 2 0 0 1 2-2h10" />
    </svg>
  ),
  Check: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M5 12l5 5 9-11" />
    </svg>
  ),
  Download: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M12 4v12m0 0l-4-4m4 4l4-4M4 20h16" />
    </svg>
  ),
  Home: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M3 11l9-7 9 7v9a2 2 0 0 1-2 2h-4v-7h-6v7H5a2 2 0 0 1-2-2z" />
    </svg>
  ),
  List: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01" />
    </svg>
  ),
  Grid: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <rect x="3" y="3" width="7" height="7" rx="1" />
      <rect x="14" y="3" width="7" height="7" rx="1" />
      <rect x="3" y="14" width="7" height="7" rx="1" />
      <rect x="14" y="14" width="7" height="7" rx="1" />
    </svg>
  ),
  Bell: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M6 8a6 6 0 1 1 12 0c0 7 3 7 3 9H3c0-2 3-2 3-9zM10 20a2 2 0 0 0 4 0" />
    </svg>
  ),
  X: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M6 6l12 12M18 6L6 18" />
    </svg>
  ),
  Sparkle: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M12 3l1.5 5L19 9.5 13.5 11 12 16l-1.5-5L5 9.5 10.5 8z" />
    </svg>
  ),
  ArrowLeft: (p: Props) => (
    <svg viewBox="0 0 24 24" {...baseProps} {...p}>
      <path d="M19 12H5m0 0l6-6m-6 6l6 6" />
    </svg>
  ),
};
