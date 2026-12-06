// Traduz as mensagens de erro do Supabase para português simples.
export function traduzirErro(error) {
  const msg = (error?.message || '').toLowerCase()
  if (msg.includes('invalid login credentials')) return 'E-mail ou senha incorretos.'
  if (msg.includes('email not confirmed')) return 'Confirme seu e-mail antes de entrar. Procure o link na sua caixa de entrada.'
  if (msg.includes('already registered') || msg.includes('already been registered')) return 'Este e-mail já tem conta. Tente entrar.'
  if (msg.includes('at least') && msg.includes('characters')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (msg.includes('valid email') || msg.includes('invalid format')) return 'Digite um e-mail válido.'
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Muitas tentativas seguidas. Espere um minuto e tente de novo.'
  if (msg.includes('failed to fetch') || msg.includes('network')) return 'Sem conexão com o servidor. Confira sua internet.'
  return 'Algo deu errado. Tente de novo.'
}
