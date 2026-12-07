"""
المزوّدين اللي بيدّوا الإجابات.

كلهم ليهم نفس الشكل بالظبط: complete(system, user) وبترجّع نص.
عشان كده تبديل المزوّد = تغيير سطر واحد في config.py، من غير ما تلمس باقي الكود.

التلاتة بيتكلموا نفس طريقة OpenAI (chat completions)، وده اللي بيخلّي التبديل سهل.
"""

import openai


class ProviderError(Exception):
    """أي مشكلة في المزوّد: الشبكة، المفتاح، أو الموديل."""


class RateLimited(ProviderError):
    """المزوّد رفض الطلب بسبب حدود الاستخدام (429)."""


class OpenAICompatibleProvider:
    """الأساس المشترك. كل مزوّد بيحدد اسمه ومفتاحه وعنوانه وموديله وبس."""

    name = ""
    key_env = ""  # اسم المتغير اللي فيه المفتاح في .env
    default_model = ""
    base_url = None

    def __init__(self, api_key: str, model: str = "", max_tokens: int = 220, timeout: float = 30.0):
        self.api_key = api_key
        self.model = model or self.default_model
        self.max_tokens = max_tokens
        self.timeout = timeout
        self._client = None

    def _make_client(self):
        kwargs = {"api_key": self.api_key, "timeout": self.timeout, "max_retries": 1}
        if self.base_url:
            kwargs["base_url"] = self.base_url
        return openai.OpenAI(**kwargs)

    def _create(self, params: dict):
        # أغلب المزوّدين بيستخدموا الاسم الجديد، وبعضهم لسه على القديم.
        try:
            return self._client.chat.completions.create(
                max_completion_tokens=self.max_tokens, **params
            )
        except openai.BadRequestError:
            return self._client.chat.completions.create(max_tokens=self.max_tokens, **params)

    def complete(self, system: str, user: str) -> str:
        if self._client is None:
            self._client = self._make_client()
        params = {
            "model": self.model,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "temperature": 0.2,
        }
        try:
            response = self._create(params)
        except openai.RateLimitError as exc:
            raise RateLimited("المزوّد رفض الطلب: حدود الاستخدام") from exc
        except Exception as exc:  # مفتاح غلط، موديل غلط، نت وقع، إلخ
            raise ProviderError(f"{type(exc).__name__}: {exc}") from exc
        return (response.choices[0].message.content or "").strip()


class GeminiProvider(OpenAICompatibleProvider):
    """جوجل جيميني من Google AI Studio. الخطة المجانية مش محتاجة كارت."""

    name = "gemini"
    key_env = "GEMINI_API_KEY"
    default_model = "gemini-3.1-flash-lite"
    base_url = "https://generativelanguage.googleapis.com/v1beta/openai/"


class GroqProvider(OpenAICompatibleProvider):
    """Groq. سريع جدًا وسخي في الخطة المجانية، بس التسجيل منه ممكن يتقفل في بلاد معينة."""

    name = "groq"
    key_env = "GROQ_API_KEY"
    default_model = "openai/gpt-oss-120b"
    base_url = "https://api.groq.com/openai/v1"


class OpenAIProvider(OpenAICompatibleProvider):
    """OpenAI. مدفوع بالتوكن، ومفيهوش خطة مجانية."""

    name = "openai"
    key_env = "OPENAI_API_KEY"
    default_model = "gpt-6-luna"
    base_url = None


PROVIDERS = {cls.name: cls for cls in (GeminiProvider, GroqProvider, OpenAIProvider)}


def get(name: str):
    if name not in PROVIDERS:
        raise SystemExit(
            f'المزوّد "{name}" مش موجود. اختار واحد من: {", ".join(PROVIDERS)}'
        )
    return PROVIDERS[name]
