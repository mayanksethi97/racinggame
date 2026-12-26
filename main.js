import "@fontsource/anton/latin-400.css";
import "@fontsource/barlow/latin-600.css";
import "@fontsource/barlow-condensed/latin-800.css";
import "./style.css";
import {
  createIcons,
  Gamepad2,
  Volume2,
  VolumeX,
  Maximize,
  MapPin,
  ChevronDown,
  Flag,
  ChevronsRight,
  ChevronRight,
  Warehouse,
  Trophy,
  CarFront,
  Pencil,
  Pause,
  Fuel,
  X,
} from "lucide";
import { cars, routes, tune, createRace, step } from "./race";
import { draw } from "./world";
const $ = (s) => document.querySelector(s),
  canvas = $("#world"),
  dialog = $("dialog"),
  keys = new Set();
let prefs = {
  id: 0,
  map: 0,
  mode: 0,
  colors: cars.map((c) => c.color),
  best: [],
  sound: true,
  ...JSON.parse(localStorage.delhiRush || "{}"),
};
let race,
  playing = false,
  frameId,
  last,
  ctx,
  motor,
  gain;
function icons() {
  document.querySelectorAll(".sound").forEach((btn) => {
    btn.innerHTML =
      '<b data-lucide="' + (prefs.sound ? "volume-2" : "volume-x") + '"></b>';
    btn.onclick = () => {
      prefs.sound = !prefs.sound;
      save();
      icons();
      audio();
    };
    btn.title = prefs.sound ? "Mute" : "Enable sound";
  });
  createIcons({
    icons: {
      Gamepad2,
      Volume2,
      VolumeX,
      Maximize,
      MapPin,
      ChevronDown,
      Flag,
      ChevronsRight,
      ChevronRight,
      Warehouse,
      Trophy,
      CarFront,
      Pencil,
      Pause,
      Fuel,
      X,
    },
  });
}
function audio() {
  if (!prefs.sound || !playing) {
    if (gain) gain.gain.value = 0;
    return;
  }
  if (!ctx) {
    ctx = new AudioContext();
    motor = ctx.createOscillator();
    gain = ctx.createGain();
    let filter = ctx.createBiquadFilter();
    filter.frequency.value = 270;
    motor.type = "sawtooth";
    motor.connect(filter).connect(gain).connect(ctx.destination);
    motor.start();
  }
  ctx.resume();
  gain.gain.value = keys.has("ArrowUp") ? 0.075 : 0.036;
  motor.frequency.setTargetAtTime(
    39 + race.v * 1.3 + (race.v % 12) * 5,
    ctx.currentTime,
    0.07,
  );
}
function time(t) {
  return Math.floor(t / 60) + ":" + (t % 60).toFixed(2).padStart(5, "0");
}
function save() {
  localStorage.delhiRush = JSON.stringify(prefs);
  let route = routes[prefs.map];
  $("#route span").textContent = route.name;
  $("#route small").textContent = route.length / 1000 + " KM";
  $("#best").textContent = prefs.best[prefs.map]
    ? time(prefs.best[prefs.map])
    : "--:--.--";
  $("#carName").textContent = cars[prefs.id].name;
}
function close() {
  dialog.close();
  if (canvas.id === "preview") {
    canvas.id = "world";
    document.body.prepend(canvas);
    canvas.hidden = true;
  }
  if (race && !race.end) resume();
}
function modal(title, html) {
  $("article").innerHTML =
    "<h2>" +
    title +
    '</h2><button class="close" aria-label="Close"><b data-lucide="x"></b></button>' +
    html;
  $(".close").onclick = close;
  if (!dialog.open) dialog.showModal();
  icons();
}
dialog.oncancel = (e) => {
  e.preventDefault();
  $(".close").click();
};
$("#help").onclick = () =>
  modal(
    "HOW TO PLAY",
    `<p>Beat three rivals to the finish. Watch for oncoming traffic in the far right lane.</p>
<p><b>W / ↑</b> &nbsp; Accelerate<br><b>S / ↓</b> &nbsp; Brake<br><b>A D / ← →</b> &nbsp; Steer<br><b>Esc / P</b> &nbsp; Pause</p><p>On touchscreens, hold the driving buttons. Lift off the gas to coast. Move into the <b>green lane on the left</b> at fuel signs to top up. Slow down for more fuel.</p><p>Change routes under the title. Choose a car, paint and engine tune in the garage.</p>`,
  );
$("#full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : document.documentElement.requestFullscreen();
if (!document.fullscreenEnabled) $("#full").style.display = "none";
$("#route").onclick = () => {
  modal(
    "DELHI ROUTES",
    routes
      .map(
        (m, i) =>
          `<button class="choice ${prefs.map === i ? "selected" : ""}">${m.name} · ${m.length / 1000} km<small>${m.areas.join(" · ")}</small></button>`,
      )
      .join(""),
  );
  document.querySelectorAll(".choice").forEach(
    (el, i) =>
      (el.onclick = () => {
        prefs.map = i;
        save();
        close();
      }),
  );
};
function garage() {
  let id = prefs.id,
    car = tune(id, prefs.mode);
  modal(
    "GARAGE",
    `<div id="stand"></div><p style="text-align:center"><b>${car.hp} HP</b> base &nbsp; · &nbsp; ${Math.round(car.top)} km/h &nbsp; · &nbsp; ${Math.round(100 / car.burn)}% economy</p>
 <div class="grid">${cars.map((c, i) => `<button class="choice ${id === i ? "selected" : ""}">${c.name}</button>`).join("")}</div>
 <div class="colors">${[cars[id].color, "#f4ad13", "#acbdc7", "#1c2026", "#247e6c", "#7046aa"].map((color) => `<button aria-label="Paint ${color}" class="${color === prefs.colors[id] ? "selected" : ""}" style="background:${color}"></button>`).join("")}</div>
 <div class="tunes">${["Stock", "Sport", "Eco"].map((m, i) => `<button class="${prefs.mode === i ? "selected" : ""}">${m}</button>`).join("")}</div>
 <button class="cta" id="done">DONE</button>`,
  );
  canvas.hidden = false;
  canvas.id = "preview";
  $("#stand").append(canvas);
  draw(canvas, null, { id, color: prefs.colors[id] });
  document.querySelectorAll(".choice").forEach(
    (b, i) =>
      (b.onclick = () => {
        prefs.id = i;
        save();
        garage();
      }),
  );
  document.querySelectorAll(".colors button").forEach(
    (b) =>
      (b.onclick = () => {
        prefs.colors[id] = b.ariaLabel.split(" ")[1];
        save();
        garage();
      }),
  );
  document.querySelectorAll(".tunes button").forEach(
    (b, i) =>
      (b.onclick = () => {
        prefs.mode = i;
        save();
        garage();
      }),
  );
  $("#done").onclick = close;
}
$("#garage").onclick = $("#ride").onclick = garage;
function home() {
  race = null;
  playing = false;
  audio();
  dialog.close();
  canvas.hidden = true;
  $("#hud").hidden = true;
  $("#home").hidden = false;
}
function start() {
  dialog.close();
  $("#home").hidden = true;
  $("#hud").hidden = false;
  canvas.hidden = false;
  race = createRace(routes[prefs.map], prefs.id, prefs.mode);
  race.color = prefs.colors[prefs.id];
  resume();
}
function resume() {
  if (playing) return;
  dialog.close();
  playing = true;
  last = performance.now();
  audio();
  frameId = requestAnimationFrame(frame);
}
function stop() {
  cancelAnimationFrame(frameId);
  playing = false;
  keys.clear();
  audio();
  let end = race.end,
    record =
      end &&
      race.fuel >= 0 &&
      race.s >= race.route.length &&
      race.t < (prefs.best[prefs.map] || Infinity);
  if (record) {
    prefs.best[prefs.map] = race.t;
    save();
  }
  modal(
    end || "PAUSED",
    `<p>${race.route.name} &nbsp; · &nbsp; ${time(Math.max(0, race.t))} ${record ? "<b>Personal best!</b>" : ""}</p>
 ${end === "OUT OF FUEL" ? "<p>Use the green fuel lane or try the Eco tune.</p>" : ""}
 ${end ? "" : '<button class="sound" aria-label="Toggle sound"></button><br><button class="cta" id="resume">RESUME</button>'}
 <button id="restart" class="cta ${end ? "" : "secondary"}">RACE AGAIN</button>
 <button id="exit" class="cta secondary">MAIN MENU</button>`,
  );
  if (!end) $("#resume").onclick = resume;
  else $(".close").onclick = home;
  $("#restart").onclick = start;
  $("#exit").onclick = home;
}
function frame(now) {
  if (!playing) return;
  let dt = Math.min(0.18, (now - last) / 1000);
  last = now;
  while (dt > 0) {
    step(race, keys, Math.min(dt, 1 / 90));
    dt -= 1 / 90;
  }
  race.brake = keys.has("ArrowDown");
  draw(canvas, race);
  audio();
  let { rank, s, t, v, fuel, route, message, end } = race;
  $("#rank").textContent = rank + " / 4";
  $("#distance").textContent =
    Math.max(0, Math.ceil(route.length - s)) + " M  •  " + time(Math.max(0, t));
  $("progress").value = s / route.length;
  $("#notice").textContent =
    t < 0
      ? Math.ceil(-t)
      : t < 0.8
        ? "GO!"
        : message || (fuel < 18 ? "LOW FUEL" : "");
  $("#speed").textContent = Math.round(v * 3.6);
  $("meter").value = fuel;
  $("#fuel").textContent = Math.ceil(fuel) + "%";
  if (end) stop();
  else frameId = requestAnimationFrame(frame);
}
$("#start").onclick = start;
$("#pause").onclick = stop;
function key(e) {
  const k =
    {
      KeyW: "ArrowUp",
      KeyS: "ArrowDown",
      KeyA: "ArrowLeft",
      KeyD: "ArrowRight",
    }[e.code] || e.code;
  if (k === "Escape" || k === "KeyP") {
    if (e.type === "keydown" && !e.repeat && race && !race.end) {
      e.preventDefault();
      playing ? stop() : resume();
    }
    return;
  }
  if (playing && k.startsWith("Arrow")) {
    e.preventDefault();
    if (e.type === "keydown") keys.add(k);
    else keys.delete(k);
  }
}
window.onkeydown = window.onkeyup = key;
window.onblur = () => {
  if (playing) stop();
};
document.querySelectorAll("[data-key]").forEach((b) => {
  b.onpointerdown = (e) => {
    b.setPointerCapture(e.pointerId);
    keys.add(b.dataset.key);
  };
  b.onlostpointercapture = () => keys.delete(b.dataset.key);
  b.oncontextmenu = (e) => e.preventDefault();
});
home();
save();
icons();
