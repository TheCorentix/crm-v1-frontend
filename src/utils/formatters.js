// src/utils/formatters.js

/**
 * Format a numeric loan amount into ₹ Lakhs display string.
 * e.g. 500000 → "₹5.0L"
 */
export function fmtAmount(v) {
  if (!v) return "—";
  return "₹" + (Number(v) / 100000).toFixed(1) + "L";
}

/**
 * Format an ISO date string into a short Indian locale date.
 * e.g. "2025-03-01T09:12:00Z" → "01 Mar"
 */
export function fmtDate(v) {
  if (!v) return "—";
  return new Date(v).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

/**
 * Format a large number with commas.
 * e.g. 8750000 → "8,750,000"
 */
export function fmtNumber(v) {
  if (v == null) return "—";
  return Number(v).toLocaleString("en-IN");
}

/**
 * Format an ISO datetime string into date + short time.
 */
export function fmtDateTime(v) {
  if (!v) return "—";
  return new Date(v).toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Trigger a browser download from a Blob response.
 */
export function downloadBlob(blobData, filename) {
  const url = window.URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement("a");
  link.href = url;
  link.setAttribute("download", filename);
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

/**
 * Extract a readable message from FastAPI 400 string or 422 validation detail array.
 */
export function formatApiError(err, fallback = "Request failed") {
  const detail = err?.response?.data?.detail;
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail.map((d) => d?.msg || JSON.stringify(d)).join("; ");
  }
  return fallback;
}

/**
 * Return local YYYY-MM-DDTHH:mm string offset by `hours` from now for datetime-local inputs.
 */
export function defaultLocalDateTime(hoursFromNow = 1) {
  const d = new Date(Date.now() + hoursFromNow * 3600 * 1000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
