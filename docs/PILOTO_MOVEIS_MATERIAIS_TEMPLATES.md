# Piloto profissional — móveis, materiais e templates

Data da validação: 8 de dezembro de 2026.

## Diagnóstico da causa raiz

- O catálogo anterior era majoritariamente criado por `makeCatalog` com `modelFormat: procedural`. Muitos nomes e dimensões diferentes reutilizavam poucas geometrias, por isso a variedade nominal não se traduzia em variedade visual.
- O carregador GLTF, a clonagem por instância e a normalização de escala já funcionavam, mas quase nenhum item do catálogo apontava para um modelo externo local real.
- A prévia 3D dos templates ignorava o pipeline de móveis e desenhava todos os itens como `BoxGeometry`.
- Os templates eram derivados da mesma planta retangular de quatro ambientes; mudavam área e proporções, mas não constituíam projetos arquitetônicos independentes.
- As miniaturas eram ilustrações procedurais e não mostravam o modelo real entregue ao editor.

## Primeiro lote integrado

- 20 modelos reais Poly Haven em GLTF 1K, com 109 arquivos locais e 28.638.686 bytes.
- Buffers, mapas diffuse, ARM/roughness e normal permanecem ligados aos GLTF originais.
- 20 miniaturas oficiais locais em WebP.
- Licença CC0, autor, URL de origem e redistribuição ficam registrados no catálogo e no manifesto.
- O lote cobre sofás, poltronas, cadeiras, mesas, rack, armários, criado-mudo, estante, cama, escrivaninha, banqueta e conjunto externo.

Fontes: [API pública da Poly Haven](https://polyhaven.com/our-api), [licença oficial](https://polyhaven.com/license) e páginas individuais `https://polyhaven.com/a/<asset>` registradas em `polyhaven.ts`.

## Projeto piloto

O template `apartment-45` foi reconstruído como um apartamento brasileiro original de 45,36 m²:

- sala de estar e jantar;
- cozinha independente;
- lavanderia;
- dois dormitórios;
- circulação;
- banheiro;
- 11 paredes, 11 aberturas e 18 móveis;
- pisos de carvalho e porcelanato;
- nove definições GLTF reais no projeto.

Os demais templates continuam deliberadamente no gerador legado até a aprovação deste piloto.

## Validação executada

- Catálogo, manifesto e todas as dependências locais dos GLTF verificados por teste automatizado.
- Criação de cópia independente do template validada no navegador.
- Editor 2D e editor 3D abertos com 18 móveis e nove GLTF carregados.
- Buffers e texturas PBR confirmados na aba de recursos do navegador.
- Nenhum erro de console no fluxo de criação, visualização e exportação.
- Planta humanizada, planta técnica e vistas 3D geradas em `artifacts/`.
- `typecheck`, `lint`, 32 testes e build de produção aprovados.

## Limites desta entrega

- Este é o lote inicial de 20 ativos, não uma biblioteca final com centenas de modelos reais.
- Eletrodomésticos e louças do piloto ainda usam a geometria procedural existente.
- Não foi integrada uma biblioteca separada de HDRI ou materiais de piso/parede externos; os mapas PBR desta entrega pertencem aos modelos GLTF.
- A expansão dos demais templates deve ocorrer somente após avaliação visual e funcional do piloto.
