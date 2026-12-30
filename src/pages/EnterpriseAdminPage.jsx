// src/pages/EnterpriseAdminPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { CpuIcon, ShieldIcon, RefreshIcon } from "../components/ui/Icons";
import {
  getAiStatus,
  getAiLeadInsights,
  getAiFollowUpSuggestions,
  generateAiEmailDraft,
  getAiSalesForecast,
  getIntegrations,
  configureIntegration,
  testIntegration,
  getIntegrationLogs,
  getAuditLogs,
} from "../api/enterpriseApi";
import { getLeads } from "../api/leadsApi";
import { fmtAmount, fmtDateTime } from "../utils/formatters";

export default function EnterpriseAdminPage({ user, showToast }) {
  const isAdmin = ["super_admin", "admin"].includes(user?.role);
  const [subTab, setSubTab] = useState("ai");

  // AI State
  const [aiStatus, setAiStatus] = useState(null);
  const [forecast, setForecast] = useState(null);
  const [leads, setLeads] = useState([]);
  const [selectedLeadId, setSelectedLeadId] = useState("");
  const [leadInsights, setLeadInsights] = useState(null);
  const [fuSuggestions, setFuSuggestions] = useState(null);
  const [draftPurpose, setDraftPurpose] = useState("Loan eligibility & document checklist");
  const [emailDraft, setEmailDraft] = useState(null);

  // Integrations State
  const [integrations, setIntegrations] = useState([]);
  const [cfgTarget, setCfgTarget] = useState(null);
  const [cfgJson, setCfgJson] = useState("{}");
  const [cfgEnabled, setCfgEnabled] = useState(false);
  const [logsTarget, setLogsTarget] = useState(null);
  const [intLogs, setIntLogs] = useState([]);

  // Audit State
  const [auditLogs, setAuditLogs] = useState([]);

  useEffect(() => {
    (async () => {
      try {
        const [st, fc, ld] = await Promise.all([
          getAiStatus().catch(() => ({ data: null })),
          getAiSalesForecast().catch(() => ({ data: null })),
          getLeads().catch(() => ({ data: [] })),
        ]);
        setAiStatus(st.data);
        setForecast(fc.data);
        const list = Array.isArray(ld.data) ? ld.data : (ld.data?.results || []);
        setLeads(list);
        if (list[0]) setSelectedLeadId(list[0].id);
      } catch {}
    })();
  }, []);

  const loadIntegrations = async () => {
    try {
      const res = await getIntegrations();
      setIntegrations(Array.isArray(res.data) ? res.data : []);
    } catch {}
  };

  const loadAudit = async () => {
    try {
      const res = await getAuditLogs({ limit: 50 });
      setAuditLogs(res.data?.items || []);
    } catch {}
  };

  useEffect(() => {
    if (subTab === "integrations" && isAdmin) loadIntegrations();
    if (subTab === "audit" && isAdmin) loadAudit();
  }, [subTab]);

  const runLeadAi = async () => {
    if (!selectedLeadId) return;
    try {
      const [ins, sug, dft] = await Promise.all([
        getAiLeadInsights(selectedLeadId),
        getAiFollowUpSuggestions(selectedLeadId),
        generateAiEmailDraft({ entity_type: "lead", entity_id: selectedLeadId, purpose: draftPurpose }),
      ]);
      setLeadInsights(ins.data);
      setFuSuggestions(sug.data);
      setEmailDraft(dft.data);
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "AI analysis failed", "#ef4444");
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "flex", gap: 8, marginBottom: 18, flexWrap: "wrap" }}>
        <button className={subTab === "ai" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("ai")}>
          AI CRM Assistant
        </button>
        {isAdmin && (
          <>
            <button className={subTab === "integrations" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("integrations")}>
              Integrations Hub
            </button>
            <button className={subTab === "audit" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("audit")}>
              Audit Logs
            </button>
          </>
        )}
      </div>

      {subTab === "ai" && (
        <>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 20 }}>
            <KpiCard
              icon={<CpuIcon size={15} />}
              label="AI Engine Mode"
              val={aiStatus?.ai_provider_configured ? aiStatus.provider?.toUpperCase() : "CRM Analytics"}
              sub={aiStatus?.ai_provider_configured ? "External LLM active" : "Optional keys not set — deterministic mode"}
              color="#8b5cf6"
            />
            <KpiCard icon={<CpuIcon size={15} />} label="Projected Revenue" val={fmtAmount(forecast?.projected_revenue)} sub={`Win rate ${forecast?.historical_win_rate_pct || 0}%`} color="#10b981" />
            <KpiCard icon={<CpuIcon size={15} />} label="Open Pipeline" val={fmtAmount(forecast?.open_pipeline_amount)} sub={`${forecast?.open_opportunities || 0} active deals`} color="#0ea5e9" />
          </div>

          <div className="crm-card" style={{ padding: 20, marginBottom: 18 }}>
            <div style={{ display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center", marginBottom: 14 }}>
              <select className="crm-input" value={selectedLeadId} onChange={(e) => setSelectedLeadId(e.target.value)} style={{ minWidth: 240 }}>
                <option value="">Select a Lead to analyze</option>
                {leads.map((l) => <option key={l.id} value={l.id}>{l.loan_id || l.name} — {l.name}</option>)}
              </select>
              <input className="crm-input" value={draftPurpose} onChange={(e) => setDraftPurpose(e.target.value)} style={{ flex: 1, minWidth: 220 }} placeholder="Email draft purpose..." />
              <button className="crm-button-primary" onClick={runLeadAi}>Analyze & Draft Email</button>
            </div>

            {(leadInsights || fuSuggestions || emailDraft) && (
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
                {leadInsights && (
                  <div style={box}>
                    <div style={hdr}>Lead Score Insights ({leadInsights.computed_score}/100 · {leadInsights.tier})</div>
                    {(leadInsights.recommendations || []).map((r, i) => (
                      <div key={i} style={{ fontSize: 12, color: "#cbd5e1", marginBottom: 6 }}>• {r}</div>
                    ))}
                  </div>
                )}
                {fuSuggestions && (
                  <div style={box}>
                    <div style={hdr}>Next Best Action</div>
                    {(fuSuggestions.suggestions || []).map((s, i) => (
                      <div key={i} style={{ fontSize: 12, color: "#cbd5e1", marginBottom: 6 }}>
                        <strong style={{ color: "#38bdf8" }}>[{s.priority}]</strong> {s.action}
                      </div>
                    ))}
                  </div>
                )}
                {emailDraft && (
                  <div style={box}>
                    <div style={hdr}>Generated Email Draft</div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: "#f8fafc", marginBottom: 6 }}>Subject: {emailDraft.subject}</div>
                    <pre style={{ fontSize: 11, color: "#94a3b8", whiteSpace: "pre-wrap", fontFamily: "inherit" }}>{emailDraft.body}</pre>
                  </div>
                )}
              </div>
            )}
          </div>
        </>
      )}

      {subTab === "integrations" && isAdmin && (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
            <span style={hdr}>Centralized Integrations (Secrets Masked)</span>
            <button className="crm-button-secondary" onClick={loadIntegrations}><RefreshIcon size={14} /> Refresh</button>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(290px, 1fr))", gap: 14 }}>
            {integrations.map((item) => (
              <div key={item.name} style={box}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                  <span style={{ fontWeight: 700, fontSize: 14, color: "#f8fafc" }}>{item.display_name}</span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: item.status === "active" ? "#34d399" : item.status === "configured" ? "#38bdf8" : "#94a3b8" }}>
                    {item.status}
                  </span>
                </div>
                <div style={{ fontSize: 11, color: "#64748b", marginBottom: 10 }}>
                  Env Vars: {(item.required_env_vars || []).join(", ")}
                </div>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    className="crm-button-secondary"
                    style={{ padding: "4px 10px", fontSize: 11 }}
                    onClick={() => {
                      setCfgTarget(item);
                      setCfgEnabled(item.is_enabled);
                      setCfgJson(JSON.stringify(item.config || {}, null, 2));
                    }}
                  >
                    Configure
                  </button>
                  <button
                    className="crm-button-secondary"
                    style={{ padding: "4px 10px", fontSize: 11 }}
                    onClick={async () => {
                      const res = await testIntegration(item.name);
                      showToast?.(`${item.name}: ${res.data?.detail}`, res.data?.ok ? "#10b981" : "#f59e0b");
                      loadIntegrations();
                    }}
                  >
                    Test
                  </button>
                  <button
                    className="crm-button-secondary"
                    style={{ padding: "4px 10px", fontSize: 11 }}
                    onClick={async () => {
                      setLogsTarget(item);
                      const res = await getIntegrationLogs(item.name);
                      setIntLogs(Array.isArray(res.data) ? res.data : []);
                    }}
                  >
                    Logs
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {subTab === "audit" && isAdmin && (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
            <span style={{ ...hdr, display: "flex", alignItems: "center", gap: 6 }}><ShieldIcon size={14} color="#38bdf8" /> Security Audit Logs</span>
            <button className="crm-button-secondary" onClick={loadAudit}><RefreshIcon size={14} /> Refresh</button>
          </div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Action</th><th>Entity</th><th>User</th><th>Status</th><th>Timestamp</th></tr></thead>
              <tbody>
                {auditLogs.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>No audit events logged yet.</td></tr>
                ) : (
                  auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontFamily: "'DM Mono', monospace", color: "#38bdf8" }}>{a.action}</td>
                      <td>{a.entity_type}</td>
                      <td>{a.user_name || a.user_role || "System"}</td>
                      <td>{a.status}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b" }}>{fmtDateTime(a.created_at)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {cfgTarget && (
        <Modal onClose={() => setCfgTarget(null)}>
          <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 10 }}>Configure {cfgTarget.display_name}</h3>
          <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12, marginBottom: 10 }}>
            <input type="checkbox" checked={cfgEnabled} onChange={(e) => setCfgEnabled(e.target.checked)} />
            <span>Enabled</span>
          </label>
          <textarea className="crm-input" rows={6} style={{ width: "100%", fontFamily: "'DM Mono', monospace", fontSize: 11 }} value={cfgJson} onChange={(e) => setCfgJson(e.target.value)} />
          <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 12 }}>
            <button className="crm-button-secondary" onClick={() => setCfgTarget(null)}>Cancel</button>
            <button
              className="crm-button-primary"
              onClick={async () => {
                try {
                  await configureIntegration(cfgTarget.name, { is_enabled: cfgEnabled, config: JSON.parse(cfgJson || "{}") });
                  showToast?.("Integration saved", "#10b981");
                  setCfgTarget(null);
                  loadIntegrations();
                } catch {
                  showToast?.("Invalid JSON config", "#ef4444");
                }
              }}
            >
              Save
            </button>
          </div>
        </Modal>
      )}

      {logsTarget && (
        <Modal onClose={() => setLogsTarget(null)} maxWidth={560}>
          <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 12 }}>Integration Logs — {logsTarget.display_name}</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 360, overflowY: "auto" }}>
            {intLogs.length === 0 ? (
              <div style={{ color: "#64748b", fontSize: 12 }}>No integration logs recorded yet.</div>
            ) : (
              intLogs.map((l) => (
                <div key={l.id} style={box}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12 }}>
                    <strong style={{ color: "#38bdf8" }}>{l.operation}</strong>
                    <span>{l.status}</span>
                  </div>
                  {l.error_message && <div style={{ fontSize: 11, color: "#f87171", marginTop: 4 }}>{l.error_message}</div>}
                  <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b", marginTop: 4 }}>{fmtDateTime(l.created_at)}</div>
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

const box = {
  background: "rgba(10,19,36,0.85)",
  border: "1px solid rgba(255,255,255,0.07)",
  borderRadius: 12,
  padding: 14,
};

const hdr = {
  fontFamily: "'DM Mono', monospace",
  fontSize: 11,
  letterSpacing: 1.1,
  color: "#94a3b8",
  textTransform: "uppercase",
  fontWeight: 700,
  marginBottom: 8,
};
