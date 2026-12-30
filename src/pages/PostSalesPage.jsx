// src/pages/PostSalesPage.jsx
import { useState, useEffect } from "react";
import KpiCard from "../components/ui/KpiCard";
import StateBadge from "../components/ui/StateBadge";
import ChartCanvas from "../components/charts/ChartCanvas";
import {
  getPostSalesDashboard,
  getTrends,
  getPipeline
} from "../api/dashboardApi";
import { getLoans } from "../api/loansApi";
import { ROLE } from "../data/constants";
import { fmtAmount, fmtDate } from "../utils/formatters";
import { SearchIcon, FilterIcon, BankIcon } from "../components/ui/Icons";

export default function PostSalesPage({ user }) {
  const [kpis,   setKpis]   = useState({});
  const [funnel, setFunnel] = useState([]);
  const [trends, setTrends] = useState([]);
  const [loans,  setLoans]  = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("");

  const [loading, setLoading] = useState(true);

  const isBankAdmin = ROLE?.isBankAdmin
    ? ROLE.isBankAdmin(user?.role || "")
    : false;

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);

      const [postRes, trendRes, pipeRes, loansRes] = await Promise.allSettled([
        getPostSalesDashboard(),
        getTrends(),
        getPipeline(),
        getLoans(),
      ]);

      const postData =
        postRes.status === "fulfilled" ? postRes.value?.data || {} : {};

      const trendData =
        trendRes.status === "fulfilled"
          ? Array.isArray(trendRes.value?.data)
            ? trendRes.value.data
            : trendRes.value?.data?.results || []
          : [];

      const pipelineData =
        pipeRes.status === "fulfilled"
          ? Array.isArray(pipeRes.value?.data)
            ? pipeRes.value.data
            : pipeRes.value?.data?.results || []
          : [];

      const loanData =
        loansRes.status === "fulfilled"
          ? Array.isArray(loansRes.value?.data)
            ? loansRes.value.data
            : loansRes.value?.data?.results || []
          : [];

      setKpis(postData);
      setTrends(trendData);
      setFunnel(pipelineData);
      setLoans(loanData);
    } catch (error) {
      console.error("PostSales dashboard error:", error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div style={{ padding: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: "#94a3b8" }}>
        <div className="spinner" />
        <span>Loading Post-Sales Clearance Pipeline...</span>
      </div>
    );
  }

  const POST_STAGES = [
    "sent_to_bank",
    "bank_processing",
    "bank_approved",
    "bank_rejected",
    "loan_disbursed",
    "deal_lost",
    "default",
    "defaulted"
  ];

  const filtered = loans.filter((l) =>
    (!filter || l.stage === filter) &&
    (!search ||
      l.contact_name?.toLowerCase().includes(search.toLowerCase()) ||
      l.contact_email?.toLowerCase().includes(search.toLowerCase()) ||
      l.loan_id?.toLowerCase().includes(search.toLowerCase()))
  );

  const funnelDatasets = [{
    data: funnel.map((r) => r.count),
    backgroundColor: [
      "rgba(14, 165, 233, 0.2)",
      "rgba(139, 92, 246, 0.2)",
      "rgba(16, 185, 129, 0.2)",
      "rgba(239, 68, 68, 0.2)",
      "rgba(34, 197, 94, 0.2)",
      "rgba(100, 116, 139, 0.2)",
      "rgba(244, 63, 94, 0.2)"
    ],
    borderColor: [
      "#0ea5e9",
      "#8b5cf6",
      "#10b981",
      "#ef4444",
      "#22c55e",
      "#64748b",
      "#f43f5e"
    ],
    borderWidth: 2,
    borderRadius: 8
  }];

  const trendDatasets = [
    {
      label: "Disbursed",
      data: trends.map((r) => r.disbursed || 0),
      borderColor: "#10b981",
      backgroundColor: "rgba(16, 185, 129, 0.1)",
      tension: 0.4,
      fill: false,
      borderWidth: 2,
    },
    {
      label: "Rejected",
      data: trends.map((r) => r.rejected || 0),
      borderColor: "#f43f5e",
      tension: 0.4,
      fill: false,
      borderWidth: 2,
    },
    {
      label: "Defaulted",
      data: trends.map((r) => r.defaulted || 0),
      borderColor: "#ea580c",
      tension: 0.4,
      fill: false,
      borderWidth: 2,
    }
  ];

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {isBankAdmin && (
        <div
          style={{
            background: "rgba(14, 165, 233, 0.08)",
            border: "1px solid rgba(14, 165, 233, 0.25)",
            borderRadius: 12,
            padding: "12px 18px",
            fontSize: 12,
            color: "#38bdf8",
            marginBottom: 20,
            display: "flex",
            alignItems: "center",
            gap: 10,
          }}
        >
          <BankIcon size={16} color="#38bdf8" />
          <span>
            <strong>Bank Underwriter Mode</strong> — You have clearance to inspect assigned bank pipeline files and record underwriting decisions.
          </span>
        </div>
      )}

      {/* ── KPI Row ── */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
          gap: 14,
          marginBottom: 24,
        }}
      >
        <KpiCard label="Pipeline Total"  val={kpis.total || 0} color="#10b981" progress={100} />
        <KpiCard label="Sent to Bank"    val={kpis.sent_to_bank || 0} color="#0ea5e9" progress={Math.min(kpis.sent_to_bank * 8, 100)} />
        <KpiCard label="Bank Processing" val={kpis.bank_processing || 0} color="#8b5cf6" progress={Math.min(kpis.bank_processing * 8, 100)} />
        <KpiCard label="Bank Approved"   val={kpis.bank_approved || 0} color="#34d399" progress={Math.min(kpis.bank_approved * 8, 100)} />
        <KpiCard label="Loan Disbursed"  val={kpis.loan_disbursed || 0} color="#10b981" progress={Math.min(kpis.loan_disbursed * 8, 100)} />
        <KpiCard label="Bank Rejected"   val={kpis.bank_rejected || 0} color="#ef4444" progress={Math.min(kpis.bank_rejected * 8, 100)} />
        <KpiCard label="Defaults"        val={kpis.defaulted || 0} color="#f43f5e" progress={Math.min(kpis.defaulted * 8, 100)} />

        <KpiCard
          label="Total Disbursed Volume"
          val={`₹${((kpis.total_disbursed_amount || 0) / 100000).toFixed(1)}L`}
          color="#f59e0b"
          wide
          sub="Sanctioned credit volume settled"
        />
      </div>

      {/* ── Charts Row ── */}
      <div
        className="charts-row"
        style={{
          display: "grid",
          gridTemplateColumns: "1fr 1fr",
          gap: 18,
          marginBottom: 24,
        }}
      >
        <ChartCard title="Underwriting Pipeline Funnel" sub="Loan distribution across institutional review states">
          <ChartCanvas
            id="postFunnel"
            type="bar"
            labels={funnel.map((r) => r.stage?.replace(/_/g, " "))}
            datasets={funnelDatasets}
          />
        </ChartCard>

        <ChartCard title="30-Day Resolution Trend" sub="Disbursals vs Rejections vs Default outcomes">
          <ChartCanvas
            id="postTrend"
            type="line"
            labels={trends.map((r) => r.date?.slice(5))}
            datasets={trendDatasets}
          />
        </ChartCard>
      </div>

      {/* ── Loans Table ── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 18,
          overflow: "hidden",
          boxShadow: "0 12px 36px rgba(0, 0, 0, 0.35)",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            padding: "18px 22px",
            borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div>
            <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>
              Post-Sales Institutional Loan Registry
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Active financing files undergoing banking clearance and disbursement
            </div>
          </div>

          <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search customer, ID..."
              style={{
                background: "#0a1324",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 8,
                padding: "8px 14px",
                fontSize: 12,
                color: "#f8fafc",
                outline: "none",
                width: 180,
                fontFamily: "inherit",
              }}
            />

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              style={{
                background: "#0a1324",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 8,
                padding: "8px 12px",
                fontSize: 11,
                color: "#94a3b8",
                fontFamily: "'DM Mono', monospace",
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="">All Underwriting Stages</option>
              {POST_STAGES.map((s) => (
                <option key={s} value={s} style={{ background: "#0c1524" }}>
                  {s.replace(/_/g, " ")}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                {["Customer Name", "Contact Details", "PAN Identifier", "Underwriting Stage", "Sanction Amount", "CIBIL Rating", "Last Updated"]
                  .map((h) => (
                    <th
                      key={h}
                      style={{
                        padding: "12px 16px",
                        fontSize: 10,
                        color: "#94a3b8",
                        textAlign: "left",
                        fontFamily: "'DM Mono', monospace",
                        letterSpacing: 1.2,
                        textTransform: "uppercase",
                        whiteSpace: "nowrap",
                      }}
                    >
                      {h}
                    </th>
                  ))}
              </tr>
            </thead>

            <tbody>
              {filtered.length ? (
                filtered.map((l, i) => (
                  <tr
                    key={l.loan_id || i}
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
                    <td style={td}>
                      <strong style={{ color: "#f8fafc" }}>{l.contact_name}</strong>
                      <br />
                      <span style={{ fontSize: 10, color: "#64748b", fontFamily: "'DM Mono', monospace" }}>
                        {l.loan_id}
                      </span>
                    </td>

                    <td style={{ ...td, color: "#94a3b8", fontSize: 12 }}>
                      <div>{l.contact_email}</div>
                      <div style={{ fontFamily: "'DM Mono', monospace", color: "#64748b" }}>{l.phone}</div>
                    </td>

                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
                      {l.pan_number || "—"}
                    </td>

                    <td style={td}>
                      <StateBadge state={l.stage} />
                    </td>

                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontWeight: 700, color: "#34d399" }}>
                      {fmtAmount(l.loan_amount_requested)}
                    </td>

                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontWeight: 700, color: (l.credit_score || 0) >= 700 ? "#34d399" : "#fbbf24" }}>
                      {l.credit_score || "—"}
                    </td>

                    <td style={{ ...td, color: "#64748b", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>
                      {fmtDate(l.stage_updated_at || l.updated_at)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: 36,
                      textAlign: "center",
                      color: "#64748b",
                    }}
                  >
                    No post-sales loan files match the selected filter.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "14px 22px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b", textAlign: "right", background: "#0a1324" }}>
          Showing {filtered.length} of {loans.length} underwriting files recorded
        </div>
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

const td = { padding: "12px 16px" };
