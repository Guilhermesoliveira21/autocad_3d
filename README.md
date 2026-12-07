# ArqPlan Studio

**Seu projeto. Infinitas possibilidades.**

Plataforma web para criação de plantas arquitetônicas em 2D, visualização em 3D e planejamento de ambientes. Atende arquitetos, engenheiros, designers, estudantes, escritórios e pessoas planejando reformas.

> Estado atual: demonstração local. Não há autenticação de servidor, cobrança ou armazenamento em nuvem.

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
