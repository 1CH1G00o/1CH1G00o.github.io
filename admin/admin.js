/* Painel do portfólio: edita data/videos.json e data/config.json e envia arquivos
   direto para o repositório do GitHub, usando a chave (token) do próprio dono. */
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var CATS = { motion: "Motion graphics", doc: "Documentário", camp: "Campanhas", th: "Talking head" };
  var API = "https://api.github.com";
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);

  var S = { owner: "", repo: "", branch: "main", token: "", demo: false,
            videos: [], config: {}, orig: "", uploads: {}, deletes: {} };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function msg(el, text, kind) { el.textContent = text || ""; el.className = "msg " + (kind || ""); }
  function slug(s) { return String(s).normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 50) || "video"; }
  function snapshot() { return JSON.stringify([S.videos, S.config]) + Object.keys(S.uploads).join() + Object.keys(S.deletes).join(); }
  function dirty() { $("bar").classList.toggle("on", snapshot() !== S.orig); }
  function b64ToText(b) { var bin = atob(b.replace(/\n/g, "")); var u = new Uint8Array(bin.length); for (var i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return new TextDecoder().decode(u); }
  function fileB64(file) { return new Promise(function (ok, no) { var r = new FileReader(); r.onload = function () { ok(String(r.result).split(",")[1]); }; r.onerror = no; r.readAsDataURL(file); }); }
  function src(p) { return /^https?:/.test(p) ? p : (S.uploads[p] ? S.uploads[p].preview || "" : "../" + p); }

  /* ---------------- GitHub ---------------- */
  function gh(path, opt) {
    opt = opt || {};
    return fetch(API + path, {
      method: opt.method || "GET",
      headers: { "Authorization": "Bearer " + S.token, "Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: opt.body ? JSON.stringify(opt.body) : undefined
    }).then(function (r) {
      if (!r.ok) return r.json().catch(function () { return {}; }).then(function (j) { var e = new Error((j && j.message) || ("Erro " + r.status)); e.status = r.status; throw e; });
      return r.status === 204 ? null : r.json();
    });
  }
  var R = function () { return "/repos/" + S.owner + "/" + S.repo; };

  function readJson(path) {
    if (S.demo) return fetch("../" + path + "?v=" + Date.now()).then(function (r) { return r.json(); });
    return gh(R() + "/contents/" + path + "?ref=" + S.branch).then(function (j) { return JSON.parse(b64ToText(j.content)); });
  }

  function commit(changes, message, onProg) {
    // changes: [{path, b64}] binários, [{path, text}] textos, [{path, del:true}]
    if (S.demo) { console.log("[teste] commit", message, changes.map(function (c) { return (c.del ? "apagar " : "gravar ") + c.path; })); return new Promise(function (ok) { setTimeout(ok, 600); }); }
    var base, tree = [], done = 0, total = changes.length + 3;
    function step() { done++; if (onProg) onProg(Math.round(done / total * 100)); }
    return gh(R() + "/git/ref/heads/" + S.branch).then(function (ref) {
      base = ref.object.sha; return gh(R() + "/git/commits/" + base);
    }).then(function (c) {
      step();
      var baseTree = c.tree.sha;
      var seq = Promise.resolve();
      changes.forEach(function (ch) {
        seq = seq.then(function () {
          if (ch.del) { tree.push({ path: ch.path, mode: "100644", type: "blob", sha: null }); step(); return; }
          if (ch.text != null) { tree.push({ path: ch.path, mode: "100644", type: "blob", content: ch.text }); step(); return; }
          return gh(R() + "/git/blobs", { method: "POST", body: { content: ch.b64, encoding: "base64" } }).then(function (b) {
            tree.push({ path: ch.path, mode: "100644", type: "blob", sha: b.sha }); step();
          });
        });
      });
      return seq.then(function () { return gh(R() + "/git/trees", { method: "POST", body: { base_tree: baseTree, tree: tree } }); });
    }).then(function (t) {
      step(); return gh(R() + "/git/commits", { method: "POST", body: { message: message, tree: t.sha, parents: [base] } });
    }).then(function (c) {
      step(); return gh(R() + "/git/refs/heads/" + S.branch, { method: "PATCH", body: { sha: c.sha } });
    });
  }

  /* ---------------- login ---------------- */
  function guessRepo() {
    var h = location.hostname, parts = location.pathname.split("/").filter(Boolean);
    if (/\.github\.io$/.test(h)) {
      var o = h.split(".")[0];
      var r = parts[0] && parts[0] !== "admin" ? parts[0] : o + ".github.io";
      return { owner: o, repo: r };
    }
    return { owner: localStorage.getItem("vr_owner") || "", repo: localStorage.getItem("vr_repo") || "" };
  }
  function login(owner, repo, token) {
    S.owner = owner.trim(); S.repo = repo.trim(); S.token = token.trim();
    if (LOCAL && S.token === "teste") { S.demo = true; return loadAll(); }
    if (!S.owner || !S.repo || !S.token) return Promise.reject(new Error("Preencha usuário, repositório e chave."));
    return gh(R()).then(function (r) {
      if (!r.permissions || !r.permissions.push) throw new Error("Essa chave não tem permissão de escrita neste repositório.");
      S.branch = r.default_branch || "main";
      localStorage.setItem("vr_owner", S.owner); localStorage.setItem("vr_repo", S.repo); localStorage.setItem("vr_token", S.token);
      return loadAll();
    });
  }
  function loadAll() {
    return Promise.all([readJson("data/videos.json"), readJson("data/config.json")]).then(function (r) {
      S.videos = r[0] || []; S.config = r[1] || {}; S.uploads = {}; S.deletes = {};
      S.config.contatos = S.config.contatos || {};
      S.orig = snapshot();
      $("login").classList.add("hide"); $("app").classList.remove("hide");
      renderList(); fillSite(); renderLinks(); fillVisitas(); dirty();
    });
  }
  $("lGo").onclick = function () {
    msg($("lMsg"), "Entrando…");
    login($("lOwner").value, $("lRepo").value, $("lToken").value).catch(function (e) {
      msg($("lMsg"), e.status === 401 ? "Chave inválida ou vencida." : e.status === 404 ? "Repositório não encontrado (confira o nome e se a chave tem acesso a ele)." : e.message, "err");
    });
  };
  $("lToken").addEventListener("keydown", function (e) { if (e.key === "Enter") $("lGo").click(); });
  $("sair").onclick = function () {
    if (snapshot() !== S.orig && !confirm("Há alterações não publicadas. Sair mesmo assim?")) return;
    localStorage.removeItem("vr_token"); location.reload();
  };

  /* ---------------- abas ---------------- */
  $("tabs").addEventListener("click", function (e) {
    var t = e.target.dataset.t; if (!t) return;
    document.querySelectorAll("#tabs button").forEach(function (b) { b.classList.toggle("on", b.dataset.t === t); });
    document.querySelectorAll("main > section").forEach(function (s) { s.classList.toggle("hide", s.dataset.p !== t); });
  });

  /* ---------------- lista de vídeos ---------------- */
  function catOptions(sel) { return Object.keys(CATS).map(function (k) { return '<option value="' + k + '"' + (k === sel ? " selected" : "") + ">" + CATS[k] + "</option>"; }).join(""); }
  function renderList() {
    $("list").innerHTML = S.videos.length ? S.videos.map(function (v, i) {
      return '<div class="row" data-i="' + i + '">' +
        '<img src="' + esc(src(v.capa)) + '" alt="">' +
        '<div class="f">' +
          '<input type="text" data-k="titulo" value="' + esc(v.titulo) + '" title="Título">' +
          '<input type="text" data-k="desc" value="' + esc(v.desc) + '" title="Descrição">' +
          '<input type="text" data-k="desc_en" value="' + esc(v.desc_en) + '" placeholder="Descrição em inglês" title="Descrição em inglês">' +
          '<select data-k="categoria">' + catOptions(v.categoria) + "</select>" +
        "</div>" +
        '<div class="acts">' +
          '<label><input type="checkbox" data-k="destaque"' + (v.destaque ? " checked" : "") + "> Destaque</label>" +
          '<button class="icon" data-a="up" title="Subir">↑</button><button class="icon" data-a="down" title="Descer">↓</button>' +
          '<button class="icon del" data-a="del" title="Remover">🗑</button>' +
        "</div></div>";
    }).join("") : '<p class="mute">Nenhum vídeo ainda.</p>';
  }
  $("list").addEventListener("input", function (e) {
    var k = e.target.dataset.k, row = e.target.closest(".row"); if (!k || !row) return;
    S.videos[+row.dataset.i][k] = e.target.type === "checkbox" ? e.target.checked : e.target.value; dirty();
  });
  $("list").addEventListener("click", function (e) {
    var a = e.target.dataset.a, row = e.target.closest(".row"); if (!a || !row) return;
    var i = +row.dataset.i, v = S.videos[i];
    if (a === "up" && i > 0) { S.videos.splice(i - 1, 0, S.videos.splice(i, 1)[0]); }
    if (a === "down" && i < S.videos.length - 1) { S.videos.splice(i + 1, 0, S.videos.splice(i, 1)[0]); }
    if (a === "del") {
      if (!confirm('Remover "' + v.titulo + '" do site? O arquivo do vídeo também será apagado do repositório quando você publicar.')) return;
      S.videos.splice(i, 1);
      [v.video, v.capa].forEach(function (p) {
        if (!p || /^https?:/.test(p)) return;
        if (S.uploads[p]) delete S.uploads[p]; else S.deletes[p] = true;
      });
    }
    renderList(); fillHeroSelects(); dirty();
  });

  /* ---------------- adicionar vídeo ---------------- */
  var A = { mode: "arquivo", file: null, img: null, cover: null, dur: 0, fmt: "9:16", vid: null };
  $("aCat").innerHTML = catOptions("motion");
  $("addOpen").onclick = function () { resetAdd(); $("addBox").classList.remove("hide"); $("addBox").scrollIntoView({ behavior: "smooth" }); };
  $("aCancel").onclick = function () { $("addBox").classList.add("hide"); resetAdd(); };
  $("srcSeg").addEventListener("click", function (e) {
    var s = e.target.dataset.s; if (!s) return; A.mode = s;
    document.querySelectorAll("#srcSeg button").forEach(function (b) { b.classList.toggle("on", b.dataset.s === s); });
    $("aFileBox").classList.toggle("hide", s !== "arquivo"); $("aLinkBox").classList.toggle("hide", s !== "link");
    $("aCoverCtl").classList.add("hide"); A.cover = null; $("aPrev").textContent = "A capa aparece aqui";
  });
  function resetAdd() {
    ["aFile", "aImg", "aLink", "aTit", "aDesc", "aDescEn"].forEach(function (id) { $(id).value = ""; });
    $("aDest").checked = false; A.file = A.img = A.cover = null; A.dur = 0;
    $("aPrev").textContent = "A capa aparece aqui"; $("aCoverCtl").classList.add("hide"); msg($("aMsg"), "");
  }
  $("aFile").onchange = function () {
    var f = this.files[0]; if (!f) return;
    if (f.size > 90 * 1024 * 1024) { msg($("aMsg"), "Arquivo com " + Math.round(f.size / 1048576) + " MB. O limite é 90 MB: exporte em 720p ou 1080p com bitrate menor.", "err"); this.value = ""; return; }
    msg($("aMsg"), f.size > 50 * 1048576 ? "Arquivo grande (" + Math.round(f.size / 1048576) + " MB): vai demorar mais para carregar no celular de quem visita." : "", "warn");
    A.file = f;
    if (!$("aTit").value) $("aTit").value = f.name.replace(/\.[^.]+$/, "").replace(/[-_]+/g, " ");
    var v = document.createElement("video"); v.muted = true; v.playsInline = true; v.preload = "auto"; v.src = URL.createObjectURL(f); A.vid = v;
    v.onloadedmetadata = function () {
      A.dur = v.duration; A.fmt = v.videoWidth > v.videoHeight ? "16:9" : "9:16";
      $("aSeek").max = v.duration.toFixed(1); $("aSeek").value = (v.duration * 0.2).toFixed(1);
      $("aCoverCtl").classList.remove("hide"); v.currentTime = v.duration * 0.2;
    };
    v.onseeked = function () {
      var w = 540, h = Math.round(w * v.videoHeight / v.videoWidth), c = document.createElement("canvas");
      c.width = w; c.height = h; c.getContext("2d").drawImage(v, 0, 0, w, h);
      A.cover = c.toDataURL("image/jpeg", 0.85);
      $("aPrev").innerHTML = '<img src="' + A.cover + '" alt="">';
    };
    v.onerror = function () { msg($("aMsg"), "O navegador não conseguiu ler esse vídeo. Exporte em MP4 (H.264).", "err"); };
  };
  $("aSeek").oninput = function () { if (A.vid) A.vid.currentTime = +this.value; };
  $("aLink").oninput = function () {
    var m = this.value.match(/(?:youtu\.be\/|v=|shorts\/|embed\/)([\w-]{11})/);
    if (m && !A.img) { A.cover = "https://img.youtube.com/vi/" + m[1] + "/hqdefault.jpg"; $("aPrev").innerHTML = '<img src="' + A.cover + '" alt="">'; }
  };
  $("aImg").onchange = function () {
    var f = this.files[0]; if (!f) return; A.img = f;
    var r = new FileReader(); r.onload = function () { A.cover = r.result; $("aPrev").innerHTML = '<img src="' + A.cover + '" alt="">'; }; r.readAsDataURL(f);
  };
  $("aSave").onclick = function () {
    var tit = $("aTit").value.trim();
    if (!tit) return msg($("aMsg"), "Dê um título ao vídeo.", "err");
    if (A.mode === "arquivo" && !A.file) return msg($("aMsg"), "Escolha o arquivo de vídeo.", "err");
    if (A.mode === "link" && !/^https?:\/\//.test($("aLink").value)) return msg($("aMsg"), "Cole o link completo do vídeo.", "err");
    if (!A.cover) return msg($("aMsg"), A.mode === "link" ? "Envie uma imagem de capa." : "Aguarde a capa ser gerada.", "err");
    var id = slug(tit), n = 2; while (S.videos.some(function (v) { return v.id === id; })) id = slug(tit) + "-" + n++;
    var item = { id: id, titulo: tit, desc: $("aDesc").value.trim(), desc_en: $("aDescEn").value.trim(), categoria: $("aCat").value, destaque: $("aDest").checked };
    var jobs = [];
    if (/^data:/.test(A.cover)) {
      var ext = /^data:image\/png/.test(A.cover) ? "png" : "jpg";
      item.capa = "capas/" + id + "." + ext;
      S.uploads[item.capa] = { b64: A.cover.split(",")[1], preview: A.cover };
    } else item.capa = A.cover;
    if (A.mode === "arquivo") {
      item.video = "videos/" + id + ".mp4"; item.duracao = Math.round(A.dur); item.formato = A.fmt;
      msg($("aMsg"), "Preparando o arquivo…");
      jobs.push(fileB64(A.file).then(function (b) { S.uploads[item.video] = { b64: b }; }));
    } else { item.link = $("aLink").value.trim(); item.formato = $("aFmt").value; }
    Promise.all(jobs).then(function () {
      S.videos.unshift(item); renderList(); fillHeroSelects(); dirty();
      $("addBox").classList.add("hide"); resetAdd();
    }, function () { msg($("aMsg"), "Não consegui ler o arquivo.", "err"); });
  };

  /* ---------------- contatos e site ---------------- */
  var CV = {};
  function fillHeroSelects() {
    var h = S.config.hero || [];
    ["cH1", "cH2", "cH3"].forEach(function (id, i) {
      $(id).innerHTML = '<option value="">(automático)</option>' + S.videos.map(function (v) { return '<option value="' + esc(v.id) + '"' + (h[i] === v.id ? " selected" : "") + ">" + esc(v.titulo) + "</option>"; }).join("");
    });
  }
  function fillSite() {
    var c = S.config.contatos;
    $("cWhats").value = c.whatsapp || ""; $("cEmail").value = c.email || ""; $("cLinked").value = c.linkedin || ""; $("cInsta").value = c.instagram || "";
    $("cCli").value = (S.config.clientes || []).join(", "); $("cReg").value = S.config.registro_url || "";
    $("cCvPtNow").textContent = c.curriculo_pt ? "Atual: " + c.curriculo_pt : "Nenhum enviado";
    $("cCvEnNow").textContent = c.curriculo_en ? "Atual: " + c.curriculo_en : "Nenhum enviado";
    fillHeroSelects();
  }
  function readSite() {
    var c = S.config.contatos;
    c.whatsapp = $("cWhats").value.trim(); c.email = $("cEmail").value.trim(); c.linkedin = $("cLinked").value.trim(); c.instagram = $("cInsta").value.trim();
    S.config.clientes = $("cCli").value.split(",").map(function (s) { return s.trim(); }).filter(Boolean);
    S.config.hero = ["cH1", "cH2", "cH3"].map(function (id) { return $(id).value; }).filter(Boolean);
    S.config.registro_url = $("cReg").value.trim();
    dirty();
  }
  document.querySelector('[data-p="site"]').addEventListener("input", function (e) { if (e.target.type !== "file") readSite(); });
  document.querySelector('[data-p="site"]').addEventListener("change", function (e) { if (e.target.tagName === "SELECT") readSite(); });
  [["cCvPt", "curriculo_pt", "Victor_Renan_Santos_Curriculo.pdf"], ["cCvEn", "curriculo_en", "Victor_Renan_Santos_Resume.pdf"]].forEach(function (x) {
    $(x[0]).onchange = function () {
      var f = this.files[0]; if (!f) return;
      if (f.size > 10 * 1048576) { alert("PDF acima de 10 MB."); this.value = ""; return; }
      var path = "arquivos/" + x[2];
      fileB64(f).then(function (b) { S.uploads[path] = { b64: b }; S.config.contatos[x[1]] = path; fillSite(); dirty(); });
    };
  });

  /* ---------------- links rastreáveis ---------------- */
  function siteBase() { return S.demo ? location.origin + "/" : "https://" + S.owner + ".github.io/" + (S.repo === S.owner + ".github.io" ? "" : S.repo + "/"); }
  function links() { try { return JSON.parse(localStorage.getItem("vr_links") || "[]"); } catch (e) { return []; } }
  function renderLinks() {
    $("kList").innerHTML = links().map(function (l, i) {
      return '<li><span style="min-width:160px">' + esc(l.nome) + "</span><code>" + esc(l.url) + '</code><button class="btn sm" data-c="' + i + '">Copiar</button><button class="icon del" data-x="' + i + '">×</button></li>';
    }).join("") || '<li class="mute">Nenhum link criado ainda.</li>';
  }
  $("kGo").onclick = function () {
    var nome = $("kName").value.trim(); if (!nome) return;
    var url = siteBase() + "?ref=" + slug(nome) + ($("kLang").value ? "&lang=" + $("kLang").value : "");
    var l = links(); l.unshift({ nome: nome, url: url }); localStorage.setItem("vr_links", JSON.stringify(l));
    $("kName").value = ""; renderLinks();
    if (navigator.clipboard) navigator.clipboard.writeText(url);
  };
  $("kList").addEventListener("click", function (e) {
    var l = links();
    if (e.target.dataset.c != null) { navigator.clipboard.writeText(l[+e.target.dataset.c].url); e.target.textContent = "Copiado!"; }
    if (e.target.dataset.x != null) { l.splice(+e.target.dataset.x, 1); localStorage.setItem("vr_links", JSON.stringify(l)); renderLinks(); }
  });

  /* ---------------- visitas ---------------- */
  function fillVisitas() {
    var u = localStorage.getItem("vr_sheet") || ""; $("vSheet").value = u; $("vOpen").href = u || "#";
  }
  $("vSheet").oninput = function () { localStorage.setItem("vr_sheet", this.value.trim()); $("vOpen").href = this.value.trim() || "#"; };

  /* ---------------- publicar ---------------- */
  $("discard").onclick = function () { if (confirm("Descartar todas as alterações não publicadas?")) loadAll(); };
  $("publish").onclick = function () {
    var btn = this; btn.disabled = true; $("discard").disabled = true;
    var ch = [];
    Object.keys(S.uploads).forEach(function (p) { ch.push({ path: p, b64: S.uploads[p].b64 }); });
    Object.keys(S.deletes).forEach(function (p) { ch.push({ path: p, del: true }); });
    ch.push({ path: "data/videos.json", text: JSON.stringify(S.videos, null, 2) + "\n" });
    ch.push({ path: "data/config.json", text: JSON.stringify(S.config, null, 2) + "\n" });
    $("prog").classList.remove("hide"); $("prog").value = 2;
    msg($("pendTxt"), "Publicando…");
    commit(ch, "Painel: atualiza portfólio", function (p) { $("prog").value = p; }).then(function () {
      S.uploads = {}; S.deletes = {}; S.orig = snapshot();
      msg($("pendTxt"), S.demo ? "Teste: nada foi enviado (veja o console)." : "Publicado! O site atualiza em 1 a 2 minutos.", "ok");
      renderList();
      setTimeout(function () { $("bar").classList.remove("on"); $("prog").classList.add("hide"); msg($("pendTxt"), "Há alterações não publicadas", "warn"); }, 5000);
    }).catch(function (e) {
      msg($("pendTxt"), "Erro ao publicar: " + e.message + ". Nada foi perdido; tente de novo.", "err");
    }).then(function () { btn.disabled = false; $("discard").disabled = false; });
  };
  window.addEventListener("beforeunload", function (e) { if (S.orig && snapshot() !== S.orig) { e.preventDefault(); e.returnValue = ""; } });

  /* ---------------- início ---------------- */
  var g = guessRepo(); $("lOwner").value = g.owner; $("lRepo").value = g.repo;
  if (LOCAL) $("lToken").placeholder = "github_pat_...  (no teste local, digite: teste)";
  var saved = localStorage.getItem("vr_token");
  if (saved && g.owner && g.repo) { $("lToken").value = saved; login(g.owner, g.repo, saved).catch(function () { msg($("lMsg"), "Entre de novo com a chave.", "warn"); }); }
})();
