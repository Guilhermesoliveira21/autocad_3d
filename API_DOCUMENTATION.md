# API — estado atual

Não há API de servidor implementada ou homologada no repositório. src/services/api/client.ts configura Axios com VITE_API_URL (fallback localhost:3000) e timeout de 15 segundos; isso não comprova a existência de endpoints.

## Interfaces locais

- ImportExchangeService.importProject(file, context): lê JSON, aplica limites e validação, retorna projeto e relatório para prévia.
- validateProject(unknown): valida parte do contrato de domínio, verifica IDs e estrutura dos pavimentos; lança ImportExchangeError para entradas inválidas.
- usePlanStore.importProject(project): verifica estrutura vertical/áreas, cria novo ID, adiciona projeto e limpa histórico de edição. Ação interna não substitui a validação da fronteira de importação.
- sanitizePersistedProjects(unknown): compatibiliza coleções ausentes e filtra envelopes inválidos; ainda não é um validador completo.

## Planejado, não implementado

Auth, organizações, projetos/versionamento, arquivos, render jobs, clientes/orçamentos, billing e IA. Contratos REST/OpenAPI só serão publicados após implementação e testes do backend.
