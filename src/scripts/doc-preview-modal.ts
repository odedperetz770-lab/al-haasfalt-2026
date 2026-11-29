// @ts-nocheck
(function () {
    var modal = document.getElementById("doc-preview-modal");
    var activeServiceId = "";
    var currentPreviewLang = "he";

    window.openDocPreviewModal = function (serviceId) {
      activeServiceId = serviceId || "generic_document";
      try {
        window.dispatchEvent(
          new CustomEvent("preview:open", {
            detail: { tool: activeServiceId },
          }),
        );
      } catch (_) {}
      var sent =
        typeof window.getDocumentLanguage === "function"
          ? window.getDocumentLanguage()
          : null;
      currentPreviewLang =
        sent ||
        window.currentDocLanguage ||
        sessionStorage.getItem("alhaasfalt_doc_lang:" + location.pathname) ||
        "he";
      if (currentPreviewLang === "en") currentPreviewLang = "he"; // the document preview knows he / ar / bi
      paintModalButtons(currentPreviewLang);
      renderModalContent(activeServiceId, currentPreviewLang);
      freeServiceLabel();
      if (modal) {
        modal.classList.remove("hidden");
        modal.classList.add("flex");
        document.body.style.overflow = "hidden";
      }
    };

    // A free service (no payment box on the page, e.g. the employment contract) must not promise payment.
    function freeServiceLabel() {
      if (document.querySelector(".service-payment-card")) return;
      var label = document.getElementById("pv-btn-proceed-label");
      if (label)
        label.textContent =
          currentPreviewLang === "ar"
            ? "التفاصيل صحيحة، العودة لإرسال النموذج ←"
            : "הפרטים נכונים, חזרה לשליחת הטופס ←";
    }

    window.closeDocPreviewModal = function () {
      if (modal) {
        modal.classList.add("hidden");
        modal.classList.remove("flex");
        document.body.style.overflow = "";
      }
    };

    // "Details are correct, continue to payment": take the visitor to the next real step, and say what it is.
    // 1. payment already open on the page -> there; 2. a required field still empty -> that field;
    // 3. the form's own send button (which opens payment) -> there; 4. a multi-step form -> its "next" button.
    var lastPreviewTrigger = null;
    function isShown(el) {
      return (
        !!el && el.offsetParent !== null && !el.closest("[hidden], .hidden")
      );
    }
    function proceedHint(text, near) {
      var hint = document.getElementById("pv-proceed-hint");
      if (!hint) {
        hint = document.createElement("p");
        hint.id = "pv-proceed-hint";
        hint.setAttribute("role", "status");
        hint.style.cssText =
          "margin:10px 0;padding:10px 14px;border-radius:12px;background:#F5F4F1;border:1px solid #E5E4E0;color:#222120;font-weight:800;font-size:14px";
      }
      hint.textContent = text;
      if (near && near.insertAdjacentElement)
        near.insertAdjacentElement("afterend", hint);
    }
    function goTo(el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      try {
        el.focus({ preventScroll: true });
      } catch (_) {
        el.focus();
      }
    }
    window.proceedFromPreviewModal = function () {
      window.closeDocPreviewModal();
      var gate = Array.prototype.find.call(
        document.querySelectorAll("[data-gate-unlocked]"),
        isShown,
      );
      if (gate) {
        goTo(gate.querySelector(".service-payment-card") || gate);
        return;
      }
      var scope =
        (lastPreviewTrigger &&
          lastPreviewTrigger.closest(
            "form, [data-wizard], #upload-section, main",
          )) ||
        document.querySelector("main") ||
        document.body;
      var missing = Array.prototype.find.call(
        scope.querySelectorAll(
          "input[required], select[required], textarea[required]",
        ),
        function (f) {
          return (
            isShown(f) &&
            !(f.type === "checkbox" ? f.checked : String(f.value || "").trim())
          );
        },
      );
      if (missing) {
        goTo(missing);
        proceedHint(
          "לפני התשלום חסר עוד שדה חובה. מלאו אותו ושלחו את הטופס, והתשלום ייפתח.",
          missing.closest("label, div") || missing,
        );
        return;
      }
      var send = Array.prototype.find.call(
        scope.querySelectorAll(
          "#sc-submit-btn, #sd-submit-btn, [data-wizard-submit], button[type='submit'], button[id$='submit-btn']",
        ),
        function (b) {
          return isShown(b) && b !== lastPreviewTrigger;
        },
      );
      if (send) {
        goTo(send);
        proceedHint(
          "לחצו על הכפתור הזה כדי לשלוח את הפרטים. התשלום ייפתח מיד אחרי השליחה.",
          send,
        );
        return;
      }
      var next = Array.prototype.find.call(
        scope.querySelectorAll(
          "[data-step-next], .sc-next-btn, .wizard-next, [data-next]",
        ),
        isShown,
      );
      if (next) {
        goTo(next);
        proceedHint(
          "המשיכו לשלב הבא בטופס. בסופו נשלחים הפרטים ונפתח התשלום.",
          next,
        );
        return;
      }
      if (lastPreviewTrigger) goTo(lastPreviewTrigger);
    };

    function paintModalButtons(lang) {
      var btns = {
        he: document.getElementById("modal-preview-lang-he"),
        ar: document.getElementById("modal-preview-lang-ar"),
        bi: document.getElementById("modal-preview-lang-bi"),
      };
      Object.keys(btns).forEach(function (k) {
        var b = btns[k];
        if (!b) return;
        if (k === lang) {
          b.className =
            "min-h-[36px] px-3 py-1 rounded-full text-xs font-black transition-all text-white bg-[#1F5FBF] shadow-xs cursor-pointer" +
            "";
        } else {
          b.className =
            "min-h-[36px] px-3 py-1 rounded-full text-xs font-bold transition-all text-slate-300 hover:text-white cursor-pointer" +
            "";
        }
      });
    }

    /** A language button inside the preview: repaint, re-render, and tell the page once (no call back). */
    window.renderDocPreviewLanguage = function (lang, opts) {
      currentPreviewLang = lang;
      paintModalButtons(lang);
      renderModalContent(activeServiceId, lang);
      if (
        !(opts && opts.fromPage) &&
        typeof window.setDocumentLanguage === "function"
      ) {
        window.setDocumentLanguage(lang, null, { fromPreview: true });
      } else if (!(opts && opts.fromPage)) {
        // Pages without a document-language selector (GoReady) still remember the choice.
        try {
          sessionStorage.setItem(
            "alhaasfalt_doc_lang:" + location.pathname,
            lang,
          );
        } catch (e) {}
      }
    };

    /** The page selector changed: update an open preview without calling the page back. */
    window.syncPreviewModalLanguage = function (lang) {
      if (lang === "en") return;
      if (modal && !modal.classList.contains("hidden")) {
        window.renderDocPreviewLanguage(lang, { fromPage: true });
      }
    };

    function escapeHtml(str) {
      return String(str).replace(/[&<>"']/g, function (c) {
        return {
          "&": "&amp;",
          "<": "&lt;",
          ">": "&gt;",
          '"': "&quot;",
          "'": "&#39;",
        }[c];
      });
    }

    // What the user typed (escaped), or null when the field is missing/empty. Never invents data.
    function readField(selector) {
      var el = document.querySelector(selector);
      if (!el) return null;
      var val = (el.value || el.innerText || "").trim();
      return val ? escapeHtml(val) : null;
    }

    var UI_TEXT = {
      he: {
        title: "תצוגה מקדימה של המסמך",
        subtitle:
          "בדקו שהפרטים נכונים לפני התשלום. שדה שעדיין לא מילאתם מסומן.",
        close: "סגירה וחזרה לטופס",
        proceed: "הפרטים נכונים, להמשך לתשלום ←",
        date: "תאריך:",
        ref: "מזהה טיוטה:",
        watermark: "תצוגה מקדימה · טיוטה",
        missing: "טרם מולא",
        langLabel: "שפת תצוגה:",
        he: "עברית",
        bi: "דו-לשוני",
        print: "הדפסה",
        footNote: "מסמך זה הופק לעיון ובדיקת פרטים.",
        footAfter:
          "לאחר השלמת התהליך והתשלום, יישלח קובץ סופי ערוך ומסודר בפורמט PDF ו-Word לכתובת הדוא״ל.",
      },
      ar: {
        title: "معاينة المستند",
        subtitle: "تحققوا من صحة التفاصيل قبل الدفع. الحقول غير المعبأة مُعلَّمة.",
        close: "إغلاق والعودة إلى النموذج",
        proceed: "التفاصيل صحيحة، متابعة إلى الدفع ←",
        date: "التاريخ:",
        ref: "رقم المسودة:",
        watermark: "معاينة · مسودة",
        missing: "لم يُملأ بعد",
        langLabel: "لغة المعاينة:",
        he: "العبرية",
        bi: "ثنائي اللغة",
        print: "طباعة",
        footNote: "أُعدّ هذا المستند للاطلاع والتحقق من التفاصيل.",
        footAfter:
          "بعد إتمام العملية والدفع، يُرسل الملف النهائي المنقّح بصيغتي PDF وWord إلى بريدكم الإلكتروني.",
      },
    };

    function applyUiText(lang) {
      var t = UI_TEXT[lang === "ar" ? "ar" : "he"];
      var set = function (id, text) {
        var el = document.getElementById(id);
        if (el) el.textContent = text;
      };
      set("doc-preview-title", t.title);
      set("doc-preview-subtitle", t.subtitle);
      set("pv-btn-close-label", t.close);
      set("pv-btn-proceed-label", t.proceed);
      set("pv-label-date", t.date);
      set("pv-label-ref", t.ref);
      set("pv-watermark", t.watermark);
      set("pv-lang-label", t.langLabel);
      set("pv-lang-he-label", t.he);
      set("pv-lang-bi-label", t.bi);
      set("pv-print-label", t.print);
      set("pv-foot-after", t.footAfter);
    }

    var GAP_AR = {
      שם: "الاسم",
      כתובת: "العنوان",
      טלפון: "الهاتف",
      "שם הנתבע": "اسم المدعى عليه",
      "כתובת הנתבע": "عنوان المدعى عليه",
      סכום: "المبلغ",
      "תיאור המקרה": "وصف الوقائع",
      "וصف الوقائع": "وصف الوقائع",
    };

    function buildDocHtml(serviceId, lang) {
      var missingLabel = UI_TEXT[lang === "ar" ? "ar" : "he"].missing;
      // An empty field shows as a marked gap, so the user sees exactly what is still missing.
      // Field names inside the gap follow the preview language too.
      var gap = function (what) {
        var w = what && lang === "ar" ? GAP_AR[what] || what : what;
        return (
          '<span class="pv-missing" data-gap="' +
          (what || "") +
          '">[' +
          missingLabel +
          (w ? ": " + w : "") +
          "]</span>"
        );
      };
      var pick = function (selector, what) {
        return readField(selector) || gap(what);
      };

      // The small-claim wizard uses sc-p-* (claimant) and sc-d-* (defendant); other forms keep their own ids.
      var nameVal = pick(
        "#sc-p-name, #sc-name, #sd-name, #ec-name, #ds-name, #in-name, #goready-name, #bs-name, input[name='contactName'], input[name='name'], input[name='fullName']",
        "שם",
      );
      var cityVal = pick(
        "#sc-p-address, #sc-my-city, #sd-my-city, #ec-city, #ds-city, #bs-region, input[name='workRegion'], input[name='city']",
        "כתובת",
      );
      var phoneVal = pick(
        "#sc-p-phone, #sc-phone, #sd-phone, #ec-phone, #ds-phone, #bs-phone, input[name='contactPhone'], input[name='phone']",
        "טלפון",
      );
      var defNameVal = pick("#sc-d-name", "שם הנתבע");
      var defAddressVal = pick("#sc-d-address", "כתובת הנתבע");
      var amountRaw = readField(
        "#sc-amount, #sc-amount-final, input[name='amount']",
      );
      var amountVal = amountRaw
        ? amountRaw.replace(/\B(?=(\d{3})+(?!\d))/g, ",")
        : gap("סכום");
      var freeTextRaw = readField(
        "#sc-story, #sc-free-text, #sd-free-text, #ec-free-text, #ds-free-text, #goready-free-text, textarea[name='notes'], textarea",
      );
      var freeTextVal = freeTextRaw ? freeTextRaw.replace(/\n/g, "<br>") : "";

      var footSign = document.getElementById("pv-foot-sign");
      if (footSign) footSign.innerText = nameVal;

      var isArabic = lang === "ar";
      var isBi = lang === "bi";
      var html = "";

      var liveSheet =
        serviceId.indexOf("small") !== -1 &&
        typeof window.scPreviewHtml === "function"
          ? window.scPreviewHtml(lang)
          : "";
      // A page that builds its own document ("כל מסמך ומסמך" forms) hands it over the same way.
      if (
        !liveSheet &&
        serviceId.indexOf("doc-agreement") === 0 &&
        typeof window.docAgreementPreviewHtml === "function"
      ) {
        liveSheet = window.docAgreementPreviewHtml(lang);
      }
      if (
        !liveSheet &&
        serviceId === "contract_construction" &&
        typeof window.contractConstructionPreviewHtml === "function"
      ) {
        liveSheet = window.contractConstructionPreviewHtml(lang);
      }
      if (liveSheet) {
        // Small claim: the same document as the live A4 sheet on the page, in the same language.
        html = liveSheet;
      } else if (
        serviceId.indexOf("claim") !== -1 ||
        serviceId.indexOf("tviat") !== -1
      ) {
        // Legal Claim Template (Small Claims / Employer Claim): one structure; bilingual = Hebrew, then Arabic.
        var claimHe = `
            <div class="text-center space-y-1 border-b border-slate-200 pb-4">
              <div role="heading" aria-level="2" class="text-xl sm:text-2xl font-black text-slate-900">בבית משפט לתביעות קטנות</div>
              <p class="text-xs text-slate-500 font-bold">כתב תביעה לפי תקנות שיפוט בתביעות קטנות (סדרי דין), תשל״ז-1976</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div>
                <span class="font-bold text-slate-500 block">התובע / מגיש הבקשה:</span>
                <p class="font-black text-sm text-slate-900">${nameVal}</p>
                <p class="text-slate-600">כתובת: ${cityVal} | טלפון: ${phoneVal}</p>
              </div>
              <div>
                <span class="font-bold text-slate-500 block">הנתבע / הגורם הנתבע:</span>
                <p class="font-black text-sm text-slate-900">${defNameVal}</p>
                <p class="text-slate-600">כתובת: ${defAddressVal} | סכום התביעה: ${amountVal} ₪</p>
              </div>
            </div>
            <div class="space-y-3 text-xs leading-relaxed">
              <h3 class="font-black text-sm text-slate-900 border-b border-slate-200 pb-1">תיאור העובדות והעילה:</h3>
              <p class="text-slate-700">${freeTextVal || gap("תיאור המקרה")}</p>
              <h3 class="font-black text-sm text-slate-900 border-b border-slate-200 pb-1 mt-4">הסעדים המבוקשים:</h3>
              <p class="text-slate-700">לאור האמור לעיל, מתבקש בית המשפט הנכבד לחייב את הנתבע לשלם לתובע סך כולל של <strong>${amountVal} ₪</strong> בצירוף הפרשי הצמדה וריבית כדין מיום הגשת התביעה ועד למועד התשלום בפועל, וכן הוצאות משפט.</p>
            </div>
          `;
        var claimAr = `
            <div class="text-center space-y-1 border-b border-slate-200 pb-4">
              <div role="heading" aria-level="2" class="text-xl sm:text-2xl font-black text-slate-900">لائحة دعوى قضائية (محكمة المطالبات الصغيرة)</div>
              <p class="text-xs text-slate-500 font-bold">بموجب قانون المحاكم [صيغة مدمجة]، 1984</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs">
              <div>
                <span class="font-bold text-slate-500 block">المدعي / مقدم الطلب:</span>
                <p class="font-black text-sm text-slate-900">${nameVal}</p>
                <p class="text-slate-600">العنوان: ${cityVal} | الهاتف: ${phoneVal}</p>
              </div>
              <div>
                <span class="font-bold text-slate-500 block">المدعى عليه:</span>
                <p class="font-black text-sm text-slate-900">${defNameVal}</p>
                <p class="text-slate-600">العنوان: ${defAddressVal}</p>
                <p class="text-slate-600">مبلغ الدعوى المطالب به: ${amountVal} ش.ج</p>
              </div>
            </div>
            <div class="space-y-3 text-xs leading-relaxed">
              <h3 class="font-black text-sm text-slate-900 border-b border-slate-200 pb-1">تفاصيل الوقائع وأسباب الدعوى:</h3>
              <p class="text-slate-700">${freeTextVal || gap("وصف الوقائع")}</p>
              <h3 class="font-black text-sm text-slate-900 border-b border-slate-200 pb-1 mt-4">الطلبات والمطالبة المالية:</h3>
              <p class="text-slate-700">بناءً عليه، يطلب المدعي من المحكمة الموقرة إلزام المدعى عليه بدفع مبلغ إجمالي قدره <strong>${amountVal} ش.ج</strong>، بالإضافة إلى مصاريف الدعوى وأتعاب إدارة الملف القانوني وفقاً للقانون.</p>
            </div>
          `;
        html = isArabic
          ? claimAr
          : isBi
            ? '<section dir="rtl" lang="he" class="space-y-4">' +
              claimHe +
              '</section><section dir="rtl" lang="ar" class="space-y-4 mt-6 pt-4 border-t border-slate-200">' +
              claimAr +
              "</section>"
            : claimHe;
      } else if (serviceId.indexOf("defense") !== -1) {
        // Statement of Defense: include all entered fields in both Hebrew and Arabic (zero Hebrew leakage in Arabic).
        var sdOppName = readField("#sd-opp-name");
        var sdEmail = readField("#sd-email");
        var sdCaseNum = readField("#sd-case-number");
        var sdOppAttorney = readField("#sd-opp-attorney");
        var sdCourtLoc = readField("#sd-court-location-q, #sd-court-location");
        var sdServiceDate = readField(
          "#sd-service-date, input[name='serviceDate']",
        );
        if (!sdServiceDate) {
          var sdDay = readField(
            "#sd-service-date-day, [name='serviceDate_day']",
          );
          var sdMonth = readField(
            "#sd-service-date-month, [name='serviceDate_month']",
          );
          var sdYear = readField(
            "#sd-service-date-year, [name='serviceDate_year']",
          );
          if (sdDay && sdMonth && sdYear)
            sdServiceDate = sdDay + "/" + sdMonth + "/" + sdYear;
        }
        var sdCourtTypeEl = document.querySelector(
          "input[name='courtType']:checked, #sd-court-type",
        );
        var sdIsShalom =
          sdCourtTypeEl &&
          String(sdCourtTypeEl.value || "").indexOf("shalom") !== -1;
        var SD = {
          he: {
            h: "כתב הגנה",
            sub: sdIsShalom
              ? "בית משפט השלום (מועד ההגשה לפי ההזמנה לדין)"
              : "בית משפט לתביעות קטנות (ככלל 30 יום מקבלת כתב התביעה והזימון)",
            party: "הנתבע / מגיש כתב ההגנה",
            opp: "התובע (הצד שכנגד)",
            court: "בית משפט / שלוחה",
            caseNo: "מספר תיק",
            attorney: "ב״כ התובע",
            served: "תאריך קבלת כתב התביעה",
            email: "דוא״ל",
            args: "טענות ההגנה (כפי שהוזנו על ידך)",
            gapArgs: "טענות ההגנה",
          },
          ar: {
            h: "لائحة دفاع",
            sub: sdIsShalom
              ? "محكمة الصلح (وفق الموعد المحدد في أمر الاستدعاء)"
              : "محكمة المطالبات الصغيرة (عادةً 30 يومًا من استلام لائحة الدعوى والاستدعاء)",
            party: "المدعى عليه / مقدّم لائحة الدفاع",
            opp: "المدعي (الطرف المقابل)",
            court: "المحكمة / الفرع",
            caseNo: "رقم الملف",
            attorney: "وكيل المدعي",
            served: "تاريخ استلام لائحة الدعوى",
            email: "البريد الإلكتروني",
            args: "ادعاءات الدفاع (كما أدخلتموها)",
            gapArgs: "ادعاءات الدفاع",
          },
        };
        var sdLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = sdLangs
          .map(function (l) {
            var d = SD[l];
            var metaRows = [
              sdOppName
                ? "<p><strong>" + d.opp + ":</strong> " + sdOppName + "</p>"
                : "",
              sdCourtLoc
                ? "<p><strong>" + d.court + ":</strong> " + sdCourtLoc + "</p>"
                : "",
              sdCaseNum
                ? "<p><strong>" + d.caseNo + ":</strong> " + sdCaseNum + "</p>"
                : "",
              sdOppAttorney
                ? "<p><strong>" +
                  d.attorney +
                  ":</strong> " +
                  sdOppAttorney +
                  "</p>"
                : "",
              sdServiceDate
                ? "<p><strong>" +
                  d.served +
                  ":</strong> " +
                  sdServiceDate +
                  "</p>"
                : "",
              sdEmail
                ? "<p><strong>" + d.email + ":</strong> " + sdEmail + "</p>"
                : "",
            ]
              .filter(Boolean)
              .join("");
            return (
              '<section dir="rtl" lang="' +
              l +
              '" class="space-y-4' +
              (isBi && l === "ar"
                ? " mt-6 pt-4 border-t border-slate-200"
                : "") +
              '">' +
              '<div class="text-center space-y-1 border-b border-slate-200 pb-4"><div role="heading" aria-level="2" class="text-xl sm:text-2xl font-black text-slate-900">' +
              d.h +
              "</div>" +
              '<p class="text-xs text-slate-500 font-bold">' +
              d.sub +
              "</p></div>" +
              '<div class="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1"><span class="font-bold text-slate-500 block">' +
              d.party +
              ":</span>" +
              '<p class="font-black text-sm text-slate-900">' +
              nameVal +
              '</p><p class="text-slate-600">' +
              cityVal +
              " | " +
              phoneVal +
              "</p>" +
              (metaRows
                ? '<div class="pt-2 mt-2 border-t border-slate-200 space-y-1 text-slate-700">' +
                  metaRows +
                  "</div>"
                : "") +
              "</div>" +
              '<div class="space-y-3 text-xs leading-relaxed"><h3 class="font-black text-sm text-slate-900 border-b border-slate-200 pb-1">' +
              d.args +
              ":</h3>" +
              '<p class="text-slate-700">' +
              (freeTextVal || gap(d.gapArgs)) +
              "</p></div></section>"
            );
          })
          .join("");
      } else if (
        serviceId.indexOf("goready") !== -1 ||
        serviceId.indexOf("hearing") !== -1
      ) {
        // GoReady: the structure of the report (sections as described in the GoReady FAQ), in the chosen language.
        var GR = {
          he: {
            h: "דוח מצב לקראת הדיון",
            by: "מוכן עבור",
            sec: [
              "המקורות שנסרקו",
              "מה זוהה בחומר",
              "ציר זמן ממוספר",
              "מיפוי דמויות",
              "סתירות בין מסמכים",
              "ראיות חסרות",
              "ספר נספחים",
            ],
            note: "כאן יופיע התוכן מתוך החומרים שתעלו. התצוגה מראה את מבנה הדוח בלבד.",
          },
          ar: {
            h: "تقرير الوضع استعدادًا للجلسة",
            by: "أُعدّ لـ",
            sec: [
              "المصادر التي تم فحصها",
              "ما تم رصده في المواد",
              "تسلسل زمني مرقّم",
              "خريطة الأشخاص",
              "تناقضات بين المستندات",
              "أدلة ناقصة",
              "ملف الملاحق",
            ],
            note: "سيظهر هنا المحتوى من المواد التي ترفعونها. تعرض المعاينة بنية التقرير فقط.",
          },
        };
        var grLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = grLangs
          .map(function (l) {
            var g = GR[l];
            return (
              '<section dir="rtl" class="space-y-3 text-xs leading-relaxed' +
              (isBi && l === "ar"
                ? " mt-6 pt-4 border-t border-slate-200"
                : "") +
              '">' +
              '<div role="heading" aria-level="2" class="text-xl font-black text-slate-900 text-center">' +
              g.h +
              "</div>" +
              '<p class="text-center text-slate-600">' +
              g.by +
              ": " +
              nameVal +
              "</p>" +
              '<ol class="list-decimal list-inside space-y-1.5 text-slate-800 font-bold">' +
              g.sec
                .map(function (x) {
                  return "<li>" + x + "</li>";
                })
                .join("") +
              "</ol>" +
              (freeTextVal
                ? '<p class="bg-slate-50 border border-slate-200 rounded-lg p-2 text-slate-700">' +
                  freeTextVal +
                  "</p>"
                : "") +
              '<p class="text-[11px] text-slate-500">' +
              g.note +
              "</p></section>"
            );
          })
          .join("");
      } else if (serviceId.indexOf("driver") !== -1) {
        // Driver Shield: a request to cancel/convert/transfer a traffic or parking ticket, in the chosen language.
        var plateVal = readField(
          "#driver-shield-form input[name='vehiclePlate']",
        );
        var ticketNoVal = readField(
          "#driver-shield-form input[name='ticketNumberHint']",
        );
        var fineVal = readField(
          "#driver-shield-form input[name='fineAmountHint']",
        );
        var dtVal = readField(
          "#driver-shield-form input[name='ticketDateTimeHint']",
        );
        var notesVal = readField("#driver-shield-form textarea[name='notes']");
        var trackValRaw = readField(
          "#driver-shield-form input[name='appealTrack']",
        );
        var TRACK_LABELS = {
          he: {
            police: "דוח משטרה (מפנ״א / תעבורה)",
            municipal: "דוח עירוני (חניה / רשות מקומית)",
          },
          ar: {
            police: "مخالفة شرطة (سير)",
            municipal: "مخالفة بلدية (موقف / سلطة محلية)",
          },
        };
        var DS = {
          he: {
            h: "טיוטת בקשה בעניין דוח",
            badge: "טיוטת מבנה לפני ניתוח",
            to: "לכבוד: הגורם שהנפיק את הדוח (משטרה / רשות מקומית)",
            from: "המבקש/ת",
            ticket: "פרטי הדוח",
            body: "נימוקי הבקשה המלאים ינוסחו לאחר ניתוח קובץ הדוח והנסיבות.",
            sign: "בכבוד רב,",
          },
          ar: {
            h: "مسودة طلب بخصوص مخالفة",
            badge: "مسودة هيكلية قبل التحليل",
            to: "إلى: الجهة التي أصدرت المخالفة (الشرطة / السلطة المحلية)",
            from: "مقدّم/ة الطلب",
            ticket: "تفاصيل المخالفة",
            body: "ستُصاغ أسباب الطلب الكاملة بعد تحليل ملف المخالفة والظروف.",
            sign: "مع الاحترام،",
          },
        };
        var dsLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = dsLangs
          .map(function (l) {
            var d = DS[l];
            var trackLabel = trackValRaw
              ? (TRACK_LABELS[l] && TRACK_LABELS[l][trackValRaw]) || trackValRaw
              : "";
            var ticketSummary = [
              ticketNoVal
                ? (l === "ar" ? "رقم المخالفة: " : "מספר דוח: ") + ticketNoVal
                : "",
              plateVal
                ? (l === "ar" ? "رقم اللوحة: " : "מספר רכב: ") + plateVal
                : "",
              fineVal
                ? (l === "ar" ? "مبلغ الغرامة: " : "סכום הקנס: ") +
                  fineVal +
                  " ₪"
                : "",
              dtVal
                ? (l === "ar" ? "التاريخ والوقت: " : "תאריך ושעה: ") + dtVal
                : "",
              trackLabel
                ? (l === "ar" ? "المسار: " : "מסלול: ") + trackLabel
                : "",
            ]
              .filter(Boolean)
              .join(" · ");
            return (
              '<section dir="rtl" class="space-y-3 text-xs leading-relaxed' +
              (isBi && l === "ar"
                ? " mt-6 pt-4 border-t border-slate-200"
                : "") +
              '">' +
              '<div class="flex items-center justify-between gap-2"><span class="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[10px]">' +
              d.badge +
              "</span></div>" +
              '<div role="heading" aria-level="2" class="text-xl font-black text-slate-900 text-center">' +
              d.h +
              "</div>" +
              '<p class="font-bold">' +
              d.to +
              "</p>" +
              "<p><strong>" +
              d.from +
              ":</strong> " +
              nameVal +
              " · " +
              cityVal +
              " · " +
              phoneVal +
              "</p>" +
              (ticketSummary
                ? '<div class="bg-slate-50 border border-slate-200 rounded-lg p-2.5 text-slate-800"><strong>' +
                  d.ticket +
                  ":</strong> " +
                  ticketSummary +
                  "</div>"
                : "") +
              (notesVal
                ? '<p class="text-slate-700">' +
                  notesVal.replace(/\n/g, "<br>") +
                  "</p>"
                : '<p class="text-slate-500">' + d.body + "</p>") +
              '<p class="mt-4">' +
              d.sign +
              "<br>" +
              nameVal +
              "</p></section>"
            );
          })
          .join("");
      } else if (serviceId.indexOf("before_you_sign") !== -1) {
        // Before You Sign: live comparison draft structure updated from form inputs (before contract AI analysis).
        var empVal =
          readField(
            "#bs-employer, #before-sign-form input[name='employerName']",
          ) || gap("שם מעסיק");
        var roleVal =
          readField("#bs-role, #before-sign-form input[name='roleTitle']") ||
          gap("תפקיד");
        var salVal = readField(
          "#bs-salary, #before-sign-form input[name='salaryBase']",
        );
        var commVal = readField(
          "#bs-commission, #before-sign-form textarea[name='commissionSummary']",
        );
        var vehVal = readField(
          "#bs-vehicle, #before-sign-form textarea[name='vehicleTerms']",
        );
        var qVal = readField(
          "#bs-questions, #before-sign-form textarea[name='candidateQuestions']",
        );
        var verbalVal = readField(
          "#bs-verbal, #before-sign-form textarea[name='additionalContext']",
        );
        var BYS = {
          he: {
            badge: "טיוטת מבנה לפני ניתוח",
            h: "דוח השוואת חוזה מול מה שסוכם",
            parties: "עובד/ת ומעסיק",
            salaryLbl: "שכר בסיס שסוכם",
            commLbl: "עמלות ובונוסים שסוכמו",
            vehLbl: "תנאי רכב",
            qLbl: "שאלות שסימנתם",
            vLbl: "הבטחות בעל פה",
            pending: "יושלם מול סעיפי החוזה בניתוח המלא",
          },
          ar: {
            badge: "مسودة هيكلية قبل التحليل",
            h: "تقرير مقارنة العقد بما تم الاتفاق عليه",
            parties: "الموظف والجهة المشغّلة",
            salaryLbl: "الراتب الأساسي المتفق عليه",
            commLbl: "العمولات والمكافآت",
            vehLbl: "شروط السيارة",
            qLbl: "أسئلتكم",
            vLbl: "ما قيل شفهياً",
            pending: "سيُستكمل أمام بنود العقد في التحليل الكامل",
          },
        };
        var bysLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = bysLangs
          .map(function (l) {
            var b = BYS[l];
            return (
              '<section dir="rtl" class="space-y-3 text-xs leading-relaxed' +
              (isBi && l === "ar"
                ? " mt-6 pt-4 border-t border-slate-200"
                : "") +
              '">' +
              '<div class="flex items-center justify-between gap-2"><span class="inline-block px-2 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-900 font-bold text-[10px]">' +
              b.badge +
              "</span></div>" +
              '<div role="heading" aria-level="2" class="text-lg font-black text-slate-900 text-center border-b border-slate-200 pb-2">' +
              b.h +
              "</div>" +
              '<div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1"><p><strong>' +
              b.parties +
              ":</strong> " +
              nameVal +
              " ↔ " +
              empVal +
              " (" +
              roleVal +
              ')</p><p class="text-[11px] text-slate-500">' +
              phoneVal +
              "</p></div>" +
              '<div class="space-y-2">' +
              '<div class="p-2 rounded-lg border border-slate-200"><strong>1. ' +
              b.salaryLbl +
              ":</strong> " +
              (salVal ||
                '<span class="text-slate-400">' + b.pending + "</span>") +
              "</div>" +
              '<div class="p-2 rounded-lg border border-slate-200"><strong>2. ' +
              b.commLbl +
              ":</strong> " +
              (commVal
                ? commVal.replace(/\n/g, "<br>")
                : '<span class="text-slate-400">' + b.pending + "</span>") +
              "</div>" +
              (vehVal
                ? '<div class="p-2 rounded-lg border border-slate-200"><strong>3. ' +
                  b.vehLbl +
                  ":</strong> " +
                  vehVal.replace(/\n/g, "<br>") +
                  "</div>"
                : "") +
              (verbalVal
                ? '<div class="p-2 rounded-lg border border-amber-200 bg-amber-50/40"><strong>' +
                  b.vLbl +
                  ":</strong> " +
                  verbalVal.replace(/\n/g, "<br>") +
                  "</div>"
                : "") +
              (qVal
                ? '<div class="p-2 rounded-lg border border-slate-200"><strong>' +
                  b.qLbl +
                  ":</strong> " +
                  qVal.replace(/\n/g, "<br>") +
                  "</div>"
                : "") +
              "</div></section>"
            );
          })
          .join("");
      } else if (
        serviceId.indexOf("cv") !== -1 ||
        serviceId.indexOf("resume") !== -1
      ) {
        // CV: the layout with your details; content lines are marked as a sample, in the chosen language.
        var CVT = {
          he: {
            role: "התפקיד שלכם",
            sum: "תמצית מקצועית",
            exp: "ניסיון תעסוקתי והישגים",
            sample: "(דוגמה) כאן יופיע הניסוח מתוך קורות החיים שתעלו.",
            list: [
              "(דוגמה) תפקיד, חברה ושנים.",
              "(דוגמה) הישג במספרים, כפי שמסרתם.",
              "(דוגמה) כלים ומערכות שעבדתם איתם.",
            ],
          },
          ar: {
            role: "وظيفتكم",
            sum: "ملخص مهني",
            exp: "الخبرة المهنية والإنجازات",
            sample: "(مثال) ستظهر هنا الصياغة من سيرتكم الذاتية التي ترفعونها.",
            list: [
              "(مثال) الوظيفة والشركة والسنوات.",
              "(مثال) إنجاز بالأرقام كما قدّمتموه.",
              "(مثال) الأدوات والأنظمة التي عملتم بها.",
            ],
          },
        };
        var cvLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = cvLangs
          .map(function (l) {
            var c = CVT[l];
            return (
              '<section dir="rtl"' +
              (isBi && l === "ar"
                ? ' class="mt-6 pt-4 border-t border-slate-200"'
                : "") +
              ">" +
              '<div class="border-b-2 border-[#222120] pb-4 text-center"><div role="heading" aria-level="2" class="text-2xl font-black text-slate-900">' +
              nameVal +
              "</div>" +
              '<p class="text-xs font-bold text-[#1A52A6] mt-1">' +
              c.role +
              '</p><p class="text-[11px] text-slate-500 mt-1">' +
              cityVal +
              " · " +
              phoneVal +
              "</p></div>" +
              '<div class="space-y-4 text-xs leading-relaxed mt-4"><div><h3 class="font-black text-xs text-slate-900 bg-slate-100 p-1.5 rounded">' +
              c.sum +
              '</h3><p class="text-slate-600 mt-1">' +
              c.sample +
              "</p></div>" +
              '<div><h3 class="font-black text-xs text-slate-900 bg-slate-100 p-1.5 rounded">' +
              c.exp +
              '</h3><ul class="list-disc list-inside space-y-1 text-slate-600 mt-1">' +
              c.list
                .map(function (x) {
                  return "<li>" + x + "</li>";
                })
                .join("") +
              "</ul></div></div></section>"
            );
          })
          .join("");
      } else {
        // Contracts and other documents: the parties with your details, in the chosen language.
        var GEN = {
          he: {
            h: "טיוטת מסמך",
            a: "צד א׳",
            b: "צד ב׳",
            bVal: "יפורט במסמך",
            terms: "הסעיפים יופיעו כאן לפי הפרטים והמסמכים שתעלו.",
          },
          ar: {
            h: "مسودة مستند",
            a: "الطرف الأول",
            b: "الطرف الثاني",
            bVal: "يُفصَّل في المستند",
            terms: "ستظهر البنود هنا وفقًا للتفاصيل والمستندات التي ترفعونها.",
          },
        };
        var genLangs = isBi ? ["he", "ar"] : [isArabic ? "ar" : "he"];
        html = genLangs
          .map(function (l) {
            var g = GEN[l];
            return (
              '<section dir="rtl" class="space-y-3 text-xs' +
              (isBi && l === "ar"
                ? " mt-6 pt-4 border-t border-slate-200"
                : "") +
              '">' +
              '<div role="heading" aria-level="2" class="text-xl font-black text-slate-900 text-center border-b border-slate-200 pb-3">' +
              g.h +
              "</div>" +
              '<div class="bg-slate-50 p-3 rounded-xl border border-slate-200"><p><strong>' +
              g.a +
              ":</strong> " +
              nameVal +
              " (" +
              cityVal +
              ')</p><p class="mt-1"><strong>' +
              g.b +
              ":</strong> " +
              g.bVal +
              "</p></div>" +
              (freeTextVal
                ? '<p class="text-slate-700">' + freeTextVal + "</p>"
                : "") +
              '<p class="text-slate-500">' +
              g.terms +
              "</p></section>"
            );
          })
          .join("");
      }

      return html;
    }

    window.buildDocPreviewHtml = function (serviceId, lang) {
      var chosenLang =
        lang ||
        (typeof window.getDocumentLanguage === "function"
          ? window.getDocumentLanguage()
          : null) ||
        window.currentDocLanguage ||
        sessionStorage.getItem("alhaasfalt_doc_lang:" + location.pathname) ||
        "he";
      if (chosenLang === "en") chosenLang = "he";
      return buildDocHtml(serviceId || "general", chosenLang);
    };

    function renderModalContent(serviceId, lang) {
      var dateEl = document.getElementById("pv-doc-date");
      var refEl = document.getElementById("pv-doc-ref");
      var contentEl = document.getElementById("pv-doc-content");

      var today = new Date();
      var dateStr =
        today.getDate() +
        "/" +
        (today.getMonth() + 1) +
        "/" +
        today.getFullYear();
      if (dateEl) dateEl.innerText = dateStr;
      if (refEl)
        refEl.innerText =
          "ALH-" +
          today.getFullYear() +
          "-" +
          Math.floor(1000 + Math.random() * 9000);

      applyUiText(lang);
      var guardEl = document.getElementById("pv-guard");
      var isDocDraft =
        [
          "lease",
          "mou",
          "nda",
          "demand",
          "hearing",
          "termination",
          "conditions",
        ].indexOf(serviceId.replace(/^doc-agreement-/, "")) !== -1 &&
        serviceId.indexOf("doc-agreement-") === 0;
      if (serviceId === "small_claims" || serviceId === "statement_of_defense")
        isDocDraft = true;
      var printLocked =
        serviceId === "small_claims" ||
        serviceId === "small_claim_filing" ||
        serviceId === "statement_of_defense";
      var printBtn = document.getElementById("doc-preview-print-btn");
      if (printBtn) printBtn.style.display = printLocked ? "none" : "";
      var modalRoot = document.getElementById("doc-preview-modal");
      if (modalRoot) {
        if (printLocked) modalRoot.setAttribute("data-print-locked", "");
        else modalRoot.removeAttribute("data-print-locked");
      }
      if (guardEl) {
        guardEl.classList.toggle("hidden", !isDocDraft);
        guardEl.classList.toggle("flex", isDocDraft);
      }
      var marksEl = document.getElementById("pv-guard-marks");
      if (marksEl) marksEl.classList.toggle("hidden", !isDocDraft);
      var wmBox = document.getElementById("pv-watermark");
      if (wmBox && wmBox.parentElement)
        wmBox.parentElement.classList.toggle("hidden", isDocDraft);

      var html = buildDocHtml(serviceId, lang);

      if (typeof freeServiceLabel === "function") freeServiceLabel();
      if (contentEl) {
        contentEl.innerHTML = html;
        // Bilingual: the Arabic half marks missing fields in Arabic too.
        contentEl
          .querySelectorAll('section[lang="ar"] .pv-missing[data-gap]')
          .forEach(function (el) {
            var what = el.getAttribute("data-gap") || "";
            var w = GAP_AR[what] || what;
            el.textContent =
              "[" + UI_TEXT.ar.missing + (w ? ": " + w : "") + "]";
          });
      }
    }

    // Attach click listeners to all preview trigger buttons across the document
    document.addEventListener("click", function (e) {
      var trigger = e.target.closest("[data-open-doc-preview]");
      if (trigger) {
        e.preventDefault();
        var sId = trigger.getAttribute("data-open-doc-preview") || "general";
        lastPreviewTrigger = trigger;
        window.openDocPreviewModal(sId);
      }
    });

    // Close on Escape key or backdrop click
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && modal && !modal.classList.contains("hidden")) {
        window.closeDocPreviewModal();
      }
    });

    if (modal) {
      modal.addEventListener("click", function (e) {
        if (e.target === modal) {
          window.closeDocPreviewModal();
        }
      });
    }
  })();
