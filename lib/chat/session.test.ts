import { beforeEach, describe, expect, it, vi } from "vitest";

// The Supabase client needs Next's cookies: replace it, keep the logic.
const getUserId = vi.fn();
vi.mock("@/lib/supabase/server", () => ({
  createClient: async () => ({ fake: "client" }),
  getUserId: (client: unknown) => getUserId(client),
}));
vi.mock("./repo", () => ({
  createChatRepo: (client: unknown) => ({ client }),
}));

const { getUserRepo, unauthorized } = await import("./session");

beforeEach(() => getUserId.mockReset());

describe("getUserRepo", () => {
  it("returns null without a session", async () => {
    getUserId.mockResolvedValue(null);
    expect(await getUserRepo()).toBeNull();
  });

  it("returns a repo bound to the user's client", async () => {
    getUserId.mockResolvedValue("user-1");
    expect(await getUserRepo()).toEqual({ client: { fake: "client" } });
  });
});

describe("unauthorized", () => {
  it("answers 401 in JSON", async () => {
    const response = unauthorized();
    expect(response.status).toBe(401);
    expect(await response.json()).toEqual({ error: "Unauthorized" });
  });
});
