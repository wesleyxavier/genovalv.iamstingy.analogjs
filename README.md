# Mão de Vaca (MVP web)

Comparador de preços de supermercado: mostra qual produto compensa mais. Protótipo web responsivo (mobile-first), Angular 21 (standalone + signals), sem backend.

## Fase 1 (escopo)

- Tela única "Comparar": 2 a 20 cartões, tipos Peso, Líquido, Unidade, Papel higiênico e Comprimento (R$/m; cm ou m; cobre a decisão #5 do PRD, "comprimento genérico").
- Resultado instantâneo (ranking, "COMPENSA MAIS!", % a mais, "EMPATADO"), regras RN01 a RN10 do PRD.
- Papel higiênico: chave "Comparar por: Camada | Metro" (padrão Camada, R$/100 m de camada; Metro ranqueia por R$/100 m e ignora Simples/Dupla).
- "Limpar Tudo" com "Desfazer" por 5 s; estado e tema (claro/escuro) salvos em `localStorage`.
- Fora do escopo: câmera/OCR, PWA, anúncios, lista, histórico e navegação extra.

## Como rodar

```bash
npm i
npm start        # dev server em http://localhost:4200
npm test         # Vitest (use `npm test -- --watch=false` para single-run/CI)
npm run build    # gera dist/mvp/browser
```

Cálculo em `src/app/core` (funções puras, uma regra por tipo em `core/rules`), estado em `src/app/state`, UI em `src/app/ui`.

## Publicar na Vercel

- Root Directory: `mvp`
- Build Command: `npm run build`
- Output Directory: `dist/mvp/browser`
- `vercel.json` já define output e rewrite SPA.
