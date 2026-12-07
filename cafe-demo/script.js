/* كافيه الواحة — نموذج تدريبي.
   كل حاجة هنا محلية: مفيش سيرفر، مفيش API، مفيش مفاتيح. */

// ====== غيّر الرقم ده لرقم الكافيه الحقيقي (بصيغة دولية بدون + وبدون مسافات) ======
var WHATSAPP_NUMBER = '201000000000'; // رقم تجريبي، مش رقم حقيقي

(function () {
  'use strict';

  var CURRENCY = 'ج.م';
  var cart = []; // [{ name, price, qty }]

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };

  var cartBar = $('#cart-bar');
  var cartCount = $('#cart-count');
  var cartTotal = $('#cart-total');
  var cartGo = $('#cart-go');
  var itemsField = $('#items');
  var itemsHint = $('#items-hint');
  var waLink = $('#wa-link');
  var form = $('#order-form');
  var formError = $('#form-error');
  var confirmBox = $('#confirm');

  // ---------- أدوات ----------
  function money(n) { return n + ' ' + CURRENCY; }

  function cartTotalValue() {
    return cart.reduce(function (sum, line) { return sum + line.price * line.qty; }, 0);
  }

  function cartItemCount() {
    return cart.reduce(function (sum, line) { return sum + line.qty; }, 0);
  }

  function cartLines() {
    return cart.map(function (line) {
      return line.qty + ' × ' + line.name + ' — ' + money(line.price * line.qty);
    });
  }

  // ---------- السلة ----------
  function addToCart(name, price) {
    var existing = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].name === name) { existing = cart[i]; break; }
    }
    if (existing) { existing.qty += 1; } else { cart.push({ name: name, price: price, qty: 1 }); }
    renderCart();
  }

  // شريط السلة بيتخفي وهو داخل قسم الطلب، عشان مش يغطي زرار التأكيد
  var cartBarSuppressed = false;

  function updateCartBar() {
    cartBar.hidden = cartItemCount() === 0 || cartBarSuppressed;
  }

  function renderCart() {
    var count = cartItemCount();
    var total = cartTotalValue();

    updateCartBar();
    cartCount.textContent = count === 1 ? 'صنف واحد' : count + ' أصناف';
    cartTotal.textContent = money(total);

    itemsHint.textContent = count === 0
      ? 'مفيش أصناف متختارة لسه.'
      : 'الأصناف المتختارة (' + count + ') هتتحط في الخانة دي لوحدها.';

    // لو المستخدم مختارش حاجة بيده، الخانة بتتحدّث بالسلة
    if (count > 0 && !itemsField.dataset.touched) {
      itemsField.value = cartLines().join('\n') + '\nالإجمالي: ' + money(total);
    }

    updateWaLink();
  }

  function updateWaLink() {
    var name = ($('#name') && $('#name').value.trim()) || '';
    var mode = ($('#mode') && $('#mode').value) || '';
    var notes = ($('#notes') && $('#notes').value.trim()) || '';
    var typed = itemsField.dataset.touched ? itemsField.value.trim() : '';
    var lines = cart.length ? cartLines() : (typed ? typed.split('\n') : []);

    var message = ['طلب من كافيه الواحة (نموذج تدريبي)'];
    if (name) { message.push('الاسم: ' + name); }
    if (mode) { message.push('الاستلام: ' + mode); }
    if (lines.length) {
      message.push('الأصناف:');
      message = message.concat(lines.map(function (l) { return '- ' + l; }));
    }
    if (cart.length) { message.push('الإجمالي: ' + money(cartTotalValue())); }
    if (notes) { message.push('ملاحظات: ' + notes); }

    waLink.href = 'https://wa.me/' + WHATSAPP_NUMBER + '?text=' + encodeURIComponent(message.join('\n'));
  }

  // ---------- أزرار "أضف" ----------
  document.addEventListener('click', function (event) {
    var btn = event.target.closest('[data-add]');
    if (!btn) { return; }
    var item = btn.closest('.item');
    if (!item) { return; }

    addToCart(item.dataset.name, Number(item.dataset.price));

    btn.classList.add('is-added');
    btn.textContent = 'اتضاف ✓';
    window.setTimeout(function () {
      btn.classList.remove('is-added');
      btn.textContent = 'أضف';
    }, 1200);
  });

  // ---------- فلترة الأقسام ----------
  $$('.chip').forEach(function (chip) {
    chip.addEventListener('click', function () {
      $$('.chip').forEach(function (c) {
        c.classList.remove('is-active');
        c.setAttribute('aria-selected', 'false');
      });
      chip.classList.add('is-active');
      chip.setAttribute('aria-selected', 'true');

      var filter = chip.dataset.filter;
      $$('.menu-group').forEach(function (group) {
        group.hidden = filter !== 'all' && group.dataset.group !== filter;
      });
    });
  });

  // ---------- شريط السلة ----------
  cartGo.addEventListener('click', function () {
    document.getElementById('order').scrollIntoView({ behavior: 'smooth', block: 'start' });
    window.setTimeout(function () { $('#name').focus({ preventScroll: true }); }, 400);
  });

  itemsField.addEventListener('input', function () {
    itemsField.dataset.touched = '1';
    itemsHint.textContent = 'بتكتب الطلب بنفسك، فالسلة مش بتحدّث الخانة.';
    updateWaLink();
  });

  ['#name', '#phone', '#notes'].forEach(function (sel) {
    var el = $(sel);
    if (el) { el.addEventListener('input', updateWaLink); }
  });
  $('#mode').addEventListener('change', updateWaLink);

  if ('IntersectionObserver' in window) {
    var orderSection = document.getElementById('order');
    if (orderSection) {
      new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          cartBarSuppressed = entry.intersectionRatio > 0.3;
          updateCartBar();
        });
      }, { threshold: [0, 0.3, 0.6] }).observe(orderSection);
    }
  }

  // ---------- التحقق من الفورم ----------
  function validate() {
    var name = $('#name').value.trim();
    var phone = $('#phone').value.trim();
    var items = itemsField.value.trim();
    var problems = [];

    if (name.length < 2) { problems.push('اكتب اسمك (حرفين على الأقل).'); }

    var digits = phone.replace(/[\s\-()]/g, '');
    if (!/^01[0125]\d{8}$/.test(digits)) {
      problems.push('رقم الموبايل لازم يكون 11 رقم ويبدأ بـ 010 أو 011 أو 012 أو 015.');
    }

    if (items.length < 3) { problems.push('اكتب الطلب أو اختار أصناف من المنيو.'); }

    return { problems: problems, name: name, phone: digits, items: items };
  }

  function showError(text) {
    if (!text) {
      formError.hidden = true;
      formError.textContent = '';
      return;
    }
    formError.hidden = false;
    formError.textContent = text;
  }

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    var result = validate();

    if (result.problems.length) {
      showError(result.problems.join(' '));
      return;
    }
    showError('');

    var orderNumber = 'WH-' + String(Date.now()).slice(-5);
    var mode = $('#mode').value;
    var notes = $('#notes').value.trim();
    var total = cart.length ? money(cartTotalValue()) : '';

    var rows = [
      ['رقم الطلب', orderNumber],
      ['الاسم', result.name],
      ['الموبايل', result.phone],
      ['الاستلام', mode]
    ];
    if (total) { rows.push(['الإجمالي', total]); }
    if (notes) { rows.push(['ملاحظات', notes]); }

    confirmBox.innerHTML =
      '<h4>تم تسجيل الطلب (نموذج)</h4>' +
      '<dl>' + rows.map(function (row) {
        return '<dt>' + row[0] + '</dt><dd>' + escapeHtml(row[1]) + '</dd>';
      }).join('') + '</dl>' +
      '<ul class="confirm-items">' + result.items.split('\n').filter(function (line) {
        // الإجمالي ظاهر فوق في الملخص، فمش محتاج يتكرر هنا
        return line.trim() && line.indexOf('الإجمالي:') !== 0;
      }).map(function (line) {
        return '<li>' + escapeHtml(line) + '</li>';
      }).join('') + '</ul>' +
      '<p class="confirm-note">ده نموذج تدريبي: الطلب اتعرض على الشاشة بس، ومفيش رسالة وصلت لكافيه ولا اتحفظ في أي مكان. في النسخة الحقيقية الطلب بيروح للكافيه على واتساب أو إيميل.</p>';

    confirmBox.hidden = false;
    // بعد ما الطلب يتسجل، شريط السلة مش محتاج يفضل ظاهر
    cartBar.hidden = true;
    confirmBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
  });

  function escapeHtml(text) {
    return String(text)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  renderCart();
})();
