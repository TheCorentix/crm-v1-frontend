// src/pages/CommunicationsBulkPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { MessageSquareIcon, PlusIcon, DownloadIcon, TrashIcon } from "../components/ui/Icons";
import {
  getCommunicationLogs,
  createCommunicationLog,
  deleteCommunicationLog,
  getCommunicationTemplates,
  createCommunicationTemplate,
  deleteCommunicationTemplate,
  importLeadsCsv,
  importContactsCsv,
  downloadLeadsExport,
  downloadContactsExport,
  downloadLeadsTemplate,
  downloadContactsTemplate,
} from "../api/communicationsBulkApi";
import { getLeads } from "../api/leadsApi";
import { getContacts } from "../api/contactsApi";
import { downloadBlob, fmtDateTime } from "../utils/formatters";

export default function CommunicationsBulkPage({ user, showToast }) {
  const [subTab, setSubTab] = useState("logs");
  const [logs, setLogs] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showLogModal, setShowLogModal] = useState(false);
  const [showTplModal, setShowTplModal] = useState(false);
  const [importResult, setImportResult] = useState(null);

  const [logForm, setLogForm] = useState({
    channel: "Call", direction: "Outbound", subject: "", body: "",
    duration_seconds: 120, status: "Completed", lead_id: "", contact_id: "",
  });
  const [tplForm, setTplForm] = useState({
    name: "", channel: "Email", subject: "", body: "", is_active: true,
  });

  const canAdmin = ["super_admin", "admin", "pre_sales_admin", "post_sales_admin"].includes(user?.role);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [lgRes, tpRes, ldRes, ctRes] = await Promise.all([
        getCommunicationLogs({ limit: 50 }).catch(() => ({ data: { items: [] } })),
        getCommunicationTemplates({ limit: 50 }).catch(() => ({ data: { items: [] } })),
        getLeads().catch(() => ({ data: [] })),
        getContacts().catch(() => ({ data: [] })),
      ]);
      setLogs(lgRes.data?.items || []);
      setTemplates(tpRes.data?.items || []);
      setLeads(Array.isArray(ldRes.data) ? ldRes.data : (ldRes.data?.results || []));
      setContacts(Array.isArray(ctRes.data) ? ctRes.data : (ctRes.data?.results || []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleCreateLog = async (e) => {
    e.preventDefault();
    try {
      await createCommunicationLog({
        channel: logForm.channel,
        direction: logForm.direction,
        subject: logForm.subject || null,
        body: logForm.body || null,
        duration_seconds: logForm.channel === "Call" ? Number(logForm.duration_seconds || 0) : null,
        status: logForm.status,
        lead_id: logForm.lead_id || null,
        contact_id: logForm.contact_id || null,
      });
      showToast?.("Communication logged", "#10b981");
      setShowLogModal(false);
      loadAll();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Select a Lead or Contact to log communication", "#ef4444");
    }
  };

  const handleCreateTpl = async (e) => {
    e.preventDefault();
    try {
      await createCommunicationTemplate(tplForm);
      showToast?.("Template created", "#10b981");
      setShowTplModal(false);
      setTplForm({ name: "", channel: "Email", subject: "", body: "", is_active: true });
      loadAll();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to create template", "#ef4444");
    }
  };

  const handleCsvUpload = async (kind, file) => {
    if (!file) return;
    try {
      const res = kind === "leads" ? await importLeadsCsv(file) : await importContactsCsv(file);
      setImportResult({ kind, ...res.data });
      showToast?.(`Imported ${res.data?.inserted || 0} ${kind}`, "#10b981");
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "CSV import failed", "#ef4444");
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 22 }}>
        <KpiCard icon={<MessageSquareIcon size={15} />} label="Communication Logs" val={logs.length} color="#0ea5e9" />
        <KpiCard icon={<MessageSquareIcon size={15} />} label="Templates" val={templates.length} color="#8b5cf6" />
        <KpiCard icon={<DownloadIcon size={15} />} label="Bulk CSV Engine" val="Ready" sub="Leads & Contacts import/export" color="#10b981" />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 8 }}>
          <button className={subTab === "logs" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("logs")}>Communication Logs</button>
          <button className={subTab === "templates" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("templates")}>Templates</button>
          <button className={subTab === "bulk" ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSubTab("bulk")}>Bulk CSV Import / Export</button>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {subTab === "logs" && (
            <button className="crm-button-primary" onClick={() => setShowLogModal(true)}><PlusIcon size={14} /> Log Call / Message</button>
          )}
          {subTab === "templates" && canAdmin && (
            <button className="crm-button-primary" onClick={() => setShowTplModal(true)}><PlusIcon size={14} /> New Template</button>
          )}
        </div>
      </div>

      {loading && subTab !== "bulk" ? (
        <div className="loader"><div className="spinner" /><span>Loading communications...</span></div>
      ) : subTab === "logs" ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Channel</th><th>Direction</th><th>Subject / Body</th><th>Status</th><th>Time</th><th>Actions</th></tr></thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr><td colSpan={6} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No communication logs yet.</td></tr>
                ) : (
                  logs.map((l) => (
                    <tr key={l.id}>
                      <td style={{ fontWeight: 700, color: "#38bdf8" }}>{l.channel}</td>
                      <td>{l.direction}</td>
                      <td>
                        <div style={{ fontWeight: 600, color: "#f8fafc" }}>{l.subject || "—"}</div>
                        <div style={{ fontSize: 11, color: "#94a3b8" }}>{l.body || ""}</div>
                      </td>
                      <td>{l.status}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#64748b" }}>{fmtDateTime(l.occurred_at || l.created_at)}</td>
                      <td>
                        {canAdmin && (
                          <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteCommunicationLog(l.id); loadAll(); }}>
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
      ) : subTab === "templates" ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 14 }}>
            {templates.length === 0 ? (
              <div style={{ color: "#64748b", fontSize: 13, padding: 20 }}>No templates created yet.</div>
            ) : (
              templates.map((t) => (
                <div key={t.id} style={{ padding: 16, borderRadius: 12, background: "rgba(10,19,36,0.85)", border: "1px solid rgba(255,255,255,0.07)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span style={{ fontWeight: 700, color: "#f8fafc" }}>{t.name}</span>
                    <span style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#38bdf8" }}>{t.channel}</span>
                  </div>
                  {t.subject && <div style={{ fontSize: 12, color: "#cbd5e1", marginTop: 6 }}>Subject: {t.subject}</div>}
                  <div style={{ fontSize: 12, color: "#94a3b8", marginTop: 6, whiteSpace: "pre-wrap" }}>{t.body}</div>
                  {canAdmin && (
                    <div style={{ marginTop: 10, textAlign: "right" }}>
                      <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171", fontSize: 11 }} onClick={async () => { await deleteCommunicationTemplate(t.id); loadAll(); }}>
                        Delete
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 18 }}>
          <div className="crm-card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>Leads Bulk CSV</h3>
            <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 14 }}>Download CSV template, export current leads, or upload CSV rows (max 5 MB).</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <button className="crm-button-secondary" onClick={async () => downloadBlob((await downloadLeadsTemplate()).data, "leads_template.csv")}>
                <DownloadIcon size={14} /> Template
              </button>
              <button className="crm-button-secondary" onClick={async () => downloadBlob((await downloadLeadsExport()).data, "leads_export.csv")}>
                <DownloadIcon size={14} /> Export Leads CSV
              </button>
            </div>
            <label className="crm-button-primary" style={{ cursor: "pointer" }}>
              Upload Leads CSV
              <input type="file" accept=".csv" style={{ display: "none" }} onChange={(e) => handleCsvUpload("leads", e.target.files?.[0])} />
            </label>
          </div>

          <div className="crm-card" style={{ padding: 22 }}>
            <h3 style={{ fontSize: 16, fontWeight: 800, marginBottom: 6 }}>Contacts Bulk CSV</h3>
            <p style={{ fontSize: 12, color: "#94a3b8", marginBottom: 14 }}>Download CSV template, export current contacts, or upload CSV rows (max 5 MB).</p>
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 14 }}>
              <button className="crm-button-secondary" onClick={async () => downloadBlob((await downloadContactsTemplate()).data, "contacts_template.csv")}>
                <DownloadIcon size={14} /> Template
              </button>
              <button className="crm-button-secondary" onClick={async () => downloadBlob((await downloadContactsExport()).data, "contacts_export.csv")}>
                <DownloadIcon size={14} /> Export Contacts CSV
              </button>
            </div>
            <label className="crm-button-primary" style={{ cursor: "pointer" }}>
              Upload Contacts CSV
              <input type="file" accept=".csv" style={{ display: "none" }} onChange={(e) => handleCsvUpload("contacts", e.target.files?.[0])} />
            </label>
          </div>

          {importResult && (
            <div className="crm-card" style={{ padding: 20, gridColumn: "1 / -1" }}>
              <div style={{ fontWeight: 700, marginBottom: 6 }}>Last Import Result ({importResult.kind})</div>
              <div style={{ fontSize: 13, color: "#34d399" }}>Inserted: {importResult.inserted} · Skipped: {importResult.skipped}</div>
              {(importResult.errors || []).length > 0 && (
                <div style={{ marginTop: 8, fontSize: 12, color: "#f87171" }}>
                  {importResult.errors.map((err, i) => <div key={i}>Row {err.row}: {err.error}</div>)}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {showLogModal && (
        <Modal onClose={() => setShowLogModal(false)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Log Communication</h3>
          <form onSubmit={handleCreateLog} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              <select className="crm-input" value={logForm.channel} onChange={(e) => setLogForm({ ...logForm, channel: e.target.value })}>
                {["Call", "Email", "WhatsApp", "SMS", "In-Person", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select className="crm-input" value={logForm.direction} onChange={(e) => setLogForm({ ...logForm, direction: e.target.value })}>
                <option value="Outbound">Outbound</option>
                <option value="Inbound">Inbound</option>
              </select>
            </div>
            <select className="crm-input" value={logForm.lead_id} onChange={(e) => setLogForm({ ...logForm, lead_id: e.target.value })}>
              <option value="">Select Lead (or Contact below)</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="crm-input" value={logForm.contact_id} onChange={(e) => setLogForm({ ...logForm, contact_id: e.target.value })}>
              <option value="">Select Contact</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <input className="crm-input" placeholder="Subject" value={logForm.subject} onChange={(e) => setLogForm({ ...logForm, subject: e.target.value })} />
            <textarea className="crm-input" rows={3} placeholder="Notes / Message Body" value={logForm.body} onChange={(e) => setLogForm({ ...logForm, body: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowLogModal(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Log</button>
            </div>
          </form>
        </Modal>
      )}

      {showTplModal && (
        <Modal onClose={() => setShowTplModal(false)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Create Template</h3>
          <form onSubmit={handleCreateTpl} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Template Name *" value={tplForm.name} onChange={(e) => setTplForm({ ...tplForm, name: e.target.value })} />
            <select className="crm-input" value={tplForm.channel} onChange={(e) => setTplForm({ ...tplForm, channel: e.target.value })}>
              {["Email", "WhatsApp", "SMS", "Call", "Other"].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            <input className="crm-input" placeholder="Subject" value={tplForm.subject} onChange={(e) => setTplForm({ ...tplForm, subject: e.target.value })} />
            <textarea className="crm-input" required rows={4} placeholder="Message Body *" value={tplForm.body} onChange={(e) => setTplForm({ ...tplForm, body: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowTplModal(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Template</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
