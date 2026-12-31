export function drumShape(b, bone) {
  b.at([0, 0, 0], [0, 0, Math.PI / 2], 1, () => {
    b.loft([[0, -0.29, 0, 0.098, 0.098], [0, -0.14, 0, 0.116, 0.116], [0, 0, 0, 0.12, 0.12], [0, 0.14, 0, 0.116, 0.116], [0, 0.29, 0, 0.098, 0.098]], { color: 0x9c4a22, tile: 'wood', gloss: 0.6, bone, round: 18, steps: 6, caps: 'none' });
    for (const s of [-1, 1]) {
      b.loft([[0, s * 0.288, 0, 0.099, 0.099], [0, s * 0.294, 0, 0.099, 0.099]], { color: 0xe6d3ac, tile: 'leather', bone, round: 18, steps: 1 });
      b.loft([[0, s * 0.2945, 0, 0.042, 0.042], [0, s * 0.2965, 0, 0.042, 0.042]], { color: 0x241812, bone, round: 14, steps: 1 });
      b.ring([0, s * 0.284, 0], 0.099, 0.011, { color: 0xb3211d, tile: 'coir', bone, around: 20, round: 6 });
      b.ring([0, s * 0.215, 0], 0.109, 0.006, { color: 0xe8b13a, tile: 'brass', gloss: 0.8, bone, around: 20, round: 5 });
    }
    for (let i = 0; i < 12; i += 1) {
      const a = (i / 12) * Math.PI * 2;
      const c = ((i + 0.5) / 12) * Math.PI * 2;
      b.loft([[Math.cos(a) * 0.104, -0.28, Math.sin(a) * 0.104, 0.003, 0.003], [Math.cos(c) * 0.124, 0, Math.sin(c) * 0.124, 0.003, 0.003], [Math.cos(a) * 0.104, 0.28, Math.sin(a) * 0.104, 0.003, 0.003]], { color: 0xe6d3ac, bone, round: 3, steps: 4 });
    }
  });
}

export function gourdShape(b, bone) {
  b.loft([[0, -0.12, 0, 0.03, 0.03], [0, -0.09, 0, 0.07, 0.07], [0, -0.03, 0, 0.083, 0.083], [0, 0.04, 0, 0.05, 0.05], [0, 0.09, 0, 0.026, 0.026], [0, 0.125, 0, 0.034, 0.034]], { color: 0x8c5a2c, tile: 'clay', gloss: 0.45, bone, round: 14, steps: 9 });
  b.ring([0, 0.07, 0], 0.036, 0.007, { color: 0xb08a55, tile: 'coir', bone, around: 12, round: 5 });
  b.loft([[-0.03, 0.07, 0, 0.004, 0.004], [-0.05, 0.16, 0.02, 0.004, 0.004], [-0.02, 0.23, 0.05, 0.004, 0.004]], { color: 0xb08a55, tile: 'coir', bone, round: 4, steps: 4 });
}

export function coilShape(b, bone, color = 0xb08a55) {
  for (let i = 0; i < 5; i += 1) {
    b.ring([Math.sin(i * 2.2) * 0.008, (i - 2) * 0.017, Math.cos(i * 1.7) * 0.008], [0.125, 0.105], 0.011, { color, tile: 'coir', bone, around: 22, round: 6 });
  }
  for (const a of [0.4, 2.5, 4.6]) b.ring([Math.cos(a) * 0.125, 0, Math.sin(a) * 0.105], 0.032, 0.006, { color: 0x6d4a25, tile: 'coir', bone, around: 10, round: 4, rotation: [Math.PI / 2, 0, a], flat: 1.4 });
}
