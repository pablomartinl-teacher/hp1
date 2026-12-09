import Phaser from 'phaser';

const FRAG_SHADER = `
#define SHADER_NAME TRADIGITAL_PAPER_FS
precision mediump float;

uniform sampler2D uMainSampler;
uniform float uTime;
uniform vec2 uResolution;
uniform float uGrainStrength;
uniform float uVignetteStrength;

varying vec2 outTexCoord;

// Ruido hash ligero para emular grano de papel de acuarela prensado en frío
float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float paperTexture(vec2 uv) {
  vec2 px = uv * uResolution * 0.42;
  vec2 i = floor(px);
  vec2 f = fract(px);
  f = f * f * (3.0 - 2.0 * f);

  float a = hash(i);
  float b = hash(i + vec2(1.0, 0.0));
  float c = hash(i + vec2(0.0, 1.0));
  float d = hash(i + vec2(1.0, 1.0));

  float coarse = mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
  float fine = hash(floor(uv * uResolution * 0.9));
  return mix(coarse, fine, 0.35);
}

void main() {
  vec4 color = texture2D(uMainSampler, outTexCoord);

  // 1. Regla de cero negro puro: elevar las sombras hacia ciruela cálido (#241322)
  vec3 plumFloor = vec3(0.141, 0.075, 0.133);
  color.rgb = max(color.rgb, plumFloor * 0.85);
  color.rgb = mix(plumFloor, color.rgb, 0.94);

  // 2. Grano de papel de acuarela prensado en frío
  float paper = paperTexture(outTexCoord);
  float grain = (paper - 0.5) * uGrainStrength;
  // El papel afecta ligeramente más a tonos medios y cálidos
  color.rgb += vec3(grain * 1.05, grain * 0.98, grain * 0.90);

  // 3. Viñeteado suave en tono burdeos-ciruela (encuadre teatral)
  vec2 centered = outTexCoord - 0.5;
  float dist = length(centered * vec2(1.15, 1.0));
  float vig = smoothstep(0.42, 0.88, dist);
  vec3 vigColor = vec3(0.18, 0.08, 0.14);
  color.rgb = mix(color.rgb, vigColor, vig * uVignetteStrength);

  gl_FragColor = vec4(color.rgb, color.a);
}
`;

/**
 * PostFX Pipeline WebGL que unifica cualquier ilustración PNG/WebP
 * con textura de papel prensado en frío, sombras ciruela y viñeteado suave.
 */
export class TradigitalPaperFX extends Phaser.Renderer.WebGL.Pipelines.PostFXPipeline {
  constructor(game) {
    super({
      game,
      name: 'TradigitalPaperFX',
      fragShader: FRAG_SHADER
    });
    this._grainStrength = 0.055;
    this._vignetteStrength = 0.32;
  }

  onPreRender() {
    this.set1f('uTime', this.game.loop.time * 0.001);
    this.set2f('uResolution', this.renderer.width, this.renderer.height);
    this.set1f('uGrainStrength', this._grainStrength);
    this.set1f('uVignetteStrength', this._vignetteStrength);
  }

  setIntensity(grain = 0.055, vignette = 0.32) {
    this._grainStrength = grain;
    this._vignetteStrength = vignette;
  }
}
