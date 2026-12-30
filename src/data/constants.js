// src/data/constants.js

export const CAN_SEE_PRE  = ["super_admin", "admin", "pre_sales_admin", "pre_sales_user"];
export const CAN_SEE_POST = ["super_admin", "admin", "post_sales_admin"];

export const ROLE = {
  isSuperAdmin:   r => r === "super_admin",
  isAdmin:        r => ["super_admin", "admin"].includes(r),
  isPreFull:      r => ["super_admin", "admin", "pre_sales_admin"].includes(r),
  isPreUser:      r => r === "pre_sales_user",
  isPostFull:     r => ["super_admin", "admin", "post_sales_admin"].includes(r),
  isBankAdmin:    r => r === "bank_admin",
  canSendToBank:  r => ["super_admin", "admin"].includes(r),
  canChangeState: r => ["super_admin", "admin", "pre_sales_admin", "post_sales_admin"].includes(r),
};

export const ROLE_LABELS = {
  super_admin:      "Super Admin",
  admin:            "Admin",
  pre_sales_admin:  "Pre-Sales Admin",
  pre_sales_user:   "Pre-Sales User",
  post_sales_admin: "Post-Sales Admin",
  bank_admin:       "Bank Admin",
};

export const roleConfig = {
  super_admin:      { label: "Super Admin",      color: "#f59e0b", bg: "rgba(245, 158, 11, 0.12)", border: "rgba(245, 158, 11, 0.35)" },
  admin:            { label: "Admin",            color: "#a855f7", bg: "rgba(168, 85, 247, 0.12)", border: "rgba(168, 85, 247, 0.35)" },
  pre_sales_admin:  { label: "Pre-Sales Admin",  color: "#06b6d4", bg: "rgba(6, 182, 212, 0.12)", border: "rgba(6, 182, 212, 0.35)" },
  pre_sales_user:   { label: "Pre-Sales User",   color: "#0284c7", bg: "rgba(2, 132, 199, 0.12)", border: "rgba(2, 132, 199, 0.35)" },
  post_sales_admin: { label: "Post-Sales Admin", color: "#10b981", bg: "rgba(16, 185, 129, 0.12)", border: "rgba(16, 185, 129, 0.35)" },
  bank_admin:       { label: "Bank Admin",       color: "#38bdf8", bg: "rgba(56, 189, 248, 0.12)", border: "rgba(56, 189, 248, 0.35)" },
};

export const stateStyle = {
  new_lead:                { bg: "rgba(99, 102, 241, 0.14)", border: "rgba(99, 102, 241, 0.35)", text: "#818cf8" },
  opportunity_open:        { bg: "rgba(139, 92, 246, 0.14)", border: "rgba(139, 92, 246, 0.35)", text: "#a78bfa" },
  opportunity_in_progress: { bg: "rgba(6, 182, 212, 0.14)", border: "rgba(6, 182, 212, 0.35)", text: "#22d3ee" },
  opportunity_submitted:   { bg: "rgba(14, 165, 233, 0.14)", border: "rgba(14, 165, 233, 0.35)", text: "#38bdf8" },
  under_review:            { bg: "rgba(245, 158, 11, 0.14)", border: "rgba(245, 158, 11, 0.35)", text: "#fbbf24" },
  documents_pending:       { bg: "rgba(249, 115, 22, 0.14)", border: "rgba(249, 115, 22, 0.35)", text: "#fb923c" },
  qualified:               { bg: "rgba(16, 185, 129, 0.14)", border: "rgba(16, 185, 129, 0.35)", text: "#34d399" },
  not_qualified:           { bg: "rgba(239, 68, 68, 0.14)", border: "rgba(239, 68, 68, 0.35)", text: "#f87171" },
  sent_to_bank:            { bg: "rgba(2, 132, 199, 0.14)", border: "rgba(2, 132, 199, 0.35)", text: "#38bdf8" },
  bank_processing:         { bg: "rgba(139, 92, 246, 0.14)", border: "rgba(139, 92, 246, 0.35)", text: "#c084fc" },
  bank_approved:           { bg: "rgba(22, 163, 74, 0.14)", border: "rgba(22, 163, 74, 0.35)", text: "#4ade80" },
  bank_rejected:           { bg: "rgba(220, 38, 38, 0.14)", border: "rgba(220, 38, 38, 0.35)", text: "#f87171" },
  loan_disbursed:          { bg: "rgba(16, 185, 129, 0.18)", border: "rgba(16, 185, 129, 0.45)", text: "#34d399" },
  deal_lost:               { bg: "rgba(100, 116, 139, 0.14)", border: "rgba(100, 116, 139, 0.35)", text: "#94a3b8" },
  default:                 { bg: "rgba(225, 29, 72, 0.14)", border: "rgba(225, 29, 72, 0.35)", text: "#fb7185" },
  defaulted:               { bg: "rgba(225, 29, 72, 0.14)", border: "rgba(225, 29, 72, 0.35)", text: "#fb7185" },
};

export const STATUS_COLOR = {
  "New":         { bg: "rgba(124, 58, 237, 0.14)", border: "rgba(124, 58, 237, 0.35)", text: "#a78bfa" },
  "Contacted":   { bg: "rgba(6, 182, 212, 0.14)", border: "rgba(6, 182, 212, 0.35)", text: "#22d3ee" },
  "Qualified":   { bg: "rgba(16, 185, 129, 0.14)", border: "rgba(16, 185, 129, 0.35)", text: "#34d399" },
  "Unqualified": { bg: "rgba(239, 68, 68, 0.14)", border: "rgba(239, 68, 68, 0.35)", text: "#f87171" },
};

export const STAGE_STYLE = {
  "New Lead":           { bg: "rgba(99, 102, 241, 0.14)", border: "rgba(99, 102, 241, 0.35)", text: "#818cf8" },
  "In Progress":        { bg: "rgba(6, 182, 212, 0.14)", border: "rgba(6, 182, 212, 0.35)", text: "#22d3ee" },
  "Under Review":       { bg: "rgba(245, 158, 11, 0.14)", border: "rgba(245, 158, 11, 0.35)", text: "#fbbf24" },
  "Documents Pending":  { bg: "rgba(249, 115, 22, 0.14)", border: "rgba(249, 115, 22, 0.35)", text: "#fb923c" },
  "Qualified":          { bg: "rgba(16, 185, 129, 0.14)", border: "rgba(16, 185, 129, 0.35)", text: "#34d399" },
  "Not Qualified":      { bg: "rgba(239, 68, 68, 0.14)", border: "rgba(239, 68, 68, 0.35)", text: "#f87171" },
};

export const TOPBAR_INFO = {
  sales:        { title: "Sales Overview",        sub: "Full pipeline volume · cross-team performance · all states" },
  crm:          { title: "CRM Command Center",    sub: "Unified CRM KPIs · lead scoring · live activity timeline" },
  contacts:     { title: "Contacts Registry",     sub: "Lead acquisition enquiries · Customer 360° access" },
  leads:        { title: "Leads Pipeline",        sub: "Active loan interest pipeline · qualification & scoring" },
  accounts:     { title: "Accounts & Deals",      sub: "Business accounts · 6-stage opportunity pipeline & forecast" },
  productivity: { title: "Tasks & Calendar",      sub: "Tasks · follow-up reminders · meetings & schedules" },
  comms:        { title: "Comms & Bulk Ops",      sub: "Call/email/WhatsApp logs · templates · CSV import & export" },
  pre:          { title: "Pre-Sales Dashboard",   sub: "Lead verification, borrower eligibility & documentation desk" },
  post:         { title: "Post-Sales Dashboard",  sub: "Bank dispatch status, approval rates & loan disbursal tracking" },
  bank:         { title: "Bank Desk",             sub: "Underwriting verification & loan sanction workflow" },
  workflows:    { title: "Workflow Automation",   sub: "Event triggers · condition rules · automated CRM actions" },
  reports:      { title: "Reports & Builder",     sub: "Sales, employee, customer & loan analytics · custom reports" },
  enterprise:   { title: "AI, Security & Sync",   sub: "AI CRM insights · third-party integrations · immutable audit logs" },
  admins:       { title: "System Administration", sub: "User directory, role assignments & system permissions" },
};

export const NAV_TABS = [
  { key: "sales",        label: "Sales Overview",       dot: "#f97316", section: "Overview",       show: u => ["super_admin","admin"].includes(u?.role) },
  { key: "crm",          label: "CRM Hub",              dot: "#0ea5e9", section: "Overview",       show: u => u?.role !== "bank_admin" },
  { key: "contacts",     label: "Contacts",             dot: "#8b5cf6", section: "CRM & Pipeline", show: u => u?.role !== "bank_admin" },
  { key: "leads",        label: "Leads",                dot: "#f59e0b", section: "CRM & Pipeline", show: u => u?.role !== "bank_admin" },
  { key: "accounts",     label: "Accounts & Deals",     dot: "#10b981", section: "CRM & Pipeline", show: u => ["super_admin","admin","pre_sales_admin","pre_sales_user"].includes(u?.role) },
  { key: "productivity", label: "Tasks & Calendar",     dot: "#38bdf8", section: "Productivity",   show: u => !!u },
  { key: "comms",        label: "Comms & Bulk CSV",     dot: "#a855f7", section: "Productivity",   show: u => !!u },
  { key: "pre",          label: "Pre-Sales Desk",       dot: "#06b6d4", section: "Operations",     show: u => CAN_SEE_PRE.includes(u?.role) },
  { key: "post",         label: "Post-Sales Desk",      dot: "#10b981", section: "Operations",     show: u => CAN_SEE_POST.includes(u?.role) },
  { key: "bank",         label: "Bank Portal",          dot: "#0ea5e9", section: "Banking Desk",   show: u => ["bank_admin", "super_admin", "admin"].includes(u?.role) },
  { key: "workflows",    label: "Workflows",            dot: "#f59e0b", section: "Automation & BI",show: u => ["super_admin","admin"].includes(u?.role) },
  { key: "reports",      label: "Reports & Builder",    dot: "#22d3ee", section: "Automation & BI",show: u => !!u },
  { key: "enterprise",   label: "AI & Integrations",    dot: "#8b5cf6", section: "Enterprise",     show: u => u?.role !== "bank_admin" },
  { key: "admins",       label: "Manage Team",          dot: "#ec4899", section: "Administration", show: u => u?.role === "super_admin" },
];

export const TAB_BUTTONS = [
  { key: "sales",        label: "Sales",        active: "#f97316", textColor: "#fff", show: u => ["super_admin","admin"].includes(u?.role) },
  { key: "crm",          label: "CRM Hub",      active: "#0ea5e9", textColor: "#fff", show: u => u?.role !== "bank_admin" },
  { key: "contacts",     label: "Contacts",     active: "#8b5cf6", textColor: "#fff", show: u => u?.role !== "bank_admin" },
  { key: "leads",        label: "Leads",        active: "#f59e0b", textColor: "#000", show: u => u?.role !== "bank_admin" },
  { key: "accounts",     label: "Deals",        active: "#10b981", textColor: "#fff", show: u => ["super_admin","admin","pre_sales_admin","pre_sales_user"].includes(u?.role) },
  { key: "productivity", label: "Tasks",        active: "#0284c7", textColor: "#fff", show: u => !!u },
  { key: "comms",        label: "Comms",        active: "#a855f7", textColor: "#fff", show: u => !!u },
  { key: "pre",          label: "Pre-Sales",    active: "#06b6d4", textColor: "#fff", show: u => CAN_SEE_PRE.includes(u?.role) },
  { key: "post",         label: "Post-Sales",   active: "#10b981", textColor: "#fff", show: u => CAN_SEE_POST.includes(u?.role) },
  { key: "bank",         label: "Bank",         active: "#0ea5e9", textColor: "#fff", show: u => ["bank_admin", "super_admin", "admin"].includes(u?.role) },
  { key: "workflows",    label: "Workflows",    active: "#f59e0b", textColor: "#000", show: u => ["super_admin","admin"].includes(u?.role) },
  { key: "reports",      label: "Reports",      active: "#06b6d4", textColor: "#fff", show: u => !!u },
  { key: "enterprise",   label: "AI & Sec",     active: "#8b5cf6", textColor: "#fff", show: u => u?.role !== "bank_admin" },
  { key: "admins",       label: "Admins",       active: "#ec4899", textColor: "#fff", show: u => u?.role === "super_admin" },
];
