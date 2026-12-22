import { afterEach, expect, it, vi } from "vitest";
import { trySyncNow } from "./syncEngine";
import { markEventsSynced } from "../store/eventLog";

vi.mock("./constants", () => ({ SYNC_ENDPOINT: "/api/sync/events" }));
vi.mock("../store/eventLog", () => ({
  getUnsyncedEvents: async () => [{ id: "a" }, { id: "b" }],
  markEventsSynced: vi.fn(),
}));

afterEach(() => {
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

it("ignore les réponses non acquittées, y compris les pages HTML en HTTP 200", async () => {
  for (const response of [
    new Response("<html/>", { headers: { "Content-Type": "text/html" } }),
    new Response("", { headers: { "Content-Type": "application/json" } }),
    Response.json({ acceptedIds: ["a"] }, { status: 202 }),
    Response.json({ ok: true }), Response.json({ acceptedIds: ["a", 1] }),
  ]) {
    vi.stubGlobal("fetch", async () => response);
    await trySyncNow();
  }
  expect(markEventsSynced).not.toHaveBeenCalled();
});

it("n'acquitte que les identifiants confirmés appartenant au lot", async () => {
  vi.stubGlobal("fetch", async () => Response.json({ acceptedIds: ["b", "b", "inconnu"] }));
  await trySyncNow();
  expect(markEventsSynced).toHaveBeenCalledWith(["b"], expect.any(String));
});
