import { createClient } from "@supabase/supabase-js";

const envUrl = typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_URL : undefined;
const envKey =
  typeof import.meta !== "undefined" ? import.meta.env?.VITE_SUPABASE_ANON_KEY : undefined;

export const isSupabaseConfigured = Boolean(envUrl && envKey);

if (!isSupabaseConfigured && typeof import.meta !== "undefined" && import.meta.env?.DEV) {
  console.warn(
    "[Supabase] VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY is missing; running in offline placeholder mode."
  );
}

const supabaseUrl = envUrl || "https://placeholder-offline.supabase.co";
const supabaseAnonKey = envKey || "placeholder-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
