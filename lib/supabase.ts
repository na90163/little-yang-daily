import { createClient } from "@supabase/supabase-js";

const url = "https://supabase.co";
const key = "你的_anon_public_金鑰";

export const supabase = createClient(url, key);
