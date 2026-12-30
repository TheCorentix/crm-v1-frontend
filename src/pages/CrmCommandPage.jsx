// src/pages/CrmCommandPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import {
  ActivityIcon,
  CheckSquareIcon,
  CalendarIcon,
  BellIcon,
  ZapIcon,
  RefreshIcon,
} from "../components/ui/Icons";
import {
  getCrmDashboard,
  getHotLeads,
  getRecentActivities,
} from "../api/crmWorkspaceApi";
import { fmtAmount, fmtDateTime } from "../utils/formatters";

export default function CrmCommandPage({ showToast }) {
  const [days, setDays] = useState(7);
  const [dash, setDash] = useState(null);
  const [hotLeads, setHotLeads] = useState([]);
  const [activities, setActivities] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadAll = async (windowDays = days) => {
    try {
      setLoading(true);
      const [dRes, hRes, aRes] = await Promise.all([
        getCrmDashboard(windowDays),
        getHotLeads(12).catch(() => ({ data: [] })),
        getRecentActivities(15).catch(() => ({ data: [] })),
      ]);
      setDash(dRes.data);
      setHotLeads(Array.isArray(hRes.data) ? hRes.data : []);
      setActivities(Array.isArray(aRes.data) ? aRes.data : []);
    } catch (e) {
      showToast?.(e?.response?.data?.detail || "Failed to load CRM Command Center", "#ef4444");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll(days);
  }, [days]);

  if (loading && !dash) {
    return (
      <div className="loader"><div className="spinner" /><span>Loading Unified CRM Command Center...</span></div>
    );
  }

  const leads = dash?.leads || { total: 0, funnel: {}, scoring_tiers: { Hot: 0, Warm: 0, Cold: 0 } };
  const tasks = dash?.tasks || { open: 0, overdue: 0, upcoming: 0 };
  const fus = dash?.follow_ups || { pending: 0, missed: 0, upcoming: 0 };
  const opps = dash?.opportunities || { total_weighted_pipeline: 0, win_rate: 0, won: 0, lost: 0, by_stage: {} };

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {/* Filter Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 20, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#94a3b8" }}>UPCOMING WINDOW:</span>
          {[7, 14, 30, 90].map((d) => (
            <button
              key={d}
              onClick={() => setDays(d)}
              className={days === d ? "crm-button-primary" : "crm-button-secondary"}
              style={{ padding: "5px 12px", fontSize: 11 }}
            >
              {d}d
            </button>
          ))}
        </div>
        <button className="crm-button-secondary" onClick={() => loadAll(days)}>
          <RefreshIcon size={14} /> Refresh
        </button>
      </div>

      {/* Executive KPIs */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 24 }}>
        <KpiCard icon={<ZapIcon size={15} />} label="Weighted Pipeline" val={fmtAmount(opps.total_weighted_pipeline)} sub={`Win rate ${opps.win_rate}% (${opps.won}W / ${opps.lost}L)`} color="#0ea5e9" />
        <KpiCard icon={<CheckSquareIcon size={15} />} label="Open Tasks" val={tasks.open} sub={`${tasks.overdue} overdue · ${tasks.upcoming} upcoming`} color={tasks.overdue > 0 ? "#f43f5e" : "#10b981"} />
        <KpiCard icon={<CalendarIcon size={15} />} label="Follow-ups" val={fus.pending} sub={`${fus.missed} missed · ${dash?.meetings?.upcoming || 0} meetings`} color="#f59e0b" />
        <KpiCard icon={<BellIcon size={15} />} label="Lead Scoring" val={`${leads.scoring_tiers?.Hot || 0} Hot`} sub={`${leads.scoring_tiers?.Warm || 0} Warm · ${leads.scoring_tiers?.Cold || 0} Cold (${leads.total} total)`} color="#8b5cf6" />
      </div>

      {/* Middle Row: Lead Funnel + Opportunity Stages */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 18, marginBottom: 22 }}>
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={cardHeader}>Lead Pipeline Funnel</div>
          {Object.keys(leads.funnel || {}).length === 0 ? (
            <div style={emptyStyle}>No lead stage data yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {Object.entries(leads.funnel).map(([stage, cnt]) => {
                const pct = leads.total ? Math.round((cnt / leads.total) * 100) : 0;
                return (
                  <div key={stage}>
                    <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12, marginBottom: 4 }}>
                      <span style={{ color: "#e2e8f0", fontWeight: 600 }}>{stage}</span>
                      <span style={{ fontFamily: "'DM Mono', monospace", color: "#38bdf8" }}>{cnt} ({pct}%)</span>
                    </div>
                    <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.06)", overflow: "hidden" }}>
                      <div style={{ width: `${pct}%`, height: "100%", background: "linear-gradient(90deg, #0ea5e9, #38bdf8)" }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="crm-card" style={{ padding: 20 }}>
          <div style={cardHeader}>Opportunities by Stage</div>
          {Object.keys(opps.by_stage || {}).length === 0 ? (
            <div style={emptyStyle}>No active opportunities recorded yet.</div>
          ) : (
            <div className="crm-table-container">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Stage</th>
                    <th>Deals</th>
                    <th>Total</th>
                    <th>Weighted</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(opps.by_stage).map(([stage, info]) => (
                    <tr key={stage}>
                      <td style={{ fontWeight: 600, color: "#f8fafc" }}>{stage}</td>
                      <td>{info.count}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace" }}>{fmtAmount(info.total_amount)}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(info.weighted_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Row: Hot Scored Leads + Activity Timeline */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: 18 }}>
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={cardHeader}>Top Scored Hot Leads</div>
          {hotLeads.length === 0 ? (
            <div style={emptyStyle}>No scored Hot leads yet. Score leads from Leads or AI Insights.</div>
          ) : (
            <div className="crm-table-container">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Lead ID</th>
                    <th>Score</th>
                    <th>Tier</th>
                    <th>Updated</th>
                  </tr>
                </thead>
                <tbody>
                  {hotLeads.map((h) => (
                    <tr key={h.id || h.lead_id}>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{String(h.lead_id).slice(0, 8)}…</td>
                      <td style={{ fontWeight: 800, color: "#34d399" }}>{h.score}/100</td>
                      <td><span style={tierBadge(h.tier)}>{h.tier}</span></td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b" }}>{fmtDateTime(h.computed_at || h.updated_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ ...cardHeader, display: "flex", alignItems: "center", gap: 8 }}>
            <ActivityIcon size={15} color="#38bdf8" />
            <span>Recent Activity Timeline</span>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 340, overflowY: "auto" }}>
            {(activities.length > 0 ? activities : dash?.recent_activities || []).length === 0 ? (
              <div style={emptyStyle}>No recent activity events.</div>
            ) : (
              (activities.length > 0 ? activities : dash?.recent_activities || []).map((a) => (
                <div key={a.id} style={{ padding: "10px 12px", borderRadius: 10, background: "rgba(10,19,36,0.75)", border: "1px solid rgba(255,255,255,0.05)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#38bdf8", textTransform: "uppercase" }}>
                      {a.activity_type || a.type}
                    </span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b" }}>
                      {fmtDateTime(a.created_at)}
                    </span>
                  </div>
                  <div style={{ fontSize: 12, color: "#e2e8f0", marginTop: 4 }}>{a.description}</div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

const cardHeader = {
  fontFamily: "'DM Mono', monospace",
  fontSize: 11,
  letterSpacing: 1.2,
  color: "#94a3b8",
  textTransform: "uppercase",
  fontWeight: 700,
  marginBottom: 14,
};

const emptyStyle = { padding: 24, textAlign: "center", fontSize: 12, color: "#64748b" };

function tierBadge(tier) {
  const c = tier === "Hot" ? "#10b981" : tier === "Warm" ? "#f59e0b" : "#64748b";
  return {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 8px",
    borderRadius: 999,
    background: `${c}22`,
    color: c,
    border: `1px solid ${c}55`,
  };
}
