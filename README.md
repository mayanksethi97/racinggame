# Delhi Rush

A single-player 3D street racer built with Three.js and Vite. Race three computer drivers in the 3.2 km India Gate Sprint or the 4.6 km Connaught Place Run. The roads are fictional courses inspired by Delhi. Distances, car specifications and fuel consumption are gameplay values. Cars, traffic and pedestrians use stylized procedural geometry. The menu uses an AI-generated illustration.

## Play locally

Use Node.js 22.12+ and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Click the route under the title to change courses. In Garage, choose the Creta, Grand Vitara, Verna or Thar, then select paint and a tune. Sport increases speed and fuel use. Eco extends your range. The game saves selections and personal bests in this browser.

Hold W or ↑ for throttle, S or ↓ to brake, and A/D or ←/→ to steer. Tap the steering keys for small changes at speed. Use Esc or P to pause. On a phone, hold the on-screen controls.

Avoid traffic, especially the oncoming lane on the far right. Drive through the green lane on the left every 950 m for fuel. Slowing down gives you more time to fill up. An empty tank lets you coast until you stop.

## Verify and build

```sh
npx playwright install chromium
npm test
npm run build
```

Serve the contents of dist at the web root. Tests cover both routes with all four cars, refuelling, running out of fuel, and a mobile browser flow.

## Add a route

Append a route in race.js with its city, name, length in metres, four area names, and a list of amplitude and wavelength-scale pairs for the road's cosine curves. Keep existing route order because saved best times use the route index. The simulation and renderer share the same road function. Add custom scenery in world.js using the route's landmark field. Update the title and menu art in index.html and style.css when expanding beyond Delhi.
