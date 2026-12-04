import type { OpeningDefinition, OpeningKind } from '../../types'

const opening = (id: string, kind: OpeningKind, name: string, model: string, width: number, height: number, sillHeight: number, material: string, color: string, leaves = 1): OpeningDefinition => ({ id, kind, name, model, width, height, sillHeight, material, color, leaves })
export const OPENINGS_CATALOG: OpeningDefinition[] = [
  opening('door-wood', 'door', 'Porta tradicional', 'Giro', .8, 2.1, 0, 'Madeira', '#9b704b'),
  opening('door-white', 'door', 'Porta branca', 'Giro', .8, 2.1, 0, 'MDF', '#eeeae1'),
  opening('door-glass', 'door', 'Porta de vidro', 'Giro', .9, 2.1, 0, 'Vidro', '#a9d4d7'),
  opening('door-slide', 'door', 'Porta de correr', 'Deslizante', 1.2, 2.1, 0, 'Madeira', '#b58b65'),
  opening('door-pivot', 'door', 'Porta pivotante', 'Pivotante', 1, 2.1, 0, 'Madeira', '#76533b'),
  opening('door-double', 'door', 'Porta dupla', 'Duas folhas', 1.6, 2.1, 0, 'Madeira', '#a47955', 2),
  opening('door-balcony', 'door', 'Porta de varanda', 'Deslizante', 2, 2.1, 0, 'Alumínio e vidro', '#b8d7da', 2),
  opening('door-folding', 'door', 'Porta sanfonada', 'Sanfonada', .7, 2.1, 0, 'PVC', '#e5e2db', 4),
  opening('window-slide', 'window', 'Janela de correr', 'Deslizante', 1.2, 1.2, 1, 'Alumínio', '#b7d5da', 2),
  opening('window-double', 'window', 'Janela 2 folhas', 'Duas folhas', 1.2, 1.2, 1, 'Madeira', '#b7d5da', 2),
  opening('window-four', 'window', 'Janela 4 folhas', 'Quatro folhas', 2, 1.2, 1, 'Alumínio', '#acd0d5', 4),
  opening('window-awning', 'window', 'Janela maxim-ar', 'Maxim-ar', .8, .8, 1.4, 'Alumínio', '#b9d8dc'),
  opening('window-fixed', 'window', 'Janela fixa', 'Fixa', 1.5, 1.2, .9, 'Alumínio', '#a7d2d8'),
  opening('window-panoramic', 'window', 'Janela panorâmica', 'Fixa', 2.4, 1.5, .6, 'Alumínio', '#a3d0d6', 3),
  opening('window-bath', 'window', 'Janela de banheiro', 'Basculante', .6, .6, 1.5, 'Alumínio', '#c2d5d5'),
  opening('window-bedroom', 'window', 'Janela de dormitório', 'Deslizante', 1.5, 1.2, 1, 'Alumínio', '#b4d4d8', 2),
]
export const getOpeningDefinition = (id: string) => OPENINGS_CATALOG.find(item => item.id === id)
