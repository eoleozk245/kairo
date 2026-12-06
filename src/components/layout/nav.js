// Lista única das telas: o menu lateral e as abas do celular leem daqui.
export const MAIN_ITEMS = [
  { to: '/', label: 'Dashboard', icon: 'dashboard', end: true },
  { to: '/cronometro', label: 'Cronômetro', icon: 'timer' },
  { to: '/materias', label: 'Matérias', icon: 'book' },
  { to: '/cronograma', label: 'Cronograma', icon: 'calendar' },
  { to: '/anotacoes', label: 'Anotações', icon: 'note' },
  { to: '/metas', label: 'Metas', icon: 'target' },
  { to: '/conquistas', label: 'Conquistas', icon: 'trophy' },
  { to: '/enem', label: 'Enem', icon: 'flag' },
]

export const SETTINGS_ITEM = { to: '/configuracoes', label: 'Configurações', icon: 'sliders' }

// No celular: 4 abas fixas + "Mais" (que guarda o resto)
export const TAB_ITEMS = [
  { to: '/', label: 'Início', icon: 'dashboard', end: true },
  { to: '/cronometro', label: 'Cronômetro', icon: 'timer' },
  { to: '/materias', label: 'Matérias', icon: 'book' },
  { to: '/cronograma', label: 'Cronograma', icon: 'calendar' },
]

export const MORE_ITEMS = [
  { to: '/anotacoes', label: 'Anotações', hint: 'Resumos e dúvidas por matéria', icon: 'note' },
  { to: '/metas', label: 'Metas', hint: 'Semana, mês e meta diária', icon: 'target' },
  { to: '/conquistas', label: 'Conquistas', hint: 'Nível, XP e medalhas', icon: 'trophy' },
  { to: '/enem', label: 'Enem', hint: 'Contagem regressiva e plano', icon: 'flag' },
  { to: '/configuracoes', label: 'Configurações', hint: 'Perfil, estudo e aparência', icon: 'sliders' },
]

export const MORE_PATHS = ['/mais', ...MORE_ITEMS.map((i) => i.to)]
