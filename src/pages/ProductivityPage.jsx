// src/pages/ProductivityPage.jsx
import { useEffect, useState } from "react";
import KpiCard from "../components/ui/KpiCard";
import Modal from "../components/ui/Modal";
import { CheckSquareIcon, CalendarIcon, PlusIcon, TrashIcon } from "../components/ui/Icons";
import {
  getTasks, getMyTasks, getUpcomingTasks, getOverdueTasks, createTask, updateTask, deleteTask,
  getFollowUps, getMyFollowUps, getUpcomingFollowUps, getMissedFollowUps, createFollowUp, completeFollowUp, deleteFollowUp,
  getMeetings, getUpcomingMeetings, createMeeting, updateMeeting, deleteMeeting,
} from "../api/productivityApi";
import { getLeads } from "../api/leadsApi";
import { getContacts } from "../api/contactsApi";
import { defaultLocalDateTime, fmtDateTime, formatApiError } from "../utils/formatters";

export default function ProductivityPage({ user, showToast }) {
  const [section, setSection] = useState("tasks");
  const [taskView, setTaskView] = useState("all");
  const [fuView, setFuView] = useState("all");
  const [meetView, setMeetView] = useState("all");

  const [tasks, setTasks] = useState([]);
  const [followUps, setFollowUps] = useState([]);
  const [meetings, setMeetings] = useState([]);
  const [leads, setLeads] = useState([]);
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);

  const [modalType, setModalType] = useState(null); // "task" | "fu" | "meeting"
  const [taskForm, setTaskForm] = useState({ title: "", description: "", priority: "Medium", due_date: defaultLocalDateTime(24), lead_id: "", contact_id: "" });
  const [fuForm, setFuForm] = useState({ title: "", method: "Call", scheduled_at: defaultLocalDateTime(2), lead_id: "", contact_id: "", notes: "" });
  const [meetForm, setMeetForm] = useState({ title: "", start_time: defaultLocalDateTime(1), end_time: defaultLocalDateTime(2), location: "", meeting_link: "", lead_id: "", contact_id: "", description: "" });

  const canDeleteAdmin = ["super_admin", "admin", "pre_sales_admin", "post_sales_admin"].includes(user?.role);

  const loadAll = async () => {
    try {
      setLoading(true);
      const taskReq = taskView === "my" ? getMyTasks() : taskView === "upcoming" ? getUpcomingTasks() : taskView === "overdue" ? getOverdueTasks() : getTasks();
      const fuReq = fuView === "my" ? getMyFollowUps() : fuView === "upcoming" ? getUpcomingFollowUps() : fuView === "missed" ? getMissedFollowUps() : getFollowUps();
      const meetReq = meetView === "upcoming" ? getUpcomingMeetings() : getMeetings();

      const [tRes, fRes, mRes, lRes, cRes] = await Promise.all([
        taskReq.catch(() => ({ data: { items: [] } })),
        fuReq.catch(() => ({ data: { items: [] } })),
        meetReq.catch(() => ({ data: { items: [] } })),
        getLeads().catch(() => ({ data: [] })),
        getContacts().catch(() => ({ data: [] })),
      ]);

      setTasks(tRes.data?.items || []);
      setFollowUps(fRes.data?.items || []);
      setMeetings(mRes.data?.items || []);
      setLeads(Array.isArray(lRes.data) ? lRes.data : (lRes.data?.results || []));
      setContacts(Array.isArray(cRes.data) ? cRes.data : (cRes.data?.results || []));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, [taskView, fuView, meetView]);

  const handleCreateTask = async (e) => {
    e.preventDefault();
    try {
      await createTask({
        title: taskForm.title,
        description: taskForm.description || null,
        priority: taskForm.priority,
        due_date: taskForm.due_date ? new Date(taskForm.due_date).toISOString() : null,
        lead_id: taskForm.lead_id || null,
        contact_id: taskForm.contact_id || null,
      });
      showToast?.("Task created", "#10b981");
      setModalType(null);
      setTaskForm({ title: "", description: "", priority: "Medium", due_date: "", lead_id: "", contact_id: "" });
      loadAll();
    } catch (err) {
      showToast?.(formatApiError(err, "Failed to create task"), "#ef4444");
    }
  };

  const handleCreateFu = async (e) => {
    e.preventDefault();
    if (!fuForm.lead_id && !fuForm.contact_id) {
      showToast?.("Please select a Lead or Contact for the follow-up", "#f59e0b");
      return;
    }
    try {
      await createFollowUp({
        title: fuForm.title,
        method: fuForm.method,
        scheduled_at: new Date(fuForm.scheduled_at).toISOString(),
        lead_id: fuForm.lead_id || null,
        contact_id: fuForm.contact_id || null,
        notes: fuForm.notes || null,
      });
      showToast?.("Follow-up scheduled", "#10b981");
      setModalType(null);
      setFuForm({ title: "", method: "Call", scheduled_at: defaultLocalDateTime(2), lead_id: "", contact_id: "", notes: "" });
      loadAll();
    } catch (err) {
      showToast?.(formatApiError(err, "Select a Lead or Contact & schedule time"), "#ef4444");
    }
  };

  const handleCreateMeeting = async (e) => {
    e.preventDefault();
    const startDt = new Date(meetForm.start_time);
    const endDt = new Date(meetForm.end_time);
    if (isNaN(startDt.getTime()) || isNaN(endDt.getTime())) {
      showToast?.("Please enter valid start and end times", "#f59e0b");
      return;
    }
    if (endDt <= startDt) {
      showToast?.("End time must be after Start time", "#f59e0b");
      return;
    }
    try {
      await createMeeting({
        title: meetForm.title.trim(),
        description: meetForm.description || null,
        start_time: startDt.toISOString(),
        end_time: endDt.toISOString(),
        location: meetForm.location || null,
        meeting_link: meetForm.meeting_link || null,
        lead_id: meetForm.lead_id || null,
        contact_id: meetForm.contact_id || null,
      });
      showToast?.("Meeting scheduled", "#10b981");
      setModalType(null);
      setMeetForm({ title: "", start_time: defaultLocalDateTime(1), end_time: defaultLocalDateTime(2), location: "", meeting_link: "", lead_id: "", contact_id: "", description: "" });
      loadAll();
    } catch (err) {
      showToast?.(formatApiError(err, "Failed to schedule meeting"), "#ef4444");
    }
  };

  return (
    <div style={{ animation: "fadeIn 0.2s ease" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))", gap: 14, marginBottom: 22 }}>
        <KpiCard icon={<CheckSquareIcon size={15} />} label="Tasks Loaded" val={tasks.length} sub={`${tasks.filter((t) => t.is_overdue).length} overdue`} color="#0ea5e9" />
        <KpiCard icon={<CalendarIcon size={15} />} label="Follow-ups" val={followUps.length} sub={`${followUps.filter((f) => f.status === "Completed").length} completed`} color="#f59e0b" />
        <KpiCard icon={<CalendarIcon size={15} />} label="Meetings" val={meetings.length} sub={`${meetings.filter((m) => m.status === "Scheduled").length} scheduled`} color="#8b5cf6" />
      </div>

      {/* Section Switcher + Add Button */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
        <div style={{ display: "flex", gap: 8 }}>
          {[
            ["tasks", "Tasks"],
            ["followups", "Follow-ups"],
            ["meetings", "Calendar & Meetings"],
          ].map(([k, label]) => (
            <button key={k} className={section === k ? "crm-button-primary" : "crm-button-secondary"} onClick={() => setSection(k)}>
              {label}
            </button>
          ))}
        </div>

        <div style={{ display: "flex", gap: 8 }}>
          <button className="crm-button-primary" onClick={() => setModalType(section === "followups" ? "fu" : section === "meetings" ? "meeting" : "task")}>
            <PlusIcon size={14} /> {section === "followups" ? "Schedule Follow-up" : section === "meetings" ? "Schedule Meeting" : "New Task"}
          </button>
        </div>
      </div>

      {loading ? (
        <div className="loader"><div className="spinner" /><span>Loading workspace...</span></div>
      ) : section === "tasks" ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            {[["all", "All Tasks"], ["my", "My Tasks"], ["upcoming", "Upcoming (7d)"], ["overdue", "Overdue"]].map(([k, lbl]) => (
              <button key={k} className={taskView === k ? "crm-button-primary" : "crm-button-secondary"} style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => setTaskView(k)}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead>
                <tr><th>Title</th><th>Priority</th><th>Status</th><th>Due Date</th><th>Actions</th></tr>
              </thead>
              <tbody>
                {tasks.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No tasks in this view.</td></tr>
                ) : (
                  tasks.map((t) => (
                    <tr key={t.id}>
                      <td>
                        <div style={{ fontWeight: 700, color: "#f8fafc" }}>{t.title}</div>
                        {t.description && <div style={{ fontSize: 11, color: "#64748b" }}>{t.description}</div>}
                      </td>
                      <td><span style={prioBadge(t.priority)}>{t.priority}</span></td>
                      <td>
                        <select
                          className="crm-input"
                          value={t.status}
                          onChange={async (e) => {
                            await updateTask(t.id, { status: e.target.value });
                            showToast?.("Task updated", "#10b981");
                            loadAll();
                          }}
                          style={{ padding: "4px 8px", fontSize: 11 }}
                        >
                          {["Pending", "In Progress", "Completed", "Cancelled"].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11, color: t.is_overdue ? "#f87171" : "#94a3b8" }}>
                        {fmtDateTime(t.due_date)} {t.is_overdue ? "(OVERDUE)" : ""}
                      </td>
                      <td>
                        {canDeleteAdmin && (
                          <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteTask(t.id); loadAll(); }}>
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
      ) : section === "followups" ? (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            {[["all", "All"], ["my", "My Follow-ups"], ["upcoming", "Upcoming"], ["missed", "Missed"]].map(([k, lbl]) => (
              <button key={k} className={fuView === k ? "crm-button-primary" : "crm-button-secondary"} style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => setFuView(k)}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Title</th><th>Method</th><th>Scheduled</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {followUps.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No follow-ups in this view.</td></tr>
                ) : (
                  followUps.map((f) => (
                    <tr key={f.id}>
                      <td style={{ fontWeight: 700, color: "#f8fafc" }}>{f.title}</td>
                      <td>{f.method}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{fmtDateTime(f.scheduled_at)}</td>
                      <td><span style={prioBadge(f.status === "Completed" ? "Low" : "High")}>{f.status}</span></td>
                      <td>
                        <div style={{ display: "flex", gap: 6 }}>
                          {f.status !== "Completed" && (
                            <button
                              className="crm-button-secondary"
                              style={{ padding: "4px 10px", fontSize: 11, color: "#34d399" }}
                              onClick={async () => {
                                await completeFollowUp(f.id, { outcome: "Completed from workspace" });
                                showToast?.("Follow-up completed", "#10b981");
                                loadAll();
                              }}
                            >
                              Complete
                            </button>
                          )}
                          {canDeleteAdmin && (
                            <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteFollowUp(f.id); loadAll(); }}>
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
      ) : (
        <div className="crm-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", gap: 8, marginBottom: 14 }}>
            {[["all", "All Meetings"], ["upcoming", "Upcoming"]].map(([k, lbl]) => (
              <button key={k} className={meetView === k ? "crm-button-primary" : "crm-button-secondary"} style={{ padding: "5px 12px", fontSize: 11 }} onClick={() => setMeetView(k)}>
                {lbl}
              </button>
            ))}
          </div>
          <div className="crm-table-container">
            <table className="crm-table">
              <thead><tr><th>Meeting</th><th>Start / End</th><th>Location / Link</th><th>Status</th><th>Actions</th></tr></thead>
              <tbody>
                {meetings.length === 0 ? (
                  <tr><td colSpan={5} style={{ textAlign: "center", padding: 30, color: "#64748b" }}>No meetings scheduled.</td></tr>
                ) : (
                  meetings.map((m) => (
                    <tr key={m.id}>
                      <td style={{ fontWeight: 700, color: "#f8fafc" }}>{m.title}</td>
                      <td style={{ fontFamily: "'DM Mono', monospace", fontSize: 11 }}>{fmtDateTime(m.start_time)} → {fmtDateTime(m.end_time)}</td>
                      <td style={{ fontSize: 12 }}>{m.meeting_link || m.location || "—"}</td>
                      <td>
                        <select
                          className="crm-input"
                          value={m.status}
                          onChange={async (e) => { await updateMeeting(m.id, { status: e.target.value }); loadAll(); }}
                          style={{ padding: "4px 8px", fontSize: 11 }}
                        >
                          {["Scheduled", "Completed", "Cancelled", "Rescheduled"].map((s) => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>
                        {canDeleteAdmin && (
                          <button className="crm-button-secondary" style={{ padding: "4px 8px", color: "#f87171" }} onClick={async () => { await deleteMeeting(m.id); loadAll(); }}>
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

      {modalType === "task" && (
        <Modal onClose={() => setModalType(null)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Create Task</h3>
          <form onSubmit={handleCreateTask} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Task Title *" value={taskForm.title} onChange={(e) => setTaskForm({ ...taskForm, title: e.target.value })} />
            <select className="crm-input" value={taskForm.priority} onChange={(e) => setTaskForm({ ...taskForm, priority: e.target.value })}>
              {["Low", "Medium", "High", "Urgent"].map((p) => <option key={p} value={p}>{p}</option>)}
            </select>
            <input className="crm-input" type="datetime-local" value={taskForm.due_date} onChange={(e) => setTaskForm({ ...taskForm, due_date: e.target.value })} />
            <select className="crm-input" value={taskForm.lead_id} onChange={(e) => setTaskForm({ ...taskForm, lead_id: e.target.value })}>
              <option value="">Link Lead (optional)</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.loan_id || l.name} — {l.name}</option>)}
            </select>
            <select className="crm-input" value={taskForm.contact_id} onChange={(e) => setTaskForm({ ...taskForm, contact_id: e.target.value })}>
              <option value="">Link Contact (optional)</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <textarea className="crm-input" rows={2} placeholder="Description" value={taskForm.description} onChange={(e) => setTaskForm({ ...taskForm, description: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Create Task</button>
            </div>
          </form>
        </Modal>
      )}

      {modalType === "fu" && (
        <Modal onClose={() => setModalType(null)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Schedule Follow-up</h3>
          <form onSubmit={handleCreateFu} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Title *" value={fuForm.title} onChange={(e) => setFuForm({ ...fuForm, title: e.target.value })} />
            <select className="crm-input" value={fuForm.method} onChange={(e) => setFuForm({ ...fuForm, method: e.target.value })}>
              {["Call", "Email", "WhatsApp", "Meeting", "Other"].map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <input className="crm-input" required type="datetime-local" value={fuForm.scheduled_at} onChange={(e) => setFuForm({ ...fuForm, scheduled_at: e.target.value })} />
            <select className="crm-input" value={fuForm.lead_id} onChange={(e) => setFuForm({ ...fuForm, lead_id: e.target.value })}>
              <option value="">Select Lead (or Contact below)</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="crm-input" value={fuForm.contact_id} onChange={(e) => setFuForm({ ...fuForm, contact_id: e.target.value })}>
              <option value="">Select Contact</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <textarea className="crm-input" rows={2} placeholder="Notes" value={fuForm.notes} onChange={(e) => setFuForm({ ...fuForm, notes: e.target.value })} />
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Schedule</button>
            </div>
          </form>
        </Modal>
      )}

      {modalType === "meeting" && (
        <Modal onClose={() => setModalType(null)}>
          <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 14 }}>Schedule Meeting</h3>
          <form onSubmit={handleCreateMeeting} style={{ display: "flex", flexDirection: "column", gap: 10 }}>
            <input className="crm-input" required placeholder="Meeting Title *" value={meetForm.title} onChange={(e) => setMeetForm({ ...meetForm, title: e.target.value })} />
            <label style={{ fontSize: 11, color: "#94a3b8" }}>Start Time *</label>
            <input className="crm-input" required type="datetime-local" value={meetForm.start_time} onChange={(e) => setMeetForm({ ...meetForm, start_time: e.target.value })} />
            <label style={{ fontSize: 11, color: "#94a3b8" }}>End Time *</label>
            <input className="crm-input" required type="datetime-local" value={meetForm.end_time} onChange={(e) => setMeetForm({ ...meetForm, end_time: e.target.value })} />
            <input className="crm-input" placeholder="Location" value={meetForm.location} onChange={(e) => setMeetForm({ ...meetForm, location: e.target.value })} />
            <input className="crm-input" placeholder="Meeting Link (Zoom / Meet URL)" value={meetForm.meeting_link} onChange={(e) => setMeetForm({ ...meetForm, meeting_link: e.target.value })} />
            <select className="crm-input" value={meetForm.lead_id} onChange={(e) => setMeetForm({ ...meetForm, lead_id: e.target.value })}>
              <option value="">Link Lead (optional)</option>
              {leads.map((l) => <option key={l.id} value={l.id}>{l.name}</option>)}
            </select>
            <select className="crm-input" value={meetForm.contact_id} onChange={(e) => setMeetForm({ ...meetForm, contact_id: e.target.value })}>
              <option value="">Link Contact (optional)</option>
              {contacts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 8 }}>
              <button type="button" className="crm-button-secondary" onClick={() => setModalType(null)}>Cancel</button>
              <button type="submit" className="crm-button-primary">Save Meeting</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}

function prioBadge(p) {
  const c = p === "Urgent" || p === "High" ? "#f43f5e" : p === "Medium" ? "#f59e0b" : "#10b981";
  return {
    fontFamily: "'DM Mono', monospace",
    fontSize: 10,
    fontWeight: 700,
    padding: "2px 8px",
    borderRadius: 999,
    background: `${c}20`,
    color: c,
    border: `1px solid ${c}44`,
  };
}
