# Roadmap técnico

O roadmap segue a ordem de dependência do produto. Uma fase só deve ser promovida quando os bloqueadores críticos da anterior estiverem resolvidos.

## Fase 1 — Auditoria e estabilidade (em andamento)

- [x] Mapear arquitetura, cópias do projeto e alterações locais.
- [x] Estabelecer linha de base de TypeScript, lint e testes.
- [x] Corrigir regressões da suíte e tolerar persistência truncada.
- [ ] Extrair a persistência de `store.ts` para um repositório versionado e validar entidades com schema.
- [ ] Reduzir responsabilidades de `AppRoot.tsx` e `store.ts`.
- [ ] Eliminar avisos de hooks/imutabilidade com maior risco.
- [ ] Criar testes E2E dos fluxos criar, editar, salvar, recarregar e exportar.

## Fase 2 — Editor 2D

- Consolidar interseções, junções L/T/X, sobreposições, ambientes e cotas sobre um único núcleo geométrico.
- Homologar snapping, edição métrica, seleção múltipla, camadas e undo/redo.
- Garantir atualização de aberturas e mobiliário vinculado após alterações de paredes.

## Fase 3 — Editor 3D

- Isolar falhas de WebGL e validar perda/recuperação de contexto.
- Homologar os três níveis de qualidade, materiais PBR, luzes e sincronização 2D/3D.
- Medir frame time, draw calls, triângulos e memória em projetos de referência.

## Fase 4 — Biblioteca e templates

- Auditar individualmente ativos, miniaturas, dimensões e licenças.
- Validar templates completos com métricas, mobiliário e perspectivas reais.
- Implementar carregamento sob demanda e orçamento de memória.

## Fase 5 — Documentação e exportações

- Validar escalas, pranchas, cortes e formatos de exportação reabrindo os arquivos gerados.
- Separar claramente documentos conceituais de documentação executiva certificada.

## Fase 6 — UX/UI

- Consolidar modos Essencial e Profissional, onboarding, ajuda e acessibilidade.
- Homologar desktop e tablet e comunicar limitações móveis.

## Fase 7 — Landing page

- Publicar somente capturas e recursos reais, com SEO, planos e integrações efetivamente disponíveis.

## Fase 8 — Homologação final

- Executar matriz de navegadores, regressão visual, E2E, acessibilidade, performance e build limpo.

## Prioridade após auditoria de 28/12/2026

| Entrega | Estado | Critério de avanço |
|---|---|---|
| Compatibilidade de coleções locais legadas | Validada | Regressões aprovadas |
| Validação geométrica de importação desta etapa | Validada | 23 novos casos; limites em AUDIT_REPORT.md |
| Fase 1 completa | Em desenvolvimento | Resolver recuperação de dados, validação restante e homologação E2E |
| Persistência recuperável | Não iniciada | Quota/falha não gera falso sucesso; projeto corrompido preservado para recuperação |
| Embaçamento 3D | Em desenvolvimento | Reproduzir e comparar capturas controladas; não há correção visual homologada |
| Homologação visual nesta execução | Bloqueada | Preparar navegador isolado e ambiente CDP |
| Backend SaaS e multi-tenancy | Não iniciada | API real e testes de isolamento |
| IA e cobrança | Não iniciada | Integrações reais autorizadas e verificadas |

Etapas seguintes: concluir estabilidade; consolidar CAD/precisão; arquitetura e pavimentos; renderização; marcenaria/fabricação; biblioteca; documentação; complementares; UX; backend SaaS; IA; gestão comercial. Implementar uma entrega verificável por vez, sem promover fases sobre bloqueadores críticos.