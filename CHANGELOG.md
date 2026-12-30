# Changelog
## 28/12/2026 — Auditoria e compatibilidade

- Recuperação de projetos legados sem coleções opcionais; entrada original preservada.
- Validação de geometria básica de aberturas, cotas e trajetos na importação JSON.
- Validação do envelope vertical e geometrias armazenadas em pavimentos inativos antes da prévia.
- 23 testes novos; 115 Vitest e 15 regressões core aprovados. TypeScript e build aprovados; 25 avisos de lint anteriores permanecem.
- Relatórios de auditoria, testes, arquitetura, regras, segurança, desempenho, API e limitações; ADR de compatibilidade.
- Nenhuma dependência adicionada. Formato e chave de persistência mantidos. Fase 1 ainda em desenvolvimento.

## PRO 01 — 24/12/2026

- Build TypeScript completo restaurado; correção de erros de importação e fluxo ativo JSON com validação geométrica básica.
- Montagem de ambientes I/L/U com prévia, parâmetros por módulo e inserção em lote com undo.
- Editor frontal de peças livres com arraste, redimensionamento, dimensões milimétricas e CSV individual e de todo o pavimento.
- Geometria de móveis planejados na vista geral de pavimentos, texturas reutilizadas e projeções de peças na documentação.
- Testes de integração e regressão; instalação, limitações e checklist em README_ARQPLAN_PRO_01.md.

## Em desenvolvimento — Landing comercial

### Adicionado

- Nova landing responsiva com hero editorial, demonstração por abas, comparação 2D/3D, galeria ampliável, públicos, etapas, planos, FAQ e formulário de interesse.
- Capturas reais do produto em PNG/JPEG, WebP e AVIF, com lazy loading abaixo da dobra.
- Metadados sociais, canonical dinâmica, JSON-LD e eventos locais preparados para futuras integrações de analytics e UTM.
- Scripts de inspeção responsiva e validação de links, âncoras e formulário no Chrome.

### Alterado

- Navbar pública alinhada às seções comerciais e CTA “Experimentar gratuitamente”.
- Planos agora distinguem recursos disponíveis e planejados sem simular compra.

### Observações

- Nenhuma dependência foi adicionada.
- O cadastro de interesse permanece local e explicitamente não persistido até a integração de backend.
- Render externo e outras tipologias sem captura real não são apresentados como disponíveis.

## Em desenvolvimento — Fase 1: auditoria e estabilidade

### Corrigido

- Recuperação do estado local agora ignora envelopes truncados e entradas de projeto inválidas em vez de derrubar a aplicação durante a hidratação.
- O carregador GLTF configura materiais e sombras na cópia da cena durante sua criação, evitando mutações posteriores em objetos retornados por hooks.
- Testes de limites do projeto passaram a validar a espessura física das paredes.
- Contratos do catálogo e dos templates deixaram de depender de contagens antigas ou promessas incompatíveis com layouts compactos.
- O editor 3D agora isola falhas do renderer e perda do contexto WebGL, oferecendo nova tentativa, redução de qualidade ou retorno seguro ao 2D.
- A configuração de saída sRGB, tone mapping ACES, exposição e resolução de transmissão foi centralizada para evitar divergências entre canvases.

### Testes

- Adicionados testes para persistência local corrompida.
- Linha de base consolidada em 19 arquivos e 89 testes unitários.
- Benchmark visual reproduzível do apartamento familiar com captura, GPU, FPS, tempo de quadro, draw calls, triângulos e memória JavaScript.

### Observações

- Nenhuma dependência foi adicionada nesta fase.
- Alterações locais preexistentes de gráficos, mobiliário e paisagismo foram preservadas.

## CAD profissional — TRIM, ORTHO e OFFSET
- TRIM rápido e por limites, prévia de trechos, recorte central, seleção em lote, extensão com Shift.
- ORTHO com eixos cardinais, OSNAP compatível, modificadores temporários e indicadores.
- OFFSET fixo/por ponto, distância medida na planta, cópias sucessivas, camada de destino e proteção de geometria/vínculos.
- Testes de domínio e store, documentação de uso.

## Correção ORTHO — movimento e redimensionamento conectado
- Corrigida a inclinação involuntária das paredes vizinhas quando uma parede ou extremidade é movida com ORTHO ligado.
- Preservação dos eixos horizontais/verticais em cadeias de segmentos e junções T, com propagação das alterações e proteção de aberturas/camadas.
- Prévia calculada a partir do início do gesto, suporte ao histórico e redimensionamento numérico/teclado; ORTHO OFF mantém movimento livre.
- 17 novos testes de regressão (domínio e store).
