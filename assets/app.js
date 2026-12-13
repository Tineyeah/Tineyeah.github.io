/**
 * Main Application Controller — 高超 (Chao Gao) Personal Homepage
 */

(function () {
  const DATA = window.PROFILE_DATA;
  const ALGO = window.ALGO_ENGINE;

  const state = {
    lang: localStorage.getItem("gaochao-lang") || "zh",
    theme: localStorage.getItem("gaochao-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
    pubCategory: "all",
    pubQuery: "",
    pubExpanded: false,
    grantTab: "pi",
    honorTab: "personal"
  };

  /* ========================================================================
     UTILITIES
     ======================================================================== */
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  let toastTimer = null;
  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  async function copyText(str, feedback) {
    try {
      await navigator.clipboard.writeText(str);
      showToast(feedback);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = str;
      ta.style.position = "fixed";
      ta.style.opacity = "0";
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      showToast(feedback);
    }
  }

  function resolvePath(obj, path) {
    return path.split(".").reduce((acc, k) => (acc ? acc[k] : undefined), obj);
  }

  /* ========================================================================
     THEME & LANGUAGE
     ======================================================================== */
  function applyTheme(theme) {
    state.theme = theme;
    document.documentElement.setAttribute("data-theme", theme);
    localStorage.setItem("gaochao-theme", theme);
    const metaTheme = $('meta[name="theme-color"]');
    if (metaTheme) metaTheme.setAttribute("content", theme === "dark" ? "#0e1114" : "#faf8f4");
  }

  function applyLanguage(lang) {
    state.lang = lang;
    localStorage.setItem("gaochao-lang", lang);
    document.documentElement.setAttribute("data-lang", lang);
    document.documentElement.setAttribute("lang", lang === "zh" ? "zh-CN" : "en");

    const dict = DATA.i18n[lang];
    document.title = dict.pageTitle;
    $("#lang-label").textContent = lang === "zh" ? "EN" : "中";
    $("#footer-updated-date").textContent = DATA.meta.lastUpdated[lang];

    // Translate all static data-i18n nodes
    $$("[data-i18n]").forEach((el) => {
      const val = resolvePath(dict, el.dataset.i18n);
      if (typeof val === "string") el.textContent = val;
    });

    $("#pub-search").placeholder = dict.publications.searchPlaceholder;

    renderHeroDynamic();
    renderAbout();
    renderResearch();
    renderPublications();
    renderTools();
    renderGrants();
    renderTimeline();
    renderTeachingAndService();
    renderHonors();
    updateNavIndicator();
  }

  /* ========================================================================
     RENDERERS
     ======================================================================== */
  function renderHeroDynamic() {
    const dict = DATA.i18n[state.lang].hero;

    $("#hero-affiliations").innerHTML = dict.affiliations
      .map((a) => `<span class="affil-chip">${a}</span>`)
      .join("");

    $("#hero-metrics").innerHTML = dict.metrics
      .map(
        (m) => `
        <div class="metric-card glass-surface">
          <span class="metric-val">${m.value}</span>
          <span class="metric-lbl">${m.label}</span>
        </div>`
      )
      .join("");
  }

  function renderAbout() {
    const paragraphs = DATA.i18n[state.lang].about.paragraphs;
    $("#about-paragraphs").innerHTML = paragraphs.map((p) => `<p>${p}</p>`).join("");
  }

  let researchVignettesReady = false;
  function renderResearch() {
    const zh = state.lang === "zh";
    $("#research-grid").innerHTML = DATA.researchPillars
      .map(
        (p) => `
        <article class="research-card glass-surface">
          <div class="pillar-canvas-wrap">
            <span class="pillar-index">${p.index}</span>
            <canvas class="pillar-vignette" data-algo="${p.algoKey}" aria-hidden="true"></canvas>
            <span class="pillar-algo-badge">${zh ? p.algoNameZh : p.algoNameEn}</span>
          </div>
          <div class="pillar-body">
            <h3 class="pillar-title">${zh ? p.titleZh : p.titleEn}</h3>
            <p class="pillar-desc">${zh ? p.descZh : p.descEn}</p>
            <div class="pillar-tags">
              ${(zh ? p.tagsZh : p.tagsEn).map((t) => `<span class="tiny-tag">${t}</span>`).join("")}
            </div>
          </div>
        </article>`
      )
      .join("");

    $("#keywords-list").innerHTML = DATA.keywords
      .map((kw) => `<span class="kw-pill">${kw}</span>`)
      .join("");

    // Initialize live algorithmic canvases inside the newly mounted cards
    ALGO.initResearchVignettes();
    researchVignettesReady = true;
  }

  function buildGbtCitation(pub) {
    const authors = pub.authors.map((a) => a.toUpperCase()).join(", ");
    const doiPart = pub.doi ? `. DOI: ${pub.doi}` : "";
    return `${authors}. ${pub.title}[J]. ${pub.venue}, ${pub.year}${doiPart}.`;
  }

  function buildBibtex(pub) {
    const firstLast = pub.authors[0].split(" ").slice(-1)[0].toLowerCase().replace(/[^a-z]/g, "");
    const key = `${firstLast}${pub.year}_${pub.id}`;
    return [
      `@article{${key},`,
      `  title   = {${pub.title}},`,
      `  author  = {${pub.authors.join(" and ")}},`,
      `  journal = {${pub.venue}},`,
      `  year    = {${pub.year}},`,
      pub.doi ? `  doi     = {${pub.doi}}` : "",
      `}`
    ].filter(Boolean).join("\n");
  }

  function renderPublications() {
    const dict = DATA.i18n[state.lang].publications;
    const pubs = DATA.publications;

    // Count per category
    const counts = { all: pubs.length, urban: 0, transport: 0, behavior: 0, governance: 0 };
    pubs.forEach((p) => { if (counts[p.category] !== undefined) counts[p.category]++; });

    $("#pub-filters").innerHTML = Object.keys(dict.filters)
      .map(
        (key) => `
        <button type="button" class="filter-pill ${state.pubCategory === key ? "active" : ""}" data-cat="${key}" role="tab" aria-selected="${state.pubCategory === key}">
          ${dict.filters[key]}<span class="filter-count">${counts[key]}</span>
        </button>`
      )
      .join("");

    const q = state.pubQuery.trim().toLowerCase();
    const filtered = pubs.filter((p) => {
      if (state.pubCategory !== "all" && p.category !== state.pubCategory) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.venue.toLowerCase().includes(q) ||
        p.authors.join(" ").toLowerCase().includes(q) ||
        String(p.year).includes(q)
      );
    });

    const isDefaultUnfiltered = state.pubCategory === "all" && !q;
    const visible = isDefaultUnfiltered && !state.pubExpanded ? filtered.slice(0, 8) : filtered;

    const listEl = $("#pub-list");
    if (!visible.length) {
      listEl.innerHTML = `<p class="subsection-desc" style="text-align:center;padding:24px 0;">${dict.emptyState}</p>`;
    } else {
      listEl.innerHTML = visible
        .map((p, idx) => {
          const authorsHtml = p.authors
            .map((a) => (a.toLowerCase() === "chao gao" ? `<span class="me">${a}</span>` : a))
            .join(", ");
          const isHighlight = p.badge.includes("Nature") || p.badge.includes("Top") || p.badge.includes("优秀");
          const doiBtn = p.doi
            ? `<a href="https://doi.org/${p.doi}" target="_blank" rel="noopener noreferrer" class="pub-mini-btn">DOI ↗</a>`
            : "";

          return `
            <article class="pub-item glass-surface">
              <div class="pub-year-col">
                <span class="pub-year">${p.year}</span>
                <span class="pub-num">#${String(p.id).padStart(2, "0")}</span>
              </div>
              <div class="pub-content">
                <h3 class="pub-title">${p.title}</h3>
                <p class="pub-authors">${authorsHtml}</p>
                <div class="pub-meta-row">
                  <span class="pub-venue">${p.venue}</span>
                  <span class="pub-badge ${isHighlight ? "highlight-badge" : ""}">${p.badge}</span>
                  <div class="pub-actions">
                    ${doiBtn}
                    <button type="button" class="pub-mini-btn" data-copy-gbt="${p.id}">${dict.copyGbt}</button>
                    <button type="button" class="pub-mini-btn" data-copy-bib="${p.id}">${dict.copyBib}</button>
                  </div>
                </div>
              </div>
            </article>`;
        })
        .join("");
    }

    const expandBtn = $("#pub-expand-btn");
    if (isDefaultUnfiltered && filtered.length > 8) {
      expandBtn.style.display = "inline-flex";
      expandBtn.textContent = state.pubExpanded ? dict.showLess : dict.showAll;
    } else {
      expandBtn.style.display = "none";
    }
  }

  function renderTools() {
    const zh = state.lang === "zh";
    const dict = DATA.i18n[state.lang].grantsTools;

    const cards = DATA.tools
      .map(
        (t) => `
        <a href="${t.url}" target="_blank" rel="noopener noreferrer" class="tool-card glass-surface">
          <div class="tool-top">
            <span class="tool-tag">${zh ? t.tagZh : t.tagEn}</span>
            <span class="tool-arrow" aria-hidden="true">↗</span>
          </div>
          <h4 class="tool-name">${zh ? t.nameZh : t.nameEn}</h4>
          <p class="tool-desc">${zh ? t.descZh : t.descEn}</p>
        </a>`
      )
      .join("");

    const eggCard = `
      <a href="${DATA.easterEggUrl}" target="_blank" rel="noopener noreferrer" class="tool-card egg-card glass-surface">
        <div class="tool-top">
          <span class="tool-tag">${dict.easterEggLabel}</span>
          <span class="tool-arrow" aria-hidden="true">✦</span>
        </div>
        <h4 class="tool-name">${dict.easterEggTitle}</h4>
        <p class="tool-desc">${dict.easterEggDesc}</p>
      </a>`;

    $("#tools-grid").innerHTML = cards + eggCard;
  }

  function renderGrants() {
    const zh = state.lang === "zh";
    const list = DATA.grants[state.grantTab] || [];

    $("#grants-list").innerHTML = list
      .map((g) => {
        const status = zh ? g.statusZh : g.statusEn;
        const isExcellent = status.includes("优秀") || status.includes("Excellent") || status.includes("重大");
        return `
          <div class="grant-row glass-surface">
            <div class="grant-left">
              <span class="grant-year">${g.year}</span>
              <div>
                <span class="grant-title">${zh ? g.titleZh : g.titleEn}</span>
                <span class="grant-code">${zh ? "项目编号" : "Grant No."}: ${g.code} · ${zh ? g.roleZh : g.roleEn}</span>
              </div>
            </div>
            <span class="grant-status ${isExcellent ? "is-excellent" : ""}">${status}</span>
          </div>`;
      })
      .join("");
  }

  function renderTimeline() {
    const zh = state.lang === "zh";
    $("#timeline-list").innerHTML = DATA.timeline
      .map(
        (item) => `
        <li class="timeline-item ${item.type === "work" ? "is-work" : ""}">
          <div class="tl-top">
            <span class="tl-org">${zh ? item.orgZh : item.orgEn}</span>
            <span class="tl-period">${zh ? item.period : item.periodEn}</span>
          </div>
          <p class="tl-role">${zh ? item.roleZh : item.roleEn} · ${zh ? item.locZh : item.locEn}</p>
        </li>`
      )
      .join("");
  }

  function renderTeachingAndService() {
    const zh = state.lang === "zh";
    const dict = DATA.i18n[state.lang].experience;

    $("#teaching-container").innerHTML = `
      <div class="course-group-label">${dict.teachingLead}</div>
      <div class="course-list">
        ${DATA.courses.lead
          .map(
            (c) => `
          <div class="course-row">
            <span>${zh ? c.nameZh : c.nameEn}</span>
            <span class="course-kind">${zh ? c.kindZh : c.kindEn}</span>
          </div>`
          )
          .join("")}
      </div>
      <div class="course-group-label">${dict.teachingCo}</div>
      <div class="course-list">
        ${DATA.courses.co
          .map(
            (c) => `
          <div class="course-row">
            <span>${zh ? c.nameZh : c.nameEn}</span>
            <span class="course-kind">${zh ? c.kindZh : c.kindEn}</span>
          </div>`
          )
          .join("")}
      </div>`;

    $("#service-container").innerHTML = `
      <div class="course-group-label">${dict.editorialLabel}</div>
      ${DATA.service.editorial
        .map(
          (s) => `
        <div class="service-card">
          <div class="service-journal">
            ${s.url ? `<a href="${s.url}" target="_blank" rel="noopener noreferrer">${s.journal} ↗</a>` : s.journal}
          </div>
          <div class="service-role">${zh ? s.roleZh : s.roleEn} · <span class="mono-meta">${s.meta}</span></div>
        </div>`
        )
        .join("")}
      <div class="course-group-label">${dict.reviewerLabel}</div>
      <div class="reviewer-pills">
        ${DATA.service.reviewers.map((r) => `<span class="reviewer-pill">${r}</span>`).join("")}
      </div>`;
  }

  function renderHonors() {
    const zh = state.lang === "zh";
    const list = DATA.honors[state.honorTab] || [];

    $("#honors-list").innerHTML = list
      .map(
        (h) => `
        <div class="honor-row glass-surface">
          <div class="honor-main">
            <span class="honor-year">${h.year}</span>
            <div>
              <span class="honor-title">${zh ? h.titleZh : (h.titleEn || h.titleZh)}</span>
              ${h.workZh ? `<span class="honor-work">${h.workZh}</span>` : ""}
            </div>
          </div>
          <span class="honor-rank">${h.rank}</span>
        </div>`
      )
      .join("");
  }

  /* ========================================================================
     LIQUID-GLASS SPECULAR SHEEN, CURSOR ORBIT & SLIDING NAV INDICATOR
     ======================================================================== */
  function initGlassInteractions() {
    // Specular sheen tracking on glass surfaces
    document.addEventListener("pointermove", (e) => {
      const target = e.target.closest(".glass-surface");
      if (target) {
        const rect = target.getBoundingClientRect();
        target.style.setProperty("--shine-x", `${e.clientX - rect.left}px`);
        target.style.setProperty("--shine-y", `${e.clientY - rect.top}px`);
      }
    });

    // Subtle trailing pointer halo (desktop fine pointer only)
    const orbit = $("#pointer-orbit");
    if (orbit && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      let mx = -100, my = -100, ox = -100, oy = -100;
      document.addEventListener("pointermove", (e) => {
        mx = e.clientX;
        my = e.clientY;
        orbit.classList.add("visible");
        const interactive = e.target.closest("a, button, input, .meet-me-trigger, .tool-card");
        orbit.classList.toggle("over-link", Boolean(interactive));
      });
      document.addEventListener("pointerleave", () => orbit.classList.remove("visible"));

      document.addEventListener("click", (e) => {
        const dialog = $("#intro-story");
        if (dialog && dialog.open) return;
        const wave = document.createElement("span");
        wave.className = "pointer-wave";
        wave.style.left = `${e.clientX}px`;
        wave.style.top = `${e.clientY}px`;
        document.body.appendChild(wave);
        setTimeout(() => wave.remove(), 680);
      });

      function tickOrbit() {
        ox += (mx - ox) * 0.18;
        oy += (my - oy) * 0.18;
        orbit.style.transform = `translate3d(${ox}px, ${oy}px, 0)`;
        requestAnimationFrame(tickOrbit);
      }
      tickOrbit();
    }
  }

  function updateNavIndicator() {
    const active = $("#glass-nav .nav-link.active");
    const indicator = $("#nav-indicator");
    if (!active || !indicator) return;
    indicator.style.width = `${active.offsetWidth}px`;
    indicator.style.transform = `translateX(${active.offsetLeft - 5}px)`;
  }

  function initScrollTracking() {
    const sections = ["about", "research", "publications", "grants-tools", "experience"]
      .map((id) => document.getElementById(id))
      .filter(Boolean);
    const navLinks = $$("#glass-nav .nav-link");
    const progressEl = $("#reading-progress");

    function onScroll() {
      const scrollY = window.scrollY;
      const docH = document.documentElement.scrollHeight - window.innerHeight;
      const pct = docH > 0 ? Math.min(100, (scrollY / docH) * 100) : 0;
      progressEl.style.width = `${pct}%`;

      let currentId = sections[0]?.id || "about";
      for (const sec of sections) {
        if (sec.getBoundingClientRect().top <= 160) {
          currentId = sec.id;
        }
      }
      navLinks.forEach((l) => l.classList.toggle("active", l.dataset.section === currentId));
      updateNavIndicator();
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", updateNavIndicator);
    setTimeout(updateNavIndicator, 120);
  }

  /* ========================================================================
     FULL-SCREEN "MEET ME" INTERACTIVE STORY PLAYER
     ======================================================================== */
  function initStoryPlayer() {
    const dialog = $("#intro-story");
    const playBtn = $("#intro-play");
    const closeBtn = $("#story-close");
    const prevBtn = $("#story-prev");
    const nextBtn = $("#story-next");
    const playPauseBtn = $("#story-playpause");
    const tracksEl = $("#story-tracks");
    const stageEl = $("#story-stage");
    const algoLink = $("#story-algo-link");
    const skyEl = $("#story-sky");
    const storyCanvas = $("#story-canvas");

    const engine = ALGO.createStoryEngine(storyCanvas);
    const slides = DATA.storySlides;

    let idx = 0;
    let paused = false;
    let elapsed = 0;
    let lastTick = 0;
    let rafTimer = null;
    let storyLang = state.lang;

    // Build 5-segment progress track
    tracksEl.innerHTML = slides
      .map(
        (s, i) => `
        <button type="button" class="story-track-btn" data-slide-idx="${i}" aria-label="Scene ${i + 1}">
          <div class="story-track-bar"><div class="story-track-fill" id="track-fill-${i}"></div></div>
        </button>`
      )
      .join("");

    function updateLangButtons() {
      $$(".story-lang-btn", dialog).forEach((b) => {
        b.classList.toggle("active", b.dataset.storyLang === storyLang);
      });
      const dict = DATA.i18n[storyLang].story;
      $("#story-close span:first-child").textContent = dict.skip;
      $(".story-algo-credit span").textContent = dict.poweredBy;
      $(".story-hint").textContent = dict.hint;
      playPauseBtn.textContent = paused ? dict.play : dict.pause;
    }

    function renderSlide(newIndex) {
      idx = (newIndex + slides.length) % slides.length;
      elapsed = 0;
      const s = slides[idx];
      const zh = storyLang === "zh";
      const items = zh ? s.itemsZh : s.itemsEn;

      const avatarHtml = s.showAvatar
        ? `<div class="story-avatar-wrap"><img class="story-avatar" src="${DATA.meta.portraitUrl}" alt="高超 / Chao Gao" onerror="this.style.display='none'" /></div>`
        : "";

      const ctaHtml = s.hasEmailCta
        ? `<div class="story-cta-wrap"><a href="mailto:${DATA.meta.email}" class="story-cta-btn">${DATA.i18n[storyLang].story.sendEmail} ↗</a></div>`
        : "";

      stageEl.innerHTML = `
        ${avatarHtml}
        <h2 class="story-slide-title">${zh ? s.titleZh : s.titleEn}</h2>
        <div class="story-items">
          ${items
            .map(
              (it) => `
            <div class="story-item">
              <span class="story-num">${it.num}</span>
              <div>
                <h3 class="story-item-heading">${it.heading}</h3>
                <p class="story-item-text">${it.text}</p>
              </div>
            </div>`
            )
            .join("")}
        </div>
        ${ctaHtml}`;

      // Re-trigger smooth CSS fade animation
      stageEl.style.animation = "none";
      stageEl.offsetHeight;
      stageEl.style.animation = "";

      algoLink.textContent = zh ? s.algoLabelZh : s.algoLabelEn;
      algoLink.href = s.algoWiki;

      // Update tracks
      slides.forEach((_, i) => {
        const fill = $(`#track-fill-${i}`);
        if (!fill) return;
        fill.style.width = i < idx ? "100%" : "0%";
      });

      engine.setScene(s.algoId);
    }

    function tickProgress(now) {
      if (!dialog.open) return;
      rafTimer = requestAnimationFrame(tickProgress);
      const dt = Math.min(100, now - lastTick);
      lastTick = now;

      if (!paused) {
        elapsed += dt;
        const dur = slides[idx].duration;
        const pct = Math.min(100, (elapsed / dur) * 100);
        const fill = $(`#track-fill-${idx}`);
        if (fill) fill.style.width = `${pct}%`;

        if (elapsed >= dur) {
          if (idx < slides.length - 1) {
            renderSlide(idx + 1);
          } else {
            paused = true;
            updateLangButtons();
          }
        }
      }
    }

    function openStory() {
      storyLang = state.lang;
      paused = false;
      dialog.showModal();
      document.body.style.overflow = "hidden";
      updateLangButtons();
      engine.start(slides[0].algoId);
      renderSlide(0);
      lastTick = performance.now();
      rafTimer = requestAnimationFrame(tickProgress);
    }

    function closeStory() {
      if (rafTimer) cancelAnimationFrame(rafTimer);
      engine.stop();
      if (dialog.open) dialog.close();
      document.body.style.overflow = "";
    }

    playBtn.addEventListener("click", openStory);
    closeBtn.addEventListener("click", closeStory);
    dialog.addEventListener("cancel", (e) => {
      e.preventDefault();
      closeStory();
    });

    prevBtn.addEventListener("click", () => renderSlide(idx - 1));
    nextBtn.addEventListener("click", () => renderSlide(idx + 1));
    playPauseBtn.addEventListener("click", () => {
      paused = !paused;
      if (!paused && idx === slides.length - 1 && elapsed >= slides[idx].duration) {
        renderSlide(0);
      }
      updateLangButtons();
    });

    tracksEl.addEventListener("click", (e) => {
      const btn = e.target.closest(".story-track-btn");
      if (btn) renderSlide(Number(btn.dataset.slideIdx));
    });

    $$(".story-lang-btn", dialog).forEach((btn) => {
      btn.addEventListener("click", () => {
        storyLang = btn.dataset.storyLang;
        updateLangButtons();
        const savedElapsed = elapsed;
        renderSlide(idx);
        elapsed = savedElapsed;
      });
    });

    // Subtle sky backdrop parallax on pointer move
    dialog.addEventListener("pointermove", (e) => {
      const rx = (e.clientX / window.innerWidth - 0.5) * -18;
      const ry = (e.clientY / window.innerHeight - 0.5) * -14;
      skyEl.style.setProperty("--sky-x", `${rx.toFixed(1)}px`);
      skyEl.style.setProperty("--sky-y", `${ry.toFixed(1)}px`);
    });

    // Keyboard controls inside modal
    window.addEventListener("keydown", (e) => {
      if (!dialog.open) return;
      if (e.key === "ArrowRight") renderSlide(idx + 1);
      else if (e.key === "ArrowLeft") renderSlide(idx - 1);
      else if (e.key === " ") {
        e.preventDefault();
        paused = !paused;
        updateLangButtons();
      } else if (e.key === "Escape") {
        closeStory();
      }
    });
  }

  /* ========================================================================
     EVENT BINDINGS & BOOTSTRAP
     ======================================================================== */
  function bindEvents() {
    // Portrait graceful fallback
    const portraitImg = $("#portrait-img");
    if (portraitImg) {
      portraitImg.addEventListener("error", () => {
        portraitImg.closest(".portrait-frame")?.classList.add("img-failed");
      });
    }

    // Theme toggle
    $("#theme-toggle").addEventListener("click", () => {
      applyTheme(state.theme === "dark" ? "light" : "dark");
    });

    // Language toggle
    $("#lang-toggle").addEventListener("click", () => {
      applyLanguage(state.lang === "zh" ? "en" : "zh");
    });

    // Copy Bio button
    $("#copy-bio-btn").addEventListener("click", () => {
      const heroDict = DATA.i18n[state.lang].hero;
      copyText(heroDict.copyText, heroDict.copiedBio);
    });

    // Publications filters, search, expand, citation copy
    $("#pub-filters").addEventListener("click", (e) => {
      const btn = e.target.closest(".filter-pill");
      if (!btn) return;
      state.pubCategory = btn.dataset.cat;
      renderPublications();
    });

    $("#pub-search").addEventListener("input", (e) => {
      state.pubQuery = e.target.value;
      renderPublications();
    });

    $("#pub-expand-btn").addEventListener("click", () => {
      state.pubExpanded = !state.pubExpanded;
      renderPublications();
    });

    $("#pub-list").addEventListener("click", (e) => {
      const gbtBtn = e.target.closest("[data-copy-gbt]");
      const bibBtn = e.target.closest("[data-copy-bib]");
      if (gbtBtn) {
        const pub = DATA.publications.find((p) => p.id === Number(gbtBtn.dataset.copyGbt));
        if (pub) copyText(buildGbtCitation(pub), DATA.i18n[state.lang].publications.copiedGbt);
      } else if (bibBtn) {
        const pub = DATA.publications.find((p) => p.id === Number(bibBtn.dataset.copyBib));
        if (pub) copyText(buildBibtex(pub), DATA.i18n[state.lang].publications.copiedBib);
      }
    });

    // Grants tabs
    $("#grants-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".seg-btn");
      if (!btn) return;
      state.grantTab = btn.dataset.grantTab;
      $$("#grants-tabs .seg-btn").forEach((b) => {
        const act = b === btn;
        b.classList.toggle("active", act);
        b.setAttribute("aria-selected", String(act));
      });
      renderGrants();
    });

    // Honors tabs
    $("#honors-tabs").addEventListener("click", (e) => {
      const btn = e.target.closest(".seg-btn");
      if (!btn) return;
      state.honorTab = btn.dataset.honorTab;
      $$("#honors-tabs .seg-btn").forEach((b) => {
        const act = b === btn;
        b.classList.toggle("active", act);
        b.setAttribute("aria-selected", String(act));
      });
      renderHonors();
    });
  }

  // Initialize everything
  applyTheme(state.theme);
  applyLanguage(state.lang);
  bindEvents();
  initGlassInteractions();
  initScrollTracking();
  initStoryPlayer();
  ALGO.initMonogram("monogram-canvas");
})();
