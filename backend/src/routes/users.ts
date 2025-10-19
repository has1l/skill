import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authFromInitData } from '../lib/auth.js';

const r = Router();

/**
 * POST /api/me
 * Получить профиль текущего пользователя
 */
r.post('/me', async (req, res) => {
  try {
    const { initData } = req.body;
    const user = await authFromInitData(initData);
    
    res.json({ ok: true, user });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'server error';
    res.status(401).json({ ok: false, error: message });
  }
});

/**
 * GET /api/users/active-chats/:telegramId
 * Получить активный чат для пользователя (для бота)
 */
r.get('/active-chats/:telegramId', async (req, res) => {
  try {
    const telegramId = req.params.telegramId;

    const user = await prisma.user.findUnique({
      where: { telegramId: telegramId }
    });

    if (!user) {
      return res.json({ ok: false });
    }

    const activeSession = await prisma.sessionRequest.findFirst({
      where: {
        OR: [
          { fromUserId: user.id },
          { toUserId: user.id }
        ],
        status: 'NEGOTIATIONS',
        chatActive: true
      },
      include: {
        from: true,
        to: true
      }
    });

    if (!activeSession) {
      return res.json({ ok: false });
    }

    const isFrom = activeSession.fromUserId === user.id;
    const partner = isFrom ? activeSession.to : activeSession.from;

    res.json({
      ok: true,
      chat: {
        request_id: activeSession.id,
        partner_telegram_id: partner.telegramId,
        partner_name: partner.name || partner.username || 'Собеседник'
      }
    });
  } catch (error) {
    console.error('Error getting active chat:', error);
    res.json({ ok: false });
  }
});

export default r;
