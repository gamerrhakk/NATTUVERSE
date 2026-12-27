import * as THREE from 'three';

export interface SkyDomeRig {
  mesh: THREE.Mesh;
  uniforms: {
    uZenithColor: { value: THREE.Color };
    uHorizonColor: { value: THREE.Color };
    uGroundColor: { value: THREE.Color };
    uSunDir: { value: THREE.Vector3 };
    uSunColor: { value: THREE.Color };
    uCloudCover: { value: number };
    uCloudColor: { value: THREE.Color };
    uNightFactor: { value: number };
    uTime: { value: number };
    uWindSpeed: { value: number };
  };
  update: (elapsed: number, cameraPos: THREE.Vector3, windSpeed: number) => void;
}

export function createAtmosphericSkyDome(): SkyDomeRig {
  const uniforms = {
    uZenithColor: { value: new THREE.Color(0x3b78a8) },
    uHorizonColor: { value: new THREE.Color(0xe6be8a) },
    uGroundColor: { value: new THREE.Color(0x2d4332) },
    uSunDir: { value: new THREE.Vector3(-0.7, 0.25, 0.3).normalize() },
    uSunColor: { value: new THREE.Color(0xffe1a8) },
    uCloudCover: { value: 0.36 },
    uCloudColor: { value: new THREE.Color(0xfff1dc) },
    uNightFactor: { value: 0.0 },
    uTime: { value: 0.0 },
    uWindSpeed: { value: 1.0 },
  };

  const vertexShader = /* glsl */ `
    varying vec3 vWorldDir;
    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vWorldDir = normalize(position);
      vec4 pos = projectionMatrix * viewMatrix * worldPos;
      gl_Position = pos.xyww;
    }
  `;

  const fragmentShader = /* glsl */ `
    uniform vec3 uZenithColor;
    uniform vec3 uHorizonColor;
    uniform vec3 uGroundColor;
    uniform vec3 uSunDir;
    uniform vec3 uSunColor;
    uniform float uCloudCover;
    uniform vec3 uCloudColor;
    uniform float uNightFactor;
    uniform float uTime;
    uniform float uWindSpeed;
    varying vec3 vWorldDir;

    float hash(vec2 p) {
      return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
    }

    float noise(vec2 p) {
      vec2 i = floor(p);
      vec2 f = fract(p);
      vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(
        mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
        mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
        u.y
      );
    }

    float fbm(vec2 p) {
      float v = 0.0;
      float a = 0.5;
      mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
      for (int i = 0; i < 4; i++) {
        v += a * noise(p);
        p = rot * p * 2.02;
        a *= 0.5;
      }
      return v;
    }

    void main() {
      vec3 dir = normalize(vWorldDir);
      float elev = clamp(dir.y, -1.0, 1.0);

      // Smooth Rayleigh-inspired sky gradient (zenith -> horizon -> ground bounce)
      float hFactor = pow(1.0 - max(0.0, elev), 2.1);
      vec3 sky = mix(uZenithColor, uHorizonColor, hFactor);
      if (elev < 0.0) {
        sky = mix(uHorizonColor, uGroundColor, smoothstep(0.0, -0.22, elev));
      }

      // Soft sun disc & subtle warm Mie halo
      float sunDot = max(0.0, dot(dir, normalize(uSunDir)));
      float halo = pow(sunDot, 12.0) * 0.36 * (1.0 - uCloudCover * 0.65);
      float disc = smoothstep(0.9978, 0.9994, sunDot) * (1.0 - uCloudCover * 0.85);
      sky += uSunColor * (halo + disc * 1.15) * (1.0 - uNightFactor * 0.72);

      // Layered drifting Kerala clouds (bright golden cumulus -> brooding monsoon stratus)
      if (elev > 0.01) {
        vec2 uv = dir.xz / (elev + 0.24) * 1.25;
        uv += vec2(uTime * 0.012 * uWindSpeed, uTime * 0.005 * uWindSpeed);
        float c1 = fbm(uv);
        float c2 = fbm(uv * 2.15 - vec2(uTime * 0.008 * uWindSpeed, 0.0));
        float cloud = smoothstep(0.68 - uCloudCover * 0.44, 0.9 - uCloudCover * 0.16, c1 * 0.68 + c2 * 0.32);
        cloud *= smoothstep(0.01, 0.16, elev);
        vec3 litCloud = mix(uCloudColor * 0.72, uCloudColor * 1.08, clamp(c2 + sunDot * 0.35, 0.0, 1.0));
        sky = mix(sky, litCloud, cloud * (0.62 + uCloudCover * 0.32));
      }

      // Subtle night starlight
      if (uNightFactor > 0.25 && elev > 0.08) {
        vec2 suv = floor(dir.xz / (elev + 0.12) * 95.0);
        float st = hash(suv);
        float star = step(0.9965, st) * smoothstep(0.08, 0.35, elev);
        sky += vec3(0.85, 0.92, 1.0) * star * (uNightFactor - 0.25) * 0.85 * (1.0 - uCloudCover * 0.8);
      }

      gl_FragColor = vec4(sky, 1.0);
    }
  `;

  const geo = new THREE.SphereGeometry(320, 28, 18);
  const mat = new THREE.ShaderMaterial({
    uniforms,
    vertexShader,
    fragmentShader,
    side: THREE.BackSide,
    depthWrite: false,
    depthFunc: THREE.LessEqualDepth,
    fog: false,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false;
  mesh.renderOrder = -1000;

  return {
    mesh,
    uniforms,
    update: (elapsed: number, cameraPos: THREE.Vector3, windSpeed: number) => {
      mesh.position.copy(cameraPos);
      uniforms.uTime.value = elapsed;
      uniforms.uWindSpeed.value = windSpeed;
    },
  };
}
