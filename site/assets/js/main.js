/* =========================================================
   ACOLHIMENTO BRASIL — interações do site
   ========================================================= */

/* ▼▼▼ TROQUE AQUI PELOS DADOS REAIS ▼▼▼
   Depois de editar este bloco, TODO o site (botões de WhatsApp,
   telefone, e-mail, Instagram e o vídeo) é atualizado de uma vez. */
const CONFIG = {
  // Números do atendimento. Cada visitante cai, de forma aleatória, num deles
  // (e fica no mesmo número durante a visita). Para incluir outro, adicione na lista.
  // Painel de atendimento: cada clique vira um ticket e o painel escolhe o próximo número (rodízio).
  painelLead:      "https://painel-tickets-production.up.railway.app/api/lead",
  numerosWhatsapp: [
    // { whatsapp: "5521959227818", exibicao: "(21) 95922-7818" },  // pausado: só o 7217 por enquanto
    { whatsapp: "5521959227217", exibicao: "(21) 95922-7217" },
    { whatsapp: "5521992650413", exibicao: "(21) 99265-0413" },
  ],
  email:           "contato@acolhimentobrasil.com.br",
  instagram:       "acolhimentobrasil",    // sem o @

  // ===== VÍDEO DE APRESENTAÇÃO (VSL) =====
  // VSL motion 3D (85s) hospedada no próprio site. Para trocar por YouTube/Vimeo,
  // cole o link aqui. Vazio = o site mostra "Apresentação em vídeo · em breve".
  vslUrl:          "assets/video/vsl.mp4",
  vslFormato:      "16:9",                 // "16:9" (horizontal), "9:16" (vertical) ou "4:5"

  // ===== RASTREAMENTO / PAINEL (SaaS) — preencha quando criar o Supabase =====
  // Cole aqui o "Project URL" e a "anon key" do seu projeto Supabase.
  // Enquanto estiverem vazios, o site funciona normal (sem salvar nada).
  SUPABASE_URL:      "",
  SUPABASE_ANON_KEY: "",
  // (opcional) ID do Pixel do Meta. Vazio = não carrega o pixel.
  metaPixelId:       "1157143600541392",
};
(function sortearNumero() {
  const lista = CONFIG.numerosWhatsapp;
  let i = parseInt(sessionStorage.getItem("ab_num"), 10);
  if (!(i >= 0 && i < lista.length)) {
    i = Math.floor(Math.random() * lista.length);
    try { sessionStorage.setItem("ab_num", i); } catch (e) {}
  }
  CONFIG.whatsapp = lista[i].whatsapp;
  CONFIG.telefoneExibicao = lista[i].exibicao;
  CONFIG.telefoneLink = "+" + lista[i].whatsapp;
})();

/* ▲▲▲ FIM DOS DADOS A TROCAR ▲▲▲ */

(function () {
  "use strict";
  const doc = document;
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const $  = (s, c = doc) => c.querySelector(s);
  const $$ = (s, c = doc) => Array.from(c.querySelectorAll(s));

  /* ---------- 0. Rastreamento (UTM + eventos + lead → Supabase) ---------- */
  const SB_ON = !!(CONFIG.SUPABASE_URL && CONFIG.SUPABASE_ANON_KEY);
  const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term"];

  // Captura first-touch da sessão (primeira página): UTM, fbclid, referrer, origem.
  const tracking = (() => {
    let s; try { s = JSON.parse(sessionStorage.getItem("ab_track") || "null"); } catch (e) { s = null; }
    if (!s) {
      const p = new URLSearchParams(location.search);
      s = {
        session_id: (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : (String(Date.now()) + Math.random().toString(16).slice(2)),
        referrer: document.referrer || null,
        landing_path: location.pathname + location.search,
      };
      UTM_KEYS.forEach(k => { const v = p.get(k); if (v) s[k] = v.slice(0, 120); });
      const fb = p.get("fbclid"); if (fb) s.fbclid = fb.slice(0, 255);
      try { sessionStorage.setItem("ab_track", JSON.stringify(s)); } catch (e) {}
    }
    return s;
  })();

  const utmFields = () => ({
    utm_source: tracking.utm_source || null, utm_medium: tracking.utm_medium || null,
    utm_campaign: tracking.utm_campaign || null, utm_content: tracking.utm_content || null,
    utm_term: tracking.utm_term || null,
  });

  function sbInsert(table, row, opts) {
    if (!SB_ON) return;
    try {
      fetch(`${CONFIG.SUPABASE_URL}/rest/v1/${table}`, {
        method: "POST",
        headers: {
          "apikey": CONFIG.SUPABASE_ANON_KEY,
          "Authorization": "Bearer " + CONFIG.SUPABASE_ANON_KEY,
          "Content-Type": "application/json",
          "Prefer": "return=minimal",
        },
        body: JSON.stringify(row),
        keepalive: !!(opts && opts.keepalive),
        mode: "cors",
      }).catch(() => {});
    } catch (e) {}
  }
  const trackEvent = (type, funnel) => sbInsert("events", Object.assign({
    type, funnel: funnel || null, path: location.pathname,
    referrer: tracking.referrer, session_id: tracking.session_id,
  }, utmFields()));

  // Meta Pixel (opcional — só carrega se houver ID no CONFIG)
  if (CONFIG.metaPixelId) {
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments) }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = "2.0"; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s) }(window, document, "script", "https://connect.facebook.net/en_US/fbevents.js");
    try {
      // sem eventos automáticos da Meta: o Lead é disparado só pelo envio da caixinha (evita o Lead duplicado do "ob3_plugin")
      window.fbq("set", "autoConfig", false, CONFIG.metaPixelId);
      window.fbq("init", CONFIG.metaPixelId);
      window.fbq("track", "PageView");
    } catch (e) {}
  }

  trackEvent("pageview");

  /* ---------- 1. Contatos a partir do CONFIG ---------- */
  const waMsgDefault = "Olá! Gostaria de informações sobre o tratamento na Acolhimento Brasil.";
  const waHref = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg || waMsgDefault)}`;

  // Rodízio: qualquer botão/formulário manda o lead para o painel, que devolve o próximo número da vez.
  // Se o painel não responder, o site alterna sozinho entre os números.
  function waReserva(msg) {
    const lista = CONFIG.numerosWhatsapp;
    let i = (parseInt(localStorage.getItem("ab_rr") || "-1", 10) + 1) % lista.length;
    try { localStorage.setItem("ab_rr", i); } catch (e) {}
    return `https://wa.me/${lista[i].whatsapp}?text=${encodeURIComponent(msg || waMsgDefault)}`;
  }
  const cookie = (n) => (document.cookie.match("(^|; )" + n + "=([^;]*)") || [])[2] || "";
  function irWhatsapp(dados, aoAbrir) {
    // Só é chamado DEPOIS que a pessoa envia nome e WhatsApp na caixinha (nunca no clique do botão).
    // Pixel (navegador) + API de Conversões (servidor, via painel) com o mesmo event_id: a Meta conta uma vez só.
    // Todo envio = 1 Lead. "Quero internar" também dispara Contact (o conjunto otimiza por ele) e QueroInternar.
    const internar = dados.funil === "internar";
    const evento = internar ? "Contact" : "Lead";
    const intencao = internar ? "internar" : (dados.funil || "whatsapp");
    const eventId = evento.toLowerCase() + "-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8);
    try {
      if (window.fbq) {
        // correspondência avançada: a Meta reconhece melhor quem converteu (o pixel criptografa antes de enviar)
        const d = String(dados.telefone || "").replace(/\D/g, "");
        const am = {};
        if (d.length >= 10) am.ph = d.startsWith("55") ? d : "55" + d;
        if (dados.nome) { const p = dados.nome.trim().toLowerCase().split(/\s+/); am.fn = p[0]; if (p.length > 1) am.ln = p[p.length - 1]; }
        if (Object.keys(am).length) { am.country = "br"; window.fbq("init", CONFIG.metaPixelId, am); }
        const info = { content_category: intencao, content_name: dados.botao || "" };
        window.fbq("track", evento, info, { eventID: eventId });   // Contact (internar) ou Lead (dúvidas/WhatsApp)
        if (internar) {
          window.fbq("track", "Lead", info, { eventID: "lead-" + eventId });
          window.fbq("trackCustom", "QueroInternar", { content_category: "internar" }, { eventID: "qi-" + eventId });
        }
      }
    } catch (err) {}
    dados.intencao = intencao;
    let fbc = cookie("_fbc");
    const fbclid = new URLSearchParams(location.search).get("fbclid");
    if (!fbc && fbclid) fbc = "fb.1." + Date.now() + "." + fbclid;
    dados = Object.assign({ evento, event_id: eventId, fbp: cookie("_fbp"), fbc, url: location.href.slice(0, 500) }, dados);
    const janela = window.open("about:blank", "_blank");  // abre já no clique (evita bloqueio de pop-up)
    const fixo = dados.destino ? `https://wa.me/${dados.destino}?text=${encodeURIComponent(dados.mensagem || waMsgDefault)}` : "";
    const ir = (url) => { url = fixo || url; if (janela && !janela.closed) janela.location.href = url; else location.href = url; if (aoAbrir) aoAbrir(url); };
    const ctrl = new AbortController(); const t = setTimeout(() => ctrl.abort(), 4000);
    fetch(CONFIG.painelLead, {
      method: "POST", headers: { "Content-Type": "application/json" }, signal: ctrl.signal, keepalive: true,
      body: JSON.stringify(Object.assign({ pagina: location.pathname, origem: [utmFields().utm_source, utmFields().utm_campaign, tracking.referrer].filter(Boolean).join(" | ") }, dados)),
    }).then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(j => ir(j.whatsapp))
      .catch(() => ir(waReserva(dados.mensagem)))
      .finally(() => clearTimeout(t));
  }
  $$(".js-wa").forEach(a => {
    a.setAttribute("href", waHref(a.dataset.waMsg));
    a.setAttribute("rel", "noopener");
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const dados = { botao: (a.dataset.waLabel || a.textContent.trim() || a.getAttribute("aria-label") || "WhatsApp").replace(/\s+/g, " ").trim().slice(0, 80), mensagem: a.dataset.waMsg || "" };
      abrirCaixinha("whatsapp", dados.botao, a);
    });
  });
  /* ---------- Caixinha nome + WhatsApp (antes de abrir o WhatsApp) ----------
     Todo botão de contato abre esta caixinha. Ao enviar: (1) salva o lead no Railway,
     (2) abre o WhatsApp do 7217 com a mensagem pronta, (3) dispara os eventos da Meta.
     Se o salvamento falhar, o lead fica guardado no aparelho e é reenviado na próxima visita. */
  const WA_DESTINO = "5521959227217";
  const LEAD_API = "/api/site-lead";
  const TITULOS = { internar: "Vamos ajudar agora", duvidas: "Tire suas dúvidas com sigilo", whatsapp: "Fale com a gente no WhatsApp" };
  // marca discreta de origem na 1a mensagem: o atendimento vê de qual campanha/origem o lead nasceu (site x formulário)
  const origemTag = () => {
    const o = tracking.utm_campaign || tracking.utm_content || tracking.utm_source;
    return o ? `\n\nOrigem: ${String(o).replace(/[\n\r]+/g, " ").slice(0, 40)}` : "";
  };
  const msgPronta = (intencao, nome) => (intencao === "internar"
    ? `Olá, meu nome é ${nome}. Quero internar agora e preciso de informações.`
    : intencao === "duvidas"
      ? `Olá, meu nome é ${nome}. Quero tirar dúvidas sobre internação.`
      : `Olá, meu nome é ${nome}. Encontrei o site da Acolhimento Brasil e gostaria de informações.`) + origemTag();
  const soDigitos = (v) => { let d = String(v || "").replace(/\D/g, ""); if (d.length >= 12 && d.startsWith("55")) d = d.slice(2); return d; };
  const telValido = (d) => (d.length === 10 || d.length === 11) && +d.slice(0, 2) >= 11 && (d.length === 10 || d[2] === "9");
  const mascara = (v) => {
    const d = soDigitos(v).slice(0, 11);
    if (d.length <= 2) return d ? "(" + d : "";
    if (d.length <= 6) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
    if (d.length <= 10) return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
    return `(${d.slice(0, 2)}) ${d.slice(2, 3)} ${d.slice(3, 7)}-${d.slice(7)}`;
  };
  // fila no aparelho: nenhum lead se perde se a internet ou o servidor falharem
  const FILA = "ab_leads_pend";
  const lerFila = () => { try { return JSON.parse(localStorage.getItem(FILA) || "[]"); } catch (e) { return []; } };
  const gravarFila = (l) => { try { localStorage.setItem(FILA, JSON.stringify(l.slice(-20))); } catch (e) {} };
  function enviarLead(lead) {
    return fetch(LEAD_API, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(lead), keepalive: true })
      .then(r => { if (r.ok || r.status === 400) gravarFila(lerFila().filter(x => x.id !== lead.id)); else throw r.status; })
      .catch(() => {});
  }
  lerFila().forEach(enviarLead);   // reenvia o que ficou pendente

  let caixinha = null;
  function abrirCaixinha(intencao, botao, trigger) {
    closeNav();
    const dlg = $("#wa-rapido");
    caixinha = { intencao, botao, trigger: trigger || doc.activeElement };
    if (!dlg || typeof dlg.showModal !== "function") {   // navegador muito antigo: não perde o contato
      location.href = `https://wa.me/${WA_DESTINO}?text=${encodeURIComponent(msgPronta(intencao, "").replace("Olá, meu nome é . ", "Olá! "))}`;
      return;
    }
    $("#wa-rapido-title").textContent = TITULOS[intencao] || TITULOS.whatsapp;
    $("#wa-rapido-err").hidden = true;
    dlg.showModal();
    trackEvent("cta_click", intencao);
    if (window.matchMedia("(pointer: fine)").matches) setTimeout(() => { const i = dlg.querySelector("[name=nome]"); if (i) i.focus(); }, 50);
  }
  (function () {
    const dlg = $("#wa-rapido"), f = $("#form-wa-rapido"), err = $("#wa-rapido-err");
    if (!dlg || !f) return;
    $("#wa-rapido-x").addEventListener("click", () => dlg.close());
    dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
    dlg.addEventListener("close", () => { const t = caixinha && caixinha.trigger; if (t && t.isConnected && t.focus) t.focus({ preventScroll: true }); });
    f.telefone.addEventListener("input", () => { f.telefone.value = mascara(f.telefone.value); });
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const nome = f.nome.value.replace(/\s+/g, " ").trim().slice(0, 60);
      const dig = soDigitos(f.telefone.value);
      [f.nome, f.telefone].forEach(i => i.removeAttribute("aria-invalid"));
      const ruim = nome.length < 2 ? f.nome : !telValido(dig) ? f.telefone : null;
      if (ruim) {
        ruim.setAttribute("aria-invalid", "true");
        err.textContent = ruim === f.nome ? "Escreva seu nome para continuarmos." : "Confira o WhatsApp com DDD (ex.: 21 9 9999-9999).";
        err.hidden = false; ruim.focus(); return;
      }
      const c = caixinha || { intencao: "whatsapp", botao: "Falar no WhatsApp" };
      const telefone = mascara(dig);
      const lead = Object.assign({
        id: (self.crypto && crypto.randomUUID) ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2),
        nome, whatsapp: telefone, intencao: c.intencao, botao: c.botao,
        fbclid: tracking.fbclid || null, referrer: tracking.referrer, pagina: location.href.slice(0, 500),
        user_agent: (navigator.userAgent || "").slice(0, 255),
      }, utmFields());
      gravarFila(lerFila().concat(lead));   // primeiro guarda no aparelho, depois envia
      enviarLead(lead);
      irWhatsapp({ funil: c.intencao, botao: c.botao, nome, telefone, mensagem: msgPronta(c.intencao, nome), destino: WA_DESTINO });
      trackEvent("form_submit", c.intencao);
      dlg.close(); f.reset();
    });
  })();
  $$(".js-tel").forEach(a => a.setAttribute("href", `tel:${CONFIG.telefoneLink}`));
  $$(".js-email").forEach(a => a.setAttribute("href", `mailto:${CONFIG.email}`));
  $$(".js-ig").forEach(a => {
    a.setAttribute("href", `https://instagram.com/${CONFIG.instagram}`);
    a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener");
  });
  $$("[data-field]").forEach(el => {
    const map = { telefone: CONFIG.telefoneExibicao, email: CONFIG.email, instagram: CONFIG.instagram };
    if (map[el.dataset.field] != null) el.textContent = map[el.dataset.field];
  });
  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 2. Cabeçalho, menu e voltar ao topo ---------- */
  const hdr = $("#topo"), nav = $("#nav"), burger = $("#burger"), totop = $("#totop");
  const navLinks = $$("a[href^='#']", nav);
  const spySections = navLinks.map(a => doc.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);

  const onScroll = () => {
    const y = window.scrollY;
    hdr.classList.toggle("solid", y > 24 || nav.classList.contains("open"));
    totop.classList.toggle("show", y > 900);
    let cur = "";
    const mid = y + window.innerHeight * 0.35;
    spySections.forEach(sec => { if (sec.offsetTop <= mid) cur = sec.id; });
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + cur));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  function closeNav() {
    if (!nav.classList.contains("open")) return;
    nav.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "Abrir menu");
    onScroll();
  }
  burger.addEventListener("click", () => {
    const open = nav.classList.toggle("open");
    burger.setAttribute("aria-expanded", String(open));
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    onScroll();
  });
  navLinks.forEach(a => a.addEventListener("click", closeNav));
  doc.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && nav.classList.contains("open")) { closeNav(); burger.focus(); }
  });
  totop.addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    const brand = $(".brand", hdr); if (brand) brand.focus({ preventScroll: true });
  });

  /* ---------- 3. Entrada ao rolar ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (!e.isIntersecting) return;
        const sibs = $$(".reveal", e.target.parentElement);
        e.target.style.transitionDelay = Math.min(sibs.indexOf(e.target), 5) * 60 + "ms";
        e.target.classList.add("in");
        io.unobserve(e.target);
      });
    }, { threshold: 0.1, rootMargin: "0px 0px -6% 0px" });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("in"));
  }

  /* ---------- 4. VSL (vídeo de apresentação) ---------- */
  const vsl = $("#vsl"), vslBtn = $("#vsl-play"), vslMsg = $("#vsl-msg");
  const vslUrl = (CONFIG.vslUrl || "").trim();
  vsl.dataset.format = ["16:9", "9:16", "4:5"].includes(CONFIG.vslFormato) ? CONFIG.vslFormato : "16:9";
  if (vslUrl) vsl.classList.add("has-video");
  else vslBtn.setAttribute("aria-label", "Apresentação em vídeo — em breve");

  function embedFor(u) {
    let m = u.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/);
    if (m) return { kind: "iframe", src: `https://www.youtube-nocookie.com/embed/${m[1]}?autoplay=1&rel=0&modestbranding=1&playsinline=1` };
    m = u.match(/vimeo\.com\/(?:video\/)?(\d+)/);
    if (m) return { kind: "iframe", src: `https://player.vimeo.com/video/${m[1]}?autoplay=1&title=0&byline=0&portrait=0` };
    if (/\.(mp4|webm)(\?|#|$)/i.test(u)) return { kind: "video", src: u };
    return { kind: "iframe", src: u };
  }
  let msgTimer = null;
  /* autoplay sem som: a capa já mostra a unidade se mexendo; toque liga o som do início */
  const semAuto = matchMedia("(prefers-reduced-motion: reduce)").matches || (navigator.connection && navigator.connection.saveData);
  if (vslUrl && embedFor(vslUrl).kind === "video" && !semAuto) {
    const v = doc.createElement("video");
    v.src = vslUrl; v.muted = true; v.autoplay = true; v.playsInline = true; v.loop = true; v.preload = "auto";
    v.setAttribute("muted", ""); v.setAttribute("playsinline", "");
    const som = doc.createElement("button");
    som.type = "button"; som.className = "vsl-som"; som.textContent = "🔊 Toque para ouvir";
    const ligar = () => {
      v.muted = false; v.loop = false; v.currentTime = 0; v.controls = true; v.play();
      som.remove(); trackEvent("vsl_play");
    };
    som.addEventListener("click", ligar);
    v.addEventListener("click", () => { if (v.muted) ligar(); });
    v.addEventListener("playing", () => {
      if (vsl.classList.contains("is-playing")) return;
      vsl.classList.add("is-playing"); vslBtn.hidden = true; vsl.appendChild(som);
    }, { once: true });
    vsl.appendChild(v);
    const p = v.play(); if (p && p.catch) p.catch(() => v.remove());   /* navegador bloqueou: fica a capa com play */
    vslBtn.addEventListener("click", () => { if (vsl.contains(v)) { ligar(); } }, { capture: true });
  }
  vslBtn.addEventListener("click", () => {
    if (vsl.classList.contains("is-playing")) return;
    if (vslUrl) {
      const e = embedFor(vslUrl);
      let el;
      if (e.kind === "video") {
        el = doc.createElement("video");
        el.src = e.src; el.controls = true; el.autoplay = true; el.playsInline = true;
      } else {
        el = doc.createElement("iframe");
        el.src = e.src; el.title = "Apresentação Acolhimento Brasil";
        el.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen"; el.allowFullscreen = true;
      }
      vsl.appendChild(el);
      vsl.classList.add("is-playing");
      vslBtn.hidden = true;
      trackEvent("vsl_play");
      el.focus();
      return;
    }
    vslMsg.textContent = "O vídeo está sendo finalizado. Enquanto isso, escolha abaixo como prefere começar ↓";
    vslMsg.classList.add("show");
    $$("#ctas-top .cta").forEach(b => { b.classList.remove("pulse"); void b.offsetWidth; b.classList.add("pulse"); });
    clearTimeout(msgTimer);
    msgTimer = setTimeout(() => vslMsg.classList.remove("show"), 4500);
  });

  /* ---------- 5. Formulários dos 2 funis (diálogo) ---------- */
  const dlg = $("#funil");
  const fTabs = $$(".fs-tab", dlg), forms = $$(".funnel-form", dlg);
  const fSwitch = $(".form-switch", dlg), fTitle = $("#funil-title");
  const ok = $("#funil-ok"), okLink = $("#funil-ok-link");
  const titles = { internar: "Vamos ajudar agora", duvidas: "Tire suas dúvidas, sem compromisso" };
  let lastTrigger = null, current = "internar";

  function selectFunnel(name, track) {
    current = name;
    fTabs.forEach(t => {
      const on = t.dataset.funnel === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
    });
    forms.forEach(f => { const on = f.dataset.funnel === name; f.hidden = !on; f.classList.toggle("is-active", on); });
    fTitle.textContent = titles[name];
    if (track) trackEvent("funnel_click", name);
  }
  function openFunnel(name, trigger) {
    lastTrigger = trigger || doc.activeElement;
    ok.hidden = true; fSwitch.hidden = false;
    forms.forEach(f => { const er = $(".f-err", f); er.hidden = true; });
    selectFunnel(name, true);
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");
    doc.body.style.overflow = "hidden";
    mbarSync();
    const first = $(`#form-${name} input[name="nome"]`);
    if (first && window.matchMedia("(pointer: fine)").matches) first.focus();
  }
  function closeFunnel() { if (dlg.open) dlg.close(); }
  dlg.addEventListener("close", () => {
    doc.body.style.overflow = "";
    mbarSync();
    if (lastTrigger && lastTrigger.isConnected && lastTrigger.focus) lastTrigger.focus();
  });
  $("#funil-x").addEventListener("click", closeFunnel);
  $("#funil-ok-close").addEventListener("click", closeFunnel);
  dlg.addEventListener("click", (e) => { if (e.target === dlg) closeFunnel(); });
  fTabs.forEach(t => t.addEventListener("click", () => selectFunnel(t.dataset.funnel, true)));
  fSwitch.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = fTabs.findIndex(t => t.dataset.funnel === current);
    const next = fTabs[(i + (e.key === "ArrowRight" ? 1 : -1) + fTabs.length) % fTabs.length];
    selectFunnel(next.dataset.funnel, true); next.focus();
  });
  // "Quero internar" e "Quero tirar dúvidas": abrem a caixinha de nome + WhatsApp (nada de evento no clique)
  $$("[data-open-funnel]").forEach(b => b.addEventListener("click", () => {
    const funil = b.dataset.openFunnel === "internar" ? "internar" : "duvidas";
    abrirCaixinha(funil, (b.textContent || "").replace(/\s+/g, " ").trim().slice(0, 80), b);
  }));

  forms.forEach(form => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = form.elements, err = $(".f-err", form);
      const nome = (f.nome.value || "").trim();
      const tel  = (f.telefone.value || "").trim();
      const msg  = ((f.mensagem && f.mensagem.value) || "").trim();
      [f.nome, f.telefone].forEach(i => i.removeAttribute("aria-invalid"));
      if (!nome || tel.replace(/\D/g, "").length < 10) {
        const bad = !nome ? f.nome : f.telefone;
        bad.setAttribute("aria-invalid", "true");
        err.textContent = !nome ? "Escreva seu nome para continuarmos." : "Confira o WhatsApp com DDD (ex.: 21 9 9999-9999).";
        err.hidden = false;
        bad.focus();
        return;
      }
      err.hidden = true;
      const funnel = form.dataset.funnel;
      let texto;
      if (funnel === "internar") {
        texto =
          `🔴 [INTERNAÇÃO IMEDIATA] — Acolhimento Brasil\n\n` +
          `• Nome: ${nome}\n` +
          `• WhatsApp: ${tel}\n` +
          `• Quem precisa: ${f.quem.value}\n` +
          `• Aceita tratamento: ${f.aceita.value}\n` +
          `• O que usa: ${f.substancia.value}\n` +
          (msg ? `• Mensagem: ${msg}\n` : "");
      } else {
        texto =
          `💬 [QUERO ENTENDER MELHOR] — Acolhimento Brasil\n\n` +
          `• Nome: ${nome}\n` +
          `• WhatsApp: ${tel}\n` +
          `• Principal dúvida: ${f.duvida.value}\n` +
          (msg ? `• Mensagem: ${msg}\n` : "");
      }
      // grava o lead no painel (com a campanha de origem) ANTES de abrir o WhatsApp
      const campos = funnel === "internar"
        ? { quem: f.quem.value, aceita: f.aceita.value, substancia: f.substancia.value }
        : { duvida: f.duvida.value };
      sbInsert("leads", Object.assign({
        funnel, nome, telefone: tel, mensagem: msg || null, campos,
        referrer: tracking.referrer, landing_path: tracking.landing_path,
        session_id: tracking.session_id, user_agent: (navigator.userAgent || "").slice(0, 255),
      }, utmFields()), { keepalive: true });
      trackEvent("form_submit", funnel);

      // confirmação dentro do diálogo (o link final vem do rodízio do painel)
      irWhatsapp({ botao: funnel === "internar" ? "Quero internar agora" : "Quero tirar dúvidas", funil: funnel, nome, telefone: tel, mensagem: texto },
        (href) => { okLink.setAttribute("href", href); okLink.setAttribute("target", "_blank"); okLink.setAttribute("rel", "noopener"); });
      forms.forEach(x => { x.hidden = true; }); fSwitch.hidden = true; ok.hidden = false;
      fTitle.textContent = "Recebemos o seu contato";
      form.reset();
      $("#funil-ok-close").focus();
    });
  });

  /* ---------- 6. Barra fixa (celular) ---------- */
  const mbar = $("#mbar"), topCtas = $("#ctas-top"), finalCtas = $("#ctas-final");
  let topVisible = true, finalVisible = false;
  function mbarSync() {
    const show = !topVisible && !finalVisible && !dlg.open;
    mbar.classList.toggle("show", show);
    mbar.setAttribute("aria-hidden", String(!show));
    $$("button", mbar).forEach(b => { b.tabIndex = show ? 0 : -1; });
  }
  if ("IntersectionObserver" in window) {
    const mio = new IntersectionObserver((entries) => {
      entries.forEach(e => {
        if (e.target === topCtas) topVisible = e.isIntersecting;
        if (e.target === finalCtas) finalVisible = e.isIntersecting;
      });
      mbarSync();
    });
    mio.observe(topCtas); mio.observe(finalCtas);
  }

  /* ---------- 7. Galeria: abas + foto ampliada ---------- */
  const gTabs = $$(".tabs [role='tab']");
  function activateGal(tab) {
    gTabs.forEach(t => {
      const on = t === tab;
      t.setAttribute("aria-selected", String(on));
      t.tabIndex = on ? 0 : -1;
      const panel = doc.getElementById(t.getAttribute("aria-controls"));
      if (panel) panel.hidden = !on;
    });
  }
  gTabs.forEach(t => t.addEventListener("click", () => activateGal(t)));
  const tabsBar = $(".tabs") || document.createElement("div");
  if (tabsBar) tabsBar.addEventListener("keydown", (e) => {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    e.preventDefault();
    const i = gTabs.findIndex(t => t.getAttribute("aria-selected") === "true");
    const next = gTabs[(i + (e.key === "ArrowRight" ? 1 : -1) + gTabs.length) % gTabs.length];
    activateGal(next); next.focus();
  });

  const lb = $("#lb"), lbImg = $("#lb-img"), lbCap = $("#lb-cap");
  let lbSet = [], lbIdx = 0, lbReturn = null;
  const bigSrc = (img) => (img.getAttribute("src") || "").replace(/-640\.jpg$/, ".jpg");
  function lbRender() {
    const fig = lbSet[lbIdx], img = $("img", fig), cap = $("figcaption", fig);
    lbImg.src = bigSrc(img); lbImg.alt = img.alt;
    lbCap.textContent = cap ? cap.textContent : img.alt;
  }
  function lbOpen(set, i, from) {
    lbSet = set; lbIdx = i; lbReturn = from;
    lbRender(); lb.hidden = false; doc.body.style.overflow = "hidden";
    $(".lb-x", lb).focus();
  }
  function lbClose() {
    lb.hidden = true; doc.body.style.overflow = "";
    if (lbReturn) lbReturn.focus();
  }
  const lbStep = (d) => { lbIdx = (lbIdx + d + lbSet.length) % lbSet.length; lbRender(); };
  $$(".gal, .bento").forEach(group => {
    const figs = $$("figure", group);
    figs.forEach((fig, i) => {
      const img = $("img", fig), cap = $("figcaption", fig);
      fig.tabIndex = 0;
      fig.setAttribute("role", "button");
      fig.setAttribute("aria-label", "Ampliar foto: " + (cap ? cap.textContent : img.alt));
      const open = () => lbOpen(figs, i, fig);
      fig.addEventListener("click", open);
      fig.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
  });
  $(".lb-x", lb).addEventListener("click", lbClose);
  $(".lb-prev", lb).addEventListener("click", () => lbStep(-1));
  $(".lb-next", lb).addEventListener("click", () => lbStep(1));
  lb.addEventListener("click", (e) => { if (e.target === lb) lbClose(); });
  doc.addEventListener("keydown", (e) => {
    if (lb.hidden) return;
    if (e.key === "Escape") lbClose();
    else if (e.key === "ArrowRight") lbStep(1);
    else if (e.key === "ArrowLeft") lbStep(-1);
    else if (e.key === "Tab") {
      const els = $$("button", lb), i = els.indexOf(doc.activeElement);
      e.preventDefault();
      els[(i + (e.shiftKey ? -1 : 1) + els.length) % els.length].focus();
    }
  });

  /* ---------- 8. Vídeo do forno: toca só quando aparece ---------- */
  const fv = $("#food-video");
  if (fv) {
    if (reduceMotion || !("IntersectionObserver" in window)) {
      fv.controls = true;
    } else {
      new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) fv.play().catch(() => { fv.controls = true; }); else fv.pause(); });
      }, { threshold: 0.35 }).observe(fv);
    }
  }

  /* ---------- 9. Dúvidas: abre uma por vez ---------- */
  const faq = $$(".faq details");
  faq.forEach(d => d.addEventListener("toggle", () => {
    if (d.open) faq.forEach(o => { if (o !== d) o.open = false; });
  }));
})();

/* ---------- Setinha "role para baixo": some depois que a pessoa começa a rolar ---------- */
(function () {
  const hint = document.querySelector(".scroll-hint");
  if (!hint) return;
  const upd = () => hint.classList.toggle("is-gone", window.scrollY > 120);
  window.addEventListener("scroll", upd, { passive: true });
  upd();
})();
