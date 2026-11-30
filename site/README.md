# Site — Acolhimento Brasil

Site institucional (uma página) da clínica de reabilitação **Acolhimento Brasil**.
Estilo "clínico moderno" (branco + teal/azul), com profundidade/3D, responsivo e rápido.
Sem dependências externas e **sem necessidade de build** — é só HTML, CSS e JavaScript.

---

## ✅ Como ver o site

**Opção simples:** dê dois cliques em `index.html` para abrir no navegador.

**Opção recomendada (para tudo funcionar 100%):** rode um servidor local dentro da pasta `site/`:

```bash
# com Python instalado
python3 -m http.server 8080
# depois abra no navegador: http://localhost:8080
```

> As fontes e o formulário funcionam melhor via servidor local do que abrindo o arquivo direto.

---

## 📞 Como trocar os dados de contato (IMPORTANTE)

Todos os botões de WhatsApp, telefone, e-mail, Instagram e cidade são controlados
em **um único lugar**. Abra `assets/js/main.js` e edite o bloco no topo:

```js
const CONFIG = {
  whatsapp:         "5500000000000",        // só números: 55 + DDD + número (ex.: 5511999999999)
  telefoneExibicao: "(00) 0 0000-0000",     // como o telefone aparece na tela
  telefoneLink:     "+5500000000000",       // para o botão de ligar: +55 + DDD + número
  email:            "contato@acolhimentobrasil.com.br",
  instagram:        "acolhimentobrasil",    // sem o @
  cidadeUF:         "Sua Cidade / UF",
  mapaQuery:        "",                      // endereço/cidade do mapa (vazio = usa a cidade acima)
  mapaEmbedUrl:     "",                      // (opcional) link "Incorporar um mapa" do Google Maps
};
```

Troque os valores pelos reais, salve e recarregue a página. Pronto — o site inteiro se atualiza.

### Mapa de localização
Enquanto `mapaQuery` estiver vazio, o mapa mostra o Brasil. Para apontar no lugar certo, escreva a
cidade ou o endereço em `mapaQuery` (ex.: `"Av. Exemplo, 1000 - Bairro, Cidade - UF"`). Para precisão
total, no Google Maps clique em **Compartilhar → Incorporar um mapa**, copie só o endereço de dentro
de `src="..."` e cole em `mapaEmbedUrl`. O botão "Traçar rota" também usa esses dados. O mapa usa o
Google Maps embutido (não precisa de chave de API).

### Números da faixa de destaque
Os números de "Anos de experiência / Vidas acolhidas / Profissionais" são ilustrativos.
Para ajustar, edite em `index.html` os atributos `data-count` (seção `<!-- FAIXA DE NÚMEROS -->`).

---

## 🌐 Como publicar na internet (grátis)

- **Netlify (mais fácil):** acesse https://app.netlify.com/drop e arraste a pasta `site/`. Sai um link na hora.
- **GitHub Pages:** suba a pasta `site/` e, nas configurações do repositório, aponte o Pages para ela.
  (O workflow atual `pages.yml` deste repositório é da automação de Instagram — não mexemos nele.)
- **Qualquer hospedagem:** basta enviar o conteúdo da pasta `site/`.

Depois de publicar, vale registrar um domínio (ex.: `acolhimentobrasil.com.br`).

---

## 🖼️ Sobre as fotos

As 11 fotos da seção **Estrutura** são as colagens enviadas (com borda rosa e um rótulo escrito).
Para um resultado ainda mais premium, dá para trocar depois pelas fotos individuais **sem o texto sobreposto**.
É só substituir os arquivos em `assets/img/estrutura/` mantendo os mesmos nomes.

---

## 📂 Estrutura de arquivos

```
site/
├── index.html                  ← a página
├── README.md                   ← este guia
└── assets/
    ├── css/styles.css          ← estilo (cores, layout, 3D)
    ├── js/main.js              ← interações + CONFIG de contato
    ├── fonts/                  ← Poppins + Space Grotesk (auto-hospedadas)
    └── img/
        ├── favicon.svg
        ├── logo-mark.svg
        └── estrutura/          ← as 11 fotos do local
```

---

## ♿ Acessibilidade e desempenho
- Respeita "reduzir movimento" do sistema (desliga animações para quem precisa).
- Responsivo (celular, tablet e desktop) e com boa leitura de contraste.
- Sem rastreadores e sem chamadas externas — carrega rápido.
