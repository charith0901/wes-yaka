import * as THREE from 'three';

function finish(texture, srgb, repeat) {
  texture.wrapS = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  texture.wrapT = texture.wrapS;
  texture.magFilter = THREE.LinearFilter;
  texture.minFilter = THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps = true;
  texture.anisotropy = 4;
  if (srgb) texture.colorSpace = THREE.SRGBColorSpace;
  texture.needsUpdate = true;
  return texture;
}

export function dataTexture(data, width, height, { srgb = false, repeat = true } = {}) {
  return finish(new THREE.DataTexture(data, width, height, THREE.RGBAFormat), srgb, repeat);
}

export function normalFromHeight(height, width, rows, strength, repeat = true) {
  const data = new Uint8Array(width * rows * 4);
  const wrapX = repeat ? (x) => (x + width) % width : (x) => Math.min(width - 1, Math.max(0, x));
  const wrapY = repeat ? (y) => (y + rows) % rows : (y) => Math.min(rows - 1, Math.max(0, y));
  const scale = strength * (width / 512);
  for (let y = 0; y < rows; y++) {
    const up = wrapY(y + 1) * width;
    const down = wrapY(y - 1) * width;
    for (let x = 0; x < width; x++) {
      const dx = (height[y * width + wrapX(x - 1)] - height[y * width + wrapX(x + 1)]) * scale;
      const dy = (height[down + x] - height[up + x]) * scale;
      const length = 1 / Math.sqrt(dx * dx + dy * dy + 1);
      const i = (y * width + x) * 4;
      data[i] = (dx * length * 0.5 + 0.5) * 255;
      data[i + 1] = (dy * length * 0.5 + 0.5) * 255;
      data[i + 2] = (length * 0.5 + 0.5) * 255;
      data[i + 3] = 255;
    }
  }
  return dataTexture(data, width, rows, { repeat });
}

export function bakeSurface(size, strength, shade) {
  const data = new Uint8ClampedArray(size * size * 4);
  const height = new Float32Array(size * size);
  const out = [0, 0, 0, 0, 255];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = y * size + x;
      out[4] = 255;
      shade(out, x / size, y / size, i);
      data[i * 4] = out[0];
      data[i * 4 + 1] = out[1];
      data[i * 4 + 2] = out[2];
      data[i * 4 + 3] = out[4];
      height[i] = out[3];
    }
  }
  return {
    map: dataTexture(new Uint8Array(data.buffer), size, size, { srgb: true }),
    normalMap: normalFromHeight(height, size, size, strength),
  };
}

export function drawPixels(width, height, draw) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  draw(context, width, height);
  const source = context.getImageData(0, 0, width, height).data;
  const flipped = new Uint8Array(source.length);
  const stride = width * 4;
  for (let y = 0; y < height; y++) {
    flipped.set(source.subarray(y * stride, (y + 1) * stride), (height - 1 - y) * stride);
  }
  return flipped;
}
