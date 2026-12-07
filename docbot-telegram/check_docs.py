"""
بيوريك بالظبط النص اللي البوت بيقراه من كل ملف.

شغّله قبل ما تسلّم لعميل: python check_docs.py
لو النص طلع مشوّش أو فاضي، يبقى الملف PDF سكانر (صور) والبوت مش هيقدر يقراه.
"""

import config
import knowledge


def main() -> None:
    print(f"فولدر الملفات: {config.DATA_DIR}\n")
    index = knowledge.KnowledgeBase.from_folder(config.DATA_DIR, config.MAX_CHARS_PER_CHUNK)
    for path in sorted(config.DATA_DIR.iterdir()):
        if not path.is_file() or path.suffix.lower() not in (".pdf", ".txt", ".md"):
            continue
        text = knowledge.read_file(path).strip()
        print("=" * 60)
        print(f"{path.name}  ({len(text)} حرف)")
        print("-" * 60)
        print(text[:600] if text else "⚠️ مفيش نص مقروء في الملف ده (غالبًا سكانر صور)")
        print()
    print("=" * 60)
    print(f"إجمالي: {index.describe()}")


if __name__ == "__main__":
    main()
