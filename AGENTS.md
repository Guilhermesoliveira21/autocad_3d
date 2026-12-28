# Instruções de manutenção

## Escopo

Projeto ativo: planta-design. Preservar estrutura, ativos, formatos JSON e chave arqplan-projects. Não editar a cópia mkl como parte de uma correção no projeto ativo.

## Trabalho incremental

Começar pelos bloqueadores de AUDIT_REPORT.md. Manter regras de domínio fora da interface quando possível. Não adicionar dependências sem necessidade comprovada, desativar TypeScript, usar any/@ts-ignore para ocultar erros ou simular integrações. Preservar erasableSyntaxOnly.

Para cada alteração, registrar critérios de aceite, testes e limitações. Alterações no modelo persistido exigem compatibilidade/migração e testes. Não declarar fase validada enquanto seus bloqueadores permanecerem.

## Verificação

Executar npm run typecheck, npm run lint, npm test, npm run test:core e npm run build conforme o escopo. Testes visuais exigem ambiente CDP preparado; registrar ausência desse ambiente. Não executar scripts que modifiquem projetos pessoais sem isolar o perfil de teste.

Atualizar documentação de arquitetura, regras, auditoria, testes e limitações. Não fazer deploy nem publicar na main sem autorização.
