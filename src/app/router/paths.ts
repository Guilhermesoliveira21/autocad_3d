export const paths = {
  home: '/', features: '/recursos', pricing: '/planos', about: '/sobre', contact: '/contato', terms: '/termos', privacy: '/privacidade', demo: '/demo',
  login: '/login', register: '/cadastro', forgotPassword: '/esqueci-minha-senha', resetPassword: '/redefinir-senha',
  dashboard: '/app', projects: '/app/projetos', newProject: '/app/projetos/novo', templates: '/app/templates', materials: '/app/materiais', favorites: '/app/favoritos', gallery: '/app/galeria', subscription: '/app/assinatura', settings: '/app/configuracoes', help: '/app/ajuda',
  project: (projectId: string) => `/app/projetos/${projectId}`,
  template: (templateId: string) => `/app/templates/${templateId}`,
  editor: (projectId: string, view: '2d' | '3d' | 'render' = '2d') => `/editor/${projectId}/${view}`,
  projectPreview: (projectId: string) => `/projeto/${projectId}/visualizar`,
} as const
