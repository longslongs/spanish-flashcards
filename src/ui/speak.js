// 브라우저 내장 음성(TTS)으로 스페인어를 읽는다. 설치가 필요 없다.
export function canSpeak() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

function pickVoice() {
  const voices = window.speechSynthesis.getVoices()
  return (
    voices.find((v) => v.lang === 'es-ES') ||
    voices.find((v) => v.lang?.startsWith('es')) ||
    null
  )
}

export function hasSpanishVoice() {
  return canSpeak() && pickVoice() !== null
}

export function speak(text, rate = 0.9) {
  if (!canSpeak()) return
  window.speechSynthesis.cancel()
  const u = new SpeechSynthesisUtterance(text)
  u.lang = 'es-ES'
  u.rate = rate
  const v = pickVoice()
  if (v) u.voice = v
  window.speechSynthesis.speak(u)
}
