import { apiBaseUrl } from './client';

const r2CoverPath = /^\/covers\/([0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}\.(?:jpe?g|png|webp|gif))$/i;
const r2PublicHost = /^pub-[0-9a-f]{32}\.r2\.dev$/i;

export function coverImageSource(coverUrl: string | null): string | null {
  if (!coverUrl || !apiBaseUrl) return coverUrl;

  let url: URL;
  try {
    url = new URL(coverUrl);
  } catch {
    return coverUrl;
  }

  if (!r2PublicHost.test(url.hostname) || url.port || url.search || url.hash) {
    return coverUrl;
  }
  const match = r2CoverPath.exec(url.pathname);
  if (!match) return coverUrl;

  return `${apiBaseUrl}/covers/${encodeURIComponent(match[1])}`;
}
