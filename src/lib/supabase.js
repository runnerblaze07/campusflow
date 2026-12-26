import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

let client = null;

if (
  typeof supabaseUrl === 'string' &&
  supabaseUrl.startsWith('http') &&
  typeof supabaseAnonKey === 'string' &&
  supabaseAnonKey.length > 10
) {
  try {
    client = createClient(supabaseUrl, supabaseAnonKey);
  } catch (err) {
    console.warn('CampusFlow: Failed to initialize Supabase client, using local fallback.', err);
    client = null;
  }
} else {
  console.warn(
    'CampusFlow: VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing/invalid. Running in local fallback mode.'
  );
}

export const supabase = client;
