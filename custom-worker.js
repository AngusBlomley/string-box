// Wraps the worker OpenNext builds so Cloudflare's cron trigger can run the
// restring reminders: it calls /api/cron/reminders with the CRON_SECRET, the
// same request Vercel Cron used to send.
import handler from "./.open-next/worker.js";

export default {
	fetch: handler.fetch,
	async scheduled(controller, env, ctx) {
		const base = (env.SITE_URL || "https://stringbox.co.uk").replace(/\/$/, "");
		const request = new Request(base + "/api/cron/reminders", {
			method: "POST",
			headers: { Authorization: "Bearer " + env.CRON_SECRET },
		});
		ctx.waitUntil(handler.fetch(request, env, ctx).then(async (res) => {
			console.log("reminders", res.status, await res.text());
		}));
	},
};
