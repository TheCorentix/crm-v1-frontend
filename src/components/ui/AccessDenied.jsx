// src/components/ui/AccessDenied.jsx
import React from "react";
import { LockIcon } from "./Icons";

/**
 * AccessDenied — shown when a user navigates to an unauthorized section.
 *
 * Props:
 *   role {string} — user role
 *   tab  {string} — attempted tab key
 */
export default function AccessDenied({ role, tab }) {
  const tabLabel = {
    pre:    "Pre-Sales Desk",
    post:   "Post-Sales Desk",
    sales:  "Sales Overview",
    admins: "System Administration",
    bank:   "Bank Portal",
    contacts: "Contacts Registry",
    leads:  "Leads Pipeline",
  }[tab] || tab;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        minHeight: 380,
        gap: 16,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.4) 0%, rgba(11, 18, 33, 0.6) 100%)",
        border: "1px dashed rgba(239, 68, 68, 0.25)",
        borderRadius: 20,
        padding: 40,
        marginTop: 20,
      }}
    >
      <div
        style={{
          width: 56,
          height: 56,
          borderRadius: "50%",
          background: "rgba(239, 68, 68, 0.12)",
          border: "1px solid rgba(239, 68, 68, 0.3)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "#f87171",
        }}
      >
        <LockIcon size={24} color="#f87171" />
      </div>

      <div style={{ fontSize: 20, fontWeight: 800, color: "#f87171", letterSpacing: -0.3 }}>
        Access Restricted
      </div>

      <div style={{ fontSize: 13, color: "#94a3b8", textAlign: "center", maxWidth: 420, lineHeight: 1.6 }}>
        Your authenticated role <span style={{ color: "#f1f5f9", fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>[{role}]</span> does not have security clearance for the <strong style={{ color: "#38bdf8" }}>{tabLabel}</strong> module.
      </div>
    </div>
  );
}
