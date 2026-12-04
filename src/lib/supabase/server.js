import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

// Server component / route handler client. Reads/writes the auth cookie so
// RLS-scoped queries run as the signed-in user.
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component without a mutable response —
            // middleware already refreshes the session, so this is safe to ignore.
          }
        },
      },
    }
  );
}
