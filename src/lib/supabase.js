import { createClient } from '@supabase/supabase-js'

// As chaves vêm do arquivo .env (nunca ficam no código).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && key)

// PKCE: no login com Google o retorno vem como ?code=... na URL (e não no #),
// assim não bate de frente com as rotas do HashRouter.
export const supabase = supabaseConfigured ? createClient(url, key, { auth: { flowType: 'pkce' } }) : null
