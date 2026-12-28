/**
 * Static previews of each CV design with fictional realistic business sample personas, rendered by
 * the same renderCvHtml the order pipeline uses - so the thumbnail in the
 * template picker is the real design, not a sketch.
 */
import type { APIRoute } from "astro";
import { SAMPLE_CV } from "../../data/cv-sample";
import type { CvData } from "../../lib/cv-model";
import { CV_TEMPLATE_CATALOG } from "../../data/cv-template-catalog";
import { cvFontCss } from "../../lib/cv-fonts";
import { renderCvHtml, type CvTemplate, type CvVariant } from "../../lib/cv-templates";

/**
 * Realistic business sample names tailored to each template design persona (Hebrew).
 * When user enters their own name in the form, it is synchronized in real-time.
 */
export const TEMPLATE_SAMPLE_NAMES_HE: Record<string, string> = {
  classic: "אלון כרמלי",
  clean: "דניאל ברק",
  executive: "יובל אדלר",
  asphalt: "רועי שגב",
  ats: "ישראל ישראלי",
  sidebar: "דניאל ברק",
  timeline: "רועי שגב",
  compact: "אלון כרמלי",
  monochrome: "דניאל ברק",
  corporate: "יובל אדלר",
  field: "רועי שגב",
  boardroom: "יובל אדלר",
  summit: "יובל אדלר",
  ledger: "אלון כרמלי",
  atlas: "דניאל ברק",
  vertex: "רועי שגב",
  junior: "דניאל ברק",
  hybrid: "אלון כרמלי",
  agency: "רועי שגב",
  scorecard: "יובל אדלר",
  atelier: "דניאל ברק",
  care: "אלון כרמלי",
  route: "רועי שגב",
  rail: "רועי שגב",
};

/**
 * Opened on its own (not inside the picker's thumbnail iframe): the A4 page
 * centred on grey, a "fictional sample" note, and scaled down to fit phones smoothly.
 */
const STANDALONE = `<style>
html.standalone { background: #F3EBDD; min-height: 100%; overflow-x: hidden }
html.standalone body { background: transparent; padding: 0 0 40px; margin: 0; min-height: 100vh; display: flex; flex-direction: column; align-items: center; overflow-x: hidden }
.sample-note { width: 100%; background: #18181B; color: #fff; font: 600 13px/1.45 Heebo, Arial, sans-serif; text-align: center; padding: 12px 16px; box-sizing: border-box; margin-bottom: 20px; z-index: 10 }
.sample-actions { display: flex; gap: 10px; justify-content: center; flex-wrap: wrap; margin: -8px 0 18px; font: 800 15px/1 Heebo, Arial, sans-serif }
.sample-actions a, .sample-actions button { display: inline-flex; align-items: center; min-height: 46px; padding: 0 18px; border-radius: 12px; background: #1E40AF; color: #fff; text-decoration: none; border: 0; font: inherit; cursor: pointer }
.sample-actions a.ghost, .sample-actions button.ghost { background: #fff; color: #18181B; border: 1px solid #D4D4D8 }
.sample-actions a.btn-back, .sample-actions button.btn-back { background: #ffffff; color: #1E40AF; border: 2px solid #2563EB; font-weight: 900; box-shadow: 0 2px 5px rgba(37, 99, 235, 0.15); transition: all 0.15s ease; }
.sample-actions a.btn-back:hover, .sample-actions button.btn-back:hover { background: #EFF6FF; border-color: #1D4ED8; color: #1D4ED8; }
/* overflow hidden: the unscaled 794px sheet must not widen the phone's layout viewport (it did, so the scale stayed 1 and the page was cut off). */
.preview-stage { width: 100%; max-width: 100vw; display: flex; justify-content: center; overflow: hidden; padding: 0 8px; box-sizing: border-box }
html.standalone .page { margin: 0 auto; background-color: #fff; box-shadow: 0 10px 30px -12px rgba(24, 24, 27, 0.25); transform-origin: top center; flex: none }
</style>
<script>
if (window.self === window.top) {
  document.documentElement.classList.add("standalone");
  addEventListener("DOMContentLoaded", function () {
    var page = document.querySelector(".page");
    if (!page) return;

    var n = document.createElement("div");
    n.className = "sample-note";
    var lang = document.documentElement.lang || "he";
    n.textContent = lang === "ar"
      ? "نموذج توضيحي فقط: جميع البيانات افتراضية. هكذا ستبدو سيرتك الذاتية بهذا التصميم."
      : lang === "en"
      ? "Sample only: all details are fictional. This is how your CV will look in this design."
      : "דוגמה בלבד: שמות ופרטים בדויים. כך ייראו קורות החיים שלכם בעיצוב הזה.";
    document.body.prepend(n);

    // Not a dead end: choose this design, or go back to all of them.
    var id = (location.pathname.split("/").pop() || "").replace(/\\.html$/, "").replace(/[^a-z]/g, "");
    if (id) {
      var bar = document.createElement("div");
      bar.className = "sample-actions";

      // 1. Prominent back to edit & filling button
      var backBtn = document.createElement("button");
      backBtn.type = "button";
      backBtn.className = "btn-back";
      backBtn.textContent = lang === "ar" ? "← العودة لتعديل وتعبئة البيانات" : lang === "en" ? "← Back to Editing & Form" : "← חזרה לעריכה ומילוי פרטים";
      backBtn.addEventListener("click", function () {
        try {
          sessionStorage.setItem("al_haasfalt_preferred_cv_template", id);
          localStorage.setItem("al_haasfalt_preferred_cv_template", id);
        } catch(e) {}
        if (window.opener && !window.opener.closed) {
          try {
            window.opener.focus();
            if (typeof window.opener.selectCvTemplate === "function") {
              window.opener.selectCvTemplate(id, false);
            }
            window.close();
            return;
          } catch(e) {}
        }
        if (window.history.length > 1) {
          window.history.back();
          return;
        }
        location.href = "/services/cv/#resume-form";
      });

      // 2. Choose this design button
      var pick = document.createElement("a");
      pick.href = "/services/cv/?template=" + id + "#resume-upload";
      pick.textContent = lang === "ar" ? "اختيار هذا التصميم ✓" : lang === "en" ? "Choose this design ✓" : "בחירה בעיצוב הזה ✓";
      pick.addEventListener("click", function (e) {
        try {
          sessionStorage.setItem("al_haasfalt_preferred_cv_template", id);
        } catch(e) {}
        if (window.opener && !window.opener.closed) {
          e.preventDefault();
          try {
            window.opener.focus();
            if (typeof window.opener.selectCvTemplate === "function") {
              window.opener.selectCvTemplate(id, true);
            }
            window.close();
            return;
          } catch(err) {}
        }
      });

      // 3. Photo toggle button
      var photoBtn = document.createElement("button");
      photoBtn.type = "button";
      photoBtn.className = "ghost";
      var refreshPhotoBtn = function () {
        var isNoPhoto = document.documentElement.classList.contains("no-photo");
        photoBtn.textContent = isNoPhoto
          ? (lang === "ar" ? "📷 إظهار الصورة" : lang === "en" ? "📷 Show photo" : "📷 הצגת תמונה בתבנית")
          : (lang === "ar" ? "✓ بدون صورة (ATS)" : lang === "en" ? "✓ No photo (Israeli norm)" : "✓ ללא תמונה (המקובל בישראל)");
      };
      refreshPhotoBtn();
      photoBtn.addEventListener("click", function () {
        var isNoPhoto = document.documentElement.classList.contains("no-photo");
        if (isNoPhoto) {
          document.documentElement.classList.remove("no-photo");
          try { sessionStorage.setItem("al_haasfalt_cv_photo_choice", "upload"); } catch (e) {}
        } else {
          document.documentElement.classList.add("no-photo");
          try { sessionStorage.setItem("al_haasfalt_cv_photo_choice", "none"); } catch (e) {}
        }
        refreshPhotoBtn();
      });

      // 4. All designs button
      var all = document.createElement("a");
      all.href = "/templates/cv/";
      all.className = "ghost";
      all.textContent = lang === "ar" ? "كل التصاميم" : lang === "en" ? "All designs" : "כל העיצובים";

      bar.append(backBtn, pick, photoBtn, all);
      n.after(bar);
    }

    var stage = document.createElement("div");
    stage.className = "preview-stage";
    page.parentNode.insertBefore(stage, page);
    stage.appendChild(page);

    var fit = function () {
      var vw = Math.min(document.documentElement.clientWidth || window.innerWidth, window.innerWidth, (window.visualViewport && window.visualViewport.width) || Infinity);
      var availableWidth = Math.min(vw - 16, 794);
      var scale = Math.max(0.25, Math.min(1, availableWidth / 794));
      page.style.transform = "scale(" + scale + ")";
      page.style.transformOrigin = "top center";
      stage.style.height = (1123 * scale + 16) + "px";
    };
    fit();
    addEventListener("resize", fit);
  });
}
</script>`;

/** The ATS variant takes its margins from @page when printed; on screen the preview draws the same A4 sheet. */
const ATS_SHEET = `<style>.page { width: 210mm !important; min-height: 297mm; padding: 14mm 16mm !important; background-color: #fff }</style>`;

/** Photo mode toggle and Real-Time Name Synchronization */
const PHOTO_MODE_TOGGLE = `<style>
html.no-photo .photo,
body.no-photo .photo {
  display: none !important;
}
</style>
<script>
(function() {
  function applyPhotoMode(mode) {
    if (mode === "upload" || mode === "1" || mode === "with-photo") {
      document.documentElement.classList.remove("no-photo");
    } else {
      document.documentElement.classList.add("no-photo");
    }
  }

  // A typed name replaces the fictional one only when it is written in the script of this preview's language
  // (Hebrew letters for he, Latin for en, Arabic for ar); otherwise the fictional name stays.
  function nameMatchesLang(name) {
    var lang = document.documentElement.lang || "he";
    var he = /[\u0590-\u05FF]/.test(name);
    var ar = /[\u0600-\u06FF\u0750-\u077F]/.test(name);
    var lat = /[A-Za-z]/.test(name);
    if (lang === "en") return lat && !he && !ar;
    if (lang === "ar") return ar && !he && !lat;
    return he && !ar && !lat;
  }

  // The sample name of this preview, kept so that clearing the typed name puts it back.
  var sampleName = null;
  function applyCandidateName(name) {
    var heading = document.querySelector(".who h1, .page h1, h1");
    if (!heading) return;
    if (sampleName === null) sampleName = heading.textContent;
    var n = (name || "").trim();
    if (!n) { heading.textContent = sampleName; return; }
    if (!nameMatchesLang(n)) return;
    heading.textContent = n;
  }

  try {
    var p = new URLSearchParams(window.location.search).get("photo");
    if (p === "upload" || p === "1") {
      applyPhotoMode("upload");
    } else if (p === "none" || p === "0") {
      applyPhotoMode("none");
    } else {
      var s = sessionStorage.getItem("al_haasfalt_cv_photo_choice");
      if (s === "upload") applyPhotoMode("upload");
      else applyPhotoMode("none");
    }
  } catch(e) {
    applyPhotoMode("none");
  }

  try {
    // Only an explicit ?name= (the picker posts the typed name itself); the visitor's name is no longer kept in sessionStorage.
    var urlName = new URLSearchParams(window.location.search).get("name");
    if (urlName) applyCandidateName(urlName);
  } catch(e) {}

  window.addEventListener("message", function(ev) {
    if (ev.data && ev.data.type === "cv-set-photo") {
      applyPhotoMode(ev.data.photo);
    }
    if (ev.data && ev.data.type === "cv-set-name") {
      applyCandidateName(ev.data.name);
    }
  });
})();
</script>`;

const CV_PREVIEW_IDS = CV_TEMPLATE_CATALOG.map((t) => t.id);

export function getStaticPaths() {
  return CV_PREVIEW_IDS.map((id) => ({ params: { id } }));
}

/** The preview page of one design for the given sample CV (any language). */
export function renderPreview(id: string, cv: CvData): string {
  const template: CvTemplate = id === "ats" ? "classic" : (id as CvTemplate);
  const variant: CvVariant = id === "ats" ? "ats" : "designed";

  // Tailor sample name & matching email per template if rendering Hebrew sample CV
  const SAMPLE_EMAIL_BY_NAME: Record<string, string> = {
    "אלון כרמלי": "alon.sample@example.com",
    "דניאל ברק": "daniel.sample@example.com",
    "יובל אדלר": "yuval.sample@example.com",
    "רועי שגב": "roi.sample@example.com",
    "ישראל ישראלי": "israel.sample@example.com",
  };
  let customizedCv = cv;
  if (cv.lang === "he") {
    const tailoredName = TEMPLATE_SAMPLE_NAMES_HE[id] || "אלון כרמלי";
    customizedCv = {
      ...cv,
      basics: {
        ...cv.basics,
        name: tailoredName,
        email: SAMPLE_EMAIL_BY_NAME[tailoredName] || cv.basics.email,
      },
    };
  }

  return renderCvHtml(customizedCv, { template, variant, fontCss: cvFontCss("/fonts/cv") })
    .replace("<html", `<html class="no-photo"`)
    .replace("<head>", `<head><meta name="robots" content="noindex"><meta name="viewport" content="width=device-width, initial-scale=1">`)
    .replace("</head>", `${variant === "ats" ? ATS_SHEET : ""}${PHOTO_MODE_TOGGLE}${STANDALONE}</head>`);
}

export const GET: APIRoute = ({ params }) => {
  return new Response(renderPreview(String(params.id), SAMPLE_CV), { headers: { "Content-Type": "text/html; charset=utf-8" } });
};
