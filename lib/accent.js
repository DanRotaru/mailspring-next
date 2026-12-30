// Picks readable companions for an accent color the user chose freely.
const channels = hex => [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16));
const toHex = rgb => `#${rgb.map(c => Math.round(c).toString(16).padStart(2, '0')).join('')}`;

function luminance(hex) {
  const [r, g, b] = channels(hex)
    .map(c => c / 255)
    .map(c => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a, b) {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const mix = (a, b, t) => toHex(channels(a).map((c, i) => c + (channels(b)[i] - c) * t));

module.exports = {
  // Text on top of the accent.
  foreground: hex => (contrast(hex, '#ffffff') >= 3 ? '#ffffff' : '#09090b'),

  // The accent as text on `surface`: moved toward black or white until it can be read.
  text(hex, dark, surface) {
    const target = dark ? '#ffffff' : '#000000';
    for (let t = 0; t < 1; t += 0.05) {
      const color = mix(hex, target, t);
      if (contrast(color, surface) >= 4.5) return color;
    }
    return target;
  },
};
