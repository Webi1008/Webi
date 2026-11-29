// Webi Supabase browser client.
// Only the publishable/anon key belongs in browser code. Never use a service_role or secret key here.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const SUPABASE_URL = "https://bwpueqewxcucuhltxxcj.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_389ksmHgbtzW1-OHqjrbEQ_BQ2PL4qX";

export const isSupabaseConfigured =
  !SUPABASE_URL.startsWith("YOUR_") &&
  !SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_");

const unavailable = () =>
  Promise.reject(
    new Error("Webi Supabase is not configured yet. Check js/supabase-client.js.")
  );

const fallback = {
  auth: {
    getUser: async () => ({ data: { user: null }, error: null }),
    onAuthStateChange: () => ({
      data: { subscription: { unsubscribe() {} } }
    }),
    signUp: unavailable,
    signInWithPassword: unavailable,
    signOut: unavailable,
    resetPasswordForEmail: unavailable,
    updateUser: unavailable
  },
  rpc: unavailable,
  from: () => ({
    select: unavailable,
    insert: unavailable,
    update: unavailable,
    delete: unavailable
  })
};

if (!isSupabaseConfigured) {
  console.warn("Webi: configure Supabase URL and publishable key in js/supabase-client.js");
}

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: true
      }
    })
  : fallback;
