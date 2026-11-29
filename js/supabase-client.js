// Webi Supabase browser client.
// Replace these values with Supabase > Project Settings > API.
// Only the publishable/anon key belongs in browser code. Never use a service_role key here.
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
const SUPABASE_URL = "YOUR_SUPABASE_PROJECT_URL";
const SUPABASE_PUBLISHABLE_KEY = "YOUR_SUPABASE_PUBLISHABLE_KEY";
export const isSupabaseConfigured = !SUPABASE_URL.startsWith("YOUR_") && !SUPABASE_PUBLISHABLE_KEY.startsWith("YOUR_");
const unavailable = () => Promise.reject(new Error("Webi Supabase is not configured yet. Add the project URL and publishable key in js/supabase-client.js."));
const fallback = {
  auth: {
    getUser: async () => ({data:{user:null},error:null}),
    onAuthStateChange: () => ({data:{subscription:{unsubscribe(){}}}}),
    signUp: unavailable, signInWithPassword: unavailable, signOut: unavailable,
    resetPasswordForEmail: unavailable, updateUser: unavailable
  },
  rpc: unavailable,
  from: () => ({select:unavailable,insert:unavailable,update:unavailable,delete:unavailable})
};
if (!isSupabaseConfigured) console.warn("Webi: configure Supabase URL and publishable key in js/supabase-client.js");
export const supabase = isSupabaseConfigured ? createClient(SUPABASE_URL,SUPABASE_PUBLISHABLE_KEY,{
  auth:{autoRefreshToken:true,persistSession:true,detectSessionInUrl:true}
}) : fallback;
