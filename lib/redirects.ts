export function safeNextPath(value: string | string[] | undefined, fallback = "/") {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw || !raw.startsWith("/") || raw.startsWith("//") || raw.includes("\\")) {
    return fallback;
  }

  try {
    const url = new URL(raw, "http://gamelist.local");
    const path = `${url.pathname}${url.search}${url.hash}`;

    if (path.startsWith("/login") || path.startsWith("/register")) {
      return fallback;
    }

    return path;
  } catch {
    return fallback;
  }
}
