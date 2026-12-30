# Auditoria técnica — ArqPlan Studio

Data: 28/12/2026. Repositório ativo: planta-design. Base inicial: 88cb96a (v5.2), árvore limpa; branch de trabalho audit/stability-2026-12-28. A cópia mkl/ArqPlan_Studio_PRO_01 não foi modificada.

## Escopo e método

Revisão estática por áreas, leitura de configuração, dependências declaradas, rotas, store, persistência, importação/exportação, geometria, marcenaria, documentação e renderização. Execução de TypeScript, lint, Vitest, regressões core e build. Foram iniciadas revisões especializadas em paralelo para dados/segurança, CAD/marcenaria e 3D, mas as chamadas de leitura dos três agentes ficaram bloqueadas e foram interrompidas sem conteúdo. Não há validação independente dessas delegações. Os achados abaixo vêm da inspeção direta e dos testes executados pelo agente principal. A auditoria completa continua pendente.

Auditoria de código não implica inspeção linha a linha de todos os assets, teste de carga, certificação de fabricação ou segurança de produção. Não houve pesquisa de mercado nem auditoria de dependências contra uma base de vulnerabilidades nesta etapa.

## Achados

| ID | Severidade | Arquivos / causa | Impacto e proposta | Estado |
|---|---|---|---|---|
| A01 | Alta | src/store.ts, sanitizePersistedProjects exigia furniture | Projetos anteriores à coleção eram descartados antes da migração. Compatibilizar coleções ausentes sem mutar dados. | Corrigida e validada por teste |
| A02 | Alta | features/import-export/validators/projectValidator.ts validava só id em cotas, trajetos e aberturas | Geometria incompleta poderia chegar ao editor. Exigir coordenadas/dimensões básicas finitas. | Correção delimitada validada |
| A03 | Alta | projectValidator.ts e vertical/model.ts: pisos inativos verificados apenas como arrays | Corrupção era aceita até troca de pavimento. Validar envelope vertical e geometrias armazenadas antes da prévia. | Correção delimitada validada |
| A04 | Alta | src/store.ts: recuperação por filtro, merge e escrita persist direta | Validação interna incompleta; sem quarentena/backup para entradas descartadas e sem confirmação unificada da gravação. Criar repositório com recuperação e testes de falha/quota. | Pendente |
| A05 | Alta | projectValidator.ts, schemas permissivos e conversão de tipo existente | Pontos/circuitos elétricos, referências, materiais e documentação ainda incompletamente validados. Cobrir domínios e consistência referencial preservando legado. | Pendente |
| A06 | Alta para SaaS | pages/auth/AuthPage.tsx, app/router, services/api/client.ts | Acesso demonstrativo e rotas locais não oferecem autenticação/RBAC/isolamento. Introduzir backend incremental antes de liberar contas reais. | Não iniciada |
| A07 | Média | AppRoot.tsx, Editor2D.tsx, store.ts | Componentes/store grandes e assinaturas do estado inteiro. Extrair comandos/repositórios e seletores com perfil de desempenho. | Pendente |
| A08 | Média | tsconfig.app.json; arquivos listados pelo oxlint | strict não habilitado e 25 avisos de hooks, imutabilidade e memoização. Resolver por domínio, sem suprimir verificações. | Pendente |
| A09 | Média | Bundle EditorPage e OrbitControls | ~599 e ~934 kB minificados, respectivamente. Medir carregamento e separar dependências quando houver ganho comprovado. | Pendente |
| A10 | Alta para homologação | scripts de navegador e exportadores | Sem E2E novo, reabertura externa de arquivos ou validação visual nesta etapa. Chrome CDP 9224 indisponível. | Bloqueada nesta execução |
| A12 | Alta para fabricação | features/custom-furniture/utils/partExport.ts e freeParts.ts | Exportação coletiva consulta partIssues (dimensões/envelope), mas não overlappingParts. Peças sobrepostas podem entrar no inventário. Integrar avisos/erros de interferência antes de qualquer classificação de prontidão para produção. | Pendente |
| A11 | Média | pages/auth/AuthPage.tsx | Fluxos forgot/reset exibem botão Continuar sem concluir operação; mensagem informa backend ausente. Desabilitar ação indisponível ou fornecer retorno explícito. | Pendente |

## Renderização e capacidade real

Perfis DPR 1/1,25/1,5/2 e pós-processamento high/ultra existem. Render Studio oferece PNG/JPEG até 4K, restauração de câmera/tamanho após captura e checagem de limite de GPU. Não há evidência nova suficiente para declarar embaçamento resolvido, render físico, panorama ou 8K homologados. Ver PERFORMANCE.md e revisão especializada complementar abaixo.

Marcenaria possui modelos, peças livres, layouts e CSV testados. Isso não equivale a preparação industrial validada; documentação executiva, ferragens, plano de corte e CNC precisam de parâmetros/revisão próprios.

## Critérios desta entrega

- Recuperar projeto legado sem coleções opcionais, mantendo entrada intacta.
- Rejeitar coleções explicitamente inválidas, geometrias cobertas incompletas e envelope vertical inválido.
- Validar piso inativo e manter importação de projeto válido com dois pavimentos.
- Não alterar dependências, chave/versão do armazenamento, ativos ou interfaces funcionais.
- Aprovar TypeScript, testes e build; registrar avisos e verificações não executadas.

Resultados em TEST_REPORT.md. A Fase 1 permanece em desenvolvimento; não avançar para expansão comercial enquanto os bloqueadores de dados/homologação não forem resolvidos.


## Verificações diretas adicionais

- A implementação instalada de postprocessing EffectComposer.setSize usa renderer.getDrawingBufferSize para dimensionar buffers e passes. O RenderCapture reduz DPR a 1 na captura e restaura DPR/tamanho ao final. Não foi confirmado erro de multiplicação de DPR; não há alteração do pipeline nesta entrega.
- freeParts.ts verifica envelope/dimensões em partIssues e oferece detecção de sobreposições separada. partExport.ts não conecta essa detecção à exportação coletiva; o CSV continua sendo inventário, não autorização de fabricação.
- documentation/reports.ts declara orçamento parcial e limitações de quantitativos, incluindo ausência de desconto de sobreposição de ambientes e orçamento de lajes/escadas. Essas limitações devem continuar visíveis.
- O comando changeFloor limpa history/future. Histórico global entre pavimentos não está implementado; homologar esse comportamento antes de prometer undo/redo global.

## Entrega e arquivos

Implementadas e validadas: compatibilidade de coleções legadas; validação geométrica básica de aberturas/cotas/trajetos; validação de envelope vertical e coleções em pavimentos armazenados.

Modificados: src/store.ts, src/features/import-export/validators/projectValidator.ts, src/features/projects/persistence.test.ts, README.md, CHANGELOG.md e ROADMAP.md.

Criados: src/features/import-export/validators/projectValidator.test.ts; AUDIT_REPORT.md, ARCHITECTURE.md, BUSINESS_RULES.md, TEST_REPORT.md, SECURITY.md, PERFORMANCE.md, API_DOCUMENTATION.md, KNOWN_LIMITATIONS.md, AGENTS.md e docs/adr/0001-validacao-incremental.md.

Dependências adicionadas: nenhuma. Decisão: manter modelo, unidade interna, chave e versão de persistência; ampliar validação incrementalmente. Não houve deploy, publicação ou alteração da cópia mkl.

Próxima etapa: concluir auditoria dos caminhos de persistência/recuperação, introduzir quarentena sem perda dos dados originais e testes de falha/quota; completar contratos de importação; depois executar homologação em navegador isolado. A auditoria completa, segurança SaaS e prontidão de fabricação não estão aprovadas.

## Revisão CAD
Critérios: prévia e confirmação coerentes, corte pontual e central, limites explícitos ou automáticos, proteção de vínculos, histórico atômico e cômodos sincronizados; paralelas fixas/por ponto e múltiplas, bloqueio de duplicatas/camadas; restrição ortogonal aplicável às paredes e medição. Cobertura de domínio/store adicionada; experiência visual não homologada por indisponibilidade de Chromium/CDP funcional.

## Correção de regressão ORTHO — paredes conectadas
Critérios: duas salas lado a lado permanecem fechadas e em esquadro ao deslocar a base/lateral com ORTHO ON; divisórias T acompanham e segmentos colineares não inclinam; OFF mantém inclinação livre; histórico, cancelamento, abertura, camada bloqueada e limites geométricos preservados. Testes de domínio e store aprovados; interação visual Chromium/CDP não homologada nesta execução.
