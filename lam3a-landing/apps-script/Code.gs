/**
 * ============================================================
 *  لمعة — استقبال ليدز الفورم في Google Sheet
 *  ------------------------------------------------------------
 *  طريقة الاستخدام (5 دقايق):
 *   1. اعمل Google Sheet جديد، وسمّيه مثلًا "لمعة - ليدز".
 *   2. من داخل الشيت: Extensions ← Apps Script.
 *   3. امسح الكود اللي موجود، والصق الكود اللي تحت كله، واحفظ (Ctrl+S).
 *   4. Deploy ← New deployment ← نوعها Web app.
 *        - Description: leads
 *        - Execute as: Me
 *        - Who has access: Anyone
 *      وبعدين Deploy ← Authorize access ووافق على الصلاحيات.
 *   5. انسخ الـ Web app URL (لازم ينتهي بـ /exec) والزقه في script.js
 *      مكان LEADS_ENDPOINT.
 *  ------------------------------------------------------------
 *  بعد كده كل طلب من الفورم بيتسجل في تاب اسمه Leads، عمود لكل حاجة.
 * ============================================================
 */

// اسم التاب اللي هيستقبل الليدز
var SHEET_NAME = 'Leads';

// ترتيب الأعمدة في الشيت
var HEADERS = [
  'التاريخ والوقت',
  'الاسم',
  'الموبايل',
  'الخدمة',
  'المنطقة',
  'تفاصيل',
  'الصفحة',
  'المتصفح',
  'حالة'
];

function doPost(e) {
  try {
    var data = JSON.parse((e && e.postData && e.postData.contents) || '{}');

    // فخ السبام: لو الحقل المخفي اتملا، بنتجاهل الطلب بهدوء
    if (data.website) return json_({ ok: true });

    var name = String(data.name || '').trim();
    var phone = String(data.phone || '').trim();

    if (name.length < 3 || !/^01[0125]\d{8}$/.test(phone)) {
      return json_({ ok: false, error: 'بيانات ناقصة أو رقم موبايل غير صحيح' });
    }

    var sheet = getSheet_();
    sheet.appendRow([
      new Date(),
      name,
      phone,
      String(data.service || ''),
      String(data.area || ''),
      String(data.notes || ''),
      String(data.page || ''),
      String(data.ua || ''),
      'جديد'
    ]);

    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  }
}

// اختبار سريع: افتح رابط الـ /exec في المتصفح، لازم يرجع {"ok":true}
function doGet() {
  return json_({ ok: true, message: 'Endpoint شغال' });
}

function getSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = ss.getSheetByName(SHEET_NAME);

  if (!sheet) {
    sheet = ss.insertSheet(SHEET_NAME);
  }

  if (sheet.getLastRow() === 0) {
    sheet.appendRow(HEADERS);
    sheet.getRange(1, 1, 1, HEADERS.length)
      .setFontWeight('bold')
      .setBackground('#e7f4ef')
      .setVerticalAlignment('middle');
    sheet.setFrozenRows(1);
    sheet.setColumnWidth(1, 150);
    sheet.setColumnWidth(2, 160);
    sheet.setColumnWidth(3, 120);
    sheet.setColumnWidth(6, 260);
  }

  // عمود الموبايل نص، عشان الصفر اللي في الأول ميضيعش
  sheet.getRange('C2:C').setNumberFormat('@');

  return sheet;
}

function json_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
