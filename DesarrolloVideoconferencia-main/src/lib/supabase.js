import { io } from 'socket.io-client';
import { api, getAuthToken } from './api';

const socket = io(import.meta.env.VITE_API_URL || '', {
  autoConnect: false,
  transports: ['websocket'],
});

function applyToken() {
  const token = getAuthToken();
  if (token) {
    socket.auth = { token };
  }
}

function toOrderComparator(orderField, ascending = true) {
  return (a, b) => {
    const left = a[orderField];
    const right = b[orderField];
    if (left == null && right == null) return 0;
    if (left == null) return ascending ? -1 : 1;
    if (right == null) return ascending ? 1 : -1;
    if (left < right) return ascending ? -1 : 1;
    if (left > right) return ascending ? 1 : -1;
    return 0;
  };
}

function normalizeField(field) {
  return field.replace(/\s+/g, ' ').trim();
}

class QueryResult {
  constructor(payload) {
    this.data = payload;
    this.error = null;
    this.count = Array.isArray(payload) ? payload.length : null;
  }

  select() {
    return this;
  }

  eq() {
    return this;
  }

  in() {
    return this;
  }

  order() {
    return this;
  }

  limit() {
    return this;
  }

  maybeSingle() {
    return { data: Array.isArray(this.data) ? this.data[0] || null : this.data, error: null };
  }

  single() {
    const value = Array.isArray(this.data) ? this.data[0] : this.data;
    return { data: value || null, error: null };
  }
}

class TableQuery {
  constructor(table) {
    this.table = table;
    this.filters = [];
    this.sort = null;
    this.take = null;
    this.countMode = false;
    this.headMode = false;
  }

  select(columns, options = {}) {
    this.selectColumns = columns;
    this.countMode = options.count === 'exact';
    this.headMode = Boolean(options.head);
    return this;
  }

  eq(field, value) {
    this.filters.push({ type: 'eq', field, value });
    return this;
  }

  in(field, values) {
    this.filters.push({ type: 'in', field, values });
    return this;
  }

  order(field, options = {}) {
    this.sort = { field, ascending: options.ascending !== false };
    return this;
  }

  limit(value) {
    this.take = value;
    return this;
  }

  async _load() {
    const table = this.table;
    const eqMap = new Map();
    let inFilter = null;

    for (const filter of this.filters) {
      if (filter.type === 'eq') eqMap.set(filter.field, filter.value);
      if (filter.type === 'in') inFilter = filter;
    }

    let data = [];

    if (table === 'meetings') {
      if (eqMap.get('status') === 'ended') {
        data = await api.meetings.history(this.take || 50);
      } else if (eqMap.get('room_code')) {
        data = [await api.meetings.byRoomCode(eqMap.get('room_code'))];
      } else {
        data = await api.meetings.list({ status: eqMap.get('status'), limit: this.take || 100 });
      }
    } else if (table === 'agenda_items') {
      data = await api.agenda.list(eqMap.get('meeting_id'));
    } else if (table === 'resolutions') {
      data = await api.resolutions.list(eqMap.get('meeting_id'));
    } else if (table === 'votes') {
      data = await api.resolutions.votes(eqMap.get('resolution_id'));
    } else if (table === 'voting_results') {
      const meetingId = eqMap.get('meeting_id');
      const detail = meetingId ? await api.meetings.detail(meetingId) : null;
      data = detail?.results || [];
      if (inFilter?.field === 'resolution_id') {
        data = data.filter((row) => inFilter.values.includes(row.resolution_id));
      }
    } else if (table === 'meeting_participants') {
      const meetingId = eqMap.get('meeting_id');
      const detail = meetingId ? await api.meetings.detail(meetingId) : null;
      data = detail ? Array.from({ length: detail.participants || 0 }, (_, index) => ({ id: String(index) })) : [];
    } else if (table === 'profiles') {
      const me = await api.auth.me();
      data = me.profile ? [me.profile] : [];
    } else if (table === 'chat_messages') {
      data = await api.chat.history(eqMap.get('room_id'));
    }

    if (eqMap.size > 0 && table !== 'meetings' && table !== 'agenda_items' && table !== 'resolutions' && table !== 'votes' && table !== 'chat_messages') {
      data = data.filter((row) => {
        for (const [field, value] of eqMap.entries()) {
          if (row[field] !== value) return false;
        }
        return true;
      });
    }

    if (inFilter && table !== 'voting_results') {
      data = data.filter((row) => inFilter.values.includes(row[inFilter.field]));
    }

    if (this.sort) {
      data = [...data].sort(toOrderComparator(this.sort.field, this.sort.ascending));
    }

    if (this.take != null) {
      data = data.slice(0, this.take);
    }

    return data;
  }

  async _mutate(method, payload) {
    if (this.table === 'meetings') {
      if (method === 'insert') return { data: [await api.meetings.create(payload)], error: null };
      if (method === 'update') return { data: [await api.meetings.update(this.filters.find((f) => f.field === 'id')?.value, payload)], error: null };
    }

    if (this.table === 'agenda_items') {
      if (method === 'insert') return { data: [await api.agenda.create(payload)], error: null };
      if (method === 'delete') return { data: await api.agenda.delete(this.filters.find((f) => f.field === 'id')?.value), error: null };
    }

    if (this.table === 'resolutions') {
      if (method === 'insert') return { data: [await api.resolutions.create(payload)], error: null };
      if (method === 'update') {
        const id = this.filters.find((f) => f.field === 'id')?.value;
        return { data: [await api.resolutions.resolve(id, payload)], error: null };
      }
    }

    if (this.table === 'votes') {
      if (method === 'insert') return { data: [await api.votes.cast(payload)], error: null };
    }

    if (this.table === 'profiles' && method === 'update') {
      return { data: [await api.profiles.updateMe(payload)], error: null };
    }

    if (this.table === 'chat_messages' && method === 'insert') {
      return { data: [{ ok: true }], error: null };
    }

    return { data: null, error: new Error(`Unsupported operation for ${this.table}`) };
  }

  async then(resolve, reject) {
    try {
      const data = await this._load();
      const result = new QueryResult(data);
      resolve(result);
    } catch (error) {
      reject(error);
    }
  }

  async catch(reject) {
    try {
      return await this._load();
    } catch (error) {
      return reject?.(error);
    }
  }

  async finally(callback) {
    try {
      return await this._load();
    } finally {
      callback?.();
    }
  }

  async maybeSingle() {
    const data = await this._load();
    return { data: data[0] || null, error: null };
  }

  async single() {
    const data = await this._load();
    return { data: data[0] || null, error: null };
  }

  async insert(payload) {
    return this._mutate('insert', payload);
  }

  async update(payload) {
    return this._mutate('update', payload);
  }

  async delete() {
    return this._mutate('delete');
  }
}

class Channel {
  constructor(roomId) {
    this.roomId = roomId;
    this.handlers = { presence: [], broadcast: [] };
    this.presence = new Map();
    this.subscribed = false;
    applyToken();
    if (!socket.connected) {
      socket.connect();
    }
  }

  on(type, filter, callback) {
    this.handlers[type]?.push({ filter, callback });
    if (type === 'broadcast') {
      socket.on(filter.event, (payload) => callback({ payload }));
    }
    if (type === 'presence') {
      socket.on('room-state', (state) => {
        const peers = state.participants || [];
        this.presence = new Map(peers.map((peer) => [peer.userId, [{ userName: peer.userName }]]));
        callback({ key: null, newPresences: peers.map((peer) => ({ userName: peer.userName })) });
      });
    }
    return this;
  }

  presenceState() {
    const result = {};
    for (const [key, value] of this.presence.entries()) {
      result[key] = value;
    }
    return result;
  }

  track(payload) {
    socket.emit('join-room', { roomCode: this.roomId, ...payload });
    return Promise.resolve();
  }

  send({ event, payload }) {
    socket.emit(event === 'chat' ? 'chat-message' : 'signal', { roomCode: this.roomId, message: payload, ...payload });
  }

  async subscribe(callback) {
    this.subscribed = true;
    socket.emit('join-room', { roomCode: this.roomId, userId: socket.auth?.token ? 'unknown' : 'unknown', userName: 'Participant' });
    callback?.('SUBSCRIBED');
    return this;
  }
}

export const supabase = {
  auth: {
    async getSession() {
      const user = await api.auth.me().then((result) => result.user || result.profile || null).catch(() => null);
      return { data: { session: user ? { user } : null } };
    },
    async signInWithPassword({ email, password }) {
      const data = await api.auth.login(email, password);
      return { data: { user: data.user, session: { user: data.user } }, error: null };
    },
    async signUp({ email, password, options }) {
      const data = await api.auth.register({
        email,
        password,
        displayName: options?.data?.display_name,
        role: options?.data?.role,
      });
      return { data, error: null };
    },
    async signOut() {
      await api.auth.signOut();
      return { error: null };
    },
    async updateUser({ password }) {
      return api.auth.updatePassword(password).then(() => ({ error: null }));
    },
    get user() {
      return null;
    },
    onAuthStateChange(callback) {
      callback('INITIAL_SESSION', null);
      return { data: { subscription: { unsubscribe() {} } } };
    },
  },
  from(table) {
    return new TableQuery(table);
  },
  channel(roomId) {
    return new Channel(roomId);
  },
  removeChannel() {
    return Promise.resolve();
  },
};
