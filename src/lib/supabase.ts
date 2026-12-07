import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || 'https://rzflicaacmdoupwhehlj.supabase.co';
const SUPABASE_PUBLISHABLE_KEY =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_otze_3awN59jY9MAt2LvCw_Cp8Zg_rA';

export const supabase = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);
