import { localBackend } from "./local";
import { supabaseBackend } from "./supabase";
import type { Backend } from "./types";

export const backend: Backend = process.env.NEXT_PUBLIC_SUPABASE_URL ? supabaseBackend : localBackend;
export type { Backend };
