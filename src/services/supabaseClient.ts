import { createClient, SupabaseClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL?.trim() || '';
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim() || '';

export const IS_SUPABASE_CONFIGURED = Boolean(url && anonKey);

export const supabase: SupabaseClient | null = IS_SUPABASE_CONFIGURED
  ? createClient(url, anonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    })
  : null;

export const ADMIN_PIN: string = (import.meta.env.VITE_ADMIN_PIN?.trim() || '2026');
