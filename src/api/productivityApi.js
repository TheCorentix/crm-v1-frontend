// src/api/productivityApi.js
import api from "./api";

// Tasks
export const getTasks = (params = {}) => api.get("/api/tasks/", { params });
export const getMyTasks = (params = {}) => api.get("/api/tasks/my-tasks", { params });
export const getUpcomingTasks = (params = {}) => api.get("/api/tasks/upcoming", { params });
export const getOverdueTasks = (params = {}) => api.get("/api/tasks/overdue", { params });
export const createTask = (data) => api.post("/api/tasks/", data);
export const updateTask = (id, data) => api.put(`/api/tasks/${id}`, data);
export const deleteTask = (id) => api.delete(`/api/tasks/${id}`);

// Follow-ups
export const getFollowUps = (params = {}) => api.get("/api/follow-ups/", { params });
export const getMyFollowUps = (params = {}) => api.get("/api/follow-ups/my-follow-ups", { params });
export const getUpcomingFollowUps = (params = {}) => api.get("/api/follow-ups/upcoming", { params });
export const getMissedFollowUps = (params = {}) => api.get("/api/follow-ups/missed", { params });
export const createFollowUp = (data) => api.post("/api/follow-ups/", data);
export const updateFollowUp = (id, data) => api.put(`/api/follow-ups/${id}`, data);
export const completeFollowUp = (id, data = {}) => api.patch(`/api/follow-ups/${id}/complete`, data);
export const deleteFollowUp = (id) => api.delete(`/api/follow-ups/${id}`);

// Meetings
export const getMeetings = (params = {}) => api.get("/api/meetings/", { params });
export const getUpcomingMeetings = (params = {}) => api.get("/api/meetings/upcoming", { params });
export const createMeeting = (data) => api.post("/api/meetings/", data);
export const updateMeeting = (id, data) => api.put(`/api/meetings/${id}`, data);
export const deleteMeeting = (id) => api.delete(`/api/meetings/${id}`);
