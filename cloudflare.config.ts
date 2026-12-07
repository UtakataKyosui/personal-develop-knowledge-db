import { bindings, defineConfig } from "cf/config";

export default defineConfig({
	worker: {
		name: "personal-develop-knowledge-db",
		entrypoint: "./dist/server/blume-worker.mjs",
		compatibilityDate: "2026-12-01",
		compatibilityFlags: ["nodejs_compat"],
		assets: {
			htmlHandling: "drop-trailing-slash",
			runWorkerFirst: [
				"/*",
				"!/_astro/*",
				"!/*.md",
				"!/*.mdx",
				"!/*.txt",
				"!/.well-known/*",
				"!/404.json",
				"!/agent-readability.json",
				"!/blume-search.json",
				"!/openapi.json",
				"!/api/docs/pages.json",
				"!/api/docs/navigation.json",
			],
		},
		env: {
			ASSETS: bindings.assets(),
		},
		observability: {
			enabled: false,
			headSamplingRate: 1,
			redactQueryString: false,
			logs: {
				enabled: true,
				headSamplingRate: 1,
				invocationLogs: true,
				persist: true,
			},
			traces: {
				enabled: true,
				headSamplingRate: 1,
				persist: true,
			},
			issues: {
				enabled: true,
			},
		},
	},
});
