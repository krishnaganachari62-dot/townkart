import { createClient } from '@supabase/supabase-js';
import { env } from './env.js';

let supabaseClient = null;

export function getSupabaseClient() {
  if (env.dataMode !== 'supabase') {
    return null;
  }
  if (!env.supabaseUrl || !env.supabaseServiceRoleKey) {
    throw new Error(
      'DATA_MODE=supabase requires SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in backend/.env'
    );
  }
  if (!supabaseClient) {
    supabaseClient = createClient(env.supabaseUrl, env.supabaseServiceRoleKey, {
      auth: { persistSession: false },
    });
  }
  return supabaseClient;
}
