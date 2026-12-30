# Limitações conhecidas

A Fase 1 continua em desenvolvimento. A entrega atual valida correções delimitadas, não homologa o SaaS completo.

- Validação de importação ainda é parcial: pontos/circuitos elétricos, materiais, documentação, referências e propriedades adicionais exigem contratos completos.
- Hidratação local valida envelopes/coleções, não cada entidade; entradas descartadas não têm quarentena recuperável.
- Escrita local depende de localStorage/IndexedDB, sem confirmação durável unificada, recuperação ou resolução de conflitos entre abas.
- 25 avisos de lint permanecem; strict não está habilitado em tsconfig.app.json.
- Editor e store têm alto acoplamento e assinaturas amplas de estado.
- Embaçamento 3D não foi reproduzido visualmente nesta etapa. Não há homologação em RTX 3060, 4K/8K ou múltiplos navegadores.
- Render Studio oferece até 4K na interface. Não há path tracing, iluminação global física ou panorama homologados.
- Marcenaria e arquivos de produção exigem revisão dimensional. CSV não equivale a plano de corte otimizado ou CNC validado.
- Exportações não foram reabertas em leitores externos nesta etapa; PDF humanizado incorpora imagem raster.
- Testes de navegador existentes dependem de Chrome CDP local indisponível na porta 9224 durante a revisão.
- Não há backend SaaS, autenticação real, multi-tenancy, billing, portal do cliente ou integração de IA validados.
- A cópia mkl/ArqPlan_Studio_PRO_01 foi identificada, mas não alterada nem auditada como produto ativo.

- As três revisões delegadas ficaram bloqueadas sem retorno de leitura; a auditoria especializada independente não foi concluída.
- Exportação coletiva de peças não integra a verificação de sobreposição de freeParts.ts; não deve ser tratada como validação de fabricação.
- Trocar de pavimento limpa o histórico de undo/redo; histórico global entre pisos não está implementado.

## Comandos CAD
A edição contempla paredes retas 2D, não todos os tipos de entidade, opções de AutoCAD, UCS arbitrário, contornos contínuos ou projeção 3D. Fence e crossing usam dois pontos. ORTHO não restringe todas as ferramentas de decoração. O recorte de vínculos é bloqueado deliberadamente. Teste visual em navegador/CDP permanece pendente neste ambiente.

## Restrições de movimento ORTHO
A restrição conserva o eixo das paredes originalmente cardinais e as junções L/T/colineares reconhecidas no modelo; não corrige automaticamente uma diagonal antiga, não constitui solucionador paramétrico de toda a planta e não aplica restrições aos móveis/áreas manuais. Com modo conectado desativado, a propagação a paredes vizinhas é intencionalmente desativada. A validação visual no navegador continua pendente.
