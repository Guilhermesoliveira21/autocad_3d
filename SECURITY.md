# Segurança — estado local

O aplicativo é uma demonstração local. Rotas do editor não constituem controle de acesso. Não há autenticação de servidor, RBAC, multi-tenancy, auditoria remota ou isolamento entre organizações implementados.

## Proteções existentes e verificadas em código

Importação JSON limita arquivo a 25 MB, profundidade a 64 e complexidade a 500 mil nós. Rejeita chaves reservadas e IDs repetidos. A etapa atual amplia validação geométrica, mas não valida integralmente todos os campos, referências ou recursos externos. Modelos locais exigem GLB/glTF autocontido e têm limite de 50 MB.

Nunca colocar segredos em VITE_: fazem parte do bundle público. Não registrar projetos de clientes, credenciais ou tokens em logs.

## Pendências antes de uso SaaS

Persistência precisa de recuperação/quarentena e tratamento verificável de indisponibilidade/quota. Validar todos os domínios e referências de importação. Implementar backend com autorização em cada recurso e testes de isolamento por organização antes de disponibilizar contas reais. Definir backups/restauração e proteção de uploads.

Não foi realizada análise de vulnerabilidades das dependências nem auditoria externa de segurança. Esta revisão não certifica segurança de produção.
