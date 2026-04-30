"use client";

import { Icon } from "./Icon";
import { useTheme } from "./ThemeProvider";

export default function TopBar({
  title,
  subtitle,
  onBack,
  rightSlot,
  showBrand = false,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  rightSlot?: React.ReactNode;
  showBrand?: boolean;
}) {
  const { theme, toggle } = useTheme();

  return (
    <div className="topbar">
      <div className="brand">
        {onBack ? (
          <button className="icon-btn" onClick={onBack} aria-label="Back">
            <Icon.ArrowLeft />
          </button>
        ) : showBrand ? (
          <div className="brandmark">k.</div>
        ) : null}
        <div style={{ minWidth: 0 }}>
          <div
            style={{
              fontSize: 14,
              fontWeight: 600,
              letterSpacing: "-0.01em",
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
            }}
          >
            {title}
          </div>
          {subtitle && (
            <div
              className="mono"
              style={{
                fontSize: 11,
                color: "var(--fg-subtle)",
                marginTop: 1,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {subtitle}
            </div>
          )}
        </div>
      </div>
      <div style={{ display: "flex", gap: 4, flexShrink: 0 }}>
        {rightSlot}
        <button className="icon-btn" onClick={toggle} aria-label="Toggle theme">
          {theme === "dark" ? <Icon.Sun /> : <Icon.Moon />}
        </button>
      </div>
    </div>
  );
}
