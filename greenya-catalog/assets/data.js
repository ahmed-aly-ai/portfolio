/* ============================================================
   Greenya Egypt For Export — catalog data
   ------------------------------------------------------------
   كل حاجة في الكتالوج بتتظبط من الملف ده.
   عشان تضيف صنف: انسخ بلوك من products وبدّل القيم.
   عشان تضيف شهر لموسم صنف: زوّد رقمه في months (1 = يناير، 12 = ديسمبر).
   ============================================================ */

window.GREENYA = {
  company: {
    name: { en: "Greenya Egypt For Export", ar: "جرينيا مصر للتصدير" },
    tagline: {
      en: "Growers, packers and exporters of fresh Egyptian produce",
      ar: "زراعة وتعبئة وتصدير المنتجات الطازجة المصرية"
    },
    phone: "+201000150365",
    phoneDisplay: "+20 100 015 03 65",
    phone2Display: "+20 23 6913 911",
    whatsapp: "201000150365",
    email: "sales@greenya-egypt.com",
    email2: "info@greenya-egypt.com",
    address: {
      en: "KM 71 Desert Road, Nobareya - Abu El Matamir, El-Beheira, Egypt",
      ar: "ك 71 طريق مصر إسكندرية الصحراوي، النوبارية - أبو المطامير، البحيرة"
    },
    farms: {
      en: "Farms in El-Beheira, El-Fayoum and El-Menia",
      ar: "مزارع في البحيرة والفيوم والمنيا"
    },
    markets: {
      en: "Exporting to European and Gulf markets",
      ar: "تصدير لأسواق أوروبا والخليج"
    }
  },

  /* الشهادات — الحاجات اللي المستورد بيسأل عليها الأول */
  certs: [
    {
      code: "Global G.A.P",
      title: { en: "Good Agricultural Practice", ar: "الممارسات الزراعية الجيدة" },
      note: {
        en: "Farm-level certification on food safety, worker welfare and environmental practice.",
        ar: "اعتماد على مستوى المزرعة في سلامة الغذاء ورعاية العاملين والممارسات البيئية."
      }
    },
    {
      code: "SEDEX",
      title: { en: "Supplier Ethical Data Exchange", ar: "تبادل بيانات الموردين الأخلاقية" },
      note: {
        en: "Social and ethical audit of the supply chain, requested by most European retailers.",
        ar: "مراجعة اجتماعية وأخلاقية لسلسلة التوريد، بتطلبها معظم سلاسل التجزئة الأوروبية."
      }
    },
    {
      code: "ISO 9001",
      title: { en: "Quality management", ar: "إدارة الجودة" },
      note: {
        en: "Documented quality management system across growing, packing and shipping.",
        ar: "نظام إدارة جودة موثّق بيغطي الزراعة والتعبئة والشحن."
      }
    }
  ],

  /* الأصناف. القيم اللي تحت كلها منقولة من موقع الشركة نفسه.
     أي صنف تاني بيصدّروه: انسخ بلوك وكمّل بياناته. */
  products: [
    {
      id: "sweet-potato",
      cat: "roots",
      img: "assets/img/potatos-900.jpg",
      name: { en: "Fresh / Sweet Potato", ar: "بطاطا" },
      seasonText: { en: "July till June", ar: "من يوليو حتى يونيو" },
      months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      rows: [
        {
          label: { en: "Varieties", ar: "الأصناف" },
          value: { en: "Beauregard, Bellevue", ar: "Beauregard, Bellevue" }
        },
        {
          label: { en: "Classes & calibers", ar: "الفئات والأحجام" },
          value: {
            en: "Class 1: S (<150 g), M (150-300 g), L1 (300-450 g), L2 (450-600 g), XL (600-900 g), XXL (900-1200 g). Class 2: M-XXL.",
            ar: "فئة 1: S (أقل من 150 جم)، M (150-300 جم)، L1 (300-450 جم)، L2 (450-600 جم)، XL (600-900 جم)، XXL (900-1200 جم). فئة 2: من M إلى XXL."
          }
        },
        {
          label: { en: "Packing", ar: "التعبئة" },
          value: {
            en: "Class 1: 6 kg or 18 kg cartons. Class 2: 600 kg bins.",
            ar: "فئة 1: كراتين 6 كجم أو 18 كجم. فئة 2: صناديق 600 كجم."
          }
        }
      ]
    },
    {
      id: "valencia-orange",
      cat: "citrus",
      img: "assets/img/oranges-900.jpg",
      name: { en: "Valencia Oranges", ar: "برتقال فالنسيا" },
      seasonText: { en: "January till end of May", ar: "من يناير حتى نهاية مايو" },
      months: [1, 2, 3, 4, 5],
      rows: [
        {
          label: { en: "Classes & calibers", ar: "الفئات والأحجام" },
          value: {
            en: "Class 2, available in 800 kg bins. Sizes: 48, 56, 64, 72, 80, 88, 100.",
            ar: "فئة 2، متاح في صناديق 800 كجم. الأحجام: 48، 56، 64، 72، 80، 88، 100."
          }
        },
        {
          label: { en: "Packing", ar: "التعبئة" },
          value: {
            en: "8/15 kg open top or telescopic boxes, or bins.",
            ar: "كراتين 8/15 كجم Open Top أو Telescopic، أو صناديق."
          }
        }
      ]
    },
    {
      id: "mandarin",
      cat: "citrus",
      img: "assets/img/mandrin-900.jpg",
      name: { en: "Mandarin", ar: "يوسفي" },
      seasonText: { en: "December till end of February", ar: "من ديسمبر حتى نهاية فبراير" },
      months: [12, 1, 2],
      rows: [
        {
          label: { en: "Sizes", ar: "الأحجام" },
          value: {
            en: "75, 88, 100, 110, 125, 136, 144",
            ar: "75، 88، 100، 110، 125، 136، 144"
          }
        },
        {
          label: { en: "Packing", ar: "التعبئة" },
          value: {
            en: "8 kg or 15 kg telescopic boxes.",
            ar: "كراتين Telescopic 8 كجم أو 15 كجم."
          }
        }
      ]
    }
  ],

  /* نصوص الواجهة */
  i18n: {
    navCatalog: { en: "Products", ar: "الأصناف" },
    navSeason: { en: "Seasonality", ar: "تقويم الموسمية" },
    navCerts: { en: "Certifications", ar: "الشهادات" },
    navRfq: { en: "Request a quote", ar: "طلب عرض سعر" },

    heroTitle: {
      en: "Every product, its full specification, and its season at a glance",
      ar: "كل صنف بمواصفاته، وموسمه في نظرة واحدة"
    },
    heroSub: {
      en: "A buyer-ready export catalog for importers and wholesalers: varieties, calibers, packing and the months each product ships in. Printable and shareable.",
      ar: "كتالوج تصدير جاهز للمستوردين وتجار الجملة: الأصناف والأحجام والتعبئة والشهور اللي كل صنف بيتشحن فيها. جاهز للطباعة وللإرسال."
    },
    heroCta: { en: "Request a quote", ar: "اطلب عرض سعر" },
    heroCta2: { en: "See seasonality", ar: "شوف التقويم" },

    seasonTitle: { en: "Seasonality calendar", ar: "تقويم الموسمية" },
    seasonSub: {
      en: "The months each product is available for export. Plan your shipments around it.",
      ar: "الشهور اللي كل صنف متاح فيها للتصدير. رتّب شحناتك على أساسها."
    },
    productCol: { en: "Product", ar: "الصنف" },
    legendOn: { en: "Available", ar: "متاح" },
    legendOff: { en: "Not available", ar: "غير متاح" },
    legendNow: { en: "Current month", ar: "الشهر الحالي" },

    productsTitle: { en: "Products & specifications", ar: "الأصناف والمواصفات" },
    productsSub: {
      en: "Specifications as published by our export team. Tell us your target market and we confirm the grade and packing for it.",
      ar: "المواصفات زي ما فريق التصدير منشورها. قول لنا سوقك المستهدف وإحنا نأكدلك الدرجة والتعبئة المناسبة."
    },
    seasonLabel: { en: "Season", ar: "الموسم" },
    rfqBtn: { en: "Request a quote", ar: "طلب عرض سعر" },

    certsTitle: { en: "Certifications", ar: "الشهادات والاعتمادات" },
    certsSub: {
      en: "Certificates and audit reports are sent to buyers with the offer.",
      ar: "الشهادات وتقارير المراجعة بتتبعت للمشتري مع العرض."
    },

    rfqTitle: { en: "Request a quote", ar: "طلب عرض سعر" },
    rfqSub: {
      en: "Fill this in and the message is written for you, ready to send on WhatsApp or by email.",
      ar: "املا البيانات والرسالة بتتكتب لوحدها، جاهزة تبعتها على واتساب أو بالإيميل."
    },
    fCompany: { en: "Company", ar: "الشركة" },
    fName: { en: "Your name", ar: "الاسم" },
    fCountry: { en: "Country", ar: "الدولة" },
    fProduct: { en: "Product", ar: "الصنف" },
    fQuantity: { en: "Quantity", ar: "الكمية" },
    fPacking: { en: "Packing", ar: "التعبئة المطلوبة" },
    fPort: { en: "Destination port", ar: "ميناء الوصول" },
    fNotes: { en: "Notes", ar: "ملاحظات" },
    buildMsg: { en: "Prepare the message", ar: "جهّز الرسالة" },
    sendWa: { en: "Send on WhatsApp", ar: "ابعت على واتساب" },
    sendMail: { en: "Send by email", ar: "ابعت بالإيميل" },
    copy: { en: "Copy message", ar: "انسخ الرسالة" },
    copied: { en: "Copied", ar: "اتنسخت" },
    required: { en: "Fill in your name, company and country.", ar: "اكتب الاسم والشركة والدولة." },
    previewTitle: { en: "Message preview", ar: "معاينة الرسالة" },

    contactTitle: { en: "Talk to us directly", ar: "كلّمنا مباشرة" },
    printBtn: { en: "Print / save as PDF", ar: "طباعة / حفظ PDF" },
    footerNote: {
      en: "Demo catalog prepared by Ahmed Aly as a proposal. Specifications are taken from the company's published product pages.",
      ar: "كتالوج تجريبي من إعداد أحمد علي كمقترح. المواصفات منقولة من صفحات المنتجات المنشورة على موقع الشركة."
    },
    langLabel: { en: "العربية", ar: "English" }
  }
};
