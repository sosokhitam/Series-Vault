import { isIP } from 'node:net';

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal'];
const LOCAL_MEDIA_PREFIX = '/images/';
const DISALLOWED_CHARACTERS = /[\u0000-\u0020\u007f"'\\`<>]/;

function isSafeExternalUrl(url: URL) {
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

export function normalizeSafeMediaUrl(value: string): string | null {
  const trimmed = value.trim();

  if (trimmed.length === 0) {
    return null;
  }

  if (trimmed.startsWith(LOCAL_MEDIA_PREFIX)) {
    const fileName = trimmed.slice(LOCAL_MEDIA_PREFIX.length);
    const valid = fileName.length > 0 && !fileName.includes('..') && /^[A-Za-z0-9._-]+$/.test(fileName);
    return valid ? trimmed : null;
  }

  if (DISALLOWED_CHARACTERS.test(trimmed)) {
    return null;
  }

  try {
    const url = new URL(trimmed);
    return isSafeExternalUrl(url) ? url.toString() : null;
  } catch {
    return null;
  }
}

export function isSafeMediaUrl(value: string) {
  return normalizeSafeMediaUrl(value) !== null;
}

export function isSafeExternalHttpsUrl(value: string) {
  try {
    return isSafeExternalUrl(new URL(value));
  } catch {
    return false;
  }
}
