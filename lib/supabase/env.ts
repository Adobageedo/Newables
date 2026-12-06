// Public Supabase settings. Written as literal `process.env.NEXT_PUBLIC_*`
// reads so Next inlines them in the browser bundle. Only the publishable
// (anon) key is ever used: RLS does the access control.
export function supabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY",
    );
  }
  return { url, key };
}
