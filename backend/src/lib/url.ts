import { isIP } from 'node:net';

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal'];

export function isSafeExternalHttpsUrl(value: string) {
  let url: URL;

  try {
    url = new URL(value);
  } catch {
    return false;
  }

  if (url.protocol !== 'https:') {
    return false;
  }

  if (url.username.length > 0 || url.password.length > 0) {
    return false;
  }

  const hostname = url.hostname.toLowerCase();

  if (hostname === 'localhost') {
    return false;
  }

  if (BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))) {
    return false;
  }

  if (hostname.startsWith('[') && hostname.endsWith(']')) {
    return false;
  }

  if (isIP(hostname) !== 0) {
    return false;
  }

  if (/^\d+$/.test(hostname)) {
    return false;
  }

  return true;
}
