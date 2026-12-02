# DESIGN.md — Acolhimento Brasil

Direção: **"Clínico épico"** — cinematográfico no topo (fundo noturno, títulos enormes em caixa alta,
foto real), limpo e claro no conteúdo. Objetivo: passar **confiança máxima** a famílias em momento
difícil. Base: a marca já existente (teal + azul profundo, Poppins + Space Grotesk), endurecida.

> Esta direção foi definida a partir do projeto, do pedido do cliente e de regras de design.
> Não foi baseada em estudo de sites reais via UXKIN (ferramenta não conectada).

## Cor (cada uma com papel)

| Token | Valor | Papel |
|---|---|---|
| `--night` | `#061B26` | Fundo do topo (VSL) e seções escuras |
| `--night-2` | `#0A2A38` | Superfícies/cartões sobre fundo escuro |
| `--deep` | `#0B4A63` | Títulos e texto forte em fundo claro |
| `--teal` | `#0EA5A5` | Primária gráfica: ícones, bordas, botão secundário, destaques (não usar como texto pequeno em branco) |
| `--teal-ink` | `#0A7A7A` | Teal para **texto/links** em fundo claro (contraste ≥ 4.5:1) |
| `--action` | `#16A34A` | **Ação principal** ("Quero internar"); texto branco só grande e em negrito (≥ 19px bold, 3.3:1). Botão pequeno usa `--action-hover` como base (5:1) |
| `--action-hover` | `#15803D` | Hover/pressionado da ação |
| `--coral` | `#FF7A59` | Só o ponto de "urgência". Nunca texto |
| `--ink` | `#102A35` | Texto do corpo em fundo claro |
| `--muted` | `#4F6B77` | Texto secundário em fundo claro |
| `--line` | `#DCE8EC` | Bordas e divisórias |
| `--soft` | `#F3F8F9` | Fundo alternado de seções |
| `--white` | `#FFFFFF` | Fundo base |
| `--on-night` | `#EAF3F5` | Texto sobre `--night` |
| `--on-night-muted` | `#A9C3CC` | Texto secundário sobre `--night` |

Sem modo escuro alternável (o topo já é escuro por design). Contraste mínimo: texto 4.5:1, texto grande 3:1.

## Tipografia

- **Display (títulos):** Barlow Condensed 700/800, **CAIXA ALTA**, entrelinha 0.98–1.05, espaçamento +0.005em.
  - H1 `clamp(2.6rem, 6.2vw, 5rem)` · H2 `clamp(2.1rem, 4.4vw, 3.6rem)` · H3 `1.5rem`
- **Rótulos/eyebrow:** Space Grotesk 600, caixa alta, 0.78rem, espaçamento 0.16em.
- **Corpo:** Poppins 400/500/600, 17px, entrelinha 1.65; lead 1.2rem. Linha ≤ 68 caracteres.
- Escala (px): 13 · 15 · 17 · 20 · 24 · 32 · 44 · 60 · 80. Todas as fontes auto-hospedadas.

## Espaçamento

Escala base 8: 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 · 128.
Seções: 112px (desktop) / 72px (celular). Container 1200px, margens laterais 16–32px.

## Forma e profundidade

Raios: 10 (campos, botões pequenos) · 14 (botões grandes) · 18 (cartões) · 24 (mídia/VSL).
Sombras: `--sh-1: 0 2px 6px rgba(6,27,38,.08)` · `--sh-2: 0 24px 60px -24px rgba(6,27,38,.45)`.
Sem glassmorphism e sem texto em gradiente.

## Componentes

- **Botão ação** (`--action`, texto branco, Barlow 800 caixa alta, ≥ 20px) · **botão claro** (branco/contorno
  teal) · **link discreto** (sublinhado). Estados: hover (sobe 2px, cor mais escura), foco (anel 3px
  `#7DE0E0`, deslocado 3px), pressionado (escala .98), desabilitado (opacidade .4).
- **Moldura da VSL:** 16:9 (configurável 9:16 / 4:5), raio 24, capa com foto real + véu escuro, botão de
  play; sem vídeo → estado "Apresentação em breve" com feedback ao clicar.
- **Formulário em diálogo** (2 funis: internar / tirar dúvidas), nativo `<dialog>`, foco preso, Esc fecha.
- Listas com ícone de check; cartões só quando o conteúdo é diferente; cabeçalho fixo; rodapé escuro.

## Imagens e ícones

- **Somente fotos reais da unidade.** Nada de imagem gerada por IA, banco de imagens ou panfleto de terceiros.
- **Rosto de acolhido nunca identificável** (de costas ou desfocado). Sigilo é promessa do site.
- Véu escuro só na capa da VSL e em faixas de foto inteira; fora disso, foto natural, sem filtro que altere a realidade.
- Fotos sem metadados (sem GPS). Ícones: um único conjunto preenchido, 24px, `currentColor`.

## Movimento

Durações 150 / 250 / 400ms, easing `cubic-bezier(.2,.7,.2,1)`. Entrada ao rolar sutil (16px).
Nada bloqueia o clique. `prefers-reduced-motion` desliga animações.

## VSL e unidade Sandes
- **VSL** (`assets/video/vsl.mp4`): motion 3D na mesma direção "clínico épico" — títulos em caixa alta (Barlow Condensed), paleta teal/azul/ação, profundidade/3D, fotos e clipes reais. Rostos de acolhidos nunca identificáveis (clipe da confraternização recortado acima das pessoas).
- **Sandes**: unidade irmã apresentada na mesma linguagem; só informações e imagens aproveitáveis do folheto, sem contatos/endereço.
