import * as T from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { road, slope, cars } from "./race.js";

const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(61, 1, 0.12, 550);
let renderer;
scene.background = new T.Color(0xffce95);
scene.fog = new T.FogExp2(0xffd3a7, 0.0068);
const sun = new T.DirectionalLight(0xffe1bd, 2.1);
sun.position.set(-50, 55, -35);
scene.add(new T.HemisphereLight(0xfff6ee, 0xbdb1b7, 1.42), sun, sun.target);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  near: 1,
  far: 170,
  left: -48,
  right: 48,
  top: 48,
  bottom: -48,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.045;
sun.shadow.bias = -0.00018;
const sky = new T.Mesh(
  new T.SphereGeometry(430, 40, 24),
  new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    vertexShader:
      "varying vec3 p; void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `varying vec3 p;
void main(){
vec3 n=normalize(p);
float d=distance(n,normalize(vec3(-.42,.18,-1.)));
vec3 c=mix(vec3(1.,.65,.33),vec3(.13,.42,.77),smoothstep(.01,.62,n.y));
c+=vec3(1.,.6,.22)*.045/(.02+d)+vec3(1.)*(1.-smoothstep(.047,.05,d));
gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`,
  }),
);
scene.add(sky);
const batches = [],
  obj = new T.Object3D(),
  tint = new T.Color();
function batch(
  geo,
  max,
  mat = new T.MeshStandardMaterial({ roughness: 0.72 }),
) {
  const m = new T.InstancedMesh(geo, mat, max);
  m.frustumCulled = false;
  m.castShadow = m.receiveShadow = !mat.isMeshBasicMaterial;
  m.count = 0;
  m.instanceMatrix.setUsage(T.DynamicDrawUsage);
  scene.add(m);
  batches.push(m);
  return m;
}
const cube = batch(new T.BoxGeometry(), 7000),
  round = batch(
    new RoundedBoxGeometry(1, 1, 1, 2, 0.12),
    750,
    new T.MeshStandardMaterial({ roughness: 0.29 }),
  ),
  ball = batch(new T.DodecahedronGeometry(0.5, 0), 800),
  wheel = batch(
    new T.CylinderGeometry(0.5, 0.5, 1, 20).rotateZ(Math.PI / 2),
    600,
  ),
  lit = batch(new T.BoxGeometry(), 1000, new T.MeshBasicMaterial());
function cabinShape(front, back) {
  const geo = new RoundedBoxGeometry(1, 1, 1, 3, 0.095);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + 0.5,
      z = p.getZ(i);
    p.setXYZ(
      i,
      p.getX(i) * (1 - 0.1 * y),
      y - 0.5,
      z + y * (z < 0 ? front : -back),
    );
  }
  geo.computeVertexNormals();
  return batch(
    geo,
    120,
    new T.MeshStandardMaterial({ roughness: 0.21, metalness: 0.28 }),
  );
}
const cabins = [
  cabinShape(0.17, 0.065),
  cabinShape(0.18, 0.1),
  cabinShape(0.22, 0.19),
  cabinShape(0.06, 0.01),
];
let X = 0,
  Z = 0,
  A = 0,
  C = 1,
  S = 0;
function origin(x, z, a = 0) {
  X = x;
  Z = z;
  A = a;
  C = Math.cos(a);
  S = Math.sin(a);
}
function box(x, y, z, w, h, l, color, m = cube, tilt = 0) {
  obj.position.set(X + x * C + z * S, y, Z + z * C - x * S);
  obj.rotation.set(tilt, A, 0, "YXZ");
  obj.scale.set(w, h, l);
  obj.updateMatrix();
  m.setMatrixAt(m.count, obj.matrix);
  m.setColorAt(m.count++, tint.set(color));
}
const black = 0x15161b,
  glass = 0x243344,
  silver = 0x939ba6;
function car(id, paint, brake = false, detail = false) {
  let thar = id === 3,
    sedan = id === 2,
    auto = id === 4,
    h = thar ? 1.92 : sedan ? 1.43 : 1.68,
    l = thar ? 4 : sedan ? 4.53 : 4.32;
  if (auto) {
    box(0, 0.57, 0, 1.5, 0.95, 2.6, 0x168541, round);
    box(0, 1.37, 0, 1.43, 0.86, 2.36, black);
    box(0, 1.6, 0, 1.52, 0.78, 2.54, 0xffbe0a, round);
    box(0, 1.5, 1.28, 0.91, 0.36, 0.05, glass);
    for (let x of [-0.65, 0.65]) {
      box(x, 0.32, 0.84, 0.21, 0.58, 0.58, black, wheel);
      box(x, 0.75, 1.3, 0.15, 0.24, 0.05, 0xff2211, lit);
    }
    return;
  }
  const rear = l / 2,
    roof = sedan ? 2.38 : thar ? 2.65 : 3.03;
  box(0, 0.023, 0, 2.01, 0.035, l, 0x242427, round);
  box(0, 0.53, 0, 1.88, 0.48, l, black, round);
  box(0, 0.83, 0, 1.91, 0.64, l, paint, round);
  box(0, 1.02, 0.12, 1.85, 0.21, l - 0.38, paint, round);
  box(0, (h + 1) / 2, 0.4, 1.78, h - 1, roof - 0.12, glass, cabins[id]);
  box(
    0,
    h,
    thar ? 0.46 : sedan ? 0.44 : 0.55,
    1.65,
    0.09,
    roof * (thar ? 0.92 : sedan ? 0.62 : 0.75),
    thar ? black : paint,
    round,
  );
  box(0, 0.87, rear, 1.79, 0.22, 0.04, black, round);
  if (detail) {
    box(0, 1.03, rear - 0.05, 1.78, 0.11, 0.16, paint, round);
    box(0, 0.49, rear - 0.01, 1.76, 0.076, 0.105, paint, round);
    box(0, 0.8, rear + 0.04, 0.125, 0.066, 0.03, silver, round);
    box(0, h - 0.055, 0.4 + roof / 2 - 0.12, 0.46, 0.025, 0.07, 0xff3022, lit);
    box(0, 1.142, 0.4 + roof / 2 - 0.08, 0.79, 0.025, 0.045, black);
    for (let side of [-1, 1]) {
      box(side * 0.81, 0.66, rear + 0.014, 0.063, 0.28, 0.054, 0xc00510, lit);
      box(side * 0.68, 0.82, rear + 0.058, 0.22, 0.03, 0.031, 0xffc4a4, lit);
      box(side * 0.69, 0.45, rear + 0.046, 0.25, 0.035, 0.035, 0xd21217, lit);
    }
  }
  box(0, 0.58, rear, 0.55, 0.15, 0.035, 0xfffae1, lit);
  box(0, 0.33, rear, 1.47, 0.1, 0.06, silver);
  box(0, 0.77, -rear, 1.56, 0.46, 0.05, black);
  for (let sign of [-1, 1]) {
    let x = sign * 0.88;
    box(x * 0.97, (h + 1) / 2, 0.17, 0.074, h - 1, 0.11, black);
    box(x, 1.16, -0.87, 0.33, 0.12, 0.18, paint, round);
    box(
      x * 0.86,
      0.9,
      rear + 0.03,
      0.35,
      0.16,
      0.055,
      brake ? 0xff8877 : 0xff1624,
      lit,
    );
    box(x * 0.83, 0.93, -rear, 0.44, 0.16, 0.08, 0xfff8dc, lit);
    for (let end of [-1, 1]) {
      let z = end * l * 0.31,
        d = thar ? 0.84 : 0.73;
      box(x, d / 2, z, 0.29, d, d, black, wheel);
      box(sign * 1.032, d / 2, z, 0.02, d * 0.66, d * 0.66, silver, wheel);
      if (detail) {
        box(sign * 1.047, d / 2, z, 0.02, d * 0.49, d * 0.49, black, wheel);
        box(sign * 1.06, d / 2, z, 0.02, 0.18, 0.18, silver, wheel);
        box(sign * 0.96, 0.98, z * 0.62, 0.04, 0.05, 0.22, silver);
        box(sign * 0.68, 0.36, rear + 0.02, 0.23, 0.065, 0.04, black);
      }
    }
    if (!sedan && !thar)
      box(sign * 0.68, h + 0.065, 0.56, 0.055, 0.065, 2.03, silver);
  }
  if (thar) {
    box(0, 1, rear + 0.15, 0.9, 0.9, 0.36, black, ball);
  } else {
    box(
      0,
      0.92,
      rear + 0.035,
      1.35,
      0.047,
      0.04,
      brake ? 0xff7060 : 0xf41121,
      lit,
    );
    box(0, h, sedan ? 1.15 : id === 1 ? 1.56 : 1.67, 1.66, 0.058, 0.24, black);
  }
  if (detail) {
    if (thar) {
      for (let j = -3; j <= 3; j++)
        box(j * 0.15, 0.76, -rear - 0.034, 0.056, 0.34, 0.04, silver);
    } else {
      for (let j = 0; j < 4; j++)
        box(
          0,
          0.64 + 0.082 * j,
          -rear - 0.034,
          1.19,
          0.022,
          0.04,
          j === 3 ? silver : 0x38404a,
        );
      box(0, 0.78, -rear - 0.06, 0.18, 0.09, 0.05, silver, round);
      box(0, 0.46, -rear - 0.023, 1.4, 0.06, 0.035, silver);
      if (id === 2)
        box(0, 1.03, -rear - 0.02, 1.65, 0.034, 0.035, 0xfff7de, lit);
    }
    box(0, 0.7, rear + 0.022, 0.14, 0.05, 0.035, silver);
  }
}
const signs = new Map();
function sign(text, x, y, z, w, h, color = "#07664c") {
  let entry = signs.get(text);
  if (!entry) {
    const c = document.createElement("canvas");
    c.width = 768;
    c.height = 160;
    let g = c.getContext("2d");
    g.fillStyle = color;
    g.fillRect(0, 0, 768, 160);
    g.strokeStyle = g.fillStyle = "white";
    g.lineWidth = 6;
    g.strokeRect(6, 6, 756, 148);
    g.font = "bold 71px sans-serif";
    g.textAlign = "center";
    g.fillText(text, 384, 105, 720);
    let map = new T.CanvasTexture(c);
    map.colorSpace = T.SRGBColorSpace;
    entry = { mat: new T.MeshBasicMaterial({ map }), pool: [], used: 0 };
    signs.set(text, entry);
  }
  let m = entry.pool[entry.used];
  if (!m) {
    m = new T.Mesh(new T.PlaneGeometry(), entry.mat);
    entry.pool.push(m);
    scene.add(m);
  }
  entry.used++;
  m.visible = true;
  m.scale.set(w, h, 1);
  m.position.set(X + x * C + z * S, y, Z + z * C - x * S);
  m.rotation.y = A;
}
function gate() {
  const stone = 0xc88b58,
    trim = 0xad6846;
  for (let side of [-1, 1]) {
    box(side * 9, 12, 0, 8, 24, 10, stone);
    for (let y of [1, 4, 20, 23]) box(side * 9, y, 0, 9, 1, 11, trim);
    for (let i = 0; i < 12; i++)
      box(
        side * (5 - i * 0.2),
        23 + Math.sqrt(25 - (5 - i * 0.2) ** 2),
        0,
        0.4,
        8,
        10,
        stone,
      );
  }
  box(0, 29, 0, 26, 5, 10, stone);
  box(0, 32, 0, 28, 1.3, 11, trim);
  box(0, 34, 0, 21, 3, 9, stone);
  box(-16, 17, 0, 0.22, 34, 0.22, silver);
  for (let i = 0; i < 3; i++)
    box(
      -20,
      33 - i * 1.7,
      0,
      8,
      1.7,
      0.1,
      [0xff7422, 0xffffff, 0x148344][i],
      lit,
    );
  box(-20, 31.3, 0.06, 1.35, 1.35, 0.14, 0x162558, ball);
  sign("I N D I A", 0, 29, 5.1, 10, 2.5, "#b57e54");
}
const facade = [0xe0c29e, 0xf6e0bb, 0xbd8564, 0xdeaa79];
function street(r) {
  const { route, s, t } = r,
    base = Math.floor(s / 6);
  origin(0, -s);
  box(0, -0.45, 0, 600, 0.46, 800, 0x657338);
  for (let j = base - 4; j < base + 52; j++) {
    const d = j * 6,
      a = -Math.atan(slope(route, d)),
      len = 6 / Math.cos(a) + 0.56;
    origin(road(route, d), -d, a);
    box(0, -0.1, 0, 19, 0.2, len, 0x414147);
    for (let side of [-1, 1]) {
      box(side * 9.18, 0.015, 0, 0.11, 0.02, len, 0xfff6ce);
      box(side * 12, 0.06, 0, 5, 0.22, len + 0.35, 0xb49983);
      box(
        side * 9.56,
        0.15,
        0,
        0.36,
        0.31,
        len + 0.25,
        j % 2 ? 0xf5b91b : black,
      );
      for (let lane of [1.75, 5.25])
        box(
          side * lane,
          0.014,
          0,
          0.11,
          0.025,
          2.9,
          lane === 5.25 && side === 1 ? 0xffca34 : 0xfffdec,
        );
      if (j % 4 === 0) {
        box(side * 10.1, 4, 0, 0.14, 8, 0.14, black);
        box(side * 9.05, 8, 0, 2.25, 0.13, 0.15, black);
        box(side * 8.2, 7.87, 0, 1, 0.16, 0.4, 0xfff7cb, lit);
      }
      if (
        j % 3 === 0 &&
        !(side > 0 && route.landmark === "gate" && d > 100 && d < 240)
      ) {
        const x = side * 13;
        box(x, 3, 0, 0.56, 6, 0.6, 0x654434);
        for (let k = -1; k <= 1; k++)
          box(
            x + k * 2.1,
            6.8 + Math.cos(j + k),
            k,
            6,
            6,
            7,
            [0x53612b, 0x334923, 0x788139][k + 1],
            ball,
          );
      }
      if (j % 3 === 1 && (route.landmark === "circle" || d > 460 || d < 68)) {
        let h =
          route.landmark === "circle" && d < 2000
            ? 11
            : 10 + Math.abs((j * 7) % 17);
        let x = side * 23;
        box(
          x,
          h / 2,
          0,
          15,
          h,
          19,
          route.landmark === "circle" && d < 2000
            ? 0xffedda
            : facade[Math.abs(j) % 4],
        );
        for (let k = 4; k < h; k += 3) {
          box(side * 15.35, k, 0, 0.4, 0.25, 19, 0xffe2b8);
          for (let n = -2; n <= 2; n++)
            box(side * 15.43, k - 1.5, n * 3.5, 0.15, 1.78, 2.35, glass);
        }
        for (let n = -2; n <= 2; n++)
          box(side * 14.65, 2, n * 3.6, 0.7, 4, 0.7, 0xffe2b8);
        if (route.landmark === "circle" && d < 2000) {
          box(side * 14.7, 4.5, 0, 1.5, 1, 19, 0xfeefd9);
          box(side * 14.7, 11, 0, 1.5, 0.65, 19, 0xfff9e4);
          origin(road(route, d) + side * 14.13, -d, a - (side * Math.PI) / 2);
          sign(
            ["KHADI", "CHAAT HOUSE", "DELHI BOOKS", "CHAI CORNER"][
              Math.abs(j) % 4
            ],
            0,
            4.5,
            0,
            6,
            1,
            "#772521",
          );
          origin(road(route, d), -d, a);
        }
        if (j % 2) box(side * 20, h + 1, 0, 3, 2, 3, black);
      }
      if (j % 4 === side + 2 && d < s + 115) {
        let phase = t * 5 + j,
          x = side * (11.3 + Math.cos(j) * 0.6),
          z = 5 * Math.sin(t * 0.25 + j);
        let skin = 0x995432;
        box(
          x,
          1.1,
          z,
          0.47,
          0.66,
          0.31,
          [0xe7561c, 0x218674, 0xffba24, 0x2c5593, 0xcd3376][Math.abs(j) % 5],
          round,
        );
        box(x, 1.61, z, 0.31, 0.37, 0.32, skin, ball);
        box(x, 1.76, z, 0.35, 0.2, 0.35, black, ball);
        for (let dir of [-1, 1]) {
          let k = dir * Math.sin(phase) * 0.55;
          box(
            x + dir * 0.12,
            0.57,
            z + k * 0.25,
            0.18,
            0.55,
            0.19,
            glass,
            cube,
            k,
          );
          box(
            x + dir * 0.12,
            0.33,
            z + k * 0.43,
            0.17,
            0.34,
            0.17,
            glass,
            cube,
            k * 0.55,
          );
          box(
            x + dir * 0.31,
            1.06,
            z - k * 0.25,
            0.13,
            0.58,
            0.16,
            skin,
            cube,
            -k,
          );
        }
      }
    }
    if (j % 50 === 15) {
      box(-9.9, 3, 0, 0.25, 6, 0.25, silver);
      box(-5.5, 6.4, 0, 9, 0.24, 0.25, silver);
      sign(
        route.areas[Math.min(3, Math.floor((d / route.length) * 4))] + "  ↑",
        -5.7,
        6.5,
        0.2,
        9,
        2,
      );
    }
    if (j % 60 === 30)
      for (let k = -9; k <= 9; k++) box(k, 0.027, 0, 0.55, 0.02, 3, 0xe2dfcb);
  }
  if (route.landmark === "gate" && Math.abs(s - 230) < 330) {
    origin(road(route, 230) + 33, -230, -0.35);
    gate();
  }
  for (let d of r.stops)
    if (d - s < 315 && d - s > -115) {
      for (let k = 0; k < 15; k++) {
        let p = d + k * 6;
        origin(road(route, p), -p, -Math.atan(slope(route, p)));
        box(-7.25, 0.026, 0, 3.5, 0.02, 6.8, 0x178669);
        if (k % 7 === 0) {
          box(-9.7, 2, 0, 0.14, 4, 0.14, silver);
          sign("← FUEL", -8, 4, 0, 4, 1.2, "#10795d");
        }
      }
    }
  for (let finish of [route.length])
    if (Math.abs(s - finish) < 310) {
      origin(road(route, finish), -finish, -Math.atan(slope(route, finish)));
      for (let x of [-9.4, 9.4]) box(x, 3, 0, 0.5, 6, 0.5, black);
      sign(finish ? "FINISH" : "DELHI RUSH", 0, 6, 0, 19.4, 2.1, "#171719");
    }
  for (let line of [0, route.length])
    if (Math.abs(s - line) < 300) {
      origin(road(route, line), -line, -Math.atan(slope(route, line)));
      for (let i = -18; i <= 18; i++)
        for (let k = 0; k < 2; k++)
          box(
            i * 0.5,
            0.035,
            k * 0.5,
            0.5,
            0.03,
            0.5,
            (i + k) % 2 ? black : 0xffffff,
          );
    }
}
export function draw(canvas, r, preview) {
  if (!renderer) {
    renderer = new T.WebGLRenderer({ canvas, antialias: true });
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = T.PCFShadowMap;
  }
  let w = canvas.clientWidth,
    h = canvas.clientHeight;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  if (
    canvas.width !== Math.floor(w * renderer.getPixelRatio()) ||
    canvas.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  camera.aspect = w / h;
  for (let m of batches) m.count = 0;
  for (let e of signs.values()) {
    e.used = 0;
    e.pool.forEach((m) => (m.visible = false));
  }
  sky.visible = !preview;
  if (preview) {
    scene.background.set(0x191c22);
    origin(0, 0, 0.68);
    car(preview.id, preview.color, false, true);
    camera.position.set(0, 2.15, -7.8);
    camera.lookAt(0, 0.77, 0);
    camera.fov = 24;
  } else {
    scene.background.set(0xffce95);
    street(r);
    for (let a of r.vehicles)
      if (a.s > r.s - 11 && a.s < r.s + 245) {
        origin(
          road(r.route, a.s) + a.x,
          -a.s,
          -Math.atan(slope(r.route, a.s)) + (a.reverse ? Math.PI : 0),
        );
        car(a.type, cars[a.type]?.color);
      }
    let x = road(r.route, r.s) + r.x,
      yaw = Math.atan(slope(r.route, r.s));
    origin(x, -r.s, -Math.atan(r.heading));
    car(r.id, r.color, r.brake, true);
    sign(
      "DL 01  2097",
      0,
      0.59,
      (r.id === 2 ? 2.265 : r.id === 3 ? 2 : 2.16) + 0.03,
      0.59,
      0.16,
      "#303037",
    );
    camera.position.set(
      x - 8.6 * Math.sin(yaw),
      3.95,
      -r.s + 8.6 * Math.cos(yaw),
    );
    camera.lookAt(x + Math.sin(yaw) * 13, 0.15, -r.s - 13 * Math.cos(yaw));
    camera.fov = 58 + r.v * 0.16 + (camera.aspect < 1 ? 12 : 0);
    sky.position.copy(camera.position);
  }
  sun.target.position.set(
    camera.position.x,
    0,
    camera.position.z - (preview ? 0 : 32),
  );
  sun.position.copy(sun.target.position).add(new T.Vector3(-50, 55, -35));
  camera.updateProjectionMatrix();
  for (let m of batches) {
    m.instanceMatrix.needsUpdate = true;
    if (m.instanceColor) m.instanceColor.needsUpdate = true;
  }
  renderer.render(scene, camera);
}
