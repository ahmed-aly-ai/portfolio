"""حد بسيط لعدد الرسائل، عشان شخص واحد ما يحرقش رصيد الـAPI كله."""

import time
from collections import deque


class RateLimiter:
    """
    تلات حدود:
    - حد لكل عميل في الساعة (عشان شخص واحد ما يزعجش البوت).
    - حد للبوت كله في الدقيقة (عشان ما نتعداش حدود المزوّد المجاني).
    - حد للبوت كله في اليوم (سقف التكلفة).

    كله في الذاكرة، فبيتصفّر لو البوت عمل restart. ده مقصود: مش محتاجين قاعدة بيانات لديمو.
    """

    def __init__(
        self,
        per_user_per_hour: int = 15,
        global_per_minute: int = 6,
        global_per_day: int = 300,
        clock=time.time,
    ):
        self.per_user_per_hour = per_user_per_hour
        self.global_per_minute = global_per_minute
        self.global_per_day = global_per_day
        self.clock = clock
        self.users = {}  # user_id -> deque فيها وقت كل رسالة
        self.all_minute = deque()
        self.all_day = deque()
        self.last_reason = ""

    def _trim(self, bucket: deque, now: float, window_seconds: int) -> None:
        while bucket and now - bucket[0] > window_seconds:
            bucket.popleft()

    def allow(self, user_id) -> bool:
        now = self.clock()
        self._trim(self.all_minute, now, 60)
        self._trim(self.all_day, now, 86400)

        if len(self.all_minute) >= self.global_per_minute:
            self.last_reason = "البوت كله وصل لحد الدقيقة"
            return False
        if len(self.all_day) >= self.global_per_day:
            self.last_reason = "البوت كله وصل لحد اليوم"
            return False

        bucket = self.users.setdefault(user_id, deque())
        self._trim(bucket, now, 3600)
        if len(bucket) >= self.per_user_per_hour:
            self.last_reason = "العميل ده وصل حده في الساعة"
            return False

        bucket.append(now)
        self.all_minute.append(now)
        self.all_day.append(now)
        self.last_reason = ""
        return True
