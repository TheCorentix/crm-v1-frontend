// src/api/crmWorkspaceApi.js
import api from "./api";

// Unified CRM Dashboard
export const getCrmDashboard = (days = 7) =>
  api.get("/api/dashboard/crm", { params: { days } });

// Customer 360
export const getCustomer360 = (contactId) =>
  api.get(`/api/customers/${contactId}/360`);

// Activities
export const getActivities = (params = {}) =>
  api.get("/api/activities/", { params });

export const getRecentActivities = (limit = 30) =>
  api.get("/api/activities/recent", { params: { limit } });

export const getEntityActivities = (entityType, entityId, params = {}) =>
  api.get(`/api/activities/entity/${entityType}/${entityId}`, { params });

// Notifications
export const getNotifications = (params = {}) =>
  api.get("/api/notifications/", { params });

export const getUnreadNotificationCount = () =>
  api.get("/api/notifications/unread-count");

export const markNotificationRead = (notificationId) =>
  api.patch(`/api/notifications/${notificationId}/read`);

export const markAllNotificationsRead = () =>
  api.patch("/api/notifications/mark-all-read");

export const deleteNotification = (notificationId) =>
  api.delete(`/api/notifications/${notificationId}`);

export const getNotificationPreferences = () =>
  api.get("/api/notifications/preferences");

export const updateNotificationPreferences = (data) =>
  api.put("/api/notifications/preferences", data);

// Lead Scoring
export const getLeadScoreSummary = () =>
  api.get("/api/lead-scores/summary");

export const getHotLeads = (limit = 50) =>
  api.get("/api/lead-scores/hot", { params: { limit } });

export const getLeadScore = (leadId) =>
  api.get(`/api/lead-scores/${leadId}`);

export const computeLeadScore = (leadId) =>
  api.post(`/api/lead-scores/${leadId}/compute`);

export const getLeadScoreHistory = (leadId) =>
  api.get(`/api/lead-scores/${leadId}/history`);
