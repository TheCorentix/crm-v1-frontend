// src/pages/AccountsOpportunitiesPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { BriefcaseIcon, PlusIcon, TrashIcon, ZapIcon } from "../components/ui/Icons";
import {
  getAccounts,
  createAccount,
  deleteAccount,
  getOpportunities,
  createOpportunity,
  updateOpportunity,
  deleteOpportunity,
  getOpportunityPipelineSummary,
  getOpportunityStageHistory,
  getOpportunityAnalyticsForecast,
} from "../api/accountsOpportunitiesApi";
import { getContacts } from "../api/contactsApi";
import { fmtAmount, fmtDate, fmtDateTime } from "../utils/formatters";

const OPP_STAGES = [
  "Qualification",
  "Needs Analysis",
  "Proposal",
  "Negotiation",
  "Closed Won",
  "Closed Lost",
];

const STAGE_PROB = {
  "Qualification": 15,
  "Needs Analysis": 30,
  "Proposal": 55,
  "Negotiation": 80,
  "Closed Won": 100,
  "Closed Lost": 0,
};

export default function AccountsOpportunitiesPage({ user, showToast }) {
  const [subTab, setSubTab] = useState("opportunities");
  const [accounts, setAccounts] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [opps, setOpps] = useState([]);
  const [summary, setSummary] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [stageF, setStageF] = useState("");
  const [loading, setLoading] = useState(true);

  const [showAccModal, setShowAccModal] = useState(false);
  const [showOppModal, setShowOppModal] = useState(false);
  const [historyOpp, setHistoryOpp] = useState(null);
  const [stageHistory, setStageHistory] = useState([]);

  const [accForm, setAccForm] = useState({
    account_name: "", account_type: "Company", industry: "", email: "", phone: "", city: "", website: "",
  });
  const [oppForm, setOppForm] = useState({
    opportunity_name: "", account_id: "", contact_id: "", amount: "500000",
    stage: "Qualification", probability: 15, expected_close_date: "", opportunity_type: "New Business", lead_source: "Referral", description: "",
  });

  const canWriteAcc = ["super_admin", "admin", "pre_sales_admin"].includes(user?.role);
  const canDelete = ["super_admin", "admin"].includes(user?.role);

  const loadData = async () => {
    try {
      setLoading(true);
      const [aRes, oRes, sRes, cRes, fRes] = await Promise.all([
        getAccounts().catch(() => ({ data: [] })),
        getOpportunities({ stage: stageF || undefined, limit: 100 }).catch(() => ({ data: { items: [] } })),
        getOpportunityPipelineSummary().catch(() => ({ data: null })),
        getContacts().catch(() => ({ data: [] })),
        getOpportunityAnalyticsForecast(3).catch(() => ({ data: { forecast: [] } })),
      ]);
      const accList = Array.isArray(aRes.data) ? aRes.data : (aRes.data?.items || []);
      setAccounts(accList);
      setOpps(oRes.data?.items || []);
      setSummary(sRes.data);
      setContacts(Array.isArray(cRes.data) ? cRes.data : (cRes.data?.results || []));
      setForecast(fRes.data?.forecast || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [stageF]);

  const handleCreateAccount = async (e) => {
    e.preventDefault();
    try {
      const payload = { ...accForm };
      if (!payload.email) delete payload.email;
      await createAccount(payload);
      showToast?.("Account created", "#10b981");
      setShowAccModal(false);
      setAccForm({ account_name: "", account_type: "Company", industry: "", email: "", phone: "", city: "", website: "" });
      loadData();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to create account", "#ef4444");
    }
  };

  const handleCreateOpp = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...oppForm,
        amount: Number(oppForm.amount || 0),
        probability: Number(oppForm.probability || 0),
        contact_id: oppForm.contact_id || null,
        expected_close_date: oppForm.expected_close_date || null,
      };
      await createOpportunity(payload);
      showToast?.("Opportunity created", "#10b981");
      setShowOppModal(false);
      loadData();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to create opportunity", "#ef4444");
    }
  };

  const handleStageChange = async (opp, nextStage) => {
    try {
      await updateOpportunity(opp.id, { stage: nextStage, probability: STAGE_PROB[nextStage] ?? opp.probability });
      showToast?.(`Stage updated to ${nextStage}`, "#10b981");
      loadData();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Stage update failed", "#ef4444");
    }
  };

  const openHistory = async (opp) => {
    setHistoryOpp(opp);
    try {
      const res = await getOpportunityStageHistory(opp.id);
      setStageHistory(Array.isArray(res.data) ? res.data : []);
    } catch {
      setStageHistory([]);
    }
  };

  const totalPipeline = summary?.total_amount ?? opps.reduce((s, o) => s + Number(o.amount || 0), 0);
  const expectedRev = summary?.total_expected_revenue ?? opps.reduce((s, o) => s + Number(o.expected_revenue || 0), 0);

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 22 }}>
        <KpiCard icon={<BriefcaseIcon size={15} />} label="Opportunities" val={summary?.total_opportunities ?? opps.length} color="#0ea5e9" />
        <KpiCard icon={<ZapIcon size={15} />} label="Pipeline Value" val={fmtAmount(totalPipeline)} color="#8b5cf6" />
        <KpiCard icon={<ZapIcon size={15} />} label="Expected Revenue" val={fmtAmount(expectedRev)} sub="amount × probability / 100" color="#10b981" />
        <KpiCard icon={<BriefcaseIcon size={15} />} label="Accounts" val={accounts.length} color="#f59e0b" />
      </div>

      {/* Sub-navigation + Actions */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button
            className={subTab === "opportunities" ? "crm-button-primary" : "crm-button-secondary"}
            onClick={() => setSubTab("opportunities")}
          >
            Opportunities Pipeline
          </button>
          <button
            className={subTab === "accounts" ? "crm-button-primary" : "crm-button-secondary"}
            onClick={() => setSubTab("accounts")}
          >
            Accounts Directory ({accounts.length})
          </button>
        </div>

        <div style={{ display: "flex", gap: 10 }}>
          {canWriteAcc && (
            <button className="crm-button-secondary" onClick={() => setShowAccModal(true)}>
              <PlusIcon size={14} /> New Account
            </button>
          )}
          <button
            className="crm-button-primary"
            onClick={() => {
              if (accounts[0] && !oppForm.account_id) {
                setOppForm((f) => ({ ...f, account_id: accounts[0].id }));
              }
              setShowOppModal(true);
            }}
          >
            <PlusIcon size={14} /> New Opportunity
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loader"><div className="spinner" /><span>Loading pipeline...</span></div>
      ) : subTab === "opportunities" ? (
        <>
          <div className="crm-card" style={{ padding: 20, marginBottom: 18 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>Sales Deals</span>
              <select className="crm-input" value={stageF} onChange={(e) => setStageF(e.target.value)} style={{ fontSize: 12 }}>
                <option value="">All Stages</option>
                {OPP_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            <div className="crm-table-container">
              <table className="crm-table">
                <thead>
                  <tr>
                    <th>Deal</th>
                    <th>Stage</th>
                    <th>Amount</th>
                    <th>Prob</th>
                    <th>Expected Rev</th>
                    <th>Close Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {opps.length === 0 ? (
                    <tr><td colSpan={7} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No opportunities found. Create an Account first, then add an Opportunity.</td></tr>
                  ) : (
                    opps.map((o) => (
                      <tr key={o.id}>
                        <td style={{ fontWeight: 700, color: "#f8fafc" }}>{o.opportunity_name}</td>
                        <td>
                          <select
                            className="crm-input"
                            value={o.stage}
                            onChange={(e) => handleStageChange(o, e.target.value)}
                            style={{ padding: "4px 8px", fontSize: 11 }}
                          >
                            {OPP_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
                          </select>
                        </td>
                        <td style={{ fontFamily: "'DM Mono', monospace" }}>{fmtAmount(o.amount)}</td>
                        <td style={{ fontFamily: "'DM Mono', monospace", color: "#38bdf8" }}>{o.probability}%</td>
                        <td style={{ fontFamily: "'DM Mono', monospace", color: "#34d399" }}>{fmtAmount(o.expected_revenue)}</td>
                        <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{fmtDate(o.expected_close_date)}</td>
                        <td>
                          <div style={{ display: "flex", gap: 6 }}>
                            <button className="crm-button-secondary" style={{ padding: "4px 9px", fontSize: 11 }} onClick={() => openHistory(o)}>
                              History
                            </button>
                            {canDelete && (
                              <button
                                className="crm-button-secondary"
                                style={{ padding: "4px 8px", color: "#f87171" }}
                                onClick={async () => {
                                  await deleteOpportunity(o.id);
                                  showToast?.("Opportunity deleted", "#f59e0b");
                                  loadData();
                                }}
                              >
                                <TrashIcon size={13} />
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {forecast.length > 0 && (
            <div className="crm-card" style={{ padding: 20 }}>
              <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#94a3b8", textTransform: "uppercase", marginBottom: 12 }}>
                Weighted Sales Forecast
              </div>
              <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 12 }}>
                {forecast.map((f, idx) => (
                  <div key={idx} style={{ padding: 14, borderRadius: 10, background: "rgba(10,19,36,0.8)", border: "1px solid rgba(255,255,255,0.06)" }}>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#38bdf8" }}>{f.month || f.period}</div>
                    <div style={{ fontSize: 18, fontWeight: 800, color: "#34d399", marginTop: 4 }}>{fmtAmount(f.weighted_revenue ?? f.expected_revenue)}</div>
                    <div style={{ fontSize: 11, color: "#64748b" }}>{f.count ?? 0} deals</div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      ) : (
        <div className="crm-card" style={{ padding: 20 }}>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead>
                <tr>
                  <th>Account Name</th>
                  <th>Type</th>
                  <th>Industry</th>
                  <th>City</th>
                  <th>Email / Phone</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {accounts.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No accounts created yet.</td></tr>
                ) : (
                  accounts.map((a) => (
                    <tr key={a.id}>
                      <td style={{ fontWeight: 700, color: "#f8fafc" }}>{a.account_name}</td>
                      <td>{a.account_type}</td>
                      <td>{a.industry || "—"}</td>
                      <td>{a.city || "—"}</td>
                      <td style={{ fontSize: 12 }}>{a.email || a.phone || "—"}</td>
                      <td>
                        {canDelete && (
                          <button
                            className="crm-button-secondary"
                            style={{ padding: "4px 8px", color: "#f87171" }}
                            onClick={async () => {
                              try {
                                await deleteAccount(a.id);
                                showToast?.("Account deleted", "#f59e0b");
                                loadData();
                              } catch (err) {
                                showToast?.(err?.response?.data?.detail || "Cannot delete linked account", "#ef4444");
                              }
                            }}
                          >
                            <TrashIcon size={13} />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showAccModal && (
        <Modal onClose={() => setShowAccModal(false)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Create Account</h3>
          <form onSubmit={handleCreateAccount} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Account Name *" value={accForm.account_name} onChange={(e) => setAccForm({ ...accForm, account_name: e.target.value })} />
            <select className="crm-input" value={accForm.account_type} onChange={(e) => setAccForm({ ...accForm, account_type: e.target.value })}>
              <option value="Company">Company</option>
              <option value="Individual">Individual</option>
            </select>
            <input className="crm-input" placeholder="Industry (e.g. FinTech, Real Estate)" value={accForm.industry} onChange={(e) => setAccForm({ ...accForm, industry: e.target.value })} />
            <input className="crm-input" placeholder="City" value={accForm.city} onChange={(e) => setAccForm({ ...accForm, city: e.target.value })} />
            <input className="crm-input" type="email" placeholder="Email" value={accForm.email} onChange={(e) => setAccForm({ ...accForm, email: e.target.value })} />
            <input className="crm-input" placeholder="Phone" value={accForm.phone} onChange={(e) => setAccForm({ ...accForm, phone: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowAccModal(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Account</button>
            </div>
          </form>
        </Modal>
      )}

      {showOppModal && (
        <Modal onClose={() => setShowOppModal(false)} maxWidth={520}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Create Opportunity</h3>
          <form onSubmit={handleCreateOpp} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Opportunity Name *" value={oppForm.opportunity_name} onChange={(e) => setOppForm({ ...oppForm, opportunity_name: e.target.value })} />
            <select className="crm-input" required value={oppForm.account_id} onChange={(e) => setOppForm({ ...oppForm, account_id: e.target.value })}>
              <option value="">Select Account *</option>
              {accounts.map((a) => <option key={a.id} value={a.id}>{a.account_name}</option>)}
            </select>
            <select className="crm-input" value={oppForm.contact_id} onChange={(e) => setOppForm({ ...oppForm, contact_id: e.target.value })}>
              <option value="">Optional Contact</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <input className="crm-input" type="number" min="0" placeholder="Amount" value={oppForm.amount} onChange={(e) => setOppForm({ ...oppForm, amount: e.target.value })} />
              <input className="crm-input" type="number" min="0" max="100" placeholder="Probability %" value={oppForm.probability} onChange={(e) => setOppForm({ ...oppForm, probability: e.target.value })} />
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <select
                className="crm-input"
                value={oppForm.stage}
                onChange={(e) => setOppForm({ ...oppForm, stage: e.target.value, probability: STAGE_PROB[e.target.value] ?? oppForm.probability })}
              >
                {OPP_STAGES.map((s) => <option key={s} value={s}>{s}</option>)}
              </select>
              <input className="crm-input" type="date" value={oppForm.expected_close_date} onChange={(e) => setOppForm({ ...oppForm, expected_close_date: e.target.value })} />
            </div>
            <textarea className="crm-input" rows={2} placeholder="Description" value={oppForm.description} onChange={(e) => setOppForm({ ...oppForm, description: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowOppModal(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Create Deal</button>
            </div>
          </form>
        </Modal>
      )}

      {historyOpp && (
        <Modal onClose={() => setHistoryOpp(null)} maxWidth={540}>
          <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Stage History</h3>
          <div style={{ fontSize: 12, color: "#94a3b8", marginBottom: 14 }}>{historyOpp.opportunity_name}</div>
          {stageHistory.length === 0 ? (
            <div style={{ color: "#64748b", fontSize: 12, padding: 16 }}>No stage transitions recorded yet.</div>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
              {stageHistory.map((h) => (
                <div key={h.id} style={{ padding: "10px 12px", borderRadius: 10, background: "rgba(10,19,36,0.8)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between" }}>
                  <span style={{ fontSize: 12 }}>{h.from_stage || "Start"} → <strong style={{ color: "#38bdf8" }}>{h.to_stage}</strong></span>
                  <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b" }}>{fmtDateTime(h.changed_at)}</span>
                </div>
              ))}
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
