/* =========================================================
   PAINEL ACOLHIMENTO BRASIL — lógica
   Modo DEMO (sem Supabase) usa dados de exemplo e dispensa login.
   Modo REAL (com Supabase) exige login e lê os dados do banco.
   ========================================================= */
(function () {
  "use strict";
  const C = window.PAINEL_CONFIG || {};
  const SB_ON = !!(C.SUPABASE_URL && C.SUPABASE_ANON_KEY);
  const $ = (s) => document.querySelector(s);
  const DAY = 86400000;

  const fmtInt = (n) => Math.round(n || 0).toLocaleString("pt-BR");
  const fmtBRL = (n) => (n || 0).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  const fmtPct = (n) => (isFinite(n) ? (Math.round(n * 10) / 10).toLocaleString("pt-BR") : "0") + "%";
  const sum = (a) => a.reduce((x, y) => x + y, 0);
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  const state = { days: 30, session: null, data: null };

  /* ---------------- AUTH (modo real) ---------------- */
  const SKEY = "ab_painel_session";
  const saveSession = (s) => { try { localStorage.setItem(SKEY, JSON.stringify(s)); } catch (e) {} state.session = s; };
  const loadStored = () => { try { return JSON.parse(localStorage.getItem(SKEY) || "null"); } catch (e) { return null; } };
  const clearSession = () => { try { localStorage.removeItem(SKEY); } catch (e) {} state.session = null; };
  const sessionValid = (s) => !!(s && s.access_token && s.expires_at && s.expires_at * 1000 > Date.now() + 30000);

  async function signIn(email, password) {
    const r = await fetch(`${C.SUPABASE_URL}/auth/v1/token?grant_type=password`, {
      method: "POST", headers: { apikey: C.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j.error_description || j.msg || j.error || "E-mail ou senha incorretos");
    saveSession(j); return j;
  }
  async function refreshSession(s) {
    try {
      const r = await fetch(`${C.SUPABASE_URL}/auth/v1/token?grant_type=refresh_token`, {
        method: "POST", headers: { apikey: C.SUPABASE_ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ refresh_token: s.refresh_token }),
      });
      if (!r.ok) return null; const j = await r.json(); saveSession(j); return j;
    } catch (e) { return null; }
  }
  async function ensureSession() {
    let s = loadStored();
    if (sessionValid(s)) { state.session = s; return s; }
    if (s && s.refresh_token) { const n = await refreshSession(s); if (sessionValid(n)) return n; }
    clearSession(); return null;
  }
  const userEmail = () => { try { return state.session.user.email; } catch (e) { return ""; } };

  /* ---------------- SUPABASE REST ---------------- */
  async function sbSelect(path) {
    const token = state.session ? state.session.access_token : C.SUPABASE_ANON_KEY;
    const r = await fetch(`${C.SUPABASE_URL}/rest/v1/${path}`, { headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + token } });
    if (!r.ok) throw new Error("load " + r.status);
    return r.json();
  }
  async function sbInsert(table, row) {
    const token = state.session ? state.session.access_token : C.SUPABASE_ANON_KEY;
    const r = await fetch(`${C.SUPABASE_URL}/rest/v1/${table}`, {
      method: "POST", headers: { apikey: C.SUPABASE_ANON_KEY, Authorization: "Bearer " + token, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify(row),
    });
    if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || ("Erro " + r.status)); }
  }
  const isoBack = (days) => new Date(Date.now() - (days > 0 ? days * 2 : 3650) * DAY).toISOString();
  async function loadReal(days) {
    const since = isoBack(days);
    const [leads, events, spend] = await Promise.all([
      sbSelect(`leads?select=id,created_at,funnel,nome,telefone,utm_campaign,campos&created_at=gte.${since}&order=created_at.desc`),
      sbSelect(`events?select=type,funnel,utm_campaign,created_at&created_at=gte.${since}`),
      sbSelect(`ad_spend?select=dia,campaign,spend&dia=gte.${since.slice(0, 10)}`).catch(() => []),
    ]);
    return { leads, events, spend };
  }

  /* ---------------- DADOS DE EXEMPLO (demo) ---------------- */
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function demoData() {
    const rng = mulberry32(7);
    const camps = [
      { c: "internacao-urgente", bias: "internar", w: 0.40, cpl: 1 },
      { c: "duvidas-familia", bias: "duvidas", w: 0.30, cpl: 1 },
      { c: "remarketing-video", bias: null, w: 0.18, cpl: 1 },
      { c: null, bias: null, w: 0.12, cpl: 0 },
    ];
    const pick = () => { let x = rng(), a = 0; for (const k of camps) { a += k.w; if (x <= a) return k; } return camps[camps.length - 1]; };
    const nomes = ["Maria S.", "João P.", "Ana L.", "Carlos M.", "Fernanda R.", "Pedro A.", "Juliana C.", "Roberto F.", "Camila D.", "Lucas B.", "Patrícia G.", "Marcos V."];
    const leads = [], events = [], spend = [];
    const now = Date.now();
    for (let d = 89; d >= 0; d--) {
      const start = now - d * DAY, dow = new Date(start).getDay(), we = (dow === 0 || dow === 6) ? 0.6 : 1;
      const visits = Math.max(5, Math.round((13 + (89 - d) * 0.22) * we * (0.7 + rng() * 0.7)));
      for (let v = 0; v < visits; v++) {
        const k = pick(), when = new Date(start + rng() * DAY).toISOString();
        events.push({ type: "pageview", funnel: null, utm_campaign: k.c, created_at: when });
        if (rng() < 0.33) events.push({ type: "funnel_click", funnel: k.bias || (rng() < 0.5 ? "internar" : "duvidas"), utm_campaign: k.c, created_at: when });
        if (rng() < 0.092) {
          const funnel = k.bias || (rng() < 0.55 ? "internar" : "duvidas");
          leads.push({ id: "demo-" + leads.length, created_at: new Date(start + rng() * DAY).toISOString(), funnel, nome: nomes[(rng() * nomes.length) | 0], telefone: "(11) 9" + (4000 + (rng() * 5000 | 0)) + "-" + (1000 + (rng() * 8999 | 0)), utm_campaign: k.c, campos: {} });
        }
      }
      camps.forEach(k => { if (k.cpl) spend.push({ dia: new Date(start).toISOString().slice(0, 10), campaign: k.c, spend: Math.round((9 + rng() * 20) * we * 100) / 100 }); });
    }
    return { leads, events, spend };
  }

  /* ---------------- CÁLCULO ---------------- */
  function compute(data, days) {
    const now = Date.now();
    const curFrom = days > 0 ? now - days * DAY : 0;
    const prevFrom = days > 0 ? now - 2 * days * DAY : 0;
    const inCur = (iso) => { const t = +new Date(iso); return t >= curFrom && t <= now; };
    const inPrev = (iso) => { const t = +new Date(iso); return days > 0 && t >= prevFrom && t < curFrom; };
    const spDate = (s) => s.dia + "T12:00:00Z";

    const curLeads = data.leads.filter(l => inCur(l.created_at));
    const prevLeads = data.leads.filter(l => inPrev(l.created_at));
    const pv = data.events.filter(e => e.type === "pageview");
    const curVisits = pv.filter(e => inCur(e.created_at)).length;
    const prevVisits = pv.filter(e => inPrev(e.created_at)).length;
    const curSpend = sum(data.spend.filter(s => inCur(spDate(s))).map(s => +s.spend || 0));

    const internar = curLeads.filter(l => l.funnel === "internar").length;
    const duvidas = curLeads.filter(l => l.funnel === "duvidas").length;
    const taxa = curVisits ? curLeads.length / curVisits * 100 : 0;
    const prevTaxa = prevVisits ? prevLeads.length / prevVisits * 100 : 0;
    const cpl = (curSpend > 0 && curLeads.length) ? curSpend / curLeads.length : null;

    // série por dia
    const nDays = days > 0 ? days : Math.min(90, Math.ceil((now - Math.min(...pv.map(e => +new Date(e.created_at)), now)) / DAY) + 1);
    const key = (t) => new Date(t).toISOString().slice(0, 10);
    const mapL = {}, mapV = {};
    curLeads.forEach(l => { const k = key(l.created_at); mapL[k] = (mapL[k] || 0) + 1; });
    pv.filter(e => inCur(e.created_at)).forEach(e => { const k = key(e.created_at); mapV[k] = (mapV[k] || 0) + 1; });
    const series = [];
    for (let i = nDays - 1; i >= 0; i--) { const k = key(now - i * DAY); series.push({ k, leads: mapL[k] || 0, visits: mapV[k] || 0 }); }

    // ranking por campanha
    const byC = {};
    curLeads.forEach(l => { const c = l.utm_campaign || "Direto / orgânico"; byC[c] = (byC[c] || 0) + 1; });
    const spByC = {};
    data.spend.filter(s => inCur(spDate(s))).forEach(s => { const c = s.campaign || "Direto / orgânico"; spByC[c] = (spByC[c] || 0) + (+s.spend || 0); });
    const rank = Object.keys(byC).map(c => ({ c, leads: byC[c], spend: spByC[c] || 0, cpl: (spByC[c] && byC[c]) ? spByC[c] / byC[c] : null }))
      .sort((a, b) => b.leads - a.leads).slice(0, 6);

    const recent = curLeads.slice().sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)).slice(0, 12);
    return { curVisits, prevVisits, curLeads, internar, duvidas, taxa, prevTaxa, curSpend, cpl, series, rank, recent, days };
  }

  /* ---------------- RENDER ---------------- */
  function setKPIs(m) {
    $("#kpi-visitas").textContent = fmtInt(m.curVisits);
    $("#kpi-leads").textContent = fmtInt(m.curLeads.length);
    $("#kpi-taxa").textContent = fmtPct(m.taxa);
    $("#kpi-cpl").textContent = m.cpl != null ? fmtBRL(m.cpl) : "—";
    setDelta("#kpi-visitas-d", m.curVisits, m.prevVisits);
    setDelta("#kpi-leads-d", m.curLeads.length, (window.__prevLeads || 0));
    setDelta("#kpi-taxa-d", m.taxa, m.prevTaxa);
    $("#kpi-cpl-note").textContent = m.cpl != null ? "com base no gasto lançado" : "aguardando dados do Meta";
    $("#kpi-cpl-note").className = "kpi-delta flat";
  }
  function setDelta(sel, cur, prev, invert) {
    const el = $(sel); if (!el) return;
    if (!prev) { el.textContent = "—"; el.className = "kpi-delta flat"; return; }
    const d = (cur - prev) / prev * 100, up = d >= 0, good = invert ? !up : up;
    el.textContent = (up ? "▲ " : "▼ ") + fmtPct(Math.abs(d)) + " vs. anterior";
    el.className = "kpi-delta " + (Math.abs(d) < 0.05 ? "flat" : good ? "up" : "down");
  }

  function renderFunnel(m) {
    const V = m.curVisits || 1;
    const rows = [
      { lbl: "Visitas no site", val: m.curVisits, cls: "", w: 100 },
      { lbl: "Leads gerados", val: m.curLeads.length, cls: "", w: m.curVisits ? m.curLeads.length / V * 100 : 0 },
      { lbl: "→ Preciso internar", val: m.internar, cls: "sub", w: m.curVisits ? m.internar / V * 100 : 0 },
      { lbl: "→ Quero entender", val: m.duvidas, cls: "sub2", w: m.curVisits ? m.duvidas / V * 100 : 0 },
    ];
    $("#funnel").innerHTML = rows.map(r => `
      <div class="fn-row">
        <div class="fn-top"><span>${r.lbl}</span><b>${fmtInt(r.val)}</b></div>
        <div class="fn-bar ${r.cls}" style="width:${Math.max(r.w, r.val > 0 ? 8 : 3)}%">${r.w >= 12 ? fmtPct(r.w) : ""}</div>
      </div>`).join("");
  }

  function renderDonut(m) {
    const tot = m.internar + m.duvidas;
    const R = 54, CIRC = 2 * Math.PI * R, SW = 22;
    const pInt = tot ? m.internar / tot : 0.5;
    const seg = (color, frac, offset) => `<circle cx="70" cy="70" r="${R}" fill="none" stroke="${color}" stroke-width="${SW}" stroke-dasharray="${(frac * CIRC).toFixed(1)} ${CIRC.toFixed(1)}" stroke-dashoffset="${(-offset * CIRC).toFixed(1)}" transform="rotate(-90 70 70)" stroke-linecap="butt"/>`;
    $("#donut").innerHTML = `<svg width="140" height="140" viewBox="0 0 140 140" role="img" aria-label="Leads por público">
      <circle cx="70" cy="70" r="${R}" fill="none" stroke="#eef4f6" stroke-width="${SW}"/>
      ${tot ? seg("#ff7a59", pInt, 0) + seg("#0ea5a5", 1 - pInt, pInt) : ""}
      <text x="70" y="64" text-anchor="middle" font-family="Space Grotesk,sans-serif" font-weight="700" font-size="26" fill="#0b4a63">${fmtInt(tot)}</text>
      <text x="70" y="84" text-anchor="middle" font-size="11" fill="#5a7682">leads</text>
    </svg>`;
    $("#donut-legend").innerHTML = `
      <div class="dl"><span class="sw" style="background:#ff7a59"></span><div><b>${fmtInt(m.internar)}</b> <span>Preciso internar (${fmtPct(tot ? m.internar / tot * 100 : 0)})</span></div></div>
      <div class="dl"><span class="sw" style="background:#0ea5a5"></span><div><b>${fmtInt(m.duvidas)}</b> <span>Quero entender (${fmtPct(tot ? m.duvidas / tot * 100 : 0)})</span></div></div>`;
  }

  function renderTimeseries(m) {
    const s = m.series; const W = 740, H = 230, pad = { l: 34, r: 12, t: 14, b: 26 };
    const maxV = Math.max(1, ...s.map(d => Math.max(d.visits, d.leads)));
    const x = (i) => pad.l + i * (W - pad.l - pad.r) / Math.max(1, s.length - 1);
    const y = (v) => H - pad.b - v / maxV * (H - pad.t - pad.b);
    const line = (key) => s.map((d, i) => (i ? "L" : "M") + x(i).toFixed(1) + " " + y(d[key]).toFixed(1)).join(" ");
    const area = `${line("leads")} L${x(s.length - 1).toFixed(1)} ${H - pad.b} L${x(0).toFixed(1)} ${H - pad.b} Z`;
    const grid = [0, 0.5, 1].map(f => { const gv = maxV * f, gy = y(gv); return `<line x1="${pad.l}" y1="${gy}" x2="${W - pad.r}" y2="${gy}" stroke="#eef4f6"/><text x="4" y="${gy + 4}" font-size="10" fill="#8aa1ab">${fmtInt(gv)}</text>`; }).join("");
    const step = Math.ceil(s.length / 6);
    const xlabels = s.map((d, i) => (i % step === 0 || i === s.length - 1) ? `<text x="${x(i)}" y="${H - 6}" text-anchor="middle" font-size="10" fill="#8aa1ab">${d.k.slice(8, 10)}/${d.k.slice(5, 7)}</text>` : "").join("");
    $("#timeseries").innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="100%" preserveAspectRatio="none" style="max-height:240px" role="img" aria-label="Leads e visitas por dia">
      ${grid}
      <path d="${area}" fill="rgba(14,165,165,.12)"/>
      <path d="${line("visits")}" fill="none" stroke="#bcd3db" stroke-width="2"/>
      <path d="${line("leads")}" fill="none" stroke="#0ea5a5" stroke-width="2.5"/>
      ${xlabels}
    </svg>`;
  }

  function renderRanking(m) {
    if (!m.rank.length) { $("#ranking").innerHTML = `<p class="muted small">Sem leads no período.</p>`; return; }
    const max = Math.max(...m.rank.map(r => r.leads));
    $("#ranking").innerHTML = m.rank.map(r => `
      <div class="rk">
        <div class="rk-top"><span class="rk-name">${esc(r.c)}</span><span class="rk-val">${fmtInt(r.leads)} leads${r.cpl != null ? " · " + fmtBRL(r.cpl) + "/lead" : ""}</span></div>
        <div class="rk-bar"><i style="width:${r.leads / max * 100}%"></i></div>
      </div>`).join("");
  }

  function renderLeads(m) {
    $("#leads-count").textContent = fmtInt(m.curLeads.length) + " no período";
    const rel = (iso) => { const diff = Date.now() - +new Date(iso); if (diff < 36e5) return Math.max(1, Math.round(diff / 6e4)) + " min"; if (diff < DAY) return Math.round(diff / 36e5) + "h"; return Math.round(diff / DAY) + "d"; };
    $("#leads-body").innerHTML = (m.recent.length ? m.recent : []).map(l => `
      <tr>
        <td>${rel(l.created_at)} atrás</td>
        <td>${esc(l.nome || "—")}</td>
        <td>${esc(l.telefone || "—")}</td>
        <td><span class="tag ${l.funnel}">${l.funnel === "internar" ? "Internar agora" : "Entender melhor"}</span></td>
        <td class="camp">${esc(l.utm_campaign || "Direto / orgânico")}</td>
      </tr>`).join("") || `<tr><td colspan="5" class="muted">Nenhum lead no período.</td></tr>`;
  }

  function renderAll(m) {
    window.__prevLeads = m.prevLeads ? m.prevLeads.length : 0;
    // prevLeads não vem no compute; recomputa simples:
    setKPIs(m);
    renderFunnel(m); renderDonut(m); renderTimeseries(m); renderRanking(m); renderLeads(m);
    const lbl = m.days > 0 ? `Últimos ${m.days} dias` : "Todo o período";
    $("#period-label").textContent = lbl;
  }

  /* ---------------- FLUXO ---------------- */
  const showLoading = (on) => $("#loading").classList.toggle("hide", !on);
  function showApp() {
    $("#login").hidden = true; $("#app").hidden = false;
    if (SB_ON) { $("#user").hidden = false; $("#user-email").textContent = userEmail(); $("#demo-badge").hidden = true; }
    else { $("#demo-badge").hidden = false; }
    $("#foot-mode").textContent = SB_ON ? "conectado ao Supabase" : "dados de exemplo (demonstração)";
  }
  function showLogin() { $("#app").hidden = true; $("#login").hidden = false; $("#loading").classList.add("hide"); }

  async function loadAndRender() {
    showLoading(true);
    try {
      const data = SB_ON ? await loadReal(state.days) : (state.data || (state.data = demoData()));
      // prevLeads precisa do período anterior -> computa aqui
      const now = Date.now(), d = state.days;
      const prevLeads = d > 0 ? data.leads.filter(l => { const t = +new Date(l.created_at); return t >= now - 2 * d * DAY && t < now - d * DAY; }) : [];
      const m = compute(data, state.days); m.prevLeads = prevLeads;
      renderAll(m);
    } catch (e) {
      console.error(e);
      if (SB_ON && /40[13]|load 40/.test(String(e.message))) { clearSession(); showLogin(); return; }
    }
    showLoading(false);
  }

  function bindUI() {
    $("#period").addEventListener("click", (e) => {
      const b = e.target.closest("button[data-days]"); if (!b) return;
      $("#period").querySelectorAll("button").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); state.days = +b.dataset.days; loadAndRender();
    });
    $("#refresh").addEventListener("click", loadAndRender);
    const lo = $("#logout"); if (lo) lo.addEventListener("click", () => { clearSession(); showLogin(); });

    const lf = $("#login-form");
    if (lf) lf.addEventListener("submit", async (e) => {
      e.preventDefault(); const btn = $("#login-btn"), err = $("#login-err");
      err.hidden = true; btn.disabled = true; btn.textContent = "Entrando...";
      try { await signIn(lf.email.value.trim(), lf.password.value); showApp(); await loadAndRender(); }
      catch (ex) { err.textContent = ex.message; err.hidden = false; }
      finally { btn.disabled = false; btn.textContent = "Entrar"; }
    });

    const sf = $("#spend-form");
    if (sf) sf.addEventListener("submit", async (e) => {
      e.preventDefault(); const msg = $("#spend-msg");
      const row = { dia: sf.dia.value, campaign: sf.campaign.value.trim() || null, spend: parseFloat(sf.spend.value) || 0, source: "manual" };
      if (!row.dia || !row.spend) return;
      if (!SB_ON) { msg.hidden = false; msg.style.color = "var(--muted)"; msg.textContent = "No modo real isto salva no banco e já calcula o CPL."; return; }
      try { await sbInsert("ad_spend", row); msg.hidden = false; msg.style.color = "var(--green)"; msg.textContent = "Gasto salvo ✓"; sf.reset(); loadAndRender(); }
      catch (ex) { msg.hidden = false; msg.style.color = "var(--red)"; msg.textContent = "Erro: " + ex.message; }
    });
  }

  async function boot() {
    bindUI();
    if (!SB_ON) { showApp(); await loadAndRender(); return; }
    const s = await ensureSession();
    if (s) { showApp(); await loadAndRender(); } else { showLogin(); }
  }
  boot();
})();
