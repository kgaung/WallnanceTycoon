const fs = require('node:fs');
const path = require('node:path');

const SAMPLE_RATE = 22_050;
const BEAT_SECONDS = 0.62;
const OUTPUT = path.join(__dirname, '../src/assets/audio/wallnance-winter-theme.wav');
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

// Original melody written for Wallnance Tycoon; it does not quote a known carol.
const phrases = [
  ['G4', 'B4', 'D5', 'G5', 'E5', 'D5', 'B4', 'A4'],
  ['G4', 'B4', 'D5', 'E5', 'D5', 'B4', 'A4', 'G4'],
  ['C5', 'E5', 'G5', 'E5', 'D5', 'B4', 'A4', 'G4'],
  ['A4', 'C5', 'D5', 'B4', 'A4', 'G4', 'G4', null],
];

const melody = phrases.flatMap((phrase) => phrase.map((pitch) => ({ pitch, beats: 1 })));
const midiFrequency = (pitch) => {
  if (!pitch) return 0;
  const [, letter, accidental, octave] = /^([A-G])(#?)(\d)$/.exec(pitch);
  const midi = (Number(octave) + 1) * 12 + NOTES[letter] + (accidental ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
};

const durationSeconds = melody.reduce((total, event) => total + event.beats * BEAT_SECONDS, 0) * 3 + 5;
const samples = new Float32Array(Math.ceil(durationSeconds * SAMPLE_RATE));
let cursor = 0;

for (let repeat = 0; repeat < 3; repeat += 1) {
  for (const [index, event] of melody.entries()) {
    const duration = event.beats * BEAT_SECONDS;
    const count = Math.floor(duration * SAMPLE_RATE);
    const frequency = midiFrequency(event.pitch);
    if (frequency > 0) {
      for (let i = 0; i < count && cursor + i < samples.length; i += 1) {
        const time = i / SAMPLE_RATE;
        const envelope = Math.min(1, time / 0.06, (duration - time) / 0.34) * Math.exp(-time * 0.85);
        const piano = Math.sin(2 * Math.PI * frequency * time)
          + 0.14 * Math.sin(2 * Math.PI * frequency * 2.01 * time)
          + 0.035 * Math.sin(2 * Math.PI * frequency * 3.02 * time);
        const warmPad = 0.15 * Math.sin(2 * Math.PI * (frequency / 2) * time)
          + 0.04 * Math.sin(2 * Math.PI * (frequency / 4) * time);
        samples[cursor + i] += (piano * 0.18 + warmPad) * Math.max(0, envelope);

        // Sparse high chimes add a little winter sparkle without overpowering the melody.
        if (index % 8 === 0) {
          const chimeEnvelope = Math.exp(-time * 5.5);
          samples[cursor + i] += Math.sin(2 * Math.PI * frequency * 2.4 * time)
            * chimeEnvelope * 0.035;
        }
      }
    }
    cursor += count;
  }
}

// Light room reverb makes the synthesized instruments less dry.
const reverberated = new Float32Array(samples.length);
const echoA = Math.floor(SAMPLE_RATE * 0.13);
const echoB = Math.floor(SAMPLE_RATE * 0.27);
for (let i = 0; i < samples.length; i += 1) {
  reverberated[i] = samples[i]
    + (i >= echoA ? samples[i - echoA] * 0.1 : 0)
    + (i >= echoB ? samples[i - echoB] * 0.045 : 0);
}

const dataSize = reverberated.length * 2;
const wav = Buffer.alloc(44 + dataSize);
wav.write('RIFF', 0);
wav.writeUInt32LE(36 + dataSize, 4);
wav.write('WAVE', 8);
wav.write('fmt ', 12);
wav.writeUInt32LE(16, 16);
wav.writeUInt16LE(1, 20);
wav.writeUInt16LE(1, 22);
wav.writeUInt32LE(SAMPLE_RATE, 24);
wav.writeUInt32LE(SAMPLE_RATE * 2, 28);
wav.writeUInt16LE(2, 32);
wav.writeUInt16LE(16, 34);
wav.write('data', 36);
wav.writeUInt32LE(dataSize, 40);

for (let i = 0; i < reverberated.length; i += 1) {
  const sample = Math.max(-1, Math.min(1, reverberated[i]));
  wav.writeInt16LE(Math.round(sample * 32_767), 44 + i * 2);
}

fs.writeFileSync(OUTPUT, wav);
console.log(`Created ${OUTPUT} (${(reverberated.length / SAMPLE_RATE).toFixed(1)} seconds)`);
