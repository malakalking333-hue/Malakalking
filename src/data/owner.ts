/**
 * Site owner. This file is the single source of truth for what every visitor's copy of the
 * site shows in the owner panel; only someone with the project can change it.
 * (A different copy can be saved from inside the app too, but that one stays in that browser.)
 */
export const OWNER = {
  name: 'malakalking',
  siteName: 'خطوة جديدة في حياتك',
  emails: ['malakalking333@gmail.com', 'malakalking135@yahoo.com'],
  phones: ['01287111837', '01208130085'],
  /** Dialling code of the numbers above (Egypt), used for call / SMS links. */
  dialCode: '20',
} as const;

/** `tel:` link for a local-format number: 0128… → +20128… */
export function telHref(phone: string): string {
  return `tel:+${OWNER.dialCode}${phone.replace(/^0+/, '').replace(/\D/g, '')}`;
}
