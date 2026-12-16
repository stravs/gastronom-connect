export type EmployerLang = 'sl' | 'hr' | 'en';
export type WorkerLang = EmployerLang | 'sr-Latn' | 'bs';
export type Lang = EmployerLang | WorkerLang;

export const employerPaths = { sl: '/', hr: '/hr/', en: '/en/' } as const;
export const workerPaths = { sl: '/', 'sr-Latn': '/sr/', bs: '/bs/', hr: '/hr/', en: '/en/' } as const;

export const employerLanguages = [
  { lang: 'sl', short: 'SL', label: 'Slovenščina', path: employerPaths.sl },
  { lang: 'hr', short: 'HR', label: 'Hrvatski', path: employerPaths.hr },
  { lang: 'en', short: 'EN', label: 'English', path: employerPaths.en },
] as const;

export const workerLanguages = [
  { lang: 'sl', short: 'SL', label: 'Slovenščina', path: workerPaths.sl },
  { lang: 'bs', short: 'BS', label: 'Bosanski', path: workerPaths.bs },
  { lang: 'sr-Latn', short: 'SR', label: 'Srpski', path: workerPaths['sr-Latn'] },
  { lang: 'hr', short: 'HR', label: 'Hrvatski', path: workerPaths.hr },
  { lang: 'en', short: 'EN', label: 'English', path: workerPaths.en },
] as const;

export const phone = '+386 69 949 640';
export const tel = 'tel:+38669949640';
export const email = 'vedran@gastronom-connect.com';
export const company = 'Gastronom connect, Vedran Gabrić s.p.';

export function mail(subject: string, body?: string) {
  return `mailto:${email}?subject=${encodeURIComponent(subject)}${body ? `&body=${encodeURIComponent(body)}` : ''}`;
}

function httpsUrl(value: unknown): URL | undefined {
  if (typeof value !== 'string' || !value.trim()) return;
  try {
    const url = new URL(value);
    if (url.protocol === 'https:' && !url.username && !url.password) return url;
  } catch {
    // Invalid settings leave the contact fallbacks in place.
  }
}

const officialViberInvite = 'https://invite.viber.com/?g2=AQAwibnJt%2FhhGFRhKUeagdfAZgiMBZ02vYxTX7ZWAdjIHgcaHViN4LVqk3dq1u7w&lang=en';
// The static guide generator also imports this module outside Vite's runtime.
const viber = httpsUrl(import.meta.env?.PUBLIC_VIBER_URL || officialViberInvite);
export const viberUrl = viber && ['invite.viber.com', 'vb.me', 'viber.com', 'www.viber.com'].includes(viber.hostname)
  ? viber.href
  : undefined;
export const privacyUrl = httpsUrl(import.meta.env?.PUBLIC_PRIVACY_URL)?.href;
