// src/pages/PreSalesPage.jsx
import { useEffect, useMemo, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import StateBadge from "../components/ui/StateBadge";
import ChartCanvas from "../components/charts/ChartCanvas";
import { getPreSalesDashboard, getTrends } from "../api/dashboardApi";
import { getLeads } from "../api/leadsApi";
import { getContacts } from "../api/contactsApi";
import {
  updateContactState,
  updateLeadStage,
  checkContactEligibility,
  convertContactToLead,
} from "../api/conversionApi";
import { ROLE, stateStyle } from "../data/constants";
import { fmtAmount, fmtDate } from "../utils/formatters";
import { sendLoanForm, getLoanFormStatus } from "../api/loanformApi";
import LogToBankModal from "../components/LogToBankModal";
import AssignBankerModal from "../components/AssignBankerModal";
import { SearchIcon, FilterIcon, RefreshIcon, ArrowUpRightIcon } from "../components/ui/Icons";

// ─── Stage definitions ───────────────────────────────────────────────────────

const LEAD_STATES = [
  "new_lead",
  "opportunity_open",
  "opportunity_in_progress",
  "opportunity_submitted",
  "under_review",
  "documents_pending",
  "qualified",
  "not_qualified",
  "sent_to_bank",
  "logged_to_bank",
];

const CONTACT_STATES = [
  "new_contact",
  "attempted_contact",
  "contacted",
  "documents_pending",
  "not_interested",
  "converted",
];

const ALL_STATES = [...new Set([...LEAD_STATES, ...CONTACT_STATES])];

// ─── CRITICAL: maps frontend snake_case → backend Title Case ─────────────────
const API_STAGE_MAP = {
  new_lead:                "New Lead",
  opportunity_open:        "In Progress",
  opportunity_in_progress: "In Progress",
  opportunity_submitted:   "In Progress",
  under_review:            "Under Review",
  documents_pending:       "Documents Pending",
  qualified:               "Qualified",
  not_qualified:           "Not Qualified",
  sent_to_bank:            "Sent to Bank",
};

// ─── maps backend Title Case → frontend snake_case (for normalising responses) 
const STAGE_TO_SNAKE = {
  "New Lead":           "new_lead",
  "In Progress":        "opportunity_in_progress",
  "Under Review":       "under_review",
  "Documents Pending":  "documents_pending",
  "Qualified":          "qualified",
  "Not Qualified":      "not_qualified",
  "Sent to Bank":       "sent_to_bank",
  "Logged to Bank":     "logged_to_bank",
  logged_to_bank:       "logged_to_bank",
  new_lead:             "new_lead",
  opportunity_open:     "opportunity_open",
  opportunity_in_progress: "opportunity_in_progress",
  opportunity_submitted:   "opportunity_submitted",
  under_review:         "under_review",
  documents_pending:    "documents_pending",
  qualified:            "qualified",
  not_qualified:        "not_qualified",
  sent_to_bank:         "sent_to_bank",
};

const CONTACT_STATE_TO_SNAKE = {
  "New Contact":       "new_contact",
  "Attempted Contact": "attempted_contact",
  "Contacted":         "contacted",
  "Documents Pending": "documents_pending",
  "Not Interested":    "not_interested",
  "Converted":         "converted",
  new_contact:       "new_contact",
  attempted_contact: "attempted_contact",
  contacted:         "contacted",
  documents_pending: "documents_pending",
  not_interested:    "not_interested",
  converted:         "converted",
};

export default function PreSalesPage({ user, showToast }) {
  const [kpis, setKpis] = useState({
    total: 0, new_leads: 0, in_progress: 0, under_review: 0,
    docs_pending: 0, qualified: 0, not_qualified: 0, sent_to_bank: 0,
  });

  const [funnel,   setFunnel]   = useState([]);
  const [trends,   setTrends]   = useState([]);
  const [leads,    setLeads]    = useState([]);

  const [search,  setSearch]  = useState("");
  const [filter,  setFilter]  = useState("");
  const [drawer,  setDrawer]  = useState(null);

  const [convertModal,     setConvertModal]     = useState(null);
  const [converting,       setConverting]       = useState(false);
  const [checkingStatus,   setCheckingStatus]   = useState(false);
  const [loanFormCooldown, setLoanFormCooldown] = useState({});

  // Send to Bank modal state
  const [logBankLead,      setLogBankLead]      = useState(null);
  const [assignBankerLead, setAssignBankerLead] = useState(null);

  const [loading, setLoading] = useState(true);

  const role        = user?.role || "";
  const isAdmin     = ROLE.isPreFull(role);
  const isPreUser   = ROLE.isPreUser(role);
  const canSendBank = ROLE.canSendToBank(role);
  const showActions = isAdmin && !isPreUser;

  useEffect(() => { loadPageData(); }, []);

  const normalizeArray = (res) => {
    const data = res?.data;
    if (Array.isArray(data))          return data;
    if (Array.isArray(data?.results)) return data.results;
    if (Array.isArray(data?.items))   return data.items;
    return [];
  };

  const safeNum = (v) => Number(v || 0);

  const getErrorMessage = (err, fallback = "Something went wrong") => {
    const detail = err?.response?.data?.detail;
    if (typeof detail === "string") return detail;
    if (Array.isArray(detail)) {
      const first = detail[0];
      if (typeof first === "string") return first;
      if (first?.msg) {
        const field = Array.isArray(first.loc) ? first.loc[first.loc.length - 1] : "";
        return field ? `${field}: ${first.msg}` : first.msg;
      }
      return fallback;
    }
    if (detail?.msg) return detail.msg;
    if (typeof err?.message === "string") return err.message;
    return fallback;
  };

  const normalizeLeadRecord = (item) => {
    const stageRaw = item?.stage || item?.lead_stage || item?.current_stage || item?.status || "New Lead";
    return {
      id:                    item?.id,
      loan_id:               item?.loan_id || item?.id || "—",
      contact_name:          item?.name || item?.full_name || item?.contact_name || "—",
      contact_email:         item?.email || item?.contact_email || "—",
      phone:                 item?.phone || item?.mobile || "—",
      pan_number:            item?.pan_number || item?.pan || "",
      loan_amount_requested: item?.loan_amount_requested || item?.loan_amount || item?.amount || 0,
      credit_score:          item?.cibil_score || item?.credit_score || null,
      assigned_to_name:      item?.assigned_to_name || item?.assigned_to || "—",
      state:                 STAGE_TO_SNAKE[stageRaw] || String(stageRaw).toLowerCase().replace(/\s+/g, "_"),
      state_updated_at:      item?.updated_at || item?.created_at || null,
      converted_at:          item?.converted_at || null,
      is_lead:               true,
      raw:                   item,
    };
  };

  const normalizeContactRecord = (item) => {
    const stateRaw = item?.state || item?.contact_state || item?.status || "new_contact";
    return {
      id:                    item?.id,
      loan_id:               item?.contact_id || item?.ref || item?.id || "—",
      contact_name:          item?.name || item?.full_name || item?.contact_name || "—",
      contact_email:         item?.email || item?.contact_email || "—",
      phone:                 item?.phone || item?.mobile || "—",
      pan_number:            item?.pan_number || item?.pan || "",
      loan_amount_requested: item?.loan_amount_requested || item?.loan_amount || item?.amount || 0,
      credit_score:          item?.cibil_score || item?.credit_score || null,
      assigned_to_name:      item?.assigned_to_name || item?.assigned_to || "—",
      state:                 CONTACT_STATE_TO_SNAKE[stateRaw] || stateRaw,
      state_updated_at:      item?.updated_at || item?.created_at || null,
      converted_at:          item?.converted_at || null,
      is_lead:               false,
      raw:                   item,
    };
  };

  const loadPageData = async () => {
    try {
      setLoading(true);
      const [dashboardRes, trendsRes, leadsRes, contactsRes] = await Promise.allSettled([
        getPreSalesDashboard(),
        getTrends(),
        getLeads(),
        getContacts(),
      ]);

      const dashboardData = dashboardRes.status === "fulfilled" ? dashboardRes.value?.data || {} : {};
      const trendsData    = trendsRes.status  === "fulfilled" ? normalizeArray(trendsRes.value)  : [];
      const leadsData     = leadsRes.status   === "fulfilled" ? normalizeArray(leadsRes.value).map(normalizeLeadRecord)   : [];
      const contactsData  = contactsRes.status === "fulfilled"
        ? normalizeArray(contactsRes.value).map(normalizeContactRecord).filter((c) => c.state !== "converted")
        : [];

      const merged = [...leadsData, ...contactsData];
      setLeads(merged);
      setTrends(trendsData);

      setKpis({
        total:        safeNum(dashboardData?.total)        || merged.length,
        new_leads:    safeNum(dashboardData?.new_leads)    || merged.filter((x) => x.is_lead && x.state === "new_lead").length,
        in_progress:  safeNum(dashboardData?.in_progress)  || merged.filter((x) => x.is_lead && ["opportunity_open","opportunity_in_progress","opportunity_submitted"].includes(x.state)).length,
        under_review: safeNum(dashboardData?.under_review) || merged.filter((x) => x.is_lead && x.state === "under_review").length,
        docs_pending: safeNum(dashboardData?.docs_pending) || safeNum(dashboardData?.documents_pending) || merged.filter((x) => x.state === "documents_pending").length,
        qualified:    safeNum(dashboardData?.qualified)    || merged.filter((x) => x.is_lead && x.state === "qualified").length,
        not_qualified:safeNum(dashboardData?.not_qualified)|| merged.filter((x) => x.is_lead && x.state === "not_qualified").length,
        sent_to_bank: safeNum(dashboardData?.sent_to_bank) || merged.filter((x) => x.is_lead && x.state === "sent_to_bank").length,
      });

      const backendFunnel = dashboardData?.funnel || {};
      setFunnel(
        Array.isArray(backendFunnel)
          ? backendFunnel
          : Object.entries(backendFunnel).map(([state, count]) => ({ state, count }))
      );
    } catch (err) {
      console.error("Pre-sales page load error:", err);
      showToast?.(getErrorMessage(err, "Failed to load Pre-Sales data"), "#dc2626");
    } finally {
      setLoading(false);
    }
  };

  const replaceRecord = (updatedRecord) => {
    setLeads((prev) =>
      prev.map((l) => l.loan_id === updatedRecord.loan_id ? { ...l, ...updatedRecord } : l)
    );
    setDrawer((prev) =>
      prev?.loan_id === updatedRecord.loan_id ? { ...prev, ...updatedRecord } : prev
    );
  };

  const applyStateChange = async (record, newState) => {
    if (record.is_lead) {
      const backendStage = API_STAGE_MAP[newState];
      if (!backendStage) {
        showToast?.(`Unknown stage: ${newState}`, "#dc2626");
        return;
      }
      await updateLeadStage(record.id, { stage: backendStage });
    } else {
      await updateContactState(record.id, { state: newState });
    }
  };

  const quickAction = async (loanId, newState) => {
    const record = leads.find((l) => l.loan_id === loanId);
    if (!record) return;

    if (newState === "sent_to_bank") {
      setLogBankLead(record);
      return;
    }

    try {
      await applyStateChange(record, newState);

      replaceRecord({ ...record, state: newState, state_updated_at: new Date().toISOString() });

      const labels = {
        qualified:         "Qualified",
        not_qualified:     "Not Qualified",
        documents_pending: "Docs Pending",
        sent_to_bank:      "Sent to Bank",
        converted:         "Converted to Lead",
        not_interested:    "Not Interested",
        under_review:      "Under Review",
      };
      showToast?.(`${record.contact_name} — ${labels[newState] || newState}`, "#10b981");
      setDrawer(null);
      await loadPageData();
    } catch (err) {
      console.error("Quick action error:", err);
      showToast?.(getErrorMessage(err, "Failed to update state"), "#dc2626");
    }
  };

  const handleDrawerStateChange = async (record, newState) => {
    if (record.is_lead && newState === "sent_to_bank") {
      setLogBankLead(record);
      return;
    }
    try {
      await applyStateChange(record, newState);
      const updated = { ...record, state: newState, state_updated_at: new Date().toISOString() };
      replaceRecord(updated);
      await loadPageData();
    } catch (err) {
      console.error("Drawer state change error:", err);
      showToast?.(getErrorMessage(err, "Failed to update state"), "#dc2626");
    }
  };

  const handleSendLoanForm = async (contact) => {
    try {
      await sendLoanForm(contact.id);
      setLoanFormCooldown((prev) => ({ ...prev, [contact.id]: Date.now() + 20 * 60 * 1000 }));
      showToast?.(`Digital Loan Form link dispatched to ${contact.contact_name}`, "#10b981");
    } catch (err) {
      console.error("Send loan form error:", err);
      showToast?.(getErrorMessage(err, "Failed to send loan form"), "#dc2626");
      throw err;
    }
  };

  const handleCheckLoanFormStatus = async () => {
    if (!convertModal) return;
    try {
      setCheckingStatus(true);
      const res = await getLoanFormStatus(convertModal.id);
      const submitted = res?.data?.submitted ?? res?.data?.is_submitted ?? res?.data?.status === "submitted";
      showToast?.(submitted ? "Loan application submitted by customer" : "Application pending customer submission", submitted ? "#10b981" : "#f59e0b");
    } catch (err) {
      showToast?.(getErrorMessage(err, "Failed to check loan form status"), "#dc2626");
    } finally {
      setCheckingStatus(false);
    }
  };

  const handleConversionConfirm = async () => {
    if (!convertModal) return;
    try {
      setConverting(true);
      await checkContactEligibility(convertModal.id);
      await convertContactToLead(convertModal.id);
      const now = new Date().toISOString();
      replaceRecord({ ...convertModal, is_lead: true, state: "new_lead", converted_at: now, state_updated_at: now });
      showToast?.(`${convertModal.contact_name} converted to Active Lead`, "#10b981");
      setConverting(false);
      setConvertModal(null);
      setDrawer(null);
      await loadPageData();
    } catch (err) {
      console.error("Conversion error:", err);
      setConverting(false);
      showToast?.(getErrorMessage(err, "Conversion failed"), "#dc2626");
    }
  };

  const total        = kpis.total    || 0;
  const qualified    = kpis.qualified || 0;
  const convRate     = total ? Math.round((qualified / total) * 100) : 0;
  const dropOff      = total ? Math.round(((total - qualified) / total) * 100) : 0;
  const docsPending  = kpis.docs_pending || 0;
  const leadsCount   = leads.filter((l) => l.is_lead).length;
  const contactsCount= leads.filter((l) => !l.is_lead).length;

  const filtered = useMemo(() =>
    leads.filter(
      (l) =>
        (!filter || l.state === filter) &&
        (!search  || l.contact_name.toLowerCase().includes(search.toLowerCase()) ||
                     (l.pan_number || "").toLowerCase().includes(search.toLowerCase()))
    ),
    [leads, search, filter]
  );

  const FUNNEL_ORDER = [
    "new_lead",
    "opportunity_in_progress",
    "under_review",
    "documents_pending",
    "qualified",
    "sent_to_bank"
  ];

  const orderedFunnel = FUNNEL_ORDER
    .map(stage => {
      const item = funnel.find(f => f.state === stage);
      return {
        state: stage,
        count: item ? item.count : 0
      };
    })
    .filter(stage => stage.count > 0);

  const funnelDatasets = [{
    data: orderedFunnel.map((r) => Number(r.count || 0)),
    backgroundColor: [
      "rgba(99,102,241,0.2)","rgba(139,92,246,0.2)","rgba(6,182,212,0.2)",
      "rgba(14,165,233,0.2)","rgba(245,158,11,0.2)","rgba(16,185,129,0.2)",
      "rgba(239,68,68,0.2)","rgba(15,118,110,0.2)"
    ],
    borderColor:     [
      "#6366f1","#8b5cf6","#06b6d4",
      "#0ea5e9","#f59e0b","#10b981",
      "#ef4444","#0f766e"
    ],
    borderWidth: 2,
    borderRadius: 8,
  }];

  const trendDatasets = [{
    label: "Incoming Leads",
    data: trends.map((r) => Number(r.new_leads || 0)),
    borderColor: "#06b6d4",
    backgroundColor: "rgba(6, 182, 212, 0.12)",
    tension: 0.4,
    fill: true,
    borderWidth: 2,
  }];

  if (loading) {
    return (
      <div style={{ padding: 60, display: "flex", alignItems: "center", justifyContent: "center", gap: 12, color: "#94a3b8" }}>
        <div className="spinner" />
        <span>Loading Pre-Sales Production Pipeline...</span>
      </div>
    );
  }

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      {/* ── Role Notice Banners ── */}
      {isPreUser && (
        <Notice text="Pre-Sales Associate Mode — Read-only observation profile. State updates require Team Lead authorization." />
      )}
      {isAdmin && !ROLE.isAdmin(role) && (
        <Notice text="Pre-Sales Supervisor Mode — Full pre-sales management clearance. Banking dispatch requires Administrator sign-off." border="rgba(6, 182, 212, 0.3)" bg="rgba(6, 182, 212, 0.08)" />
      )}

      {/* ── KPI Row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 14, marginBottom: 24 }}>
        <KpiCard label="Pipeline Total"  val={total}                  color="#0ea5e9" progress={100} />
        <KpiCard label="New Leads"       val={kpis.new_leads || 0}    color="#6366f1" progress={Math.min(kpis.new_leads * 10, 100)} />
        <KpiCard label="In Progress"     val={kpis.in_progress || 0}  color="#06b6d4" progress={Math.min(kpis.in_progress * 10, 100)} />
        <KpiCard label="Under Review"    val={kpis.under_review || 0} color="#f59e0b" progress={Math.min(kpis.under_review * 10, 100)} />
        <KpiCard label="Docs Pending"    val={docsPending}            color="#f97316" progress={Math.min(docsPending * 10, 100)} />
        <KpiCard label="Qualified"       val={qualified}              color="#10b981" progress={Math.min(qualified * 10, 100)} />
        <KpiCard label="Not Qualified"   val={kpis.not_qualified || 0}color="#ef4444" progress={Math.min(kpis.not_qualified * 10, 100)} />
        <KpiCard label="Active Leads"    val={leadsCount}             color="#38bdf8" />
        <KpiCard label="Raw Contacts"    val={contactsCount}          color="#a855f7" />
      </div>

      {/* ── Conversion Rates Row ── */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16, marginBottom: 24 }}>
        {[
          { label: "Pipeline Qualification Rate", val: `${convRate}%`,  color: "#10b981", sub: "Ratio of intake successfully cleared", pct: convRate },
          { label: "Intake Drop-off Rate",        val: `${dropOff}%`,   color: "#f43f5e", sub: "Applicants declined or non-responsive", pct: dropOff },
        ].map((m) => (
          <div
            key={m.label}
            style={{
              background: "linear-gradient(180deg, rgba(16, 24, 43, 0.95) 0%, rgba(10, 16, 30, 0.98) 100%)",
              border: "1px solid rgba(255, 255, 255, 0.08)",
              borderRadius: 16,
              padding: "18px 22px",
              boxShadow: "0 8px 24px rgba(0, 0, 0, 0.25)",
            }}
          >
            <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#94a3b8", marginBottom: 6, fontWeight: 600 }}>
              {m.label}
            </div>
            <div style={{ fontSize: 28, fontWeight: 800, color: m.color, letterSpacing: -0.5, lineHeight: 1.1 }}>
              {m.val}
            </div>
            <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>{m.sub}</div>
            <div style={{ height: 5, borderRadius: 999, background: "rgba(255, 255, 255, 0.06)", marginTop: 12, overflow: "hidden" }}>
              <div style={{ height: "100%", borderRadius: 999, width: `${m.pct}%`, background: m.color, transition: "width 0.8s ease" }} />
            </div>
          </div>
        ))}
      </div>

      {/* ── Charts ── */}
      <div className="charts-row" style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 18, marginBottom: 24 }}>
        <ChartCard title="Stage Progression Funnel" sub="Drop-off analysis throughout qualification stages">
          <ChartCanvas
            id="preFunnel"
            type="bar"
            labels={orderedFunnel.map((r) => r.state.replace(/_/g, " "))}
            datasets={funnelDatasets}
          />
        </ChartCard>
        <ChartCard title="30-Day Lead Acquisition Velocity" sub="Daily incoming application traffic">
          <ChartCanvas
            id="preTrend"
            type="line"
            labels={trends.map((r) => r.date?.slice(5))}
            datasets={trendDatasets}
          />
        </ChartCard>
      </div>

      {/* ── Main Data Table ── */}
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
              Pre-Sales Lead & Contact Registry
            </div>
            <div style={{ fontSize: 11, color: "#64748b" }}>
              Consolidated applicant database with real-time stage progression
            </div>
          </div>
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <SearchInput value={search} onChange={setSearch} placeholder="Search name, PAN..." />
            <FilterSelect value={filter} onChange={setFilter} options={ALL_STATES} placeholder="All Pipeline States" />
          </div>
        </div>

        <div style={{ overflowX: "auto" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <TableHead cols={["Applicant", "Registry Type", "Contact", "PAN", "Pipeline Stage", "Facility Amount", "CIBIL", "Last Touch", "Action"]} />
            <tbody>
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={9} style={{ padding: 36, textAlign: "center", color: "#64748b" }}>
                    No applicant records found matching the active criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((l, i) => (
                  <tr
                    key={`${l.is_lead ? "lead" : "contact"}-${l.loan_id}`}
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
                      <span
                        style={{ cursor: "pointer", color: "#38bdf8", fontWeight: 700 }}
                        onClick={() => setDrawer(l)}
                      >
                        {l.contact_name}
                      </span>
                      <br />
                      <span style={mono9}>{l.loan_id}</span>
                    </td>
                    <td style={td}><TypeBadge isLead={l.is_lead} /></td>
                    <td style={{ ...td, color: "#94a3b8", fontSize: 12 }}>
                      <div>{l.contact_email}</div>
                      <div style={{ fontFamily: "'DM Mono', monospace", color: "#64748b" }}>{l.phone}</div>
                    </td>
                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontSize: 12 }}>
                      {l.pan_number || "—"}
                    </td>
                    <td style={td}><StateBadge state={l.state} /></td>
                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontWeight: 600 }}>
                      {fmtAmount(l.loan_amount_requested)}
                    </td>
                    <td style={{ ...td, fontFamily: "'DM Mono', monospace", fontWeight: 700, color: (l.credit_score || 0) >= 700 ? "#34d399" : (l.credit_score || 0) >= 650 ? "#fbbf24" : "#f87171" }}>
                      {l.credit_score || "—"}
                    </td>
                    <td style={{ ...td, color: "#64748b", fontSize: 12, fontFamily: "'DM Mono', monospace" }}>
                      {fmtDate(l.state_updated_at)}
                    </td>
                    <td style={td}>
                      <ActionBtn onClick={() => setDrawer(l)} color="#0ea5e9">
                        Review →
                      </ActionBtn>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        <div style={{ padding: "14px 22px", borderTop: "1px solid rgba(255, 255, 255, 0.06)", fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b", textAlign: "right", background: "#0a1324" }}>
          Showing {filtered.length} of {total} records · <span style={{ color: "#38bdf8" }}>{leadsCount} verified leads</span> · <span style={{ color: "#c084fc" }}>{contactsCount} intake contacts</span>
        </div>
      </div>

      {/* ── Convert to Lead Modal ── */}
      {convertModal && (
        <>
          <div
            onClick={() => !converting && setConvertModal(null)}
            style={{ position: "fixed", inset: 0, background: "rgba(4, 8, 16, 0.8)", backdropFilter: "blur(8px)", zIndex: 1100 }}
          />
          <div
            style={{
              position: "fixed", top: "50%", left: "50%", transform: "translate(-50%, -50%)",
              background: "linear-gradient(180deg, #10192d 0%, #0c1322 100%)",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: 20, padding: 32,
              zIndex: 1101, width: "100%", maxWidth: 440,
              boxShadow: "0 24px 64px rgba(0, 0, 0, 0.8)",
              fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f8fafc",
            }}
          >
            <div style={{ fontSize: 18, fontWeight: 800, marginBottom: 6, letterSpacing: -0.3 }}>
              Promote Contact to Active Lead
            </div>
            <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 20, lineHeight: 1.5 }}>
              This applicant will be officially enrolled in the pre-sales pipeline with verified lead identification.
            </div>
            <div style={{ background: "rgba(10, 16, 28, 0.8)", borderRadius: 12, padding: "14px 18px", marginBottom: 22, border: "1px solid rgba(255, 255, 255, 0.05)" }}>
              {[
                ["Applicant Name", convertModal.contact_name],
                ["Email Address",  convertModal.contact_email],
                ["Phone",          convertModal.phone || "—"],
                ["Current State",  convertModal.state.replace(/_/g, " ")],
                ["New Pipeline",   "Active Lead Desk"],
              ].map(([k, v]) => (
                <div key={k} style={{ display: "flex", justifyContent: "space-between", padding: "6px 0", borderBottom: "1px solid rgba(255, 255, 255, 0.04)", fontSize: 12 }}>
                  <span style={{ color: "#64748b", fontFamily: "'DM Mono', monospace" }}>{k}</span>
                  <span style={{ fontWeight: 600, color: "#f1f5f9" }}>{v}</span>
                </div>
              ))}
            </div>
            <div style={{ display: "flex", gap: 10 }}>
              <button
                onClick={() => setConvertModal(null)}
                disabled={converting}
                style={{ flex: 1, padding: "11px 16px", borderRadius: 10, border: "1px solid rgba(255, 255, 255, 0.1)", background: "transparent", color: "#94a3b8", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
              >
                Cancel
              </button>
              <button
                onClick={handleCheckLoanFormStatus}
                disabled={checkingStatus}
                style={{ flex: 1, padding: "11px 16px", borderRadius: 10, border: "1px solid rgba(14, 165, 233, 0.4)", background: "rgba(14, 165, 233, 0.15)", color: "#38bdf8", fontSize: 13, fontWeight: 600, cursor: "pointer" }}
              >
                {checkingStatus ? "Checking..." : "Form Status"}
              </button>
              <button
                onClick={handleConversionConfirm}
                disabled={converting}
                style={{ flex: 2, padding: "11px 18px", borderRadius: 10, border: "none", background: "linear-gradient(135deg, #10b981 0%, #059669 100%)", color: "#fff", fontSize: 13, fontWeight: 700, cursor: "pointer", boxShadow: "0 2px 10px rgba(16, 185, 129, 0.3)" }}
              >
                {converting ? "Converting..." : "Confirm Promotion →"}
              </button>
            </div>
          </div>
        </>
      )}

      {/* ── Slide-Out Drawer ── */}
      {drawer && (
        <>
          <div
            onClick={() => setDrawer(null)}
            style={{ position: "fixed", inset: 0, background: "rgba(4, 8, 16, 0.7)", backdropFilter: "blur(4px)", zIndex: 149 }}
          />
          <div
            style={{
              position: "fixed", top: 0, right: 0, width: 440, height: "100vh",
              background: "linear-gradient(180deg, #10192d 0%, #090e1a 100%)",
              borderLeft: "1px solid rgba(255, 255, 255, 0.1)",
              zIndex: 150, padding: "28px 26px", overflowY: "auto",
              boxShadow: "-12px 0 40px rgba(0, 0, 0, 0.7)",
              fontFamily: "'Plus Jakarta Sans', sans-serif", color: "#f8fafc",
              animation: "slideDrawer 0.25s cubic-bezier(0.16, 1, 0.3, 1)",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 16 }}>
              <div>
                <span
                  style={{
                    fontFamily: "'DM Mono', monospace",
                    fontSize: 10,
                    color: "#38bdf8",
                    background: "rgba(14, 165, 233, 0.15)",
                    padding: "3px 8px",
                    borderRadius: 6,
                    border: "1px solid rgba(14, 165, 233, 0.3)",
                    fontWeight: 700,
                  }}
                >
                  Applicant File
                </span>
                <div style={{ fontSize: 20, fontWeight: 800, marginTop: 8, letterSpacing: -0.4 }}>
                  {drawer.contact_name}
                </div>
                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                  {drawer.loan_id} · {drawer.contact_email}
                </div>
              </div>

              <button
                onClick={() => setDrawer(null)}
                style={{
                  background: "rgba(255, 255, 255, 0.05)",
                  border: "1px solid rgba(255, 255, 255, 0.1)",
                  borderRadius: 8,
                  width: 32,
                  height: 32,
                  cursor: "pointer",
                  color: "#94a3b8",
                  fontSize: 16,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                ✕
              </button>
            </div>

            <DrawerSection label="Current Stage">
              <StateBadge state={drawer.state} />
            </DrawerSection>

            <DrawerSection label="Underwriting Profile">
              {[
                ["Phone Contact",  drawer.phone || "—"],
                ["PAN Identifier", drawer.pan_number || "—"],
                ["Facility Desired", fmtAmount(drawer.loan_amount_requested)],
                ["Credit Rating",  drawer.credit_score || "—"],
                ["Case Officer",   drawer.assigned_to_name || "—"],
                ["File Touched",   fmtDate(drawer.state_updated_at)],
                ...(drawer.converted_at ? [["Enrolled In Pipeline", fmtDate(drawer.converted_at)]] : []),
              ].map(([k, v]) => (
                <div
                  key={k}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: "8px 0",
                    borderBottom: "1px solid rgba(255, 255, 255, 0.04)",
                  }}
                >
                  <span style={{ fontSize: 11, color: "#64748b", fontFamily: "'DM Mono', monospace" }}>{k}</span>
                  <span style={{ fontSize: 13, fontWeight: 600, color: "#f1f5f9" }}>{v}</span>
                </div>
              ))}
            </DrawerSection>

            {showActions ? (
              <>
                <DrawerSection label="Progress Pipeline State">
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                    {(drawer.is_lead ? LEAD_STATES : CONTACT_STATES).map((s) => {
                      const st = stateStyle[s] || { bg: "#1e293b", border: "#334155", text: "#94a3b8" };
                      const isCurrent = s === drawer.state;
                      return (
                        <button
                          key={s}
                          onClick={() => handleDrawerStateChange(drawer, s)}
                          style={{
                            fontSize: 11,
                            padding: "6px 12px",
                            borderRadius: 8,
                            border: `1px solid ${isCurrent ? "#0ea5e9" : st.border}`,
                            background: isCurrent ? "rgba(14, 165, 233, 0.2)" : st.bg,
                            color: isCurrent ? "#38bdf8" : st.text,
                            cursor: "pointer",
                            fontWeight: 600,
                            fontFamily: "'DM Mono', monospace",
                            boxShadow: isCurrent ? "0 0 10px rgba(14, 165, 233, 0.3)" : "none",
                          }}
                        >
                          {s.replace(/_/g, " ")}
                        </button>
                      );
                    })}
                  </div>
                </DrawerSection>

                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 24 }}>
                  {/* Lead quick actions */}
                  {drawer.is_lead && ["under_review","opportunity_submitted"].includes(drawer.state) && (
                    <>
                      <DrawerBtn onClick={() => quickAction(drawer.loan_id, "qualified")} bg="linear-gradient(135deg, #10b981, #059669)">
                        ✓ Clear & Mark Qualified
                      </DrawerBtn>
                      <DrawerBtn onClick={() => quickAction(drawer.loan_id, "not_qualified")} bg="linear-gradient(135deg, #ef4444, #dc2626)">
                        ✕ Mark Not Qualified
                      </DrawerBtn>
                      <DrawerBtn onClick={() => quickAction(drawer.loan_id, "documents_pending")} bg="rgba(249, 115, 22, 0.15)" color="#fb923c" border="1px solid rgba(249, 115, 22, 0.35)">
                        Flag Documents Required
                      </DrawerBtn>
                    </>
                  )}

                  {drawer.is_lead && drawer.state === "qualified" && canSendBank && (
                    <DrawerBtn onClick={() => { setDrawer(null); setLogBankLead(drawer); }} bg="linear-gradient(135deg, #0ea5e9, #0284c7)">
                      Log to Partner Bank Desk →
                    </DrawerBtn>
                  )}

                  {drawer.is_lead && drawer.state === "logged_to_bank" && canSendBank && (
                    <DrawerBtn
                      onClick={() => { setDrawer(null); setAssignBankerLead(drawer); }}
                      bg="linear-gradient(135deg, #f59e0b, #d97706)">
                      Assign Underwriter →
                    </DrawerBtn>
                  )}

                  {/* Contact quick actions */}
                  {!drawer.is_lead && drawer.state === "contacted" && (
                    <DrawerBtn onClick={() => quickAction(drawer.loan_id, "documents_pending")} bg="rgba(249, 115, 22, 0.15)" color="#fb923c" border="1px solid rgba(249, 115, 22, 0.35)">
                      Request Verification Documents
                    </DrawerBtn>
                  )}

                  {!drawer.is_lead && !["not_interested","converted"].includes(drawer.state) && (
                    <DrawerBtn onClick={() => quickAction(drawer.loan_id, "not_interested")} bg="rgba(239, 68, 68, 0.12)" color="#f87171" border="1px solid rgba(239, 68, 68, 0.3)">
                      Mark Not Interested
                    </DrawerBtn>
                  )}

                  {!drawer.is_lead && (
                    <DrawerBtn
                      onClick={async () => {
                        try {
                          await handleSendLoanForm(drawer);
                          setDrawer(null);
                          setConvertModal(drawer);
                        } catch (_) {}
                      }}
                      bg="linear-gradient(135deg, #10b981, #059669)"
                    >
                      Dispatch Digital Form & Promote to Lead →
                    </DrawerBtn>
                  )}
                </div>
              </>
            ) : (
              <Notice text="Inspection profile — your security role does not have authorization to transition applicant stages." />
            )}
          </div>
        </>
      )}

      {logBankLead && (
        <LogToBankModal
          lead={logBankLead}
          onClose={() => setLogBankLead(null)}
          onSuccess={(msg) => {
            showToast?.(msg, "#10b981");
            setLogBankLead(null);
            setDrawer(null);
            loadPageData();
          }}
        />
      )}

      {assignBankerLead && (
        <AssignBankerModal
          lead={assignBankerLead}
          onClose={() => setAssignBankerLead(null)}
          onSuccess={(msg) => {
            showToast?.(msg, "#10b981");
            setAssignBankerLead(null);
            setDrawer(null);
            loadPageData();
          }}
        />
      )}
    </div>
  );
}

// ─── Presentational helper components ───

function TypeBadge({ isLead }) {
  return (
    <span
      style={{
        fontSize: 10,
        padding: "3px 9px",
        borderRadius: 999,
        fontWeight: 700,
        fontFamily: "'DM Mono', monospace",
        letterSpacing: 0.5,
        background: isLead ? "rgba(14, 165, 233, 0.15)" : "rgba(168, 85, 247, 0.15)",
        border:     isLead ? "1px solid rgba(14, 165, 233, 0.35)" : "1px solid rgba(168, 85, 247, 0.35)",
        color:      isLead ? "#38bdf8" : "#c084fc",
      }}
    >
      {isLead ? "LEAD" : "CONTACT"}
    </span>
  );
}

function Notice({ text, border = "rgba(255, 255, 255, 0.08)", bg = "rgba(16, 24, 43, 0.6)" }) {
  return (
    <div
      style={{
        background: bg,
        border: `1px solid ${border}`,
        borderRadius: 12,
        padding: "12px 18px",
        fontSize: 12,
        color: "#94a3b8",
        marginBottom: 20,
      }}
    >
      {text}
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

function TableHead({ cols }) {
  return (
    <thead>
      <tr style={{ background: "#0a1324", borderBottom: "1px solid rgba(255, 255, 255, 0.08)" }}>
        {cols.map((h) => (
          <th
            key={h}
            style={{
              padding: "12px 16px",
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
  );
}

function SearchInput({ value, onChange, placeholder }) {
  return (
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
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
  );
}

function FilterSelect({ value, onChange, options, placeholder }) {
  return (
    <select
      value={value}
      onChange={(e) => onChange(e.target.value)}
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
      <option value="">{placeholder}</option>
      {options.map((o) => (
        <option key={o} value={o} style={{ background: "#0c1524" }}>
          {o.replace(/_/g, " ")}
        </option>
      ))}
    </select>
  );
}

function ActionBtn({ onClick, color, children }) {
  return (
    <button
      onClick={onClick}
      style={{
        fontSize: 11,
        padding: "5px 12px",
        borderRadius: 8,
        border: `1px solid ${color}55`,
        background: `${color}18`,
        color,
        cursor: "pointer",
        fontWeight: 600,
        whiteSpace: "nowrap",
        fontFamily: "inherit",
        transition: "all 0.15s ease",
      }}
    >
      {children}
    </button>
  );
}

function DrawerSection({ label, children }) {
  return (
    <div style={{ marginBottom: 20 }}>
      <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, letterSpacing: 1.2, textTransform: "uppercase", color: "#64748b", marginBottom: 8, fontWeight: 700 }}>
        {label}
      </div>
      {children}
    </div>
  );
}

function DrawerBtn({ onClick, bg, color = "#fff", border = "none", children }) {
  return (
    <button
      onClick={onClick}
      style={{
        width: "100%",
        padding: 12,
        borderRadius: 10,
        border,
        fontSize: 13,
        fontWeight: 700,
        cursor: "pointer",
        background: bg,
        color,
        fontFamily: "inherit",
        transition: "all 0.15s ease",
      }}
    >
      {children}
    </button>
  );
}

const td = { padding: "12px 16px" };
const mono9 = { fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b" };
