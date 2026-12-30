// src/components/ui/Toast.jsx
import React, { useEffect } from "react";
import { CheckCircleIcon, AlertCircleIcon } from "./Icons";

/**
 * Toast — floating notification with frosted glass styling and auto-dismiss.
 *
 * Props:
 *   msg    {string}   — notification message
 *   color  {string}   — accent color
 *   onDone {function} — dismiss callback
 */
export default function Toast({ msg, color = "#10b981", onDone }) {
  useEffect(() => {
    const t = setTimeout(onDone, 3200);
    return () => clearTimeout(t);
  }, [onDone]);

  const isError = color.includes("ef4444") || color.includes("dc2626") || color.includes("b91c1c");

  return (
    <div
      style={{
        position: "fixed",
        bottom: 28,
        right: 28,
        zIndex: 9999,
        background: "rgba(15, 23, 42, 0.95)",
        border: `1px solid ${color}55`,
        borderLeft: `3px solid ${color}`,
        borderRadius: 12,
        padding: "14px 20px",
        fontSize: 13,
        fontWeight: 500,
        display: "flex",
        alignItems: "center",
        gap: 12,
        boxShadow: "0 12px 36px rgba(0, 0, 0, 0.6), 0 0 20px rgba(0, 0, 0, 0.3)",
        backdropFilter: "blur(16px)",
        animation: "slideUp 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        color: "#f8fafc",
        maxWidth: 420,
      }}
    >
      <div style={{ color, display: "flex", alignItems: "center", flexShrink: 0 }}>
        {isError ? <AlertCircleIcon size={18} color={color} /> : <CheckCircleIcon size={18} color={color} />}
      </div>
      <div style={{ flex: 1, lineHeight: 1.4 }}>{msg}</div>
      <button
        onClick={onDone}
        style={{
          background: "none",
          border: "none",
          color: "#64748b",
          cursor: "pointer",
          padding: 4,
          marginLeft: 4,
          fontSize: 14,
          lineHeight: 1,
        }}
        aria-label="Dismiss notification"
      >
        ✕
      </button>
    </div>
  );
}
