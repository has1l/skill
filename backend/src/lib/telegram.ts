import { User } from '@prisma/client';

interface TelegramButton {
  text: string;
  callback_data: string;
}

interface TelegramInlineKeyboard {
  inline_keyboard: TelegramButton[][];
}

/**
 * Отправка уведомления пользователю через Telegram Bot API
 */
export async function sendTelegramNotification(
  user: User, 
  text: string, 
  buttons?: TelegramButton[][]
): Promise<boolean> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    console.error('TELEGRAM_BOT_TOKEN not configured');
    return false;
  }

  try {
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    const payload: any = {
      chat_id: user.telegramId,
      text: text,
      parse_mode: 'HTML',
    };

    // Добавляем кнопки если они есть
    if (buttons && buttons.length > 0) {
      payload.reply_markup = {
        inline_keyboard: buttons
      };
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    const result = await response.json();
    
    if (!result.ok) {
      console.error('Telegram API error:', result);
      return false;
    }

    return true;
  } catch (error) {
    console.error('Failed to send Telegram notification:', error);
    return false;
  }
}

/**
 * Отправка уведомления о новой заявке с кнопкой "Start Discussion"
 */
export async function sendSessionRequestNotification(
  user: User, 
  fromUser: User, 
  skillTitle?: string, 
  message?: string
): Promise<boolean> {
  const skillText = skillTitle ? ` по навыку "${skillTitle}"` : '';
  const messageText = message ? `\nСообщение: ${message}` : '';
  
  const text = `💬 <b>Новая заявка на сессию${skillText}</b>\n\nОт: @${fromUser.username || fromUser.name || 'пользователя'}${messageText}\n\nНажмите кнопку ниже, чтобы начать обсуждение:`;
  
  const buttons = [
    [
      { text: "💬 Начать обсуждение", callback_data: `start_chat_${Date.now()}` }
    ],
    [
      { text: "📱 Открыть приложение", callback_data: "open_app" }
    ]
  ];

  return await sendTelegramNotification(user, text, buttons);
}

/**
 * Отправка уведомления о назначенном мероприятии с кнопками Accept/Decline
 */
export async function sendEventAssignmentNotification(
  user: User,
  fromUser: User,
  scheduledAt: Date,
  format: string,
  skillTitle?: string
): Promise<boolean> {
  const skillText = skillTitle ? ` по навыку "${skillTitle}"` : '';
  const dateStr = scheduledAt.toLocaleString('ru-RU');
  const formatStr = format === 'ONLINE' ? 'онлайн' : 'офлайн';
  
  const text = `📅 <b>Мероприятие назначено${skillText}</b>\n\n@${fromUser.username || fromUser.name || 'Пользователь'} назначил(а) встречу:\n📅 ${dateStr}\n📍 ${formatStr}\n\nПодтвердите участие:`;
  
  const buttons = [
    [
      { text: "✅ Принять", callback_data: `accept_${Date.now()}` },
      { text: "❌ Отклонить", callback_data: `decline_${Date.now()}` }
    ]
  ];

  return await sendTelegramNotification(user, text, buttons);
}


/**
 * Активировать чат между двумя пользователями
 */
export async function activateChatBetweenUsers(user1: User, user2: User): Promise<boolean> {
  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    console.error('TELEGRAM_BOT_TOKEN not configured');
    return false;
  }

  try {
    // Отправляем команду боту для активации чата
    const url = `https://api.telegram.org/bot${botToken}/sendMessage`;
    
    // Отправляем себе команду (бот должен обработать)
    await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: user1.telegramId,
        text: `/activate_chat ${user1.telegramId} ${user2.telegramId}`
      })
    });

    return true;
  } catch (error) {
    console.error('Failed to activate chat:', error);
    return false;
  }
}
