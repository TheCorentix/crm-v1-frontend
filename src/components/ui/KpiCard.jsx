// src/components/ui/KpiCard.jsx
import React from "react";

/**
 * KpiCard — executive stat card with colored accent and micro-indicator.
 *
 * Props:
 *   icon     {string|ReactNode} — icon or emoji
 *   label    {string}           — metric title
 *   val      {string|number}    — displayed metric value
 *   color    {string}           — hex or rgb accent color
 *   wide     {boolean}          — span 2 grid columns
 *   sub      {string}           — optional subtitle/description
 *   progress {number}           — optional progress bar percentage (0-100)
 */
export default function KpiCard({ icon, label, val, color = "#0ea5e9", wide = false, sub, progress }) {
  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.85) 0%, rgba(11, 18, 33, 0.95) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.07)",
        borderTop: `2px solid ${color}`,
        borderRadius: 14,
        padding: "18px 20px 16px",
        position: "relative",
        overflow: "hidden",
        transition: "all 0.2s cubic-bezier(0.16, 1, 0.3, 1)",
        boxShadow: "0 8px 20px rgba(0, 0, 0, 0.25)",
        cursor: "default",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        ...(wide ? { gridColumn: "span 2" } : {}),
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-3px)";
        e.currentTarget.style.borderColor = `${color}66`;
        e.currentTarget.style.boxShadow = `0 12px 28px rgba(0, 0, 0, 0.4), 0 0 20px ${color}15`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.07)";
        e.currentTarget.style.borderTopColor = color;
        e.currentTarget.style.boxShadow = "0 8px 20px rgba(0, 0, 0, 0.25)";
      }}
    >
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 12 }}>
        <div
          style={{
            fontFamily: "'DM Mono', monospace",
            fontSize: 10,
            letterSpacing: 1.2,
            color: "#94a3b8",
            textTransform: "uppercase",
            fontWeight: 600,
          }}
        >
          {label}
        </div>
        {icon && (
          <div
            style={{
              width: 30,
              height: 30,
              borderRadius: 8,
              background: `${color}18`,
              border: `1px solid ${color}33`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              color: color,
            }}
          >
            {icon}
          </div>
        )}
      </div>

      <div
        style={{
          fontSize: 26,
          fontWeight: 800,
          letterSpacing: -0.5,
          color: color,
          lineHeight: 1.1,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          marginBottom: sub ? 4 : 8,
        }}
      >
        {val}
      </div>

      {sub && (
        <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>
          {sub}
        </div>
      )}

      {progress !== undefined && (
        <div
          style={{
            marginTop: 8,
            height: 4,
            borderRadius: 999,
            background: "rgba(255, 255, 255, 0.06)",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${Math.min(Math.max(Number(progress) || 0, 0), 100)}%`,
              height: "100%",
              background: `linear-gradient(90deg, ${color}aa, ${color})`,
              borderRadius: 999,
              transition: "width 0.6s ease",
            }}
          />
        </div>
      )}
    </div>
  );
}
