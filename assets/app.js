(function () {
  var EN = {
    "nav.work": "Work", "nav.about": "About", "nav.contact": "Contact",
    "hero.eyebrow": "Available for projects",
    "hero.title": 'Videos that<br><span class="rot"><span>hook.</span><span>explain.</span><span>sell.</span><span>move.</span></span><br><em>edited</em> with rhythm.',
    "hero.lead": "I'm <b>Victor Renan</b>, a video editor and motion designer with over 2 years of experience. I create <b>motion graphics, kinetic typography</b>, documentaries, campaigns and talking-head videos for brands and experts.",
    "hero.cta1": "See my work ↓", "hero.cta2": "Get in touch",
    "work.title": "Selected <em>work</em>",
    "f.all": "All", "f.motion": "Motion graphics", "f.doc": "Documentary", "f.camp": "Campaigns", "f.th": "Talking head",
    "about.title": "Editing with <em>intent.</em>",
    "about.text": "Every video has a goal: <em>engage, inform, sell or move people.</em> I edit around it, with a strong hook, natural speech rhythm and motion that highlights what the viewer needs to remember.",
    "tools.claude": "Claude (cut automation)", "tools.audio": "Audio",
    "facts.exp": "Experience", "facts.expv": "Video editor at PULQ Produções<br>Jan 2024 – Nov 2026",
    "facts.studio": "Studio", "facts.studiov": "Founder of Nexus",
    "facts.ads": "Ads", "facts.adsv": "Meta and TikTok ads, including A/B test variations",
    "facts.lang": "Languages", "facts.langv": "Portuguese and fluent English",
    "facts.fmt": "Formats", "facts.fmtv": "Vertical (9:16) and landscape (16:9)",
    "contact.eyebrow": "Open to jobs and freelance work",
    "contact.title": "Let's edit<br><em>something together?</em>",
    "form.title": "Have a project or a role?", "form.sub": "Leave your contact and I'll get back to you.",
    "form.name": "Your name", "form.company": "Company (optional)", "form.contact": "Email or WhatsApp", "form.msg": "Tell me a bit about the project",
    "form.legal": 'By sending, you agree to the <a href="privacidade.html">privacy policy</a>.', "form.send": "Send", "form.ok": "Got it! Thanks, I'll reply soon.",
    "footer.role": "Video editor and motion designer", "footer.privacy": "Privacy",
    "modal.cta": "I want a video like this",
    "consent.text": 'This site records which videos are watched so I can understand what visitors care about. <a href="privacidade.html">Learn more</a>.',
    "consent.no": "Decline", "consent.yes": "Accept",
    "c.whatsapp": "WhatsApp", "c.email": "Email", "c.linkedin": "LinkedIn", "c.instagram": "Instagram", "c.cv": "Résumé (PDF)", "featured": "Featured"
  };
  var PTX = { "c.whatsapp": "WhatsApp", "c.email": "E-mail", "c.linkedin": "LinkedIn", "c.instagram": "Instagram", "c.cv": "Currículo (PDF)", "featured": "Destaque" };
  var PT = {};
  document.querySelectorAll("[data-i18n]").forEach(function (e) { PT[e.dataset.i18n] = e.textContent; });
  document.querySelectorAll("[data-i18n-html]").forEach(function (e) { PT[e.dataset.i18nHtml] = e.innerHTML; });
  document.querySelectorAll("[data-i18n-ph]").forEach(function (e) { PT[e.dataset.i18nPh] = e.placeholder; });
  Object.assign(PT, PTX);

  var qs = new URLSearchParams(location.search);
  var lang = qs.get("lang") || localStorage.getItem("vr_lang") || (/^pt/i.test(navigator.language) ? "pt" : "en");
  function T(k) { return (lang === "en" ? EN : PT)[k] || PT[k] || k; }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function mmss(s) { s = Math.round(s || 0); return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0"); }

  var VIDEOS = [], CFG = {};

  function applyLang() {
    document.documentElement.lang = lang === "en" ? "en" : "pt-BR";
    document.querySelectorAll("[data-i18n]").forEach(function (e) { e.textContent = T(e.dataset.i18n); });
    document.querySelectorAll("[data-i18n-html]").forEach(function (e) { e.innerHTML = T(e.dataset.i18nHtml); });
    document.querySelectorAll("[data-i18n-ph]").forEach(function (e) { e.placeholder = T(e.dataset.i18nPh); });
    document.getElementById("lang").innerHTML = lang === "en" ? "PT / <b>EN</b>" : "<b>PT</b> / EN";
    if (VIDEOS.length) { renderGrid(); renderContacts(); }
  }
  document.getElementById("lang").onclick = function () {
    lang = lang === "en" ? "pt" : "en"; localStorage.setItem("vr_lang", lang); applyLang(); Track.ev("idioma", "", lang);
  };

  function desc(v) { return lang === "en" && v.desc_en ? v.desc_en : v.desc; }

  /* ---------- links externos (YouTube, Vimeo, Drive) ---------- */
  function embed(link) {
    var m;
    if ((m = link.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/))) return "https://www.youtube.com/embed/" + m[1] + "?autoplay=1&rel=0";
    if ((m = link.match(/vimeo\.com\/(?:video\/)?(\d+)/))) return "https://player.vimeo.com/video/" + m[1] + "?autoplay=1";
    if ((m = link.match(/drive\.google\.com\/file\/d\/([\w-]+)/))) return "https://drive.google.com/file/d/" + m[1] + "/preview";
    return link;
  }

  /* ---------- render ---------- */
  function renderGrid() {
    var g = document.getElementById("grid");
    g.innerHTML = VIDEOS.map(function (v) {
      var wide = v.formato === "16:9" ? " wide" : "";
      return '<button class="card' + wide + '" data-id="' + esc(v.id) + '" data-c="' + esc(v.categoria) + '">' +
        (v.destaque ? '<span class="badge">' + esc(T("featured")) + "</span>" : "") +
        '<img loading="lazy" src="' + esc(v.capa) + '" alt="' + esc(v.titulo) + '">' +
        (v.duracao ? '<span class="dur">' + mmss(v.duracao) + "</span>" : "") +
        '<span class="play"></span><span class="info"><h3>' + esc(v.titulo) + "</h3><p>" + esc(desc(v)) + "</p></span></button>";
    }).join("");
    var on = document.querySelector("#filters .on"); if (on) filter(on.dataset.f, true);
    g.querySelectorAll(".card").forEach(function (c) {
      var v = byId(c.dataset.id);
      c.onclick = function () { open(v); };
      if (v.video && matchMedia("(hover:hover)").matches) {
        var seen = false, el;
        c.onmouseenter = function () {
          if (!el) { el = document.createElement("video"); el.muted = true; el.loop = true; el.playsInline = true; el.preload = "none"; el.src = v.video; c.insertBefore(el, c.querySelector(".dur") || null); }
          el.play().then(function () { c.classList.add("playing"); }, function () {});
          if (!seen) { seen = true; Track.ev("previa", v.id); }
        };
        c.onmouseleave = function () { if (el) { el.pause(); c.classList.remove("playing"); } };
      }
    });
  }
  function byId(id) { return VIDEOS.filter(function (v) { return v.id === id; })[0]; }

  function filter(f, silent) {
    document.querySelectorAll("#filters button").forEach(function (b) { b.classList.toggle("on", b.dataset.f === f); });
    document.querySelectorAll(".card").forEach(function (c) { c.classList.toggle("hide", f !== "all" && c.dataset.c !== f); });
    if (!silent) Track.ev("filtro", "", f);
  }
  document.querySelectorAll("#filters button").forEach(function (b) { b.onclick = function () { filter(b.dataset.f); }; });

  function renderHero() {
    var ids = (CFG.hero || []).filter(byId);
    VIDEOS.forEach(function (v) { if (ids.length < 3 && ids.indexOf(v.id) < 0 && v.formato !== "16:9") ids.push(v.id); });
    document.getElementById("phones").innerHTML = ids.slice(0, 3).map(function (id) {
      var v = byId(id);
      var media = v.video ? '<video muted loop playsinline autoplay preload="metadata" poster="' + esc(v.capa) + '" src="' + esc(v.video) + '"></video>' : '<img src="' + esc(v.capa) + '" alt="">';
      return '<div class="phone" data-id="' + esc(id) + '">' + media + '<span class="tag">' + esc(v.titulo) + "</span></div>";
    }).join("");
    document.querySelectorAll(".phone").forEach(function (p) { p.onclick = function () { open(byId(p.dataset.id)); }; });
  }

  function renderMarquee() {
    var c = CFG.clientes || [];
    if (!c.length) { document.querySelector(".marquee").remove(); return; }
    var one = c.map(function (n) { return "<span>" + esc(n) + "</span><span>✦</span>"; }).join("");
    document.getElementById("marquee").innerHTML = one + one;
  }

  function renderContacts() {
    var k = CFG.contatos || {}, out = [];
    function add(key, href, primary, dl) {
      out.push('<a class="btn ' + (primary ? "p" : "s") + '" data-canal="' + key + '" href="' + esc(href) + '"' + (dl ? " download" : ' target="_blank" rel="noopener"') + ">" + esc(T(key === "cv" ? "c.cv" : "c." + key)) + "</a>");
    }
    if (k.whatsapp) add("whatsapp", "https://wa.me/" + String(k.whatsapp).replace(/\D/g, ""), true);
    if (k.email) add("email", "mailto:" + k.email, !k.whatsapp);
    if (k.linkedin) add("linkedin", k.linkedin, !k.whatsapp && !k.email);
    if (k.instagram) add("instagram", k.instagram);
    var cv = lang === "en" ? (k.curriculo_en || k.curriculo_pt) : (k.curriculo_pt || k.curriculo_en);
    if (cv) add("cv", cv, false, true);
    var box = document.getElementById("contacts");
    box.innerHTML = out.join("");
    box.querySelectorAll("a").forEach(function (a) { a.addEventListener("click", function () { Track.ev("contato_clique", "", a.dataset.canal); }); });
  }

  /* ---------- player ---------- */
  var modal = document.getElementById("modal"), player = document.getElementById("player"), cur = null;
  function open(v) {
    if (!v) return;
    close();
    cur = { v: v, marks: {} };
    document.getElementById("mt").textContent = v.titulo;
    document.getElementById("mp").textContent = desc(v);
    var cls = v.formato === "16:9" ? "v169" : "v916";
    if (v.video) {
      player.innerHTML = '<video class="' + cls + '" controls autoplay playsinline poster="' + esc(v.capa) + '" src="' + esc(v.video) + '"></video>';
      var el = player.querySelector("video");
      el.addEventListener("timeupdate", function () {
        if (!el.duration) return;
        var p = el.currentTime / el.duration * 100;
        [25, 50, 75, 95].forEach(function (q) { if (p >= q && !cur.marks[q]) { cur.marks[q] = 1; Track.ev("video_progresso", v.id, q === 95 ? 100 : q); } });
      });
    } else if (v.link) {
      player.innerHTML = '<iframe class="' + cls + '" src="' + esc(embed(v.link)) + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>';
    }
    modal.classList.add("on");
    document.body.style.overflow = "hidden";
    Track.ev("video_abriu", v.id);
  }
  function close() {
    if (!cur) return;
    var el = player.querySelector("video"), secs = "";
    if (el) {
      var s = 0; for (var i = 0; i < el.played.length; i++) s += el.played.end(i) - el.played.start(i);
      secs = Math.round(s); el.pause();
    }
    Track.ev("video_fechou", cur.v.id, secs);
    player.innerHTML = ""; cur = null;
    modal.classList.remove("on");
    document.body.style.overflow = "";
  }
  document.getElementById("modalX").onclick = close;
  modal.addEventListener("click", function (e) { if (e.target === modal) close(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") close(); });
  document.getElementById("modalCta").addEventListener("click", function () { Track.ev("quero_um_assim", cur && cur.v.id); close(); });

  /* ---------- formulário ---------- */
  function setupForm() {
    var f = document.getElementById("leadForm");
    if (!CFG.registro_url) return;
    f.hidden = false;
    f.addEventListener("submit", function (e) {
      e.preventDefault();
      var d = Object.fromEntries(new FormData(f));
      if (d.site) return; // robô
      delete d.site;
      f.querySelector("button[type=submit]").disabled = true;
      Track.lead(d).then(function () { document.getElementById("formOk").hidden = false; f.reset(); });
    });
  }

  /* ---------- seções vistas ---------- */
  function watchSections() {
    if (!("IntersectionObserver" in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (x) { if (x.isIntersecting && !seen[x.target.id]) { seen[x.target.id] = 1; Track.ev("viu_secao", "", x.target.id); } });
    }, { threshold: 0.35 });
    ["trabalhos", "sobre", "contato"].forEach(function (id) { io.observe(document.getElementById(id)); });
  }

  /* ---------- início ---------- */
  document.getElementById("ano").textContent = new Date().getFullYear();
  var bust = "?v=" + Date.now();
  Promise.all([
    fetch("data/videos.json" + bust).then(function (r) { return r.json(); }),
    fetch("data/config.json" + bust).then(function (r) { return r.json(); })
  ]).then(function (res) {
    VIDEOS = res[0] || []; CFG = res[1] || {};
    Track.init(CFG.registro_url);
    applyLang(); renderHero(); renderMarquee(); setupForm(); watchSections();
    var deep = location.hash.match(/^#v=(.+)/); if (deep) open(byId(decodeURIComponent(deep[1])));
  }).catch(function (e) { console.error(e); document.getElementById("grid").textContent = "Erro ao carregar os vídeos."; });
})();
