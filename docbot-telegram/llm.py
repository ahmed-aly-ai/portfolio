"""
التعامل مع موديل الذكاء الاصطناعي: بنجهّز البرومبت، وبنقرر لو الإجابة مش في الملفات.

المزوّد نفسه (جيميني / Groq / OpenAI) في providers.py، والاختيار من config.py.
"""

import logging
from dataclasses import dataclass

import config
import providers
import texts

log = logging.getLogger(__name__)

SYSTEM_PROMPT = """انت مساعد خدمة عملاء لـ {business} وبتتكلم مع عملاء حقيقيين على تيليجرام.

قواعد لازم تلتزم بيها:
1. جاوب من النص المرفق بس. ممنوع تخترع سعر أو ميعاد أو وعد مش مكتوب فيه.
2. لو الإجابة مش موجودة في النص، أو مش متأكد منها، اكتب كلمة واحدة بس: NOT_FOUND
3. الرد قصير: من سطر لثلاث سطور، ودود وبسيط، من غير مقدمات ولا اعتذار زايد.
4. رد بنفس لغة العميل: عربي مصري عامي لو كتب عربي، وإنجليزي لو كتب إنجليزي.
5. متقولش إنك موديل ولا تشرح إزاي شغال."""

NOT_FOUND = "NOT_FOUND"

_provider = None


def get_provider():
    """المزوّد بيتعمل مرة واحدة وبعدها بيتعاد استخدامه."""
    global _provider
    if _provider is None:
        _provider = config.build_provider()
    return _provider


@dataclass
class Reply:
    text: str  # اللي هيتبعت للعميل
    forward: bool = False  # هل محتاج نبعت السؤال لصاحب المشروع؟
    reason: str = ""  # سبب التحويل، بيتكتب في الرسالة للمالك


def build_prompt(question: str, chunks: list) -> str:
    context = "\n\n".join(f"{chunk.label()}\n{chunk.text}" for chunk in chunks)
    return (
        f"سؤال العميل:\n{question}\n\n"
        f"النص المتاح من ملفات {config.BUSINESS_NAME}:\n{context}"
    )


def call_model(system: str, user: str) -> str:
    return get_provider().complete(system, user)


def answer_question(question: str, chunks: list, ask=None) -> Reply:
    """
    بياخد السؤال والأجزاء اللي لقيناها في الملفات، ويرجّع رد جاهز للعميل.
    لو مفيش أجزاء، أو الموديل قال NOT_FOUND، بيرجّع رد صادق + طلب تحويل للمالك.
    """
    ask = ask or call_model

    # مفيش حاجة قريبة من السؤال في الملفات: مش بنصرف فلوس على نداء للموديل أصلاً.
    if not chunks:
        return Reply(texts.FALLBACK, forward=True, reason="مفيش حاجة في الملفات قريبة من السؤال")

    try:
        raw = ask(SYSTEM_PROMPT.format(business=config.BUSINESS_NAME), build_prompt(question, chunks))
    except providers.RateLimited:
        log.warning("المزوّد رفض الطلب بسبب حدود الاستخدام")
        return Reply(texts.BUSY, forward=False, reason="حد استخدام المزوّد")
    except providers.ProviderError as exc:
        log.error("مشكلة في المزوّد: %s", exc)
        return Reply(
            texts.ERROR,
            forward=True,
            reason=f"خطأ في الاتصال بالمزوّد ({type(exc).__name__})",
        )

    if not raw or NOT_FOUND in raw.upper():
        return Reply(texts.FALLBACK, forward=True, reason="الموديل مالاقاش الإجابة في الملفات")

    return Reply(raw, forward=False)
