import { CAP_LANGS, VOICES, type CapLang, type VoiceType } from './types';

/** Reads a caption aloud with the browser's own voices (preview only — it cannot be recorded into the file). */
export function speak(text: string, voice: VoiceType, lang: CapLang): boolean {
  if (voice === 'none' || typeof speechSynthesis === 'undefined' || !text) return false;
  const preset = VOICES.find((v) => v.id === voice) ?? VOICES[0];
  const bcp = CAP_LANGS.find((l) => l.id === lang)?.bcp ?? 'ar-EG';
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voices = speechSynthesis.getVoices();
  const match = voices.find((v) => v.lang.replace('_', '-').toLowerCase() === bcp.toLowerCase()) ?? voices.find((v) => v.lang.slice(0, 2).toLowerCase() === bcp.slice(0, 2));
  if (match) u.voice = match;
  u.lang = match?.lang ?? bcp;
  u.pitch = preset.pitch;
  u.rate = preset.rate;
  speechSynthesis.speak(u);
  return true;
}

export function stopSpeaking(): void {
  if (typeof speechSynthesis !== 'undefined') speechSynthesis.cancel();
}
