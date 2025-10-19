import crypto from 'crypto';
import { prisma } from './prisma.js';
import { User } from '@prisma/client';

/**
 * Проверка подписи initData из Telegram WebApp
 * Алгоритм: HMAC-SHA256("WebAppData", BOT_TOKEN) -> сравнение hash
 */
export function verifyTelegramInitData(initData: string, botToken: string) {
  if (!initData || !botToken) return null;

  const params = new URLSearchParams(initData);
  const receivedHash = params.get('hash');
  if (!receivedHash) return null;

  // data_check_string: все пары кроме hash, отсортированные по ключу
  params.delete('hash');
  const dataCheckString = [...params.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([k, v]) => `${k}=${v}`)
    .join('\n');

  // secret_key = HMAC_SHA256("WebAppData", botToken)
  const secretKey = crypto.createHmac('sha256', 'WebAppData')
    .update(botToken)
    .digest();

  // hex(HMAC_SHA256(data_check_string, secret_key))
  const calcHash = crypto.createHmac('sha256', secretKey)
    .update(dataCheckString)
    .digest('hex');

  if (calcHash !== receivedHash) return null;

  // вернём объект параметров (включая user, auth_date и т.д.)
  const out: Record<string, string> = {};
  for (const [k, v] of params.entries()) out[k] = v;
  return out;
}

/**
 * Верификация initData и получение пользователя из БД
 * @throws Error если верификация не прошла или пользователь не найден
 */
export async function authFromInitData(initData: string): Promise<User> {
  // В режиме разработки (если initData = 'demo' или пустой) используем первого пользователя из базы
  if (!initData || initData === 'demo' || initData === '') {
    console.log('🔧 Development mode: using first user from database');
    const firstUser = await prisma.user.findFirst({
      orderBy: { createdAt: 'asc' }
    });
    
    if (!firstUser) {
      throw new Error('No users found in database');
    }
    
    return firstUser;
  }

  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) {
    throw new Error('bot token missing');
  }

  const data = verifyTelegramInitData(String(initData), botToken);
  if (!data) {
    throw new Error('initData invalid');
  }

  const userJson = data['user'];
  const user = userJson ? JSON.parse(userJson) : null;

  const telegramId: string | null = user?.id != null ? String(user.id) : null;
  if (!telegramId) {
    throw new Error('telegramId missing');
  }

  // Находим пользователя в БД
  const dbUser = await prisma.user.findUnique({
    where: { telegramId }
  });

  if (!dbUser) {
    throw new Error('user not found in database');
  }

  return dbUser;
}

