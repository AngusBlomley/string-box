// Pre-rendered pages (the home page) are served from the deployed static assets.
// The site has no ISR, so a read-only cache is enough, and it needs no R2 bucket
// (R2 would need billing details on the free plan).
import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

export default defineCloudflareConfig({
	incrementalCache: staticAssetsIncrementalCache,
	enableCacheInterception: true,
});
