import "server-only";
import http from "node:http";
import https from "node:https";
import dns from "node:dns/promises";
import net from "node:net";
import { assertSafeUrl, normalizeUrl } from "@/lib/security/url-validation";

const DEFAULT_TIMEOUT_MS = 15_000;
const MAX_BYTES = 5 * 1024 * 1024; // 5MB cap on any single response body
const MAX_REDIRECTS = 5;
const USER_AGENT = "SiteAuditAI-Bot/1.0 (+https://siteaudit.ai/bot)";

export class FetchError extends Error {
  constructor(message, code) {
    super(message);
    this.name = "FetchError";
    this.code = code;
  }
}

/**
 * Fetches a single hop with the response IP pinned to the address we just
 * validated, so a DNS answer can't change between the safety check and the
 * actual TCP connect (DNS-rebinding TOCTOU).
 */
function fetchHop(parsedUrl, resolvedIp, { timeoutMs, maxBytes, headersOnly = false, method = "GET" }) {
  const isHttps = parsedUrl.protocol === "https:";
  const transport = isHttps ? https : http;

  return new Promise((resolve, reject) => {
    const req = transport.request(
      {
        protocol: parsedUrl.protocol,
        hostname: parsedUrl.hostname,
        port: parsedUrl.port || (isHttps ? 443 : 80),
        path: `${parsedUrl.pathname}${parsedUrl.search}`,
        method,
        servername: isHttps ? parsedUrl.hostname : undefined, // keep correct SNI/cert check
        lookup: (_hostname, _opts, callback) => callback(null, resolvedIp, resolvedIp.includes(":") ? 6 : 4),
        // Node's Happy Eyeballs (autoSelectFamily, default on since Node 18.13)
        // tries a second connection attempt in parallel and misbehaves with a
        // custom single-address lookup, throwing "Invalid IP address: undefined".
        // We've already picked the one address we're pinning to — disable it.
        autoSelectFamily: false,
        headers: {
          "User-Agent": USER_AGENT,
          Accept: "text/html,application/xhtml+xml",
          "Accept-Encoding": "identity",
        },
        timeout: timeoutMs,
      },
      (res) => {
        const { statusCode, headers } = res;

        if (statusCode >= 300 && statusCode < 400 && headers.location) {
          res.resume(); // discard body
          resolve({ redirect: headers.location, statusCode });
          return;
        }

        if (headersOnly) {
          res.resume();
          req.destroy();
          resolve({ statusCode, headers, body: "" });
          return;
        }

        let bytesRead = 0;
        const chunks = [];

        res.on("data", (chunk) => {
          bytesRead += chunk.length;
          if (bytesRead > maxBytes) {
            req.destroy(new FetchError("Response too large", "TOO_LARGE"));
            return;
          }
          chunks.push(chunk);
        });

        res.on("end", () => {
          resolve({
            statusCode,
            headers,
            body: Buffer.concat(chunks).toString("utf-8"),
          });
        });

        res.on("error", reject);
      }
    );

    req.on("timeout", () => req.destroy(new FetchError("Request timed out", "TIMEOUT")));
    req.on("error", (err) => reject(err instanceof FetchError ? err : new FetchError(err.message, "NETWORK")));
    req.end();
  });
}

// assertSafeUrl already resolved + validated DNS; resolve again here to get
// the concrete IP to pin the socket to (cheap, cached by the OS/resolver).
async function resolvePinnedIp(parsedUrl) {
  if (net.isIP(parsedUrl.hostname)) return parsedUrl.hostname;
  const records = await dns.lookup(parsedUrl.hostname, { all: true, verbatim: true });
  return records[0].address;
}

/**
 * Validates and fetches a URL end-to-end, re-validating every redirect hop
 * (including its DNS resolution) before following it. Returns the final
 * HTML body plus metadata about the resolved chain.
 */
export async function safeFetchHtml(rawUrl, options = {}) {
  const timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
  const maxBytes = options.maxBytes || MAX_BYTES;

  let currentUrl = normalizeUrl(rawUrl);
  const chain = [];

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const parsed = await assertSafeUrl(currentUrl);
    const resolvedIp = await resolvePinnedIp(parsed);

    chain.push(parsed.toString());

    const result = await fetchHop(parsed, resolvedIp, { timeoutMs, maxBytes });

    if (result.redirect) {
      if (hop === MAX_REDIRECTS) {
        throw new FetchError("Too many redirects", "TOO_MANY_REDIRECTS");
      }
      currentUrl = new URL(result.redirect, parsed).toString();
      continue;
    }

    return {
      html: result.body,
      finalUrl: parsed.toString(),
      statusCode: result.statusCode,
      headers: result.headers,
      redirectChain: chain,
    };
  }

  throw new FetchError("Too many redirects", "TOO_MANY_REDIRECTS");
}

export async function safeFetchText(rawUrl, options = {}) {
  try {
    const result = await safeFetchHtml(rawUrl, { ...options, maxBytes: options.maxBytes || 1024 * 1024 });
    return result;
  } catch (err) {
    if (err instanceof FetchError) return null;
    throw err;
  }
}

/**
 * Cheap reachability check for link-rot scanning: validates the URL (and
 * every redirect hop) the same way safeFetchHtml does, but discards the
 * body as soon as headers arrive instead of buffering it.
 */
export async function checkUrlStatus(rawUrl, options = {}) {
  const timeoutMs = options.timeoutMs || 8000;

  try {
    let currentUrl = normalizeUrl(rawUrl);

    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      const parsed = await assertSafeUrl(currentUrl);
      const resolvedIp = await resolvePinnedIp(parsed);

      const result = await fetchHop(parsed, resolvedIp, { timeoutMs, headersOnly: true });

      if (result.redirect) {
        if (hop === MAX_REDIRECTS) return { ok: false, status: null, reason: "TOO_MANY_REDIRECTS" };
        currentUrl = new URL(result.redirect, parsed).toString();
        continue;
      }

      return { ok: result.statusCode < 400, status: result.statusCode, reason: null };
    }

    return { ok: false, status: null, reason: "TOO_MANY_REDIRECTS" };
  } catch (err) {
    return { ok: false, status: null, reason: err.code || err.name || "ERROR" };
  }
}
