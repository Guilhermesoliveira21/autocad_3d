# Arquitetura — estado observado em 28/12/2026

Aplicação Vite/React/TypeScript existente, mantida incrementalmente. Rotas lazy em src/app/router; shells públicos/dashboard e editor em AppRoot.tsx. Não existe backend SaaS neste repositório.

## Fluxo de dados

Editor 2D (Konva) e visualização 3D (React Three Fiber/Three.js) compartilham entidades em src/store.ts (Zustand). O middleware persist grava arqplan-projects, versão 12. Materiais e modelos locais utilizam IndexedDB. O projeto raiz contém as coleções do pavimento ativo; vertical.levels guarda o conteúdo dos demais pavimentos. Áreas/terrenos pertencem ao projeto.

ImportExchangeService → JsonProjectImporter → validateProject → prévia → store.importProject. Nesta etapa a validação foi ampliada para cotas, trajetos, aberturas e pavimentos. A hidratação local ainda faz validação apenas do envelope e das coleções; não equivale ao schema completo de domínio.

## Limites arquiteturais

AppRoot.tsx (2375 linhas) e store.ts concentram interface, comandos, migração e regras. AppRoot e Editor2D assinam o store inteiro. Extrair repositório de persistência, comandos e seletores por domínio progressivamente, preservando histórico e formato salvo.

O cliente Axios em src/services/api/client.ts apenas prepara chamadas. Não implica autenticação, API implantada, RBAC ou isolamento de organizações.

## Decisão desta etapa

Manter React, Konva, Three.js, Zustand e a chave/versão da persistência. Coleções ausentes de projetos antigos recebem arrays vazios sem mutar o objeto de entrada. Coleções explicitamente corrompidas não são convertidas silenciosamente em arrays vazios. Ver docs/adr/0001-validacao-incremental.md.

## Edição CAD de paredes
O domínio em `features/walls/wallGeometry.ts` concentrou planejamento de TRIM, recorte/split de segmentos, validação de offset, restrição ortogonal e encaixe de objetos no eixo. Os painéis `features/cad/CadCommandPanels.tsx` e a máquina de estados em `Editor2D.tsx` controlam interação e prévias. A store executa a mudança atômica, histórico e sincronização de ambientes. Não altera persistência.

## ORTHO na edição de paredes conectadas
O módulo `features/walls/orthoMovement.ts` resolve os deslocamentos independentes dos grupos de coordenadas X/Y. Liga as extremidades coincidentes e o eixo constante de paredes cardinais, e trata extremidade sobre interior de parede (junção T). Usa a geometria original de cada interação para calcular a prévia absoluta; a store mantém undo/redo e sincroniza ambientes na confirmação. O arraste livre anterior permanece no caminho OFF.
