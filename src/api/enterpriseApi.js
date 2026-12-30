// src/api/enterpriseApi.js
import api from "./api";

// Workflows
export const getWorkflows = (params = {}) => api.get("/api/workflows/", { params });
export const createWorkflow = (data) => api.post("/api/workflows/", data);
export const updateWorkflow = (id, data) => api.put(`/api/workflows/${id}`, data);
export const toggleWorkflow = (id) => api.patch(`/api/workflows/${id}/toggle`);
export const deleteWorkflow = (id) => api.delete(`/api/workflows/${id}`);
export const executeWorkflow = (id, data) => api.post(`/api/workflows/${id}/execute`, data);
export const getWorkflowExecutions = (id, params = {}) =>
  api.get(`/api/workflows/${id}/executions`, { params });
export const getWorkflowExecutionDetail = (execId) =>
  api.get(`/api/workflows/executions/${execId}`);
export const retryWorkflowExecution = (execId) =>
  api.post(`/api/workflows/executions/${execId}/retry`);

// Standard Reports
export const getSalesReport = (params = {}) =>
  api.get("/api/reports/sales", {
    params,
    responseType: params.format && params.format !== "json" ? "blob" : "json",
  });

export const getEmployeeReport = (params = {}) =>
  api.get("/api/reports/employee", {
    params,
    responseType: params.format && params.format !== "json" ? "blob" : "json",
  });

export const getCustomerReport = (params = {}) =>
  api.get("/api/reports/customers", {
    params,
    responseType: params.format && params.format !== "json" ? "blob" : "json",
  });

export const getLoansReport = (params = {}) =>
  api.get("/api/reports/loans", {
    params,
    responseType: params.format && params.format !== "json" ? "blob" : "json",
  });

// Custom Report Builder
export const getReportPermittedFields = () => api.get("/api/reports/custom/fields");
export const getCustomReports = () => api.get("/api/reports/custom/");
export const createCustomReport = (data) => api.post("/api/reports/custom/", data);
export const deleteCustomReport = (id) => api.delete(`/api/reports/custom/${id}`);
export const runCustomReport = (id, data = {}) => api.post(`/api/reports/custom/${id}/run`, data);
export const exportCustomReport = (id, params = {}) =>
  api.get(`/api/reports/custom/${id}/export`, { params, responseType: "blob" });

// Audit Logs
export const getAuditLogs = (params = {}) => api.get("/api/audit-logs/", { params });

// Integrations
export const getIntegrations = () => api.get("/api/integrations/");
export const configureIntegration = (name, data) => api.put(`/api/integrations/${name}/configure`, data);
export const testIntegration = (name) => api.post(`/api/integrations/${name}/test`);
export const getIntegrationLogs = (name, limit = 50) =>
  api.get(`/api/integrations/${name}/logs`, { params: { limit } });

// AI Assistant
export const getAiStatus = () => api.get("/api/ai/status");
export const getAiLeadInsights = (leadId) => api.get(`/api/ai/leads/${leadId}/score-insights`);
export const getAiCustomerInsights = (contactId) => api.get(`/api/ai/customers/${contactId}/insights`);
export const getAiFollowUpSuggestions = (leadId) => api.get(`/api/ai/leads/${leadId}/follow-up-suggestions`);
export const generateAiEmailDraft = (data) => api.post("/api/ai/email-draft", data);
export const getAiOpportunityInsights = (oppId) => api.get(`/api/ai/opportunities/${oppId}/insights`);
export const getAiSalesForecast = () => api.get("/api/ai/sales-forecast");
