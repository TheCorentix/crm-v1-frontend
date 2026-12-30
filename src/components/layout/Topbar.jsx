// src/components/layout/Topbar.jsx
import React, { useEffect, useState } from "react";
import { TAB_BUTTONS, TOPBAR_INFO } from "../../data/constants";
import { SearchIcon, BellIcon, TrashIcon } from "../ui/Icons";
import {
  getNotifications,
  getUnreadNotificationCount,
  markNotificationRead,
  markAllNotificationsRead,
  deleteNotification,
  getNotificationPreferences,
  updateNotificationPreferences,
} from "../../api/crmWorkspaceApi";
import Modal from "../ui/Modal";
import { fmtDateTime } from "../../utils/formatters";

export default function Topbar({ user, activeTab, onTabChange }) {
  const info = TOPBAR_INFO[activeTab] || { title: "Dashboard", sub: "" };
  const visibleTabs = TAB_BUTTONS.filter((t) => t.show(user));

  const [unread, setUnread] = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifs, setNotifs] = useState([]);
  const [prefsOpen, setPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState(null);

  const loadUnread = async () => {
    try {
      const res = await getUnreadNotificationCount();
      setUnread(res.data?.unread_count || 0);
    } catch {
      // Ignore transient errors
    }
  };

  const loadNotifications = async () => {
    try {
      const res = await getNotifications({ limit: 20 });
      setNotifs(res.data?.items || []);
      setUnread(res.data?.unread_count ?? unread);
    } catch {
      setNotifs([]);
    }
  };

  useEffect(() => {
    loadUnread();
    const timer = setInterval(loadUnread, 45000);
    return () => clearInterval(timer);
  }, []);

  const toggleBell = () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) loadNotifications();
  };

  const handleMarkRead = async (id) => {
    try {
      await markNotificationRead(id);
      await loadNotifications();
      await loadUnread();
    } catch {}
  };

  const handleMarkAll = async () => {
    try {
      await markAllNotificationsRead();
      await loadNotifications();
      setUnread(0);
    } catch {}
  };

  const handleDeleteNotif = async (id) => {
    try {
      await deleteNotification(id);
      await loadNotifications();
      await loadUnread();
    } catch {}
  };

  const openPreferences = async () => {
    setNotifOpen(false);
    setPrefsOpen(true);
    try {
      const res = await getNotificationPreferences();
      setPrefs(res.data);
    } catch {}
  };

  const handlePrefToggle = async (key) => {
    if (!prefs) return;
    const updated = { ...prefs, [key]: !prefs[key] };
    setPrefs(updated);
    try {
      const res = await updateNotificationPreferences({ [key]: updated[key] });
      setPrefs(res.data);
    } catch {}
  };

  return (
    <header
      style={{
        display: "flex",
        flexDirection: "column",
        gap: 16,
        marginBottom: 28,
        fontFamily: "'Plus Jakarta Sans', sans-serif",
        position: "relative",
      }}
    >
      {/* Top utility row */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          flexWrap: "wrap",
          gap: 12,
          paddingBottom: 12,
          borderBottom: "1px solid rgba(255, 255, 255, 0.05)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, color: "#64748b" }}>
          <span>Corentix Portal</span>
          <span>/</span>
          <span style={{ color: "#94a3b8" }}>Workspace</span>
          <span>/</span>
          <span style={{ color: "#38bdf8", fontWeight: 600 }}>{info.title}</span>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 12, position: "relative" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "rgba(16, 24, 43, 0.6)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 8,
              padding: "6px 12px",
              fontSize: 12,
              color: "#64748b",
            }}
          >
            <SearchIcon size={14} color="#64748b" />
            <span>Enterprise CRM Suite</span>
          </div>

          {/* Notification Bell */}
          <button
            onClick={toggleBell}
            title="Notifications"
            style={{
              position: "relative",
              background: notifOpen ? "rgba(14,165,233,0.16)" : "rgba(16, 24, 43, 0.7)",
              border: `1px solid ${notifOpen ? "#0ea5e9" : "rgba(255, 255, 255, 0.08)"}`,
              borderRadius: 8,
              padding: "6px 10px",
              color: unread > 0 ? "#38bdf8" : "#94a3b8",
              cursor: "pointer",
              display: "flex",
              alignItems: "center",
              gap: 6,
            }}
          >
            <BellIcon size={15} color="currentColor" />
            {unread > 0 && (
              <span
                style={{
                  background: "#ef4444",
                  color: "#fff",
                  fontSize: 10,
                  fontWeight: 800,
                  borderRadius: 999,
                  padding: "1px 6px",
                  fontFamily: "'DM Mono', monospace",
                }}
              >
                {unread}
              </span>
            )}
          </button>

          {notifOpen && (
            <div
              style={{
                position: "absolute",
                top: 42,
                right: 0,
                width: 360,
                maxWidth: "90vw",
                background: "linear-gradient(180deg, #10192d 0%, #0b1222 100%)",
                border: "1px solid rgba(255,255,255,0.12)",
                borderRadius: 14,
                boxShadow: "0 20px 50px rgba(0,0,0,0.65)",
                zIndex: 250,
                overflow: "hidden",
              }}
            >
              <div style={{ padding: "12px 14px", borderBottom: "1px solid rgba(255,255,255,0.07)", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 13, fontWeight: 700 }}>Notifications ({unread} unread)</span>
                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={handleMarkAll} style={miniLink}>Mark all read</button>
                  <button onClick={openPreferences} style={miniLink}>Preferences</button>
                </div>
              </div>
              <div style={{ maxHeight: 320, overflowY: "auto", padding: 8, display: "flex", flexDirection: "column", gap: 6 }}>
                {notifs.length === 0 ? (
                  <div style={{ padding: 24, textAlign: "center", fontSize: 12, color: "#64748b" }}>
                    You are all caught up.
                  </div>
                ) : (
                  notifs.map((n) => (
                    <div
                      key={n.id}
                      style={{
                        padding: "10px 12px",
                        borderRadius: 10,
                        background: n.is_read ? "rgba(255,255,255,0.02)" : "rgba(14,165,233,0.1)",
                        border: `1px solid ${n.is_read ? "rgba(255,255,255,0.05)" : "rgba(14,165,233,0.3)"}`,
                      }}
                    >
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                        <span style={{ fontSize: 12, fontWeight: 700, color: "#f8fafc" }}>{n.title}</span>
                        <div style={{ display: "flex", gap: 6 }}>
                          {!n.is_read && (
                            <button onClick={() => handleMarkRead(n.id)} style={miniLink}>Read</button>
                          )}
                          <button onClick={() => handleDeleteNotif(n.id)} style={{ ...miniLink, color: "#f87171" }} title="Delete">
                            <TrashIcon size={12} />
                          </button>
                        </div>
                      </div>
                      <div style={{ fontSize: 11, color: "#94a3b8", marginTop: 3 }}>{n.message}</div>
                      <div style={{ fontSize: 10, color: "#64748b", fontFamily: "'DM Mono', monospace", marginTop: 4 }}>
                        {fmtDateTime(n.created_at)}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* System Status Pill */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "rgba(16, 185, 129, 0.08)",
              border: "1px solid rgba(16, 185, 129, 0.2)",
              borderRadius: 999,
              padding: "4px 10px",
              fontSize: 11,
              fontFamily: "'DM Mono', monospace",
              color: "#34d399",
              fontWeight: 600,
            }}
          >
            <span style={{ width: 6, height: 6, borderRadius: "50%", background: "#34d399", boxShadow: "0 0 6px #34d399" }} />
            <span>Gateway Live</span>
          </div>
        </div>
      </div>

      {/* Main Title Row + Tab Switcher */}
      <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 16 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: -0.6, color: "#f8fafc", lineHeight: 1.2 }}>
            {info.title}
          </h1>
          <p style={{ fontSize: 13, color: "#94a3b8", marginTop: 4, lineHeight: 1.4 }}>{info.sub}</p>
        </div>

        {activeTab !== "admins" && (
          <div
            style={{
              display: "flex",
              background: "rgba(11, 17, 30, 0.8)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 12,
              padding: 4,
              gap: 4,
              boxShadow: "inset 0 1px 3px rgba(0, 0, 0, 0.3)",
              overflowX: "auto",
              maxWidth: "100%",
            }}
          >
            {visibleTabs.map((t) => {
              const isActive = activeTab === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => onTabChange(t.key)}
                  style={{
                    padding: "7px 14px",
                    borderRadius: 9,
                    fontSize: 12,
                    fontWeight: isActive ? 700 : 500,
                    border: "none",
                    cursor: "pointer",
                    fontFamily: "'Plus Jakarta Sans', sans-serif",
                    transition: "all 0.15s cubic-bezier(0.16, 1, 0.3, 1)",
                    background: isActive ? t.active : "transparent",
                    color: isActive ? (t.textColor || "#fff") : "#94a3b8",
                    boxShadow: isActive ? `0 2px 10px ${t.active}44` : "none",
                    whiteSpace: "nowrap",
                  }}
                >
                  {t.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {prefsOpen && (
        <Modal onClose={() => setPrefsOpen(false)} maxWidth={440}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 6 }}>Notification Preferences</h3>
          <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 16 }}>Toggle which CRM alerts you receive.</p>
          {!prefs ? (
            <div className="loader"><div className="spinner" /><span>Loading...</span></div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {[
                ["email_notifications", "Email Notifications (SMTP)"],
                ["lead_assignments", "Lead Assignments"],
                ["task_assignments", "Task Assignments"],
                ["overdue_tasks", "Overdue Tasks"],
                ["follow_up_reminders", "Follow-up Reminders"],
                ["meeting_reminders", "Meeting Reminders"],
                ["opportunity_updates", "Opportunity Updates"],
                ["workflow_failures", "Workflow Failures"],
              ].map(([key, label]) => (
                <label
                  key={key}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    padding: "10px 12px",
                    borderRadius: 10,
                    background: "rgba(15,23,42,0.7)",
                    border: "1px solid rgba(255,255,255,0.06)",
                    cursor: "pointer",
                    fontSize: 13,
                  }}
                >
                  <span>{label}</span>
                  <input type="checkbox" checked={!!prefs[key]} onChange={() => handlePrefToggle(key)} />
                </label>
              ))}
            </div>
          )}
        </Modal>
      )}
    </header>
  );
}

const miniLink = {
  background: "none",
  border: "none",
  color: "#38bdf8",
  fontSize: 11,
  fontWeight: 600,
  cursor: "pointer",
  padding: 0,
  fontFamily: "inherit",
};
