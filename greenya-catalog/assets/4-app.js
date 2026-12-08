/* Greenya catalog — rendering + language switch + quote composer.
   No libraries, no network calls. Works opened from a folder or served by any host. */

(function () {
  var D = window.GREENYA;
  var T = D.i18n;
  var lang = "en";

  var MONTHS = {
    en: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
    ar: ["يناير", "فبراير", "مارس", "أبريل", "مايو", "يونيو", "يوليو", "أغسطس", "سبتمبر", "أكتوبر", "نوفمبر", "ديسمبر"]
  };

  function t(key) {
    return (T[key] && (T[key][lang] || T[key].en)) || "";
  }
  function v(obj) {
    return obj ? (obj[lang] || obj.en || "") : "";
  }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- language ---------- */
  function applyLang(next) {
    lang = next;
    try { localStorage.setItem("greenya-lang", next); } catch (e) {}

    document.documentElement.lang = next;
    document.documentElement.dir = next === "ar" ? "rtl" : "ltr";
    document.body.dir = next === "ar" ? "rtl" : "ltr";

    var nodes = document.querySelectorAll("[data-i18n]");
    for (var i = 0; i < nodes.length; i++) {
      var key = nodes[i].getAttribute("data-i18n");
      if (T[key]) nodes[i].textContent = t(key);
    }

    document.getElementById("brand-name").textContent = v(D.company.name);
    document.getElementById("brand-sub").textContent = lang === "ar" ? "مصر للتصدير" : "Egypt For Export";
    document.getElementById("lang-toggle").textContent = t("langLabel");
    document.getElementById("footer-address").textContent = v(D.company.address);

    renderChips();
    renderCerts();
    renderCalendar();
    renderProducts();
    renderSelect();
    renderContact();
    if (previewText) showPreview(previewText);
  }

  /* ---------- hero chips ---------- */
  function renderChips() {
    var el = document.getElementById("chips");
    var certs = (D.certs || []).map(function (c) { return c.code; }).join(" · ");
    el.innerHTML =
      '<span class="chip"><b>3</b> ' + esc(v(D.company.farms).replace(/^[^:]*:\s*/, "")) + "</span>" +
      (certs ? '<span class="chip"><b>' + esc(certs) + "</b></span>" : "") +
      '<span class="chip">' + esc(v(D.company.markets)) + "</span>";
  }

  /* ---------- seasonality calendar ---------- */
  function renderCalendar() {
    var now = new Date().getMonth() + 1;
    var head = '<thead><tr><th class="prod">' + esc(t("productCol")) + "</th>";
    for (var m = 1; m <= 12; m++) {
      head += '<th class="' + (m === now ? "now" : "") + '">' + esc(MONTHS[lang][m - 1]) + "</th>";
    }
    head += "</tr></thead>";

    var body = "<tbody>";
    D.products.forEach(function (p) {
      body += '<tr><th class="prod" scope="row">' + esc(v(p.name)) +
        "<span>" + esc(t("seasonLabel")) + ": " + esc(v(p.seasonText)) + "</span></th>";
      for (var m = 1; m <= 12; m++) {
        var on = p.months.indexOf(m) !== -1;
        var cls = "cell" + (on ? " on" : "") + (m === now ? " now" : "");
        body += '<td class="' + cls + '" title="' + esc(v(p.name)) + " — " + esc(MONTHS[lang][m - 1]) + '"></td>';
      }
      body += "</tr>";
    });
    body += "</tbody>";
    document.getElementById("cal").innerHTML = head + body;
  }

  /* ---------- certifications ---------- */
  function renderCerts() {
    var grid = document.getElementById("certs-grid");
    var certs = D.certs || [];
    if (!certs.length) {
      grid.innerHTML = '<div class="cert-empty">' + esc(t("certsEmpty")) + "</div>";
      return;
    }
    grid.innerHTML = certs.map(function (c) {
      return '<article class="cert"><span class="code">' + esc(c.code) + "</span>" +
        "<h3>" + esc(v(c.title)) + "</h3>" +
        "<p>" + esc(v(c.note)) + "</p></article>";
    }).join("");
  }

  /* ---------- product cards ---------- */
  function renderProducts() {
    var html = D.products.map(function (p) {
      var rows = p.rows.map(function (r) {
        return "<div><dt>" + esc(v(r.label)) + "</dt><dd>" + esc(v(r.value)) + "</dd></div>";
      }).join("");
      return '<article class="card">' +
        '<div class="card-img"><img src="' + esc(p.img) + '" alt="' + esc(v(p.name)) + '" loading="lazy" width="900" height="900">' +
        '<span class="season-badge">' + esc(t("seasonLabel")) + ": " + esc(v(p.seasonText)) + "</span></div>" +
        '<div class="card-body"><h3>' + esc(v(p.name)) + "</h3>" +
        '<dl class="spec">' + rows + "</dl>" +
        '<button class="btn btn-outline" type="button" data-product="' + esc(p.id) + '">' + esc(t("rfqBtn")) + "</button>" +
        "</div></article>";
    }).join("");
    document.getElementById("cards").innerHTML = html;

    var btns = document.querySelectorAll("[data-product]");
    for (var i = 0; i < btns.length; i++) {
      btns[i].addEventListener("click", function () {
        var id = this.getAttribute("data-product");
        var sel = document.getElementById("f-product");
        if (sel) sel.value = id;
        document.getElementById("rfq").scrollIntoView({ behavior: "smooth", block: "start" });
        var nameInput = document.getElementById("f-name");
        if (nameInput) setTimeout(function () { nameInput.focus({ preventScroll: true }); }, 420);
      });
    }
  }

  /* ---------- product <select> ---------- */
  function renderSelect() {
    var sel = document.getElementById("f-product");
    var keep = sel.value;
    var opts = '<option value="">—</option>' + D.products.map(function (p) {
      return '<option value="' + esc(p.id) + '">' + esc(v(p.name)) + "</option>";
    }).join("");
    sel.innerHTML = opts;
    if (keep) sel.value = keep;
  }

  /* ---------- contact block ---------- */
  function renderContact() {
    var c = D.company;
    document.getElementById("contact-block").innerHTML =
      "<div>" + esc(v(c.address)) + "</div>" +
      '<div><a href="tel:' + esc(c.phone) + '">' + esc(c.phoneDisplay) + "</a> · " +
      '<a href="tel:+20236913911">' + esc(c.phone2Display) + "</a></div>" +
      '<div><a href="mailto:' + esc(c.email) + '">' + esc(c.email) + "</a> · " +
      '<a href="mailto:' + esc(c.email2) + '">' + esc(c.email2) + "</a></div>";
  }

  /* ---------- quote composer ---------- */
  var previewText = "";

  function field(id) {
    var el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function buildMessage() {
    var productId = field("f-product");
    var product = "";
    D.products.forEach(function (p) { if (p.id === productId) product = v(p.name); });

    var labels = lang === "ar"
      ? ["طلب عرض سعر — جرينيا مصر للتصدير", "الصنف", "الكمية", "التعبئة", "ميناء الوصول", "الدولة", "الشركة", "الاسم", "ملاحظات"]
      : ["Quote request — Greenya Egypt For Export", "Product", "Quantity", "Packing", "Destination port", "Country", "Company", "Name", "Notes"];

    var lines = [labels[0]];
    function add(label, value) { if (value) lines.push(label + ": " + value); }
    add(labels[1], product);
    add(labels[2], field("f-quantity"));
    add(labels[3], field("f-packing"));
    add(labels[4], field("f-port"));
    add(labels[5], field("f-country"));
    add(labels[6], field("f-company"));
    add(labels[7], field("f-name"));
    add(labels[8], field("f-notes"));
    return lines.join("\n");
  }

  function showPreview(text) {
    previewText = text;
    var box = document.getElementById("preview");
    box.classList.remove("preview-empty");
    box.textContent = text;

    var subject = encodeURIComponent(lang === "ar" ? "طلب عرض سعر — جرينيا" : "Quote request — Greenya");
    var body = encodeURIComponent(text);
    document.getElementById("send-mail").href = "mailto:" + D.company.email + "?subject=" + subject + "&body=" + body;
    document.getElementById("send-wa").href = "https://wa.me/" + D.company.whatsapp + "?text=" + body;
    document.getElementById("preview-actions").hidden = false;
  }

  function onBuild(e) {
    e.preventDefault();
    var err = document.getElementById("form-error");
    if (!field("f-name") || !field("f-company") || !field("f-country")) {
      err.textContent = t("required");
      return;
    }
    err.textContent = "";
    showPreview(buildMessage());
  }

  function copyPreview() {
    var btn = document.getElementById("copy-btn");
    var done = function () {
      var old = btn.textContent;
      btn.textContent = t("copied");
      setTimeout(function () { btn.textContent = old; }, 1600);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(previewText).then(done, fallback);
    } else {
      fallback();
    }
    function fallback() {
      var ta = document.createElement("textarea");
      ta.value = previewText;
      ta.setAttribute("readonly", "");
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      try { document.execCommand("copy"); done(); } catch (e) {}
      document.body.removeChild(ta);
    }
  }

  /* ---------- boot ---------- */
  document.addEventListener("DOMContentLoaded", function () {
    var saved = "en";
    try { saved = localStorage.getItem("greenya-lang") || "en"; } catch (e) {}
    applyLang(saved === "ar" ? "ar" : "en");

    document.getElementById("lang-toggle").addEventListener("click", function () {
      applyLang(lang === "ar" ? "en" : "ar");
    });

    var menu = document.querySelector(".menu-btn");
    var nav = document.getElementById("nav");
    if (menu) menu.addEventListener("click", function () { nav.classList.toggle("open"); });
    var links = nav.querySelectorAll("a");
    for (var i = 0; i < links.length; i++) {
      links[i].addEventListener("click", function () { nav.classList.remove("open"); });
    }

    document.getElementById("rfq-form").addEventListener("submit", onBuild);
    document.getElementById("copy-btn").addEventListener("click", copyPreview);
    document.getElementById("print-btn").addEventListener("click", function () { window.print(); });
  });
})();
