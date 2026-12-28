# Desempenho

## Evidências desta etapa

Build de produção aprovado com 3186 módulos transformados. Maiores chunks após correções: OrbitControls ~934,25 kB e EditorPage ~599,06 kB antes de gzip. O Vite mantém aviso acima de 500 kB; o limite não foi aumentado para ocultá-lo.

AppRoot e Editor2D assinam todo o Zustand; interações e alterações não relacionadas podem invalidar componentes grandes. Separar seletores e medir com React Profiler antes/depois.

## Renderização

Perfis existentes: performance DPR 1, balanced 1,25, high 1,5, ultra 2. Perfis high/ultra usam N8AO em resolução completa e SMAA; o renderer usa ACES/sRGB. Configuração não substitui validação visual. Resolução declarada de texturas não garante resolução dos assets carregados.

Não há benchmark novo de FPS, GPU ou memória nesta entrega. O monitor existente coleta métricas, mas o Chrome CDP esperado pelos scripts não estava disponível.

## Protocolo pendente

Comparar mesma câmera/projeto em DPR do sistema 1/1,5/2; registrar tamanho CSS, drawing buffer, composição, capturas e dimensões do arquivo exportado. Medir FPS, frame time, draw calls, geometrias/texturas e memória após alternar projetos e importar/exportar. Validar perda/recuperação de contexto e uso prolongado antes de afirmar correção do embaçamento.

## Inspeção da captura

A implementação instalada de EffectComposer.setSize lê o drawing buffer do renderer para configurar buffers e passes. RenderCapture ajusta DPR para 1 durante exportação e restaura DPR/tamanho ao final. Não há evidência estática de duplicação de DPR nesse caminho; é necessário medir o resultado no navegador antes de alterar o pipeline.
