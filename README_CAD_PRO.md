# Comandos CAD profissionais — ArqPlan Studio

Mantém o modelo de paredes e ambientes do ArqPlan, com fluxos de edição inspirados em CAD 2D. Não exige plugins ou novas dependências.

## TRIM — aparar

1. Abra **Modificar → TRIM**, ou use o comando `TR` / `TRIM` na caixa de comandos (F2).
2. No modo **Rápido**, paredes visíveis são limites potenciais. Passe o mouse sobre a parte indesejada: vermelho indica o recorte e verde indica geometria que permanece. Clique para cortar.
3. No modo **Por limites**, selecione as paredes que servirão como limites e confirme (Enter). Em seguida, clique nos trechos a cortar. Sem limites selecionados, a confirmação usa todos os limites visíveis.
4. Se o trecho estiver entre dois cruzamentos, o comando corta somente esse intervalo e divide a parede em segmentos.
5. Use **Linha de seleção (Fence)** ou **Janela de cruzamento** com dois cliques para editar várias paredes. Essa operação é atômica: se algum trecho candidato for inválido, nada é aplicado.
6. Segure Shift durante seleção individual para estender a ponta escolhida em direção a um limite. Ative **Considerar prolongamento dos limites** para usar a extensão matemática dos eixos.
7. O modo rápido mantém paredes sem cruzamentos por padrão. A exclusão sem interseção é opt-in, com proteção de vínculos.

## ORTHO — ortogonal

- F8 ou botão ORTHO alterna o modo, que restringe o movimento nos eixos horizontal e vertical (0°, 90°, 180° e 270°), inclusive na entrada numérica de ângulo.
- Shift inverte temporariamente a configuração; Alt libera o desenho. Solte a tecla para voltar à configuração.
- OSNAP pode refinar o ponto sem quebrar a direção ortogonal. O desenho de paredes, as alças das extremidades e os fluxos de medição respeitam a restrição. Guias e status facilitam a identificação.
- Shift no comando TRIM tem significado específico: estender.

## OFFSET — paralelas

1. Abra **Offset** ou execute `O` / `OFFSET` na caixa de comandos.
2. Escolha **Distância** (metros) ou **Por ponto**. Na opção distância, informe um valor maior que zero ou use **Medir distância na planta** e indique dois pontos.
3. Selecione a parede de origem. Mova o cursor para o lado desejado (ou para o ponto por onde passará a nova parede); veja a prévia e confirme com clique.
4. Distância fixa aceita referência **Entre eixos** ou **Vão livre entre faces**. Por ponto sempre usa o eixo.
5. O comando permanece ativo para escolher outra origem. Com **Múltiplos consecutivos**, a última cópia vira origem para criar paralelas sucessivas no mesmo comando.
6. Em **Opções de cópia**, selecione a camada de destino, cópia de aberturas ou apagar a origem. A opção apagar origem não permite perder portas, janelas ou componentes vinculados; pontos elétricos não são replicados.
7. Sobreposição colinear, geometria inválida e camada bloqueada são rejeitadas antes de confirmar. A prévia válida passa pela mesma validação da confirmação.

## Comandos e segurança

- Enter conclui (ou confirma os limites do TRIM); Esc sai do comando; U/Desfazer no painel usa o histórico do projeto. Cada recorte em lote é um passo único de undo.
- Opções digitáveis no comando TRIM: QUICK, STANDARD, FENCE, CROSSING, EDGE, ERASE, UNDO, EXIT.
- Opções digitáveis no OFFSET: valor numérico em metros, THROUGH, DISTANCE, MULTIPLE, ERASE, LAYER, UNDO, EXIT.
- Cômodos automáticos são recalculados quando a topologia das paredes muda. Vínculos que permanecem íntegros conservam a posição física. Cortes que eliminariam aberturas/componentes vinculados são bloqueados. Cortes intermediários reatribuirão vínculos ao fragmento correspondente.
- Não houve alteração no formato JSON dos projetos nem na chave de persistência.

## Escopo e limitações

A implementação utiliza segmentos retos de parede do modelo ArqPlan. Não implementa todos os tipos de entidades e opções do AutoCAD: arcos, círculos, splines, polilinhas/contornos fechados, UCS arbitrário, projeção 3D e todas as variantes de seleção não são contemplados. Fence/crossing usam dois pontos. ORTHO não é uma restrição paramétrica global de todos os móveis ou entidades do editor. Validação visual ponta a ponta depende de navegador Chromium/CDP operacional.

## Correção: ORTHO no redimensionamento de paredes conectadas

Com ORTHO **ON** (F8) e modo conectado habilitado, selecione uma parede na vista 2D e arraste o corpo ou uma alça da extremidade:
- O movimento segue o eixo dominante. Paredes horizontais/verticais conectadas mantêm seus respectivos eixos, inclusive segmentos colineares e divisórias com junções em T.
- Ao subir a base de dois ambientes lado a lado, a linha inferior inteira acompanha o movimento, e as divisórias verticais encurtam sem inclinar. Ao deslocar a lateral, os limites horizontais se ajustam.
- A prévia usa a geometria no início do gesto; não acumula deslocamentos entre eventos. O histórico continua sendo um passo por gesto, com recálculo dos cômodos ao confirmar. Também vale para as setas do teclado e edição das dimensões/coordenadas.
- Se o movimento violar o comprimento mínimo, os vínculos em T, uma camada bloqueada ou o espaço de uma abertura, a alteração é rejeitada sem aplicar uma geometria parcial.
- Com ORTHO OFF, o arraste permanece livre como anteriormente. Shift ou Alt podem liberar temporariamente o ORTHO durante o arraste, conforme os atalhos já existentes. O modo conectado permanece configurável.
- Paredes que já estavam inclinadas em um projeto são preservadas; ligar ORTHO não é um comando de retificação retroativa. A restrição de conexão é para paredes retas em 2D, não para todos os objetos ou curvas.
