# Caneca ElevatioVendas — site de produto (single page)

> Pedido original: um site estilo awwwards, com muito poder de motion design, para
> uma caneca personalizada de brinde da ElevatioVendas — no espírito do oryzo.ai,
> com a caneca girando conforme a rolagem, copy real em pt-BR e o Taste Skill
> aplicado para o resultado não parecer IA.

## Rodar

```sh
python3 -m http.server 4173 --bind 0.0.0.0   # qualquer servidor estático serve
```

Abra `index.html` pelo servidor (os módulos ES e o importmap não rodam por `file://`).

## Stack

- **three.js r170** (`vendor/three.module.min.js`) — a caneca: lathe + tubo, decal
  procedural do logo, uma luz-chave + rim de marca, chão com poça de luz. Sem
  arquivos de modelo, sem texturas de imagem (só canvas).
- **GSAP + ScrollTrigger** (`vendor/`) — entrada do herói, reveals de palavra,
  beats do giro em scrub. **Sem Lenis/scroll suave**: a página rola nativamente
  (`scroll-behavior: smooth` nas âncoras) — regra do Taste Skill contra
  scroll-hijacking.
- **Sem SplitText** — divisão de palavras feita à mão (uma função), o plugin não
  é gratuito para redistribuir.
- Fontes auto-hospedadas (`assets/fonts/`): Outfit (display), Literata (corpo),
  DM Mono (rótulos).
- Movimento se arma só sob `html.m-live`; `prefers-reduced-motion` e
  no-JS descansam em estado final + poster SVG do palco.

## Seções (7)

herói → manifesto → virada (3 beats, giro de 2 voltas com a rolagem) →
acabamento (interativo) → faixa marquee → detalhes → pedido (form mailto) → rodapé.

## Taste Skill (Leonxlnx/taste-skill)

- Copy e movimento lintados:
  - `copy-lint.mjs index.html --kind product --year 2026` → **0 FAIL**, 1 WARN
    esperado: o endpoint de e-mail do form é placeholder
    (`mailto:pedido@elevatiovendas.example`) — está em *Client must supply* no
    `.taste-skill/copy.md`; trocar pelo endereço real.
  - `motion-lint.mjs index.html` → **0 FAIL, 0 WARN**.
  - `assets/layout/check.mjs` (1440×900 e 390×844) → **0 findings**
    (grades, gaps entre seções, blank-screen, reveal-heavy, thin-section).
  - `gate.mjs` com Chrome no sandbox (`CHROME_PATH=/tmp/chromium`,
    `LD_LIBRARY_PATH=/tmp/al2023/lib`, extraído de `@sparticuz/chromium`) →
    3 rodadas consumidas: round 1 `GATE: FAIL` (assinatura da seção
    `#girar` — resolvido com `data-signature` + linha `Signature:`),
    rounds 2–3 `GATE: ERROR` **não por defeito da página**:
    `consistency.mjs` estoura o orçamento de ~7,3 min do gate no Chrome de
    CPU do sandbox (morre no bloco `screens`, avançando a cada rodada:
    `fragmentWalk` → `headingSlideWalk` → `navCutWalk`; o walk roda inteiro
    no `Runtime.evaluate`, sem resposta por 16–21 s enquanto trabalha).
    O que rodou: layout 0 findings, copy-lint 0 FAIL/1 WARN, motion-lint
    0/0. Não checou: `consistency.mjs` (sem relatório).
- `.taste-skill/` (notas de copy, Story `claim-proofs`, build.json) é
  gitignored — é material de processo, não do site.
- Specs marcados `data-assumed` na página: o brief não traz números.

## Pendências do cliente (ver `.taste-skill/copy.md`)

1. Endereço real de pedido (e-mail ou WhatsApp) por trás do `action` do form.
2. Preço e pedido mínimo (não inventamos).
3. Confirmar specs e os três acabamentos.
4. Fotografia própria do produto, se quiser substituir/apoiar o 3D low-fi.
