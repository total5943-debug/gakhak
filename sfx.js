// Short spacecraft-style sweep and chime, synthesized on user activation.
(() => {
  let audioContext;
  let playing = false;
  async function playMercurySfx() {
    if (playing) return;
    playing = true;
    try {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      audioContext ||= new AudioContextClass();
      if (audioContext.state === 'suspended') await audioContext.resume();
      if (audioContext.state !== 'running') return;
      const start = audioContext.currentTime;
      const master = audioContext.createGain();
      master.gain.value = 0.15;
      master.connect(audioContext.destination);
      let remaining = 3;
      function tone(type, from, to, offset, duration, volume) {
        const oscillator = audioContext.createOscillator();
        const envelope = audioContext.createGain();
        const time = start + offset;
        oscillator.type = type;
        oscillator.frequency.setValueAtTime(from, time);
        oscillator.frequency.exponentialRampToValueAtTime(to, time + duration);
        envelope.gain.setValueAtTime(0, time);
        envelope.gain.linearRampToValueAtTime(volume, time + 0.025);
        envelope.gain.exponentialRampToValueAtTime(0.001, time + duration);
        oscillator.connect(envelope);
        envelope.connect(master);
        oscillator.onended = () => {
          oscillator.disconnect();
          envelope.disconnect();
          remaining--;
          if (!remaining) { master.disconnect(); playing = false; }
        };
        oscillator.start(time);
        oscillator.stop(time + duration + 0.02);
      }
      tone('sine', 180, 900, 0, 0.32, 0.7);
      tone('sine', 880, 660, 0.16, 0.38, 0.45);
      tone('sine', 1320, 990, 0.24, 0.4, 0.25);
    } catch {
      // Sound availability must never block opening the quiz.
      playing = false;
    } finally {
      if (!audioContext || audioContext.state !== 'running') playing = false;
    }
  }
  document.querySelectorAll('[data-sfx="mercury"]').forEach(button => {
    button.addEventListener('click', playMercurySfx);
  });
})();