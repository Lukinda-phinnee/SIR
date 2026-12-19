import { NextRequest } from "next/server";
import { describe, expect, it } from "vitest";
import { proxy } from "@/proxy";

describe("proxy session cookie", () => {
  it("allows a request carrying the Better Auth session cookie", () => {
    const request = new NextRequest("http://localhost/dashboard", {
      headers: { cookie: "viaroute.session_token=example-session" },
    });

    const response = proxy(request);

    expect(response.status).toBe(200);
  });

  it("redirects when the session cookie is absent", () => {
    const request = new NextRequest("http://localhost/dashboard");

    const response = proxy(request);

    expect(response.status).toBe(307);
    expect(response.headers.get("location")).toBe("http://localhost/login");
  });
});
