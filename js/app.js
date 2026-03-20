/* ========================================
   AI 大補帖 — Main JavaScript
   純 Vanilla JS，零外部依賴
   ======================================== */

(function () {
  "use strict";

  /* ----- Sidebar Navigation ----- */
  var menuToggle = document.querySelector(".menu-toggle");
  var sidebar = document.querySelector(".sidebar");
  var backdrop = document.querySelector(".sidebar-backdrop");

  function closeSidebar() {
    if (sidebar) sidebar.classList.remove("open");
    if (backdrop) backdrop.classList.remove("show");
    // C-03: Remove inert from main content when closing sidebar
    var mainEl = document.querySelector(".main-content") || document.querySelector("main");
    if (mainEl) mainEl.removeAttribute("inert");
  }

  if (menuToggle) {
    menuToggle.addEventListener("click", function () {
      var isOpening = !sidebar.classList.contains("open");
      sidebar.classList.toggle("open");
      backdrop.classList.toggle("show");

      // C-03: Focus trap for mobile sidebar
      var mainEl = document.querySelector(".main-content") || document.querySelector("main");
      if (isOpening) {
        if (mainEl) mainEl.setAttribute("inert", "");
        var firstLink = sidebar.querySelector(".nav-link");
        if (firstLink) firstLink.focus();
      } else {
        if (mainEl) mainEl.removeAttribute("inert");
      }
    });
  }

  if (backdrop) {
    backdrop.addEventListener("click", closeSidebar);
  }

  /* Highlight current page in nav */
  var currentPage = window.location.pathname.split("/").pop() || "index.html";
  document.querySelectorAll(".sidebar-nav a").forEach(function (link) {
    var href = link.getAttribute("href").split("/").pop();
    if (href === currentPage) {
      link.classList.add("active");
    }
  });

  /* ----- Flip Cards (AI 101) ----- */
  document.querySelectorAll(".flip-card-header").forEach(function (header) {
    function toggleCard() {
      var card = header.closest(".flip-card");
      card.classList.toggle("open");
      header.setAttribute("aria-expanded", card.classList.contains("open") ? "true" : "false");
    }
    header.addEventListener("click", toggleCard);
    header.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        toggleCard();
      }
    });
  });

  /* ----- Copy to Clipboard (Prompt Library) ----- */
  document.querySelectorAll(".copy-btn").forEach(function (btn) {
    btn.addEventListener("click", function () {
      var promptBody = btn.closest(".prompt-card").querySelector(".prompt-body");
      if (!promptBody) return;

      var text = promptBody.innerText || promptBody.textContent;

      copyToClipboard(text).then(function () {
        var originalHTML = btn.innerHTML;
        btn.classList.add("copied");
        btn.innerHTML = "\u2713 已複製！";

        // H-03: aria-live announcement for screen readers
        var announce = document.getElementById("copy-announce");
        if (!announce) {
          announce = document.createElement("div");
          announce.id = "copy-announce";
          announce.setAttribute("role", "status");
          announce.setAttribute("aria-live", "polite");
          announce.className = "sr-only";
          document.body.appendChild(announce);
        }
        announce.textContent = "已複製到剪貼簿";

        setTimeout(function () {
          btn.classList.remove("copied");
          btn.innerHTML = originalHTML;
          announce.textContent = "";
        }, 1500);
      });
    });
  });

  function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).catch(function () {
        return fallbackCopy(text);
      });
    }
    return fallbackCopy(text);
  }

  function fallbackCopy(text) {
    return new Promise(function (resolve, reject) {
      var textarea = document.createElement("textarea");
      textarea.value = text;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      try {
        document.execCommand("copy");
        resolve();
      } catch (err) {
        reject(err);
      } finally {
        document.body.removeChild(textarea);
      }
    });
  }

  /* ----- Tab Switching (Prompt Library) ----- */
  var tabBtns = document.querySelectorAll(".tab-btn");
  var tabPanels = document.querySelectorAll(".tab-panel");

  tabBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.dataset.tab;

      tabBtns.forEach(function (b) {
        b.classList.remove("active");
        b.setAttribute("aria-selected", "false");
      });
      btn.classList.add("active");
      btn.setAttribute("aria-selected", "true");

      tabPanels.forEach(function (panel) {
        panel.classList.toggle("active", panel.id === "tab-" + target);
      });

      var searchInput = document.querySelector(".prompt-search");
      if (searchInput) {
        searchInput.value = "";
        resetAllSearch();
      }
    });
  });

  // C-02: Keyboard navigation for tabs (ArrowLeft / ArrowRight)
  var tabBar = document.querySelector(".tab-bar");
  if (tabBar) {
    tabBar.addEventListener("keydown", function (e) {
      var tabs = Array.from(tabBar.querySelectorAll("[role=\"tab\"]"));
      if (tabs.length === 0) tabs = Array.from(tabBtns);
      var current = tabs.findIndex(function (t) {
        return t.getAttribute("aria-selected") === "true" || t.classList.contains("active");
      });
      var next = current;
      if (e.key === "ArrowRight") next = (current + 1) % tabs.length;
      else if (e.key === "ArrowLeft") next = (current - 1 + tabs.length) % tabs.length;
      else return;
      e.preventDefault();
      tabs[next].click();
      tabs[next].focus();
    });
  }

  /* ----- Prompt Filter (Tab 1: 優選) ----- */
  var filterBtns = document.querySelectorAll("#tab-featured .filter-btn");
  var featuredCards = document.querySelectorAll("#tab-featured .prompt-card");

  filterBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var filter = btn.dataset.filter;

      filterBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");

      featuredCards.forEach(function (card) {
        if (filter === "all") {
          card.style.display = "";
        } else {
          var tags = card.dataset.tags || "";
          card.style.display = tags.includes(filter) ? "" : "none";
        }
      });
    });
  });

  /* ----- Prompt Search (Tab 2: 全部) ----- */
  var searchInput = document.querySelector(".prompt-search");
  var allSections = document.querySelectorAll("#tab-all .prompt-section");
  var countHint = document.querySelector(".prompt-count-hint");

  function resetAllSearch() {
    allSections.forEach(function (section) {
      section.classList.remove("hidden");
      section.querySelectorAll(".prompt-card").forEach(function (card) {
        card.classList.remove("hidden");
      });
    });
    updateCountHint(null);
  }

  function updateCountHint(count) {
    if (!countHint) return;
    if (count === null) {
      countHint.textContent = "";
    } else {
      countHint.textContent = "\u627E\u5230 " + count + " \u500B\u76F8\u95DC\u7684 Prompt";
    }
  }

  if (searchInput) {
    searchInput.addEventListener("input", function () {
      var query = searchInput.value.trim().toLowerCase();

      if (!query) {
        resetAllSearch();
        return;
      }

      var totalVisible = 0;

      allSections.forEach(function (section) {
        var cards = section.querySelectorAll(".prompt-card");
        var sectionVisible = 0;

        cards.forEach(function (card) {
          var searchable = (card.dataset.searchable || "").toLowerCase();
          var title = card.querySelector("h3") ? card.querySelector("h3").textContent.toLowerCase() : "";
          var body = card.querySelector(".prompt-body") ? card.querySelector(".prompt-body").textContent.toLowerCase() : "";
          var haystack = searchable + " " + title + " " + body;

          if (haystack.indexOf(query) !== -1) {
            card.classList.remove("hidden");
            sectionVisible++;
          } else {
            card.classList.add("hidden");
          }
        });

        section.classList.toggle("hidden", sectionVisible === 0);
        totalVisible += sectionVisible;
      });

      updateCountHint(totalVisible);
    });
  }

  /* ----- Category Quick Scroll (Tab 2: 全部) ----- */
  var catBtns = document.querySelectorAll(".cat-btn");
  catBtns.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var targetId = btn.dataset.cat;
      var target = document.getElementById(targetId);
      if (!target) return;

      catBtns.forEach(function (b) { b.classList.remove("active"); });
      btn.classList.add("active");

      if (searchInput) {
        searchInput.value = "";
        resetAllSearch();
      }

      target.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });

  /* ----- Prompt Version Toggle (基本版 / 強化版) ----- */
  var enhancedData = window.ENHANCED_PROMPTS || {};
  var hasEnhanced = Object.keys(enhancedData).length > 0;

  if (hasEnhanced) {
    document.querySelectorAll(".prompt-card").forEach(function (card) {
      var h3 = card.querySelector("h3");
      if (!h3) return;

      // Get canonical title (strip ★ prefix)
      var title = h3.textContent.replace(/^[\u2B50\u2605\u2606]\s*/, "").trim();
      if (!enhancedData[title]) return;

      var body = card.querySelector(".prompt-body");
      if (!body) return;

      // Store original content
      var originalHTML = body.innerHTML;

      // Create toggle bar
      var toggle = document.createElement("div");
      toggle.className = "prompt-version-toggle";
      toggle.innerHTML =
        '<button class="version-btn active" data-version="basic">\uD83D\uDCDD \u57FA\u672C\u7248</button>' +
        '<button class="version-btn" data-version="enhanced">\uD83D\uDE80 \u5F37\u5316\u7248</button>';

      // Insert toggle before prompt-body
      body.parentNode.insertBefore(toggle, body);

      // Toggle event handlers
      var btns = toggle.querySelectorAll(".version-btn");
      btns.forEach(function (btn) {
        btn.addEventListener("click", function () {
          btns.forEach(function (b) { b.classList.remove("active"); });
          btn.classList.add("active");

          if (btn.dataset.version === "enhanced") {
            body.innerHTML = formatEnhanced(enhancedData[title]);
            body.classList.add("enhanced-active");
          } else {
            body.innerHTML = originalHTML;
            body.classList.remove("enhanced-active");
          }
        });
      });
    });
  }

  /**
   * Format enhanced prompt text for display:
   * - Escape HTML entities
   * - Highlight [variables] with var-slot spans
   * - Bold ## headers ##
   */
  function formatEnhanced(text) {
    var safe = text
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;");

    // Highlight [variable] placeholders
    safe = safe.replace(/\[([^\]]+)\]/g, '<span class="var-slot">[$1]</span>');

    // Bold section headers (## ... ##)
    safe = safe.replace(/^(## .+ ##)$/gm, '<strong class="prompt-section-header">$1</strong>');

    return safe;
  }

})();
