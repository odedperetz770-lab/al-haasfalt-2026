// @ts-nocheck
// Bundled client logic for ServicePaymentBox.astro (extracted from inline define:vars script to cut ~29-58KB per page).
function initPaymentBox(widgetEl) {
  if (!widgetEl || widgetEl.dataset.ppBound === "1") return;
  widgetEl.dataset.ppBound = "1";
  let cfg = {};
  try {
    cfg = JSON.parse(widgetEl.dataset.paymentConfig || "{}");
  } catch {
    return;
  }
  const {
    boxId,
    amount,
    itemName,
    serviceId,
    canonicalServiceId,
    completedStorageKey,
    trackingId,
    sessionKey,
    amountKey,
  } = cfg;
    const container = document.getElementById(boxId);
    const widget = container?.closest("[data-payment-widget]");
    if (!container || !widget) return;

    const fallbackCta = widget.querySelector("[data-fallback-cta]");
    const successMsg = widget.querySelector("[data-payment-success]");
    const errorMsg = widget.querySelector("[data-payment-error]");
    const sandboxBadge = container
      .closest(".service-payment-card")
      ?.querySelector("[data-sandbox-badge]");
    // "loading" until PayPal buttons render; "unavailable" when the config,
    // the SDK or the credentials fail. The page must never sit on "loading".
    let paymentState = "loading";
    let pendingUnavailableReason = "";
    const SDK_TIMEOUT_MS = 15000;

    function hideEl(el) {
      if (!el) return;
      el.hidden = true;
      el.classList.add("hidden");
    }

    function showEl(el) {
      if (!el) return;
      el.hidden = false;
      el.classList.remove("hidden");
    }

    hideEl(successMsg);
    hideEl(errorMsg);
    hideEl(sandboxBadge);

    function showUnavailable(reason) {
      if (paymentState === "ready") return;
      paymentState = "unavailable";
      if (reason) console.warn("[payment] unavailable:", reason);
      hideEl(successMsg);
      const ack = ackBox();
      if (ack && !ack.checked) {
        pendingUnavailableReason = reason || "unavailable";
        hideEl(errorMsg);
        return;
      }
      pendingUnavailableReason = "";
      if (errorMsg) {
        errorMsg.innerHTML =
          'הסליקה בכרטיס אשראי ו-PayPal אינה זמינה כרגע. נסו שוב בעוד מספר רגעים או <a href="/contact/" class="font-bold underline text-rose-900 flex min-h-[44px] items-center mt-1.5">פנו אלינו בטופס יצירת קשר ←</a>';
        showEl(errorMsg);
      }
      if (fallbackCta) {
        fallbackCta.style.display = "flex";
        fallbackCta.textContent = "נסו שוב";
      }
      const couponBox = widget.querySelector("[data-coupon]");
      if (couponBox) couponBox.open = true;
    }

    // The page can veto checkout (e.g. /database/ until a territory and a category
    // are chosen) by calling preventDefault() on this event; it shows its own message.
    /** This box's SelfHelpAck checkbox (every box has one; the server refuses an order without it). */
    function ackBox() {
      return widget
        ? widget.querySelector("input[data-self-help-ack-check]")
        : null;
    }
    const initAck = ackBox();
    if (initAck) {
      initAck.addEventListener("change", function () {
        if (initAck.checked) {
          hideEl(errorMsg);
          if (pendingUnavailableReason) {
            const r = pendingUnavailableReason;
            pendingUnavailableReason = "";
            showUnavailable(r);
          }
        } else {
          hideEl(errorMsg);
        }
      });
    }
    function preflightOk() {
      const ack = ackBox();
      if (ack && !ack.checked) {
        showError(
          "יש לסמן את תיבת האישור (כלי לעזרה עצמית, תקנון ומדיניות פרטיות) לפני התשלום.",
        );
        try {
          ack.focus();
          ack.scrollIntoView({ behavior: "smooth", block: "center" });
        } catch (_) {}
        return false;
      }
      try {
        return window.dispatchEvent(
          new CustomEvent("payment:preflight", {
            cancelable: true,
            detail: { serviceId: serviceId },
          }),
        );
      } catch (_) {
        return true;
      }
    }

    if (fallbackCta) {
      fallbackCta.addEventListener("click", function (e) {
        e.preventDefault();
        if (!preflightOk()) return;
        if (paymentState === "unavailable") {
          location.reload();
          return;
        }
        const btn = container.querySelector("iframe, button, [role='button']");
        if (btn) {
          btn.scrollIntoView({ behavior: "smooth", block: "center" });
          btn.focus();
        } else {
          fallbackCta.textContent = "טוען מסך תשלום מאובטח...";
          setTimeout(function () {
            if (paymentState === "loading")
              showUnavailable("buttons not rendered after click");
          }, 10000);
        }
      });
    }

    // The amount shown in this box. With a linked request the SERVER says what is being sold and
    // for how much (e.g. an article with a custom image is 35 ₪ even if the page was built with 30);
    // the page's own serviceId / amount are only the starting text. Nothing here is sent as a price.
    let shownAmount = Number(amount) || 0;
    function linkedRequestId() {
      try {
        return sessionKey ? sessionStorage.getItem(sessionKey) : null;
      } catch (_) {
        return null;
      }
    }
    let lastQuotedFor = "";
    function refreshServerQuote() {
      const requestId = linkedRequestId();
      if (!requestId || requestId === lastQuotedFor) return;
      lastQuotedFor = requestId;
      fetch("/api/payment/quote", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: serviceId,
          requestId: requestId,
          quantity: 1,
        }),
      })
        .then(function (res) {
          return res.ok ? res.json() : null;
        })
        .then(function (q) {
          if (!q || typeof q.amount !== "number") return;
          shownAmount = q.amount;
          // The price line sits in the card, outside the PayPal widget, so search the whole card.
          const card = container.closest(".service-payment-card") || widget;
          const priceEl = card.querySelector("[data-pp-price]");
          if (priceEl) {
            priceEl.textContent = q.amount + " ₪";
            // Keep LivePrices from writing another product's price into this box.
            priceEl.setAttribute("data-live-price", q.serviceId);
          }
          if (fallbackCta && fallbackCta.hasAttribute("data-live-price"))
            fallbackCta.setAttribute("data-live-price", q.serviceId);
          const cardAmount = card.querySelector("[data-pp-card-amount]");
          if (cardAmount) cardAmount.textContent = q.amount + " ₪";
        })
        .catch(function () {
          lastQuotedFor = "";
        });
    }
    refreshServerQuote();
    // The page's form saves the request id and then fires this; on a phone the box may already be in view.
    document.addEventListener("resume-form:submitted", function () {
      refreshServerQuote();
    });
    try {
      new IntersectionObserver(function (entries) {
        if (
          entries.some(function (e) {
            return e.isIntersecting;
          })
        )
          refreshServerQuote();
      }).observe(widget);
    } catch (_) {}

    function liveQuantity() {
      if (!amountKey) return 1;
      try {
        const raw = sessionStorage.getItem(amountKey);
        const parsed = raw ? parseInt(raw, 10) : 1;
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
      } catch {
        return 1;
      }
    }

    function showPaidSuccess(paymentRef, result) {
      document.dispatchEvent(
        new CustomEvent("ah:flow", { detail: { type: "PAID" } }),
      );
      document.dispatchEvent(
        new CustomEvent("payment:success", {
          detail: { serviceId, paymentRef, result },
        }),
      );
      if (
        serviceId === "right_timing" &&
        result &&
        typeof result.emailSent === "boolean" &&
        successMsg &&
        !successMsg.querySelector("[data-email-status-line]")
      ) {
        const emailLine = document.createElement("span");
        emailLine.setAttribute("data-email-status-line", "");
        emailLine.style.display = "block";
        emailLine.style.marginTop = "0.4rem";
        emailLine.style.fontSize = "0.85rem";
        emailLine.textContent = result.emailSent
          ? "בקשת שליחת המייל נמסרה לספק הדיוור. אם אינה מופיעה בתיבה הראשית, בדקו גם בתיקיית הספאם / דואר זבל."
          : "התשלום אומת, אך שליחת המייל האוטומטית מתעכבת כרגע — ניתן להמשיך לצפות בתוצר כאן או באזור האישי.";
        successMsg.appendChild(emailLine);
      }
      // Order number + personal page on the confirmation screen.
      if (
        result &&
        result.orderNo &&
        successMsg &&
        !successMsg.querySelector("[data-order-line]")
      ) {
        const line = document.createElement("span");
        line.setAttribute("data-order-line", "");
        line.style.display = "block";
        line.style.marginTop = "0.5rem";
        line.style.fontSize = "1.05rem";
        line.textContent = "מספר ההזמנה שלך: " + result.orderNo + ". ";
        if (
          result.orderUrl &&
          /^https:\/\/al-haasfalt\.com\/order\/[a-f0-9]{64}$/.test(
            result.orderUrl,
          )
        ) {
          const a = document.createElement("a");
          a.href = result.orderUrl;
          a.textContent = "מעקב אחרי ההזמנה באזור האישי ←";
          a.style.textDecoration = "underline";
          a.style.fontWeight = "900";
          line.appendChild(a);
        }
        successMsg.appendChild(line);
      }
      // Lets a page tool (e.g. GoReady report) prove the payment to the server.
      if (paymentRef) {
        try {
          sessionStorage.setItem("paid-ref:" + serviceId, paymentRef);
        } catch (e) {}
      }
      if (fallbackCta) fallbackCta.style.display = "none";
      container.style.display = "none";
      const badges = widget.querySelector(".trust-badges");
      if (badges) badges.style.display = "none";
      const bitBtn = widget.querySelector("[data-bit-fallback]");
      if (bitBtn) bitBtn.style.display = "none";
      hideEl(errorMsg);
      hideEl(sandboxBadge);
      showEl(successMsg);
      // Status tracker: received (done) -> AI processing (active) -> report -> email.
      const tracker = widget.querySelector("[data-status-tracker]");
      if (tracker) {
        tracker.classList.remove("hidden");
        tracker.querySelectorAll("li").forEach(function (li) {
          const step = Number(li.getAttribute("data-step"));
          li.classList.toggle("is-done", step === 0);
          li.classList.toggle("is-active", step === 1);
        });
      }
      const nextStepBanner = widget.querySelector("[data-next-step-success]");
      if (nextStepBanner) {
        nextStepBanner.removeAttribute("hidden");
      }
      if (canonicalServiceId && completedStorageKey) {
        try {
          const rawCompleted = localStorage.getItem(completedStorageKey);
          let completedArr = rawCompleted ? JSON.parse(rawCompleted) : [];
          if (!Array.isArray(completedArr)) completedArr = [];
          if (completedArr.indexOf(canonicalServiceId) === -1) {
            completedArr.push(canonicalServiceId);
            localStorage.setItem(
              completedStorageKey,
              JSON.stringify(completedArr),
            );
          }
        } catch (e) {}
      }
      if (serviceId === "database_access") {
        setTimeout(function () {
          location.reload();
        }, 1500);
      }
      try {
        window.dispatchEvent(
          new CustomEvent("payment:success", {
            detail: {
              serviceId: serviceId,
              paymentRef: paymentRef || null,
              amount: shownAmount,
            },
          }),
        );
      } catch (e) {}
    }

    function showError(customText) {
      hideEl(successMsg);
      if (errorMsg) {
        var baseText = customText || "אירעה שגיאה בעיבוד התשלום המאובטח.";
        errorMsg.innerHTML =
          baseText +
          '<br><a href="/contact/" class="font-bold underline text-rose-900 inline-block mt-2">עזרה בהשלמת ההזמנה בטופס יצירת קשר ←</a>';
        showEl(errorMsg);
      }
      if (fallbackCta) {
        fallbackCta.style.display = "flex";
        fallbackCta.textContent = "נסו שוב";
      }
    }

    function showFallback() {
      if (fallbackCta) {
        fallbackCta.style.display = "flex";
      }
    }

    // Coupons (validated and priced server-side; partial discounts go through normal payment only).
    // Client-side test-bypass and 100%-coupon unlock paths are removed; entitlement is enforced server-side.
    const couponInput = widget.querySelector("[data-coupon-code]");
    const couponApply = widget.querySelector("[data-coupon-apply]");
    const couponMsg = widget.querySelector("[data-coupon-msg]");
    const card = container.closest(".service-payment-card");
    const priceEl = card ? card.querySelector("[data-pp-price]") : null;
    const originalEl = card ? card.querySelector("[data-pp-original]") : null;
    const discountEl = card ? card.querySelector("[data-pp-discount]") : null;
    let activeCoupon = null;

    function couponNote(text, ok) {
      if (!couponMsg) return;
      couponMsg.textContent = text;
      couponMsg.classList.toggle("text-rose-600", !ok);
      couponMsg.classList.toggle("text-emerald-800", !!ok);
      couponMsg.classList.remove("hidden");
    }

    function showDiscount(coupon) {
      if (originalEl) {
        originalEl.textContent = coupon.listAmount + " ₪";
        originalEl.hidden = false;
      }
      if (priceEl) priceEl.textContent = coupon.amount + " ₪";
      if (discountEl) {
        discountEl.textContent =
          "הנחת קופון " +
          coupon.percent +
          "%: חיסכון של " +
          (coupon.listAmount - coupon.amount) +
          " ₪";
        discountEl.hidden = false;
      }
    }

    couponApply?.addEventListener("click", function () {
      const typed = (couponInput?.value || "").trim();
      if (!typed) return;
      if (couponMsg) couponMsg.classList.add("hidden");
      couponApply.disabled = true;
      fetch("/api/payment/coupon", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          coupon: typed,
          serviceId: serviceId,
          quantity: liveQuantity(),
          // Same product as the order: the server derives it from the linked request.
          requestId: linkedRequestId() || undefined,
          region:
            serviceId === "database_access"
              ? sessionStorage.getItem("db-unlock-region") || ""
              : undefined,
          category:
            serviceId === "database_access"
              ? sessionStorage.getItem("db-unlock-category") || ""
              : undefined,
        }),
      })
        .then(function (res) {
          return res.json();
        })
        .catch(function () {
          return null;
        })
        .then(function (coupon) {
          if (
            coupon &&
            coupon.valid &&
            !coupon.free &&
            Number(coupon.amount) > 0
          ) {
            showDiscount(coupon);
            activeCoupon = typed;
            couponNote(
              "הקופון הופעל. כפתורי התשלום יחייבו " + coupon.amount + " ₪.",
              true,
            );
            return;
          }
          couponNote((coupon && coupon.error) || "קוד הקופון לא תקף.", false);
        })
        .finally(function () {
          couponApply.disabled = false;
        });
    });

    // Client ID + mode come from the Worker so the browser SDK and the
    // server-side order API always point at the same PayPal environment.
    fetch("/api/paypal/config", { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .catch(function () {
        return null;
      })
      .then(function (config) {
        if (!config || !config.clientId) {
          showUnavailable(
            config
              ? "payment credentials rejected (mode " + config.mode + ")"
              : "config request failed",
          );
          return;
        }
        if (sandboxBadge) {
          if (config.mode === "sandbox") {
            sandboxBadge.classList.add("inline-block");
            showEl(sandboxBadge);
          } else {
            sandboxBadge.classList.remove("inline-block");
            hideEl(sandboxBadge);
          }
        }
        loadSdk(config.clientId, config.currency || "ILS");
      });

    function loadSdk(clientId, currency) {
      const cur = currency || "ILS";
      const sdkSrc = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=${encodeURIComponent(cur)}&intent=capture&components=buttons&enable-funding=card&disable-funding=venmo,paylater,credit&locale=he_IL`;
      // One SDK per page, shared by every payment box on it. A second <script> used to replace
      // window.paypal, and the box that had already drawn its buttons was left empty.
      const script = {};
      script.onerror = function () {
        showUnavailable("PayPal SDK network load failed");
      };
      script.onload = function () {
        if (!window.paypal) {
          showUnavailable("paypal global missing after SDK load");
          return;
        }
        try {
          const shared = {
            style: {
              layout: "vertical",
              color: "gold",
              shape: "pill",
              label: "pay",
              height: 45,
              tagline: false,
            },
            onClick: function (data, actions) {
              return preflightOk() ? actions.resolve() : actions.reject();
            },
            createOrder: function (data) {
              if (!preflightOk()) return Promise.reject(new Error("preflight"));
              hideEl(errorMsg);
              try {
                window.dispatchEvent(
                  new CustomEvent("checkout:begin", {
                    detail: {
                      serviceId: serviceId,
                      method:
                        data && data.paymentSource === "card"
                          ? "card"
                          : "paypal",
                    },
                  }),
                );
              } catch (_) {}
              try {
                return fetch("/api/paypal/create-order", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    serviceId: serviceId,
                    quantity: liveQuantity(),
                    region:
                      serviceId === "database_access"
                        ? sessionStorage.getItem("db-unlock-region") || ""
                        : undefined,
                    category:
                      serviceId === "database_access"
                        ? sessionStorage.getItem("db-unlock-category") || ""
                        : undefined,
                    coupon: activeCoupon || undefined,
                    selfHelpAck: !!(ackBox() && ackBox().checked),
                    ackVersion:
                      (ackBox() && ackBox().getAttribute("data-ack-version")) ||
                      undefined,
                    requestId:
                      (sessionKey
                        ? sessionStorage.getItem(sessionKey)
                        : null) || undefined,
                  }),
                })
                  .then(function (res) {
                    return res.json().then(function (data) {
                      if (!res.ok || !data || !data.id) {
                        var userErr =
                          (data && (data.userMessage || data.error)) ||
                          "חלה שגיאה ביצירת ההזמנה בפייפל.";
                        showError(userErr);
                        throw new Error(userErr);
                      }
                      return data.id;
                    });
                  })
                  .catch(function (err) {
                    showError(
                      err && err.message
                        ? err.message
                        : "חלה תקלה זמנית. אנא נסו שוב או פנו אלינו.",
                    );
                    throw err;
                  });
              } catch (e) {
                showError(
                  "שגיאה מקומית ביצירת הזמנה. אנא רעננו את העמוד או פנו אלינו.",
                );
                return Promise.reject(e);
              }
            },
            onApprove: function (data, actions) {
              try {
                return actions.order
                  .capture()
                  .then(function () {
                    const serviceRequestId = sessionKey
                      ? sessionStorage.getItem(sessionKey)
                      : null;
                    return fetch("/api/paypal/confirm-capture", {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({
                        orderId: data.orderID,
                        itemName: itemName,
                        serviceRequestId: serviceRequestId || undefined,
                        region:
                          serviceId === "database_access"
                            ? sessionStorage.getItem("db-unlock-region") || ""
                            : undefined,
                        category:
                          serviceId === "database_access"
                            ? sessionStorage.getItem("db-unlock-category") || ""
                            : undefined,
                      }),
                    })
                      .then(function (res) {
                        return res.json();
                      })
                      .then(function (result) {
                        if (!result || !result.verified) {
                          showError(
                            result && result.error
                              ? result.error
                              : "התשלום עבר אך דורש אימות נוסף. נציג יבדוק זאת ידנית.",
                          );
                          return;
                        }
                        showPaidSuccess(result.paymentRef, result);
                      })
                      .catch(function () {
                        showError(
                          "התשלום עבר אך התעכב באימות השרת. פנו אלינו בטופס יצירת קשר ונשלים את ההזמנה.",
                        );
                      });
                  })
                  .catch(function (captureErr) {
                    console.error("[PayPal] capture rejected:", captureErr);
                    var cStr = String(captureErr || "");
                    var captureMsg = "פייפל לא אישר את השלמת החיוב.";
                    if (
                      cStr.includes("INSTRUMENT_DECLINED") ||
                      cStr.includes("CANNOT_PAY_THIS_PAYEE") ||
                      cStr.includes("PAYER_ACCOUNT_RESTRICTED")
                    ) {
                      captureMsg =
                        "לא ניתן לשלם באמצעות חשבון זה (בדיקת מוכר עצמית או כרטיס שנדחה). אנא נסו כרטיס אחר.";
                    }
                    showError(captureMsg);
                  });
              } catch (syncErr) {
                console.error("[PayPal] onApprove exception:", syncErr);
                showError("חלה שגיאה בסיום התשלום. לא חויבת כפול.");
              }
            },
            onError: function (err) {
              console.error("[PayPal] SDK onError:", err);
              var errStr = String(err || "");
              var msg = "אירעה שגיאה בעיבוד התשלום מול פייפל.";
              if (
                errStr.includes("CANNOT_PAY_THIS_PAYEE") ||
                errStr.includes("INSTRUMENT_DECLINED") ||
                errStr.includes("PAYEE_ACCOUNT_RESTRICTED")
              ) {
                msg =
                  "לא ניתן לשלם באמצעות חשבון זה (בדיקת מוכר עצמית או כרטיס שנדחה). אנא נסו כרטיס אשראי אחר.";
              }
              showError(msg);
            },
            onCancel: function () {
              if (errorMsg) {
                errorMsg.innerHTML =
                  'התשלום בוטל. לא בוצע חיוב. ניתן לנסות שוב או <a href="/contact/" class="font-bold underline text-rose-900 inline-block mt-1.5">לפנות אלינו בטופס יצירת קשר ←</a>';
                errorMsg.classList.remove("hidden");
              }
              if (fallbackCta) {
                fallbackCta.style.display = "flex";
                fallbackCta.textContent = "נסו שוב";
              }
            },
          };

          const funding = window.paypal.FUNDING || {};
          // Card (guest checkout without PayPal account) first and prominent, then PayPal, then wallets.
          const preferred = [
            funding.CARD,
            funding.PAYPAL,
            funding.APPLEPAY,
            funding.GOOGLEPAY,
          ].filter(Boolean);

          function styleFor(fundingSource) {
            const base = shared.style;
            if (fundingSource && fundingSource === funding.PAYPAL)
              return Object.assign({}, base, {
                color: "gold",
                shape: "pill",
                label: "paypal",
                height: 45,
              });
            if (fundingSource && fundingSource === funding.CARD)
              return Object.assign({}, base, {
                color: "black",
                shape: "pill",
                label: "pay",
                height: 48,
              });
            if (fundingSource)
              return Object.assign({}, base, {
                color: "black",
                shape: "pill",
                height: 45,
              });
            return base;
          }

          function renderButtons(fundingSource) {
            const options = fundingSource
              ? Object.assign({}, shared, {
                  fundingSource: fundingSource,
                  style: styleFor(fundingSource),
                })
              : shared;
            const button = window.paypal.Buttons(options);
            if (
              fundingSource &&
              typeof button.isEligible === "function" &&
              !button.isEligible()
            ) {
              return Promise.resolve(false);
            }
            const mount = document.createElement("div");
            mount.className = "payment-method-slot";
            if (fundingSource === funding.CARD) {
              mount.classList.add("payment-card-slot");
              mount.setAttribute("data-payment-method", "card");
              const cardHeader = document.createElement("div");
              cardHeader.className =
                "text-xs font-bold text-slate-800 mb-1.5 flex items-center justify-between";
              cardHeader.innerHTML =
                '<span>💳 תשלום בכרטיס אשראי (ללא חשבון PayPal)</span><span class="text-amber-800 font-extrabold" data-pp-card-amount>' +
                (shownAmount > 0 ? shownAmount + " ₪" : "") +
                "</span>";
              mount.appendChild(cardHeader);
            } else if (fundingSource === funding.PAYPAL) {
              mount.classList.add("payment-paypal-slot");
              mount.setAttribute("data-payment-method", "paypal");
              const ppHeader = document.createElement("div");
              ppHeader.className =
                "text-xs font-semibold text-slate-600 mb-1.5 mt-2.5";
              ppHeader.innerHTML =
                "<span>או תשלום באמצעות חשבון PayPal:</span>";
              mount.appendChild(ppHeader);
            }
            container.appendChild(mount);
            return button
              .render(mount)
              .then(function () {
                return true;
              })
              .catch(function () {
                mount.remove();
                return false;
              });
          }

          let chain = Promise.resolve(false);
          if (preferred.length) {
            preferred.forEach(function (source) {
              chain = chain.then(function (any) {
                return renderButtons(source).then(function (ok) {
                  return any || ok;
                });
              });
            });
          } else {
            chain = renderButtons(null);
          }

          chain
            .then(function (any) {
              if (any) return true;
              return renderButtons(null);
            })
            .then(function (any) {
              if (!any) {
                showUnavailable("no eligible PayPal buttons");
                return;
              }
              paymentState = "ready";
              if (fallbackCta) fallbackCta.style.display = "none";
              /* Payment buttons remain visible; no client-side free-coupon bypass. */
            })
            .catch(function (err) {
              showUnavailable(String(err));
            });
        } catch (e) {
          showUnavailable(String(e));
        }
      };
      script.onerror = function () {
        showUnavailable("PayPal SDK failed to load");
      };
      setTimeout(function () {
        if (paymentState === "loading") showUnavailable("PayPal SDK timeout");
      }, SDK_TIMEOUT_MS);
      if (!window.__alhPaypalSdk) {
        window.__alhPaypalSdk = new Promise(function (resolve, reject) {
          const tag = document.createElement("script");
          tag.src = sdkSrc;
          tag.onload = resolve;
          tag.onerror = reject;
          document.head.appendChild(tag);
        });
      }
      window.__alhPaypalSdk.then(
        function () {
          script.onload();
        },
        function () {
          script.onerror();
        },
      );
    }
}

function initAllPaymentBoxes() {
  document
    .querySelectorAll("[data-payment-widget][data-payment-config]")
    .forEach(initPaymentBox);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAllPaymentBoxes);
} else {
  initAllPaymentBoxes();
}
