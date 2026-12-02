# Site — Acolhimento Brasil

Site da clínica de reabilitação **Acolhimento Brasil** (dependência química e alcoolismo).
Estilo **"clínico épico"**: topo escuro e cinematográfico, títulos grandes em caixa alta, só fotos reais.
Regras de design em [`DESIGN.md`](DESIGN.md). Sem necessidade de build — é só HTML, CSS e JavaScript.

## Ordem da página inicial

1. Cabeçalho fixo (menu + botão "Quero internar")
2. **VSL** — espaço do vídeo de apresentação
3. **2 botões grandes**: QUERO INTERNAR · QUERO TIRAR DÚVIDAS (abrem o formulário certo na hora)
4. Faixa de fatos reais → Diferencial → Equipe → Tratamento → Estrutura → Alimentação → Lazer →
   Família → Como funciona → Compromisso → Dúvidas → Chamada final → Rodapé

No celular, uma barra fixa com os 2 botões aparece quando os botões do topo saem da tela.

---

## ✅ Como ver o site

Rode um servidor local dentro da pasta `site/`:

```bash
python3 -m http.server 8080
# abra no navegador: http://localhost:8080
```

---

## 📞 Contatos e vídeo — tudo num lugar só (IMPORTANTE)

Abra `assets/js/main.js` e edite o bloco `CONFIG` no topo:

```js
const CONFIG = {
  whatsapp:         "5500000000000",   // só números: 55 + DDD + número (ex.: 5521999999999)
  telefoneExibicao: "(00) 0 0000-0000",
  telefoneLink:     "+5500000000000",
  email:            "contato@acolhimentobrasil.com.br",
  instagram:        "acolhimentobrasil",

  vslUrl:     "",       // link do vídeo: YouTube, Vimeo ou arquivo .mp4
  vslFormato: "16:9",   // "16:9" horizontal, "9:16" vertical ou "4:5"
  ...
};
```

- **Enquanto `whatsapp` estiver com zeros, os botões e formulários abrem um número inválido.** É a primeira coisa a trocar.
- **VSL:** com `vslUrl` vazio, o site mostra "Apresentação em vídeo · em breve" e, ao tocar no play,
  avisa a pessoa e destaca os 2 botões. Ao colar o link, o vídeo passa a tocar ali mesmo.

---

## 🧾 Como funcionam os 2 formulários

Os dois funis (internar agora × tirar dúvidas) abrem numa janela por cima do site, coletam poucos dados
e abrem o WhatsApp com a mensagem pronta e marcada (`🔴 [INTERNAÇÃO IMEDIATA]` ou
`💬 [QUERO ENTENDER MELHOR]`). Com o Supabase configurado, cada lead também vai para o painel
(ver `../painel/README.md`).

---

## 🖼️ Fotos

- **Só fotos reais da unidade** em `assets/img/unidade/` (cada uma com versão `-640` para celular).
- **Rosto de acolhido nunca aparece identificável** — as fotos com pessoas foram desfocadas.
- O repositório é público: suba apenas fotos já tratadas e sem metadados (sem GPS).
- Depoimentos: só reais e autorizados. A seção foi retirada até existirem.

Para trocar uma foto, substitua os dois arquivos (`nome.jpg` e `nome-640.jpg`) mantendo os nomes.

---

## 🌐 Publicar (grátis)

- **Netlify:** https://app.netlify.com/drop → arraste a pasta `site/`.
- **GitHub Pages / qualquer hospedagem:** envie o conteúdo da pasta `site/`.

---

## 📂 Arquivos

```
site/
├── index.html              ← a página
├── DESIGN.md               ← sistema de design (cores, tipografia, regras)
├── README.md               ← este guia
└── assets/
    ├── css/styles.css
    ├── js/main.js          ← interações + CONFIG (contatos, VSL, rastreamento)
    ├── fonts/              ← Barlow Condensed, Poppins, Space Grotesk (auto-hospedadas)
    ├── video/              ← vídeo do forno a lenha (sem áudio)
    └── img/
        ├── favicon.svg, logo-mark.svg
        └── unidade/        ← fotos reais tratadas
```

## ♿ Acessibilidade e desempenho

Navegação por teclado (formulário e fotos ampliadas com Esc e setas), foco visível, contraste
verificado, respeita "reduzir movimento", fotos com carregamento sob demanda e versão leve no celular.

## VSL — vídeo de apresentação (topo do site)
- Arquivo: `assets/video/vsl.mp4` (motion 3D, ~85s, 1280×720, ~12 MB). Pôster: `assets/img/unidade/vsl-capa.jpg` (quadro do próprio vídeo).
- Ligado pelo `CONFIG.vslUrl` em `assets/js/main.js`. Para trocar por YouTube/Vimeo depois, basta colar o link lá.
- A narração não cita nome nem localização e termina convidando ao contato; usa fotos e vídeos reais da unidade (forno a lenha, prato, mesa de convívio) + elementos gráficos 3D, com música de fundo baixa.

## Unidade Sandes (unidade irmã — cuidado ao idoso)
- Seção `#sandes` (entre "Compromisso" e "Dúvidas"). Conteúdo e imagens extraídos do material do Sandes (sem a arte de IA e **sem** endereço, telefones ou nomes de contato, conforme regra do repositório).
- Imagens em `assets/img/sandes/` (recortes do folheto — baixa resolução, usadas com tratamento). Substituir por fotos reais da unidade quando houver.
