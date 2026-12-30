// src/components/layout/Sidebar.jsx
import React from "react";
import { NAV_TABS, roleConfig, ROLE_LABELS } from "../../data/constants";
import {
  DashboardIcon,
  ContactsIcon,
  LeadsIcon,
  FunnelIcon,
  BankIcon,
  ShieldIcon,
  LogOutIcon,
  ActivityIcon,
  BriefcaseIcon,
  CheckSquareIcon,
  MessageSquareIcon,
  ZapIcon,
  BarChartIcon,
  CpuIcon,
} from "../ui/Icons";

const TAB_ICONS = {
  sales:        DashboardIcon,
  crm:          ActivityIcon,
  contacts:     ContactsIcon,
  leads:        LeadsIcon,
  accounts:     BriefcaseIcon,
  productivity: CheckSquareIcon,
  comms:        MessageSquareIcon,
  pre:          FunnelIcon,
  post:         BankIcon,
  bank:         BankIcon,
  workflows:    ZapIcon,
  reports:      BarChartIcon,
  enterprise:   CpuIcon,
  admins:       ShieldIcon,
};

/**
 * Sidebar — fixed left navigation panel with modern enterprise layout.
 *
 * Props:
 *   user        {object}   — current authenticated user
 *   activeTab   {string}   — currently selected tab key
 *   onTabChange {function} — called with new tab key on nav-item click
 *   onLogout    {function} — called when "Sign out" is clicked
 */
export default function Sidebar({ user, activeTab, onTabChange, onLogout }) {
  const rc = user ? (roleConfig[user.role] || {}) : {};

  // Group nav tabs by section, filtered by user access
  const sections = NAV_TABS
    .filter((t) => t.show(user))
    .reduce((acc, tab) => {
      if (!acc[tab.section]) acc[tab.section] = [];
      acc[tab.section].push(tab);
      return acc;
    }, {});

  return (
    <nav
      className="sidebar"
      style={{
        position:      "fixed",
        top:           0,
        left:          0,
        width:         240,
        height:        "100vh",
        background:    "linear-gradient(180deg, #090e1a 0%, #060a13 100%)",
        borderRight:   "1px solid rgba(255, 255, 255, 0.08)",
        display:       "flex",
        flexDirection: "column",
        zIndex:        100,
        padding:       "20px 0 16px",
        fontFamily:    "'Plus Jakarta Sans', sans-serif",
        boxShadow:     "4px 0 24px rgba(0, 0, 0, 0.4)",
      }}
    >
      {/* Logo */}
      <div style={{ display: "flex", alignItems: "center", gap: 10, padding: "0 16px 18px", borderBottom: "1px solid #1e293b", marginBottom: 16 }}>
        <img
          src="/src/assets/logo.PNG"
          alt="Corentix"
          onError={(e) => {
            if (!e.currentTarget.dataset.retried) {
              e.currentTarget.dataset.retried = "1";
              e.currentTarget.src = "/src/assets/logo.png";
            } else if (e.currentTarget.dataset.retried === "1") {
              e.currentTarget.dataset.retried = "2";
              e.currentTarget.src = "/logo.png";
            }
          }}
          style={{
            width:        32,
            height:       32,
            objectFit:    "cover",
            borderRadius: "50%",
            flexShrink:   0,
            boxShadow:    "0 0 8px #0891b244, 0 0 16px #0891b222",
          }}
        />
        <div>
          <div style={{ fontSize: 13, fontWeight: 800, color: "#f1f5f9", letterSpacing: -0.3 }}>
            Corentix
          </div>
        </div>
      </div>

      {/* Navigation Sections */}
      <div style={{ flex: 1, overflowY: "auto", padding: "0 10px" }}>
        {Object.entries(sections).map(([section, tabs]) => (
          <div key={section} style={{ marginBottom: 16 }}>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 9,
                letterSpacing: 1.5,
                color: "#475569",
                padding: "0 10px",
                marginBottom: 6,
                textTransform: "uppercase",
                fontWeight: 700,
              }}
            >
              {section}
            </div>

            {tabs.map((tab) => {
              const isActive = activeTab === tab.key;
              const IconComponent = TAB_ICONS[tab.key] || DashboardIcon;

              return (
                <div
                  key={tab.key}
                  onClick={() => onTabChange(tab.key)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    padding: "9px 12px",
                    borderRadius: 10,
                    fontSize: 13,
                    fontWeight: isActive ? 600 : 500,
                    color: isActive ? "#ffffff" : "#94a3b8",
                    background: isActive
                      ? "linear-gradient(90deg, rgba(14, 165, 233, 0.18) 0%, rgba(14, 165, 233, 0.05) 100%)"
                      : "transparent",
                    borderLeft: isActive ? "3px solid #0ea5e9" : "3px solid transparent",
                    cursor: "pointer",
                    transition: "all 0.15s ease",
                    marginBottom: 2,
                    position: "relative",
                  }}
                  onMouseEnter={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "rgba(255, 255, 255, 0.035)";
                      e.currentTarget.style.color = "#f1f5f9";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!isActive) {
                      e.currentTarget.style.background = "transparent";
                      e.currentTarget.style.color = "#94a3b8";
                    }
                  }}
                >
                  <div
                    style={{
                      color: isActive ? "#38bdf8" : "#64748b",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    <IconComponent size={16} color="currentColor" />
                  </div>

                  <span style={{ flex: 1, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                    {tab.label}
                  </span>

                  {tab.dot && (
                    <div
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: tab.dot,
                        opacity: isActive ? 1 : 0.4,
                        boxShadow: isActive ? `0 0 8px ${tab.dot}` : "none",
                        flexShrink: 0,
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {/* User Card & Sign Out Footer */}
      <div
        style={{
          marginTop: "auto",
          padding: "14px 12px 0",
          borderTop: "1px solid rgba(255, 255, 255, 0.07)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            padding: "10px 12px",
            borderRadius: 12,
            background: "rgba(16, 24, 43, 0.8)",
            border: "1px solid rgba(255, 255, 255, 0.05)",
          }}
        >
          <div
            style={{
              width: 34,
              height: 34,
              borderRadius: 10,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 14,
              fontWeight: 800,
              background: rc.bg || "rgba(14, 165, 233, 0.15)",
              color: rc.color || "#38bdf8",
              border: `1px solid ${rc.border || "rgba(14, 165, 233, 0.3)"}`,
              flexShrink: 0,
              boxShadow: `0 0 10px ${rc.color}22`,
            }}
          >
            {user?.name?.[0]?.toUpperCase() || "U"}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div
              style={{
                fontSize: 13,
                fontWeight: 700,
                color: "#f8fafc",
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
              }}
            >
              {user?.name || "Authenticated User"}
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                color: rc.color || "#64748b",
                fontWeight: 600,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                marginTop: 1,
              }}
            >
              {ROLE_LABELS[user?.role] || user?.role?.replace(/_/g, " ") || "Officer"}
            </div>
          </div>
        </div>

        <button
          onClick={onLogout}
          style={{
            width: "100%",
            background: "transparent",
            border: "1px solid rgba(255, 255, 255, 0.08)",
            borderRadius: 10,
            padding: "8px 12px",
            fontSize: 12,
            fontWeight: 600,
            color: "#94a3b8",
            cursor: "pointer",
            marginTop: 10,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: 8,
            transition: "all 0.15s ease",
            fontFamily: "inherit",
          }}
          onMouseEnter={(e) => {
            e.currentTarget.style.borderColor = "rgba(239, 68, 68, 0.4)";
            e.currentTarget.style.background = "rgba(239, 68, 68, 0.08)";
            e.currentTarget.style.color = "#f87171";
          }}
          onMouseLeave={(e) => {
            e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)";
            e.currentTarget.style.background = "transparent";
            e.currentTarget.style.color = "#94a3b8";
          }}
        >
          <LogOutIcon size={14} color="currentColor" />
          <span>Sign Out</span>
        </button>
      </div>
    </nav>
  );
}
