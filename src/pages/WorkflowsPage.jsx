// src/pages/WorkflowsPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { ZapIcon, PlusIcon, TrashIcon } from "../components/ui/Icons";
import {
  getWorkflows,
  createWorkflow,
  toggleWorkflow,
  deleteWorkflow,
  executeWorkflow,
  getWorkflowExecutions,
  retryWorkflowExecution,
} from "../api/enterpriseApi";
import { getLeads } from "../api/leadsApi";
import { fmtDateTime } from "../utils/formatters";

const TRIGGERS = [
  "lead_created",
  "lead_stage_changed",
  "opportunity_created",
  "opportunity_stage_changed",
  "opportunity_won",
  "opportunity_lost",
  "task_created",
  "task_due_approaching",
  "follow_up_completed",
  "customer_created",
  "customer_inactive",
];

const ACTIONS = [
  { value: "create_task", label: "Create Task" },
  { value: "create_follow_up", label: "Create Follow-up" },
  { value: "send_notification", label: "Send Notification" },
  { value: "send_email", label: "Send Email (SMTP)" },
  { value: "create_activity", label: "Create Activity Log" },
  { value: "update_field", label: "Update Permitted Field" },
];

export default function WorkflowsPage({ showToast }) {
  const [workflows, setWorkflows] = useState([]);
  const [leads, setLeads] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [execWorkflow, setExecWorkflow] = useState(null);
  const [executions, setExecutions] = useState([]);
  const [testLeadId, setTestLeadId] = useState("");

  const [form, setForm] = useState({
    name: "",
    description: "",
    trigger_type: "lead_created",
    cond_field: "",
    cond_op: "eq",
    cond_val: "",
    action_type: "create_task",
    action_title: "Follow up on automated workflow",
    run_once_per_entity: true,
    max_retries: 2,
  });

  const loadData = async () => {
    try {
      setLoading(true);
      const [wRes, lRes] = await Promise.all([
        getWorkflows({ limit: 50 }).catch(() => ({ data: { items: [] } })),
        getLeads().catch(() => ({ data: [] })),
      ]);
      setWorkflows(wRes.data?.items || []);
      const ldList = Array.isArray(lRes.data) ? lRes.data : (lRes.data?.results || []);
      setLeads(ldList);
      if (ldList[0] && !testLeadId) setTestLeadId(ldList[0].id);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreate = async (e) => {
    e.preventDefault();
    try {
      const conditions = form.cond_field
        ? [{ field: form.cond_field, operator: form.cond_op, value: isNaN(Number(form.cond_val)) || form.cond_val === "" ? form.cond_val : Number(form.cond_val) }]
        : [];
      const cfg = form.action_type === "create_activity"
        ? { description: form.action_title }
        : { title: form.action_title, message: form.action_title, subject: form.action_title };

      await createWorkflow({
        name: form.name,
        description: form.description || null,
        trigger_type: form.trigger_type,
        conditions,
        actions: [{ type: form.action_type, config: cfg }],
        is_active: true,
        run_once_per_entity: form.run_once_per_entity,
        max_retries: Number(form.max_retries),
      });
      showToast?.("Workflow rule created", "#10b981");
      setShowCreate(false);
      loadData();
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Failed to create workflow", "#ef4444");
    }
  };

  const openExecutions = async (wf) => {
    setExecWorkflow(wf);
    try {
      const res = await getWorkflowExecutions(wf.id, { limit: 30 });
      setExecutions(res.data?.items || []);
    } catch {
      setExecutions([]);
    }
  };

  const handleManualExecute = async (wf) => {
    if (!testLeadId) {
      showToast?.("No lead available to test execute", "#f59e0b");
      return;
    }
    try {
      const res = await executeWorkflow(wf.id, { entity_type: "lead", entity_id: testLeadId });
      showToast?.(`Workflow executed: ${res.data?.status}`, res.data?.status === "failed" ? "#ef4444" : "#10b981");
      openExecutions(wf);
    } catch (err) {
      showToast?.(err?.response?.data?.detail || "Execution failed", "#ef4444");
    }
  };

  const activeCount = workflows.filter((w) => w.is_active).length;

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 22 }}>
        <KpiCard icon={<ZapIcon size={15} />} label="Total Workflows" val={workflows.length} color="#0ea5e9" />
        <KpiCard icon={<ZapIcon size={15} />} label="Active Rules" val={activeCount} color="#10b981" />
        <KpiCard icon={<ZapIcon size={15} />} label="Paused Rules" val={workflows.length - activeCount} color="#64748b" />
      </div>

      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 12 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <span style={{ fontSize: 12, color: "#94a3b8" }}>Test target lead:</span>
          <select className="crm-input" value={testLeadId} onChange={(e) => setTestLeadId(e.target.value)} style={{ fontSize: 12 }}>
            {leads.map((l) => <option key={l.id} value={l.id}>{l.loan_id || l.name} — {l.name}</option>)}
          </select>
        </div>
        <button className="crm-button-primary" onClick={() => setShowCreate(true)}>
          <PlusIcon size={14} /> New Workflow Rule
        </button>
      </div>

      {loading ? (
        <div className="loader"><div className="spinner" /><span>Loading workflows...</span></div>
      ) : (
        <div className="crm-card" style={{ padding: 20 }}>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Workflow</th><th>Trigger</th><th>Conditions / Actions</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {workflows.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No automation workflows configured yet.</td></tr>
                ) : (
                  workflows.map((w) => (
                    <tr key={w.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: "#f8fafc" }}>{w.name}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>{w.description || "—"}</div>
                      </td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: "#38bdf8" }}>{w.trigger_type}</td>
                      <td style={{ fontSize: 12 }}>{(w.conditions || []).length} cond · {(w.actions || []).map((a) => a.type).join(", ")}</td>
                      <td>
                        <button
                          className="crm-button-secondary"
                          style={{ padding: "3px 10px", fontSize: 11, color: w.is_active ? "#34d399" : "#94a3b8" }}
                          onClick={async () => { await toggleWorkflow(w.id); loadData(); }}
                        >
                          {w.is_active ? "Active" : "Paused"}
                        </button>
                      </td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          <button className="crm-button-secondary" style={{ padding: "4px 9px", fontSize: 11 }} onClick={() => handleManualExecute(w)}>Run Test</button>
                          <button className="crm-button-secondary" style={{ padding: "4px 9px", fontSize: 11 }} onClick={() => openExecutions(w)}>Logs</button>
                          <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteWorkflow(w.id); loadData(); }}>
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {showCreate && (
        <Modal onClose={() => setShowCreate(false)} maxWidth={540}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Create Automation Workflow</h3>
          <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Workflow Name *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <input className="crm-input" placeholder="Description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label style={{ fontSize: 11, color: "#94a3b8" }}>Trigger Event</label>
            <select className="crm-input" value={form.trigger_type} onChange={(e) => setForm({ ...form, trigger_type: e.target.value })}>
              {TRIGGERS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
            <label style={{ fontSize: 11, color: "#94a3b8" }}>Optional Condition</label>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 110px 1fr", gap: 8 }}>
              <input className="crm-input" placeholder="Field (e.g. amount)" value={form.cond_field} onChange={(e) => setForm({ ...form, cond_field: e.target.value })} />
              <select className="crm-input" value={form.cond_op} onChange={(e) => setForm({ ...form, cond_op: e.target.value })}>
                {["eq", "neq", "gt", "gte", "lt", "lte", "contains"].map((op) => <option key={op} value={op}>{op}</option>)}
              </select>
              <input className="crm-input" placeholder="Value (e.g. 500000)" value={form.cond_val} onChange={(e) => setForm({ ...form, cond_val: e.target.value })} />
            </div>
            <label style={{ fontSize: 11, color: "#94a3b8" }}>Action</label>
            <select className="crm-input" value={form.action_type} onChange={(e) => setForm({ ...form, action_type: e.target.value })}>
              {ACTIONS.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
            </select>
            <input className="crm-input" required placeholder="Action Title / Message" value={form.action_title} onChange={(e) => setForm({ ...form, action_title: e.target.value })} />
            <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 12 }}>
              <input type="checkbox" checked={form.run_once_per_entity} onChange={(e) => setForm({ ...form, run_once_per_entity: e.target.checked })} />
              <span>Run only once per entity (prevent duplicate triggers)</span>
            </label>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Workflow</button>
            </div>
          </form>
        </Modal>
      )}

      {execWorkflow && (
        <Modal onClose={() => setExecWorkflow(null)} maxWidth={640}>
          <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Execution Logs — {execWorkflow.name}</h3>
          <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14, maxHeight: 380, overflowY: "auto" }}>
            {executions.length === 0 ? (
              <div style={{ color: "#64748b", fontSize: 12, padding: 18 }}>No executions recorded yet.</div>
            ) : (
              executions.map((ex) => (
                <div key={ex.id} style={{ padding: "10px 12px", borderRadius: 10, background: "rgba(10,19,36,0.8)", border: "1px solid rgba(255,255,255,0.06)", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10 }}>
                  <div>
                    <div style={{ fontSize: 12, fontWeight: 700, color: ex.status === "completed" ? "#34d399" : ex.status === "failed" ? "#f87171" : "#fbbf24" }}>
                      {ex.status.toUpperCase()} (attempt {ex.attempt})
                    </div>
                    <div style={{ fontSize: 11, color: "#94a3b8" }}>{ex.entity_type} · {String(ex.entity_id).slice(0, 8)}… {ex.error_message ? `— ${ex.error_message}` : ""}</div>
                    <div style={{ fontFamily: "'DM Mono', monospace", fontSize: 10, color: "#64748b" }}>{fmtDateTime(ex.triggered_at)}</div>
                  </div>
                  {ex.status === "failed" && (
                    <button className="crm-button-secondary" style={{ fontSize: 11, padding: "4px 10px" }} onClick={async () => { await retryWorkflowExecution(ex.id); openExecutions(execWorkflow); }}>
                      Retry
                    </button>
                  )}
                </div>
              ))
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}
