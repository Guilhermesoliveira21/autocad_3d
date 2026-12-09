# Auditoria do motor gráfico — apartamento piloto

Atualizado em 8 de dezembro de 2026. Esta é a entrega de validação do primeiro apartamento; a expansão do catálogo permanece bloqueada até aprovação visual.

## Causas encontradas

- O catálogo antigo anunciava muitas variações, mas reutilizava poucas geometrias procedurais e cores sólidas. A variedade nominal não correspondia à variedade visual.
- A prévia dos templates desenhava móveis como caixas, sem consumir o mesmo pipeline GLTF do editor.
- Os templates legados eram derivados de uma distribuição retangular genérica. Somente o piloto foi reconstruído como documento independente nesta fase.
- Os controles de câmera, enquadramento e métricas existiam como componentes órfãos e não participavam da cena principal.
- As cotas 3D usavam um React root HTML por etiqueta. A atualização periódica do FPS remontava essas raízes e gerava avisos de corrida no React.
- A câmera e o alvo estavam fixos, o que deixava projetos de dimensões diferentes pequenos ou deslocados.

## Entrega validada

- Apartamento brasileiro original de 45,36 m² com sete ambientes, 11 paredes, 11 aberturas e 18 móveis.
- 20 pacotes Poly Haven locais em GLTF 1K, dos quais nove definições reais são usadas no piloto.
- Carregamento sob demanda com `useGLTF`, cache do loader, clonagem por instância, materiais clonados e normalização para metros.
- Móveis planejados paramétricos preservados e compartilhados entre configurador e editor.
- Enquadramento derivado dos limites reais do projeto, sem alterar coordenadas persistidas.
- Câmeras perspectiva, isométrica, superior, frontal, lateral e passeio interno.
- Modos de parede completa, baixa, corte visual e planta aberta. A altura persistida e os quantitativos não são alterados.
- Modo apresentação que remove grade, cotas, seleção, barras e painéis da cena.
- Métricas da cena obtidas da geometria renderizável: FPS, grupos/material calls e triângulos.
- Etiquetas 3D migradas de DOM aninhado para sprites nativos do Three.js; o modo de cotas internas não exibe cotas externas de paredes.
- Exportação humanizada PNG/JPEG/PDF e SVG vetorial derivada do projeto real.

## Ativos e licenças

- Modelos: 20 pacotes, 109 arquivos, 28.638.686 bytes.
- Miniaturas: 20 arquivos WebP, 195.762 bytes.
- Origem: Poly Haven; licença CC0 1.0, uso comercial e redistribuição permitidos.
- Autoria, URL e licença de cada modelo constam em `src/features/furniture/catalog/polyhaven.ts`.
- Nenhuma biblioteca nova foi adicionada nesta correção. O motor usa as dependências já instaladas: Three 0.187, React Three Fiber 9.8, Drei 10.7, Konva 10.12 e React Konva 19.3; todas sob licenças permissivas compatíveis com uso comercial.

## Validação no navegador

Ambiente: Chrome headless 1440 × 1000, WebGL2 por renderização de software. Este ambiente serve para regressão funcional, não para medir desempenho de uma GPU de referência.

- Os nove GLTF do piloto, buffers e mapas PBR responderam HTTP 200; nenhum recurso falhou e não houve 404.
- A cena carregada reportou 484 grupos/material calls e 188.691 triângulos.
- O FPS observado variou entre 7 e 10 no renderizador headless por software. Não existe medição “antes” equivalente, portanto não é apresentada uma melhoria percentual inventada.
- Trocas para câmera superior, planta aberta e modo apresentação foram verificadas sem erros de console.
- WebGL2 foi confirmado no canvas.
- Heap JavaScript observado após carregamento: aproximadamente 91 MB usados de 131 MB alocados.

## Evidências existentes

- `artifacts/piloto-apartamento-45-editor-2d.png`
- `artifacts/piloto-apartamento-45-editor-3d.png`
- `artifacts/piloto-apartamento-45-planta-humanizada.png`
- `artifacts/piloto-apartamento-45-planta-tecnica.png`
- `artifacts/piloto-apartamento-45-preview-3d.png`

As capturas são saídas reais do aplicativo. Não foram usadas imagens geradas por IA.

## Arquivos centrais criados ou modificados

- `src/features/furniture/Furniture3D.tsx`: integração da cena, GLTF, câmeras, parede visual, apresentação e métricas.
- `src/features/furniture/components/FurnitureGLTF.tsx`: clonagem e carregamento dos modelos reais.
- `src/features/furniture/utils/normalizeModel.ts`: normalização de escala, base e pivot.
- `src/features/editor3d/components/SceneCameraController.tsx`: câmeras e fit 3D.
- `src/features/editor3d/components/ScenePerformanceMonitor.tsx`: métricas da geometria carregada.
- `src/features/editor3d/components/SceneViewControls.tsx`: controles de vista e apresentação.
- `src/features/dimensions/Dimensions3D.tsx`: sprites de cotas sem React roots aninhados.
- `src/features/geometry/projectBounds.ts`: limites compartilhados entre 2D e 3D.
- `src/features/templates/catalog/index.ts`: documento independente do piloto.
- `src/features/humanized-floor-plan/`: renderização e exportação da planta real.
- `public/assets/models/polyhaven/` e `public/assets/thumbnails/polyhaven/`: ativos locais rastreáveis.

## Parcial, limitações e próximas fases

- Eletrodomésticos e louças ainda usam geometrias procedurais detalhadas; não foram falsamente classificados como GLTF profissional.
- Não há HDRI externo nem biblioteca PBR independente para pisos e paredes nesta fase.
- O corte automático atual considera o lado da câmera padrão; corte reativo contínuo e tampas de clipping ainda exigem uma fase própria.
- Passeio interno ainda não possui colisão com paredes.
- Path tracing, AO de pós-processamento e exportação 4K não foram ativados; precisam de spikes separados e orçamento de GPU.
- O chunk de `ContactShadows` permanece grande (aproximadamente 937 kB minificado) e deve ser alvo de code splitting.
- Os 19 templates restantes continuam no gerador legado. A expansão só deve ocorrer após aprovação deste piloto, conforme solicitado.
- Um benchmark comparativo deve ser executado em hardware intermediário identificado; o Chrome headless não é uma referência válida para a meta de 30/60 FPS.

## Resultado automatizado

- TypeScript: aprovado.
- Oxlint: aprovado.
- Vitest: 32 testes aprovados em 11 arquivos.
- Build Vite: aprovado; permanece apenas o aviso de chunk grande descrito acima.

