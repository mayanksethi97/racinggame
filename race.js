export const cars = [
  {
    name: "Hyundai Creta",
    hp: 160,
    top: 193,
    acc: 6.8,
    grip: 1,
    burn: 1,
    color: "#e32629",
  },
  {
    name: "Grand Vitara",
    hp: 116,
    top: 175,
    acc: 5.8,
    grip: 0.96,
    burn: 0.72,
    color: "#2357b7",
  },
  {
    name: "Hyundai Verna",
    hp: 165,
    top: 212,
    acc: 7.4,
    grip: 1.12,
    burn: 1.08,
    color: "#f1f1ed",
  },
  {
    name: "Mahindra Thar",
    hp: 150,
    top: 163,
    acc: 6.2,
    grip: 0.85,
    burn: 1.15,
    color: "#314338",
  },
];
export const routes = [
  {
    city: "Delhi",
    landmark: "gate",
    name: "India Gate Sprint",
    length: 3200,
    areas: ["Kartavya Path", "India Gate", "Tilak Marg", "Mandi House"],
    waves: [
      [31, 135],
      [9, 67],
    ],
  },
  {
    city: "Delhi",
    landmark: "circle",
    name: "Connaught Place Run",
    length: 4600,
    areas: ["Janpath", "Inner Circle", "Barakhamba Road", "Mandi House"],
    waves: [
      [38, 113],
      [12, 59],
    ],
  },
];
export function road(route, s) {
  return route.waves.reduce((x, [a, b]) => x + a * Math.cos(s / b), 0);
}
export function slope(route, s) {
  return (road(route, s + 0.1) - road(route, s - 0.1)) * 5;
}
export function tune(id, mode) {
  let c = cars[id],
    power = [1, 1.08, 0.94][mode];
  return {
    ...c,
    top: c.top * power,
    acc: c.acc * power,
    burn: c.burn * [1, 1.24, 0.74][mode],
  };
}
export const lanes = [-7, -3.5, 0, 3.5, 7];
export function createRace(route, id, mode) {
  const rivals = cars
    .flatMap((c, i) => (i === id ? [] : [i]))
    .map((type, i) => ({
      type,
      s: 5 + i * 6,
      x: lanes[i + 1],
      v: 0,
      lane: i + 1,
      rival: true,
    }));
  const traffic = Array.from(
    { length: Math.ceil(route.length / 64) },
    (_, i) => {
      let lane = [1, 3, 0, 4, 2, 0, 3, 1, 2][i % 9],
        reverse = lane === 4;
      return {
        type: (i * 3 + 1) % 5,
        s: 100 + i * 64,
        x: lanes[lane],
        v: reverse ? -13 : 10 + lane * 2,
        reverse,
        lane,
      };
    },
  );
  return {
    route,
    car: tune(id, mode),
    id,
    s: 0,
    v: 0,
    x: -3.5,
    heading: 0,
    fuel: 100,
    t: -3,
    vehicles: [...rivals, ...traffic],
    rank: 4,
    hit: 0,
    stops: Array.from(
      { length: Math.floor((route.length - 300) / 950) },
      (_, i) => 950 * (i + 1),
    ),
  };
}
export function step(r, keys, dt) {
  if (r.end) return;
  r.t += dt;
  if (r.t < 0) return;
  const { car, route } = r;
  let gas = keys.has("ArrowUp") && r.fuel > 0,
    brake = keys.has("ArrowDown"),
    steer = Number(keys.has("ArrowRight")) - Number(keys.has("ArrowLeft"));
  const factor = (r.v * 3.6) / car.top;
  r.v = Math.max(
    0,
    r.v +
      dt *
        ((gas ? car.acc * (1 - 0.83 * factor ** 2) : 0) -
          0.32 -
          0.8 * factor ** 2 -
          (brake ? 12 : 0)),
  );
  r.fuel = Math.max(
    0,
    r.fuel -
      dt *
        (0.035 +
          r.v * car.burn * (0.009 + (gas ? 0.012 : 0) + 0.012 * factor ** 2)),
  );
  let target = slope(route, r.s + 3);
  r.heading +=
    (target + steer * 0.36 * car.grip - r.heading) * Math.min(1, dt * 5);
  r.x += (r.heading - slope(route, r.s)) * dt * r.v;
  r.s += r.v * dt;
  if (Math.abs(r.x) > 8.1) {
    r.x = Math.sign(r.x) * 8.1;
    r.v *= Math.exp(-dt * 1.5);
    r.heading = target;
  }
  r.hit -= dt;
  r.message = "";
  for (let stop of r.stops) {
    let d = stop - r.s;
    if (d < 260 && d > 0)
      r.message = "FUEL  ←  LEFT LANE  ·  " + Math.ceil(d) + " M";
    if (d <= 0 && d > -90) {
      if (r.x < -5.2) {
        r.fuel = Math.min(100, r.fuel + dt * 26);
        r.message = "REFUELLING";
      } else r.message = "←  FUEL";
    }
  }
  for (let [i, a] of r.vehicles.entries()) {
    if (a.rival) {
      let blocked = (lane, behind, ahead) =>
        r.vehicles.some(
          (b) =>
            b !== a &&
            Math.abs(b.x - lanes[lane]) < 2 &&
            b.s - a.s > -behind &&
            b.s - a.s < ahead,
        );
      let slow = blocked(a.lane, 0, 37);
      if (slow && Math.abs(a.x - lanes[a.lane]) < 0.1) {
        let next = [a.lane - 1, a.lane + 1].find(
          (l) => l >= 0 && l < 4 && !blocked(l, 9, 47),
        );
        if (next != null) {
          a.lane = next;
          slow = false;
        }
      }
      a.x +=
        Math.sign(lanes[a.lane] - a.x) *
        Math.min(dt * 5, Math.abs(lanes[a.lane] - a.x));
      a.v = Math.max(
        0,
        Math.min(
          (cars[a.type].top / 3.6) * (0.75 + i * 0.025),
          a.v + dt * (slow ? -11 : cars[a.type].acc * 0.72),
        ),
      );
    }
    a.s += a.v * dt;
    if (a.reverse && a.s < r.s - 60) a.s = r.s + 420 + i * 22;
    if (Math.abs(a.s - r.s) < 4.3 && Math.abs(a.x - r.x) < 1.87) {
      if (a.s >= r.s && a.v > 0) {
        r.v = Math.min(r.v, a.v * 0.88);
        r.s = a.s - 4.3;
      } else if (a.v < 0) {
        r.v *= 0.28;
        r.x = a.x - 2.2;
      } else {
        a.s = r.s - 4.31;
        if (a.rival) a.v = Math.min(a.v, r.v);
      }
      r.hit = 0.48;
    }
  }
  r.rank = 1 + r.vehicles.filter((a) => a.rival && a.s > r.s).length;
  if (r.hit > 0) r.message = "CONTACT";
  if (!r.fuel) {
    r.message = "EMPTY • COASTING";
    if (r.v < 1) r.end = "OUT OF FUEL";
  }
  if (r.s >= route.length)
    r.end = ["", "1ST PLACE", "2ND PLACE", "3RD PLACE", "4TH PLACE"][r.rank];
}
