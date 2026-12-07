"""
ديمو من غير إنترنت ومن غير أي مفتاح: python run_local_demo.py

بيشغّل نفس الكود اللي البوت بيشغله، بس بموديل وهمي بيرد بإجابات جاهزة،
عشان تشوف شكل المحادثة وشكل الرسالة اللي بتوصل لصاحب المشروع.
"""

import asyncio

import config
import knowledge
import llm
import pipeline
import ratelimit

ANSWERS = {
    "بكام تنظيف شقة 3 أوض؟": "شقة 3 أوض بـ 850 جنيه، والسعر شامل الأدوات ومواد التنظيف.",
    "مواعيد العمل إيه؟": "بنشتغل من السبت للخميس، من 9 الصبح لـ 7 بالليل. الجمعة بمواعيد مسبقة.",
    "طب لو المكان بعيد عن إسكندرية؟": "المناطق بره إسكندرية بزيارة 100 جنيه زيادة على السعر.",
}


def fake_model(system: str, user: str) -> str:
    """بديل الموديل: بيدوّر على السؤال في قاموس الإجابات، ولو مالقهوش بيرجّع NOT_FOUND."""
    for question, answer in ANSWERS.items():
        if question in user:
            return answer
    return llm.NOT_FOUND


async def main() -> None:
    config.OWNER_CHAT_ID = 999000111  # في الديمو بنطبع رسالة المالك بدل ما نبعتها
    index = knowledge.KnowledgeBase.from_folder(config.DATA_DIR, config.MAX_CHARS_PER_CHUNK)
    limiter = ratelimit.RateLimiter(
        per_user_per_hour=config.USER_MESSAGES_PER_HOUR,
        global_per_minute=config.GLOBAL_MESSAGES_PER_MINUTE,
        global_per_day=config.GLOBAL_MESSAGES_PER_DAY,
    )
    customer = pipeline.Customer(id=4820011, name="منى عبد الله", username="mona_a")

    async def send_owner(text: str) -> None:
        print("\n📨 (وصلت لصاحب المشروع على تيليجرام)")
        for line in text.splitlines():
            print("   " + line)
        print()

    print(f"الملفات: {index.describe()}\n")
    questions = [
        "بكام تنظيف شقة 3 أوض؟",
        "مواعيد العمل إيه؟",
        "بتعملوا صيانة تكييفات؟",
        "طب لو المكان بعيد عن إسكندرية؟",
    ]
    for question in questions:
        answer = await pipeline.handle_question(
            question, customer, index, limiter, ask=fake_model, send_owner=send_owner
        )
        print(f"👤 العميل: {question}")
        print(f"🤖 البوت: {answer}\n")


if __name__ == "__main__":
    asyncio.run(main())
