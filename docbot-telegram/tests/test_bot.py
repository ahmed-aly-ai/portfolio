"""
اختبارات البوت. بتشتغل من غير إنترنت ومن غير أي مفتاح.

التشغيل:  python -m unittest discover -s tests -v
"""

import sys
import unittest
from pathlib import Path
from types import SimpleNamespace

import httpx
import openai

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import config
import knowledge
import pipeline
import providers
import ratelimit
import texts

KB = knowledge.KnowledgeBase.from_folder(config.DATA_DIR, config.MAX_CHARS_PER_CHUNK)
OWNER_ID = 777001


class FakeClock:
    """ساعة مزيفة عشان نختبر حد الرسائل من غير ما نستنى ساعة حقيقية."""

    def __init__(self):
        self.now = 1_000_000.0

    def __call__(self):
        return self.now


class RetrievalTests(unittest.TestCase):
    """هل البوت بيلاقي الإجابة الصح في ملفات العميل؟"""

    def test_apartment_price_found_in_pdf(self):
        chunks = KB.search("بكام تنظيف شقة 3 أوض؟")
        self.assertTrue(chunks, "المفروض يلاقي جزء من قائمة الأسعار")
        self.assertEqual(chunks[0].source, "prices.pdf")
        self.assertIn("850", chunks[0].text)

    def test_faq_answer_found_in_text_file(self):
        chunks = KB.search("مواعيد العمل إيه؟")
        self.assertTrue(chunks)
        self.assertIn("السبت", chunks[0].text)

    def test_off_topic_question_matches_nothing(self):
        self.assertEqual(KB.search("مين كسب ماتش الأهلي امبارح"), [])


class FallbackTests(unittest.IsolatedAsyncioTestCase):
    """هل البوت بيسلّم السؤال للمالك بدل ما يخترع إجابة؟"""

    def setUp(self):
        self._owner = config.OWNER_CHAT_ID
        config.OWNER_CHAT_ID = OWNER_ID
        self.sent = []
        self.prompt = ""
        self.limiter = ratelimit.RateLimiter(
            per_user_per_hour=config.USER_MESSAGES_PER_HOUR,
            global_per_minute=100,
            global_per_day=1000,
            clock=FakeClock(),
        )
        self.customer = pipeline.Customer(id=555, name="منى", username="mona_test")

    def tearDown(self):
        config.OWNER_CHAT_ID = self._owner

    async def send_owner(self, text):
        self.sent.append(text)

    async def test_grounded_answer_goes_to_customer_only(self):
        def ask(system, user):
            self.prompt = user
            return "شقة 3 أوض بـ 850 جنيه."

        answer = await pipeline.handle_question(
            "بكام تنظيف شقة 3 أوض؟", self.customer, KB, self.limiter, ask=ask, send_owner=self.send_owner
        )
        self.assertEqual(answer, "شقة 3 أوض بـ 850 جنيه.")
        self.assertEqual(self.sent, [], "مفيش داعي نزعج المالك لو البوت عرف يرد")
        self.assertIn("850", self.prompt, "نص الملفات لازم يتبعت مع السؤال")

    async def test_model_says_not_found_forwards_to_owner(self):
        def unsure(system, user):
            return "NOT_FOUND"

        answer = await pipeline.handle_question(
            "بتعملوا صيانة تكييفات؟", self.customer, KB, self.limiter, ask=unsure, send_owner=self.send_owner
        )
        self.assertEqual(answer, texts.FALLBACK)
        self.assertEqual(len(self.sent), 1)
        self.assertIn("بتعملوا صيانة تكييفات؟", self.sent[0])
        self.assertIn("555", self.sent[0])
        self.assertIn("mona_test", self.sent[0])

    async def test_no_match_skips_the_model_and_forwards(self):
        calls = []

        def never(system, user):
            calls.append(1)
            return "أي كلام"

        answer = await pipeline.handle_question(
            "بتعملوا صيانة تكييفات؟", self.customer, KB, self.limiter, ask=never, send_owner=self.send_owner
        )
        self.assertEqual(answer, texts.FALLBACK)
        self.assertEqual(calls, [], "مفيش داعي نصرف نداء للموديل لو مفيش حاجة في الملفات")
        self.assertEqual(len(self.sent), 1)

    async def test_rate_limit_stops_before_calling_model(self):
        calls = []

        def counting(system, user):
            calls.append(1)
            return "رد"

        question = "بكام تنظيف شقة 3 أوض؟"
        for _ in range(config.USER_MESSAGES_PER_HOUR):
            await pipeline.handle_question(
                question, self.customer, KB, self.limiter, ask=counting, send_owner=self.send_owner
            )
        before = len(calls)
        answer = await pipeline.handle_question(
            question, self.customer, KB, self.limiter, ask=counting, send_owner=self.send_owner
        )
        self.assertEqual(answer, texts.RATE_LIMIT)
        self.assertEqual(len(calls), before, "الرسالة الزيادة ما وصلتش للموديل خالص")

    async def test_provider_rate_limit_replies_busy_without_bothering_owner(self):
        def limited(system, user):
            raise providers.RateLimited("429")

        answer = await pipeline.handle_question(
            "بكام تنظيف شقة 3 أوض؟", self.customer, KB, self.limiter, ask=limited, send_owner=self.send_owner
        )
        self.assertEqual(answer, texts.BUSY)
        self.assertEqual(self.sent, [])

    async def test_provider_error_tells_customer_and_alerts_owner(self):
        def broken(system, user):
            raise providers.ProviderError("المفتاح غلط")

        answer = await pipeline.handle_question(
            "بكام تنظيف شقة 3 أوض؟", self.customer, KB, self.limiter, ask=broken, send_owner=self.send_owner
        )
        self.assertEqual(answer, texts.ERROR)
        self.assertEqual(len(self.sent), 1)
        self.assertIn("ProviderError", self.sent[0])


class ProviderTests(unittest.TestCase):
    """التلات مزوّدين ليهم نفس الشكل، والتبديل بينهم سطر واحد."""

    def test_three_adapters_share_one_interface(self):
        self.assertEqual(set(providers.PROVIDERS), {"gemini", "groq", "openai"})
        for name, adapter in providers.PROVIDERS.items():
            self.assertTrue(hasattr(adapter, "complete"), name)
            self.assertTrue(adapter.key_env.endswith("_API_KEY"), name)
            self.assertTrue(adapter.default_model, name)

    def test_each_adapter_points_at_its_own_endpoint(self):
        self.assertIn("generativelanguage", providers.get("gemini").base_url)
        self.assertIn("groq.com", providers.get("groq").base_url)
        self.assertIsNone(providers.get("openai").base_url)

    def test_unknown_provider_is_rejected(self):
        with self.assertRaises(SystemExit):
            providers.get("claude")


class FakeCompletions:
    """بديل عميل OpenAI: بيسجّل اللي اتبعت ويرجّع رد جاهز، من غير أي إنترنت."""

    def __init__(self, reject_new_token_param=False):
        self.calls = []
        self.reject_new_token_param = reject_new_token_param

    def create(self, **kwargs):
        self.calls.append(kwargs)
        if self.reject_new_token_param and "max_completion_tokens" in kwargs:
            raise openai.BadRequestError(
                "unknown parameter",
                response=httpx.Response(400, request=httpx.Request("POST", "https://example.invalid")),
                body=None,
            )
        return SimpleNamespace(
            choices=[SimpleNamespace(message=SimpleNamespace(content="  إجابة جاهزة  "))]
        )


class FakeClient:
    def __init__(self, completions):
        self.chat = SimpleNamespace(completions=completions)


class ProviderCallTests(unittest.TestCase):
    """إن المزوّد فعلًا بيبعت الرسايل للموديل الصح بالشكل الصح."""

    def test_adapter_sends_system_and_user_messages_to_its_model(self):
        completions = FakeCompletions()
        adapter = providers.get("gemini")(api_key="test-key")
        adapter._client = FakeClient(completions)

        answer = adapter.complete("انت مساعد خدمة عملاء", "بكام تنظيف شقة 3 أوض؟")

        self.assertEqual(answer, "إجابة جاهزة")
        call = completions.calls[0]
        self.assertEqual(call["model"], providers.get("gemini").default_model)
        self.assertEqual(call["messages"][0], {"role": "system", "content": "انت مساعد خدمة عملاء"})
        self.assertEqual(call["messages"][1], {"role": "user", "content": "بكام تنظيف شقة 3 أوض؟"})

    def test_falls_back_to_the_old_token_parameter(self):
        completions = FakeCompletions(reject_new_token_param=True)
        adapter = providers.get("groq")(api_key="test-key")
        adapter._client = FakeClient(completions)

        self.assertEqual(adapter.complete("s", "u"), "إجابة جاهزة")
        self.assertEqual(len(completions.calls), 2)
        self.assertIn("max_tokens", completions.calls[1])

    def test_provider_429_becomes_our_own_rate_limit_error(self):
        class AlwaysLimited:
            def create(self, **kwargs):
                raise openai.RateLimitError(
                    "429",
                    response=httpx.Response(429, request=httpx.Request("POST", "https://example.invalid")),
                    body=None,
                )

        adapter = providers.get("openai")(api_key="test-key")
        adapter._client = FakeClient(AlwaysLimited())
        with self.assertRaises(providers.RateLimited):
            adapter.complete("s", "u")


class WiringTests(unittest.TestCase):
    """إن هاندلرز تيليجرام اتسجلوا فعلًا، من غير أي اتصال بالسيرفر."""

    def test_handlers_are_registered(self):
        import bot

        original = config.TELEGRAM_BOT_TOKEN
        config.TELEGRAM_BOT_TOKEN = "123456789:AAFakeTokenForWiringTestOnly_1234567890"
        try:
            app = bot.build_application(KB, ratelimit.RateLimiter(clock=FakeClock()))
        finally:
            config.TELEGRAM_BOT_TOKEN = original

        handlers = app.handlers[0]
        commands = set()
        for handler in handlers:
            commands |= set(getattr(handler, "commands", set()) or set())

        self.assertIn("start", commands)
        self.assertIn("help", commands)
        self.assertIn("id", commands)
        self.assertEqual(len(handlers), 5)  # 3 أوامر + نص + أي حاجة تانية


if __name__ == "__main__":
    unittest.main(verbosity=2)
