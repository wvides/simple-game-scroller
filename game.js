const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
ctx.imageSmoothingEnabled = false;

const hudEra = document.getElementById("era");
const hudHint = document.getElementById("hint");

const TILE = 16;
const VIEW_W = canvas.width;
const VIEW_H = canvas.height;
const MAP_W = 120;
const MAP_H = 120;

const keys = new Set();
const pressed = new Set();

const eras = {
  present: {
    name: "Present",
    sky: "#0b0b16",
    grass: "#3aa655",
    grass2: "#2f8e49",
    sand: "#b79b6f",
    sand2: "#9e845f",
    stone: "#5d647a",
    stone2: "#464c61",
    water: "#2b4b9b",
    water2: "#223a75",
    tree: "#1f5b2c",
    tree2: "#16411f",
    portalPast: "#6f4ab8",
    portalFuture: "#3aa7c2",
  },
  past: {
    name: "Past",
    sky: "#140d1f",
    grass: "#4b8b3b",
    grass2: "#3a6d2f",
    sand: "#b8894c",
    sand2: "#9f713f",
    stone: "#6a5f73",
    stone2: "#4c4452",
    water: "#29506b",
    water2: "#213e55",
    tree: "#2b6f3c",
    tree2: "#1d4e2a",
    portalPast: "#8c5cd9",
    portalFuture: "#3aa7c2",
  },
  future: {
    name: "Future",
    sky: "#050c18",
    grass: "#2fd0b4",
    grass2: "#1ea48e",
    sand: "#cdb38a",
    sand2: "#b09976",
    stone: "#7a8aa8",
    stone2: "#5f6f8b",
    water: "#2b65c7",
    water2: "#234f9c",
    tree: "#1c8e76",
    tree2: "#136557",
    portalPast: "#6f4ab8",
    portalFuture: "#4ae3ff",
  },
};

function makeRng(seed) {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 0xffffffff;
  };
}

const rng = makeRng(1337);

const map = [];
const blocks = [];

for (let y = 0; y < MAP_H; y++) {
  map[y] = [];
  blocks[y] = [];
  for (let x = 0; x < MAP_W; x++) {
    const n = rng();
    let tile = "grass";
    if (n > 0.78) tile = "stone";
    else if (n > 0.6) tile = "sand";
    map[y][x] = tile;
    blocks[y][x] = false;
  }
}

function carvePath(x1, y1, x2, y2) {
  let x = x1;
  let y = y1;
  while (x !== x2 || y !== y2) {
    map[y][x] = "sand";
    blocks[y][x] = false;
    if (x < x2) x++;
    else if (x > x2) x--;
    if (y < y2) y++;
    else if (y > y2) y--;
  }
}

for (let i = 0; i < 10; i++) {
  const x = Math.floor(rng() * MAP_W);
  const y = Math.floor(rng() * MAP_H);
  const x2 = Math.floor(rng() * MAP_W);
  const y2 = Math.floor(rng() * MAP_H);
  carvePath(x, y, x2, y2);
}

for (let y = 2; y < MAP_H - 2; y++) {
  for (let x = 2; x < MAP_W - 2; x++) {
    if (map[y][x] === "grass" && rng() > 0.86) {
      blocks[y][x] = true;
    }
    if (map[y][x] === "stone" && rng() > 0.7) {
      blocks[y][x] = true;
    }
  }
}

const portals = [
  { x: 18, y: 16, target: "past" },
  { x: 92, y: 80, target: "future" },
];

const hero = {
  x: 20,
  y: 20,
  w: 12,
  h: 14,
  speed: 2.2,
  dir: "down",
  moving: false,
  step: 0,
};

let era = "present";

function isBlocked(nx, ny) {
  const left = Math.floor(nx / TILE);
  const right = Math.floor((nx + hero.w) / TILE);
  const top = Math.floor(ny / TILE);
  const bottom = Math.floor((ny + hero.h) / TILE);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return true;
      if (blocks[y][x]) return true;
    }
  }
  return false;
}

function drawTile(x, y, palette, tile, t) {
  const px = x * TILE;
  const py = y * TILE;
  const v = (x + y) % 2 === 0;
  let c1 = palette.grass;
  let c2 = palette.grass2;
  if (tile === "sand") {
    c1 = palette.sand;
    c2 = palette.sand2;
  } else if (tile === "stone") {
    c1 = palette.stone;
    c2 = palette.stone2;
  }
  ctx.fillStyle = v ? c1 : c2;
  ctx.fillRect(px, py, TILE, TILE);

  if (tile === "stone") {
    ctx.fillStyle = v ? c2 : c1;
    ctx.fillRect(px + 4, py + 4, 3, 3);
    ctx.fillRect(px + 10, py + 9, 2, 2);
  }
  if (tile === "sand") {
    ctx.fillStyle = v ? c2 : c1;
    ctx.fillRect(px + 10, py + 3, 2, 2);
    ctx.fillStyle = v ? c1 : c2;
    ctx.fillRect(px + 4, py + 10, 2, 1);
  }
  if (tile === "grass") {
    const sway = Math.floor(Math.sin((t + x * 3 + y * 5) * 0.08) * 1);
    ctx.fillStyle = v ? c2 : c1;
    ctx.fillRect(px + 2 + sway, py + 3, 2, 2);
    ctx.fillRect(px + 8 - sway, py + 10, 2, 2);
  }
}

function drawTree(x, y, palette, t) {
  const px = x * TILE;
  const py = y * TILE;
  const sway = Math.floor(Math.sin((t + x * 7) * 0.05) * 1);
  ctx.fillStyle = palette.tree2;
  ctx.fillRect(px + 6, py + 9, 4, 7);
  ctx.fillRect(px + 5, py + 11, 6, 5);
  ctx.fillStyle = palette.tree;
  ctx.fillRect(px + 2 + sway, py + 2, 12, 8);
  ctx.fillRect(px + 4 + sway, py, 8, 4);
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.fillRect(px + 2 + sway, py + 8, 12, 2);
}

function drawRock(x, y, palette) {
  const px = x * TILE;
  const py = y * TILE;
  ctx.fillStyle = palette.stone2;
  ctx.fillRect(px + 2, py + 7, 12, 7);
  ctx.fillStyle = palette.stone;
  ctx.fillRect(px + 4, py + 5, 8, 4);
  ctx.fillStyle = "rgba(255,255,255,0.2)";
  ctx.fillRect(px + 6, py + 6, 2, 1);
}

function drawPortal(portal, palette, t) {
  const px = portal.x * TILE;
  const py = portal.y * TILE;
  const color = portal.target === "past" ? palette.portalPast : palette.portalFuture;
  const pulse = Math.floor(Math.sin(t * 0.08) * 2);
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.fillRect(px + 1, py + 12, 14, 3);
  ctx.fillStyle = "#0b0b16";
  ctx.fillRect(px + 2, py + 2, 12, 12);
  ctx.fillStyle = color;
  ctx.fillRect(px + 3 + pulse, py + 3, 10, 10);
  ctx.fillStyle = "rgba(255,255,255,0.8)";
  ctx.fillRect(px + 6, py + 6, 4, 4);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.fillRect(px + 5, py + 5, 1, 1);
}

function drawHero(x, y, t, moving) {
  const px = Math.floor(x);
  const bob = moving ? Math.sin(t * 0.25) * 1.6 : Math.sin(t * 0.08) * 0.7;
  const step = moving ? (Math.floor(t * 0.2) % 2) : 0;
  const py = Math.floor(y + bob);

  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.fillRect(px + 2, py + 13, 8, 2);

  // robe base
  ctx.fillStyle = "#2a1148";
  ctx.fillRect(px + 1, py + 2, 10, 6);
  ctx.fillStyle = "#5a38a8";
  ctx.fillRect(px + 1, py + 7, 10, 6);

  // robe trim
  ctx.fillStyle = "#7c5cf2";
  ctx.fillRect(px + 2, py + 10, 8, 2);
  ctx.fillStyle = "#3a1f6f";
  ctx.fillRect(px + 3, py + 9, 6, 1);

  // face
  ctx.fillStyle = "#f0c39f";
  ctx.fillRect(px + 3, py + 5, 6, 4);
  ctx.fillStyle = "#1d1235";
  ctx.fillRect(px + 4, py + 6, 1, 1);
  ctx.fillRect(px + 7, py + 6, 1, 1);
  ctx.fillStyle = "#cc9c7d";
  ctx.fillRect(px + 5, py + 7, 2, 1);

  // hat
  ctx.fillStyle = "#1a0c2f";
  ctx.fillRect(px + 1, py + 1, 10, 3);
  ctx.fillRect(px + 4, py, 4, 2);
  ctx.fillStyle = "#5b3fb5";
  ctx.fillRect(px + 3, py + 2, 6, 1);

  // feet animation
  ctx.fillStyle = "#1d1235";
  if (step === 0) {
    ctx.fillRect(px + 3, py + 12, 2, 2);
    ctx.fillRect(px + 7, py + 11, 2, 3);
  } else {
    ctx.fillRect(px + 3, py + 11, 2, 3);
    ctx.fillRect(px + 7, py + 12, 2, 2);
  }
}

let tick = 0;

function update() {
  tick += 1;
  let dx = 0;
  let dy = 0;
  if (keys.has("ArrowUp") || keys.has("KeyW")) {
    dy -= hero.speed;
    hero.dir = "up";
  }
  if (keys.has("ArrowDown") || keys.has("KeyS")) {
    dy += hero.speed;
    hero.dir = "down";
  }
  if (keys.has("ArrowLeft") || keys.has("KeyA")) {
    dx -= hero.speed;
    hero.dir = "left";
  }
  if (keys.has("ArrowRight") || keys.has("KeyD")) {
    dx += hero.speed;
    hero.dir = "right";
  }

  hero.moving = dx !== 0 || dy !== 0;

  const nx = hero.x + dx;
  const ny = hero.y + dy;
  if (!isBlocked(nx, hero.y)) hero.x = nx;
  if (!isBlocked(hero.x, ny)) hero.y = ny;

  const heroTileX = Math.floor((hero.x + hero.w / 2) / TILE);
  const heroTileY = Math.floor((hero.y + hero.h / 2) / TILE);
  const nearPortal = portals.find(
    (p) => Math.abs(p.x - heroTileX) <= 1 && Math.abs(p.y - heroTileY) <= 1
  );

  hudHint.textContent = nearPortal
    ? `Press E / Space to enter ${nearPortal.target} portal`
    : "";

  if (nearPortal && (pressed.has("KeyE") || pressed.has("Space"))) {
    era = nearPortal.target;
  }

  pressed.clear();
}

function draw() {
  const palette = eras[era];
  ctx.fillStyle = palette.sky;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  const targetCamX = hero.x + hero.w / 2 - VIEW_W / 2;
  const targetCamY = hero.y + hero.h / 2 - VIEW_H / 2;

  const smooth = 0.08;
  draw.camX = draw.camX ?? targetCamX;
  draw.camY = draw.camY ?? targetCamY;
  draw.camX += (targetCamX - draw.camX) * smooth;
  draw.camY += (targetCamY - draw.camY) * smooth;

  const camX = Math.floor(draw.camX);
  const camY = Math.floor(draw.camY);

  const startX = Math.max(0, Math.floor(camX / TILE));
  const startY = Math.max(0, Math.floor(camY / TILE));
  const endX = Math.min(MAP_W - 1, Math.ceil((camX + VIEW_W) / TILE));
  const endY = Math.min(MAP_H - 1, Math.ceil((camY + VIEW_H) / TILE));

  ctx.save();
  ctx.translate(-camX, -camY);

  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      drawTile(x, y, palette, map[y][x], tick);
    }
  }

  for (let y = startY; y <= endY; y++) {
    for (let x = startX; x <= endX; x++) {
      if (blocks[y][x]) {
        if (map[y][x] === "grass") drawTree(x, y, palette, tick);
        else drawRock(x, y, palette);
      }
    }
  }

  portals.forEach((portal) => {
    if (
      portal.x >= startX &&
      portal.x <= endX &&
      portal.y >= startY &&
      portal.y <= endY
    ) {
      drawPortal(portal, palette, tick);
    }
  });

  drawHero(hero.x, hero.y, tick, hero.moving);

  // soft vignette to modernize the look
  ctx.fillStyle = "rgba(0,0,0,0.18)";
  ctx.fillRect(0, 0, VIEW_W, 12);
  ctx.fillRect(0, VIEW_H - 12, VIEW_W, 12);

  ctx.restore();

  hudEra.textContent = `Era: ${palette.name}`;
}

function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener("keydown", (event) => {
  keys.add(event.code);
  pressed.add(event.code);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.code);
});

loop();
