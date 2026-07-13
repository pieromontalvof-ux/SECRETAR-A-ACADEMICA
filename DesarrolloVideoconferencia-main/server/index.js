import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import http from 'http';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Server as SocketIOServer } from 'socket.io';
import { prisma } from './prisma.js';

const PORT = Number(process.env.PORT || 3001);
const JWT_SECRET = process.env.JWT_SECRET || 'development-secret';

const app = express();
app.use(cors({ origin: true, credentials: true }));
app.use(express.json());

const server = http.createServer(app);
const io = new SocketIOServer(server, {
  cors: { origin: true, credentials: true },
});

const roomMembers = new Map();

function serializeProfile(profile) {
  return {
    id: profile.id,
    email: profile.email,
    display_name: profile.displayName,
    role: profile.role,
    phone: profile.phone,
    avatar_url: profile.avatarUrl,
    created_at: profile.createdAt,
    updated_at: profile.updatedAt,
  };
}

function serializeMeeting(meeting) {
  return {
    id: meeting.id,
    title: meeting.title,
    description: meeting.description,
    room_code: meeting.roomCode,
    created_by: meeting.createdById,
    status: meeting.status,
    scheduled_at: meeting.scheduledAt,
    started_at: meeting.startedAt,
    ended_at: meeting.endedAt,
    created_at: meeting.createdAt,
    profiles: meeting.creator ? serializeProfile(meeting.creator) : undefined,
  };
}

function serializeAgendaItem(item) {
  return {
    id: item.id,
    meeting_id: item.meetingId,
    title: item.title,
    description: item.description,
    order_index: item.orderIndex,
    status: item.status,
    created_at: item.createdAt,
  };
}

function serializeResolution(resolution) {
  return {
    id: resolution.id,
    meeting_id: resolution.meetingId,
    agenda_item_id: resolution.agendaItemId,
    title: resolution.title,
    description: resolution.description,
    status: resolution.status,
    created_by: resolution.createdById,
    created_at: resolution.createdAt,
    resolved_at: resolution.resolvedAt,
    profiles: resolution.creator ? serializeProfile(resolution.creator) : undefined,
  };
}

function serializeVote(vote) {
  return {
    id: vote.id,
    resolution_id: vote.resolutionId,
    user_id: vote.userId,
    vote: vote.vote,
    justification: vote.justification,
    is_tiebreaker: vote.isTiebreaker,
    created_at: vote.createdAt,
    profiles: vote.user ? serializeProfile(vote.user) : undefined,
  };
}

function serializeVotingResult(result) {
  return {
    id: result.id,
    resolution_id: result.resolutionId,
    votes_approved: result.votesApproved,
    votes_rejected: result.votesRejected,
    votes_abstained: result.votesAbstained,
    final_decision: result.finalDecision,
    is_tie_breaker: result.isTieBreaker,
    decano_justification: result.decanoJustification,
    created_at: result.createdAt,
  };
}

function serializeChatMessage(message) {
  return {
    id: message.id,
    room_id: message.roomId,
    user_id: message.userId,
    user_name: message.userName,
    message: message.message,
    meeting_id: message.meetingId,
    created_at: message.createdAt,
  };
}

function signToken(profile) {
  return jwt.sign(
    {
      sub: profile.id,
      email: profile.email,
      role: profile.role,
    },
    JWT_SECRET,
    { expiresIn: '7d' },
  );
}

async function authenticate(req, res, next) {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  try {
    const payload = jwt.verify(header.slice(7), JWT_SECRET);
    const profile = await prisma.profile.findUnique({ where: { id: payload.sub } });
    if (!profile) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    req.auth = { profile, tokenPayload: payload };
    next();
  } catch {
    return res.status(401).json({ error: 'Unauthorized' });
  }
}

function requireDean(req, res, next) {
  if (req.auth?.profile?.role !== 'dean') {
    return res.status(403).json({ error: 'Forbidden' });
  }
  next();
}

function parseLimit(value, fallback) {
  const parsed = Number.parseInt(value ?? '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

async function findMeetingByRoomCode(roomCode) {
  return prisma.meeting.findUnique({
    where: { roomCode },
    include: { creator: true },
  });
}

app.post('/api/auth/register', async (req, res) => {
  const { email, password, displayName, role } = req.body || {};
  if (!email || !password || !displayName || !role) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  const existing = await prisma.profile.findUnique({ where: { email } });
  if (existing) {
    return res.status(409).json({ error: 'Email already exists' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const profile = await prisma.profile.create({
    data: {
      email,
      passwordHash,
      displayName,
      role,
    },
  });

  res.status(201).json({ user: serializeProfile(profile) });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing credentials' });
  }

  const profile = await prisma.profile.findUnique({ where: { email } });
  if (!profile) {
    return res.status(401).json({ error: 'Invalid login credentials' });
  }

  const valid = await bcrypt.compare(password, profile.passwordHash);
  if (!valid) {
    return res.status(401).json({ error: 'Invalid login credentials' });
  }

  const token = signToken(profile);
  res.json({ token, user: serializeProfile(profile) });
});

app.get('/api/auth/me', authenticate, async (req, res) => {
  res.json({ user: serializeProfile(req.auth.profile), profile: serializeProfile(req.auth.profile) });
});

app.put('/api/auth/password', authenticate, async (req, res) => {
  const { newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Password must have at least 6 characters' });
  }

  const passwordHash = await bcrypt.hash(newPassword, 10);
  const profile = await prisma.profile.update({
    where: { id: req.auth.profile.id },
    data: { passwordHash },
  });

  res.json({ user: serializeProfile(profile) });
});

app.put('/api/profile/me', authenticate, async (req, res) => {
  const { displayName, phone } = req.body || {};
  const profile = await prisma.profile.update({
    where: { id: req.auth.profile.id },
    data: {
      displayName: displayName ?? req.auth.profile.displayName,
      phone: phone === undefined ? req.auth.profile.phone : phone,
    },
  });

  res.json({ profile: serializeProfile(profile), user: serializeProfile(profile) });
});

app.get('/api/meetings', authenticate, async (req, res) => {
  const where = {};
  if (req.query.status) {
    where.status = req.query.status;
  }

  const meetings = await prisma.meeting.findMany({
    where,
    orderBy: [{ scheduledAt: 'asc' }, { createdAt: 'desc' }],
    take: parseLimit(req.query.limit, 100),
    include: { creator: true },
  });

  res.json(meetings.map(serializeMeeting));
});

app.get('/api/meetings/history', authenticate, async (req, res) => {
  const meetings = await prisma.meeting.findMany({
    where: { status: 'ended' },
    orderBy: { endedAt: 'desc' },
    take: parseLimit(req.query.limit, 50),
    include: {
      creator: true,
      participants: true,
    },
  });

  res.json(
    meetings.map((meeting) => ({
      ...serializeMeeting(meeting),
      meeting_participants: [{ count: meeting.participants.length }],
    })),
  );
});

app.get('/api/meetings/code/:roomCode', authenticate, async (req, res) => {
  const meeting = await findMeetingByRoomCode(req.params.roomCode);
  if (!meeting) {
    return res.status(404).json({ error: 'Meeting not found' });
  }
  res.json(serializeMeeting(meeting));
});

app.get('/api/meetings/:meetingId', authenticate, async (req, res) => {
  const meeting = await prisma.meeting.findUnique({
    where: { id: req.params.meetingId },
    include: { creator: true },
  });

  if (!meeting) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  res.json(serializeMeeting(meeting));
});

app.get('/api/meetings/:meetingId/detail', authenticate, async (req, res) => {
  const meeting = await prisma.meeting.findUnique({
    where: { id: req.params.meetingId },
    include: { creator: true },
  });

  if (!meeting) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  const [resolutions, participantsCount, results, votes] = await Promise.all([
    prisma.resolution.findMany({
      where: { meetingId: meeting.id },
      orderBy: { createdAt: 'asc' },
      include: { creator: true },
    }),
    prisma.meetingParticipant.count({ where: { meetingId: meeting.id } }),
    prisma.votingResult.findMany({
      where: { resolution: { meetingId: meeting.id } },
    }),
    prisma.vote.findMany({
      where: { resolution: { meetingId: meeting.id } },
      include: { user: true },
    }),
  ]);

  res.json({
    meeting: serializeMeeting(meeting),
    resolutions: resolutions.map(serializeResolution),
    participants: participantsCount,
    results: results.map(serializeVotingResult),
    votes: votes.map(serializeVote),
  });
});

app.post('/api/meetings', authenticate, requireDean, async (req, res) => {
  const { title, description, roomCode, status = 'pending', scheduledAt } = req.body || {};
  if (!title || !roomCode) {
    return res.status(400).json({ error: 'Missing title or room code' });
  }

  const meeting = await prisma.meeting.create({
    data: {
      title,
      description: description || null,
      roomCode: roomCode.toLowerCase(),
      createdById: req.auth.profile.id,
      status,
      scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
    },
    include: { creator: true },
  });

  res.status(201).json(serializeMeeting(meeting));
});

app.patch('/api/meetings/:meetingId', authenticate, async (req, res) => {
  const meeting = await prisma.meeting.findUnique({ where: { id: req.params.meetingId } });
  if (!meeting) {
    return res.status(404).json({ error: 'Meeting not found' });
  }

  const canEdit = req.auth.profile.role === 'dean' || meeting.createdById === req.auth.profile.id;
  if (!canEdit) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  const updated = await prisma.meeting.update({
    where: { id: meeting.id },
    data: {
      status: req.body?.status ?? meeting.status,
      startedAt: req.body?.startedAt ? new Date(req.body.startedAt) : req.body?.startedAt === null ? null : meeting.startedAt,
      endedAt: req.body?.endedAt ? new Date(req.body.endedAt) : req.body?.endedAt === null ? null : meeting.endedAt,
    },
    include: { creator: true },
  });

  res.json(serializeMeeting(updated));
});

app.get('/api/meetings/:meetingId/agenda', authenticate, async (req, res) => {
  const items = await prisma.agendaItem.findMany({
    where: { meetingId: req.params.meetingId },
    orderBy: { orderIndex: 'asc' },
  });
  res.json(items.map(serializeAgendaItem));
});

app.post('/api/agenda-items', authenticate, requireDean, async (req, res) => {
  const { meetingId, title, description, orderIndex } = req.body || {};
  const item = await prisma.agendaItem.create({
    data: {
      meetingId,
      title,
      description: description || null,
      orderIndex: Number(orderIndex || 0),
    },
  });
  res.status(201).json(serializeAgendaItem(item));
});

app.delete('/api/agenda-items/:itemId', authenticate, requireDean, async (req, res) => {
  await prisma.agendaItem.delete({ where: { id: req.params.itemId } });
  res.json({ ok: true });
});

app.get('/api/meetings/:meetingId/resolutions', authenticate, async (req, res) => {
  const resolutions = await prisma.resolution.findMany({
    where: { meetingId: req.params.meetingId },
    orderBy: { createdAt: 'desc' },
    include: { creator: true },
  });
  res.json(resolutions.map(serializeResolution));
});

app.post('/api/resolutions', authenticate, requireDean, async (req, res) => {
  const { meetingId, agendaItemId, title, description, status = 'voting' } = req.body || {};
  const resolution = await prisma.resolution.create({
    data: {
      meetingId,
      agendaItemId: agendaItemId || null,
      title,
      description: description || null,
      status,
      createdById: req.auth.profile.id,
    },
    include: { creator: true },
  });

  res.status(201).json(serializeResolution(resolution));
});

app.get('/api/resolutions/:resolutionId/votes', authenticate, async (req, res) => {
  const votes = await prisma.vote.findMany({
    where: { resolutionId: req.params.resolutionId },
    include: { user: true },
  });
  res.json(votes.map(serializeVote));
});

app.post('/api/votes', authenticate, async (req, res) => {
  const { resolutionId, vote, justification, isTiebreaker = false } = req.body || {};
  const castVote = await prisma.vote.upsert({
    where: {
      resolutionId_userId: {
        resolutionId,
        userId: req.auth.profile.id,
      },
    },
    create: {
      resolutionId,
      userId: req.auth.profile.id,
      vote,
      justification: justification || null,
      isTiebreaker: Boolean(isTiebreaker),
    },
    update: {
      vote,
      justification: justification || null,
      isTiebreaker: Boolean(isTiebreaker),
    },
    include: { user: true },
  });

  res.status(201).json(serializeVote(castVote));
});

app.post('/api/resolutions/:resolutionId/resolve', authenticate, requireDean, async (req, res) => {
  const { status } = req.body || {};
  const resolution = await prisma.resolution.findUnique({
    where: { id: req.params.resolutionId },
    include: { meeting: true },
  });

  if (!resolution) {
    return res.status(404).json({ error: 'Resolution not found' });
  }

  const votes = await prisma.vote.findMany({ where: { resolutionId: resolution.id } });
  const votesApproved = votes.filter((item) => item.vote === 'yes').length;
  const votesRejected = votes.filter((item) => item.vote === 'no').length;
  const votesAbstained = votes.filter((item) => item.vote === 'abstain').length;
  const tiebreaker = votes.find((item) => item.isTiebreaker);

  const [updatedResolution, votingResult] = await prisma.$transaction([
    prisma.resolution.update({
      where: { id: resolution.id },
      data: {
        status,
        resolvedAt: new Date(),
      },
      include: { creator: true },
    }),
    prisma.votingResult.upsert({
      where: { resolutionId: resolution.id },
      create: {
        resolutionId: resolution.id,
        votesApproved,
        votesRejected,
        votesAbstained,
        finalDecision: status,
        isTieBreaker: Boolean(tiebreaker),
        decanoJustification: tiebreaker?.justification || null,
      },
      update: {
        votesApproved,
        votesRejected,
        votesAbstained,
        finalDecision: status,
        isTieBreaker: Boolean(tiebreaker),
        decanoJustification: tiebreaker?.justification || null,
      },
    }),
  ]);

  res.json({
    resolution: serializeResolution(updatedResolution),
    voting_result: serializeVotingResult(votingResult),
  });
});

app.get('/api/chat/rooms/:roomCode/messages', authenticate, async (req, res) => {
  const messages = await prisma.chatMessage.findMany({
    where: { roomId: req.params.roomCode },
    orderBy: { createdAt: 'asc' },
    take: parseLimit(req.query.limit, 100),
  });

  res.json(messages.map(serializeChatMessage));
});

io.on('connection', (socket) => {
  socket.on('join-room', async ({ roomCode, userId, userName }) => {
    if (!roomCode || !userId) return;

    socket.data.roomCode = roomCode;
    socket.data.userId = userId;
    socket.data.userName = userName;
    socket.join(roomCode);

    if (!roomMembers.has(roomCode)) {
      roomMembers.set(roomCode, new Map());
    }
    roomMembers.get(roomCode).set(userId, { userId, userName });

    const meeting = await findMeetingByRoomCode(roomCode);
    if (meeting) {
      await prisma.meetingParticipant.upsert({
        where: {
          meetingId_userId: {
            meetingId: meeting.id,
            userId,
          },
        },
        create: {
          meetingId: meeting.id,
          userId,
        },
        update: {
          leftAt: null,
        },
      });
    }

    io.to(roomCode).emit('room-state', {
      participants: Array.from(roomMembers.get(roomCode).values()),
    });
  });

  socket.on('signal', ({ roomCode, ...payload }) => {
    if (!roomCode) return;
    socket.to(roomCode).emit('signal', payload);
  });

  socket.on('chat-message', async ({ roomCode, message }) => {
    if (!roomCode || !message?.text || !message?.userId) return;

    const saved = await prisma.chatMessage.create({
      data: {
        roomId: roomCode,
        userId: message.userId,
        userName: message.userName,
        message: message.text,
      },
    });

    io.to(roomCode).emit('chat-message', {
      ...message,
      id: saved.id,
      createdAt: saved.createdAt,
    });
  });

  socket.on('leave-room', async ({ roomCode, userId }) => {
    const room = roomMembers.get(roomCode);
    room?.delete(userId);
    if (room && room.size === 0) {
      roomMembers.delete(roomCode);
    }

    if (roomCode) {
      socket.leave(roomCode);
      io.to(roomCode).emit('room-state', {
        participants: Array.from(roomMembers.get(roomCode)?.values() || []),
      });
    }

    const meeting = await findMeetingByRoomCode(roomCode);
    if (meeting) {
      await prisma.meetingParticipant.updateMany({
        where: { meetingId: meeting.id, userId },
        data: { leftAt: new Date() },
      });
    }
  });

  socket.on('disconnect', async () => {
    const { roomCode, userId } = socket.data;
    if (!roomCode || !userId) return;

    const room = roomMembers.get(roomCode);
    room?.delete(userId);
    if (room && room.size === 0) {
      roomMembers.delete(roomCode);
    }

    io.to(roomCode).emit('room-state', {
      participants: Array.from(roomMembers.get(roomCode)?.values() || []),
    });

    const meeting = await findMeetingByRoomCode(roomCode);
    if (meeting) {
      await prisma.meetingParticipant.updateMany({
        where: { meetingId: meeting.id, userId },
        data: { leftAt: new Date() },
      });
    }
  });
});

server.listen(PORT, () => {
  console.log(`API listening on http://localhost:${PORT}`);
});
