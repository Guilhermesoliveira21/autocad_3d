# Relatório de testes — 28/12/2026

## Linha de base e resultado

| Verificação | Antes | Após as correções |
|---|---|---|
| npm run typecheck | Aprovado | Aprovado |
| npm test | 20 arquivos / 92 testes aprovados | 21 arquivos / 115 testes aprovados |
| npm run test:core | 15 aprovados | 15 aprovados |
| npm run lint | Saída 0, 25 avisos | Saída 0, mesmos 25 avisos |
| npm run build | Aprovado; chunks grandes | Aprovado; chunks grandes |
| git diff --check | Árvore inicialmente limpa | Aprovado na revisão do código |

Nenhum teste executado reprovou. Foram adicionados 23 casos Vitest. Os avisos de lint não foram suprimidos.

## Casos novos

Compatibilidade local de seis coleções opcionais, preservação da entrada e rejeição de null/objeto em coleções; cotas/trajetos/aberturas incompletos ou inválidos; atributos adicionais preservados; IDs repetidos; estrutura vertical inválida; geometria corrompida em piso inativo; projeto válido com dois pisos; envelopes verticais null/false/número/string/nível nulo.

Arquivos: src/features/projects/persistence.test.ts e src/features/import-export/validators/projectValidator.test.ts.

## Não executado / limitações

npm ci não executado: node_modules e lockfile existentes foram preservados; portanto não há evidência de instalação limpa nesta entrega. Dependências não foram alteradas.

Não foram executados testes E2E/visuais de navegador, stress GPU, nem reabertura de PDF/DXF/XLSX em leitores externos. A consulta ao Chrome CDP em 127.0.0.1:9224 falhou tanto no ambiente restrito quanto após autorização; não havia endpoint disponível. Os scripts existentes não foram executados contra dados pessoais.

Aprovação dos testes unitários não significa homologação do produto completo, de fabricação ou de segurança SaaS.
