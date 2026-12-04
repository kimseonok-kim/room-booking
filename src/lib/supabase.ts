import { createClient, type SupabaseClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

/** 환경 변수가 없으면 null — App에서 설정 안내 화면을 보여준다 */
export const supabase: SupabaseClient | null =
  url && anonKey ? createClient(url, anonKey) : null
