"""
قراءة ملفات العميل (PDF أو TXT) وتقطيعها لأجزاء صغيرة والبحث فيها.

مفيش قاعدة بيانات ولا embeddings: بنقسّم الملفات لأجزاء، وبنعدّ كلمات السؤال
الموجودة في كل جزء، والجزء اللي فيه أكبر نسبة من كلمات السؤال هو اللي بيتبعت للموديل.
"""

import math
import re
import unicodedata
from dataclasses import dataclass
from pathlib import Path

# التشكيل والتطويل بيتشالوا عشان "شَقّة" و"شقة" يبقوا نفس الكلمة.
_DIACRITICS = re.compile("[\u0610-\u061a\u064b-\u0652\u0670\u0640]")
# علامات اتجاه بيحطها PDF في النص، وبتلخبط المطابقة لو ما شيلناهاش.
_DIRECTION_MARKS = re.compile("[\u200e\u200f\u202a-\u202e\u2066-\u2069]")
_SPLIT = re.compile(r"[^0-9A-Za-z\u0600-\u06ff]+")

# كلمات مالهاش معنى للبحث: أدوات سؤال وكلام زايد.
_STOP = set(
    """
    من في على عن الى إلى مع او أو و ثم لكن اللي التي الذي هو هي ان أن إن ما لا مش
    ايه إيه ازاي إزاي فين امتى إمتى كام بكام هل ممكن عايز عاوز عايزه عاوزة محتاج
    عاوزين لو سمحت فضلك برجاء عندكم عندك فين فيه فيه عندي انا أنا انت أنت
    please the a an is are do does what how much cost costs price and or to of for
    i we you my your can could would
    """.split()
)

# بادئات عربية بتتعلق بالكلمة: "الأسعار" و"أسعار" و"بالأسعار" كلهم نفس الحاجة.
_PREFIXES = ("وال", "بال", "كال", "فال", "لل", "ال", "و", "ب", "ل", "ف")


def normalize(text: str) -> str:
    """توحيد شكل الحروف: أ إ آ → ا، ى → ي، ة → ه، وشيل التشكيل."""
    # NFKC بيوحّد الحروف اللي PDF بيكتبها في شكل تاني (زي ﺷﻘﺔ).
    text = unicodedata.normalize("NFKC", text)
    text = _DIRECTION_MARKS.sub("", text)
    text = _DIACRITICS.sub("", text)
    for old, new in (("أ", "ا"), ("إ", "ا"), ("آ", "ا"), ("ى", "ي"), ("ة", "ه"), ("ؤ", "و"), ("ئ", "ي")):
        text = text.replace(old, new)
    return text.lower()


def tokens(text: str) -> list:
    """تقطيع النص لكلمات مفيدة بعد التنظيف."""
    out = []
    for raw in _SPLIT.split(normalize(text)):
        if not raw:
            continue
        if len(raw) < 2 and not raw.isdigit():
            continue
        if raw in _STOP:
            continue
        out.append(raw)
    return out


def _variants(token: str) -> set:
    """الكلمة وكل أشكالها بعد شيل البادئة."""
    forms = {token}
    for prefix in _PREFIXES:
        if token.startswith(prefix) and len(token) - len(prefix) >= 3:
            forms.add(token[len(prefix):])
    return forms


@dataclass
class Chunk:
    text: str
    source: str
    terms: set  # كل أشكال الكلمات الموجودة في الجزء

    def label(self) -> str:
        return f"[من ملف: {self.source}]"


def _read_pdf(path: Path) -> str:
    from pypdf import PdfReader

    reader = PdfReader(str(path))
    pages = [(page.extract_text() or "") for page in reader.pages]
    return "\n".join(pages)


def _read_text(path: Path) -> str:
    for encoding in ("utf-8", "cp1256", "latin-1"):
        try:
            return path.read_text(encoding=encoding)
        except UnicodeDecodeError:
            continue
    return path.read_text(encoding="utf-8", errors="replace")


def clean_extracted_text(text: str) -> str:
    """
    تنضيف النص اللي بنطلع بيه من الملفات.

    ملفات PDF العربية بتطلع أحيانًا بحروف متصلة (ﺷﻘﺔ بدل شقة) وبلزق الأرقام في الكلام
    (أوض850)، فبنفك الحروف ونفصل الأرقام عن الحروف قبل ما نبحث أو نبعت النص للموديل.
    """
    text = unicodedata.normalize("NFKC", text)
    text = _DIRECTION_MARKS.sub("", text)
    text = re.sub(r"(?<=[\u0600-\u06ff])(?=\d)|(?<=\d)(?=[\u0600-\u06ff])", " ", text)
    text = re.sub(r"[ \t]{2,}", " ", text)
    return text


def read_file(path: Path) -> str:
    """بيقرأ الملف حسب نوعه. PDF أو نص."""
    if path.suffix.lower() == ".pdf":
        return clean_extracted_text(_read_pdf(path))
    return clean_extracted_text(_read_text(path))


def split_text(text: str, max_chars: int) -> list:
    """
    تقسيم النص لأجزاء.

    السطر سطر في الملفات اللي بنقراها (خصوصًا PDF)، فبنلم السطور مع بعض لحد ما نوصل
    للحجم المسموح، والسطر الفاضي معناه "اقطع هنا". كده السؤال واجابته يفضلوا في نفس الجزء،
    وسطر "شقة 3 أوض: 850 جنيه" ما يتفصلش عن سعره.
    """
    pieces = []
    current = ""
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            if current:
                pieces.append(current)
                current = ""
            continue
        if current and len(current) + len(line) + 1 > max_chars:
            pieces.append(current)
            current = line
        else:
            current = f"{current}\n{line}".strip()
    if current:
        pieces.append(current)

    # لو فيه جزء لسه أطول من الحد (سطر طويل من غير فواصل)، بنكسره بالجمل.
    final = []
    for piece in pieces:
        if len(piece) <= max_chars:
            final.append(piece)
            continue
        buffer = ""
        for sentence in re.split(r"(?<=[.!?؟])\s+", piece):
            if buffer and len(buffer) + len(sentence) + 1 > max_chars:
                final.append(buffer.strip())
                buffer = sentence
            else:
                buffer = f"{buffer} {sentence}".strip()
        if buffer.strip():
            final.append(buffer.strip())
    return [piece for piece in final if piece.strip()]


class KnowledgeBase:
    """كل أجزاء الملفات، مع البحث فيها."""

    def __init__(self, chunks: list):
        self.chunks = chunks
        self.total = len(chunks)
        document_frequency = {}
        for chunk in chunks:
            for term in chunk.terms:
                document_frequency[term] = document_frequency.get(term, 0) + 1
        self.idf = {
            term: math.log(1 + self.total / (1 + count))
            for term, count in document_frequency.items()
        }
        self.max_idf = math.log(1 + self.total) if self.total else 1.0

    @classmethod
    def from_folder(cls, folder, max_chars: int = 700) -> "KnowledgeBase":
        folder = Path(folder)
        chunks = []
        for path in sorted(folder.iterdir()):
            if not path.is_file() or path.name.startswith("."):
                continue
            if path.suffix.lower() not in (".pdf", ".txt", ".md"):
                continue
            text = read_file(path)
            for piece in split_text(text, max_chars):
                terms = set()
                for word in tokens(piece):
                    terms |= _variants(word)
                chunks.append(Chunk(text=piece, source=path.name, terms=terms))
        return cls(chunks)

    def search(self, question: str, top_k: int = 3, min_score: float = 0.34) -> list:
        """بيرجّع الأجزاء اللي فيها أكبر نسبة من كلمات السؤال، أو [] لو مفيش تطابق كافي."""
        question_terms = list(dict.fromkeys(tokens(question)))
        if not question_terms or not self.chunks:
            return []

        weights = {}
        for term in question_terms:
            weight = self.idf.get(term, self.max_idf)
            for form in _variants(term):
                weights[form] = max(weights.get(form, 0.0), weight)
        total_weight = sum(self.idf.get(t, self.max_idf) for t in question_terms)
        if total_weight <= 0:
            return []

        scored = []
        for chunk in self.chunks:
            matched = sum(w for form, w in weights.items() if form in chunk.terms)
            score = matched / total_weight
            if score >= min_score:
                scored.append((score, chunk))
        scored.sort(key=lambda pair: pair[0], reverse=True)
        return [chunk for _score, chunk in scored[:top_k]]

    def describe(self) -> str:
        sources = sorted({chunk.source for chunk in self.chunks})
        return f"{len(sources)} ملف، {self.total} جزء: {', '.join(sources)}"
