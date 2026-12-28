# ADR 0001 — Validação incremental sem substituir o modelo

Data: 28/12/2026. Estado: adotada nesta etapa.

## Contexto

Há projetos anteriores às coleções atuais. O filtro de hidratação exigia furniture mesmo quando a migração usava fallback vazio. A importação validava apenas IDs em coleções cuja renderização precisa de coordenadas e dimensões; pisos inativos só tinham seus arrays verificados.

## Decisão

Normalizar somente coleções ausentes, sem mutar entrada. Rejeitar coleções presentes com tipo inválido. Ampliar o schema de geometrias e validar estrutura vertical antes da prévia, incluindo coleções dos pavimentos armazenados. Preservar chave arqplan-projects e versão 12, pois não se altera a representação persistida.

## Consequências

Projetos legados válidos continuam recuperáveis; entradas geométricas cobertas deixam de chegar incompletas ao editor. Validação não é ainda completa: manter explícita a lacuna de campos/referências e da hidratação local. Quarentena e recuperação exigem próxima alteração própria, com testes de falha de armazenamento.

Sem novas dependências. Aceite: testes de compatibilidade, rejeição e projeto válido com dois pavimentos; TypeScript e build aprovados.
