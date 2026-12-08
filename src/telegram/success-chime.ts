// Nada naik singkat (C5, E5, G5) yang dibuat langsung dengan Web Audio, tanpa berkas suara.
const notes = [523.25, 659.25, 783.99];

export function playSuccessChime() {
  try {
    const context = new AudioContext();
    const start = context.currentTime + 0.02;
    notes.forEach((frequency, index) => {
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      const at = start + index * 0.11;
      oscillator.type = "sine";
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(0.22, at + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.45);
      oscillator.connect(gain).connect(context.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.5);
    });
    setTimeout(() => void context.close(), 1200);
  } catch {
    // Suara hanya pelengkap. Jika perangkat menolak, dialog tetap tampil.
  }
}
