import "server-only";
import dns from "node:dns/promises";
import net from "node:net";

export class UnsafeUrlError extends Error {
  constructor(message) {
    super(message);
    this.name = "UnsafeUrlError";
  }
}

const BLOCKED_HOSTNAMES = new Set(["localhost", "localhost.localdomain", "ip6-localhost", "metadata.google.internal"]);

// Cloud metadata endpoints (AWS/GCP/Azure/DigitalOcean/Oracle all use this address).
const METADATA_IPS = new Set(["169.254.169.254", "fd00:ec2::254"]);

function ipv4ToLong(ip) {
  return ip.split(".").reduce((acc, octet) => acc * 256 + Number(octet), 0);
}

function isPrivateIPv4(ip) {
  const long = ipv4ToLong(ip);
  const ranges = [
    ["10.0.0.0", "10.255.255.255"],
    ["172.16.0.0", "172.31.255.255"],
    ["192.168.0.0", "192.168.255.255"],
    ["127.0.0.0", "127.255.255.255"], // loopback
    ["169.254.0.0", "169.254.255.255"], // link-local / cloud metadata
    ["100.64.0.0", "100.127.255.255"], // CGNAT
    ["0.0.0.0", "0.255.255.255"],
    ["192.0.0.0", "192.0.0.255"], // IETF protocol assignments
    ["192.0.2.0", "192.0.2.255"], // TEST-NET-1
    ["198.18.0.0", "198.19.255.255"], // benchmarking
    ["198.51.100.0", "198.51.100.255"], // TEST-NET-2
    ["203.0.113.0", "203.0.113.255"], // TEST-NET-3
    ["224.0.0.0", "255.255.255.255"], // multicast / reserved
  ];
  return ranges.some(([start, end]) => long >= ipv4ToLong(start) && long <= ipv4ToLong(end));
}

function isPrivateIPv6(ip) {
  const normalized = ip.toLowerCase();
  if (normalized === "::1") return true; // loopback
  if (normalized === "::") return true;
  if (normalized.startsWith("fe80:")) return true; // link-local
  if (normalized.startsWith("fc") || normalized.startsWith("fd")) return true; // unique local
  if (normalized.startsWith("::ffff:")) {
    // IPv4-mapped IPv6 — unwrap and re-check as IPv4.
    const mapped = normalized.replace("::ffff:", "");
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
  }
  return false;
}

export function isPrivateOrReservedIp(ip) {
  if (METADATA_IPS.has(ip)) return true;
  if (net.isIPv4(ip)) return isPrivateIPv4(ip);
  if (net.isIPv6(ip)) return isPrivateIPv6(ip);
  return true; // unknown format: fail closed
}

/**
 * Validates a user-submitted URL is http(s), well-formed, and does not
 * resolve to a private/loopback/link-local/metadata address. Call this
 * again after following any redirect before issuing the next request.
 */
export async function assertSafeUrl(rawUrl) {
  let parsed;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError("Enter a valid URL, including http:// or https://");
  }

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new UnsafeUrlError("Only http and https URLs are allowed");
  }

  if (parsed.username || parsed.password) {
    throw new UnsafeUrlError("URLs with embedded credentials are not allowed");
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, "");

  if (BLOCKED_HOSTNAMES.has(hostname)) {
    throw new UnsafeUrlError("This hostname cannot be audited");
  }

  if (hostname.endsWith(".local") || hostname.endsWith(".internal") || hostname.endsWith(".localhost")) {
    throw new UnsafeUrlError("This hostname cannot be audited");
  }

  // If the hostname is already a literal IP, validate it directly.
  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new UnsafeUrlError("This address resolves to a private or reserved network and cannot be audited");
    }
    return parsed;
  }

  let records;
  try {
    records = await dns.lookup(hostname, { all: true, verbatim: true });
  } catch {
    throw new UnsafeUrlError("Could not resolve this hostname");
  }

  if (records.length === 0) {
    throw new UnsafeUrlError("Could not resolve this hostname");
  }

  for (const record of records) {
    if (isPrivateOrReservedIp(record.address)) {
      throw new UnsafeUrlError("This hostname resolves to a private or reserved network and cannot be audited");
    }
  }

  return parsed;
}

export function normalizeUrl(rawUrl) {
  const trimmed = rawUrl.trim();
  if (!/^https?:\/\//i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}
