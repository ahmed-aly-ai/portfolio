"""
نقطة التشغيل: python bot.py

بيربط تيليجرام بالمنطق اللي في pipeline.py. مفيش أي منطق ذكي هنا.
"""

import logging

from telegram import Update
from telegram.constants import ChatAction
from telegram.ext import Application, CommandHandler, ContextTypes, MessageHandler, filters

import config
import knowledge
import pipeline
import ratelimit
import texts

log = logging.getLogger("docbot")


def build_application(index, limiter) -> Application:
    async def start(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
        await update.message.reply_text(texts.WELCOME)

    async def help_command(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
        await update.message.reply_text(texts.HELP)

    async def chat_id(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
        # صاحب المشروع بيبعتها مرة واحدة عشان يعرف يحط OWNER_CHAT_ID في .env
        await update.message.reply_text(f"آيدي الشات ده: {update.effective_chat.id}")

    async def on_text(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
        message = update.message
        customer = pipeline.Customer(
            id=message.from_user.id,
            name=(message.from_user.full_name or "").strip(),
            username=message.from_user.username or "",
        )
        await context.bot.send_chat_action(chat_id=message.chat_id, action=ChatAction.TYPING)

        async def send_owner(text: str) -> None:
            await context.bot.send_message(chat_id=config.OWNER_CHAT_ID, text=text)

        answer = await pipeline.handle_question(
            message.text, customer, index, limiter, send_owner=send_owner
        )
        await message.reply_text(answer)

    async def on_other(update: Update, context: ContextTypes.DEFAULT_TYPE) -> None:
        await update.message.reply_text(texts.UNSUPPORTED)

    app = Application.builder().token(config.TELEGRAM_BOT_TOKEN).build()
    app.add_handler(CommandHandler("start", start))
    app.add_handler(CommandHandler("help", help_command))
    app.add_handler(CommandHandler("id", chat_id))
    app.add_handler(MessageHandler(filters.TEXT & ~filters.COMMAND, on_text))
    app.add_handler(MessageHandler(~filters.TEXT & ~filters.COMMAND, on_other))
    return app


def main() -> None:
    logging.basicConfig(format="%(asctime)s %(levelname)s %(message)s", level=logging.INFO)
    config.check_settings()

    index = knowledge.KnowledgeBase.from_folder(config.DATA_DIR, config.MAX_CHARS_PER_CHUNK)
    log.info("الملفات المحمّلة: %s", index.describe())

    if not config.OWNER_CHAT_ID:
        log.warning(
            "OWNER_CHAT_ID فاضي: الأسئلة اللي البوت مش عارفها مش هتتحول. "
            "ابعت /id للبوت وحط الرقم في .env"
        )

    limiter = ratelimit.RateLimiter(
        per_user_per_hour=config.USER_MESSAGES_PER_HOUR,
        global_per_minute=config.GLOBAL_MESSAGES_PER_MINUTE,
        global_per_day=config.GLOBAL_MESSAGES_PER_DAY,
    )
    app = build_application(index, limiter)
    log.info("البوت شغال | المزوّد: %s | الموديل: %s", config.LLM_PROVIDER, config.LLM_MODEL)
    app.run_polling(drop_pending_updates=True)


if __name__ == "__main__":
    main()
