// Wraps the worker OpenNext builds so Cloudflare's cron trigger can run the
// restring reminders: it calls /api/cron/reminders with the CRON_SECRET, the
// same request Vercel Cron used to send.
import handler from "./.open-next/worker.js";

export default {
	async fetch(request, env, ctx) {
		// www.stringbox.co.uk -> stringbox.co.uk, permanently.
		const url = new URL(request.url);
		if (url.hostname.startsWith("www.")) {
			url.hostname = url.hostname.slice(4);
			return Response.redirect(url.toString(), 308);
		}
		return handler.fetch(request, env, ctx);
	},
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
