const fs = require('node:fs');
const path = require('node:path');

const SAMPLE_RATE = 22_050;
const OUTPUT = path.join(__dirname, '../src/assets/audio/winter-carols-ambient.wav');
const NOTES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };

const note = (pitch, beats = 1) => ({ pitch, beats });
const rest = (beats = 1) => ({ pitch: null, beats });

// A soft, original synthesized arrangement of the public-domain melodies.
const jingleBells = [
  note('E5'), note('E5'), note('E5', 2), rest(0.5),
  note('E5'), note('E5'), note('E5', 2), rest(0.5),
  note('E5'), note('G5'), note('C5'), note('D5'), note('E5', 3), rest(0.5),
  note('F5'), note('F5'), note('F5'), note('F5'), note('F5'),
  note('E5'), note('E5'), note('E5', 0.5), note('E5', 0.5),
  note('D5'), note('D5'), note('E5'), note('D5', 2), note('G5', 2), rest(0.75),
  note('E5'), note('E5'), note('E5', 2), rest(0.5),
  note('E5'), note('E5'), note('E5', 2), rest(0.5),
  note('E5'), note('G5'), note('C5'), note('D5'), note('E5', 3), rest(0.5),
  note('F5'), note('F5'), note('F5'), note('F5'), note('F5'),
  note('E5'), note('E5'), note('E5'), note('G5'), note('G5'),
  note('F5'), note('D5'), note('C5', 3), rest(1.5),
];

const silentNight = [
  note('D5', 1.5), note('E5', 0.5), note('D5'), note('B4', 3), rest(0.5),
  note('D5', 1.5), note('E5', 0.5), note('D5'), note('B4', 3), rest(0.5),
  note('A5', 3), note('A5'), note('F5', 2), note('G5', 2), note('G5'), note('D5', 3), rest(0.5),
  note('E5', 3), note('E5'), note('G5', 2), note('F5'), note('D5', 1.5),
  note('E5', 0.5), note('D5'), note('B4', 3), rest(1),
  note('A5', 3), note('A5'), note('C6', 2), note('A5'), note('F5', 3), rest(0.5),
  note('G5', 3), note('G5'), note('B5', 2), note('G5'), note('D5', 3), rest(0.5),
  note('E5', 3), note('E5'), note('G5', 2), note('F5'), note('D5', 1.5),
  note('E5', 0.5), note('D5'), note('B4', 3), rest(2),
];

const midiFrequency = (pitch) => {
  if (!pitch) return 0;
  const [, letter, accidental, octave] = /^([A-G])(#?)(\d)$/.exec(pitch);
  const midi = (Number(octave) + 1) * 12 + NOTES[letter] + (accidental ? 1 : 0);
  return 440 * 2 ** ((midi - 69) / 12);
};

const mixChime = (start, frequency, level, durationSeconds = 0.58) => {
  const count = Math.floor(durationSeconds * SAMPLE_RATE);
  for (let i = 0; i < count && start + i < samples.length; i += 1) {
    const time = i / SAMPLE_RATE;
    const envelope = Math.exp(-time * 5.2) * Math.min(1, time / 0.012);
    const tone = Math.sin(2 * Math.PI * frequency * time)
      + 0.32 * Math.sin(2 * Math.PI * frequency * 2.756 * time)
      + 0.14 * Math.sin(2 * Math.PI * frequency * 5.404 * time);
    samples[start + i] += tone * envelope * level;
  }
};

const mixSleighBells = (start) => {
  const frequencies = [2750, 3310, 4180, 5070];
  frequencies.forEach((frequency, index) => {
    const offset = Math.floor(index * 0.035 * SAMPLE_RATE);
    const count = Math.floor(0.22 * SAMPLE_RATE);
    for (let i = 0; i < count && start + offset + i < samples.length; i += 1) {
      const time = i / SAMPLE_RATE;
      const envelope = Math.exp(-time * 17) * Math.min(1, time / 0.003);
      const tone = Math.sin(2 * Math.PI * frequency * time)
        + 0.35 * Math.sin(2 * Math.PI * frequency * 1.63 * time);
      samples[start + offset + i] += tone * envelope * 0.012;
    }
  });
};

const sections = [
  { melody: jingleBells, repeats: 2, tempo: 0.46 },
  { melody: [rest(5)], repeats: 1, tempo: 0.46 },
  { melody: silentNight, repeats: 2, tempo: 0.68 },
  { melody: [rest(5)], repeats: 1, tempo: 0.46 },
];

const sampleCount = sections.reduce((total, section) => (
  total + section.melody.reduce((beats, event) => beats + event.beats, 0)
    * section.repeats * section.tempo * SAMPLE_RATE
), 0);
const samples = new Float32Array(Math.ceil(sampleCount));
let cursor = 0;

for (const section of sections) {
  for (let repeat = 0; repeat < section.repeats; repeat += 1) {
    for (const [eventIndex, event] of section.melody.entries()) {
      const duration = event.beats * section.tempo;
      const count = Math.floor(duration * SAMPLE_RATE);
      const frequency = midiFrequency(event.pitch);

      if (frequency > 0 && eventIndex % (section.melody === jingleBells ? 4 : 8) === 0) {
        mixChime(cursor, frequency * 2, section.melody === jingleBells ? 0.045 : 0.022);
      }
      if (frequency > 0 && section.melody === jingleBells && eventIndex % 8 === 0) {
        mixSleighBells(cursor);
      }

      for (let i = 0; i < count; i += 1) {
        if (frequency > 0) {
          const time = i / SAMPLE_RATE;
          const attack = Math.min(1, time / 0.055);
          const release = Math.min(1, (duration - time) / 0.32);
          const envelope = Math.max(0, Math.min(attack, release)) * Math.exp(-time * 0.9);
          const bell = Math.sin(2 * Math.PI * frequency * time)
            + 0.15 * Math.sin(2 * Math.PI * frequency * 2.01 * time)
            + 0.04 * Math.sin(2 * Math.PI * frequency * 3.02 * time);
          const pad = 0.14 * Math.sin(2 * Math.PI * (frequency / 2) * time)
            + 0.045 * Math.sin(2 * Math.PI * (frequency / 4) * time);
          samples[cursor + i] = (bell * 0.2 + pad) * envelope;
        }
      }
      cursor += count;
    }
  }
}

const dataSize = samples.length * 2;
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

const reverb = new Float32Array(samples.length);
const earlyEcho = Math.floor(SAMPLE_RATE * 0.14);
const lateEcho = Math.floor(SAMPLE_RATE * 0.29);
for (let i = 0; i < samples.length; i += 1) {
  reverb[i] = samples[i]
    + (i >= earlyEcho ? samples[i - earlyEcho] * 0.12 : 0)
    + (i >= lateEcho ? samples[i - lateEcho] * 0.055 : 0);
}

for (let i = 0; i < reverb.length; i += 1) {
  const sample = Math.max(-1, Math.min(1, reverb[i]));
  wav.writeInt16LE(Math.round(sample * 32_767), 44 + i * 2);
}

fs.mkdirSync(path.dirname(OUTPUT), { recursive: true });
fs.writeFileSync(OUTPUT, wav);
console.log(`Created ${OUTPUT} (${(samples.length / SAMPLE_RATE).toFixed(1)} seconds)`);
