import * as THREE from 'three';
import { configureRenderer } from './kit.js';

let shared = null;

export const sharedRenderer = (canvas) => {
  if (!shared) {
    shared = new THREE.WebGLRenderer({ canvas, alpha: false, antialias: devicePixelRatio < 2, powerPreference: 'high-performance' });
    configureRenderer(shared);
  }
  return shared;
};
