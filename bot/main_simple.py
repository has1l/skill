import os, asyncio
from aiogram import Bot, Dispatcher, types
from aiogram.filters import CommandStart, Command
from aiogram.utils.keyboard import InlineKeyboardBuilder
from dotenv import load_dotenv

load_dotenv()

BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN")
WEBAPP_URL = os.getenv("WEBAPP_URL", "https://skilllink.milosecp.beget.tech")
API_URL = os.getenv("API_URL", "http://localhost:4000")

bot = Bot(BOT_TOKEN)
dp = Dispatcher()

# Хранилище активных чатов: { telegram_id_str: partner_telegram_id_str }
active_chats = {}

async def get_partner_for_user(telegram_id: str):
    """Получить партнера для пользователя из API"""
    try:
        import aiohttp
        async with aiohttp.ClientSession() as session:
            async with session.get(f"{API_URL}/api/users/active-chats/{telegram_id}") as response:
                if response.status == 200:
                    data = await response.json()
                    if data.get('ok') and data.get('chat'):
                        return data['chat']['partner_telegram_id']
        return None
    except Exception as e:
        print(f"Error getting partner for user {telegram_id}: {e}")
        return None

@dp.message(CommandStart())
async def start(m: types.Message):
    kb = InlineKeyboardBuilder()
    kb.row(types.InlineKeyboardButton(
        text="Открыть приложение",
        web_app=types.WebAppInfo(url=WEBAPP_URL)
    ))
    await m.answer(
        "👋 Добро пожаловать в SkillLink!\n\n"
        "Обменивайтесь навыками и знаниями с другими людьми.",
        reply_markup=kb.as_markup()
    )

@dp.message()
async def handle_message(message: types.Message):
    """Пересылка сообщений между пользователями"""
    user_id = str(message.from_user.id)
    partner_id = None
    
    # Сначала проверяем кеш
    if user_id in active_chats:
        partner_id = active_chats[user_id]
    else:
        # Если нет в кеше, получаем из API
        partner_id = await get_partner_for_user(user_id)
        if partner_id:
            # Кешируем результат
            active_chats[user_id] = partner_id
            active_chats[partner_id] = user_id
    
    if partner_id:
        from_name = message.from_user.first_name or message.from_user.username or "Собеседник"
        
        try:
            # Пересылаем сообщение партнеру
            await bot.send_message(
                partner_id,
                f"💬 <b>{from_name}:</b>\n\n{message.text}",
                parse_mode="HTML"
            )
            
            # Подтверждаем отправку
            await message.reply(
                "✅ Отправлено",
                parse_mode="HTML"
            )
        except Exception as e:
            print(f"Ошибка отправки: {e}")
            await message.reply(
                "❌ Не удалось отправить сообщение",
                parse_mode="HTML"
            )
    else:
        # Нет активного чата - говорим использовать /start
        await message.reply(
            "👋 Используйте /start для открытия приложения.\n\n"
            "Временный чат активируется автоматически при принятии заявки.",
            parse_mode="HTML"
        )

# Webhook для активации чатов из backend
@dp.message(Command("activate_chat"))
async def activate_chat_command(message: types.Message):
    """Команда для активации чата (вызывается из backend)"""
    # Формат: /activate_chat USER1_TELEGRAM_ID USER2_TELEGRAM_ID
    try:
        parts = message.text.split()
        if len(parts) == 3:
            user1_id = parts[1]
            user2_id = parts[2]
            
            active_chats[user1_id] = user2_id
            active_chats[user2_id] = user1_id
            
            await message.reply(f"✅ Чат активирован между {user1_id} и {user2_id}")
        else:
            await message.reply("Использование: /activate_chat USER1_ID USER2_ID")
    except Exception as e:
        await message.reply(f"Ошибка: {e}")

async def main():
    print("🤖 Бот запускается...")
    print(f"🌐 WebApp URL: {WEBAPP_URL}")
    await dp.start_polling(bot)

if __name__ == "__main__":
    asyncio.run(main())

