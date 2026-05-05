import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { ENV } from "./_core/env";

let _client: SupabaseClient | null = null;

function getSupabaseAdmin(): SupabaseClient {
  if (!_client) {
    const url = ENV.supabaseUrl;
    const key = ENV.supabaseServiceRoleKey;
    if (!url || !key) {
      throw new Error(
        "Supabase storage not configured: set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY"
      );
    }
    _client = createClient(url, key, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  }
  return _client;
}

function normalizeKey(relKey: string): string {
  return relKey.replace(/^\/+/, "");
}

export async function storagePut(
  relKey: string,
  data: Buffer | Uint8Array | string,
  contentType = "application/octet-stream"
): Promise<{ key: string; url: string }> {
  const client = getSupabaseAdmin();
  const bucket = ENV.supabaseStorageBucket;
  const key = normalizeKey(relKey);
  const body =
    typeof data === "string" ? Buffer.from(data, "utf-8") : Buffer.from(data);

  const { error } = await client.storage.from(bucket).upload(key, body, {
    contentType,
    upsert: true,
  });

  if (error) {
    throw new Error(`Storage upload failed: ${error.message}`);
  }

  const { data: pub } = client.storage.from(bucket).getPublicUrl(key);
  return { key, url: pub.publicUrl };
}

export async function storageGet(
  relKey: string
): Promise<{ key: string; url: string }> {
  const client = getSupabaseAdmin();
  const bucket = ENV.supabaseStorageBucket;
  const key = normalizeKey(relKey);
  const { data: pub } = client.storage.from(bucket).getPublicUrl(key);
  return { key, url: pub.publicUrl };
}
