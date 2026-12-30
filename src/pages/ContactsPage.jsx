// src/pages/ContactsPage.jsx
import { useEffect, useState } from "react";
import { getContacts } from "../api/contactsApi";
import { STATUS_COLOR } from "../data/constants";
import { SearchIcon, ContactsIcon } from "../components/ui/Icons";
import Customer360Modal from "../components/Customer360Modal";

export default function ContactsPage() {
  const [contacts, setContacts] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [view360Id, setView360Id] = useState(null);

  const [search,  setSearch]  = useState("");
  const [statusF, setStatusF] = useState("");
  const [sourceF, setSourceF] = useState("");

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    try {
      setLoading(true);
      const res  = await getContacts();
      const data = res.data?.results || res.data || [];
      setContacts(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Contacts load error:", err);
      setContacts([]);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: "#94a3b8" }}>
        <div className="spinner" />
        <span>Loading Contacts Directory...</span>
      </div>
    );
  }

  const filtered = contacts.filter((c) => {
    const q = search.toLowerCase();

    return (
      (!q ||
        c.name?.toLowerCase().includes(q) ||
        c.email?.toLowerCase().includes(q) ||
        c.city?.toLowerCase().includes(q) ||
        c.phone?.includes(q) ||
        c.contact_id?.toLowerCase().includes(q)) &&
      (!statusF || c.status === statusF) &&
      (!sourceF || c.source === sourceF)
    );
  });

  const kpis = [
    { label: "Total Contacts", value: contacts.length, color: "#8b5cf6" },
    {
      label: "New Leads",
      value: contacts.filter((c) => c.status === "New").length,
      color: "#6366f1",
    },
    {
      label: "Contacted",
      value: contacts.filter((c) => c.status === "Contacted").length,
      color: "#06b6d4",
    },
    {
      label: "Qualified",
      value: contacts.filter((c) => c.status === "Qualified").length,
      color: "#10b981",
    },
    {
      label: "Unqualified",
      value: contacts.filter((c) => c.status === "Unqualified").length,
      color: "#ef4444",
    },
  ];

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {/* ── KPI Cards ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        {kpis.map((k) => (
          <div
            key={k.label}
            style={{
              background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderTop: `2px solid ${k.color}`,
              borderRadius: 16,
              padding: "18px 20px 16px",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
              transition: "transform 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
          >
            <div
              style={{
                fontSize: 26,
                fontWeight: 800,
                color: k.color,
                fontFamily: "'Plus Jakarta Sans', sans-serif",
                lineHeight: 1.1,
              }}
            >
              {k.value}
            </div>
            <div
              style={{
                fontFamily: "'DM Mono', monospace",
                fontSize: 10,
                letterSpacing: 1.2,
                color: "#94a3b8",
                textTransform: "uppercase",
                marginTop: 6,
                fontWeight: 600,
              }}
            >
              {k.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── Table Card ── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.35)",
        }}
      >
        {/* Header Filters */}
        <div
          style={{
            padding: "18px 22px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 14,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>
              Inbound Contact Enquiries
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Prospective borrowers captured via online portal and branch walk-ins
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, city..."
              style={{ width: 220, ...inputStyle }}
            />

            <Select
              value={statusF}
              onChange={setStatusF}
              options={["New", "Contacted", "Qualified", "Unqualified"]}
              placeholder="All Statuses"
            />

            <Select
              value={sourceF}
              onChange={setSourceF}
              options={["website", "Website Form", "Referral", "Walk-in", "Social Media"]}
              placeholder="All Acquisition Channels"
            />
          </div>
        </div>

        {/* Table */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                {[
                  "Contact ID",
                  "Applicant / City",
                  "Communication",
                  "Intake Status",
                  "Facility Requested",
                  "Channel Source",
                  "Created Date",
                  "360° View",
                ].map((h) => (
                  <th key={h} style={thStyle}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.length > 0 ? (
                filtered.map((c, i) => {
                  const sc = STATUS_COLOR?.[c.status] || {
                    bg: "rgba(100, 116, 139, 0.15)",
                    border: "rgba(100, 116, 139, 0.35)",
                    text: "#94a3b8",
                  };

                  return (
                    <tr
                      key={c.id || i}
                      style={{
                        borderBottom: "1px solid rgba(255, 255, 255, 0.035)",
                        background: i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent",
                        transition: "background 0.12s",
                      }}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "rgba(255, 255, 255, 0.035)")}
                      onMouseLeave={(e) =>
                        (e.currentTarget.style.background = i % 2 === 0 ? "rgba(255, 255, 255, 0.015)" : "transparent")
                      }
                    >
                      <td style={{ ...tdStyle, fontFamily: "'DM Mono', monospace", color: "#38bdf8", fontWeight: 700 }}>
                        {c.contact_id || c.id}
                      </td>

                      <td style={tdStyle}>
                        <div style={{ fontWeight: 600, color: "#f8fafc" }}>{c.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{c.city}</div>
                      </td>

                      <td style={{ ...tdStyle, color: "#94a3b8", fontSize: 12 }}>
                        <div>{c.email}</div>
                        <div style={{ fontFamily: "'DM Mono', monospace", color: "#64748b" }}>{c.phone}</div>
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            fontSize: 10,
                            padding: "3px 9px",
                            borderRadius: 999,
                            background: sc.bg,
                            border: `1px solid ${sc.border}`,
                            color: sc.text,
                            fontWeight: 600,
                            fontFamily: "'DM Mono', monospace",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: sc.text }} />
                          {c.status}
                        </span>
                      </td>

                      <td style={{ ...tdStyle, color: "#cbd5e1", fontWeight: 500 }}>
                        {c.loan_type || "—"}
                      </td>

                      <td style={tdStyle}>
                        <span
                          style={{
                            fontSize: 11,
                            padding: "2px 8px",
                            borderRadius: 6,
                            background: "rgba(255, 255, 255, 0.04)",
                            border: "1px solid rgba(255, 255, 255, 0.08)",
                            color: "#cbd5e1",
                          }}
                        >
                          {c.source || "—"}
                        </span>
                      </td>

                      <td style={{ ...tdStyle, fontFamily: "'DM Mono', monospace", color: "#64748b", fontSize: 12 }}>
                        {c.created_at
                          ? new Date(c.created_at).toLocaleDateString("en-IN", {
                              day: "2-digit",
                              month: "short",
                              year: "numeric",
                            })
                          : "—"}
                      </td>

                      <td style={tdStyle}>
                        <button
                          className="crm-button-secondary"
                          style={{ padding: "4px 10px", fontSize: 11, color: "#38bdf8" }}
                          onClick={() => setView360Id(c.id)}
                        >
                          360°
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={8}
                    style={{
                      padding: 36,
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    No contact records matched the selected query.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "14px 22px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b", textAlign: "right", background: "#0a1324" }}>
          Showing {filtered.length} of {contacts.length} total contacts recorded
        </div>
      </div>

      {view360Id && (
        <Customer360Modal contactId={view360Id} onClose={() => setView360Id(null)} />
      )}
    </div>
  );
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={{
        ...inputStyle,
        cursor: "pointer",
        fontFamily: "'DM Mono', monospace",
        fontSize: 11,
        color: "#94a3b8",
      }}
    >
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o} style={{ background: "#0c1524" }}>
          {o}
        </option>
      ))}
    </select>
  );
}

const inputStyle = {
  background: "#0a1324",
  border: "1px solid rgba(255, 255, 255, 0.12)",
  borderRadius: 8,
  padding: "8px 12px",
  fontSize: 12,
  color: "#f8fafc",
  outline: "none",
  fontFamily: "inherit",
};

const thStyle = {
  padding: "12px 16px",
  fontFamily: "'DM Mono', monospace",
  fontSize: 10,
  letterSpacing: 1.2,
  textTransform: "uppercase",
  color: "#94a3b8",
  textAlign: "left",
  whiteSpace: "nowrap",
};

const tdStyle = {
  padding: "12px 16px",
  color: "#cbd5e1",
};
