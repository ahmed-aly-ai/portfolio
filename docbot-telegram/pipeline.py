"""
المنطق اللي بيربط كل حاجة مع بعض: حد الرسائل، البحث في الملفات، الرد، والتحويل للمالك.

الفايل ده مستقل عن تيليجرام عن قصد، عشان الاختبارات تشغّله من غير بوت حقيقي.
"""

import logging
from dataclasses import dataclass

import config
import llm
import texts

log = logging.getLogger(__name__)


@dataclass
class Customer:
    id: int
    name: str = ""
    username: str = ""


async def handle_question(question, customer, index, limiter, ask=None, send_owner=None):
    """بيرجّع نص الرد للعميل، وبيبعت للمالك لو البوت مش عارف يرد."""
    if not limiter.allow(customer.id):
        log.info("حد الرسائل اتمسك للعميل %s (%s)", customer.id, limiter.last_reason)
        return texts.RATE_LIMIT

    chunks = index.search(question, config.TOP_K_CHUNKS, config.MIN_MATCH_SCORE)
    reply = llm.answer_question(question, chunks, ask=ask)
    log.info(
        "سؤال من %s | أجزاء مطابقة: %s | تحويل للمالك: %s",
        customer.id,
        len(chunks),
        reply.forward,
    )

    if reply.forward:
        if not config.OWNER_CHAT_ID or send_owner is None:
            log.warning("مفيش OWNER_CHAT_ID، السؤال مش هيتحول للمالك")
        else:
            try:
                await send_owner(texts.owner_note(customer, question, reply.reason))
            except Exception as exc:
                log.error("فشل تحويل السؤال للمالك: %s", type(exc).__name__)

    return reply.text
