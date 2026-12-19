import { describe, expect, it } from "vitest";
import { Zecd, ZecdError } from "./zecd";

function mockFetch(handler: (url: string, body: { method: string; params: unknown[] }) => unknown) {
  const calls: { url: string; method: string; params: unknown[]; auth: string | null }[] = [];
  const impl = (async (url: string, init: RequestInit) => {
    const body = JSON.parse(String(init.body));
    calls.push({ url, method: body.method, params: body.params, auth: new Headers(init.headers).get("authorization") });
    const result = handler(url, body);
    return new Response(JSON.stringify(result));
  }) as unknown as typeof fetch;
  return { impl, calls };
}

const cfg = { url: "http://zecd:18232/", user: "u", password: "p" };

describe("Zecd adapter", () => {
  it("routes wallet calls to /wallet/<name> with basic auth", async () => {
    const { impl, calls } = mockFetch(() => ({ result: "utest1abc", error: null }));
    const z = new Zecd(cfg, impl);
    expect(await z.newAddress("org-1")).toBe("utest1abc");
    expect(calls[0].url).toBe("http://zecd:18232/wallet/org-1");
    expect(calls[0].method).toBe("getnewaddress");
    expect(calls[0].auth).toBe("Basic " + Buffer.from("u:p").toString("base64"));
  });

  it("sends createwallet with the fleet options object as param 8", async () => {
    const { impl, calls } = mockFetch(() => ({ result: { name: "org-1" }, error: null }));
    await new Zecd(cfg, impl).createWallet("org-1", "uviewtest1xyz", 100);
    expect(calls[0].url).toBe("http://zecd:18232/");
    expect(calls[0].params[0]).toBe("org-1");
    expect(calls[0].params[1]).toBe(true);
    expect(calls[0].params[8]).toEqual({ ufvk: "uviewtest1xyz", birthday: 100 });
  });

  it("isMine requires both isvalid and ismine", async () => {
    const answers = [{ isvalid: true, ismine: true }, { isvalid: true, ismine: false }, { isvalid: false }];
    const { impl } = mockFetch(() => ({ result: answers.shift(), error: null }));
    const z = new Zecd(cfg, impl);
    expect(await z.isMine("w", "a")).toBe(true);
    expect(await z.isMine("w", "a")).toBe(false);
    expect(await z.isMine("w", "a")).toBe(false);
  });

  it("surfaces RPC errors as ZecdError", async () => {
    const { impl } = mockFetch(() => ({ result: null, error: { code: -18, message: "Requested wallet does not exist" } }));
    await expect(new Zecd(cfg, impl).listTx("nope")).rejects.toBeInstanceOf(ZecdError);
  });
});
