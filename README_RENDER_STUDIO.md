# ArqPlan Studio — Render Studio e materiais

## Instalação
`npm ci`, `npm run build`, `npm run dev`. Não foram adicionadas dependências ou alterações ao backend. Use o lockfile original e preserve os assets existentes em public.

## Render Studio
No editor 3D, clique em Render Studio. O modo usa Ultra temporariamente, oculta grelha e ferramentas, mantém os controles de câmera, permite escolher paredes, iluminação e intensidade luminosa. Selecione dimensão máxima de 1920, 2560 ou 3840 pixels e proporção, PNG ou JPEG. A exportação redimensiona temporariamente o renderer/composer, preserva a câmera e restaura a resolução anterior. A GPU precisa suportar o tamanho solicitado. O enquadramento pode mudar com a proporção. A exportação usa rasterização com os efeitos existentes, não path tracing. Aguarde os modelos e texturas carregarem antes de exportar.

## Modelos próprios
No editor 3D, clique em Importar GLB / glTF. Use GLB 2.0 autocontido ou glTF 2.0 com recursos incorporados, até 50 MB, em metros, sem extensões de compressão que exigem decodificadores. O modelo é validado e medido antes de inserir o objeto no pavimento ativo, com ID de asset local persistido no IndexedDB. Pode ser redimensionado, rotacionado e movido como outros objetos. A representação 2D é um retângulo dimensional esquemático; não gera projeção 2D fiel ou miniatura real automaticamente. A visualização geral do edifício suporta os modelos locais. Os arquivos importados ficam no navegador/origem atual, não são incorporados ao JSON de projeto; guarde os arquivos originais. Sem o asset local, aparece uma caixa de fallback. Use somente modelos com licença adequada.

## Materiais
Biblioteca de materiais > Criar material > Textura para albedo; aba PBR para mapa normal OpenGL e rugosidade opcionais, até 20 MB por imagem. Salve, selecione um cômodo ou parede e use Aplicar ao piso / Aplicar à face. As texturas são usadas no editor 3D do pavimento; a visão geral do edifício mantém acabamento simplificado. Mapas precisam estar alinhados ao albedo (mesmo recorte e orientação). A prévia do editor de material continua usando as propriedades escalares e o albedo; os novos mapas aparecem no editor 3D após aplicar. O albedo importado substitui a textura procedural, inclusive rejunte desenhado; inclua o rejunte na própria textura se necessário. Sem mapa importado, mantém o acabamento procedural. Não incluímos bibliotecas de texturas fotográficas externas.

## Acabamentos
Piscinas e spas usam superfície de água com normal map procedural e reflexos ambientais. Guarnições de janelas adicionadas, modelos de cenário com geometria arredondada mais suave. Não inclui simulação física de água nem novos telhados/forros estruturais.

## Validação
Sintaxe TypeScript/TSX verificada com transpileModule. Instalação offline falhou (pacote zustand não disponível no cache); npm run build falhou por ausência dos tipos de Vite/Node. Typecheck integral, testes Vitest e validação WebGL no navegador pendentes. Teste primeiro uma casa pequena, exporte PNG 1920, importe um GLB autocontido, recarregue, aplique material com mapas e verifique a visualização geral. Teste 4K por último. Nenhuma garantia de fotorrealismo ou FPS sem testes reais.
