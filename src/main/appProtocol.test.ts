import { expect, test } from "vitest";

import { APP_ORIGIN, isAppProtocolRequest } from "./appProtocol.ts";

test("accepts app URLs when the custom scheme origin is opaque", () => {
    const url = new URL(`${APP_ORIGIN}/index.html`);

    expect(url.origin).toBe("null");
    expect(isAppProtocolRequest(url)).toBe(true);
});

test("rejects app URLs with a different host, scheme, or credentials", () => {
    expect(isAppProtocolRequest(new URL("app://other-host/index.html"))).toBe(false);
    expect(isAppProtocolRequest(new URL("https://planning-app/index.html"))).toBe(false);
    expect(isAppProtocolRequest(new URL("app://user:password@planning-app/index.html"))).toBe(false);
});
