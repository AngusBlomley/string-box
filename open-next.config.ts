// No incremental cache: the site has no ISR, and R2 would need billing details.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
