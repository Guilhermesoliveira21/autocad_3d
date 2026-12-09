# ArqPlan Studio — diagnóstico e roadmap CAD/BIM

Atualizado em 7 de dezembro de 2026. Este documento descreve evolução incremental; “concluído” significa integrado ao modelo real do projeto, persistido e testado — não apenas um controle visual.

## 1. Auditoria do estado atual

### Arquitetura encontrada

- React 19 + TypeScript + Vite; Zustand persistido em `localStorage` como fonte de verdade.
- Editor 2D em React Konva e editor 3D em React Three Fiber/Drei, ambos consumindo o mesmo `Project`.
- Modelo já contém paredes, ambientes, aberturas, mobiliário, mobiliário planejado, pisos, materiais, cotas manuais, pontos/circuitos elétricos e caminhos elétricos.
- Catálogos extensos de mobiliário, portas, janelas, elétrica, pisos e materiais; templates locais e importação/exportação JSON.
- Histórico undo/redo baseado em snapshots e migração versionada do estado persistido.
- Paredes conectadas, snapping, edição de comprimento/ângulo, aberturas validadas e sincronização 2D/3D já são funcionais.

### Matriz de lacunas

| Capacidade | Estado inicial | Decisão arquitetural |
|---|---|---|
| Camadas CAD | Ausente | Primeira fundação: entidade persistida, associação por `layerId`, filtros 2D/3D e painel real |
| Ferramentas CAD avançadas | Parcial | Extrair comandos geométricos puros antes de criar UI |
| Quantitativos/orçamento | Ausente | Derivar do modelo, nunca duplicar números no estado |
| Pranchas/PDF/DXF | Ausente | Criar scene graph vetorial independente do Konva |
| Renderização 3D profissional | Parcial | Pipeline de qualidade e iluminação após modelo de vistas/câmeras |
| Pisos/pavimentos | “Piso” é acabamento de ambiente | Separar `BuildingLevel` de `FloorFinish` |
| Cortes/elevações | Ausente | Depende de pavimentos e geometria semântica consistente |
| BIM/IFC | Ausente | Introduzir IDs/relacionamentos BIM antes do adaptador IFC |
| Instalações | Elétrica parcial | Generalizar rede MEP; hidráulica e dutos entram sobre o mesmo grafo |
| Colaboração/cloud/mobile | Ausente | Fora do núcleo local; preparar contratos sem acoplar a um backend prematuro |

### Riscos técnicos atuais

- `Project` ainda é um agregado amplo; novas disciplinas devem ser módulos serializáveis, sem transformar o store em lógica de domínio.
- Parte da UI e do 3D está em componentes extensos. Novas funções devem nascer em `features/*`, com funções puras testáveis.
- Undo/redo por snapshot é adequado agora, mas exigirá command log/deltas quando projetos multi-pavimento crescerem.
- Exportação profissional não deve capturar a tela; precisa de representação vetorial e escalas físicas.
- IFC não deve ser “JSON renomeado”: exige mapeamento semântico, GUIDs estáveis, unidades e relações espaciais.

## 2. Primeira implementação: sistema de camadas

Status: **fundação funcional implementada**.

### Objetivo

Criar a primeira primitiva transversal CAD: camadas persistentes, compatíveis com projetos antigos, compartilhadas por 2D e 3D e prontas para filtros, pranchas e quantitativos.

### Entregue

- 18 camadas padrão: paredes, portas, janelas, estrutura, pilares, vigas, mobiliário, planejados, decoração, pisos, elétrica, hidráulica, iluminação, cotas, textos, anotações, cobertura e terreno.
- Criar, renomear, colorir, excluir camada personalizada, reordenar e definir camada ativa.
- Visibilidade independente em 2D e 3D; bloqueio aplicado às transformações e atualizações principais.
- Associação opcional `layerId` em entidades, sem quebrar projetos/templates legados.
- Elementos novos entram na camada ativa; seleção atual pode ser movida entre camadas.
- Contagem de elementos por camada, migração persistida v11 e inclusão das camadas no undo/redo.
- Filtros reais nos renderizadores Konva e R3F, inclusive aberturas e componentes elétricos vinculados a paredes visíveis.

### Arquivos e componentes

- `src/types.ts`: `DrawingLayer`, `LayeredEntity` e vínculos no `Project`.
- `src/features/layers/layerModel.ts`: defaults, compatibilidade, visibilidade, bloqueio e contagem.
- `src/features/layers/components/LayersPanel.tsx`: painel funcional.
- `src/features/layers/layers.css`: apresentação responsiva do painel.
- `src/store.ts`: CRUD, ordem, camada ativa, mover seleção, persistência e histórico.
- `src/Editor2D.tsx` e `src/features/furniture/Furniture3D.tsx`: filtros de renderização.

### Critérios de aceite e testes

- Projeto v10 abre com as 18 camadas sem perder entidades.
- Ocultar uma camada no 2D não a oculta no 3D e vice-versa.
- Bloquear camada impede edição geométrica coberta pelo store.
- Novo elemento recebe `activeLayerId`; mover seleção altera somente o vínculo.
- Excluir camada padrão é proibido; excluir personalizada preserva elementos via fallback semântico.
- Testes unitários cobrem defaults, legado, visibilidade, bloqueio e contagem; build TypeScript/Vite deve permanecer verde.

### Pendências controladas desta fase

- Hierarquia visual (pastas/subcamadas), estilos de linha aplicados ao desenho e seleção em massa entram após estabilizar comandos CAD.
- Bloqueio ainda deve ser propagado a operações futuras (trim, offset, arrays) pelo mesmo helper central.
- A camada de cotas controla cotas manuais e visibilidade base; a separação fina entre cotas automáticas por disciplina será feita no módulo de documentação.

## 3. Roadmap incremental

Cada fase abaixo inclui objetivo, escopo, dependências, áreas de código, modelo, bibliotecas candidatas, aceite/testes e risco. Bibliotecas só serão adicionadas após um spike validado.

### Fase 2 — núcleo de comandos CAD

- **Objetivo/status:** planejada; tornar edição geométrica previsível e extensível.
- **Funcionalidades:** distância, ângulo e área; offset paralelo; trim/extend; fillet/chamfer; mirror; arrays; dividir/unir paredes; alinhamento e distribuição; seleção múltipla e filtros.
- **Dependências:** camadas e geometria de paredes existente.
- **Código/modelo:** `features/cad/commands`, `features/cad/selection`; `Command`, `SelectionSet`, resultados/erros geométricos. UI em toolbar e painel contextual.
- **Bibliotecas:** manter matemática própria inicialmente; avaliar `flatten-js` para robustez 2D.
- **Aceite/testes:** comandos puros, reversíveis, tolerância métrica explícita, snapping preservado, fixtures de interseções e undo/redo por comando.
- **Riscos:** degenerações numéricas e paredes conectadas; mitigar com tolerância única e testes property-based.

### Fase 3 — quantitativos e orçamento

- **Objetivo/status:** planejada; extrair dados confiáveis do projeto.
- **Funcionalidades:** áreas, perímetros, volumes, paredes líquidas descontando vãos, pisos/revestimentos, portas/janelas, mobiliário, elétrica, agrupamento por ambiente/camada/material e custo.
- **Dependências:** modelo geométrico estável e classificações.
- **Código/modelo:** `features/quantities`, workers de cálculo; `QuantityItem`, `CostItem`, regras e unidades. Painel/tabela exportável.
- **Bibliotecas:** `decimal.js` se precisão financeira exigir; CSV próprio.
- **Aceite/testes:** números derivados, rastreáveis até entidades, recálculo incremental e fixtures manuais de referência.
- **Riscos:** dupla contagem e unidades; mitigar com IDs de origem e sistema SI interno.

### Fase 4 — pranchas, escalas e exportação

- **Objetivo/status:** planejada; documentação imprimível profissional.
- **Funcionalidades:** folhas A0–A4, carimbo, viewports, escalas 1:20–1:200, estilos, PDF/SVG/PNG e DXF 2D inicial.
- **Dependências:** camadas, cotas e scene graph vetorial.
- **Código/modelo:** `features/sheets`, `features/export`; `Sheet`, `Viewport`, `PrintStyle`, `TitleBlock`.
- **Bibliotecas:** `pdf-lib`/`jspdf` após spike; DXF via adaptador isolado.
- **Aceite/testes:** medidas físicas corretas no PDF, fontes incorporadas, layers/lineweights respeitados e golden files.
- **Riscos:** diferenças de impressão/navegador; gerar documentos sem depender de screenshot.

### Fase 5 — visualização 3D profissional

- **Objetivo/status:** parcial → planejada; evoluir o R3F sem quebrar dispositivos modestos.
- **Funcionalidades:** presets de qualidade, sol/HDRI, sombras, AO, exposição, câmeras salvas, ortográfica/perspectiva, materiais PBR e captura em alta resolução.
- **Dependências:** vistas e assets normalizados.
- **Código/modelo:** `features/rendering`, `features/views`; `SavedView`, `SunSettings`, `RenderPreset`.
- **Bibliotecas:** Drei/Postprocessing, PMREM e loaders Three existentes.
- **Aceite/testes:** orçamento de frame por preset, fallback WebGL, comparação visual e nenhum bloqueio do editor 2D.
- **Riscos:** bundle/GPU; code splitting e carregamento sob demanda.

### Fase 6 — interoperabilidade e geometria importada

- **Objetivo/status:** planejada; importar referências e exportar geometrias úteis.
- **Funcionalidades:** SVG/DXF de referência, GLTF/GLB, imagens calibradas, OBJ/STL de exportação; mapeamento de escala/origem.
- **Dependências:** unidades, assets e scene graph.
- **Código/modelo:** `features/importers`, `features/exporters`, `AssetReference`, `ImportedReference`.
- **Bibliotecas:** loaders Three; parser DXF isolado em worker.
- **Aceite/testes:** round-trip documentado, limites de arquivo, erros recuperáveis, hashes e licenças preservados.
- **Riscos:** arquivos hostis/pesados; validação, limites e workers.

### Fase 7 — elementos construtivos paramétricos

- **Objetivo/status:** planejada; ampliar paredes para um modelo construtivo.
- **Funcionalidades:** composições multicamada, pilares, vigas, lajes, forros, escadas, rampas, guarda-corpos, telhados e fundações básicas.
- **Dependências:** comandos CAD, perfis e materiais.
- **Código/modelo:** `features/building-elements`; tipos discriminados `BuildingElement` e `MaterialLayer`.
- **Bibliotecas:** CSG apenas após benchmark; preferir geração paramétrica determinística.
- **Aceite/testes:** edição paramétrica atualiza 2D/3D/quantitativos; validações de espessura, inclinação e conectividade.
- **Riscos:** explosão de tipos; schemas versionados e adaptadores por elemento.

### Fase 8 — pavimentos e níveis

- **Objetivo/status:** planejada; edifícios multiandar reais.
- **Funcionalidades:** níveis, elevações, pé-direito, cópia/vínculo de pavimento, vista isolada e sobreposição fantasma.
- **Dependências:** elementos construtivos e migração do modelo.
- **Código/modelo:** `features/levels`; `Building`, `BuildingLevel`, `levelId` em elementos; acabamento continua separado.
- **Bibliotecas:** nenhuma obrigatória.
- **Aceite/testes:** níveis reordenáveis sem perder referências; escadas/vãos cruzam níveis; migração de projeto atual para térreo.
- **Riscos:** confundir piso físico com acabamento; nomes e tipos distintos.

### Fase 9 — cortes, fachadas e elevações

- **Objetivo/status:** planejada.
- **Funcionalidades:** planos de corte, elevações internas/externas, profundidade de vista, ocultação e anotações associativas.
- **Dependências:** níveis, elementos semânticos e scene graph.
- **Código/modelo:** `features/sections`; `SectionView`, `ElevationView`, `ViewRange`.
- **Bibliotecas:** clipping Three para preview; geração vetorial própria para documentação.
- **Aceite/testes:** vista atualiza ao editar modelo, linhas de corte corretas e exportação em escala.
- **Riscos:** interseções complexas; cache incremental e fallback raster controlado.

### Fase 10 — fundação BIM e propriedades

- **Objetivo/status:** planejada; semântica antes de IFC.
- **Funcionalidades:** GUID estável, tipo/instância, classificações, property sets, relações espaciais, famílias e parâmetros compartilhados.
- **Dependências:** níveis e elementos paramétricos.
- **Código/modelo:** `features/bim/core`, schemas versionados; `BimEntity`, `EntityType`, `PropertySet`, `Relation`.
- **Bibliotecas:** Zod existente para validação; UUID IFC-compatible no adaptador.
- **Aceite/testes:** IDs sobrevivem a salvar/importar, propriedades validam unidades e relações não ficam órfãs.
- **Riscos:** modelar IFC cedo demais; núcleo neutro e adaptadores externos.

### Fase 11 — documentação técnica

- **Objetivo/status:** planejada.
- **Funcionalidades:** textos, leaders, tags, símbolos, cotas associativas, tabelas de ambientes/esquadrias/materiais e revisões.
- **Dependências:** BIM core, vistas e pranchas.
- **Código/modelo:** `features/documentation`; `Annotation`, `Tag`, `Schedule`, `Revision`.
- **Bibliotecas:** layout tipográfico/PDF já escolhido na fase 4.
- **Aceite/testes:** anotações permanecem associadas, tabelas reconciliam com quantitativos e revisão aparece no carimbo.
- **Riscos:** sobreposição gráfica; motor de layout com avisos, não reposicionamento destrutivo.

### Fase 12 — terreno e implantação

- **Objetivo/status:** planejada.
- **Funcionalidades:** limites, curvas/pontos cotados, superfície, platôs, orientação norte, recuos e implantação.
- **Dependências:** unidades, níveis e geometria importada.
- **Código/modelo:** `features/site`; `Site`, `TerrainPoint`, `Boundary`, `Setback`.
- **Bibliotecas:** triangulação avaliada em worker.
- **Aceite/testes:** coordenadas locais consistentes, cortes de terreno e áreas de lote verificáveis.
- **Riscos:** precisão geoespacial; origem local e metadados CRS explícitos.

### Fase 13 — instalações MEP

- **Objetivo/status:** elétrica parcial → planejada; generalizar redes.
- **Funcionalidades:** circuitos elétricos completos, hidráulica, esgoto, gás, HVAC simplificado, rotas, conexões, inclinações e cargas.
- **Dependências:** níveis, BIM core e comandos de rota.
- **Código/modelo:** `features/mep`; grafo `MEPNetwork`, `Connector`, `Segment`, `Equipment`.
- **Bibliotecas:** algoritmos de grafo próprios/pequenos; nenhuma dependência pesada inicialmente.
- **Aceite/testes:** conectividade, diâmetros/seções, elevações, cargas e tabelas derivadas consistentes.
- **Riscos:** regras normativas regionais; motor de regras configurável, sem alegar conformidade automática.

### Fase 14 — IFC

- **Objetivo/status:** planejada após BIM core maduro.
- **Funcionalidades:** export IFC4 inicial, validação, import seletivo e relatório de perdas; mapeamento de paredes, vãos, portas, janelas, slabs, níveis e espaços.
- **Dependências:** fases 7–10.
- **Código/modelo:** `features/ifc/adapter`, tabela explícita entre domínio e IFC.
- **Bibliotecas:** avaliar `web-ifc`/IFC.js em worker conforme licença, bundle e suporte de escrita.
- **Aceite/testes:** arquivos passam validador externo, GUIDs estáveis, unidades/relações espaciais corretas e fixtures round-trip.
- **Riscos:** complexidade/formato; escopo certificado por versão, relatório de entidades não suportadas.

### Fase 15 — clash detection

- **Objetivo/status:** planejada.
- **Funcionalidades:** colisão hard/clearance entre estrutura, arquitetura e MEP; filtros, agrupamento, snapshots e resolução.
- **Dependências:** geometria semântica, níveis e MEP.
- **Código/modelo:** `features/clashes`, worker espacial; `ClashRule`, `ClashResult`, `Issue`.
- **Bibliotecas:** BVH Three para broad phase após benchmark.
- **Aceite/testes:** regras reproduzíveis, falsos positivos controlados, navegação até entidades e persistência do status.
- **Riscos:** custo computacional; índices espaciais e cálculo incremental.

### Fase 16 — colaboração, cloud e experiência multiplataforma

- **Objetivo/status:** futuro; não bloquear o núcleo local.
- **Funcionalidades:** contas, projetos cloud, versionamento, comentários, permissões, presença, compartilhamento, PWA/offline e modo móvel de consulta.
- **Dependências:** IDs estáveis, schemas versionados e command log.
- **Código/modelo:** adaptadores `infrastructure/sync`; `Revision`, `ChangeSet`, `Comment`, ACL. Backend escolhido em decisão separada.
- **Bibliotecas:** TanStack Query já disponível; CRDT somente após prova de necessidade.
- **Aceite/testes:** offline-first sem perda, conflitos explícitos, isolamento por projeto, auditoria e testes E2E multiusuário.
- **Riscos:** segurança e conflito de edição; autorização server-side, backups e rollout progressivo.

## 4. Sequência recomendada

1. Consolidar camadas com testes de interação no navegador.
2. Extrair núcleo de comandos CAD e seleção múltipla.
3. Construir quantitativos sobre o modelo atual para validar semântica e unidades.
4. Criar scene graph vetorial e pranchas/exportação.
5. Introduzir elementos paramétricos e, em seguida, níveis.
6. Derivar cortes/fachadas e consolidar BIM core.
7. Só então expandir MEP, IFC e clash detection.
8. Evoluir colaboração/cloud quando schemas e IDs estiverem estáveis.

Essa ordem reduz retrabalho: exportação, quantitativos, cortes e IFC passam a consumir o mesmo domínio, enquanto Konva e Three permanecem adaptadores de visualização.
