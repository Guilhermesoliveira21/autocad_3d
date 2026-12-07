import { Box, Building2, CircuitBoard, Cuboid, Droplets, GraduationCap, Lamp, Layers3, Library, Palette, PenTool, Ruler, Sofa, Sparkles } from 'lucide-react'

export const audiences = [
  { icon: PenTool, title: 'Arquitetos', text: 'Criação e apresentação de projetos arquitetônicos.' },
  { icon: Building2, title: 'Engenheiros', text: 'Planejamento de ambientes e estimativas de materiais.' },
  { icon: Palette, title: 'Designers de interiores', text: 'Decoração, mobiliário e visualização tridimensional.' },
  { icon: GraduationCap, title: 'Estudantes', text: 'Aprendizado e desenvolvimento de projetos acadêmicos.' },
]

export const marketingFeatures = [
  { icon: Ruler, title: 'Editor arquitetônico 2D', text: 'Desenhe paredes, ambientes, portas e janelas com medidas precisas.', benefit: 'Mais controle desde o primeiro traço.', status: 'available', size: 'wide' },
  { icon: Cuboid, title: 'Visualização em 3D', text: 'Explore volumes, mobiliário e acabamentos sem sair do projeto.', benefit: 'Entenda o espaço antes de executar.', status: 'available', size: 'tall' },
  { icon: Sofa, title: 'Móveis e decoração', text: 'Organize o ambiente com um catálogo visual.', benefit: 'Teste composições rapidamente.', status: 'available' },
  { icon: Layers3, title: 'Móveis planejados', text: 'Configure dimensões, módulos e acabamentos.', benefit: 'Adapte cada peça ao ambiente.', status: 'available' },
  { icon: Library, title: 'Pisos e materiais', text: 'Aplique pisos e crie materiais personalizados.', benefit: 'Compare alternativas com contexto.', status: 'available', size: 'wide' },
  { icon: CircuitBoard, title: 'Planejamento elétrico', text: 'Posicione tomadas, interruptores e circuitos.', benefit: 'Concentre informações técnicas.', status: 'available' },
  { icon: Droplets, title: 'Planejamento hidráulico', text: 'Organização visual de pontos e percursos hidráulicos.', benefit: 'Planeje instalações no mesmo projeto.', status: 'planned' },
  { icon: Lamp, title: 'Iluminação avançada', text: 'Cenas, luminárias e simulação de luz.', benefit: 'Avalie a atmosfera de cada ambiente.', status: 'planned' },
  { icon: Sparkles, title: 'Renderização avançada', text: 'Imagens de apresentação com maior realismo.', benefit: 'Comunique a proposta com clareza.', status: 'planned' },
  { icon: Box, title: 'Gerenciamento de projetos', text: 'Crie, pesquise, duplique e reabra projetos salvos.', benefit: 'Mantenha seu trabalho organizado.', status: 'available' },
]

export const steps = [
  ['01', 'Crie seu projeto', 'Comece do zero e defina o ponto de partida.'],
  ['02', 'Desenhe sua planta', 'Modele ambientes, paredes, portas e janelas.'],
  ['03', 'Personalize os ambientes', 'Experimente móveis, planejados, pisos e materiais.'],
  ['04', 'Visualize o resultado', 'Alterne entre 2D e 3D e exporte um backup do projeto.'],
] as const

export const showcaseTabs = ['Planta 2D', 'Visualização 3D', 'Móveis planejados', 'Materiais', 'Elétrica', 'Hidráulica'] as const

export const footerGroups = [
  { title: 'Produto', links: [['Recursos', '/recursos'], ['Planos', '/planos'], ['Demonstração', '/demo']] },
  { title: 'Público', links: [['Arquitetos', '/#publico'], ['Engenheiros', '/#publico'], ['Designers', '/#publico'], ['Estudantes', '/#publico']] },
  { title: 'Empresa', links: [['Sobre', '/sobre'], ['Contato', '/contato']] },
  { title: 'Legal', links: [['Termos de uso', '/termos'], ['Privacidade', '/privacidade']] },
] as const
