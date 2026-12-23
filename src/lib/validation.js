/**
 * Centralized input validation, sanitization & file-upload security guards.
 * Pure JS — used across Auth, Order Studio, Contact Forms, Quotation Signing, and Admin CMS.
 */

const EMAIL_RE = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const ORDER_CODE_RE = /^[A-Za-z0-9_-]{4,32}$/;
const OTP_RE = /^\d{6,8}$/;
const PHONE_DIGITS_RE = /^\d{7,15}$/;

export function sanitizeText(value, maxLen = 500) {
  return String(value ?? '')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
    .slice(0, maxLen);
}

export function isValidEmail(email) {
  const clean = String(email ?? '').trim();
  return clean.length >= 5 && clean.length <= 254 && EMAIL_RE.test(clean);
}

export function isValidName(name, minLen = 2, maxLen = 100) {
  const clean = sanitizeText(name, maxLen);
  return clean.length >= minLen && clean.length <= maxLen;
}

export function isValidPhone(phone, { required = false } = {}) {
  const raw = String(phone ?? '').trim();
  if (!raw) return !required;
  const digits = raw.replace(/\D/g, '');
  return PHONE_DIGITS_RE.test(digits);
}

export function isValidLocation(location, minLen = 2, maxLen = 120) {
  const clean = sanitizeText(location, maxLen);
  return clean.length >= minLen && clean.length <= maxLen;
}

export function isValidOrderCode(code) {
  return ORDER_CODE_RE.test(String(code ?? '').trim());
}

export function isValidOtp(code, expectedLength = 6) {
  const clean = String(code ?? '').trim();
  if (expectedLength) {
    return new RegExp(`^\\d{${expectedLength}}$`).test(clean);
  }
  return OTP_RE.test(clean);
}

/**
 * Blocks javascript:, data:, vbscript: and other dangerous URI schemes in dynamic links.
 */
export function sanitizeSafeUrl(url) {
  const raw = String(url ?? '').trim();
  if (!raw) return '#';
  if (raw.startsWith('/') || raw.startsWith('#')) return raw;
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:', 'mailto:', 'tel:'].includes(parsed.protocol)) {
      return parsed.href;
    }
    return '#';
  } catch {
    return '#';
  }
}

export const ALLOWED_ATTACHMENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/gif',
  'image/svg+xml',
  'text/plain',
  'application/zip',
  'application/x-zip-compressed',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/msword',
];

export const ALLOWED_IMAGE_TYPES = [
  'image/png',
  'image/jpeg',
  'image/webp',
  'image/svg+xml',
  'image/x-icon',
  'image/vnd.microsoft.icon',
];

/**
 * Validates file upload MIME type, extension & max size before hitting Supabase Storage.
 * Returns { ok: boolean, error?: string }.
 */
export function validateUploadFile(file, { allowedTypes = ALLOWED_ATTACHMENT_TYPES, maxMB = 10 } = {}) {
  if (!file) return { ok: false, error: 'No file selected.' };

  const maxBytes = maxMB * 1024 * 1024;
  if (file.size > maxBytes) {
    return { ok: false, error: `"${file.name}" exceeds the ${maxMB} MB size limit.` };
  }

  const ext = (file.name.split('.').pop() || '').toLowerCase();
  const blockedExts = ['exe', 'bat', 'cmd', 'sh', 'ps1', 'js', 'mjs', 'php', 'py', 'html', 'htm', 'dll', 'msi'];
  if (blockedExts.includes(ext)) {
    return { ok: false, error: `File type ".${ext}" is blocked for security reasons.` };
  }

  if (file.type && !allowedTypes.includes(file.type)) {
    return { ok: false, error: `Unsupported file format (${file.type}) for "${file.name}".` };
  }

  return { ok: true };
}
