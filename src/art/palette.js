// SIGNAL 07 — master palette. Every asset draws from this table so the whole
// game shares one visual identity: cold station metal, teal bio-light, amber
// human warmth, violet anomalies.
export const C = Object.freeze({
  ink: '#070d13',
  void: '#0a121b',
  deep: '#0d1822',
  navy: '#101f2c',
  navy2: '#16283a',
  slate: '#22384d',
  slate2: '#2b4559',
  steel: '#35566b',
  steelLite: '#4c7085',
  mist: '#7c98a6',
  bone: '#e8f2ee',
  white: '#f7fffb',

  tealDark: '#173638',
  tealDeep: '#1d4444',
  teal: '#3f7d7a',
  tealLite: '#57b8a6',
  cyanDim: '#3f9d93',
  cyan: '#7fe3d4',
  cyanBright: '#b9fff2',

  amberDark: '#6b3f14',
  amberDeep: '#8f5a1e',
  amber: '#e8a84a',
  amberLite: '#ffd79a',

  greenDark: '#2c4026',
  green: '#7fa86a',
  greenLite: '#b9d59a',
  moss: '#4f7a52',

  violetDark: '#2e2742',
  violet: '#8b6fb3',
  violetLite: '#c0a3e8',

  roseDark: '#4d2429',
  rose: '#d95f5f',
  roseLite: '#ff9a8a',

  skin: '#e0b090',
  skinShadow: '#b07f63',
  skinLite: '#f2cfae',
  hairDark: '#132228',
  hair: '#204049',
  hairLite: '#35636c',

  sand: '#c8b18a',
  rust: '#9a5f3c',
});

export const SIGNAL_RAMP = [C.tealDark, C.teal, C.cyanDim, C.cyan, C.cyanBright];

export function withAlpha(hex, alpha) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return `rgba(${r},${g},${b},${alpha})`;
}

export function mix(hexA, hexB, t) {
  const a = parseInt(hexA.slice(1), 16);
  const b = parseInt(hexB.slice(1), 16);
  const lerp = (x, y) => Math.round(x + (y - x) * t);
  const r = lerp((a >> 16) & 255, (b >> 16) & 255);
  const g = lerp((a >> 8) & 255, (b >> 8) & 255);
  const bl = lerp(a & 255, b & 255);
  return `#${((r << 16) | (g << 8) | bl).toString(16).padStart(6, '0')}`;
}
