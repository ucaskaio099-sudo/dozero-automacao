"""Registro de leads do site Acolhimento Brasil.

Roda dentro do mesmo container do site, atrás do Caddy (rotas /api/*).
- POST /api/site-lead          grava o lead (nome, WhatsApp, intenção, UTM, data/hora)
- GET  /api/site-leads?chave=  lista os leads (html, ou &formato=csv / &formato=json)

Onde grava: Postgres (variável DATABASE_URL). Sem DATABASE_URL (teste local),
grava em arquivo JSONL (LEADS_FILE). Aviso opcional à equipe pelo Telegram
(TELEGRAM_BOT_TOKEN + TELEGRAM_CHAT_ID). Nenhuma senha fica no código: o
repositório é público.
"""
import csv
import html
import io
import json
import os
import re
import threading
import urllib.parse
import urllib.request
from datetime import datetime, timezone, timedelta
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PORT = int(os.environ.get("API_PORT", "8081"))
DATABASE_URL = os.environ.get("DATABASE_URL", "")
LEADS_FILE = os.environ.get("LEADS_FILE", "leads-local.jsonl")
LEADS_CHAVE = os.environ.get("LEADS_CHAVE", "")
TG_TOKEN = os.environ.get("TELEGRAM_BOT_TOKEN", "")
TG_CHAT = os.environ.get("TELEGRAM_CHAT_ID", "")
BRT = timezone(timedelta(hours=-3))

CAMPOS = ["id", "criado_em", "nome", "whatsapp", "intencao", "botao",
          "utm_source", "utm_medium", "utm_campaign", "utm_content", "utm_term",
          "fbclid", "referrer", "pagina", "user_agent", "quem", "plano"]
INTENCOES = {"internar", "duvidas", "whatsapp"}
_lock = threading.Lock()


# ---------------- armazenamento ----------------
def _pg():
    import pg8000.native
    u = urllib.parse.urlparse(DATABASE_URL)
    return pg8000.native.Connection(
        user=urllib.parse.unquote(u.username or ""), password=urllib.parse.unquote(u.password or ""),
        host=u.hostname, port=u.port or 5432, database=(u.path or "/").lstrip("/"), timeout=10)


def iniciar_banco():
    if not DATABASE_URL:
        return
    c = _pg()
    try:
        c.run("""CREATE TABLE IF NOT EXISTS site_leads (
            id TEXT PRIMARY KEY,
            criado_em TIMESTAMPTZ NOT NULL DEFAULT now(),
            nome TEXT NOT NULL, whatsapp TEXT NOT NULL, intencao TEXT NOT NULL, botao TEXT,
            utm_source TEXT, utm_medium TEXT, utm_campaign TEXT, utm_content TEXT, utm_term TEXT,
            fbclid TEXT, referrer TEXT, pagina TEXT, user_agent TEXT)""")
        c.run("ALTER TABLE site_leads ADD COLUMN IF NOT EXISTS quem TEXT")
        c.run("ALTER TABLE site_leads ADD COLUMN IF NOT EXISTS plano TEXT")
    finally:
        c.close()


def salvar(lead):
    """Grava o lead. Mesmo id enviado duas vezes (reenvio) não duplica."""
    if DATABASE_URL:
        c = _pg()
        try:
            cols = [k for k in CAMPOS if k != "criado_em"]
            c.run(f"INSERT INTO site_leads ({','.join(cols)}) VALUES ({','.join(':' + k for k in cols)}) "
                  "ON CONFLICT (id) DO NOTHING RETURNING id", **{k: lead.get(k) for k in cols})
            return bool(c.row_count)
        finally:
            c.close()
    with _lock:
        if os.path.exists(LEADS_FILE):
            with open(LEADS_FILE, encoding="utf-8") as f:
                if any(json.loads(l).get("id") == lead["id"] for l in f if l.strip()):
                    return False
        with open(LEADS_FILE, "a", encoding="utf-8") as f:
            f.write(json.dumps(lead, ensure_ascii=False) + "\n")
    return True


def listar():
    if DATABASE_URL:
        c = _pg()
        try:
            rows = c.run(f"SELECT {','.join(CAMPOS)} FROM site_leads ORDER BY criado_em DESC LIMIT 5000")
        finally:
            c.close()
        out = [dict(zip(CAMPOS, r)) for r in rows]
        for r in out:
            r["criado_em"] = r["criado_em"].astimezone(BRT).strftime("%d/%m/%Y %H:%M")
        return out
    if not os.path.exists(LEADS_FILE):
        return []
    with open(LEADS_FILE, encoding="utf-8") as f:
        out = [json.loads(l) for l in f if l.strip()]
    for r in out:
        r["criado_em"] = datetime.fromisoformat(r["criado_em"]).astimezone(BRT).strftime("%d/%m/%Y %H:%M")
    return out[::-1]


# ---------------- aviso à equipe ----------------
def avisar(lead):
    if not (TG_TOKEN and TG_CHAT):
        return
    tipo = {"internar": "🔴 QUER INTERNAR AGORA", "duvidas": "💬 Quer tirar dúvidas"}.get(lead["intencao"], "WhatsApp")
    dig = re.sub(r"\D", "", lead["whatsapp"])
    texto = (f"Lead novo no site\n{tipo}\n\nNome: {lead['nome']}\nWhatsApp: {lead['whatsapp']}\n"
             f"Para quem: {lead.get('quem') or '-'}\nPlano: {lead.get('plano') or '-'}\n"
             f"Chamar: https://wa.me/55{dig}\nCampanha: {lead.get('utm_campaign') or '-'}")
    try:
        req = urllib.request.Request(
            f"https://api.telegram.org/bot{TG_TOKEN}/sendMessage",
            data=json.dumps({"chat_id": TG_CHAT, "text": texto}).encode(),
            headers={"Content-Type": "application/json"})
        urllib.request.urlopen(req, timeout=10).read()
    except Exception as e:  # aviso nunca pode derrubar o registro do lead
        print("aviso telegram falhou:", e, flush=True)


# ---------------- validação ----------------
def limpar(d):
    s = lambda k, n=200: (str(d.get(k) or "").strip()[:n] or None)
    nome = re.sub(r"\s+", " ", s("nome", 80) or "")
    dig = re.sub(r"\D", "", s("whatsapp", 30) or "")
    if dig.startswith("55") and len(dig) in (12, 13):
        dig = dig[2:]
    if len(nome) < 2:
        raise ValueError("nome")
    if len(dig) not in (10, 11) or not ("11" <= dig[:2] <= "99") or (len(dig) == 11 and dig[2] != "9"):
        raise ValueError("whatsapp")
    fmt = f"({dig[:2]}) {dig[2:-4]}-{dig[-4:]}"
    lid = re.sub(r"[^\w-]", "", s("id", 64) or "")
    if not lid:
        raise ValueError("id")
    intencao = s("intencao", 20)
    lead = {k: s(k) for k in CAMPOS}
    lead.update(id=lid, nome=nome, whatsapp=fmt, intencao=intencao if intencao in INTENCOES else "whatsapp",
                pagina=s("pagina", 500), referrer=s("referrer", 500), user_agent=s("user_agent", 255),
                criado_em=datetime.now(timezone.utc).isoformat())
    return lead


# ---------------- HTTP ----------------
class H(BaseHTTPRequestHandler):
    server_version = "leads"

    def _send(self, code, body, ctype="application/json; charset=utf-8", extra=None):
        b = body if isinstance(body, bytes) else body.encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(b)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        self.wfile.write(b)

    def do_POST(self):
        if self.path.split("?")[0] != "/api/site-lead":
            return self._send(404, '{"ok":false}')
        try:
            n = int(self.headers.get("Content-Length") or 0)
            if n > 20000:
                raise ValueError("grande")
            lead = limpar(json.loads(self.rfile.read(n) or b"{}"))
        except Exception as e:
            return self._send(400, json.dumps({"ok": False, "erro": str(e)}))
        try:
            novo = salvar(lead)
        except Exception as e:
            print("ERRO ao salvar lead:", e, json.dumps(lead, ensure_ascii=False), flush=True)
            return self._send(500, '{"ok":false}')
        print("lead salvo:", lead["id"], lead["intencao"], flush=True)
        if novo:
            threading.Thread(target=avisar, args=(lead,), daemon=True).start()
        self._send(200, json.dumps({"ok": True, "id": lead["id"]}))

    def do_GET(self):
        u = urllib.parse.urlparse(self.path)
        if u.path == "/api/saude":
            return self._send(200, '{"ok":true}')
        if u.path != "/api/site-leads":
            return self._send(404, '{"ok":false}')
        q = urllib.parse.parse_qs(u.query)
        if not LEADS_CHAVE or (q.get("chave") or [""])[0] != LEADS_CHAVE:
            return self._send(401, "Chave inválida.", "text/plain; charset=utf-8")
        rows = listar()
        fmt = (q.get("formato") or ["html"])[0]
        if fmt == "json":
            return self._send(200, json.dumps(rows, ensure_ascii=False, default=str))
        if fmt == "csv":
            buf = io.StringIO()
            w = csv.DictWriter(buf, fieldnames=CAMPOS, delimiter=";")
            w.writeheader(); w.writerows(rows)
            return self._send(200, "﻿" + buf.getvalue(), "text/csv; charset=utf-8",
                              {"Content-Disposition": 'attachment; filename="leads-site.csv"'})
        chave = html.escape(urllib.parse.quote(q["chave"][0]))
        cols = ["criado_em", "nome", "whatsapp", "intencao", "quem", "plano", "utm_campaign", "utm_content", "utm_source"]
        tit = {"criado_em": "Data/hora", "nome": "Nome", "whatsapp": "WhatsApp", "intencao": "Intenção", "quem": "Para quem", "plano": "Plano",
               "utm_campaign": "Campanha", "utm_content": "Anúncio", "utm_source": "Origem"}
        def cel(r, k):
            v = html.escape(str(r.get(k) or ""))
            if k == "whatsapp":
                v = f'<a href="https://wa.me/55{re.sub(chr(92) + "D", "", v)}" target="_blank">{v}</a>'
            if k == "intencao":
                v = {"internar": "🔴 Internar", "duvidas": "💬 Dúvidas"}.get(v, v)
            return f"<td>{v}</td>"
        linhas = "".join("<tr>" + "".join(cel(r, k) for k in cols) + "</tr>" for r in rows)
        pagina = f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex"><title>Leads do site</title>
<style>body{{font:15px system-ui,sans-serif;margin:16px;color:#123}}table{{border-collapse:collapse;width:100%}}
td,th{{border-bottom:1px solid #dde;padding:8px;text-align:left;white-space:nowrap}}th{{background:#eef5f7}}
.w{{overflow-x:auto}}a.b{{display:inline-block;margin:0 0 12px;padding:8px 14px;background:#0e7c7c;color:#fff;border-radius:8px;text-decoration:none}}</style>
<h1>Leads do site ({len(rows)})</h1><a class="b" href="?chave={chave}&formato=csv">Baixar planilha (CSV)</a>
<div class="w"><table><tr>{''.join(f'<th>{tit[k]}</th>' for k in cols)}</tr>{linhas}</table></div>"""
        self._send(200, pagina, "text/html; charset=utf-8")

    def log_message(self, *a):
        pass


if __name__ == "__main__":
    for t in range(5):
        try:
            iniciar_banco(); break
        except Exception as e:
            print("banco ainda não respondeu:", e, flush=True)
            import time; time.sleep(3)
    print(f"api de leads na porta {PORT} ({'postgres' if DATABASE_URL else LEADS_FILE})", flush=True)
    ThreadingHTTPServer(("127.0.0.1", PORT), H).serve_forever()
