/* ==========================================================================
   REPUBLIC OF XYQELTH — lib/rpc.ts
   Typed helper for calling security-definer database functions. The
   hand-written Database types in types/database.ts document the shapes;
   this helper keeps the call sites clean while preserving strict errors.
   ========================================================================== */

import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

export interface RpcResult<T = unknown> {
  data: T | null;
  error: { message: string; code?: string } | null;
}

export async function rpcCall<T = unknown>(
  supabase: SupabaseClient<Database>,
  fn: string,
  args?: Record<string, unknown>
): Promise<RpcResult<T>> {
  // Call rpc() as a METHOD — extracting it first would lose `this` and the
  // client would crash with "Cannot read properties of undefined (reading 'rest')".
  const res = (await supabase.rpc(fn as never, (args ?? {}) as never)) as unknown as {
    data: unknown;
    error: { message: string; code?: string } | null;
  };
  return { data: res.data as T | null, error: res.error };
}

/** supabase-js returns scalar/table functions as single-row arrays — unwrap. */
export function unwrapSingle<T>(data: T | T[] | null | undefined): T | null {
  if (data === null || data === undefined) return null;
  if (Array.isArray(data)) return (data[0] as T) ?? null;
  return data;
}
