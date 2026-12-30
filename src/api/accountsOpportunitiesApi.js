// src/api/accountsOpportunitiesApi.js
import api from "./api";

// Accounts
export const getAccounts = (params = {}) =>
  api.get("/api/accounts/", { params });

export const createAccount = (data) =>
  api.post("/api/accounts/", data);

export const updateAccount = (accountId, data) =>
  api.put(`/api/accounts/${accountId}`, data);

export const deleteAccount = (accountId) =>
  api.delete(`/api/accounts/${accountId}`);

// Opportunities
export const getOpportunities = (params = {}) =>
  api.get("/api/opportunities/", { params });

export const createOpportunity = (data) =>
  api.post("/api/opportunities/", data);

export const updateOpportunity = (oppId, data) =>
  api.put(`/api/opportunities/${oppId}`, data);

export const deleteOpportunity = (oppId) =>
  api.delete(`/api/opportunities/${oppId}`);

export const getOpportunityPipelineSummary = (params = {}) =>
  api.get("/api/opportunities/pipeline/summary", { params });

// Opportunity Analytics & Stage History
export const getOpportunityAnalyticsPipeline = () =>
  api.get("/api/opportunity-analytics/pipeline");

export const getOpportunityAnalyticsForecast = (monthsAhead = 3) =>
  api.get("/api/opportunity-analytics/forecast", { params: { months_ahead: monthsAhead } });

export const getOpportunityStageHistory = (oppId) =>
  api.get(`/api/opportunity-analytics/${oppId}/history`);
