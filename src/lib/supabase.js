import { createClient } from '@supabase/supabase-js'

// As chaves vêm do arquivo .env (nunca ficam no código).
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_ANON_KEY

export const supabaseConfigured = Boolean(url && key)
export const supabase = supabaseConfigured ? createClient(url, key) : null
