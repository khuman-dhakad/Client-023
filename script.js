/* ==========================================================================
   1. PROGRESSIVE ENHANCEMENT: POPOVER POLYFILL (if native popover missing)
   ========================================================================== */
if (!Object.hasOwn(HTMLElement.prototype, "popover")) {
  const s = document.createElement("script");
  s.src = "https://unpkg.com/@oddbird/popover-polyfill@latest/dist/popover.min.js";
  document.head.appendChild(s);
}

/* ==========================================================================
   2. RESPONSIVE NAVBAR (ResizeObserver measurement per modern-web-guidance)
   ========================================================================== */
(() => {
  const header = document.getElementById("site-header");
  const inner = header?.querySelector(".header-inner");
  const menu = document.getElementById("site-menu");
  if (!header || !inner || !menu) return;

  let lastMeasuredWidth = 0;

  const updateNavLayout = () => {
    const currentWidth = header.getBoundingClientRect().width;
    const isCurrentlyWide = header.classList.contains("is-wide");

    // Avoid thrashing while collapsed unless the header grew wider
    if (!isCurrentlyWide && currentWidth <= lastMeasuredWidth) return;

    const wasOpen = !isCurrentlyWide && menu.matches(":popover-open, .\\:popover-open");

    header.classList.add("is-measuring", "is-wide");
    menu.removeAttribute("popover");

    const fits = inner.scrollWidth <= inner.clientWidth;

    if (!fits) {
      header.classList.remove("is-wide");
      menu.setAttribute("popover", "auto");
      if (wasOpen && typeof menu.showPopover === "function") {
        menu.showPopover();
      }
    }

    lastMeasuredWidth = currentWidth;
    requestAnimationFrame(() => header.classList.remove("is-measuring"));
  };

  if ("ResizeObserver" in window) {
    const ro = new ResizeObserver(updateNavLayout);
    ro.observe(header);
    ro.observe(menu);
  } else {
    window.addEventListener("resize", updateNavLayout);
  }
  updateNavLayout();

  // Close mobile popover when a nav link is clicked
  menu.addEventListener("click", (e) => {
    if (e.target.closest("a") && menu.hasAttribute("popover") && typeof menu.hidePopover === "function") {
      menu.hidePopover();
    }
  });
})();

/* ==========================================================================
   3. ACCESSIBLE FORM VALIDATION & LIVE ANNOUNCER
      Follows modern-web-guidance validate-input-after-interaction
   ========================================================================== */
(() => {
  const linkError = (el, shown) => {
    const errorId = el.dataset.error;
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  };

  const announcer = document.createElement("div");
  announcer.setAttribute("aria-live", "polite");
  announcer.classList.add("visually-hidden");
  document.body.append(announcer);
  let announceTimer;
  let announcedField;

  const spokenText = (node) => {
    const copy = node.cloneNode(true);
    copy.querySelectorAll('[aria-hidden="true"]').forEach((n) => n.remove());
    copy.querySelectorAll('[role="img"][aria-label]').forEach((n) => n.replaceWith(`${n.getAttribute("aria-label")}: `));
    return copy.textContent.replace(/\s+/g, " ").trim();
  };

  const announceError = (el) => {
    const error = document.getElementById(el.dataset.error);
    if (!error) return;
    const label = el.labels?.[0] ? `${spokenText(el.labels[0])}: ` : "";
    clearTimeout(announceTimer);
    announcer.textContent = "";
    announcedField = el;
    announceTimer = setTimeout(() => {
      announcer.textContent = label + spokenText(error);
    }, 500);
  };

  const flagged = new WeakSet();
  const announced = new WeakSet();
  const supportsUserInvalid = CSS.supports("selector(:user-invalid)");

  const syncAria = (el, announce = false) => {
    if (!el.matches?.("input, select, textarea")) return;
    const invalid = supportsUserInvalid
      ? el.matches(":user-invalid")
      : el.classList.contains("user-invalid-fallback");

    if (invalid) {
      if (announce && !announced.has(el)) {
        announceError(el);
        announced.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flagged.add(el);
    } else if (flagged.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flagged.delete(el);
      announced.delete(el);
      if (announcedField === el) {
        clearTimeout(announceTimer);
        announcer.textContent = "";
      }
    }
  };

  document.querySelectorAll("input, select, textarea").forEach((el) => syncAria(el));

  document.addEventListener("blur", (e) => {
    if (!supportsUserInvalid && e.target.checkValidity) {
      e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
    }
    syncAria(e.target, true);
  }, true);

  document.addEventListener("input", (e) => {
    if (!supportsUserInvalid && e.target.classList.contains("user-invalid-fallback")) {
      e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
    }
    if (e.target.hasAttribute("aria-invalid")) syncAria(e.target);
  });

  document.addEventListener("change", (e) => {
    if (!supportsUserInvalid && e.target.checkValidity) {
      e.target.classList.toggle("user-invalid-fallback", !e.target.validity.valid);
    }
    syncAria(e.target, true);
  }, true);

  document.addEventListener("invalid", (e) => {
    if (!supportsUserInvalid) e.target.classList.add("user-invalid-fallback");
    announced.add(e.target);
    syncAria(e.target);
  }, true);

  // Handle form submissions (Netlify / Formspree compatible)
  document.querySelectorAll("form").forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();

      const fields = [...form.querySelectorAll("input, select, textarea")];
      let firstInvalid = null;

      for (const field of fields) {
        if (!field.checkValidity()) {
          if (!firstInvalid) firstInvalid = field;
          if (!supportsUserInvalid) field.classList.add("user-invalid-fallback");
          syncAria(field);
        }
      }

      if (firstInvalid) {
        firstInvalid.focus();
        return;
      }

      const submitBtn = form.querySelector('[type="submit"]');
      const statusEl = form.querySelector(".form-status");
      if (submitBtn) submitBtn.disabled = true;

      try {
        // NOTE: On Netlify Forms, posting to "/" with URL-encoded FormData works automatically.
        // For Formspree, set the form's action="https://formspree.io/f/YOUR_ID" and fetch(form.action, ...).
        const action = form.getAttribute("action") || "/";
        const isHashAction = action.startsWith("#");

        if (!isHashAction) {
          const res = await fetch(action, {
            method: "POST",
            headers: { Accept: "application/json" },
            body: new FormData(form),
          });
          if (!res.ok) throw new Error("Submission failed");
        }

        if (statusEl) {
          statusEl.textContent = form.name === "checklist-download"
            ? "Sent! Check your inbox for the Facebook Ads Checklist PDF."
            : "Thank you. Your inquiry has been received—Ariful will reply within 24 hours.";
        }
        form.reset();
        fields.forEach((el) => {
          el.classList.remove("user-invalid-fallback");
          syncAria(el);
        });
      } catch {
        if (statusEl) {
          statusEl.textContent = "Could not send right now. Please message directly on WhatsApp.";
        }
      } finally {
        if (submitBtn) submitBtn.disabled = false;
      }
    });
  });
})();

/* ==========================================================================
   4. OPTIONAL ENGLISH / BANGLA (বাংলা) TOGGLE
      All translatable UI strings live in one place for easy editing.
   ========================================================================== */
const TRANSLATIONS = {
  en: {
    skip_link: "Skip to main content",
    nav_menu: "Menu",
    nav_services: "Services",
    nav_results: "Results",
    nav_mentorship: "Mentorship",
    nav_faq: "FAQ",
    nav_cta: "Book a free call",
    hero_eyebrow: "META ADS SPECIALIST · CLIENT ACQUISITION & MENTORSHIP",
    hero_title: "I help businesses get clients with Meta ads.",
    hero_sub: "Structured Facebook and Instagram ad systems built around cost per lead, booked calls, and measurable return on ad spend—plus practical mentorship for aspiring media buyers.",
    hero_cta_primary: "Book a free call",
    hero_cta_wa: "Message on WhatsApp",
    proof_clients_label: "Clients served",
    proof_spend_label: "Ad spend managed",
    proof_cpl_label: "Avg. cost per lead",
    services_eyebrow: "WHAT I DO FOR BUSINESSES",
    services_title: "Four systems that turn ad spend into booked clients.",
    srv_1_title: "Meta Ads Management",
    srv_2_title: "Ad Strategy & Account Audit",
    srv_3_title: "Lead Generation Funnels",
    srv_4_title: "Retargeting Systems",
    results_eyebrow: "VERIFIED CAMPAIGN LOGS",
    results_title: "Before and after metrics across client accounts.",
    mentor_eyebrow: "1-ON-1 & COHORT MENTORSHIP",
    mentor_title: "Learn how to run Meta ads—and get paying clients.",
    mentor_cta: "Enroll in Mentorship",
    magnet_title: "Get the Facebook Ads Launch Checklist.",
    faq_title: "Clear answers on pricing, timelines, and mentorship.",
    contact_title: "Book a free 20-minute strategy call or send a message.",
  },
  bn: {
    skip_link: "মূল কন্টেন্টে যান",
    nav_menu: "মেনু",
    nav_services: "সার্ভিস",
    nav_results: "রেজাল্ট",
    nav_mentorship: "মেন্টরশিপ",
    nav_faq: "প্রশ্নোত্তর",
    nav_cta: "ফ্রি কল বুক করুন",
    hero_eyebrow: "মেটা অ্যাডস স্পেশালিস্ট · ক্লায়েন্ট অ্যাকুইজিশন ও মেন্টরশিপ",
    hero_title: "আমি মেটা অ্যাডের মাধ্যমে ব্যবসার জন্য ক্লায়েন্ট আনতে সাহায্য করি।",
    hero_sub: "কস্ট পার লিড, বুকড কল এবং পরিমাপযোগ্য ROAS-এর ওপর ভিত্তি করে তৈরি ফেসবুক ও ইনস্টাগ্রাম অ্যাড সিস্টেম—সাথে নতুনদের জন্য প্র্যাকটিক্যাল মেন্টরশিপ।",
    hero_cta_primary: "ফ্রি কল বুক করুন",
    hero_cta_wa: "হোয়াটসঅ্যাপে মেসেজ দিন",
    proof_clients_label: "ক্লায়েন্ট",
    proof_spend_label: "ম্যানেজড অ্যাড স্পেন্ড",
    proof_cpl_label: "গড় কস্ট পার লিড",
    services_eyebrow: "ব্যবসার জন্য আমার সার্ভিস",
    services_title: "চারটি সিস্টেম যা অ্যাড বাজেটকে ক্লায়েন্টে রূপান্তর করে।",
    srv_1_title: "মেটা অ্যাডস ম্যানেজমেন্ট",
    srv_2_title: "অ্যাড স্ট্র্যাটেজি ও অ্যাকাউন্ট অডিট",
    srv_3_title: "লিড জেনারেশন ফানেল",
    srv_4_title: "রিটার্গেটিং সিস্টেম",
    results_eyebrow: "ক্যাম্পেইন রিপোর্ট",
    results_title: "ক্লায়েন্ট অ্যাকাউন্টের আগের ও পরের ফলাফল।",
    mentor_eyebrow: "১-অন-১ ও ব্যাচ মেন্টরশিপ",
    mentor_title: "মেটা অ্যাড চালানো শিখুন—এবং পেয়িং ক্লায়েন্ট পান।",
    mentor_cta: "মেন্টরশিপে এনরোল করুন",
    magnet_title: "ফ্রি ফেসবুক অ্যাডস লঞ্চ চেকলিস্ট নিন।",
    faq_title: "খরচ, সময়সীমা এবং মেন্টরশিপ সম্পর্কে সাধারণ প্রশ্ন।",
    contact_title: "ফ্রি ২০ মিনিটের স্ট্র্যাটেজি কল বুক করুন বা মেসেজ দিন।",
  },
};

(() => {
  const toggleBtn = document.getElementById("lang-toggle");
  if (!toggleBtn) return;

  let currentLang = "en";
  toggleBtn.addEventListener("click", () => {
    currentLang = currentLang === "en" ? "bn" : "en";
    document.documentElement.lang = currentLang;
    toggleBtn.setAttribute("aria-pressed", String(currentLang === "bn"));
    toggleBtn.setAttribute(
      "aria-label",
      currentLang === "bn" ? "Switch language to English" : "Switch language to Bangla"
    );

    const dict = TRANSLATIONS[currentLang];
    document.querySelectorAll("[data-i18n]").forEach((el) => {
      const key = el.getAttribute("data-i18n");
      if (dict[key]) el.textContent = dict[key];
    });
  });
})();
