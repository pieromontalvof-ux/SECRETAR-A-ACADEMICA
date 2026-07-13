const API_BASE = import.meta.env.VITE_API_URL || '';
const TOKEN_KEY = 'video-conference-token';

export function getAuthToken() {
  return localStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token) {
  if (!token) {
    localStorage.removeItem(TOKEN_KEY);
    return;
  }
  localStorage.setItem(TOKEN_KEY, token);
}

export function clearAuthToken() {
  localStorage.removeItem(TOKEN_KEY);
}

async function request(path, { method = 'GET', body, auth = true } = {}) {
  const headers = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE}/api${path}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || 'Request failed');
  }
  return data;
}

export const api = {
  auth: {
    login(email, password) {
      return request('/auth/login', {
        method: 'POST',
        body: { email, password },
        auth: false,
      }).then((data) => {
        setAuthToken(data.token);
        return data;
      });
    },
    register(payload) {
      return request('/auth/register', {
        method: 'POST',
        body: payload,
        auth: false,
      });
    },
    me() {
      return request('/auth/me');
    },
    updatePassword(newPassword) {
      return request('/auth/password', {
        method: 'PUT',
        body: { newPassword },
      });
    },
    signOut() {
      clearAuthToken();
      return Promise.resolve();
    },
  },
  profiles: {
    updateMe(payload) {
      return request('/profile/me', {
        method: 'PUT',
        body: payload,
      });
    },
  },
  meetings: {
    list(params = {}) {
      const search = new URLSearchParams();
      if (params.status) search.set('status', params.status);
      if (params.limit) search.set('limit', String(params.limit));
      return request(`/meetings${search.toString() ? `?${search.toString()}` : ''}`);
    },
    history(limit = 50) {
      return request(`/meetings/history?limit=${limit}`);
    },
    get(id) {
      return request(`/meetings/${id}`);
    },
    detail(id) {
      return request(`/meetings/${id}/detail`);
    },
    byRoomCode(roomCode) {
      return request(`/meetings/code/${encodeURIComponent(roomCode)}`);
    },
    create(payload) {
      return request('/meetings', {
        method: 'POST',
        body: payload,
      });
    },
    update(id, payload) {
      return request(`/meetings/${id}`, {
        method: 'PATCH',
        body: payload,
      });
    },
  },
  agenda: {
    list(meetingId) {
      return request(`/meetings/${meetingId}/agenda`);
    },
    create(payload) {
      return request('/agenda-items', {
        method: 'POST',
        body: payload,
      });
    },
    delete(id) {
      return request(`/agenda-items/${id}`, {
        method: 'DELETE',
      });
    },
  },
  resolutions: {
    list(meetingId) {
      return request(`/meetings/${meetingId}/resolutions`);
    },
    create(payload) {
      return request('/resolutions', {
        method: 'POST',
        body: payload,
      });
    },
    resolve(id, payload) {
      return request(`/resolutions/${id}/resolve`, {
        method: 'POST',
        body: payload,
      });
    },
    votes(id) {
      return request(`/resolutions/${id}/votes`);
    },
  },
  votes: {
    cast(payload) {
      return request('/votes', {
        method: 'POST',
        body: payload,
      });
    },
  },
  chat: {
    history(roomCode) {
      return request(`/chat/rooms/${encodeURIComponent(roomCode)}/messages`);
    },
  },
};
