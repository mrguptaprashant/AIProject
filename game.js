// Racing Jump Game using Kaboom.js
// Features: player car, jump on Space, AI cars, obstacles, score, game over

// Initialize Kaboom (context API)
const k = kaboom({
  touchToMouse: true,
  canvas: document.getElementById("game"),
  width: 900,
  height: 600,
  background: [17, 17, 17],
  debug: false,
});

// Use context methods via k.* to avoid version-specific globals

// Constants
const GAME_WIDTH = 900;
const GAME_HEIGHT = 600;

const LANE_COUNT = 3;
const LANE_HEIGHT = GAME_HEIGHT / (LANE_COUNT + 1); // center lanes
const ROAD_LEFT = 160;
const ROAD_RIGHT = GAME_WIDTH - 160;
const ROAD_WIDTH = ROAD_RIGHT - ROAD_LEFT;

// Speeds
let worldSpeed = 320; // base forward speed (scrolling)
const maxSpeed = 520;
const speedIncreasePerSecond = 6;
let isFrozen = false;
let freezeTimer = 0;

// Jump physics
const jumpVelocity = 560;
const gravityStrength = 1400;

// Lane helper: returns y for lane index 0..LANE_COUNT-1
function laneY(i) {
  return (i + 1) * LANE_HEIGHT;
}

// Random x inside road
function randomRoadX() {
  return ROAD_LEFT + k.rand(40, ROAD_WIDTH - 40);
}

// Draw background road and lane lines
function drawRoad() {
  k.add([
    k.rect(ROAD_WIDTH, GAME_HEIGHT),
    k.pos(ROAD_LEFT, 0),
    k.color(40, 40, 40),
    k.area(),
    { isRoad: true },
  ]);

  for (let i = 0; i < LANE_COUNT; i++) {
    k.add([
      k.rect(ROAD_WIDTH, 4),
      k.pos(ROAD_LEFT, laneY(i) + 34),
      k.color(80, 80, 80),
      k.opacity(0.5),
    ]);
  }

  // (No physics ground needed; jump is handled manually)
}

// Scene: Game
k.scene("game", (opts = {}) => {
  // Reset global state for fresh run
  isFrozen = false;
  freezeTimer = 0;
  worldSpeed = 320;
  drawRoad();

  // UI removed to avoid any file:// font loading issues
  let scoreValue = 0;
  const lastScore = typeof opts.lastScore === "number" ? opts.lastScore : 0;
  if (lastScore > 0) {
    try { document.title = `Kaboom.js Racing Jump Game — Score: ${lastScore}`; } catch {}
  } else {
    try { document.title = "Kaboom.js Racing Jump Game"; } catch {}
  }

  // Player car
  const player = k.add([
    k.rect(54, 90),
    k.pos(ROAD_LEFT + ROAD_WIDTH * 0.25, laneY(1) - 90),
    k.area(),
    k.color(46, 204, 113),
    k.outline(4, k.rgb(20, 20, 20)),
    { kind: "player", vy: 0, jumping: false },
  ]);

  // Car look: wheels + windows following the player
  function part(w, h, dx, dy, col) {
    return k.add([
      k.rect(w, h),
      k.pos(() => player.pos.add(dx, dy)),
      k.color(...col),
      k.opacity(0.95),
    ]);
  }

  // Wheels
  part(12, 16, -6, 10, [20, 20, 20]); // front-left
  part(12, 16, -6, 64, [20, 20, 20]); // rear-left
  part(12, 16, 48, 10, [20, 20, 20]); // front-right
  part(12, 16, 48, 64, [20, 20, 20]); // rear-right
  // Windows / hood
  part(40, 18, 7, 8, [200, 255, 255]); // windshield
  part(40, 14, 7, 36, [190, 230, 230]); // roof
  part(40, 18, 7, 62, [180, 220, 220]); // rear window

  // Player name on the car (small font), follows player
  // Background label for contrast
  k.add([
    k.rect(36, 14),
    k.pos(() => player.pos.add(8, 40)),
    k.color(0, 0, 0),
    k.opacity(0.6),
  ]);
  k.add([
    k.text("ayaan", { size: 16 }),
    k.pos(() => player.pos.add(10, 41)),
    k.color(255, 255, 255),
    k.outline(2, k.rgb(20, 20, 20)),
  ]);

  // Track scrolling stripes
  function addStripe(y) {
    const s = k.add([
      k.rect(16, 46),
      k.pos(k.rand(ROAD_LEFT + 40, ROAD_RIGHT - 40), y),
      k.color(230, 230, 230),
      k.opacity(0.6),
      { kind: "stripe" },
    ]);
    s.onUpdate(() => {
      if (!isFrozen) s.move(0, worldSpeed);
      if (s.pos.y > GAME_HEIGHT + 50) {
        s.pos.y = -k.rand(60, 200);
        s.pos.x = k.rand(ROAD_LEFT + 40, ROAD_RIGHT - 40);
      }
    });
    return s;
  }
  for (let i = 0; i < 10; i++) addStripe(i * 80);

  // AI cars
  function spawnAICar() {
    const lane = k.randi(0, LANE_COUNT);
    const ai = k.add([
      k.rect(54, 90),
      k.pos(k.rand(ROAD_LEFT + 40, ROAD_RIGHT - 40), -120),
      k.color(52, 152, 219),
      k.outline(4, k.rgb(20, 20, 20)),
      k.area(),
      "ai",
      { kind: "ai", speed: worldSpeed * k.rand(0.9, 1.15) },
    ]);
    // Keep AI spawning off-screen at the top; don't snap to a lane Y
    ai.onUpdate(() => {
      if (!isFrozen) ai.move(0, ai.speed);
      if (ai.pos.y > GAME_HEIGHT + 150) k.destroy(ai);
    });
    return ai;
  }

  k.loop(0.9, spawnAICar);

  // Obstacles
  function spawnObstacle() {
    const lane = k.randi(0, LANE_COUNT);
    const w = k.rand(50, 120);
    const h = k.rand(24, 36);
    const obs = k.add([
      k.rect(w, h),
      k.pos(randomRoadX(), -h - 40),
      k.area(),
      k.color(220, 160, 30),
      k.outline(4, k.rgb(20, 20, 20)),
      "obstacle",
      { kind: "obstacle", passed: false },
    ]);
    // Keep obstacle spawning off-screen at the top; don't snap to a lane Y
    obs.onUpdate(() => {
      if (!isFrozen) obs.move(0, worldSpeed);
      if (obs.pos.y > GAME_HEIGHT + 100) k.destroy(obs);
    });
    return obs;
  }

  k.loop(1.35, spawnObstacle);

  // Controls: Jump on Space (only when grounded)
  const laneTargets = [laneY(0) - 90, laneY(1) - 90, laneY(2) - 90];
  let currentLaneIndex = 1;
  function groundY() { return laneTargets[currentLaneIndex]; }

  function doJump() {
    if (isFrozen) return;
    if (!player.jumping) {
      player.jumping = true;
      player.vy = -jumpVelocity;
      // sound disabled for file:// compatibility
    }
  }

  k.onKeyPress("space", doJump);
  k.onClick(doJump);

  // Lane change with Up/Down
  function setLane(i) {
    currentLaneIndex = k.clamp(i, 0, LANE_COUNT - 1);
    if (!player.jumping) player.pos.y = groundY();
  }
  k.onKeyPress("up", () => setLane(currentLaneIndex - 1));
  k.onKeyPress("down", () => setLane(currentLaneIndex + 1));

  // Continuous left/right movement within road using Arrow keys
  const steerSpeed = 380;
  k.onKeyDown("left", () => {
    if (!isFrozen)
      player.pos.x = Math.max(ROAD_LEFT + 4, player.pos.x - steerSpeed * k.dt());
  });
  k.onKeyDown("right", () => {
    const maxX = ROAD_RIGHT - 54 - 4;
    if (!isFrozen)
      player.pos.x = Math.min(maxX, player.pos.x + steerSpeed * k.dt());
  });

  // Crash effect
  let crashCooldown = 0;
  let restartQueued = false;
  let crashRestartScore = 0;
  function triggerCrash() {
    if (crashCooldown > 0) return;
    crashCooldown = 1.0; // seconds of invulnerability
    isFrozen = true;
    freezeTimer = 1.0; // freeze for 1 second then restart
    crashRestartScore = Math.floor(scoreValue);

    // Camera shake and speed penalty
    if (k.shake) k.shake(8);
    worldSpeed = Math.max(200, worldSpeed * 0.8);

    const center = player.pos.add(27, 45);

    // Screen flash
    k.add([k.rect(GAME_WIDTH, GAME_HEIGHT), k.pos(0, 0), k.color(255, 0, 0), k.opacity(0.2), k.lifespan(0.2, { fade: 0.2 })]);

    // BOOM visual burst
    k.add([k.rect(260, 110), k.pos(center.x - 130, center.y - 55), k.color(255, 120, 120), k.outline(8, k.rgb(80, 0, 0)), k.opacity(0.9), k.lifespan(0.9, { fade: 0.5 })]);
    k.add([k.text("BOOM", { size: 72 }), k.pos(center), k.anchor("center"), k.color(20, 0, 0), k.outline(10, k.rgb(255, 230, 230)), k.lifespan(0.9, { fade: 0.5 })]);

    // Particles
    for (let i = 0; i < 14; i++) {
      const p = k.add([k.rect(8, 8), k.pos(center), k.color(255, 180, 180), { vx: k.rand(-300, 300), vy: k.rand(-360, 60) }, k.lifespan(0.6)]);
      p.onUpdate(() => {
        p.pos.x += p.vx * k.dt();
        p.pos.y += p.vy * k.dt();
        p.vy += 900 * k.dt();
      });
    }
  }

  // Collisions (manual AABB fallback to ensure reliability)
  function aabb(a, b) {
    return (
      a.pos.x < b.pos.x + b.width &&
      a.pos.x + a.width > b.pos.x &&
      a.pos.y < b.pos.y + b.height &&
      a.pos.y + a.height > b.pos.y
    );
  }

  // Scoring and speed increase
  k.onUpdate(() => {
    if (!isFrozen) {
      worldSpeed = Math.min(maxSpeed, worldSpeed + speedIncreasePerSecond * k.dt());
      scoreValue += worldSpeed * 0.02 * k.dt();
    }

    // Manual jump physics
    if (!isFrozen && player.jumping) {
      player.vy += gravityStrength * k.dt();
      player.pos.y += player.vy * k.dt();
      if (player.pos.y >= groundY()) {
        player.pos.y = groundY();
        player.vy = 0;
        player.jumping = false;
      }
    }

    // Crash cooldown
    if (crashCooldown > 0) crashCooldown = Math.max(0, crashCooldown - k.dt());

    // Unfreeze timer
    if (isFrozen) {
      freezeTimer -= k.dt();
      if (freezeTimer <= 0 && !restartQueued) {
        restartQueued = true;
        // Restart scene with score carried over
        k.go("game", { lastScore: crashRestartScore });
        return;
      }
    }

    // Manual collision sweep each frame
    const hazards = k.get("ai").concat(k.get("obstacle"));
    for (const h of hazards) {
      if (aabb(player, h)) {
        triggerCrash();
        break;
      }
    }
  });
});

// Scene: Game Over
k.scene("gameover", (finalScore) => {
  // Simple overlay without text (avoids any font asset loading)
  k.add([
    k.rect(420, 160),
    k.pos(GAME_WIDTH / 2 - 210, GAME_HEIGHT / 2 - 80),
    k.color(20, 20, 20),
    k.opacity(0.8),
  ]);
  k.onKeyPress("enter", () => k.go("game"));
  k.onClick(() => k.go("game"));
});

// Sound disabled to avoid CORS issues on file://

// Start
k.go("game");


