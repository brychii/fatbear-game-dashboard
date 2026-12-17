// Tiny sound effects made with the browser's Web Audio API, so there are no
// audio files to download. Each sound is one or two short beeps.

let audio: AudioContext | null = null

function beep(frequency: number, endFrequency: number, start: number, length: number, type: OscillatorType, volume: number) {
  if (!audio) return
  const oscillator = audio.createOscillator()
  const gain = audio.createGain()
  const at = audio.currentTime + start
  oscillator.type = type
  oscillator.frequency.setValueAtTime(frequency, at)
  oscillator.frequency.exponentialRampToValueAtTime(endFrequency, at + length)
  gain.gain.setValueAtTime(volume, at)
  gain.gain.exponentialRampToValueAtTime(0.001, at + length)
  oscillator.connect(gain).connect(audio.destination)
  oscillator.start(at)
  oscillator.stop(at + length)
}

export function playEat(golden: boolean) {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    // A low "chomp" that drops in pitch.
    beep(220, 70, 0, 0.14, 'square', 0.08)
    // A golden salmon adds a rising three-note chime.
    if (golden) [660, 880, 1320].forEach((note, i) => beep(note, note, 0.1 + i * 0.09, 0.16, 'triangle', 0.1))
  } catch {
    // Sound is a nicety; if the browser blocks it the page carries on silently.
  }
}

// Short sounds for clicks in the scene: patting the bear, splashing the water, grabbing a fish.
export function playPoke(kind: 'pet' | 'splash' | 'catch') {
  try {
    audio ??= new AudioContext()
    if (audio.state === 'suspended') void audio.resume()
    if (kind === 'pet') [520, 780].forEach((note, i) => beep(note, note * 1.2, i * 0.08, 0.12, 'sine', 0.09))
    if (kind === 'splash') beep(900, 200, 0, 0.18, 'triangle', 0.06)
    if (kind === 'catch') beep(300, 900, 0, 0.12, 'triangle', 0.08)
  } catch {
    // Sound is a nicety; if the browser blocks it the page carries on silently.
  }
}
