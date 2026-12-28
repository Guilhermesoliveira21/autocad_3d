# ArqPlan Studio

**Seu projeto. Infinitas possibilidades.**

Plataforma web para criação de plantas arquitetônicas em 2D, visualização em 3D e planejamento de ambientes. Atende arquitetos, engenheiros, designers, estudantes, escritórios e pessoas planejando reformas.

> Estado atual: demonstração local. Não há autenticação de servidor, cobrança ou armazenamento em nuvem.

> A profissionalização está sendo executada por fases. Consulte [VALIDACAO.md](./VALIDACAO.md) para o estado homologado, [ROADMAP.md](./ROADMAP.md) para os próximos bloqueadores e [ASSET_LICENSES.md](./ASSET_LICENSES.md) para a proveniência dos ativos.

## Recursos implementados

- Editor 2D com paredes, cômodos, medidas e movimentação;
- visualização 3D com React Three Fiber;
- portas, janelas, mobiliário, móveis planejados, pisos e materiais;
- pontos elétricos, undo/redo e persistência local;
- texturas e arquivos de materiais no IndexedDB;
- importação e exportação JSON;
- landing page, autenticação demonstrativa e dashboard;
- URLs individuais e lazy loading por área.

## Tecnologias

React 19, TypeScript, Vite, React Router, Zustand, React Konva, Three.js, React Three Fiber, React Hook Form, Zod, TanStack Query, Axios, Lucide e Vitest.

## Arquitetura

```text
src/
├── app/             # bootstrap, providers, rotas e configurações
├── layouts/         # layouts público e dashboard
├── pages/           # páginas públicas, auth, dashboard e editor
├── features/        # domínios do editor
├── shared/          # componentes transversais
├── services/        # integrações e infraestrutura
├── styles/          # identidade visual da plataforma
├── tests/           # testes unitários
├── store.ts         # estado atual (migração incremental)
└── AppRoot.tsx       # shell do editor (extração incremental)
```

O alias `@/` aponta para `src/`. A persistência existente usa a chave `arqplan-projects` e possui migração versionada; não altere essa chave sem migração compatível.

## Execução local

Requisitos: Node.js compatível com Vite 8 e npm.

```bash
npm install
copy .env.example .env
npm run dev
```

Nunca coloque segredos em variáveis `VITE_`: elas entram no bundle do navegador. Consulte `.env.example` para a configuração pública.

## Qualidade

```bash
npm run typecheck
npm run lint
npm test
npm run build
```

Para capturar uma referência reproduzível do motor 3D, inicie o Vite e um Chrome com depuração remota na porta 9224, abra a biblioteca de templates e execute:

```bash
node scripts/capture-render-baseline.mjs
node scripts/test-webgl-recovery.mjs
```

## Deploy

O build gera `dist/`. O `vercel.json` encaminha rotas diretas para `index.html`, permitindo atualizar URLs como `/editor/:projectId/2d`.

## Convenções

- Componentes em PascalCase e funções em camelCase;
- regras de domínio fora da interface sempre que extraídas;
- mudanças no modelo persistido exigem versão e migração;
- não usar `any` para contornar erros de tipagem.

## Limitações e roadmap

- `AppRoot.tsx` e `store.ts` ainda concentram responsabilidades e serão divididos incrementalmente;
- autenticação, colaboração, assinaturas, Stripe e nuvem dependem do futuro back-end;
- templates, galeria e configurações têm rotas preparadas, ainda sem serviços reais;
- o chunk de sombras do Three.js ainda deve ser otimizado;
- faltam testes de componente e E2E para os fluxos completos do editor.

## Landing comercial

A página inicial usa capturas reais em `public/marketing`, com versões AVIF e WebP, e não inicializa o motor Three.js. A navegação, comparação 2D/3D, galeria, planos e FAQ são renderizados no chunk próprio da rota pública.

Os eventos de conversão são emitidos localmente como `arqplan:marketing`; nenhuma ferramenta de analytics recebe dados até que exista integração autorizada e consentimento. O formulário de interesse valida nome, e-mail, área e WhatsApp opcional, mas não envia nem armazena dados enquanto não houver backend.

Validação visual e funcional local:

```bash
node scripts/inspect-landing.mjs
node scripts/validate-landing.mjs
```

Os scripts esperam Chrome com depuração remota na porta `9225` e o Vite em `http://127.0.0.1:4175/`.

## Auditoria incremental — 28/12/2026

Correções de compatibilidade local e validação geométrica de importação: 115 testes Vitest e 15 regressões core aprovados; TypeScript/build aprovados. A Fase 1 permanece em desenvolvimento.

Consulte [AUDIT_REPORT.md](./AUDIT_REPORT.md), [TEST_REPORT.md](./TEST_REPORT.md), [ARCHITECTURE.md](./ARCHITECTURE.md), [BUSINESS_RULES.md](./BUSINESS_RULES.md), [KNOWN_LIMITATIONS.md](./KNOWN_LIMITATIONS.md), [SECURITY.md](./SECURITY.md), [PERFORMANCE.md](./PERFORMANCE.md) e [API_DOCUMENTATION.md](./API_DOCUMENTATION.md).