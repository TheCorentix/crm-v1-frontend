// src/pages/SalesOverviewPage.jsx
import { useEffect, useState } from "react";
import ChartCanvas from "../components/charts/ChartCanvas";
import {
  getSalesOverview,
  getTrends,
  getPipeline
} from "../api/dashboardApi";
import DisbursedLoansTable from "../components/dashboard/DisbursedLoansTable";
import BankPerformanceTable from "../components/dashboard/BankPerformanceTable";
import api from "../api/api";
import { AlertCircleIcon, SendIcon, RefreshIcon } from "../components/ui/Icons";

const fmtAmount = (v) => {
  if (!v) return "—";
  return "₹" + (Number(v) / 100000).toFixed(1) + "L";
};

const fmtDate = (v) => {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("en-IN", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

export default function SalesOverviewPage() {
  const [kpis,        setKpis]        = useState({});
  const [pipeline,    setPipeline]    = useState([]);
  const [monthly,     setMonthly]     = useState([]);
  const [health,      setHealth]      = useState({});
  const [loading,     setLoading]     = useState(true);
  const [pendingDocs, setPendingDocs] = useState([]);
  const [docsLoading, setDocsLoading] = useState(true);
  const [sentLinks,   setSentLinks]   = useState({});
  const [message,     setMessage]     = useState("");

  useEffect(() => {
    loadDashboard();
    loadPendingDocs();
  }, []);

  // ── Load pending docs ────────────────────────────
  const loadPendingDocs = async () => {
    try {
      setDocsLoading(true);
      const res  = await api.get("/api/bank-dashboard/pending-docs");
      const data = res?.data;
      setPendingDocs(Array.isArray(data) ? data : []);
      const sentMap = {};

      (data || []).forEach((loan) => {
        if (localStorage.getItem(`doc_link_sent_${loan.id}`)) {
          sentMap[loan.id] = true;
        }
      });

      setSentLinks(sentMap);
    } catch (err) {
      console.error("Pending docs load error:", err);
      setPendingDocs([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const sendUploadLink = async (loanId) => {
    try {
      const res = await api.post(`/api/documents/send-upload-link/${loanId}`);

      setMessage(res?.data?.message || "Upload link sent");

      setSentLinks((prev) => ({
        ...prev,
        [loanId]: true
      }));

      localStorage.setItem(`doc_link_sent_${loanId}`, "true");

      setTimeout(() => setMessage(""), 3000);
    } catch (err) {
      console.error("Send upload link error:", err);
      setMessage("Failed to send upload link");
    }
  };

  const normalizeArray = (res) => {
    const data = res?.data;
    if (Array.isArray(data)) return data;
    if (Array.isArray(data?.results)) return data.results;
    return [];
  };

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [salesRes, pipelineRes, trendsRes] =
        await Promise.allSettled([
          getSalesOverview(),
          getPipeline(),
          getTrends()
        ]);

      const salesData =
        salesRes.status === "fulfilled" ? salesRes.value?.data || {} : {};

      const pipelineData =
        pipelineRes.status === "fulfilled"
          ? normalizeArray(pipelineRes.value)
          : [];

      const trendsData =
        trendsRes.status === "fulfilled"
          ? normalizeArray(trendsRes.value)
          : [];

      setKpis(salesData);
      setPipeline(pipelineData);
      setMonthly(trendsData);
    } catch (err) {
      console.error("Dashboard load error:", err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          padding: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 12,
          color: "#94a3b8",
          fontSize: 14,
        }}
      >
        <div className="spinner" />
        <span>Loading Executive Sales Intelligence...</span>
      </div>
    );
  }

  const K = kpis || {};
  const P = Array.isArray(pipeline) ? pipeline : [];
  const M = Array.isArray(monthly) ? monthly : [];
  const H = health || {};
  const PRE = kpis || {};
  const BANK = kpis || {};

  const fmtLakhs = (v) => "₹" + ((Number(v || 0)) / 100000).toFixed(1) + "L";

  const totalActive = P.reduce((sum, s) => sum + Number(s.count || 0), 0);

  const preSalesHealth = [
    { label: "New Leads", value: Number(PRE.total_leads || 0), color: "#6366f1" },
    { label: "Qualified", value: Number(PRE.qualified || 0), color: "#10b981" },
    { label: "Docs Pend", value: Number(PRE.docs_pending || 0), color: "#f97316" },
    { label: "Not Qual", value: Number(PRE.not_qualified || 0), color: "#ef4444" },
  ];

  const preSalesNewLeads = Number(PRE.total_leads || 0);
  const preSalesQualified = Number(PRE.qualified || 0);

  const preSalesConversionPct =
    preSalesNewLeads > 0
      ? Math.round((preSalesQualified / preSalesNewLeads) * 100)
      : 0;

  const pipelineSent = P.reduce((sum, x) => {
    const stage = String(x.label || x.stage || "").toLowerCase();

    if (
      [
        "submitted_to_bank",
        "under_review",
        "documents_required",
        "docs_review_complete",
        "bank_processing",
        "bank_approved",
        "bank_rejected",
        "loan_disbursed"
      ].includes(stage)
    ) {
      return sum + Number(x.count || 0);
    }

    return sum;
  }, 0);

  const bankHealth = [
    { label: "Sent", value: Number(pipelineSent), color: "#0ea5e9" },
    { label: "Approved", value: Number(BANK.loan_disbursed || 0), color: "#10b981" },
    { label: "Rejected", value: Number(BANK.bank_rejected || 0), color: "#ef4444" },
    {
      label: "Processing",
      value: Math.max(
        Number(pipelineSent) -
          Number(BANK.loan_disbursed || 0) -
          Number(BANK.bank_rejected || 0),
        0
      ),
      color: "#8b5cf6",
    },
  ];

  const sentCount     = Number(pipelineSent || 0);
  const approvedCount = Number(BANK.loan_disbursed || 0);
  const bankApprovalPct =
    sentCount > 0 ? Math.round((approvedCount / sentCount) * 100) : 0;

  const statCards = [
    { label: "Total Leads",    val: K.total_leads || 0,                 sub: "Full pipeline volume",   color: "#f97316", progress: Math.min(Number(K.total_leads    || 0),     100) },
    { label: "Disbursed",      val: K.loan_disbursed || 0,              sub: "Completed loans",        color: "#10b981", progress: Math.min(Number(K.loan_disbursed  || 0) * 8, 100) },
    { label: "Revenue Disbursed", val: fmtLakhs(K.total_disbursed_amount), sub: "Total sanctioned volume", color: "#f59e0b", progress: Number(K.total_disbursed_amount   || 0) > 0 ? 74 : 0 },
    { label: "E2E Conv. Rate", val: `${K.conversion_rate || 0}%`,       sub: "Lead to disbursal",      color: "#0ea5e9", progress: Math.min(Number(K.conversion_rate  || 0),     100) },
    { label: "Bank Approval",  val: `${bankApprovalPct}%`,              sub: "Dispatched to sanctioned", color: "#8b5cf6", progress: Math.min(Number(bankApprovalPct    || 0),     100) },
    { label: "Avg Qualify",    val: `${K.avg_days_qualify  || 0}d`,     sub: "Lead to qualified TAT",  color: "#06b6d4", progress: Math.min(Number(K.avg_days_qualify  || 0) * 8, 100) },
    { label: "Avg Disburse",   val: `${K.avg_days_disburse || 0}d`,     sub: "Lead to disbursal TAT",  color: "#3b82f6", progress: Math.min(Number(K.avg_days_disburse || 0) * 4, 100) },
  ];

  const portfolioHealth = [
    { label: "Disbursed", value: K.loan_disbursed || 0, color: "#10b981" },
    {
      label: "Defaulted",
      value:
        K.defaulted ||
        P.find((x) =>
          ["default", "defaulted"].includes(
            String(x.label || x.stage || "").toLowerCase()
          )
        )?.count || 0,
      color: "#f43f5e",
    },
    {
      label: "Deal Lost",
      value:
        P.find((x) =>
          ["deal lost", "deal_lost", "not qualified", "not_qualified"].includes(
            String(x.label || x.stage || "").toLowerCase()
          )
        )?.count || 0,
      color: "#94a3b8",
    },
    { label: "Default%", value: `${K.default_rate || 0}%`, color: "#ef4444", isText: true },
  ];

  const monthlyDatasets = [
    {
      label: "New Leads",
      data: M.length > 1
        ? M.map((r) => r.new_leads || 0)
        : [0, ...(M.map((r) => r.new_leads || 0))],
      borderColor: "#f97316",
      backgroundColor: "rgba(249, 115, 22, 0.12)",
      tension: 0.4,
      fill: true,
      borderWidth: 2,
    },
    {
      label: "Disbursed Loans",
      data: M.map((r) => r.disbursed ?? r.loan_disbursed ?? 0),
      borderColor: "#10b981",
      backgroundColor: "rgba(16, 185, 129, 0.12)",
      tension: 0.4,
      fill: true,
      borderWidth: 2,
    },
  ];

  const funnelDatasets = [
    {
      data: P.map((s) => s.count || 0),
      backgroundColor: [
        "rgba(99,102,241,0.2)", "rgba(14,165,233,0.2)", "rgba(245,158,11,0.2)",
        "rgba(249,115,22,0.2)", "rgba(16,185,129,0.2)",  "rgba(2,132,199,0.2)",
        "rgba(139,92,246,0.2)", "rgba(16,185,129,0.2)",  "rgba(16,185,129,0.2)",
      ],
      borderColor: [
        "#6366f1", "#0ea5e9", "#f59e0b", "#f97316", "#10b981",
        "#0284c7", "#8b5cf6", "#10b981", "#10b981",
      ],
      borderWidth: 2,
      borderRadius: 8,
    },
  ];

  return (
    <div style={{ color: "#f8fafc", animation: "fadeIn 0.2s ease" }}>

      {/* ── ACTION REQUIRED: PENDING DOCS ALERT TABLE ──────────────── */}
      {!docsLoading && pendingDocs.length > 0 && (
        <div
          style={{
            background: "linear-gradient(180deg, rgba(30, 20, 10, 0.85) 0%, rgba(20, 12, 8, 0.95) 100%)",
            border: "1px solid rgba(249, 115, 22, 0.4)",
            borderRadius: 18,
            padding: "20px 24px",
            marginBottom: 24,
            boxShadow: "0 12px 32px rgba(249, 115, 22, 0.12)",
            position: "relative",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 10,
                  background: "rgba(249, 115, 22, 0.18)",
                  border: "1px solid rgba(249, 115, 22, 0.4)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#f97316",
                }}
              >
                <AlertCircleIcon size={20} color="#f97316" />
              </div>
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <span
                    style={{
                      background: "rgba(249, 115, 22, 0.2)",
                      color: "#fb923c",
                      padding: "2px 8px",
                      borderRadius: 6,
                      fontSize: 10,
                      fontWeight: 700,
                      fontFamily: "'DM Mono', monospace",
                      letterSpacing: 1,
                      textTransform: "uppercase",
                    }}
                  >
                    Action Required
                  </span>
                  <span
                    style={{
                      background: "#f97316",
                      borderRadius: 999,
                      padding: "1px 7px",
                      fontSize: 11,
                      fontWeight: 800,
                      color: "#fff",
                    }}
                  >
                    {pendingDocs.length} Flagged
                  </span>
                </div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginTop: 4 }}>
                  Documents Requested by Lending Partners
                </div>
              </div>
            </div>

            <button
              onClick={loadPendingDocs}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                background: "#1a2235",
                border: "1px solid rgba(255, 255, 255, 0.1)",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                color: "#cbd5e1",
                cursor: "pointer",
                fontFamily: "'DM Mono', monospace",
              }}
            >
              <RefreshIcon size={14} color="#94a3b8" />
              <span>Refresh Desk</span>
            </button>
          </div>

          {message && (
            <div
              style={{
                marginBottom: 12,
                fontSize: 12,
                color: "#34d399",
                fontWeight: 600,
                background: "rgba(16, 185, 129, 0.1)",
                padding: "6px 12px",
                borderRadius: 6,
                border: "1px solid rgba(16, 185, 129, 0.2)",
              }}
            >
              {message}
            </div>
          )}

          <div style={{ overflowX: "auto", borderRadius: 10, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr style={{ background: "#0a1324" }}>
                  {["Loan ID", "Customer", "Contact Info", "Facility", "Partner Bank", "Underwriter Note", "Flagged On", "Action"].map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "11px 14px",
                        fontFamily: "'DM Mono', monospace",
                        fontSize: 10,
                        letterSpacing: 1.2,
                        textTransform: "uppercase",
                        color: "#94a3b8",
                        textAlign: "left",
                        borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pendingDocs.map((loan, i) => (
                  <tr
                    key={loan.id}
                    style={{
                      borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                      background: i % 2 === 0 ? "rgba(255, 255, 255, 0.01)" : "transparent",
                    }}
                  >
                    <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontSize: 12, color: "#38bdf8", fontWeight: 700 }}>
                      {loan.loan_id || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", fontWeight: 700, color: "#f8fafc" }}>
                      {loan.contact_name || "—"}
                    </td>
                    <td style={{ padding: "12px 14px", color: "#94a3b8", fontSize: 12 }}>
                      <div>{loan.contact_email || "—"}</div>
                      <div style={{ fontFamily: "'DM Mono', monospace", color: "#64748b" }}>{loan.phone || "—"}</div>
                    </td>
                    <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>
                      {fmtAmount(loan.loan_amount_requested)}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <span style={{ color: "#38bdf8", fontWeight: 600 }}>{loan.bank_name || "—"}</span>
                    </td>
                    <td style={{ padding: "12px 14px", color: "#fb923c", maxWidth: 240 }}>
                      <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {loan.last_comment || "—"}
                      </span>
                    </td>
                    <td style={{ padding: "12px 14px", fontSize: 12, color: "#64748b", whiteSpace: "nowrap", fontFamily: "'DM Mono', monospace" }}>
                      {fmtDate(loan.state_updated_at)}
                    </td>
                    <td style={{ padding: "12px 14px" }}>
                      <button
                        onClick={() => sendUploadLink(loan.id)}
                        style={{
                          background: sentLinks[loan.id] ? "rgba(16, 185, 129, 0.2)" : "rgba(249, 115, 22, 0.2)",
                          border: `1px solid ${sentLinks[loan.id] ? "#10b981" : "#f97316"}`,
                          borderRadius: 8,
                          padding: "6px 12px",
                          fontSize: 11,
                          fontWeight: 700,
                          color: sentLinks[loan.id] ? "#34d399" : "#fb923c",
                          cursor: "pointer",
                          fontFamily: "'DM Mono', monospace",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 6,
                          transition: "all 0.15s ease",
                        }}
                      >
                        <SendIcon size={12} color="currentColor" />
                        <span>{sentLinks[loan.id] ? "Resend Link" : "Send Link"}</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── KPI STATS GRID ──────────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
          gap: 16,
          marginBottom: 24,
        }}
      >
        {statCards.map((s) => (
          <StatCard
            key={s.label}
            label={s.label}
            val={s.val}
            sub={s.sub}
            color={s.color}
            progress={s.progress}
          />
        ))}
      </div>

      {/* ── FULL PIPELINE FLOW ─────────────────────────── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 18,
          padding: "20px 22px",
          marginBottom: 24,
          boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginBottom: 16,
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>
              Active Pipeline Stage Flow
            </div>
            <div style={{ fontSize: 12, color: "#94a3b8" }}>
              Live lead distribution across all {P.length} stages of qualification & underwriting
            </div>
          </div>
          <div
            style={{
              fontFamily: "'DM Mono', monospace",
              fontSize: 12,
              color: "#38bdf8",
              background: "rgba(14, 165, 233, 0.1)",
              padding: "4px 12px",
              borderRadius: 999,
              border: "1px solid rgba(14, 165, 233, 0.25)",
            }}
          >
            Total active leads: <strong style={{ color: "#f8fafc" }}>{totalActive}</strong>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: `repeat(${Math.max(P.length, 1)}, minmax(120px, 1fr))`,
            gap: 6,
            overflowX: "auto",
            paddingBottom: 4,
          }}
        >
          {P.map((stage, idx) => {
            const label = stage.label || stage.stage || `Stage ${idx + 1}`;
            const count = Number(stage.count || 0);
            const color = stage.color || pipelineColor(label);
            const pct   = totalActive ? Math.round((count / totalActive) * 100) : 0;

            return (
              <div
                key={`${label}-${idx}`}
                style={{
                  background: "rgba(10, 16, 28, 0.6)",
                  border: "1px solid rgba(255, 255, 255, 0.06)",
                  borderTop: `2px solid ${color}`,
                  borderRadius: 12,
                  padding: "14px 12px",
                  textAlign: "center",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  minWidth: 120,
                  transition: "transform 0.15s ease",
                }}
                onMouseEnter={(e) => (e.currentTarget.style.transform = "translateY(-2px)")}
                onMouseLeave={(e) => (e.currentTarget.style.transform = "translateY(0)")}
              >
                <div style={{ fontSize: 22, fontWeight: 800, color, lineHeight: 1, marginBottom: 8, fontFamily: "'Plus Jakarta Sans', sans-serif" }}>
                  {count}
                </div>
                <div
                  style={{
                    fontSize: 10,
                    textTransform: "uppercase",
                    letterSpacing: 1,
                    color: "#94a3b8",
                    fontFamily: "'DM Mono', monospace",
                    minHeight: 28,
                    lineHeight: 1.3,
                  }}
                >
                  {label}
                </div>
                <div style={{ marginTop: 10 }}>
                  <div style={{ height: 4, borderRadius: 999, background: "rgba(255, 255, 255, 0.06)", overflow: "hidden" }}>
                    <div style={{ width: `${Math.min(pct, 100)}%`, height: "100%", background: color, borderRadius: 999 }} />
                  </div>
                  <div style={{ fontSize: 9, fontFamily: "'DM Mono', monospace", color: "#64748b", marginTop: 4 }}>
                    {pct}% of active
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── HEALTH BREAKDOWN ROW ────────────────────────── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))",
          gap: 18,
          marginBottom: 24,
        }}
      >
        <HealthCard title="Pre-Sales Conversion" headline={`${preSalesConversionPct}%`} subtitle="New Lead → Qualified Rate" color="#0ea5e9" items={preSalesHealth} />
        <HealthCard title="Bank Desk Clearance"  headline={`${bankApprovalPct}%`} subtitle="Sent to Bank → Sanction Rate" color="#8b5cf6" items={bankHealth} />
        <HealthCard title="Portfolio Disbursals" headline={fmtLakhs(K.total_disbursed_amount)} subtitle="Completed Disbursal Value" color="#10b981" items={portfolioHealth} />
      </div>

      {/* ── DUAL CHARTS ROW ─────────────────────────────── */}
      <div
        className="charts-row"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
          marginBottom: 24,
        }}
      >
        <ChartCard title="Monthly Production Trends" sub="Acquisition volume vs Final Disbursals">
          <ChartCanvas
            id="monthly"
            type="line"
            labels={M.map((r) => r.date?.slice(5) || "")}
            datasets={monthlyDatasets}
          />
        </ChartCard>

        <ChartCard title="Pipeline Stage Funnel" sub="Drop-off and retention across active stages">
          <ChartCanvas
            id="funnel"
            type="bar"
            indexAxis="y"
            labels={P.map((s) => s.label || s.stage || "-")}
            datasets={funnelDatasets}
            showLegend={false}
          />
        </ChartCard>
      </div>

      {/* ── TABLES ─────────────────────────────────────── */}
      <DisbursedLoansTable />
      <BankPerformanceTable />
    </div>
  );
}

function pipelineColor(label) {
  const key = String(label || "").toLowerCase();
  if (key.includes("new"))        return "#6366f1";
  if (key.includes("progress"))   return "#06b6d4";
  if (key.includes("review"))     return "#f59e0b";
  if (key.includes("docs"))       return "#f97316";
  if (key.includes("qualified"))  return "#10b981";
  if (key.includes("sent"))       return "#0ea5e9";
  if (key.includes("approved"))   return "#10b981";
  if (key.includes("disbursed"))  return "#10b981";
  if (key.includes("processing")) return "#8b5cf6";
  return "#64748b";
}

function StatCard({ label, val, sub, color, progress }) {
  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderTop: `2px solid ${color}`,
        borderRadius: 16,
        padding: "18px 20px 16px",
        boxShadow: "0 8px 24px rgba(0, 0, 0, 0.28)",
        transition: "all 0.18s ease",
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = "translateY(-2px)";
        e.currentTarget.style.borderColor = `${color}66`;
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = "translateY(0)";
        e.currentTarget.style.borderColor = "rgba(255, 255, 255, 0.08)";
        e.currentTarget.style.borderTopColor = color;
      }}
    >
      <div
        style={{
          fontFamily: "'DM Mono', monospace",
          fontSize: 10,
          letterSpacing: 1.2,
          color: "#94a3b8",
          textTransform: "uppercase",
          fontWeight: 600,
          marginBottom: 8,
        }}
      >
        {label}
      </div>

      <div
        style={{
          fontSize: 26,
          fontWeight: 800,
          color,
          lineHeight: 1.1,
          fontFamily: "'Plus Jakarta Sans', sans-serif",
          marginBottom: 4,
        }}
      >
        {val}
      </div>

      <div style={{ fontSize: 11, color: "#64748b", marginBottom: 12 }}>
        {sub}
      </div>

      <div style={{ height: 4, borderRadius: 999, background: "rgba(255, 255, 255, 0.06)", overflow: "hidden" }}>
        <div style={{ width: `${Math.min(progress || 0, 100)}%`, height: "100%", background: color, borderRadius: 999 }} />
      </div>
    </div>
  );
}

function HealthCard({ title, headline, subtitle, color, items }) {
  const maxVal = Math.max(
    ...items.map((x) =>
      typeof x.value === "number"
        ? x.value
        : parseFloat(String(x.value).replace("%", "")) || 0
    ),
    1
  );

  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 18,
        padding: "22px 24px",
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
      }}
    >
      <div
        style={{
          fontSize: 11,
          textTransform: "uppercase",
          letterSpacing: 1.5,
          color: "#94a3b8",
          fontFamily: "'DM Mono', monospace",
          fontWeight: 600,
          marginBottom: 10,
        }}
      >
        {title}
      </div>

      <div style={{ fontSize: 32, fontWeight: 800, color, lineHeight: 1, marginBottom: 4, letterSpacing: -0.5 }}>
        {headline}
      </div>

      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 18 }}>
        {subtitle}
      </div>

      <div style={{ display: "grid", gap: 10 }}>
        {items.map((item) => {
          const num = typeof item.value === "number"
            ? item.value
            : parseFloat(String(item.value).replace("%", "")) || 0;

          return (
            <div key={item.label} style={{ display: "grid", gridTemplateColumns: "85px 1fr 45px", alignItems: "center", gap: 10 }}>
              <div style={{ fontSize: 12, color: "#94a3b8" }}>{item.label}</div>
              <div style={{ height: 6, borderRadius: 999, background: "rgba(255, 255, 255, 0.06)", overflow: "hidden" }}>
                <div style={{ width: `${Math.min((num / maxVal) * 100, 100)}%`, height: "100%", background: item.color, borderRadius: 999 }} />
              </div>
              <div style={{ fontSize: 12, color: item.color, textAlign: "right", fontWeight: 700, fontFamily: "'DM Mono', monospace" }}>
                {item.value}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function ChartCard({ title, sub, children }) {
  return (
    <div
      style={{
        background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
        border: "1px solid rgba(255, 255, 255, 0.08)",
        borderRadius: 18,
        padding: "22px 24px",
        boxShadow: "0 12px 32px rgba(0, 0, 0, 0.35)",
      }}
    >
      <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc", marginBottom: 4 }}>
        {title}
      </div>
      <div style={{ fontSize: 12, color: "#64748b", marginBottom: 18 }}>
        {sub}
      </div>
      {children}
    </div>
  );
}
