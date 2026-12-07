import { defineWranglerConfig } from "wrangler/experimental-config";

export default defineWranglerConfig({
	build: { command: "blume build" },
	assetsDirectory: "./dist/client",
});
