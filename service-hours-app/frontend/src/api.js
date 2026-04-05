// Centralized API helper — handles tokens + JSON for all fetch calls

const API_BASE = '/api';

function getToken() {
  return localStorage.getItem('token');
}

async function request(path, options = {}) {
  const token = getToken();
  const headers = { 'Content-Type': 'application/json', ...options.headers };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error || 'Request failed');
  return data;
}

export const api = {
  // Auth
  signup: (body) => request('/auth/signup', { method: 'POST', body: JSON.stringify(body) }),
  login: (body) => request('/auth/login', { method: 'POST', body: JSON.stringify(body) }),

  // Student entries
  getEntries: () => request('/entries'),
  createEntry: (body) => request('/entries', { method: 'POST', body: JSON.stringify(body) }),

  // Admin
  getAllEntries: () => request('/admin/entries'),
  updateEntryStatus: (id, status) =>
    request(`/admin/entries/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),

  // Events
  getEvents: () => request('/events'),
  getEvent: (id) => request(`/events/${id}`),
  createEvent: (body) => request('/events', { method: 'POST', body: JSON.stringify(body) }),
  checkin: (eventId) => request(`/events/${eventId}/checkin`, { method: 'POST' }),

  // Export
  getExportData: () => request('/export'),
};
