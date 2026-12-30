// src/components/ui/StateBadge.jsx
import React from "react";
import { stateStyle } from "../../data/constants";

/**
 * StateBadge — modern glowing status pill for lead/loan stages.
 *
 * Props:
 *   state {string} — snake_case or Title Case state key
 */
export default function StateBadge({ state }) {
  if (!state) return null;

  const normalizedKey = String(state).toLowerCase().replace(/\s+/g, "_");
  const s = stateStyle[normalizedKey] || stateStyle[state] || {
    bg: "rgba(100, 116, 139, 0.12)",
    border: "rgba(100, 116, 139, 0.3)",
    text: "#94a3b8"
  };

  const displayText = String(state).replace(/_/g, " ");

  return (
    <span
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 6,
        fontFamily: "'DM Mono', monospace",
        fontSize: 10,
        fontWeight: 600,
        letterSpacing: 0.3,
        padding: "3px 10px",
        borderRadius: 999,
        border: `1px solid ${s.border}`,
        background: s.bg,
        color: s.text,
        whiteSpace: "nowrap",
        boxShadow: `0 1px 4px ${s.border}22`,
      }}
    >
      <span
        style={{
          width: 5,
          height: 5,
          borderRadius: "50%",
          background: s.text,
          boxShadow: `0 0 6px ${s.text}`,
          flexShrink: 0,
        }}
      />
      {displayText}
    </span>
  );
}
