"""
كل إعدادات البوت في الملف ده. عدّل من القسم اللي تحت وبس، ومش محتاج تلمس باقي الملفات.
"""

import os
from pathlib import Path

import providers

# python-dotenv بيقرأ ملف .env اللي جنب الكود ويحط اللي فيه في متغيرات البيئة.
try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # لو المكتبة مش متسطبة، البوت هيشتغل بالمتغيرات اللي في النظام
    pass


# ============================ الإعدادات ============================

# 1) مين اللي بيدّي الإجابات: "gemini" أو "groq" أو "openai".
#    التبديل = تغيير الكلمة دي بس + حط مفتاح المزوّد الجديد في .env
PROVIDER_NAME = "gemini"

# 2) اسم البوت في ردوده، واسم الفولدر اللي فيه ملفات العميل.
BUSINESS_NAME = "لمعة"
DATA_DIR = Path(__file__).parent / "data"

# 3) إعدادات البحث في الملفات.
MAX_CHARS_PER_CHUNK = 400  # أكبر حجم للجزء الواحد اللي بيتاخد من الملف
TOP_K_CHUNKS = 3  # كام جزء يتاخد من الملفات ويتحط للموديل
MIN_MATCH_SCORE = 0.34  # أقل نسبة تشابه. تحت كده البوت بيعتبر إن الإجابة مش في الملفات

# 4) إعدادات الحدود عشان الاستهلاك ما يتوهش منك.
MAX_ANSWER_TOKENS = 220  # أطول رد ممكن من الموديل
USER_MESSAGES_PER_HOUR = 15  # أقصى عدد رسائل للعميل الواحد في الساعة
GLOBAL_MESSAGES_PER_MINUTE = 4  # أقصى عدد رسائل للبوت كله في الدقيقة
GLOBAL_MESSAGES_PER_DAY = 200  # أقصى عدد رسائل للبوت كله في اليوم

# 5) المتغيرات السرية. بتتقرأ من .env ومش بتتكتب في الكود.
TELEGRAM_BOT_TOKEN = os.getenv("TELEGRAM_BOT_TOKEN", "").strip()


def _owner_id() -> int:
    raw = os.getenv("OWNER_CHAT_ID", "").strip()
    return int(raw) if raw.lstrip("-").isdigit() else 0


OWNER_CHAT_ID = _owner_id()

# =====================================================================


# المزوّد المختار من providers.py، والموديل بتاعه.
ADAPTER = providers.get(PROVIDER_NAME)
LLM_MODEL = os.getenv("LLM_MODEL", "").strip() or ADAPTER.default_model
LLM_API_KEY = os.getenv(ADAPTER.key_env, "").strip()


def build_provider():
    """بينشئ المزوّد المختار بالمفتاح والموديل اللي فوق."""
    return ADAPTER(api_key=LLM_API_KEY, model=LLM_MODEL, max_tokens=MAX_ANSWER_TOKENS)


def check_settings() -> None:
    """يتأكد إن كل حاجة مطلوبة موجودة قبل ما البوت يبدأ، ورسالة الخطأ بالعربي."""
    problems = []
    if not TELEGRAM_BOT_TOKEN:
        problems.append("TELEGRAM_BOT_TOKEN ناقص (توكن البوت من @BotFather)")
    if not LLM_API_KEY:
        problems.append(f"{ADAPTER.key_env} ناقص (مفتاح {PROVIDER_NAME})")
    if not DATA_DIR.is_dir():
        problems.append(f"فولدر الملفات مش موجود: {DATA_DIR}")
    if problems:
        raise SystemExit(
            "مش قادر أشغّل البوت:\n- " + "\n- ".join(problems) + "\n\nشوف ملف .env.example"
        )
