# Validação do frontend

Data da auditoria: 22 de dezembro de 2026.

## Escopo validado

- Projeto canônico: `planta-design` (única cópia com histórico Git e alterações locais ativas).
- Stack: React 19, TypeScript, Vite, Zustand, React Konva, Three.js e React Three Fiber.
- Estrutura: 217 arquivos em `src`; maiores concentrações em `AppRoot.tsx`, `store.ts`, `Furniture3D.tsx` e `FurnitureProcedural3D.tsx`.
- Persistência: Zustand em `localStorage`, chave compatível `arqplan-projects`, versão 12.

## Resultados automatizados

| Verificação | Resultado |
| --- | --- |
| TypeScript | aprovado após correções |
| Testes unitários | 19 arquivos, 89 testes aprovados |
| Lint | sem erros; avisos remanescentes documentados |
| Build de produção | aprovado; 3.174 módulos transformados em 1,89 s |

## Realistic Rendering Engine — linha de base

- Branch: `feat/realistic-rendering-engine`.
- Versões preservadas: Three.js 0.187.0, React Three Fiber 9.8.2, Drei 10.7.9, React Three Postprocessing 3.2.2, Postprocessing 6.39.6 e N8AO 2.1.1.
- Cena: apartamento familiar compacto, modo Equilibrado, viewport 1584 × 849 e canvas 1042 × 694.
- Hardware observado no Chrome headless: NVIDIA GeForce RTX 3060 via ANGLE/D3D11; WebGL 2; textura máxima 16.384 px.
- Amostra após estabilização: 56 FPS, 17,94 ms por quadro, 2.274 draw calls, 636.371 triângulos, 103 texturas, 296 geometrias e DPR 1,0.
- Erros de console durante a captura: nenhum.
- Evidências: `artifacts/realistic-engine-after-phase-1.png` e `artifacts/realistic-engine-after-phase-1.json`.
- Script: `scripts/capture-render-baseline.mjs`.

Os números são uma amostra local, não uma garantia de desempenho. O número elevado de draw calls é um bloqueador de otimização para cenas maiores.

## Correções desta fase

- A persistência corrompida não substitui mais o conjunto de projetos válido durante a hidratação.
- Projetos válidos são preservados quando aparecem junto de entradas truncadas.
- A preparação de instâncias GLTF ocorre sobre clones próprios e seus materiais são descartados no unmount.
- Testes verificam invariantes do catálogo e templates, sem contagens históricas frágeis.

## Riscos e limitações abertas

1. `store.ts` e `AppRoot.tsx` ainda são monolíticos e elevam o risco de regressão.
2. A persistência ainda não usa uma camada de repositório/IndexedDB nem schema completo por entidade.
3. Não há suíte E2E nem testes de componente suficientes para os fluxos principais.
4. O lint ainda sinaliza mutações intencionais do renderer/câmera e efeitos síncronos no editor; cada ocorrência precisa de revisão, não apenas supressão.
5. O catálogo e os templates têm validação estrutural, mas não passaram por homologação visual completa item a item.
6. Exportações ainda não foram reabertas automaticamente em leitores independentes.
7. Não foram medidos FPS, tempo de quadro, uso de GPU ou memória em hardware de referência.
8. O build ainda sinaliza chunks grandes: `OrbitControls` (934,25 kB), `EditorPage` (590,70 kB) e `AreaGround3D` (435,48 kB) antes de gzip. Code splitting desses módulos é prioridade de performance, não um motivo para mascarar o limite do bundler.

## Critério de release

O produto ainda não deve ser marcado como pronto para lançamento. A Fase 1 está em andamento e as fases 2 a 8 permanecem pendentes de homologação.

## Landing comercial — 23 de dezembro de 2026

- Landing reconstruída com identidade floresta/esmeralda/off-white/grafite/areia e capturas reais do ArqPlan.
- Demonstração estática com seis estados, comparação acessível 2D/3D e indicação explícita quando não existe captura publicada.
- Planos lidos da configuração oficial; recursos planejados, preços provisórios e ausência de cobrança estão visíveis.
- Formulário validado com React Hook Form e Zod. Backend ausente: nenhum dado é enviado ou armazenado.
- Eventos locais cobrem CTA, demonstração, planos e validação de interesse; UTMs são lidas da URL sem persistência ou envio.
- SEO inclui título, description, Open Graph, Twitter Card, canonical dinâmica e `WebApplication` em JSON-LD. O sitemap permanece sem domínio absoluto porque o domínio oficial não foi definido; ele deve ser finalizado no deploy.
- Não foram adicionadas dependências. Manrope e Inter continuam como famílias preferenciais com fallback de sistema; nenhum arquivo de fonte de origem/licença desconhecida foi incorporado.

### Evidências e medições

| Verificação | Resultado |
| --- | --- |
| TypeScript | aprovado |
| Testes | 19 arquivos, 89 testes aprovados |
| Lint | sem erros; 25 avisos preexistentes fora da landing |
| Build | aprovado; 3.175 módulos em 1,51 s |
| Chunk da landing | JS 19,48 kB (6,60 kB gzip); CSS 14,29 kB (3,89 kB gzip) |
| Mobile 390 × 844 | `scrollWidth` 390; sem overflow horizontal |
| Semântica básica | um H1; zero imagens sem atributo `alt` |
| Navegação/formulário | 29 links sem destino vazio; hash de Recursos validada; três erros obrigatórios e confirmação local honesta validados |
| Hero otimizado | AVIF 53.374 bytes contra PNG 438.777 bytes, redução de 87,8% |

Capturas finais: `artifacts/landing-after-desktop.png` e `artifacts/landing-after-mobile.png`. A comparação com a versão anterior foi feita contra os componentes CSS do mockup antigo; a tentativa de captura anterior registrou apenas o fallback da rota lazy e foi descartada para não servir como evidência enganosa.

Não foi atribuída uma pontuação Lighthouse: o pacote não está instalado no projeto. Os números acima são medições reais e não substituem uma auditoria Lighthouse no ambiente de produção.

### Pendências comerciais

1. Integrar um backend consentido para transformar a validação do formulário em cadastro real e permitir acompanhar a meta de 100–200 interessados até 1º de fevereiro de 2027.
2. Definir domínio oficial para URLs absolutas do sitemap, canonical de produção e Search Console.
3. Fornecer URLs oficiais de Instagram, contato e dados empresariais antes de exibi-los no rodapé.
4. Publicar capturas reais de render externo e das tipologias ainda sem material; a landing não usa imagens fictícias para preencher essas lacunas.
5. Executar Lighthouse e testes E2E no deploy de homologação.
