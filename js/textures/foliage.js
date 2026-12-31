import { dataTexture, drawPixels } from './bake.js';
import { createRandom } from './noise.js';

function cutout(width, height, background, draw) {
  const pixels = drawPixels(width, height, draw);
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] > 8) continue;
    pixels[i] = background[0];
    pixels[i + 1] = background[1];
    pixels[i + 2] = background[2];
  }
  return dataTexture(pixels, width, height, { srgb: true, repeat: false });
}

export function frond(size) {
  const random = createRandom(111);
  return cutout(size, size / 2, [44, 66, 30], (context, width, height) => {
    const middle = height / 2;
    context.lineCap = 'round';
    for (let i = 0; i < 74; i++) {
      const t = (i + 0.5) / 74;
      const reach = middle * 0.96 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.9)) ** 0.6;
      for (const side of [-1, 1]) {
        const x = width * (0.02 + t * 0.9);
        const bright = 0.65 + random() * 0.5;
        context.strokeStyle = random() < 0.08 ? 'rgb(122,104,54)' : `rgb(${58 * bright},${92 * bright},${40 * bright})`;
        context.lineWidth = width * (0.0085 - t * 0.003);
        context.beginPath();
        context.moveTo(x, middle);
        const lean = width * (0.07 + random() * 0.035);
        context.quadraticCurveTo(x + lean * 0.35, middle + side * reach * 0.6, x + lean, middle + side * reach * (0.84 + random() * 0.16));
        context.stroke();
      }
    }
    context.strokeStyle = 'rgb(116,112,58)';
    context.lineWidth = height * 0.03;
    context.beginPath();
    context.moveTo(0, middle);
    context.lineTo(width * 0.95, middle);
    context.stroke();
  });
}

export function leafCluster(size) {
  const random = createRandom(121);
  return cutout(size, size, [30, 48, 24], (context, width) => {
    const centre = width / 2;
    for (let i = 0; i < 150; i++) {
      const spread = Math.sqrt(random()) * width * 0.35;
      const angle = random() * Math.PI * 2;
      const length = width * (0.1 + random() * 0.07);
      const bright = 0.45 + (i / 150) * 0.75;
      context.save();
      context.translate(centre + Math.cos(angle) * spread, centre + Math.sin(angle) * spread);
      context.rotate(angle + (random() - 0.5) * 1.5);
      context.fillStyle = `rgb(${46 * bright},${76 * bright},${36 * bright})`;
      context.beginPath();
      context.moveTo(-length * 0.5, 0);
      context.quadraticCurveTo(0, -length * 0.26, length * 0.5, 0);
      context.quadraticCurveTo(0, length * 0.26, -length * 0.5, 0);
      context.fill();
      context.strokeStyle = `rgb(${84 * bright},${106 * bright},${56 * bright})`;
      context.lineWidth = width * 0.003;
      context.beginPath();
      context.moveTo(-length * 0.5, 0);
      context.lineTo(length * 0.45, 0);
      context.stroke();
      context.restore();
    }
  });
}

export function grassTuft(size) {
  const random = createRandom(131);
  return cutout(size, size, [40, 58, 28], (context, width) => {
    context.lineCap = 'round';
    for (let i = 0; i < 46; i++) {
      const x = width * (0.18 + random() * 0.64);
      const lean = (random() - 0.5) * width * 0.42;
      const top = width * (0.06 + random() * 0.5);
      const bright = 0.5 + random() * 0.65;
      context.strokeStyle = `rgb(${66 * bright},${92 * bright},${42 * bright})`;
      context.lineWidth = width * (0.012 + random() * 0.012);
      context.beginPath();
      context.moveTo(x, width);
      context.quadraticCurveTo(x, width * 0.5, x + lean, top);
      context.stroke();
    }
  });
}

export function softPuff(size) {
  const random = createRandom(141);
  return dataTexture(drawPixels(size, size, (context, width) => {
    for (let i = 0; i < 26; i++) {
      const angle = random() * Math.PI * 2;
      const distance = random() * width * 0.24;
      const x = width / 2 + Math.cos(angle) * distance;
      const y = width / 2 + Math.sin(angle) * distance;
      const radius = Math.min(width * (0.1 + random() * 0.16), width / 2 - distance);
      const gradient = context.createRadialGradient(x, y, 0, x, y, radius);
      gradient.addColorStop(0, 'rgba(255,255,255,0.22)');
      gradient.addColorStop(1, 'rgba(255,255,255,0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, width);
    }
  }), size, size, { repeat: false });
}
