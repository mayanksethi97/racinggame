import { test, expect } from "@playwright/test";
import { createRace, step, routes, cars } from "./race";
const gas = new Set(["ArrowUp"]);
for (const route of routes)
  for (const [i, car] of cars.entries()) {
    test(car.name + " can finish " + route.name, () => {
      let r = createRace(route, i, 0);
      for (let j = 0; j < 20000 && !r.end; j++) {
        let input = new Set(gas);
        let near = r.vehicles.filter((a) => a.s > r.s - 6 && a.s < r.s + 50);
        let options = [-7, -3.5, 0, 3.5].filter(
          (x) => !near.some((a) => Math.abs(a.x - x) < 2.1),
        );
        let target =
          options.sort((a, b) => Math.abs(a - r.x) - Math.abs(b - r.x))[0] ??
          r.x;
        if (
          r.stops.some((s) => r.s > s - 140 && r.s < s + 86) &&
          options.includes(-7)
        )
          target = -7;
        let error = target - r.x;
        if (Math.abs(error) > 0.4)
          input.add(error > 0 ? "ArrowRight" : "ArrowLeft");
        step(r, input, 1 / 90);
      }
      console.log(car.name, r.end, Math.round(r.s), Math.round(r.t));
      expect(r.end).toMatch(/PLACE/);
    });
  }
test("empty tank and coasting", () => {
  let r = createRace(routes[1], 2, 1);
  r.fuel = 0.2;
  for (let i = 0; i < 4000; i++) step(r, gas, 0.01);
  expect(r.end).toBe("OUT OF FUEL");
});
test("green lane replenishes fuel", () => {
  let r = createRace(routes[0], 1, 0);
  Object.assign(r, { t: 14, x: -7, s: 960, fuel: 30 });
  step(r, gas, 0.01);
  expect(r.fuel).toBeGreaterThan(30);
});
