// src/pages/SuperAdminBankPage.jsx
import { useEffect, useState, useMemo } from "react";
import KpiCard from "../components/ui/KpiCard";
import { fmtAmount, fmtDate } from "../utils/formatters";
import { updateLoanStage } from "../api/bankDashboardApi";
import api from "../api/api";
import { BankIcon, RefreshIcon, UserIcon } from "../components/ui/Icons";

const BANK_STAGES = [
  { key: "submitted_to_bank",    label: "1. Submitted to Bank",    color: "#0284c7" },
  { key: "under_review",         label: "2. Under Review",         color: "#8b5cf6" },
  { key: "documents_required",   label: "3. Documents Required",   color: "#f97316" },
  { key: "docs_review_complete", label: "4. Docs Review Complete", color: "#06b6d4" },
  { key: "bank_processing",      label: "5. Bank Processing",      color: "#a855f7" },
  { key: "sanctioned",           label: "6. Sanctioned",           color: "#0ea5e9" },
  { key: "bank_approved",        label: "7. Approved",             color: "#10b981" },
  { key: "partially_approved",   label: "7. Partially Approved",   color: "#f59e0b" },
  { key: "bank_rejected",        label: "7. Rejected",             color: "#ef4444" },
  { key: "disbursement_initiated", label: "8. Disbursement Initiated", color: "#c084fc" },
  { key: "loan_disbursed",       label: "9. Loan Disbursed",       color: "#34d399" },
];

const VALID_BANKS = [
  "HDFC Bank", "SBI", "ICICI Bank", "Axis Bank",
  "Kotak Bank", "Bank of Baroda", "PNB", "Canara Bank",
];

const BANK_COLORS = {
  "HDFC Bank":     "#0284c7",
  "SBI":           "#10b981",
  "ICICI Bank":    "#8b5cf6",
  "Axis Bank":     "#f97316",
  "Kotak Bank":    "#f59e0b",
  "Bank of Baroda":"#06b6d4",
  "PNB":           "#a855f7",
  "Canara Bank":   "#059669",
};

export default function SuperAdminBankPage({ user, showToast }) {
  const [allBankers,     setAllBankers]     = useState([]);
  const [selectedBank,   setSelectedBank]   = useState(null);
  const [selectedBanker, setSelectedBanker] = useState(null);
  const [loans,          setLoans]          = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [loansLoading,   setLoansLoading]   = useState(false);
  const [search,         setSearch]         = useState("");
  const [filter,         setFilter]         = useState("");
  const [drawer,         setDrawer]         = useState(null);
  const [comment,        setComment]        = useState("");
  const [stage,          setStage]          = useState("");
  const [saving,         setSaving]         = useState(false);
  const [docs,           setDocs]           = useState([]);
  const [showDocs,       setShowDocs]       = useState(false);

  useEffect(() => {
    loadAllBankers();
  }, []);

  const loadAllBankers = async () => {
    try {
      setLoading(true);
      const res = await api.get("/api/bank-dashboard/bankers");
      const data = Array.isArray(res?.data) ? res.data : [];
      setAllBankers(data);

      const banks = [...new Set(data.map(b => b.bank_name).filter(Boolean))];
      if (banks.length > 0) {
        setSelectedBank(banks[0]);
        const firstBanker = data.find(b => b.bank_name === banks[0]);
        if (firstBanker) setSelectedBanker(firstBanker);
      }
    } catch (err) {
      console.error("Failed to load bankers", err);
      showToast?.("Failed to load bankers", "#dc2626");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (selectedBanker) loadLoansForBanker(selectedBanker.id);
  }, [selectedBanker]);

  const loadLoansForBanker = async (bankerId) => {
    try {
      setLoansLoading(true);
      setLoans([]);

      const res = await api.get("/api/bank-dashboard", {
        params: { banker_id: bankerId }
      });

      const data = res?.data;
      setLoans(data?.loans || []);
    } catch (err) {
      console.error("Failed to load loans", err);
      showToast?.("Failed to load loans", "#dc2626");
    } finally {
      setLoansLoading(false);
    }
  };

  const activeBanks = useMemo(() => {
    const banks = [...new Set(allBankers.map(b => b.bank_name).filter(Boolean))];
    return banks;
  }, [allBankers]);

  const bankersInSelectedBank = useMemo(() => {
    if (!selectedBank) return [];
    return allBankers.filter(b => b.bank_name === selectedBank);
  }, [allBankers, selectedBank]);

  const kpis = useMemo(() => ({
    total:                loans.length,
    submitted_to_bank:    loans.filter(l => l.stage === "submitted_to_bank").length,
    under_review:         loans.filter(l => l.stage === "under_review").length,
    documents_required:   loans.filter(l => l.stage === "documents_required").length,
    docs_review_complete: loans.filter(l => l.stage === "docs_review_complete").length,
    bank_processing:      loans.filter(l => l.stage === "bank_processing").length,
    bank_approved:        loans.filter(l => l.stage === "bank_approved").length,
    partially_approved:   loans.filter(l => l.stage === "partially_approved").length,
    bank_rejected:        loans.filter(l => l.stage === "bank_rejected").length,
    loan_disbursed:       loans.filter(l => l.stage === "loan_disbursed").length,
    total_amount_requested: loans.reduce((s, l) => s + (l.loan_amount_requested || 0), 0),
  }), [loans]);

  const filteredLoans = useMemo(() => {
    return loans.filter(l =>
      (!filter || l.stage === filter) &&
      (!search ||
        (l.contact_name  || "").toLowerCase().includes(search.toLowerCase()) ||
        (l.loan_id       || "").toLowerCase().includes(search.toLowerCase()) ||
        (l.pan_number    || "").toLowerCase().includes(search.toLowerCase()))
    );
  }, [loans, search, filter]);

  const handleBankSelect = (bank) => {
    setSelectedBank(bank);
    setSearch("");
    setFilter("");
    const firstBanker = allBankers.find(b => b.bank_name === bank);
    if (firstBanker) setSelectedBanker(firstBanker);
  };

  const handleBankerSelect = (banker) => {
    setSelectedBanker(banker);
    setSearch("");
    setFilter("");
  };

  const openDrawer = (loan) => {
    setDrawer(loan);
    setStage(loan.stage);
    setComment("");
  };

  const handleUpdate = async () => {
    if (!comment.trim()) {
      showToast?.("Audit comment is mandatory for each step", "#f59e0b");
      return;
    }
    setSaving(true);
    try {
      const res     = await updateLoanStage(drawer.id, stage, comment.trim());
      const updated = res?.data;
      setLoans(prev => prev.map(l => l.id === drawer.id ? { ...l, ...updated } : l));
      setDrawer(prev => ({ ...prev, ...updated }));
      setComment("");
      const stageLabel = BANK_STAGES.find(s => s.key === stage)?.label || stage;
      showToast?.(`File updated to "${stageLabel}"`, "#10b981");
    } catch (err) {
      const detail = err?.response?.data?.detail;
      showToast?.(typeof detail === "string" ? detail : "Failed to update stage", "#dc2626");
    } finally {
      setSaving(false);
    }
  };

  const viewDocuments = async (loanId) => {
    try {
      const res = await api.get(`/api/documents/loan/${loanId}`);
      setDocs(res.data || []);
      setShowDocs(true);
    } catch (err) {
      showToast?.("Failed to load documents", "#dc2626");
    }
  };

  const stageInfo = (key) =>
    BANK_STAGES.find(s => s.key === key) || { label: (key || "").replace(/_/g, " "), color: "#64748b" };

  const parseComments = (notes) => {
    if (!notes) return [];
    return notes.split("\n").filter(l => l.trim()).map(line => {
      const match = line.match(/^\[(.+?)\]\s(.+)$/);
      return match ? { date: match[1], text: match[2] } : { date: "", text: line };
    });
  };

  const bankColor = selectedBank ? (BANK_COLORS[selectedBank] || "#0ea5e9") : "#0ea5e9";

  if (loading) {
    return (
      <div style={{ padding: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: "#94a3b8" }}>
        <div className="spinner" />
        <span>Loading Multi-Bank Supervision Hub...</span>
      </div>
    );
  }

  if (activeBanks.length === 0) {
    return (
      <div
        style={{
          padding: 60,
          textAlign: "center",
          color: "#94a3b8",
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.6) 0%, rgba(10, 16, 30, 0.8) 100%)",
          borderRadius: 18,
          border: "1px dashed rgba(255, 255, 255, 0.12)",
        }}
      >
        <div style={{ fontSize: 18, fontWeight: 700, color: "#f8fafc", marginBottom: 6 }}>
          No Partner Bank Underwriters Configured
        </div>
        <div style={{ fontSize: 13, color: "#64748b" }}>
          Please register bank admin accounts in System Administration to enable live multi-bank auditing.
        </div>
      </div>
    );
  }

  return (
    <div style={{ color: "#f8fafc", animation: "fadeIn 0.2s ease" }}>
      {/* ── Partner Bank Selector Bar ── */}
      <div
        style={{
          background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
          border: "1px solid rgba(255, 255, 255, 0.08)",
          borderRadius: 18,
          padding: "16px 20px",
          marginBottom: 20,
          boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 14 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <BankIcon size={18} color={bankColor} />
            <div>
              <div style={{ fontSize: 14, fontWeight: 800, color: "#f8fafc" }}>
                Multi-Bank Audit Switcher
              </div>
              <div style={{ fontSize: 11, color: "#64748b" }}>
                Select lending partner institution and underwriting desk
              </div>
            </div>
          </div>

          <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
            {/* Bank Select */}
            <select
              value={selectedBank || ""}
              onChange={(e) => handleBankSelect(e.target.value)}
              style={{
                background: "#0a1324",
                border: `1px solid ${bankColor}66`,
                borderRadius: 10,
                padding: "9px 14px",
                fontSize: 13,
                color: "#f8fafc",
                fontWeight: 600,
                minWidth: 200,
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="">Select Target Bank</option>
              {activeBanks.map(bank => (
                <option key={bank} value={bank} style={{ background: "#0c1524" }}>
                  {bank} ({allBankers.filter(b => b.bank_name === bank).length} officers)
                </option>
              ))}
            </select>

            {/* Banker Select */}
            <select
              value={selectedBanker?.id || ""}
              onChange={(e) => {
                const banker = bankersInSelectedBank.find(b => b.id === e.target.value);
                if (banker) handleBankerSelect(banker);
              }}
              style={{
                background: "#0a1324",
                border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 10,
                padding: "9px 14px",
                fontSize: 13,
                color: "#f8fafc",
                minWidth: 220,
                outline: "none",
                cursor: "pointer",
              }}
            >
              <option value="">Select Underwriter</option>
              {bankersInSelectedBank.map(b => (
                <option key={b.id} value={b.id} style={{ background: "#0c1524" }}>
                  {b.name} {b.branch ? `(${b.branch})` : ""}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* ── Active Banker Banner ── */}
      {selectedBanker && (
        <div
          style={{
            background: "linear-gradient(90deg, rgba(14, 165, 233, 0.12) 0%, rgba(14, 165, 233, 0.04) 100%)",
            border: `1px solid ${bankColor}44`,
            borderRadius: 14,
            padding: "12px 18px",
            display: "flex",
            alignItems: "center",
            gap: 12,
            fontSize: 12,
            color: "#94a3b8",
            marginBottom: 24,
            flexWrap: "wrap",
          }}
        >
          <span style={{ color: bankColor, fontWeight: 800, fontSize: 13 }}>
            {selectedBank} — {selectedBanker.name}
          </span>
          {selectedBanker.branch && (
            <span>· Branch Location: <strong style={{ color: "#f8fafc" }}>{selectedBanker.branch}</strong></span>
          )}
          {selectedBanker.employee_id && (
            <span style={{ fontFamily: "'DM Mono', monospace" }}>· ID: {selectedBanker.employee_id}</span>
          )}
          <span
            style={{
              marginLeft: "auto",
              fontFamily: "'DM Mono', monospace",
              fontSize: 10,
              color: "#34d399",
              background: "rgba(16, 185, 129, 0.12)",
              padding: "3px 8px",
              borderRadius: 6,
              border: "1px solid rgba(16, 185, 129, 0.3)",
              fontWeight: 700,
            }}
          >
            SUPER ADMIN OVERSIGHT
          </span>
        </div>
      )}

      {loansLoading ? (
        <div style={{ padding: 40, display: "flex", alignItems: "center", justifyContent: "center", gap: 10, color: "#94a3b8" }}>
          <div className="spinner" />
          <span>Synchronizing banker queue...</span>
        </div>
      ) : (
        <>
          {/* ── KPIs ── */}
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 14, marginBottom: 24 }}>
            <KpiCard label="Total Routed"  val={kpis.total              || 0} color={bankColor} progress={100} />
            <KpiCard label="Submitted"     val={kpis.submitted_to_bank  || 0} color="#06b6d4" progress={Math.min(kpis.submitted_to_bank * 10, 100)} />
            <KpiCard label="Under Review"  val={kpis.under_review       || 0} color="#8b5cf6" progress={Math.min(kpis.under_review * 10, 100)} />
            <KpiCard label="Docs Needed"   val={kpis.documents_required || 0} color="#f97316" progress={Math.min(kpis.documents_required * 10, 100)} />
            <KpiCard label="Processing"    val={kpis.bank_processing    || 0} color="#c084fc" progress={Math.min(kpis.bank_processing * 10, 100)} />
            <KpiCard label="Approved"      val={kpis.bank_approved      || 0} color="#10b981" progress={Math.min(kpis.bank_approved * 10, 100)} />
            <KpiCard label="Rejected"      val={kpis.bank_rejected      || 0} color="#ef4444" progress={Math.min(kpis.bank_rejected * 10, 100)} />
          </div>

          {/* ── LOANS TABLE ── */}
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
                alignItems: "center",
                justifyContent: "space-between",
                padding: "18px 22px",
                borderBottom: "1px solid rgba(255, 255, 255, 0.08)",
                flexWrap: "wrap",
                gap: 12,
              }}
            >
              <div>
                <div style={{ fontSize: 16, fontWeight: 800, color: "#f8fafc" }}>
                  Underwriter File Queue — {selectedBanker?.name}
                </div>
                <div style={{ fontSize: 11, color: "#64748b", fontFamily: "'DM Mono', monospace", marginTop: 2 }}>
                  {selectedBanker?.name} · {selectedBank}
                </div>
              </div>
              <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder="Search customer, ID, PAN..."
                  style={{
                    background: "#0a1324",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 12,
                    color: "#f8fafc",
                    outline: "none",
                    width: 200,
                    fontFamily: "inherit",
                  }}
                />
                <select
                  value={filter}
                  onChange={e => setFilter(e.target.value)}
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
                  {BANK_STAGES.map(s => <option key={s.key} value={s.key} style={{ background: "#0c1524" }}>{s.label}</option>)}
                </select>
                <button
                  onClick={() => selectedBanker && loadLoansForBanker(selectedBanker.id)}
                  style={{
                    background: "#131e33",
                    border: "1px solid rgba(255, 255, 255, 0.1)",
                    borderRadius: 8,
                    padding: "8px 14px",
                    fontSize: 11,
                    color: "#cbd5e1",
                    cursor: "pointer",
                    fontFamily: "'DM Mono', monospace",
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <RefreshIcon size={12} color="#94a3b8" />
                  <span>Refresh</span>
                </button>
              </div>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
                    {["Loan ID", "Customer", "Contact", "PAN", "Facility Requested", "CIBIL", "Underwriting Stage", "Latest Remark", "Routed Date", "Documents", "Action"].map(h => (
                      <th
                        key={h}
                        style={{
                          padding: "12px 14px",
                          fontFamily: "'DM Mono', monospace",
                          fontSize: 10,
                          letterSpacing: 1.2,
                          textTransform: "uppercase",
                          color: "#94a3b8",
                          textAlign: "left",
                          whiteSpace: "nowrap",
                        }}
                      >
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {filteredLoans.length === 0 ? (
                    <tr>
                      <td colSpan={11} style={{ padding: 40, textAlign: "center", color: "#64748b" }}>
                        {loans.length === 0 ? "No active loans routed to this banker docket." : "No loans match current search filters."}
                      </td>
                    </tr>
                  ) : filteredLoans.map(l => {
                    const si = stageInfo(l.stage);
                    return (
                      <tr
                        key={l.id}
                        style={{
                          borderBottom: "1px solid rgba(255, 255, 255, 0.035)",
                          transition: "background 0.12s",
                        }}
                        onMouseEnter={e => e.currentTarget.style.background = "rgba(255, 255, 255, 0.035)"}
                        onMouseLeave={e => e.currentTarget.style.background = "transparent"}
                      >
                        <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#38bdf8", fontWeight: 700 }}>
                          {l.loan_id || "—"}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <strong
                            style={{ cursor: "pointer", color: "#f8fafc", fontSize: 13 }}
                            onClick={() => openDrawer(l)}
                          >
                            {l.contact_name || "—"}
                          </strong>
                        </td>
                        <td style={{ padding: "12px 14px", color: "#94a3b8", fontSize: 11 }}>
                          <div>{l.contact_email || "—"}</div>
                          <div style={{ fontFamily: "'DM Mono', monospace", color: "#64748b" }}>{l.phone || "—"}</div>
                        </td>
                        <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontSize: 11 }}>
                          {l.pan_number || "—"}
                        </td>
                        <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontWeight: 700, color: "#f8fafc" }}>
                          {fmtAmount(l.loan_amount_requested)}
                        </td>
                        <td style={{ padding: "12px 14px", fontFamily: "'DM Mono', monospace", fontSize: 11, fontWeight: 700, color: (l.credit_score || 0) >= 700 ? "#34d399" : "#fbbf24" }}>
                          {l.credit_score || "—"}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <span
                            style={{
                              fontSize: 10,
                              padding: "3px 10px",
                              borderRadius: 999,
                              fontWeight: 700,
                              background: `${si.color}18`,
                              border: `1px solid ${si.color}44`,
                              color: si.color,
                              whiteSpace: "nowrap",
                              fontFamily: "'DM Mono', monospace",
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 5,
                            }}
                          >
                            <span style={{ width: 5, height: 5, borderRadius: "50%", background: si.color }} />
                            {si.label}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", fontSize: 11, color: "#94a3b8", maxWidth: 160 }}>
                          <span style={{ display: "block", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                            {l.last_comment || "—"}
                          </span>
                        </td>
                        <td style={{ padding: "12px 14px", color: "#64748b", fontSize: 11, whiteSpace: "nowrap", fontFamily: "'DM Mono', monospace" }}>
                          {fmtDate(l.created_at)}
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <button
                            onClick={() => viewDocuments(l.id)}
                            style={{
                              fontSize: 11,
                              padding: "5px 11px",
                              borderRadius: 8,
                              border: "1px solid rgba(14, 165, 233, 0.35)",
                              background: "rgba(14, 165, 233, 0.12)",
                              color: "#38bdf8",
                              cursor: "pointer",
                              fontWeight: 600,
                            }}
                          >
                            Docs
                          </button>
                        </td>
                        <td style={{ padding: "12px 14px" }}>
                          <button
                            onClick={() => openDrawer(l)}
                            style={{
                              fontSize: 11,
                              padding: "5px 12px",
                              borderRadius: 8,
                              border: "none",
                              background: `linear-gradient(135deg, ${bankColor}, #0284c7)`,
                              color: "#ffffff",
                              cursor: "pointer",
                              fontWeight: 700,
                              boxShadow: `0 2px 8px ${bankColor}44`,
                            }}
                          >
                            Update →
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            <div style={{ padding: "14px 22px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b", textAlign: "right", background: "#0a1324" }}>
              Showing {filteredLoans.length} of {loans.length} loans · Total Value: <span style={{ color: "#38bdf8" }}>₹{((kpis.total_amount_requested || 0) / 100000).toFixed(1)}L</span>
            </div>
          </div>
        </>
      )}

      {/* ── DOCS MODAL ── */}
      {showDocs && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(4, 8, 16, 0.8)", backdropFilter: "blur(8px)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 1200 }}>
          <div style={{ background: "linear-gradient(180deg, #10192d 0%, #0c1322 100%)", padding: 28, borderRadius: 18, width: "100%", maxWidth: 440, border: "1px solid rgba(255, 255, 255, 0.12)", boxShadow: "0 24px 64px rgba(0, 0, 0, 0.75)" }}>
            <h3 style={{ marginBottom: 14, fontSize: 18, fontWeight: 800, color: "#f8fafc" }}>
              Uploaded Verification Documents
            </h3>
            {docs.length === 0 ? (
              <div style={{ fontSize: 12, color: "#64748b", padding: "12px 0" }}>No documents uploaded yet</div>
            ) : docs.map(doc => (
              <div key={doc.id} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "10px 14px", background: "rgba(10, 16, 28, 0.6)", border: "1px solid rgba(255, 255, 255, 0.05)", borderRadius: 10, marginBottom: 8 }}>
                <span style={{ fontSize: 13, color: "#f1f5f9", fontWeight: 500 }}>{doc.filename}</span>
                <a href={`/api/documents/download/${doc.id}`} target="_blank" rel="noreferrer" style={{ color: "#38bdf8", fontSize: 12, fontWeight: 700, textDecoration: "none", fontFamily: "'DM Mono', monospace" }}>
                  Download ↗
                </a>
              </div>
            ))}
            <button onClick={() => setShowDocs(false)} style={{ marginTop: 16, width: "100%", padding: "10px 16px", borderRadius: 10, border: "1px solid rgba(255, 255, 255, 0.1)", background: "#131e33", color: "#f8fafc", fontWeight: 600, cursor: "pointer" }}>
              Close Viewer
            </button>
          </div>
        </div>
      )}

      {/* ── DRAWER ── */}
      {drawer && (
        <>
          <div onClick={() => setDrawer(null)} style={{ position: "fixed", inset: 0, background: "rgba(4, 8, 16, 0.7)", backdropFilter: "blur(4px)", zIndex: 149 }} />
          <div style={{ position: "fixed", top: 0, right: 0, width: 460, height: "100vh", background: "linear-gradient(180deg, #10192d 0%, #090e1a 100%)", borderLeft: "1px solid rgba(255, 255, 255, 0.1)", zIndex: 150, padding: "28px 26px", overflowY: "auto", boxShadow: "-12px 0 40px rgba(0, 0, 0, 0.7)", fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f8fafc", animation: "slideDrawer 0.25s cubic-bezier(0.16, 1, 0.3, 1)" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: bankColor, background: `${bankColor}18`, padding: "3px 8px", borderRadius: 6, border: `1px solid ${bankColor}33`, fontWeight: 700 }}>
                  Supervisory Underwriting
                </span>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 8 }}>{drawer.contact_name}</div>
                <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  {drawer.loan_id} · {drawer.bank_name}
                </div>
              </div>

              <button onClick={() => setDrawer(null)} style={{ background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 255, 255, 0.1)", borderRadius: 8, width: 32, height: 32, cursor: "pointer", color: "#94a3b8", fontSize: 16, display: "flex", alignItems: "center", justifyContent: "center" }}>✕</button>
            </div>

            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#94a3b8", marginBottom: 8, fontWeight: 700 }}>
              Credit Profile Details
            </div>
            <div style={{ background: "rgba(10, 16, 28, 0.8)", borderRadius: 12, padding: "14px 18px", marginBottom: 20, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
              {[
                ["Bank Desk",     drawer.bank_name                                                || "—"],
                ["Loan Amount",   fmtAmount(drawer.loan_amount_requested)],
                ["Approved Amt",  drawer.loan_amount_approved ? fmtAmount(drawer.loan_amount_approved) : "—"],
                ["CIBIL Score",   drawer.credit_score                                             || "—"],
                ["PAN Identifier",drawer.pan_number                                               || "—"],
                ["Email",         drawer.contact_email                                            || "—"],
                ["Phone",         drawer.phone                                                    || "—"],
                ["Current Stage", stageInfo(drawer.stage).label],
                ["Routed On",     fmtDate(drawer.created_at)],
                ["Last Updated",  fmtDate(drawer.state_updated_at)],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid rgba(255, 255, 255, 0.04)", fontSize: 12 }}>
                  <span style={{ color: "#64748b", fontFamily: "'DM Mono', monospace" }}>{k}</span>
                  <span style={{ fontWeight: 600, color: "#f8fafc" }}>{v}</span>
                </div>
              ))}
            </div>

            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#94a3b8", marginBottom: 10, fontWeight: 700 }}>
              Audit History Log
            </div>
            <div style={{ marginBottom: 20 }}>
              {parseComments(drawer.notes).length === 0 ? (
                <div style={{ fontSize: 12, color: "#64748b", fontStyle: "italic" }}>No comments logged yet</div>
              ) : parseComments(drawer.notes).map((c, i) => (
                <div key={i} style={{ background: "rgba(10, 16, 28, 0.6)", borderRadius: 10, padding: "10px 14px", marginBottom: 8, borderLeft: `3px solid ${bankColor}`, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
                  <div style={{ fontSize: 12, color: "#f1f5f9", marginBottom: 4 }}>{c.text}</div>
                  {c.date && <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b" }}>{c.date}</div>}
                </div>
              ))}
            </div>

            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#94a3b8", marginBottom: 10, fontWeight: 700 }}>
              Supervisory Stage Transition
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginBottom: 16 }}>
              {BANK_STAGES.map(s => (
                <button
                  key={s.key}
                  onClick={() => setStage(s.key)}
                  style={{
                    fontSize: 10, padding: "6px 12px", borderRadius: 8, cursor: "pointer",
                    border: `1px solid ${stage === s.key ? s.color : `${s.color}33`}`,
                    background: stage === s.key ? `${s.color}25` : "rgba(255, 255, 255, 0.03)",
                    color: s.color,
                    fontWeight: stage === s.key ? 700 : 500,
                    fontFamily: "'DM Mono', monospace",
                  }}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#94a3b8", marginBottom: 8, fontWeight: 700 }}>
              Supervisory Remark <span style={{ color: "#f87171" }}>* mandatory</span>
            </div>
            <textarea
              value={comment}
              onChange={e => setComment(e.target.value)}
              placeholder="State supervisory directive or underwriting instruction..."
              rows={4}
              style={{
                width: "100%", background: "#0a1324", border: "1px solid rgba(255, 255, 255, 0.12)",
                borderRadius: 10, padding: "12px 14px", fontSize: 13, color: "#f8fafc",
                fontFamily: "inherit", outline: "none", resize: "vertical", boxSizing: "border-box"
              }}
            />

            <button
              onClick={handleUpdate}
              disabled={saving}
              style={{
                width: "100%", marginTop: 16, padding: 13, borderRadius: 10, border: "none",
                background: saving ? "#131e33" : `linear-gradient(135deg, ${bankColor}, #0284c7)`,
                color: saving ? "#64748b" : "#fff", fontSize: 13, fontWeight: 700,
                cursor: saving ? "not-allowed" : "pointer",
                boxShadow: saving ? "none" : `0 4px 14px ${bankColor}44`,
              }}
            >
              {saving ? "Committing..." : "Commit Supervisory Decision →"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}
