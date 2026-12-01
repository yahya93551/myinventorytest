import { createClient, type SupabaseClient } from "@supabase/supabase-js";

type SupabaseConfig = {
  url: string | undefined;
  key: string | undefined;
  errorMessage: string;
  auth?: {
    persistSession: boolean;
  };
};

export function createLazySupabaseClient(config: SupabaseConfig): SupabaseClient {
  let client: SupabaseClient | undefined;

  return new Proxy({} as SupabaseClient, {
    get(_target, property) {
      if (!client) {
        if (!config.url || !config.key) {
          throw new Error(config.errorMessage);
        }

        client = createClient(config.url, config.key, config.auth ? { auth: config.auth } : undefined);
      }

      const value = Reflect.get(client, property, client) as unknown;
      return typeof value === "function" ? value.bind(client) : value;
    },
  });
}
