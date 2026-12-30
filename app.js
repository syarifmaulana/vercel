(function () {
  "use strict";

  const cfg = window.SITE_CONFIG || {};
  const page = document.body.getAttribute("data-page") || "home";
  const $ = (sel) => document.querySelector(sel);

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([k, v]) => {
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (v !== undefined && v !== null && v !== "") node.setAttribute(k, v);
      });
    }
    if (children) {
      (Array.isArray(children) ? children : [children]).forEach((c) => {
        if (typeof c === "string") node.appendChild(document.createTextNode(c));
        else if (c) node.appendChild(c);
      });
    }
    return node;
  }

  function safeUrl(raw) {
    if (!raw) return "";
    if (raw.startsWith("#") || raw.startsWith("/")) return raw;
    try {
      const u = new URL(raw);
      return u.protocol === "https:" || u.protocol === "http:" ? u.href : "";
    } catch {
      return "";
    }
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer;
  function showToast(msg) {
    const t = $("#toast");
    if (!t) return;
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
  }

  function formatDate(iso) {
    if (!iso) return "";
    const d = new Date(iso + (iso.length === 10 ? "T00:00:00" : ""));
    if (Number.isNaN(d.getTime())) return iso;
    return d.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
  }

  // Shared: Theme toggle
  const root = document.documentElement;
  const savedTheme = localStorage.getItem("sm-theme");
  const systemLight = window.matchMedia && window.matchMedia("(prefers-color-scheme: light)").matches;
  root.setAttribute("data-theme", savedTheme || (systemLight ? "light" : "dark"));

  $("#theme-toggle")?.addEventListener("click", () => {
    const next = root.getAttribute("data-theme") === "dark" ? "light" : "dark";
    root.setAttribute("data-theme", next);
    localStorage.setItem("sm-theme", next);
  });

  // Shared: Mobile nav
  const menuBtn = $("#menu-toggle");
  const navLinks = $("#nav-links");
  menuBtn?.addEventListener("click", () => {
    const open = navLinks.classList.toggle("open");
    menuBtn.setAttribute("aria-expanded", String(open));
  });
  navLinks?.querySelectorAll("a").forEach((a) => {
    a.addEventListener("click", () => {
      navLinks.classList.remove("open");
      menuBtn?.setAttribute("aria-expanded", "false");
    });
  });

  if (cfg.brand && $("#nav-brand")) $("#nav-brand").textContent = cfg.brand;
  if (cfg.name && $("#footer-name")) $("#footer-name").textContent = cfg.name;
  if ($("#year")) $("#year").textContent = String(new Date().getFullYear());

  async function loadPostsManifest() {
    if (window.location.protocol === "file:") {
      throw new Error("FILE_PROTOCOL");
    }
    const res = await fetch("/posts/index.json", { cache: "no-cache" });
    if (!res.ok) throw new Error("Manifest artikel tidak ditemukan.");
    const list = await res.json();
    return Array.isArray(list) ? list : [];
  }

  // XSS-safe lightweight Markdown parser
  function inlineMd(escapedLine) {
    const codeTokens = [];
    let s = escapedLine.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeTokens.length;
      codeTokens.push("<code>" + code + "</code>");
      return "\u0000CODE" + idx + "\u0000";
    });

    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, rawHref) => {
      const unescapedHref = rawHref.replace(/&amp;/g, "&");
      const href = safeUrl(unescapedHref);
      if (!href) return label;
      const ext = href.startsWith("http") ? ' target="_blank" rel="noopener noreferrer"' : "";
      return '<a href="' + escapeHtml(href) + '"' + ext + ">" + label + "</a>";
    });

    s = s.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/\*([^*]+)\*/g, "<em>$1</em>");
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, i) => codeTokens[Number(i)]);
    return s;
  }

  function renderMarkdown(rawMd) {
    const lines = String(rawMd || "").replace(/\r\n/g, "\n").split("\n");
    const out = [];
    let i = 0;

    while (i < lines.length) {
      const line = lines[i];

      // Fenced code block
      if (/^```/.test(line.trim())) {
        const lang = escapeHtml(line.trim().slice(3).trim());
        const buf = [];
        i++;
        while (i < lines.length && !/^```/.test(lines[i].trim())) {
          buf.push(escapeHtml(lines[i]));
          i++;
        }
        i++; // skip closing fence
        out.push("<pre><code" + (lang ? ' class="language-' + lang + '"' : "") + ">" + buf.join("\n") + "</code></pre>");
        continue;
      }

      // Blank line
      if (!line.trim()) {
        i++;
        continue;
      }

      // Horizontal rule
      if (/^---+$/.test(line.trim())) {
        out.push("<hr />");
        i++;
        continue;
      }

      // Heading
      const hm = line.match(/^(#{1,3})\s+(.+)$/);
      if (hm) {
        const level = hm[1].length;
        // Skip duplicate top H1 since title is rendered in header
        if (level === 1 && out.length === 0) {
          i++;
          continue;
        }
        out.push("<h" + level + ">" + inlineMd(escapeHtml(hm[2])) + "</h" + level + ">");
        i++;
        continue;
      }

      // Blockquote
      if (/^>\s?/.test(line)) {
        const bq = [];
        while (i < lines.length && /^>\s?/.test(lines[i])) {
          bq.push(inlineMd(escapeHtml(lines[i].replace(/^>\s?/, ""))));
          i++;
        }
        out.push("<blockquote><p>" + bq.join("<br />") + "</p></blockquote>");
        continue;
      }

      // Markdown table
      if (line.includes("|") && i + 1 < lines.length && /^\s*\|?[\s:-]+\|[\s|:-]*$/.test(lines[i + 1])) {
        const parseRow = (row) => row.trim().replace(/^\|/, "").replace(/\|$/, "").split("|").map((c) => c.trim());
        const headers = parseRow(line).map((c) => "<th>" + inlineMd(escapeHtml(c)) + "</th>").join("");
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes("|") && lines[i].trim()) {
          rows.push("<tr>" + parseRow(lines[i]).map((c) => "<td>" + inlineMd(escapeHtml(c)) + "</td>").join("") + "</tr>");
          i++;
        }
        out.push("<table><thead><tr>" + headers + "</tr></thead><tbody>" + rows.join("") + "</tbody></table>");
        continue;
      }

      // Unordered list
      if (/^[-*]\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^[-*]\s+/.test(lines[i])) {
          items.push("<li>" + inlineMd(escapeHtml(lines[i].replace(/^[-*]\s+/, ""))) + "</li>");
          i++;
        }
        out.push("<ul>" + items.join("") + "</ul>");
        continue;
      }

      // Ordered list
      if (/^\d+\.\s+/.test(line)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i])) {
          items.push("<li>" + inlineMd(escapeHtml(lines[i].replace(/^\d+\.\s+/, ""))) + "</li>");
          i++;
        }
        out.push("<ol>" + items.join("") + "</ol>");
        continue;
      }

      // Paragraph
      const pLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3}\s|```|>\s?|[-*]\s+|\d+\.\s+|---+$)/.test(lines[i])
      ) {
        pLines.push(inlineMd(escapeHtml(lines[i])));
        i++;
      }
      out.push("<p>" + pLines.join(" ") + "</p>");
    }

    return out.join("\n");
  }

  // =========================================================
  // PAGE: HOME (/)
  // =========================================================
  async function initHome() {
    if (cfg.name) {
      $("#hero-title").textContent = cfg.name;
      document.title = cfg.name + " — Porto, Links & Blog";
    }
    if (cfg.status) $("#hero-status").textContent = cfg.status;
    if (cfg.subtitle) $("#hero-subtitle").textContent = cfg.subtitle;
    if (cfg.email) $("#hero-email-label").textContent = cfg.email;

    const metaWrap = $("#hero-meta");
    (cfg.meta || []).forEach((item) => {
      metaWrap.appendChild(
        el("div", { class: "meta-item" }, [
          el("strong", { text: item.value }),
          el("span", { text: item.label })
        ])
      );
    });

    async function copyEmail() {
      if (!cfg.email) return;
      try {
        await navigator.clipboard.writeText(cfg.email);
        showToast("Email disalin: " + cfg.email);
      } catch {
        showToast("Email: " + cfg.email);
      }
    }
    $("#copy-email-hero")?.addEventListener("click", copyEmail);
    $("#copy-email-btn")?.addEventListener("click", copyEmail);

    // Projects filter
    const projects = cfg.projects || [];
    const categories = ["Semua", ...new Set(projects.map((p) => p.category).filter(Boolean))];
    const filterBar = $("#filter-bar");
    const grid = $("#projects-grid");
    let activeCategory = "Semua";

    function renderProjects() {
      grid.innerHTML = "";
      const filtered = activeCategory === "Semua"
        ? projects
        : projects.filter((p) => p.category === activeCategory);

      filtered.forEach((p) => {
        const links = el("div", { class: "project-links" });
        const live = safeUrl(p.liveUrl);
        const repo = safeUrl(p.repoUrl);
        if (live) links.appendChild(el("a", { href: live, target: live.startsWith("http") ? "_blank" : undefined, rel: live.startsWith("http") ? "noopener noreferrer" : undefined, text: "Live Demo ↗" }));
        if (repo) links.appendChild(el("a", { href: repo, target: "_blank", rel: "noopener noreferrer", text: "Source Code ↗" }));

        const tags = el("div", { class: "tag-list" }, (p.stack || []).map((s) => el("span", { class: "tag", text: s })));
        grid.appendChild(
          el("article", { class: "card project-card" }, [
            el("div", { class: "project-top" }, [
              el("span", { class: "badge", text: p.category || "Proyek" }),
              el("span", { text: p.year || "" })
            ]),
            el("h3", { text: p.title || "" }),
            el("p", { text: p.description || "" }),
            tags,
            links.childNodes.length ? links : null
          ])
        );
      });
    }

    categories.forEach((cat) => {
      const btn = el("button", {
        type: "button",
        class: "filter-btn" + (cat === activeCategory ? " active" : ""),
        role: "tab",
        "aria-selected": String(cat === activeCategory),
        text: cat
      });
      btn.addEventListener("click", () => {
        activeCategory = cat;
        filterBar.querySelectorAll(".filter-btn").forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-selected", String(isActive));
        });
        renderProjects();
      });
      filterBar.appendChild(btn);
    });
    renderProjects();

    // Latest blog posts preview
    const homePosts = $("#home-posts-list");
    try {
      const posts = await loadPostsManifest();
      posts.slice(0, 3).forEach((p) => {
        homePosts.appendChild(
          el("a", { class: "note-row", href: "/blog?post=" + encodeURIComponent(p.slug) }, [
            el("span", { class: "note-title", text: p.title }),
            el("span", { class: "note-meta" }, [
              el("span", { text: formatDate(p.date) }),
              el("span", { text: "→" })
            ])
          ])
        );
      });
    } catch {
      homePosts.appendChild(
        el("a", { class: "note-row", href: "/blog" }, [
          el("span", { class: "note-title", text: "Buka halaman /blog untuk membaca daftar tulisan (aktif saat di-host atau via server lokal)." }),
          el("span", { class: "note-meta", text: "→" })
        ])
      );
    }

    // About
    const about = cfg.about || [];
    if (about[0]) $("#about-paragraph-1").textContent = about[0];
    if (about[1]) $("#about-paragraph-2").textContent = about[1];
    const skillsList = $("#skills-list");
    (cfg.skills || []).forEach((s) => skillsList.appendChild(el("span", { class: "tag", text: s })));

    const timelineList = $("#timeline-list");
    (cfg.timeline || []).forEach((item) => {
      timelineList.appendChild(
        el("li", null, [
          el("span", { class: "timeline-period", text: item.period || "" }),
          el("div", null, [
            el("div", { class: "timeline-role", text: item.role || "" }),
            el("div", { class: "timeline-note", text: item.note || "" })
          ])
        ])
      );
    });

    // Socials
    const socialList = $("#social-list");
    (cfg.socials || []).forEach((s) => {
      const href = safeUrl(s.url);
      if (!href) return;
      socialList.appendChild(
        el("li", null, [
          el("a", { href, target: "_blank", rel: "noopener noreferrer" }, [
            el("span", { text: s.label || "" }),
            el("span", { class: "mono", text: (s.handle || "") + " ↗" })
          ])
        ])
      );
    });

    // Contact form
    const form = $("#contact-form");
    const statusEl = $("#form-status");
    const submitBtn = $("#submit-btn");

    function setStatus(text, type) {
      statusEl.textContent = text;
      statusEl.className = "form-status" + (type ? " " + type : "");
    }

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (form.website.value) return;

      const name = form.name.value.trim();
      const email = form.email.value.trim();
      const message = form.message.value.trim();
      if (!name || !email || !message) {
        setStatus("Lengkapi nama, email, dan pesan dulu.", "err");
        return;
      }

      const contactCfg = cfg.contact || { mode: "demo" };
      submitBtn.disabled = true;
      setStatus("Mengirim...", "");

      try {
        if (contactCfg.mode === "supabase") {
          if (!contactCfg.supabaseUrl || !contactCfg.supabasePublishableKey) {
            throw new Error("URL atau publishable key Supabase belum diisi di config.js.");
          }
          const endpoint =
            contactCfg.supabaseUrl.replace(/\/$/, "") +
            "/rest/v1/" +
            encodeURIComponent(contactCfg.supabaseTable || "contact_messages");
          const res = await fetch(endpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              apikey: contactCfg.supabasePublishableKey,
              Prefer: "return=minimal"
            },
            body: JSON.stringify({ name, email, message })
          });
          if (!res.ok) throw new Error("Supabase menolak request (HTTP " + res.status + "). Cek RLS policy & nama tabel.");
          form.reset();
          setStatus("Pesan tersimpan di Supabase. Terima kasih!", "ok");
        } else if (contactCfg.mode === "formsubmit") {
          const target = contactCfg.formsubmitEmail || cfg.email;
          const res = await fetch("https://formsubmit.co/ajax/" + encodeURIComponent(target), {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ name, email, message, _subject: "Pesan baru dari syarifmaulana.vercel.app" })
          });
          if (!res.ok) throw new Error("Gagal mengirim lewat FormSubmit.");
          form.reset();
          setStatus("Pesan terkirim. Cek inbox email kamu (aktivasi pertama kali mungkin diperlukan).", "ok");
        } else {
          await new Promise((r) => setTimeout(r, 350));
          form.reset();
          setStatus("Mode demo aktif — ubah contact.mode di config.js ke 'formsubmit' atau 'supabase'.", "ok");
        }
      } catch (err) {
        setStatus(err.message || "Terjadi kesalahan saat mengirim.", "err");
      } finally {
        submitBtn.disabled = false;
      }
    });
  }

  // =========================================================
  // PAGE: LINKS (/links)
  // =========================================================
  function initLinks() {
    if (cfg.name) {
      $("#links-name").textContent = cfg.name;
      document.title = "Links — " + cfg.name;
    }
    if (cfg.handle) $("#links-handle").textContent = cfg.handle;
    if (cfg.linksBio) $("#links-bio").textContent = cfg.linksBio;

    const avatarEl = $("#links-avatar");
    const avatarUrl = safeUrl(cfg.avatarUrl);
    if (avatarUrl) {
      avatarEl.innerHTML = "";
      avatarEl.appendChild(el("img", { src: avatarUrl, alt: cfg.name || "Avatar" }));
    } else {
      avatarEl.textContent = cfg.initials || (cfg.name || "SM").slice(0, 2).toUpperCase();
    }

    const groupsWrap = $("#links-groups");
    (cfg.links || []).forEach((grp) => {
      const stack = el("div", { class: "links-stack" });
      (grp.items || []).forEach((item) => {
        const href = safeUrl(item.url);
        if (!href) return;
        const isExt = href.startsWith("http");
        stack.appendChild(
          el("a", {
            class: "link-card",
            href,
            target: isExt ? "_blank" : undefined,
            rel: isExt ? "noopener noreferrer" : undefined
          }, [
            el("div", { class: "link-card-main" }, [
              el("span", { class: "link-card-title", text: item.title || "" }),
              item.subtitle ? el("span", { class: "link-card-sub", text: item.subtitle }) : null
            ]),
            el("div", { class: "link-card-right" }, [
              item.badge ? el("span", { class: "badge", text: item.badge }) : null,
              el("span", { text: isExt ? "↗" : "→" })
            ])
          ])
        );
      });
      groupsWrap.appendChild(
        el("section", null, [
          grp.group ? el("h2", { class: "links-group-title", text: grp.group }) : null,
          stack
        ])
      );
    });

    const pageUrl = window.location.origin + "/links";
    $("#copy-links-url-btn")?.addEventListener("click", async () => {
      try {
        await navigator.clipboard.writeText(pageUrl);
        showToast("URL disalin: " + pageUrl);
      } catch {
        showToast(pageUrl);
      }
    });

    $("#share-links-btn")?.addEventListener("click", async () => {
      if (navigator.share) {
        try {
          await navigator.share({ title: (cfg.name || "Links") + " — Links", url: pageUrl });
          return;
        } catch { /* user cancelled */ }
      }
      try {
        await navigator.clipboard.writeText(pageUrl);
        showToast("Tautan disalin untuk dibagikan!");
      } catch {
        showToast(pageUrl);
      }
    });
  }

  // =========================================================
  // PAGE: BLOG (/blog)
  // =========================================================
  async function initBlog() {
    const listView = $("#blog-list-view");
    const articleView = $("#blog-article-view");
    const feed = $("#posts-feed");
    const searchInput = $("#blog-search");
    const tagFilterBar = $("#blog-tag-filter");
    let posts = [];
    let activeTag = "Semua";

    function renderFeed() {
      feed.innerHTML = "";
      const q = (searchInput?.value || "").trim().toLowerCase();
      const filtered = posts.filter((p) => {
        const matchTag = activeTag === "Semua" || (p.tags || []).includes(activeTag);
        const hay = [p.title, p.summary, ...(p.tags || [])].join(" ").toLowerCase();
        return matchTag && (!q || hay.includes(q));
      });

      if (!filtered.length) {
        feed.appendChild(el("div", { class: "notice-box", text: "Tidak ada tulisan yang cocok dengan pencarian atau tag ini." }));
        return;
      }

      filtered.forEach((p) => {
        const card = el("a", { class: "post-card", href: "/blog?post=" + encodeURIComponent(p.slug) }, [
          el("div", { class: "post-card-meta" }, [
            el("span", { text: formatDate(p.date) }),
            p.readMinutes ? el("span", { text: p.readMinutes + " menit baca" }) : null
          ]),
          el("h2", { text: p.title }),
          el("p", { text: p.summary || "" }),
          el("div", { class: "tag-list" }, (p.tags || []).map((t) => el("span", { class: "tag", text: "#" + t })))
        ]);
        card.addEventListener("click", (e) => {
          e.preventDefault();
          openPost(p.slug, true);
        });
        feed.appendChild(card);
      });
    }

    function showList(push) {
      articleView.hidden = true;
      listView.hidden = false;
      document.title = "Blog — " + (cfg.name || "Syarif Maulana");
      if (push) history.pushState({}, "", "/blog");
      window.scrollTo(0, 0);
    }

    async function openPost(slug, push) {
      const idx = posts.findIndex((p) => p.slug === slug);
      if (idx === -1) {
        showList(false);
        return;
      }
      const post = posts[idx];
      listView.hidden = true;
      articleView.hidden = false;
      if (push) history.pushState({ slug }, "", "/blog?post=" + encodeURIComponent(slug));

      document.title = post.title + " — " + (cfg.name || "Blog");
      $("#article-title").textContent = post.title;
      $("#article-meta").textContent =
        formatDate(post.date) + (post.readMinutes ? " · " + post.readMinutes + " menit baca" : "");
      const tagsWrap = $("#article-tags");
      tagsWrap.innerHTML = "";
      (post.tags || []).forEach((t) => tagsWrap.appendChild(el("span", { class: "tag", text: "#" + t })));

      const bodyEl = $("#article-body");
      bodyEl.innerHTML = '<p class="hero-subtitle">Memuat tulisan...</p>';

      try {
        const res = await fetch(post.file, { cache: "no-cache" });
        if (!res.ok) throw new Error("File artikel tidak ditemukan (" + post.file + ").");
        const md = await res.text();
        bodyEl.innerHTML = renderMarkdown(md);
      } catch (err) {
        bodyEl.innerHTML = "";
        bodyEl.appendChild(el("div", { class: "notice-box", text: err.message || "Gagal memuat file Markdown." }));
      }

      const pager = $("#article-pager");
      pager.innerHTML = "";
      if (idx > 0) {
        const newer = posts[idx - 1];
        const a = el("a", { href: "/blog?post=" + encodeURIComponent(newer.slug), class: "btn btn-ghost btn-sm", text: "← " + newer.title });
        a.addEventListener("click", (e) => { e.preventDefault(); openPost(newer.slug, true); });
        pager.appendChild(a);
      }
      if (idx < posts.length - 1) {
        const older = posts[idx + 1];
        const a = el("a", { href: "/blog?post=" + encodeURIComponent(older.slug), class: "btn btn-ghost btn-sm", text: older.title + " →" });
        a.addEventListener("click", (e) => { e.preventDefault(); openPost(older.slug, true); });
        pager.appendChild(a);
      }
      window.scrollTo(0, 0);
    }

    $("#back-to-blog")?.addEventListener("click", (e) => {
      e.preventDefault();
      showList(true);
    });

    $("#copy-post-url")?.addEventListener("click", async () => {
      const url = window.location.href;
      try {
        await navigator.clipboard.writeText(url);
        showToast("Tautan artikel disalin!");
      } catch {
        showToast(url);
      }
    });

    window.addEventListener("popstate", () => {
      const slug = new URLSearchParams(window.location.search).get("post");
      if (slug) openPost(slug, false);
      else showList(false);
    });

    try {
      posts = await loadPostsManifest();
    } catch (err) {
      feed.appendChild(
        el("div", {
          class: "notice-box",
          text:
            err.message === "FILE_PROTOCOL"
              ? "Halaman Blog memuat file .md dari folder posts/. Jalankan lewat Vercel atau server lokal (misal: python -m http.server) agar daftar tulisan muncul."
              : err.message
        })
      );
      return;
    }

    const tags = ["Semua", ...new Set(posts.flatMap((p) => p.tags || []))];
    tags.forEach((tag) => {
      const btn = el("button", {
        type: "button",
        class: "filter-btn" + (tag === activeTag ? " active" : ""),
        role: "tab",
        "aria-selected": String(tag === activeTag),
        text: tag === "Semua" ? "Semua" : "#" + tag
      });
      btn.addEventListener("click", () => {
        activeTag = tag;
        tagFilterBar.querySelectorAll(".filter-btn").forEach((b) => {
          const isActive = b === btn;
          b.classList.toggle("active", isActive);
          b.setAttribute("aria-selected", String(isActive));
        });
        renderFeed();
      });
      tagFilterBar.appendChild(btn);
    });

    searchInput?.addEventListener("input", renderFeed);
    renderFeed();

    const initialSlug = new URLSearchParams(window.location.search).get("post");
    if (initialSlug) openPost(initialSlug, false);
  }

  if (page === "links") initLinks();
  else if (page === "blog") initBlog();
  else initHome();
})();
