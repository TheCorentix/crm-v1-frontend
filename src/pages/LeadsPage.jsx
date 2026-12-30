// src/pages/LeadsPage.jsx
import { useState, useEffect } from "react";
import { getLeads } from "../api/leadsApi";
import { computeLeadScore } from "../api/crmWorkspaceApi";
import { STAGE_STYLE } from "../data/constants";
import { LeadsIcon, SearchIcon, BankIcon } from "../components/ui/Icons";

export default function LeadsPage() {
  const [leads,   setLeads]   = useState([]);
  const [loading, setLoading] = useState(true);
  const [scores,  setScores]  = useState({});

  const [search, setSearch] = useState("");
  const [stageF, setStageF] = useState("");
  const [typeF,  setTypeF]  = useState("");

  useEffect(() => {
    loadLeads();
  }, []);

  const loadLeads = async () => {
    try {
      setLoading(true);
      const res = await getLeads();
      const data = res.data?.results || res.data || [];
      setLeads(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading leads:", err);
      setLeads([]);
    } finally {
      setLoading(false);
    }
  };

  const filtered = leads.filter((l) => {
    const q = search.toLowerCase();

    return (
      (!q ||
        l.name?.toLowerCase().includes(q) ||
        l.email?.toLowerCase().includes(q) ||
        l.city?.toLowerCase().includes(q) ||
        l.phone?.includes(q) ||
        l.loan_id?.toLowerCase().includes(q)) &&
      (!stageF || l.stage === stageF) &&
      (!typeF || l.loan_type === typeF)
    );
  });

  const stageCounts = {};
  leads.forEach((l) => {
    if (l.stage) {
      stageCounts[l.stage] = (stageCounts[l.stage] || 0) + 1;
    }
  });

  const kpis = [
    { label: "Total Leads",  value: leads.length,                        color: "#f59e0b" },
    { label: "New Leads",    value: stageCounts["New Lead"] || 0,          color: "#6366f1" },
    { label: "In Progress",  value: stageCounts["In Progress"] || 0,       color: "#06b6d4" },
    { label: "Under Review", value: stageCounts["Under Review"] || 0,      color: "#d97706" },
    { label: "Docs Pending", value: stageCounts["Documents Pending"] || 0, color: "#ea580c" },
    { label: "Qualified",    value: stageCounts["Qualified"] || 0,         color: "#10b981" },
    { label: "Not Qualified",value: stageCounts["Not Qualified"] || 0,     color: "#ef4444" },
  ];

  const STAGES = [
    "New Lead",
    "In Progress",
    "Under Review",
    "Documents Pending",
    "Qualified",
    "Not Qualified",
  ];

  const LOAN_TYPES = [
    "Home Loan",
    "Personal Loan",
    "Business Loan",
    "Vehicle Loan",
    "Loan Against Property",
  ];

  if (loading) {
    return (
      <div style={{ padding: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: "#94a3b8" }}>
        <div className="spinner" />
        <span>Loading Leads Pipeline...</span>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {/* ── KPI CARDS ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
          gap: 12,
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
              borderRadius: 14,
              padding: "16px 18px",
              boxShadow: "0 8px 20px rgba(0, 0, 0, 0.22)",
              transition: "transform 0.15s ease",
            }}
            onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
            onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
          >
            <div
              style={{
                fontSize: 24,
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
                fontSize: 10,
                color: "#94a3b8",
                marginTop: 6,
                fontFamily: "'DM Mono', monospace",
                letterSpacing: 1,
                textTransform: "uppercase",
                fontWeight: 600,
              }}
            >
              {k.label}
            </div>
          </div>
        ))}
      </div>

      {/* ── TABLE CARD ── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.35)",
        }}
      >
        {/* HEADER */}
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
              Active Leads Pipeline
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Qualified prospects progressing toward banking sanction
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, city, email…"
              style={{
                width: 200,
                background: "#0a1324",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                color: "#f8fafc",
                outline: "none",
                fontFamily: "inherit",
              }}
            />

            <Select
              value={stageF}
              onChange={setStageF}
              options={STAGES}
              placeholder="All Pipeline Stages"
            />

            <Select
              value={typeF}
              onChange={setTypeF}
              options={LOAN_TYPES}
              placeholder="All Facility Types"
            />
          </div>
        </div>

        {/* TABLE */}
        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                {[
                  "Loan ID",
                  "Customer / City",
                  "Contact Info",
                  "Facility Type",
                  "Requested Amount",
                  "Pipeline Stage",
                  "CIBIL Score",
                  "Employment Profile",
                  "Assigned Officer",
                  "Case Notes",
                  "AI Score",
                ].map((h) => (
                  <th key={h} style={thStyle}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>

            <tbody>
              {filtered.length ? (
                filtered.map((l, i) => {
                  const ss = STAGE_STYLE?.[l.stage] || {
                    bg: "rgba(100, 116, 139, 0.15)",
                    border: "rgba(100, 116, 139, 0.35)",
                    text: "#94a3b8",
                  };

                  const amt = l.amount
                    ? "₹" + (Number(l.amount) / 100000).toFixed(1) + "L"
                    : "—";

                  const cc =
                    (l.cibil_score || 0) >= 750
                      ? "#34d399"
                      : (l.cibil_score || 0) >= 680
                      ? "#fbbf24"
                      : "#f87171";

                  return (
                    <tr
                      key={l.id || i}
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
                      <td style={{ ...td, fontFamily: "'DM Mono', monospace", color: "#38bdf8", fontWeight: 700 }}>
                        {l.loan_id || l.id}
                      </td>

                      <td style={td}>
                        <div style={{ fontWeight: 700, color: "#f8fafc" }}>{l.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{l.city}</div>
                      </td>

                      <td style={{ ...td, color: "#94a3b8", fontSize: 12 }}>
                        <div>{l.phone}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{l.email}</div>
                      </td>

                      <td style={{ ...td, color: "#cbd5e1", fontWeight: 500 }}>
                        {l.loan_type}
                      </td>

                      <td
                        style={{
                          ...td,
                          color: "#fbbf24",
                          fontWeight: 700,
                          fontFamily: "'DM Mono', monospace",
                        }}
                      >
                        {amt}
                      </td>

                      <td style={td}>
                        <span
                          style={{
                            padding: "3px 10px",
                            borderRadius: 999,
                            background: ss.bg,
                            border: `1px solid ${ss.border}`,
                            color: ss.text,
                            fontSize: 10,
                            fontWeight: 600,
                            fontFamily: "'DM Mono', monospace",
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 5,
                          }}
                        >
                          <span style={{ width: 5, height: 5, borderRadius: "50%", background: ss.text }} />
                          {l.stage}
                        </span>
                      </td>

                      <td style={{ ...td, color: cc, fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                        {l.cibil_score || "—"}
                      </td>

                      <td style={{ ...td, color: "#94a3b8", fontSize: 12 }}>
                        {l.employment_type || "—"}
                      </td>

                      <td style={td}>
                        {l.stage === "Sent to Bank" && l.bank_name ? (
                          <span
                            style={{
                              fontSize: 10,
                              padding: "3px 9px",
                              borderRadius: 6,
                              fontWeight: 700,
                              background: "rgba(14, 165, 233, 0.15)",
                              border: "1px solid rgba(14, 165, 233, 0.3)",
                              color: "#38bdf8",
                              whiteSpace: "nowrap",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                            }}
                          >
                            <BankIcon size={12} color="#38bdf8" />
                            <span>{l.bank_name}</span>
                          </span>
                        ) : (
                          <span style={{ color: "#cbd5e1" }}>
                            {l.assigned_to_name || l.assigned_to || "—"}
                          </span>
                        )}
                      </td>

                      <td
                        style={{
                          ...td,
                          maxWidth: 180,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          whiteSpace: "nowrap",
                          color: "#64748b",
                          fontSize: 12,
                        }}
                      >
                        {l.notes || "—"}
                      </td>

                      <td style={td}>
                        {scores[l.id] ? (
                          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 700, color: scores[l.id].tier === "Hot" ? "#34d399" : scores[l.id].tier === "Warm" ? "#fbbf24" : "#94a3b8" }}>
                            {scores[l.id].score} ({scores[l.id].tier})
                          </span>
                        ) : (
                          <button
                            className="crm-button-secondary"
                            style={{ padding: "4px 9px", fontSize: 11 }}
                            onClick={async () => {
                              try {
                                const res = await computeLeadScore(l.id);
                                setScores((prev) => ({ ...prev, [l.id]: res.data }));
                              } catch {}
                            }}
                          >
                            Score
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    colSpan={11}
                    style={{
                      textAlign: "center",
                      padding: 40,
                      color: "#64748b",
                    }}
                  >
                    No leads found matching current filter parameters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div
          style={{
            padding: "14px 22px",
            borderTop: "1px solid rgba(255, 255, 255, 0.06)",
            fontSize: 11,
            color: "#64748b",
            fontFamily: "'DM Mono', monospace",
            textAlign: "right",
            background: "#0a1324",
          }}
        >
          Showing {filtered.length} of {leads.length} leads in active workflow
        </div>
      </div>
    </div>
  );
}

function Select({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
      style={selectStyle}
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

const selectStyle = {
  padding: "8px 12px",
  borderRadius: 8,
  border: "1px solid rgba(255, 255, 255, 0.12)",
  background: "#0a1324",
  color: "#94a3b8",
  fontSize: 11,
  fontFamily: "'DM Mono', monospace",
  outline: "none",
  cursor: "pointer",
};

const thStyle = {
  padding: "12px 16px",
  textAlign: "left",
  fontSize: 10,
  letterSpacing: 1.2,
  textTransform: "uppercase",
  color: "#94a3b8",
  fontFamily: "'DM Mono', monospace",
  whiteSpace: "nowrap",
};

const td = {
  padding: "12px 16px",
  color: "#cbd5e1",
};
