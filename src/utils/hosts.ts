/** True when the hostname equals a listed host or is its subdomain. Never matches by substring. */
export function isBlockedHost(hostname: string, blockedHosts: readonly string[]): boolean {
  const host = hostname.toLowerCase()
  return blockedHosts.some((blocked) => host === blocked || host.endsWith(`.${blocked}`))
}

/** Same as isBlockedHost for a full URL; non-http(s) and malformed URLs are never blocked. */
export function isBlockedUrl(url: string, blockedHosts: readonly string[]): boolean {
  let parsed: URL
  try {
    parsed = new URL(url)
  } catch {
    return false
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false
  return isBlockedHost(parsed.hostname, blockedHosts)
}
