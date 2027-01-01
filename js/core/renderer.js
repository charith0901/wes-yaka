import * as THREE from 'three';
import { restorePictures } from '../characters/model.js';
import { configureRenderer } from '../fx/lighting.js';

let shared = null;
const kept = new Map();

export const sharedRenderer = (canvas) => {
  if (!shared) {
    shared = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
    configureRenderer(shared);
    canvas.addEventListener('webglcontextrestored', restorePictures);
  }
  return shared;
};

// Use this instead of material.dispose(). Building a shader program is the slowest part of loading, and three.js throws
// a program away with the last material that uses it. So one material for each program is kept for the next scene.
export const retire = (material) => {
  const program = shared?.properties.get(material).currentProgram;
  if (program && !kept.has(program)) kept.set(program, material);
  if (kept.get(program) !== material) material.dispose();
};
