import * as THREE from 'three';

export const LAMP_LIGHTS = 3;

export const litUniforms = {
  lampLow: { value: Array.from({ length: LAMP_LIGHTS }, () => new THREE.Vector3()) },
  lampHigh: { value: Array.from({ length: LAMP_LIGHTS }, () => new THREE.Vector3()) },
  eyeGlow: { value: new THREE.Color(0.05, 0.06, 0.08) },
  skyGlow: { value: new THREE.Color(0.1, 0.13, 0.2) },
  wetTime: { value: 0 },
  houseLow: { value: new THREE.Vector3() },
  houseHigh: { value: new THREE.Vector3() },
  courtyard: { value: new THREE.Vector4() },
  roomLift: { value: 1.5 },
  cellarLift: { value: new THREE.Color(2.9, 2.45, 1.95) },
};

const declarations = `
uniform vec3 lampLow[ ${LAMP_LIGHTS} ];
uniform vec3 lampHigh[ ${LAMP_LIGHTS} ];
uniform vec3 eyeGlow;
uniform vec3 skyGlow;
uniform float wetTime;
uniform vec3 houseLow;
uniform vec3 houseHigh;
uniform vec4 courtyard;
uniform float roomLift;
uniform vec3 cellarLift;
float lampReach( vec3 low, vec3 high, vec3 point ) {
  vec3 outside = max( max( low - point, point - high ), 0.0 );
  return 1.0 - smoothstep( 0.0, 0.13, length( outside ) );
}
vec3 darkLift( vec3 point ) {
  float open = step( courtyard.x, point.x ) * step( point.x, courtyard.z ) * step( courtyard.y, point.z ) * step( point.z, courtyard.w );
  float room = lampReach( houseLow, houseHigh, point ) * ( 1.0 - open );
  return mix( mix( vec3( 1.0 ), vec3( roomLift ), room ), cellarLift, smoothstep( -0.1, -1.4, point.y ) );
}
void main() {`;

const lights = THREE.ShaderChunk.lights_fragment_begin.replace(
  'getPointLightInfo( pointLight, geometryPosition, directLight );',
  `getPointLightInfo( pointLight, geometryPosition, directLight );
   #if UNROLLED_LOOP_INDEX < ${LAMP_LIGHTS}
   {
   float reach = lampReach( lampLow[ i ], lampHigh[ i ], litPoint );
   litShare = max( litShare, reach * step( 0.01, pointLight.color.r ) );
   directLight.color *= reach;
   }
   #endif`,
);

const litBegin = `
vec3 litPoint = ( vec4( - vViewPosition - viewMatrix[ 3 ].xyz, 0.0 ) * viewMatrix ).xyz;
float litShare = 0.0;
${lights}
vec3 lift = mix( darkLift( litPoint ), vec3( 1.0 ), litShare );
irradiance *= lift;
float eyeDistance = length( vViewPosition );
float eyeFacing = 0.35 + 0.65 * saturate( dot( normal, vViewPosition / eyeDistance ) );
reflectedLight.directDiffuse += eyeGlow * lift * diffuseColor.rgb * eyeFacing / ( 1.0 + eyeDistance * eyeDistance * 0.16 );
`;

const wetNormal = `
float wetness = smoothstep( 0.35, 0.98, diffuseColor.a );
vec3 wetPoint = ( vec4( - vViewPosition - viewMatrix[ 3 ].xyz, 0.0 ) * viewMatrix ).xyz;
vec2 ripple = vec2(
  sin( wetPoint.x * 21.0 + wetTime * 5.1 + sin( wetPoint.z * 13.0 + wetTime * 3.0 ) * 2.0 ),
  sin( wetPoint.z * 19.0 - wetTime * 4.3 + sin( wetPoint.x * 15.0 - wetTime * 2.6 ) * 2.0 )
) * 0.05;
vec3 poolNormal = normalize( ( viewMatrix * vec4( ripple.x, 1.0, ripple.y, 0.0 ) ).xyz );
normal = normalize( mix( normal, poolNormal, wetness ) );
`;

const wetSpecular = 'float specularStrength = 0.12 + 0.88 * smoothstep( 0.25, 0.85, diffuseColor.a );';

const wetSky = `
float grazing = pow( 1.0 - saturate( dot( normal, normalize( vViewPosition ) ) ), 3.0 );
reflectedLight.indirectSpecular += skyGlow * wetness * ( 0.05 + 0.95 * grazing );
`;

const swayVertex = `#include <begin_vertex>
vec4 swayPoint = modelMatrix * vec4( transformed, 1.0 );
float gust = sin( wetTime * 1.3 + swayPoint.x * 0.35 + swayPoint.z * 0.21 ) + 0.45 * sin( wetTime * 3.7 + swayPoint.x * 1.9 + swayPoint.y * 1.3 );
transformed += vec3( 0.1, -0.05, 0.07 ) * gust * sway;
`;

export function lit(material, { wet = false, sway = false } = {}) {
  if (material.userData.lit) return material;
  material.userData.lit = true;
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, litUniforms);
    let source = shader.fragmentShader
      .replace('void main() {', declarations)
      .replace('#include <lights_fragment_begin>', litBegin + (wet ? wetSky : ''));
    if (wet) {
      source = source
        .replace('#include <specularmap_fragment>', wetSpecular)
        .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>\n${wetNormal}`);
    }
    shader.fragmentShader = source;
    if (sway) {
      shader.vertexShader = shader.vertexShader
        .replace('void main() {', 'attribute float sway;\nuniform float wetTime;\nvoid main() {')
        .replace('#include <begin_vertex>', swayVertex);
    }
  };
  material.customProgramCacheKey = () => `lit${wet ? '-wet' : ''}${sway ? '-sway' : ''}`;
  return material;
}

export function adoptLit(object) {
  object.traverse((child) => {
    if (!child.isMesh) return;
    for (const material of [child.material].flat()) {
      if (material.lights && !material.isShaderMaterial && !material.userData.lit) {
        lit(material);
        material.needsUpdate = true;
      }
    }
  });
}
