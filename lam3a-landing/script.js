/* =========================================================
   لمعة — سكربت الصفحة
   كل حاجة هنا Vanilla JS، من غير أي مكتبات.
   ========================================================= */
(function () {
  "use strict";

  /* =========================================================
     1) رابط Google Apps Script — المكان الوحيد اللي تعدله
     ---------------------------------------------------------
     خطوات بسيطة:
       • اعمل Google Sheet جديد، وبعدها Extensions ← Apps Script.
       • الصق كود الملف apps-script/Code.gs (الموجود في نفس الفولدر).
       • Deploy ← New deployment ← Web app
         - Execute as: Me
         • Who has access: Anyone
       • هتاخد رابط شكله:
         https://script.google.com/macros/s/AKfy.../exec
       • الزقه هنا بدل النص اللي تحت، وخلاص. الفورم بيبعت عليه مباشرة.
     ========================================================= */
  var LEADS_ENDPOINT = "PASTE_YOUR_APPS_SCRIPT_WEB_APP_URL_HERE";

  /* =========================================================
     2) أدوات مساعدة
     ========================================================= */
  var PLACEHOLDER_HINT = "PASTE_YOUR";

  function isConfigured() {
    return LEADS_ENDPOINT.indexOf(PLACEHOLDER_HINT) === -1 &&
           /^https?:\/\//.test(LEADS_ENDPOINT);
  }

  // تحويل الأرقام العربية (٠١٢) والفارسية (۰۱۲) لأرقام إنجليزية
  function toLatinDigits(value) {
    return String(value)
      .replace(/[\u0660-\u0669]/g, function (d) {
        return String(d.charCodeAt(0) - 0x0660);
      })
      .replace(/[\u06F0-\u06F9]/g, function (d) {
        return String(d.charCodeAt(0) - 0x06F0);
      });
  }

  // توحيد رقم الموبايل المصري لصيغة 01xxxxxxxxx
  function normalizePhone(raw) {
    var s = toLatinDigits(raw).replace(/[\s\-()\.]/g, "");
    if (s.indexOf("+20") === 0) s = "0" + s.slice(3);
    else if (s.indexOf("0020") === 0) s = "0" + s.slice(4);
    else if (s.indexOf("20") === 0 && s.length === 12) s = "0" + s.slice(2);
    else if (s.length === 10 && s.indexOf("1") === 0) s = "0" + s;
    return s;
  }

  var EG_MOBILE = /^01[0125]\d{8}$/;

  function cleanText(value) {
    return String(value == null ? "" : value).replace(/\s+/g, " ").trim();
  }

  /* =========================================================
     3) الفورم: التحقق من البيانات
     ========================================================= */
  var form = document.getElementById("lead-form");
  if (!form) return;

  var fields = {
    name: document.getElementById("name"),
    phone: document.getElementById("phone"),
    service: document.getElementById("service"),
    area: document.getElementById("area"),
    notes: document.getElementById("notes"),
    website: document.getElementById("website")
  };

  var submitBtn = document.getElementById("submit-btn");
  var statusEl = document.getElementById("form-status");
  var sentCard = document.getElementById("lead-sent");
  var sentText = document.getElementById("sent-text");
  var sendAnother = document.getElementById("send-another");

  function setError(input, message) {
    var field = input.closest(".field");
    var box = field ? field.querySelector(".error") : null;
    if (field) field.classList.toggle("has-error", Boolean(message));
    if (box) box.textContent = message || "";
    input.setAttribute("aria-invalid", message ? "true" : "false");
  }

  function validators() {
    return {
      name: function () {
        var v = cleanText(fields.name.value);
        if (!v) return "اكتب اسمك الأول، عشان نعرف ننادي عليك.";
        if (v.length < 3) return "الاسم قصير أوي، اكتب الاسم كامل.";
        if (!/[\u0621-\u064Aa-zA-Z]/.test(v)) return "الاسم لازم يكون حروف، مش أرقام أو رموز.";
        return "";
      },
      phone: function () {
        var raw = cleanText(fields.phone.value);
        if (!raw) return "محتاجين رقم الموبايل عشان نكلمك.";
        var phone = normalizePhone(raw);
        if (!/^\d+$/.test(phone)) return "الرقم فيه حروف أو رموز. اكتب أرقام بس.";
        if (!EG_MOBILE.test(phone)) return "الرقم مش مظبوط. لازم 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.";
        return "";
      },
      service: function () {
        if (!fields.service.value) return "اختار نوع الخدمة اللي محتاجها.";
        return "";
      }
    };
  }

  function validateAll() {
    var rules = validators();
    var firstInvalid = null;
    Object.keys(rules).forEach(function (key) {
      var message = rules[key]();
      setError(fields[key], message);
      if (message && !firstInvalid) firstInvalid = fields[key];
    });
    return firstInvalid;
  }

  // تحقق أثناء الكتابة: بنشيل الخطأ بس، مش بنطلع أخطاء جديدة قبل أول إرسال
  Object.keys(fields).forEach(function (key) {
    var input = fields[key];
    if (!input) return;
    input.addEventListener("input", function () {
      var field = input.closest(".field");
      if (field && field.classList.contains("has-error")) setError(input, "");
      if (statusEl.textContent) {
        statusEl.textContent = "";
        statusEl.className = "form-status";
      }
    });
    input.addEventListener("blur", function () {
      var rules = validators()[key];
      if (rules && input.value.trim()) setError(input, rules());
    });
  });

  /* =========================================================
     4) الإرسال للـ Apps Script
     ========================================================= */
  function sendLead(payload) {
    var body = JSON.stringify(payload);

    return fetch(LEADS_ENDPOINT, {
      method: "POST",
      // text/plain بيخلي الطلب "simple request" فالمتصفح ميعملش preflight
      headers: { "Content-Type": "text/plain;charset=utf-8" },
      body: body
    })
      .then(function (response) {
        if (!response.ok) throw new Error("HTTP " + response.status);
        return response.text();
      })
      .then(function (text) {
        var data = null;
        try { data = JSON.parse(text); } catch (e) { /* رد مش JSON، بنعتبره نجاح */ }
        if (data && data.ok === false) {
          throw new Error(data.error || "السيرفر رفض الطلب");
        }
        return { ok: true };
      })
      .catch(function (error) {
        // لو المتصفح منع قراءة الرد (CORS)، بنبعت تاني من غير قراءة الرد.
        // الأخطاء التانية (زي 4xx/5xx) بترجع كفشل مباشرة.
        if (!(error instanceof TypeError)) {
          return { ok: false, error: error };
        }
        return fetch(LEADS_ENDPOINT, {
          method: "POST",
          mode: "no-cors",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: body
        }).then(function () {
          return { ok: true, opaque: true };
        }).catch(function (secondError) {
          return { ok: false, error: secondError };
        });
      });
  }

  function setLoading(isLoading) {
    submitBtn.classList.toggle("is-loading", isLoading);
    submitBtn.disabled = isLoading;
    submitBtn.setAttribute("aria-busy", isLoading ? "true" : "false");
    submitBtn.querySelector(".btn-label").textContent = isLoading ? "بنبعت…" : "ابعت الطلب";
  }

  function showStatus(message, type) {
    statusEl.textContent = message || "";
    statusEl.className = "form-status" + (type ? " is-" + type : "");
  }

  function showSent(name) {
    var firstName = cleanText(name).split(" ")[0] || "";
    if (firstName) {
      sentText.innerHTML = "شكرًا <strong></strong>. هنكلمك خلال ساعة في مواعيد العمل نأكد الميعاد والسعر.";
      sentText.querySelector("strong").textContent = "يا " + firstName;
    }
    form.hidden = true;
    sentCard.hidden = false;
    sentCard.scrollIntoView({ behavior: "smooth", block: "center" });
  }

  form.addEventListener("submit", function (event) {
    event.preventDefault();

    var firstInvalid = validateAll();
    if (firstInvalid) {
      showStatus("فيه بيانات محتاجة تصحيح قبل الإرسال.", "error");
      firstInvalid.focus();
      return;
    }

    // فخ السبام: لو الحقل المخفي اتملا، بنقفل بهدوء من غير ما نبعت
    if (fields.website && fields.website.value) {
      showSent(fields.name.value);
      return;
    }

    if (!isConfigured()) {
      showStatus("الفورم جاهز، بس لسه مش متوصل بـ Google Sheet. راجع README (خطوة الـ Apps Script).", "info");
      return;
    }

    var payload = {
      name: cleanText(fields.name.value),
      phone: normalizePhone(fields.phone.value),
      service: fields.service.value,
      area: fields.area ? fields.area.value : "",
      notes: fields.notes ? cleanText(fields.notes.value).slice(0, 400) : "",
      page: location.href,
      ua: navigator.userAgent,
      sentAt: new Date().toISOString(),
      website: ""
    };

    setLoading(true);
    showStatus("");

    sendLead(payload).then(function (result) {
      setLoading(false);
      if (result.ok) {
        showSent(payload.name);
        form.reset();
      } else {
        showStatus("مقدرناش نبعت الطلب. جرّب تاني، أو كلمنا على 0100 123 4567.", "error");
        if (window.console && console.warn) console.warn("Lead send failed:", result.error);
      }
    });
  });

  if (sendAnother) {
    sendAnother.addEventListener("click", function () {
      sentCard.hidden = true;
      form.hidden = false;
      showStatus("");
      fields.name.focus();
    });
  }

  /* =========================================================
     5) لمسات الواجهة: ظل الهيدر + ظهور العناصر
     ========================================================= */
  var header = document.getElementById("site-header");
  if (header) {
    var onScroll = function () {
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
  }

  var revealItems = document.querySelectorAll(".reveal");
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  if (reduceMotion || !("IntersectionObserver" in window)) {
    revealItems.forEach(function (el) { el.classList.add("is-in"); });
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          observer.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.12 });
    revealItems.forEach(function (el) { observer.observe(el); });
  }
})();
