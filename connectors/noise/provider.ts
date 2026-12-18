import { defineProvider, UsageModelKind } from "@shared/core";
import { z } from "zod";

/**
 * Noise (bringnoise.com) — a public read API over podcast transcripts and
 * podcast metadata: search what was said on podcasts (machine-written,
 * speaker-labelled, timed transcripts), read shows, episodes, people,
 * topics and trends. Every endpoint is a synchronous GET on
 * `https://api.bringnoise.com/v1/...` (OpenAPI 3.1:
 * https://bringnoise.com/openapi.json, read 2026-12-18): sync GET +
 * queryParams, the akta shape. The only provider hook is the no-op
 * `auth.inject`; `docsUrl` and `categories` reach every endpoint by the
 * compiler's leaf-wise fallback.
 *
 * NO AUTH (design D1): Noise's public reads take no key and no account;
 * the spec declares no security on any of them. `auth.inject` must resolve,
 * so it is a no-op and the request egresses bare. The credential shape is
 * all-optional: nothing is required, and a stray `NOISE_API_KEY` validates
 * and is ignored. The field exists only so the env convention has a name:
 * `liveSkip("noise")` opens the live tests when `NOISE_API_KEY` is set to
 * any value. Its describe stays neutral because it compiles into the
 * public credential schema.
 *
 * ENVELOPE. Every answer is `{success, data, message, error}`; the payload
 * rides in `data`. The connector passes it through (there is no meter to
 * strip), except on shows/{slug} and episodes/{id} (design D3).
 *
 * ERRORS. Real HTTP statuses (verified live 2026-12-18): 400
 * (`transcripts.query_short`, `request.invalid`), 404 (`show.not_found`,
 * `episode.not_found`, `people.not_found`, `topics.not_found`,
 * `trends.not_found`), 429 (`transcripts.slow_down` on search and the
 * speaker lookup; Noise's general limiter adds Retry-After). The body is
 * `{success: false, data: null, message, error}` — Noise's own words about
 * the call, no account state (there is no account) — so it reaches the
 * caller as-is. Non-2xx is zero-billed by the engine.
 *
 * BILLING. FREE (tinyfish posture): Noise charges nothing for public reads,
 * so the model alone suffices and the quantities fns are synthesized.
 */
export default defineProvider({
    name: "noise",
    meta: {
        displayName: "Noise",
        summary: "Search podcast transcripts, topics and trends; read shows, " +
            "episodes and guests. Read-only.",
        description: "Podcast transcript search and podcast metadata: " +
            "search what was said on thousands of podcast episodes, find " +
            "who spoke, follow topics and rising trends, and read shows, " +
            "episodes, guests, full transcripts, chapters and quotes. " +
            "Transcript hits and topic and trend moments link to the " +
            "second they start on bringnoise.com; shows and episodes link " +
            "to their page. Transcripts are machine-written.",
        homepageUrl: "https://bringnoise.com",
        docsUrl: "https://bringnoise.com/docs",
        categories: ["podcasts"],
        notes: [
            "Every answer is the envelope {success, data, message, error}; " +
            "the result is in data.",
            "Transcripts are machine-written and can be wrong. When quoting, " +
            "give the cite line and the link: the link opens the episode " +
            "page and plays from that second.",
            "Errors keep Noise's words: {success: false, message, error} " +
            "with a short code, e.g. 404 show.not_found or 400 " +
            "transcripts.query_short.",
            "Noise rate-limits per calling address; search, the speaker " +
            "lookup and full transcripts have tighter limits than other " +
            "reads. A 429 means wait a little and retry.",
        ],
    },
    auth: {
        // design D1: keyless — nothing to inject, the request egresses bare
        inject: ({ data }) => data.request,
        credentials: z.object({
            apiKey: z.string().describe(
                "Unused: Noise's public reads take no key.",
            ).optional(),
        }),
    },
    request: {
        baseUrl: "https://api.bringnoise.com",
        headers: { Accept: "application/json" },
    },
    usage: { model: { kind: UsageModelKind.FREE } },
});
