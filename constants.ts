export const APP_NAME = "Unity in Diversity";

export const CATEGORIES: { label: string; value: any; color: string }[] = [
  { label: "Skin Tone", value: "Skin Tone", color: "#eebb99" },
  { label: "Pride", value: "Pride", color: "#ff6b6b" },
  { label: "Culture", value: "Culture", color: "#4ecdc4" },
  { label: "Custom", value: "Custom", color: "#a8dadc" },
];

// GLSL Shaders
export const vertexShaderSource = `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPos;
uniform float uTime;

void main() {
  vUv = uv;
  vNormal = normal;
  vec3 pos = position;
  
  // Subtle breathing animation
  float breathe = 0.5 * sin(uTime * 0.5 + position.x * 0.1 + position.y * 0.1);
  pos.z += breathe;
  
  vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
  vViewPos = -mvPosition.xyz;
  gl_Position = projectionMatrix * mvPosition;
}
`;

export const fragmentShaderSource = `
precision highp float;
uniform sampler2D uTexture;
uniform sampler2D uNormal; 
uniform vec3 uLightDir;
uniform float uTime;
uniform vec3 uRimColor;
uniform float uHover; 

varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vViewPos;

float rand(vec2 co){
  return fract(sin(dot(co.xy ,vec2(12.9898,78.233))) * 43758.5453);
}

void main() {
  vec4 texColor = texture2D(uTexture, vUv);
  vec3 albedo = texColor.rgb;
  
  vec3 nMap = texture2D(uNormal, vUv).rgb * 2.0 - 1.0;
  vec3 n = normalize(vNormal + nMap * 0.3); 

  // Lighting
  vec3 lightDir = normalize(uLightDir);
  float lambert = max(dot(n, lightDir), 0.0);
  
  // Fresnel Rim
  vec3 viewDir = normalize(vViewPos);
  float fresnel = pow(1.0 - max(dot(viewDir, n), 0.0), 3.0);
  
  // Composition
  vec3 lit = albedo * (0.3 + 0.7 * lambert); // Ambient + Diffuse
  
  // Add rim glow - boosted by hover state
  vec3 rim = uRimColor * fresnel * (0.8 + uHover * 2.0);
  lit += rim;

  // Add extra emission for the glowy look
  lit += albedo * 0.2; 

  // Film grain
  float grain = (rand(vUv * uTime) - 0.5) * 0.04;
  lit += grain;

  gl_FragColor = vec4(lit, texColor.a);
}
`;