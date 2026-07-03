/**
 * Chemin du endpoint de collecte des événements. Même origine que la PWA :
 * le service worker peut ainsi intercepter les POST échoués et les rejouer
 * via la Background Sync API (voir src/sw.ts). Le backend attendu est un
 * simple ingest append-only qui dédoublonne sur `event.id` puis exécute le
 * même reducer que le client.
 */
export const SYNC_ENDPOINT = "/api/sync/events";

/** Nom de la file Background Sync — partagé conceptuellement avec src/sw.ts. */
export const SYNC_QUEUE_NAME = "mathsvx-event-sync";
