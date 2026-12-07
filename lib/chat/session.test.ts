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

const { getUserRepo, isAllowedRequestContext, requireRepo } =
  await import("./session");

beforeEach(() => getUserId.mockReset());

const request = (headers: Record<string, string>) =>
  new Request("https://app.test/api/threads", { method: "POST", headers });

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

describe("isAllowedRequestContext", () => {
  it("accepts same-origin and direct requests", () => {
    expect(
      isAllowedRequestContext(request({ "sec-fetch-site": "same-origin" })),
    ).toBe(true);
    expect(isAllowedRequestContext(request({ "sec-fetch-site": "none" }))).toBe(
      true,
    );
    expect(isAllowedRequestContext(request({}))).toBe(true);
  });

  it("refuses cross-site requests", () => {
    expect(
      isAllowedRequestContext(request({ "sec-fetch-site": "cross-site" })),
    ).toBe(false);
    expect(
      isAllowedRequestContext(request({ origin: "https://evil.test" })),
    ).toBe(false);
  });
});

describe("requireRepo", () => {
  it("answers 401 in JSON without a session", async () => {
    getUserId.mockResolvedValue(null);
    const response = await requireRepo();
    expect(response).toBeInstanceOf(Response);
    expect((response as Response).status).toBe(401);
    expect(await (response as Response).json()).toEqual({
      error: "Unauthorized",
    });
  });

  it("answers 403 to a cross-site request before reading the session", async () => {
    const response = await requireRepo(
      request({ "sec-fetch-site": "cross-site" }),
    );
    expect((response as Response).status).toBe(403);
    expect(getUserId).not.toHaveBeenCalled();
  });

  it("returns the repo for a signed-in same-origin request", async () => {
    getUserId.mockResolvedValue("user-1");
    const repo = await requireRepo(
      request({ "sec-fetch-site": "same-origin" }),
    );
    expect(repo).toEqual({ client: { fake: "client" } });
  });
});
