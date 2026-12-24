# ArqPlan Studio — atualização PRO 01

Atualização incremental sobre o arquivo `mkl.zip`, de 24/12/2026. Mantém o editor, os projetos, as rotas, os templates e os assets públicos existentes. Não é uma substituição por um aplicativo separado. Nenhuma dependência npm foi adicionada.

## Instalação segura

1. Faça backup do repositório atual e exporte seus projetos locais em JSON. Não exclua seu `.git` nem seu `.env`.
2. Extraia esse ZIP para uma pasta temporária. Copie seus arquivos para o projeto atualizado, incluindo `src/`, `scripts/`, `public/` e os arquivos de configuração. Alternativamente, extraia em uma pasta nova para testar antes de migrar. O pacote não contém `node_modules`, `dist`, histórico Git nem credenciais.
3. Use Node.js 24 LTS (o pacote foi testado em Node 24.24.0) e execute:

```bash
npm ci
npm run build
npm run test
npm run test:core
npm run dev
```

O teste independente `test:core` usa APIs de Node.js 22.15+; recomendamos Node 24 para todo o fluxo. Não altere `erasableSyntaxOnly` nem substitua a compilação por Vite sozinho para ocultar erros. O build executa TypeScript antes de empacotar.

## Marcenaria: como usar

1. No editor 2D, abra o catálogo **Planejados** e selecione um modelo.
2. Para vários armários, em **Montagem de ambiente**, escolha I (linear), L ou U. Informe os módulos no trecho principal e nos laterais. As posições da prévia correspondem às da planta; escolha o ponto de inserção no editor. O primeiro módulo é a âncora. Cada módulo inserido é um móvel independente. Uma única operação insere todos e pode ser desfeita pelo undo.
3. Abra **Dimensões e frentes de cada módulo** para definir largura, altura e quantidade de portas, gavetas e prateleiras de cada armário automático. Profundidade e materiais do conjunto são compartilhados. Para variar outros parâmetros, edite os móveis individualmente depois da inserção.
4. Para um móvel individual, mantenha **Individual**. Ajuste o envelope em metros (por exemplo, 0,80 m) e, para liberdade individual de peças, selecione **Editar peças do armário atual** ou **Começar vazio** no editor livre.
5. Na elevação frontal, selecione uma peça, arraste em X/Y e arraste o ponto branco para redimensionar a partir do centro. Alterne o encaixe de 10 mm e o botão de ocultar frentes. Também é possível inserir, duplicar e excluir chapas, divisórias, prateleiras, portas e frentes de gavetas. Os campos individuais usam milímetros; X/Z são coordenadas do centro do móvel e Y é a altura do centro da peça. Use o campo Z para profundidade.
6. A prévia 3D mostra o que está sendo editado. A animação livre movimenta as portas e frentes de gavetas. O modo de prateleiras personalizadas do modelo automático continua disponível.
7. Exporte uma lista dimensional por CSV ou salve o modelo no catálogo pessoal. Para inserir ou salvar, o móvel não pode estar vazio nem conter peças fora de seu envelope. O aviso de intersecção entre peças é consultivo, pois alguns encaixes são intencionais.
8. Abra **Documentação → Marcenaria** para obter as projeções das peças livres. As vistas são esquemáticas, não um desenho de fabricação certificado. Use **Lista dimensional do pavimento (CSV)** para reunir as peças dos móveis incluídos nessa vista: peças livres, estimativas de gabinetes automáticos e pendências. As estimativas não substituem o detalhamento de fabricação; bancadas, cantos e painéis especiais automáticos são listados como pendentes.

**Importante:** as dimensões da montagem e forma I/L/U são limitadas ao modelo retangular. Não há encaixe automático em paredes, detecção geral de colisão com outros móveis, tampo contínuo, recortes especiais ou módulo de canto dedicado. Em modo livre ou com prateleiras personalizadas, o mesmo interior é repetido no conjunto; personalize cada armário depois da inserção. Gabinetes convertidos em peças são uma aproximação do modelo automático, não uma conversão exata de todos os detalhes. Gavetas livres têm apenas a frente, sem caixa, corrediça ou ferragem. A lista CSV é um inventário dimensional, não um plano de corte otimizado. Revise folgas, fita de borda, veio, ferragens, encaixes, segurança e medidas de obra antes de fabricar. A conversão automática de tampos especiais está desativada.

## Renderização e editor

- Prévia de marcenaria com antialias, DPR 2 (1,5 para conjuntos grandes), ambiente de luz e texturas procedurais compartilhadas com maior resolução para madeira e pedra; a reutilização reduz criação repetida de texturas.
- A vista geral dos pavimentos passa a usar a geometria de móveis planejados, em vez de caixas genéricas.
- Os quatro perfis gráficos existentes e exportação de render são mantidos. Use Alta qualidade ou Ultra conforme a GPU.
- Proteção do modal contra interação com o editor ao fundo, feedback de validação e foco inicial para teclado.
- Importação ativa simplificada para JSON, passando por serviço de validação. Exportação de projeto permanece JSON. Outros exportadores específicos existentes não foram removidos (documentos e imagens, por exemplo). Classes experimentais de pacote ARQPLAN foram mantidas no código, mas não integram o fluxo ativo.
- Corrigidos os erros TS1294 de construtores, cancelamento de importação ausente e checagem incompleta do build. Validação de geometria básica de paredes, ambientes e móveis na importação; não é um schema exaustivo.

## Validação em ambiente de desenvolvimento

- `npm ci`: instalação das dependências do lockfile bem-sucedida.
- `npm run build`: TypeScript e build Vite bem-sucedidos. Aviso não bloqueante sobre chunks maiores que 500 kB permanece.
- `npm run test`: 20 arquivos, 92 testes aprovados, incluindo três testes de integração de marcenaria (store, undo, persistência, JSON e documentos).
- `npm run test:core`: 15 testes independentes aprovados (layout I/L/U, dimensões distintas, orientações, limites, peças, prateleiras, sobreposição, exportação e cancelamento).
- Teste interativo: o painel abriu no navegador headless, mas o editor de produção não concluiu a carga de CSS por erro de rede `ERR_EMPTY_RESPONSE`. Não foi possível homologar o configurador ponta a ponta ou confirmar visualmente a nitidez no navegador e GPU reais. Execute a validação manual abaixo antes de publicar.

### Checklist de homologação manual

- [ ] Criar um projeto, desenhar e editar paredes e testar undo/redo.
- [ ] Abrir Planejados, testar um móvel individual, um L e um U; conferir a ordem, faces e dimensões.
- [ ] Alterar um módulo para outra largura e altura, inserir o conjunto e desfazer/refazer.
- [ ] Converter um armário em peças, ocultar as frentes, arrastar uma prateleira, editar profundidade, duplicar e excluir; inserir e editar novamente.
- [ ] Recarregar o projeto, exportar/importar JSON e conferir peças e lista dimensional.
- [ ] Verificar a documentação nas quatro vistas, o 3D, a vista de pavimentos e conferir renders em Alta qualidade e Ultra no computador de uso.
- [ ] Conferir projetos antigos e as funções de exportação existentes antes de mesclar em main.

## Evolução recomendada

Esta entrega implementa uma etapa do plano de evolução, não todas as fases. Prioridades seguintes: edição de peças diretamente no 3D e por múltiplas vistas; alinhamento a paredes, snapping de módulos, tampos especiais, nichos e recortes; módulos de cantos, ferragens e gavetas completas; plano de corte e orçamento de marcenaria por material; revisão de CAD 2D; materiais PBR, render realista e desempenho; documentação executiva auditada; gestão comercial, colaboração e integração de IA com backend e permissões. O roadmap original continua em `ROADMAP.md`. Não há promessa de cálculo estrutural, elétrico/hidráulico ou fabricação certificada nesta versão.
