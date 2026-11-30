/* =========================================================
   ACOLHIMENTO BRASIL — interações do site
   ========================================================= */

/* ▼▼▼ TROQUE AQUI PELOS DADOS REAIS ▼▼▼
   Depois de editar este bloco, TODO o site (botões de WhatsApp,
   telefone, e-mail, Instagram, cidade) é atualizado de uma vez. */
const CONFIG = {
  whatsapp:        "5500000000000",        // só números: 55 + DDD + número. Ex.: 5511999999999
  telefoneExibicao:"(00) 0 0000-0000",     // como o telefone aparece na tela
  telefoneLink:    "+5500000000000",       // para o botão "ligar": +55 + DDD + número
  email:           "contato@acolhimentobrasil.com.br",
  instagram:       "acolhimentobrasil",    // sem o @
  nomeLocal:       "Sítio Pé na Jaca",
  enderecoCompleto:"Av. Piranemas, 460 — Jardim Cidade / Parque Estoril",
  cidadeUF:        "Nova Iguaçu - RJ",
  // MAPA: deixe em branco para usar a cidade acima. Para apontar certinho,
  // coloque o endereço (ou cidade) aqui. Ex.: "Av. Exemplo, 1000 - Bairro, Cidade - UF"
  mapaQuery:       "Av. Piranemas 460, Parque Estoril, Nova Iguaçu - RJ",
  // (opcional) Para precisão total: no Google Maps clique em Compartilhar >
  // "Incorporar um mapa", copie só o endereço de dentro de src="..." e cole aqui.
  mapaEmbedUrl:    "",

  // ===== RASTREAMENTO / PAINEL (SaaS) — preencha quando criar o Supabase =====
  // Cole aqui o "Project URL" e a "anon key" do seu projeto Supabase.
  // Enquanto estiverem vazios, o site funciona normal (sem salvar nada).
  SUPABASE_URL:      "",
  SUPABASE_ANON_KEY: "",
  // (opcional) ID do Pixel do Meta. Vazio = não carrega o pixel.
  metaPixelId:       "",
};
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
    try { window.fbq("init", CONFIG.metaPixelId); window.fbq("track", "PageView"); } catch (e) {}
  }
  const metaLead = () => { try { if (window.fbq) window.fbq("track", "Lead"); } catch (e) {} };

  trackEvent("pageview");

  /* ---------- 1. Preenche contatos a partir do CONFIG ---------- */
  const waMsgDefault = "Olá! Gostaria de informações sobre o tratamento na Acolhimento Brasil.";
  const waHref = (msg) => `https://wa.me/${CONFIG.whatsapp}?text=${encodeURIComponent(msg || waMsgDefault)}`;

  $$(".js-wa").forEach(a => {
    a.setAttribute("href", waHref(a.dataset.waMsg));
    a.setAttribute("target", "_blank");
    a.setAttribute("rel", "noopener");
  });
  $$(".js-tel").forEach(a => a.setAttribute("href", `tel:${CONFIG.telefoneLink}`));
  $$(".js-email").forEach(a => a.setAttribute("href", `mailto:${CONFIG.email}`));
  $$(".js-ig").forEach(a => {
    a.setAttribute("href", `https://instagram.com/${CONFIG.instagram}`);
    a.setAttribute("target", "_blank"); a.setAttribute("rel", "noopener");
  });
  $$("[data-field]").forEach(el => {
    const map = { telefone: CONFIG.telefoneExibicao, email: CONFIG.email, instagram: CONFIG.instagram, cidade: CONFIG.cidadeUF, local: CONFIG.nomeLocal, endereco: CONFIG.enderecoCompleto };
    if (map[el.dataset.field] != null) el.textContent = map[el.dataset.field];
  });

  const yearEl = $("#year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  /* ---------- 2. Cabeçalho: sombra ao rolar + scrollspy ---------- */
  const header = $(".site-header");
  const navLinks = $$(".main-nav a");
  const sections = navLinks.map(a => doc.getElementById(a.getAttribute("href").slice(1))).filter(Boolean);

  const onScroll = () => {
    const y = window.scrollY;
    header.classList.toggle("scrolled", y > 20);
    $("#to-top").classList.toggle("show", y > 600);
    let current = "";
    const mid = y + window.innerHeight * 0.35;
    sections.forEach(sec => { if (sec.offsetTop <= mid) current = sec.id; });
    navLinks.forEach(a => a.classList.toggle("active", a.getAttribute("href") === "#" + current));
  };
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  /* ---------- 3. Menu mobile ---------- */
  const toggle = $("#nav-toggle");
  const nav = $("#main-nav");
  if (toggle && nav) {
    const closeNav = () => { nav.classList.remove("open"); toggle.setAttribute("aria-expanded", "false"); };
    toggle.addEventListener("click", () => {
      const open = nav.classList.toggle("open");
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
    });
    nav.querySelectorAll("a").forEach(a => a.addEventListener("click", closeNav));
  }

  /* ---------- 4. Reveal ao rolar ---------- */
  const reveals = $$(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => {
        if (e.isIntersecting) {
          const sibs = $$(".reveal", e.target.parentElement);
          const i = sibs.indexOf(e.target);
          e.target.style.transitionDelay = Math.min(i, 6) * 70 + "ms";
          e.target.classList.add("in");
          obs.unobserve(e.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(el => io.observe(el));
  } else {
    reveals.forEach(el => el.classList.add("in"));
  }

  /* ---------- 5. Contadores ---------- */
  const counters = $$(".stat-num[data-count]");
  const animateCount = (el) => {
    const target = parseFloat(el.dataset.count);
    const suffix = el.dataset.suffix || "";
    const dur = 1500; const t0 = performance.now();
    const step = (t) => {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased).toLocaleString("pt-BR") + suffix;
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };
  if ("IntersectionObserver" in window && !reduceMotion && counters.length) {
    const cio = new IntersectionObserver((entries, obs) => {
      entries.forEach(e => { if (e.isIntersecting) { animateCount(e.target); obs.unobserve(e.target); } });
    }, { threshold: 0.5 });
    counters.forEach(c => cio.observe(c));
  } else {
    counters.forEach(c => c.textContent = parseFloat(c.dataset.count).toLocaleString("pt-BR") + (c.dataset.suffix || ""));
  }

  /* ---------- 6. Tilt 3D nos cards + parallax da cena do hero ---------- */
  if (!reduceMotion && window.matchMedia("(hover:hover)").matches) {
    $$(".card.tilt").forEach(card => {
      let raf = null;
      card.addEventListener("mousemove", (ev) => {
        const r = card.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width - 0.5;
        const py = (ev.clientY - r.top) / r.height - 0.5;
        if (raf) cancelAnimationFrame(raf);
        raf = requestAnimationFrame(() => {
          card.style.transform = `perspective(900px) rotateX(${-py * 7}deg) rotateY(${px * 9}deg) translateY(-6px)`;
        });
      });
      card.addEventListener("mouseleave", () => { card.style.transform = ""; });
    });

    const scene = $(".tilt-scene");
    const visual = $(".hero-visual");
    if (scene && visual) {
      let raf2 = null;
      visual.addEventListener("mousemove", (ev) => {
        const r = visual.getBoundingClientRect();
        const px = (ev.clientX - r.left) / r.width - 0.5;
        const py = (ev.clientY - r.top) / r.height - 0.5;
        if (raf2) cancelAnimationFrame(raf2);
        raf2 = requestAnimationFrame(() => {
          scene.style.transform = `rotateX(${-py * 8}deg) rotateY(${px * 10}deg)`;
        });
      });
      visual.addEventListener("mouseleave", () => { scene.style.transform = ""; });
    }
  }

  /* ---------- 7. Galeria + Lightbox ---------- */
  const items = $$("#gallery .g-item");
  const lb = $("#lightbox");
  if (items.length && lb) {
    const lbImg = $("#lb-img"), lbCap = $("#lb-cap");
    const data = items.map(it => ({ src: it.dataset.src || it.querySelector("img").src, cap: it.dataset.cap || "" }));
    let idx = 0;
    // ícone de lupa em cada item
    items.forEach((it, i) => {
      const plus = doc.createElement("span");
      plus.className = "plus";
      plus.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><path fill="#0b4a63" d="M15.5 14h-.8l-.3-.3a6.5 6.5 0 1 0-.7.7l.3.3v.8l5 5 1.5-1.5-5-5zm-6 0a4.5 4.5 0 1 1 0-9 4.5 4.5 0 0 1 0 9z"/></svg>';
      it.appendChild(plus);
      it.setAttribute("role", "button");
      it.setAttribute("tabindex", "0");
      it.setAttribute("aria-label", "Ampliar: " + (it.dataset.cap || ""));
      const open = () => show(i);
      it.addEventListener("click", open);
      it.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    });
    const render = () => { lbImg.src = data[idx].src; lbImg.alt = data[idx].cap; lbCap.textContent = data[idx].cap; };
    const show = (i) => { idx = (i + data.length) % data.length; render(); lb.classList.add("open"); lb.setAttribute("aria-hidden", "false"); doc.body.style.overflow = "hidden"; };
    const hide = () => { lb.classList.remove("open"); lb.setAttribute("aria-hidden", "true"); doc.body.style.overflow = ""; };
    const next = () => show(idx + 1);
    const prev = () => show(idx - 1);
    $(".lb-close", lb).addEventListener("click", hide);
    $(".lb-next", lb).addEventListener("click", next);
    $(".lb-prev", lb).addEventListener("click", prev);
    lb.addEventListener("click", (e) => { if (e.target === lb) hide(); });
    doc.addEventListener("keydown", (e) => {
      if (!lb.classList.contains("open")) return;
      if (e.key === "Escape") hide();
      else if (e.key === "ArrowRight") next();
      else if (e.key === "ArrowLeft") prev();
    });
  }

  /* ---------- 8. FAQ (acordeão exclusivo) ---------- */
  const faqItems = $$(".faq-item");
  faqItems.forEach(d => d.addEventListener("toggle", () => {
    if (d.open) faqItems.forEach(o => { if (o !== d) o.open = false; });
  }));

  /* ---------- 9. Funis de contato (abas + envio → WhatsApp) ---------- */
  const funnelForms = $$(".funnel-form");
  const funnelTabs = $$(".fs-tab");
  const selectFunnel = (name) => {
    funnelTabs.forEach(t => {
      const on = t.dataset.funnel === name;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    funnelForms.forEach(fm => {
      const on = fm.dataset.funnel === name;
      fm.hidden = !on;
      fm.classList.toggle("is-active", on);
    });
    trackEvent("funnel_click", name);
  };
  funnelTabs.forEach(t => t.addEventListener("click", () => selectFunnel(t.dataset.funnel)));
  // botões do topo (hero) abrem o funil correspondente
  $$("[data-goto-funnel]").forEach(a => a.addEventListener("click", () => selectFunnel(a.dataset.gotoFunnel)));

  funnelForms.forEach(form => {
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const f = form.elements;
      const nome = (f.nome.value || "").trim();
      const tel  = (f.telefone.value || "").trim();
      const msg  = ((f.mensagem && f.mensagem.value) || "").trim();
      if (!nome || !tel) { (!nome ? f.nome : f.telefone).focus(); return; }
      let texto;
      if (form.dataset.funnel === "internar") {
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
      const campos = form.dataset.funnel === "internar"
        ? { quem: f.quem.value, aceita: f.aceita.value, substancia: f.substancia.value }
        : { duvida: f.duvida.value };
      sbInsert("leads", Object.assign({
        funnel: form.dataset.funnel, nome, telefone: tel, mensagem: msg || null, campos,
        referrer: tracking.referrer, landing_path: tracking.landing_path,
        session_id: tracking.session_id, user_agent: (navigator.userAgent || "").slice(0, 255),
      }, utmFields()), { keepalive: true });
      trackEvent("form_submit", form.dataset.funnel);
      metaLead();

      window.open(waHref(texto), "_blank", "noopener");
    });
  });

  /* ---------- 10. Voltar ao topo ---------- */
  const toTop = $("#to-top");
  if (toTop) toTop.addEventListener("click", () => window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" }));

  /* ---------- 11. Partículas suaves no hero ---------- */
  const canvas = $("#particles");
  if (canvas && !reduceMotion && window.innerWidth > 640) {
    const ctx = canvas.getContext("2d");
    let w, h, parts, raf;
    const DPR = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const host = canvas.parentElement;
      w = host.offsetWidth; h = host.offsetHeight;
      canvas.width = w * DPR; canvas.height = h * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      const count = Math.min(46, Math.floor(w / 26));
      parts = Array.from({ length: count }, () => ({
        x: Math.random() * w, y: Math.random() * h,
        r: Math.random() * 2.2 + 0.6,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -(Math.random() * 0.4 + 0.12),
        a: Math.random() * 0.5 + 0.15,
      }));
    };
    const draw = () => {
      ctx.clearRect(0, 0, w, h);
      for (const p of parts) {
        p.x += p.vx; p.y += p.vy;
        if (p.y < -10) { p.y = h + 10; p.x = Math.random() * w; }
        if (p.x < -10) p.x = w + 10; if (p.x > w + 10) p.x = -10;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(14,165,165,${p.a})`;
        ctx.fill();
      }
      raf = requestAnimationFrame(draw);
    };
    resize(); draw();
    window.addEventListener("resize", resize);
    doc.addEventListener("visibilitychange", () => {
      if (doc.hidden) cancelAnimationFrame(raf);
      else raf = requestAnimationFrame(draw);
    });
  }

  /* ---------- 12. Mapa de localização (Google Maps, sem API key) ---------- */
  const mapFrame = $("[data-map]");
  if (mapFrame) {
    const rawQ = (CONFIG.mapaQuery || "").trim() || (CONFIG.cidadeUF || "").trim();
    const isPlaceholder = !rawQ || /sua cidade/i.test(rawQ);
    const q = isPlaceholder ? "Brasil" : rawQ;                 // enquanto não há endereço real, mostra o Brasil (mapa limpo)
    const embed = (CONFIG.mapaEmbedUrl || "").trim()
      || `https://maps.google.com/maps?q=${encodeURIComponent(q)}&z=${isPlaceholder ? 4 : 14}&hl=pt-BR&output=embed`;
    mapFrame.src = embed;
    const dir = $(".js-map-dir");
    if (dir) dir.setAttribute("href", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`);
  }
})();
