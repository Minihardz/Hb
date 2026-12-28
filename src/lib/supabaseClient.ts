import { createClient, SupabaseClient } from '@supabase/supabase-js';

// ผู้เล่น/ผู้พัฒนาสามารถตั้งค่าผ่าน .env (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)
// หรือใส่ค่าเชื่อมต่อ Supabase ด้านล่างโดยตรงเพื่อเปิดใช้งานแชทโลกข้ามเครื่องแบบ Realtime
const FALLBACK_SUPABASE_URL = '[ใส่_SUPABASE_URL_ของคุณ]';
const FALLBACK_SUPABASE_ANON_KEY = '[ใส่_ANON_KEY_ของคุณ]';

const envUrl = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim();
const envKey = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim();

export const SUPABASE_URL = envUrl || FALLBACK_SUPABASE_URL;
export const SUPABASE_ANON_KEY = envKey || FALLBACK_SUPABASE_ANON_KEY;

export function isSupabaseConfigured(): boolean {
  return (
    Boolean(SUPABASE_URL) &&
    Boolean(SUPABASE_ANON_KEY) &&
    !SUPABASE_URL.includes('[ใส่_') &&
    !SUPABASE_ANON_KEY.includes('[ใส่_') &&
    SUPABASE_URL.startsWith('http')
  );
}

let cachedClient: SupabaseClient | null = null;

export function getSupabaseClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!cachedClient) {
    cachedClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return cachedClient;
}
