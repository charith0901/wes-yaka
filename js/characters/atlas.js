import * as THREE from 'three';

const COLUMNS = 5;
const NAMES = [
  'plain', 'skin', 'weave', 'hair', 'fur',
  'checks', 'stripes', 'ritual', 'dancer', 'denim',
  'shirt', 'batik', 'lace', 'straw', 'coir',
  'wood', 'lacquer', 'clay', 'feather', 'scales',
  'husk', 'silk', 'brass', 'leather', 'bark',
];
const INSET = 0.04;

export function tileRect(name) {
  const i = NAMES.indexOf(name);
  if (i < 0) throw new Error(`Unknown tile ${name}`);
  const x = i % COLUMNS;
  const y = Math.floor(i / COLUMNS);
  const s = 1 / COLUMNS;
  return [(x + INSET) * s, 1 - (y + 1 - INSET) * s, (x + 1 - INSET) * s, 1 - (y + INSET) * s];
}

function randomizer(seed) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return s / 2147483647;
  };
}

function speckle(c, n, random, amount, count = 900) {
  for (let i = 0; i < count; i += 1) {
    const dark = random() < 0.5;
    c.fillStyle = dark ? `rgba(0,0,0,${random() * amount})` : `rgba(255,255,255,${random() * amount})`;
    const r = random() * n * 0.03 + 1;
    c.beginPath();
    c.arc(random() * n, random() * n, r, 0, Math.PI * 2);
    c.fill();
  }
}

function lines(c, n, count, color, width, vertical) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  for (let i = 0; i <= count; i += 1) {
    const p = (i / count) * n;
    c.moveTo(vertical ? p : 0, vertical ? 0 : p);
    c.lineTo(vertical ? p : n, vertical ? n : p);
  }
  c.stroke();
}

function strands(c, n, random, count, dark, light, width = 1) {
  for (let i = 0; i < count; i += 1) {
    c.strokeStyle = random() < 0.5 ? dark : light;
    c.lineWidth = width * (0.5 + random());
    const x = random() * n;
    const y = random() * n;
    const l = n * (0.15 + random() * 0.3);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + (random() - 0.5) * n * 0.08, y + l / 2, x + (random() - 0.5) * n * 0.06, y + l);
    c.stroke();
  }
}

function band(c, n, y, h, color) {
  c.fillStyle = color;
  c.fillRect(0, n * y, n, n * h);
}

function weave(c, n, strength = 0.035) {
  lines(c, n, 40, `rgba(0,0,0,${strength})`, n / 90, true);
  lines(c, n, 40, `rgba(0,0,0,${strength})`, n / 90, false);
}

const PAINT = {
  plain(c, n, r) {
    speckle(c, n, r, 0.03, 500);
  },
  skin(c, n, r) {
    speckle(c, n, r, 0.05, 1200);
  },
  weave(c, n) {
    weave(c, n, 0.05);
  },
  hair(c, n, r) {
    strands(c, n, r, 500, 'rgba(0,0,0,0.35)', 'rgba(255,255,255,0.4)');
  },
  fur(c, n, r) {
    c.fillStyle = '#b8b8b8';
    c.fillRect(0, 0, n, n);
    strands(c, n, r, 900, 'rgba(0,0,0,0.5)', 'rgba(255,255,255,0.45)', 1.6);
  },
  checks(c, n) {
    c.fillStyle = '#2f5d7c';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 10; i += 1) {
      c.fillStyle = i % 2 ? 'rgba(225,235,235,0.5)' : 'rgba(20,30,60,0.55)';
      c.fillRect((i / 10) * n, 0, n * 0.045, n);
      c.fillRect(0, (i / 10) * n, n, n * 0.045);
    }
    lines(c, n, 10, 'rgba(230,120,60,0.8)', n / 100, true);
    lines(c, n, 10, 'rgba(230,120,60,0.8)', n / 100, false);
    weave(c, n);
  },
  stripes(c, n) {
    c.fillStyle = '#6d2f2a';
    c.fillRect(0, 0, n, n);
    for (let i = 0; i < 12; i += 1) {
      c.fillStyle = i % 3 ? '#8c4a34' : '#d9b06a';
      c.fillRect((i / 12) * n, 0, n * (i % 3 ? 0.03 : 0.018), n);
    }
    band(c, n, 0.88, 0.05, '#d9b06a');
    weave(c, n);
  },
  ritual(c, n) {
    c.fillStyle = '#efe8d8';
    c.fillRect(0, 0, n, n);
    band(c, n, 0.86, 0.09, '#a31f1c');
    band(c, n, 0.835, 0.012, '#c8962e');
    band(c, n, 0.955, 0.012, '#c8962e');
    weave(c, n);
  },
  dancer(c, n) {
    c.fillStyle = '#f3efe4';
    c.fillRect(0, 0, n, n);
    band(c, n, 0.66, 0.05, '#b3211d');
    band(c, n, 0.76, 0.05, '#1c1b1a');
    band(c, n, 0.86, 0.08, '#b3211d');
    c.fillStyle = '#e8b13a';
    for (let i = 0; i < 24; i += 1) {
      c.beginPath();
      c.arc(((i + 0.5) / 24) * n, n * 0.9, n * 0.013, 0, Math.PI * 2);
      c.fill();
    }
    weave(c, n);
  },
  denim(c, n, r) {
    c.fillStyle = '#33476b';
    c.fillRect(0, 0, n, n);
    speckle(c, n, r, 0.08, 700);
    c.strokeStyle = 'rgba(255,255,255,0.12)';
    c.lineWidth = 1;
    c.beginPath();
    for (let i = -40; i < 80; i += 1) {
      c.moveTo((i / 40) * n, 0);
      c.lineTo((i / 40 + 0.5) * n, n);
    }
    c.stroke();
  },
  shirt(c, n) {
    c.fillStyle = '#e8b52c';
    c.fillRect(0, 0, n, n);
    band(c, n, 0.4, 0.13, '#c23b22');
    band(c, n, 0.55, 0.05, '#1f6a5b');
    weave(c, n, 0.03);
  },
  batik(c, n, r) {
    c.fillStyle = '#5b2752';
    c.fillRect(0, 0, n, n);
    for (let y = 0; y < 6; y += 1) {
      for (let x = 0; x < 8; x += 1) {
        const px = ((x + (y % 2) * 0.5 + 0.25) / 8) * n;
        const py = ((y + 0.5) / 7) * n;
        c.fillStyle = '#e0a33c';
        for (let k = 0; k < 6; k += 1) {
          const a = (k / 6) * Math.PI * 2;
          c.beginPath();
          c.arc(px + Math.cos(a) * n * 0.025, py + Math.sin(a) * n * 0.025, n * 0.014, 0, Math.PI * 2);
          c.fill();
        }
        c.fillStyle = '#f3e4c0';
        c.beginPath();
        c.arc(px, py, n * 0.012, 0, Math.PI * 2);
        c.fill();
      }
    }
    band(c, n, 0.88, 0.07, '#d8892b');
    lines(c, n, 30, 'rgba(60,10,50,0.6)', n / 80, true);
    speckle(c, n, r, 0.05, 200);
  },
  lace(c, n) {
    c.fillStyle = 'rgba(120,120,130,0.35)';
    for (let y = 0; y < 14; y += 1) {
      for (let x = 0; x < 14; x += 1) {
        c.beginPath();
        c.arc(((x + (y % 2) / 2 + 0.25) / 14) * n, ((y + 0.5) / 14) * n, n * 0.012, 0, Math.PI * 2);
        c.fill();
      }
    }
    weave(c, n, 0.04);
  },
  straw(c, n, r) {
    c.fillStyle = '#c9a25c';
    c.fillRect(0, 0, n, n);
    for (let y = 0; y < 16; y += 1) {
      for (let x = 0; x < 16; x += 1) {
        c.fillStyle = (x + y) % 2 ? `rgba(90,55,15,${0.2 + r() * 0.25})` : `rgba(255,235,170,${0.1 + r() * 0.25})`;
        c.fillRect((x / 16) * n, (y / 16) * n, n / 16 - 1, n / 16 - 1);
      }
    }
  },
  coir(c, n, r) {
    c.fillStyle = '#c4c0b8';
    c.fillRect(0, 0, n, n);
    c.strokeStyle = 'rgba(0,0,0,0.4)';
    c.lineWidth = n / 70;
    c.beginPath();
    for (let i = -20; i < 40; i += 1) {
      c.moveTo((i / 20) * n, 0);
      c.lineTo((i / 20 + 0.4) * n, n);
    }
    c.stroke();
    speckle(c, n, r, 0.1, 400);
  },
  wood(c, n, r) {
    c.fillStyle = '#c9c2b8';
    c.fillRect(0, 0, n, n);
    strands(c, n, r, 260, 'rgba(40,20,5,0.35)', 'rgba(255,240,220,0.3)', 2.4);
  },
  lacquer(c, n, r) {
    speckle(c, n, r, 0.05, 500);
    c.strokeStyle = 'rgba(30,15,5,0.4)';
    c.lineWidth = 0.8;
    for (let i = 0; i < 26; i += 1) {
      let x = r() * n;
      let y = r() * n;
      c.beginPath();
      c.moveTo(x, y);
      for (let k = 0; k < 5; k += 1) {
        x += (r() - 0.5) * n * 0.12;
        y += (r() - 0.5) * n * 0.12;
        c.lineTo(x, y);
      }
      c.stroke();
    }
  },
  clay(c, n, r) {
    speckle(c, n, r, 0.14, 900);
    lines(c, n, 18, 'rgba(0,0,0,0.12)', n / 120, false);
  },
  feather(c, n) {
    c.strokeStyle = 'rgba(0,0,0,0.3)';
    c.lineWidth = n / 120;
    c.beginPath();
    for (let i = -10; i < 26; i += 1) {
      const y = (i / 18) * n;
      c.moveTo(n / 2, y + n * 0.2);
      c.lineTo(0, y);
      c.moveTo(n / 2, y + n * 0.2);
      c.lineTo(n, y);
    }
    c.stroke();
  },
  scales(c, n) {
    c.fillStyle = '#d8d8d8';
    c.fillRect(0, 0, n, n);
    for (let y = 0; y < 13; y += 1) {
      for (let x = 0; x < 11; x += 1) {
        const px = ((x + (y % 2) / 2) / 10) * n;
        const py = (y / 12) * n;
        const g = c.createRadialGradient(px, py - n * 0.02, 0, px, py, n * 0.06);
        g.addColorStop(0, '#ffffff');
        g.addColorStop(0.75, '#c4c4c4');
        g.addColorStop(1, '#4a4a4a');
        c.fillStyle = g;
        c.beginPath();
        c.arc(px, py, n * 0.058, 0, Math.PI * 2);
        c.fill();
      }
    }
  },
  husk(c, n, r) {
    c.fillStyle = '#c0b09a';
    c.fillRect(0, 0, n, n);
    strands(c, n, r, 700, 'rgba(50,25,5,0.5)', 'rgba(255,230,190,0.35)', 1.3);
  },
  silk(c, n, r) {
    strands(c, n, r, 120, 'rgba(90,90,120,0.18)', 'rgba(255,255,255,0.4)', 3);
    band(c, n, 0.93, 0.03, 'rgba(120,20,40,0.65)');
  },
  brass(c, n, r) {
    speckle(c, n, r, 0.12, 700);
    lines(c, n, 7, 'rgba(60,30,0,0.35)', n / 70, false);
  },
  leather(c, n, r) {
    speckle(c, n, r, 0.12, 1000);
  },
  bark(c, n, r) {
    c.fillStyle = '#a8a8a8';
    c.fillRect(0, 0, n, n);
    strands(c, n, r, 300, 'rgba(0,0,0,0.6)', 'rgba(255,255,255,0.2)', 3.5);
    speckle(c, n, r, 0.12, 300);
  },
};

let atlas = null;

export function getAtlas() {
  if (atlas) return atlas;
  const size = 1024;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const c = canvas.getContext('2d');
  const cell = size / COLUMNS;
  NAMES.forEach((name, i) => {
    c.save();
    c.translate((i % COLUMNS) * cell, Math.floor(i / COLUMNS) * cell);
    c.beginPath();
    c.rect(0, 0, cell, cell);
    c.clip();
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, cell, cell);
    PAINT[name](c, cell, randomizer(1234 + i * 7919));
    c.restore();
  });
  atlas = new THREE.CanvasTexture(canvas);
  atlas.colorSpace = THREE.SRGBColorSpace;
  atlas.anisotropy = 2;
  return atlas;
}
