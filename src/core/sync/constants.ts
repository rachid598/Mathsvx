// Sans serveur configuré, les sauvegardes restent exclusivement locales.
const endpoint = import.meta.env.VITE_SYNC_ENDPOINT as string | undefined;
export const SYNC_ENDPOINT = endpoint && /^\/[\w./-]+$/.test(endpoint) && !endpoint.startsWith("//")
  ? endpoint : null;
export const SYNC_QUEUE_NAME = "mathsvx-event-sync";
