/* Registro de visitas do portfólio.
   Envia cada evento para a planilha (Google Apps Script) definida em data/config.json -> registro_url.
   - Antes de a pessoa escolher no aviso: modo anônimo, sem guardar nada no aparelho.
   - "Aceitar": guarda um código aleatório no aparelho para reconhecer visitas seguintes.
   - "Recusar": nada é enviado. */
(function () {
  var KEY_C = "vr_consent", KEY_V = "vr_vid", KEY_R = "vr_ref";
  var url = "", sid = rid(), vidMem = rid(), t0 = Date.now(), lastTime = 0;
  var qs = new URLSearchParams(location.search);
  var refNow = (qs.get("ref") || qs.get("utm_campaign") || "").slice(0, 80);

  function rid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function consent() { return ls(KEY_C); }

  function visitor() {
    if (consent() === "yes") { var v = ls(KEY_V); if (!v) { v = "v-" + rid(); ls(KEY_V, v); } return v; }
    return "anon-" + vidMem;
  }
  function ref() {
    if (consent() === "yes") { if (refNow) ls(KEY_R, refNow); return refNow || ls(KEY_R) || ""; }
    return refNow;
  }
  function device() {
    var m = window.matchMedia && matchMedia("(pointer:coarse)").matches;
    return (m || innerWidth < 760) ? "celular" : "computador";
  }

  function send(payload) {
    if (!url || consent() === "no") return;
    // sem cookies: com eles (sendBeacon sempre manda) o Apps Script não registra quem está logado no Google
    try { fetch(url, { method: "POST", mode: "no-cors", credentials: "omit", keepalive: true, headers: { "Content-Type": "text/plain" }, body: JSON.stringify(payload) }); } catch (e) {}
  }

  function ev(name, video, valor) {
    send({
      tipo: "evento", t: new Date().toISOString(), visitante: visitor(), sessao: sid, ref: ref(),
      evento: name, video: video || "", valor: valor == null ? "" : String(valor),
      pagina: location.pathname, origem: name === "visita" ? (document.referrer || "direto") : "",
      dispositivo: device(), idioma: document.documentElement.lang || "", utm: qs.get("utm_source") || ""
    });
  }

  function lead(fields) {
    // envia o formulário mesmo sem o aviso aceito: a pessoa está mandando o contato por vontade própria
    if (!url) return Promise.resolve(false);
    var body = JSON.stringify(Object.assign({ tipo: "lead", t: new Date().toISOString(), visitante: visitor(), sessao: sid, ref: ref(), dispositivo: device() }, fields));
    return fetch(url, { method: "POST", mode: "no-cors", credentials: "omit", headers: { "Content-Type": "text/plain" }, body: body })
      .then(function () { return true; }, function () { return false; });
  }

  function setConsent(v) {
    ls(KEY_C, v);
    if (v === "no") { ls(KEY_V, null); ls(KEY_R, null); }
    var b = document.getElementById("consent"); if (b) b.classList.remove("on");
    if (v === "yes") ev("aceitou_registro");
  }

  function init(cfgUrl) {
    url = cfgUrl || "";
    var b = document.getElementById("consent");
    if (url && b && !consent()) b.classList.add("on");
    var y = document.getElementById("cYes"), n = document.getElementById("cNo");
    if (y) y.onclick = function () { setConsent("yes"); };
    if (n) n.onclick = function () { setConsent("no"); };
    ev("visita");
    document.addEventListener("visibilitychange", function () {
      if (document.visibilityState === "hidden") {
        var s = Math.round((Date.now() - t0) / 1000);
        if (s - lastTime >= 3) { lastTime = s; ev("tempo_no_site", "", s); }
      }
    });
  }

  window.Track = { init: init, ev: ev, lead: lead };
})();
