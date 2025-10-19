import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { authFromInitData } from '../lib/auth.js';
import { sendTelegramNotification, activateChatBetweenUsers } from '../lib/telegram.js';

const r = Router();

/**
 * POST /api/sessions/request
 * Создать заявку на сессию
 */
r.post('/request', async (req, res) => {
  try {
    const { initData, toUserId, skillId, message } = req.body;
    const fromUser = await authFromInitData(initData);

    if (!toUserId) {
      return res.status(400).json({ ok: false, error: 'toUserId required' });
    }

    // Проверяем, что получатель существует
    const toUser = await prisma.user.findUnique({
      where: { id: Number(toUserId) }
    });

    if (!toUser) {
      return res.status(404).json({ ok: false, error: 'recipient not found' });
    }

    // Создаем заявку
    const sessionRequest = await prisma.sessionRequest.create({
      data: {
        fromUserId: fromUser.id,
        toUserId: Number(toUserId),
        status: 'PENDING',
        events: {
          create: {
            userId: fromUser.id,
            type: 'PROPOSAL',
            payload: {
              text: message || 'Хочу обменяться навыками',
              skillId: skillId || null
            }
          }
        }
      },
      include: {
        from: true,
        to: true,
        events: true
      }
    });

    // Отправляем уведомление получателю
    const notificationText = `💬 <b>Новая заявка на сессию</b>\n\nОт: @${fromUser.username || fromUser.name || 'пользователя'}\n${message ? `Сообщение: ${message}` : ''}\n\nОткройте приложение: https://skilllink.milosecp.beget.tech`;
    
    await sendTelegramNotification(toUser, notificationText);

    return res.json({ ok: true, request: sessionRequest });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'server error';
    return res.status(400).json({ ok: false, error: message });
  }
});

/**
 * POST /api/sessions/respond
 * Принять или отклонить заявку
 */
r.post('/respond', async (req, res) => {
  try {
    const { initData, requestId, action } = req.body;
    const user = await authFromInitData(initData);

    if (!requestId || !action) {
      return res.status(400).json({ ok: false, error: 'requestId and action required' });
    }

    if (action !== 'accept' && action !== 'decline') {
      return res.status(400).json({ ok: false, error: 'action must be accept or decline' });
    }

    // Проверяем, что заявка существует и адресована текущему пользователю
    const request = await prisma.sessionRequest.findUnique({
      where: { id: Number(requestId) },
      include: { from: true, to: true }
    });

    if (!request) {
      return res.status(404).json({ ok: false, error: 'request not found' });
    }

    if (request.toUserId !== user.id) {
      return res.status(403).json({ ok: false, error: 'forbidden: not your request' });
    }

    // Обновляем статус
    const newStatus = action === 'accept' ? 'AGREED' : 'REJECTED';
    const eventType = action === 'accept' ? 'ACCEPT' : 'REJECT';

    const updatedRequest = await prisma.sessionRequest.update({
      where: { id: Number(requestId) },
      data: {
        status: newStatus,
        agreedAt: action === 'accept' ? new Date() : null,
        events: {
          create: {
            userId: user.id,
            type: eventType,
            payload: {}
          }
        }
      },
      include: {
        from: true,
        to: true,
        events: true
      }
    });

    // Отправляем уведомления обоим пользователям
    if (action === 'accept') {
      // Активируем чат между пользователями в боте
      await activateChatBetweenUsers(request.from, request.to);
      
      // User1 (автор заявки)
      await sendTelegramNotification(request.from, 
        `✅ <b>Заявка принята!</b>\n\n@${user.username || user.name || 'Пользователь'} принял(а) вашу заявку.\n\n💬 <b>Временный чат активирован!</b>\n\nТеперь просто пишите сообщения в этот чат - они будут пересылаться собеседнику.\n\nДля назначения встречи откройте приложение.`
      );
      
      // User2 (принявший заявку)
      await sendTelegramNotification(request.to, 
        `✅ <b>Вы приняли заявку!</b>\n\n💬 <b>Временный чат активирован!</b>\n\nТеперь просто пишите сообщения в этот чат для обсуждения деталей встречи.\n\nДля назначения встречи откройте приложение.`
      );
    } else {
      await sendTelegramNotification(request.from, 
        `❌ <b>Заявка отклонена</b>\n\n@${user.username || user.name || 'Пользователь'} отклонил(а) вашу заявку.`
      );
    }

    return res.json({ ok: true, request: updatedRequest });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'server error';
    return res.status(400).json({ ok: false, error: message });
  }
});

/**
 * GET /api/sessions/my
 * Получить заявки текущего пользователя (входящие и исходящие)
 */
r.get('/my', async (req, res) => {
  try {
    const initData = req.query.initData as string;
    const user = await authFromInitData(initData);

    // Входящие заявки (адресованные мне)
    const incoming = await prisma.sessionRequest.findMany({
      where: { toUserId: user.id },
      include: {
        from: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            city: true,
            telegramId: true
          }
        },
        skill: {
          select: {
            id: true,
            title: true,
            mode: true
          }
        },
        events: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Исходящие заявки (отправленные мной)
    const outgoing = await prisma.sessionRequest.findMany({
      where: { fromUserId: user.id },
      include: {
        to: {
          select: {
            id: true,
            username: true,
            name: true,
            avatarUrl: true,
            city: true,
            telegramId: true
          }
        },
        skill: {
          select: {
            id: true,
            title: true,
            mode: true
          }
        },
        events: true
      },
      orderBy: { createdAt: 'desc' }
    });

    // Группируем по статусам
    const incomingByStatus = {
      pending: incoming.filter(s => s.status === 'PENDING'),
      negotiations: incoming.filter(s => s.status === 'NEGOTIATIONS'),
      scheduled: incoming.filter(s => s.status === 'SCHEDULED'),
      confirmed: incoming.filter(s => s.status === 'CONFIRMED'),
      active: incoming.filter(s => s.status === 'ACTIVE'),
      waiting_complete: incoming.filter(s => s.status === 'WAITING_COMPLETE'),
      completed: incoming.filter(s => s.status === 'COMPLETED'),
      cancelled: incoming.filter(s => s.status === 'CANCELLED')
    };

    const outgoingByStatus = {
      pending: outgoing.filter(s => s.status === 'PENDING'),
      negotiations: outgoing.filter(s => s.status === 'NEGOTIATIONS'),
      scheduled: outgoing.filter(s => s.status === 'SCHEDULED'),
      confirmed: outgoing.filter(s => s.status === 'CONFIRMED'),
      active: outgoing.filter(s => s.status === 'ACTIVE'),
      waiting_complete: outgoing.filter(s => s.status === 'WAITING_COMPLETE'),
      completed: outgoing.filter(s => s.status === 'COMPLETED'),
      cancelled: outgoing.filter(s => s.status === 'CANCELLED')
    };

    return res.json({
      ok: true,
      incoming: incomingByStatus,
      outgoing: outgoingByStatus
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'server error';
    return res.status(401).json({ ok: false, error: message });
  }
});

export default r;



