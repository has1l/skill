import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

// Импорт роутов
import authRouter from './routes/auth.js';
import usersRouter from './routes/users.js';
import skillsRouter from './routes/skills.js';
import searchRouter from './routes/search.js';
import sessionsRouter from './routes/sessions.js';
import reviewsRouter from './routes/reviews.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const prisma = new PrismaClient();

app.use(cors());
app.use(express.json());

// Health-check
app.get('/health', (_req, res) => res.json({ ok: true }));

/**
 * Проверка подписи initData из Telegram WebApp
 * Алгоритм: HMAC-SHA256("WebAppData", BOT_TOKEN) -> сравнение hash
 */
function verifyTelegramInitData(initData: string, botToken: string) {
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
 * POST /api/auth/telegram
 * Принимает { initData } из WebApp, проверяет подпись и upsert-ит пользователя
 */
app.post('/api/auth/telegram', async (req, res) => {
  const { initData } = req.body || {};
  if (!initData) return res.status(400).json({ ok: false, error: 'initData missing' });

  const botToken = (process.env.TELEGRAM_BOT_TOKEN || '').trim();
  if (!botToken) return res.status(500).json({ ok: false, error: 'bot token missing' });

  try {
    const data = verifyTelegramInitData(String(initData), botToken);
    if (!data) return res.status(401).json({ ok: false, error: 'initData invalid' });

    const userJson = data['user'];
    const user = userJson ? JSON.parse(userJson) : null;

    // Важно: приводим id к строке, т.к. в Prisma поле String
    const telegramId: string | null =
      user?.id != null ? String(user.id) : null;

    const username: string =
      user?.username ||
      [user?.first_name, user?.last_name].filter(Boolean).join(' ') ||
      'unknown';

    if (!telegramId) return res.status(400).json({ ok: false, error: 'telegramId missing' });

    const dbUser = await prisma.user.upsert({
      where: { telegramId },
      update: { username },
      create: { telegramId, username },
    });

    return res.json({
      ok: true,
      user: {
        id: dbUser.id,
        telegramId: dbUser.telegramId,
        username: dbUser.username,
        name: dbUser.name,
        avatarUrl: dbUser.avatarUrl,
        city: dbUser.city,
      },
    });
  } catch (err) {
    console.error('DB error:', err);
    return res.status(500).json({ ok: false, error: 'server error' });
  }
});

// GET-заглушка для удобной проверки в браузере
app.get('/api/auth/telegram', (_req, res) =>
  res.status(405).json({ ok: false, error: 'Use POST with Telegram initData' })
);

// Подключение роутов API
app.use('/api/users', usersRouter);
app.use('/api/skills', skillsRouter);
app.use('/api/search', searchRouter);
app.use('/api/sessions', sessionsRouter);
app.use('/api/reviews', reviewsRouter);

// Раздача статических файлов из public/ для WebApp
const publicPath = path.join(__dirname, '..', 'public');
app.use(express.static(publicPath));

// Fallback для SPA - все неизвестные роуты отдают index.html
app.get('*', (req, res) => {
  // Только если это не API запрос
  if (!req.path.startsWith('/api')) {
    res.sendFile(path.join(publicPath, 'index.html'));
  } else {
    res.status(404).json({ ok: false, error: 'not found' });
  }
});

const PORT = Number(process.env.PORT || 4000);
app.listen(PORT, () => console.log(`✅ API running on :${PORT}`));