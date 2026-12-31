import { renderSound } from './sounds.js';
import { makeStroke } from './strokes.js';
import { renderRain, renderRoof } from './rain.js';

const makers = {
  sound: renderSound,
  stroke: (name, variant) => makeStroke(name, 40 + variant * 13),
  rain: (name, channel) => renderRain(channel),
  roof: (name, channel) => renderRoof(channel)
};

export const renderJob = ({ kind, name, variant }) => makers[kind](name, variant);
