import { describe, expect, it } from "vitest";
import { guardWrite, isSameOrigin } from "./http-guard";

const req = (h: Record<string, string>, url = "https://zpass.example/api/x") => new Request(url, { method: "POST", headers: { host: "zpass.example", ...h } });

describe("guardWrite (#64)", () => {
  it("lets same-origin JSON writes through", () => {
    expect(guardWrite(req({ origin: "https://zpass.example", "content-type": "application/json; charset=utf-8" }))).toBeNull();
    expect(guardWrite(req({ "sec-fetch-site": "same-origin", "content-type": "application/json" }))).toBeNull();
  });
  it("refuses cross-site, null and missing origins", () => {
    expect(guardWrite(req({ origin: "https://evil.example", "content-type": "application/json" }))?.status).toBe(403);
    expect(guardWrite(req({ origin: "null", "content-type": "application/json" }))?.status).toBe(403);
    expect(guardWrite(req({ "content-type": "application/json" }))?.status).toBe(403);
    expect(guardWrite(req({ origin: "https://zpass.example", "sec-fetch-site": "cross-site", "content-type": "application/json" }))?.status).toBe(403);
    expect(guardWrite(req({ origin: "https://zpass.example.evil.example", "content-type": "application/json" }))?.status).toBe(403);
  });
  it("refuses non-JSON bodies that an HTML form can send, unless the route opts out", () => {
    for (const ct of ["text/plain", "application/x-www-form-urlencoded", "multipart/form-data; boundary=x"])
      expect(guardWrite(req({ origin: "https://zpass.example", "content-type": ct }))?.status).toBe(415);
    expect(guardWrite(req({ origin: "https://zpass.example", "content-type": "multipart/form-data; boundary=x" }), { json: false })).toBeNull();
  });
  it("uses X-Forwarded-Host when a proxy sets it", () => {
    expect(isSameOrigin(req({ origin: "https://zpass.example", host: "app:3000", "x-forwarded-host": "zpass.example" }))).toBe(true);
  });
});
