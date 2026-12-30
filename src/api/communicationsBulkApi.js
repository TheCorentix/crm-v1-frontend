// src/api/communicationsBulkApi.js
import api from "./api";

// Communication Logs
export const getCommunicationLogs = (params = {}) =>
  api.get("/api/communications/logs", { params });

export const createCommunicationLog = (data) =>
  api.post("/api/communications/logs", data);

export const deleteCommunicationLog = (id) =>
  api.delete(`/api/communications/logs/${id}`);

// Communication Templates
export const getCommunicationTemplates = (params = {}) =>
  api.get("/api/communications/templates", { params });

export const createCommunicationTemplate = (data) =>
  api.post("/api/communications/templates", data);

export const updateCommunicationTemplate = (id, data) =>
  api.put(`/api/communications/templates/${id}`, data);

export const deleteCommunicationTemplate = (id) =>
  api.delete(`/api/communications/templates/${id}`);

// Bulk CSV Import / Export
export const importLeadsCsv = (file) => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/bulk/leads/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const importContactsCsv = (file) => {
  const form = new FormData();
  form.append("file", file);
  return api.post("/api/bulk/contacts/import", form, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const downloadLeadsExport = (params = {}) =>
  api.get("/api/bulk/leads/export", { params, responseType: "blob" });

export const downloadContactsExport = (params = {}) =>
  api.get("/api/bulk/contacts/export", { params, responseType: "blob" });

export const downloadLeadsTemplate = () =>
  api.get("/api/bulk/leads/template", { responseType: "blob" });

export const downloadContactsTemplate = () =>
  api.get("/api/bulk/contacts/template", { responseType: "blob" });
