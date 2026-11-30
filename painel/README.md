# Painel Acolhimento Brasil

Painel interno de métricas (só para o **dono + sócio**) para acompanhar a jornada
**Meta Ads → Site → Leads (WhatsApp)**. Não é CRM: o atendimento continua no WhatsApp.
É um app estático (HTML/CSS/JS, **sem build**) + **Supabase** (banco + login).

- **Modo demonstração:** abra `index.html` sem configurar nada → ele mostra o painel com
  **dados de exemplo** (sem login). Serve para ver o visual e o funcionamento.
- **Modo real:** ao preencher as chaves do Supabase, passa a exigir **login** e a mostrar os
  **dados reais** que o site envia.

---

## 🚀 Como ligar os dados reais (uma vez, ~10 min)

1. **Crie um projeto no Supabase** (grátis): https://supabase.com → New project. Guarde a senha do banco.
2. **Rode o schema:** no Supabase, menu **SQL Editor → New query**, cole todo o conteúdo de
   `supabase/schema.sql` e clique **Run**. Isso cria as tabelas `leads`, `events`, `ad_spend` e a segurança (RLS).
3. **Crie os 2 logins:** menu **Authentication → Users → Add user** (e-mail + senha) para você e o sócio.
   Em **Authentication → Providers → Email**, desative **"Enable sign-ups"** (ninguém mais cria conta).
4. **Pegue as chaves:** menu **Project Settings → API**. Copie o **Project URL** e a **anon public key**.
5. **Cole as chaves em dois lugares** (a anon key é pública por design, protegida pelo RLS):
   - Painel: `painel/assets/js/config.js` → `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
   - Site: `site/assets/js/main.js` → no `CONFIG`, os campos `SUPABASE_URL` e `SUPABASE_ANON_KEY`.
6. Pronto. O site passa a **gravar cada lead** (com a campanha de origem) e o painel mostra tudo.

> A chave **`service_role`** NUNCA vai para o site nem para o painel — só a `anon`.

---

## 🌐 Publicar o painel (grátis)

- **Vercel/Netlify:** arraste a pasta `painel/` (ou conecte o repositório apontando a raiz para `painel/`).
- Como é estático, funciona em qualquer hospedagem. Deixe-o numa URL separada do site (ex.: `painel.seudominio.com.br`).
- **Importante:** é um painel interno — mantenha o acesso só com você e o sócio (o login já protege).

---

## 📈 Rastreamento de campanhas (de qual anúncio veio o lead)

Para saber a origem, use **links com UTM** nos anúncios do Meta. Exemplo:

```
https://seusite.com/?utm_source=meta&utm_medium=cpc&utm_campaign=internacao-urgente&utm_content=video-a
```

O site captura esses parâmetros e grava junto do lead. No painel, a seção **"O que dá mais certo"**
mostra os leads por campanha (e o CPL quando houver gasto lançado).

---

## 🗺️ Próximas fases
- **Meta Ads (pendente):** importar o CSV do Gerenciador e depois integrar a **Meta Marketing API**
  (gasto/CPL/ROAS automáticos por campanha). O card "Meta Ads — conectar depois" no painel é o lembrete.
- Relatórios por período, metas, alertas.

## 📂 Arquivos
```
painel/
├── index.html
├── README.md
├── supabase/schema.sql          ← cole no Supabase
└── assets/
    ├── css/painel.css
    ├── js/config.js             ← suas chaves do Supabase
    ├── js/painel.js             ← lógica + gráficos
    ├── fonts/  e  img/
```
