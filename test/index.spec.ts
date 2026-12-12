import { SELF } from "cloudflare:test";
import { describe, it, expect } from "vitest";
import worker, { type Env } from "../src/index";

// For now, you'll need to do something like this to get a correctly-typed
// `Request` to pass to `worker.fetch()`.
const IncomingRequest = Request<unknown, IncomingRequestCfProperties>;
const testEnv: Env = {
	GITHUB_CLIENT_ID: "test-client-id",
	GITHUB_CLIENT_SECRET: "test-client-secret",
};

describe("Decap OAuth worker", () => {
	it("responds with the running message (unit style)", async () => {
		const request = new IncomingRequest("http://example.com");
		const response = await worker.fetch(request, testEnv);
		expect(await response.text()).toBe("Decap CMS OAuth proxy is running.");
	});

	it("responds with the running message (integration style)", async () => {
		const response = await SELF.fetch("https://example.com");
		expect(await response.text()).toBe("Decap CMS OAuth proxy is running.");
	});
});
