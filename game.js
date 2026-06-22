(() => {
  "use strict";

  const canvas = document.getElementById("gameCanvas");
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const TAU = Math.PI * 2;

  const $ = (id) => document.getElementById(id);
  const ui = {
    level: $("levelValue"),
    life: $("lifeValue"),
    gold: $("goldValue"),
    enemy: $("enemyValue"),
    pause: $("pauseBtn"),
    speed: $("speedBtn"),
    mute: $("muteBtn"),
    toast: $("toast"),
    announcement: $("announcement"),
    intro: $("introModal"),
    enter: $("enterGameBtn"),
    result: $("resultModal"),
    resultIcon: $("resultIcon"),
    resultEyebrow: $("resultEyebrow"),
    resultTitle: $("resultTitle"),
    resultText: $("resultText"),
    resultStats: $("resultStats"),
    resultBtn: $("resultBtn"),
    missionTitle: $("missionTitle"),
    missionText: $("missionText"),
    waveProgress: $("waveProgress"),
    progressBar: $("progressBar"),
    startWave: $("startWaveBtn"),
    inspector: $("towerInspector"),
    selectedTowerLabel: $("selectedTowerLabel"),
    towerLevel: $("towerLevel"),
    towerDamage: $("towerDamage"),
    towerRange: $("towerRange"),
    upgrade: $("upgradeBtn"),
    sell: $("sellBtn"),
    skill: $("skillBtn"),
    skillText: $("skillText"),
    skillCooldown: $("skillCooldown")
  };

  const mapImage = new Image();
  mapImage.src = "assets/youyou-map.png";
  const linabellImage = new Image();
  linabellImage.src = "assets/linabell.png";
  const nailongImage = new Image();
  nailongImage.src = "assets/nailong.png";

  const core = { x: 852, y: 370, r: 48 };

  const paths = {
    west: [
      { x: -35, y: 405 }, { x: 145, y: 410 }, { x: 300, y: 397 },
      { x: 445, y: 423 }, { x: 600, y: 400 }, { x: 730, y: 382 }, { x: 852, y: 370 }
    ],
    east: [
      { x: 1435, y: 350 }, { x: 1290, y: 353 }, { x: 1175, y: 330 },
      { x: 1060, y: 342 }, { x: 960, y: 360 }, { x: 852, y: 370 }
    ],
    north: [
      { x: 852, y: -35 }, { x: 850, y: 90 }, { x: 806, y: 160 },
      { x: 782, y: 226 }, { x: 820, y: 292 }, { x: 852, y: 370 }
    ],
    south: [
      { x: 850, y: 795 }, { x: 844, y: 680 }, { x: 805, y: 600 },
      { x: 830, y: 520 }, { x: 874, y: 445 }, { x: 852, y: 370 }
    ]
  };

  const gates = {
    west: { x: 31, y: 405, label: "西门", angle: 0 },
    east: { x: 1369, y: 350, label: "东门", angle: Math.PI },
    north: { x: 852, y: 30, label: "北门", angle: Math.PI / 2 },
    south: { x: 850, y: 730, label: "南门", angle: -Math.PI / 2 }
  };

  const pads = [
    { x: 205, y: 336 }, { x: 350, y: 477 }, { x: 500, y: 331 },
    { x: 653, y: 466 }, { x: 735, y: 302 }, { x: 905, y: 271 },
    { x: 1017, y: 417 }, { x: 1138, y: 273 }, { x: 1260, y: 421 },
    { x: 750, y: 555 }, { x: 913, y: 568 }, { x: 938, y: 128 }
  ].map((p, i) => ({ ...p, id: i, tower: null, pulse: Math.random() * TAU }));

  const towerTypes = {
    scout: {
      name: "勇气玲娜贝儿", cost: 80, range: 150, damage: 24, rate: 0.62,
      color: "#ed6d9f", projectile: "#ff5c8a", symbol: "heart"
    },
    frost: {
      name: "冰晶玲娜贝儿", cost: 110, range: 135, damage: 11, rate: 0.85,
      color: "#4bb7db", projectile: "#89e6ff", symbol: "snow", slow: 0.52, slowTime: 1.7
    },
    star: {
      name: "星光玲娜贝儿", cost: 150, range: 170, damage: 42, rate: 1.28,
      color: "#8757c9", projectile: "#ffd75e", symbol: "star", splash: 62
    }
  };

  const missions = [
    {
      title: "第一关 · 东西试探",
      text: "奶龙从东西两侧试探。适合先部署两名勇气玲娜贝儿。",
      count: 14, interval: 0.9, routes: ["west", "east"],
      pool: ["normal"], bonus: 90
    },
    {
      title: "第二关 · 南北夹击",
      text: "四座园门同时告急，快速奶龙开始出现。",
      count: 20, interval: 0.78, routes: ["north", "south", "west", "east"],
      pool: ["normal", "normal", "swift"], bonus: 120
    },
    {
      title: "第三关 · 厚甲来袭",
      text: "厚甲奶龙血量很高，星光玲娜贝儿的范围攻击会更有效。",
      count: 26, interval: 0.68, routes: ["west", "east", "north", "south"],
      pool: ["normal", "swift", "normal", "tank"], bonus: 150
    },
    {
      title: "第四关 · 四面围攻",
      text: "奶龙密集涌入，善用冰晶减速和月光守护。",
      count: 34, interval: 0.55, routes: ["north", "west", "south", "east"],
      pool: ["swift", "normal", "tank", "normal"], bonus: 190
    },
    {
      title: "最终关 · 巨龙压境",
      text: "巨型奶龙从北门出现。集中升级核心附近的守护队！",
      count: 42, interval: 0.48, routes: ["west", "east", "south", "north"],
      pool: ["normal", "swift", "tank", "normal", "swift"], boss: true, bonus: 300
    }
  ];

  const enemyTypes = {
    normal: { name: "奶龙", hp: 78, speed: 72, reward: 13, damage: 1, size: 18, color: "#ffd944" },
    swift: { name: "飞奔奶龙", hp: 55, speed: 116, reward: 15, damage: 1, size: 16, color: "#ffe76f" },
    tank: { name: "厚甲奶龙", hp: 210, speed: 48, reward: 24, damage: 2, size: 23, color: "#f4b83d" },
    boss: { name: "巨型奶龙", hp: 1450, speed: 31, reward: 180, damage: 8, size: 43, color: "#f6c23f" }
  };

  const state = {
    level: 0,
    lives: 20,
    gold: 260,
    kills: 0,
    totalKills: 0,
    deployed: 0,
    selectedType: "scout",
    selectedTower: null,
    enemies: [],
    projectiles: [],
    particles: [],
    floating: [],
    running: false,
    paused: false,
    speed: 1,
    muted: false,
    spawned: 0,
    resolved: 0,
    spawnTimer: 0,
    skillCooldown: 0,
    freezeTime: 0,
    levelStartLives: 20,
    lastTime: performance.now(),
    introClosed: false,
    gameOver: false
  };

  let toastTimer = null;
  let announcementTimer = null;
  let audioCtx = null;

  function sound(kind) {
    if (state.muted) return;
    try {
      audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      const now = audioCtx.currentTime;
      const sounds = {
        place: [560, 0.07, "sine"],
        hit: [270, 0.035, "square"],
        coin: [760, 0.08, "sine"],
        hurt: [125, 0.18, "sawtooth"],
        skill: [420, 0.45, "sine"],
        win: [660, 0.35, "triangle"]
      };
      const [freq, duration, type] = sounds[kind] || sounds.hit;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (kind === "coin" || kind === "win") osc.frequency.exponentialRampToValueAtTime(freq * 1.55, now + duration);
      if (kind === "skill") osc.frequency.exponentialRampToValueAtTime(980, now + duration);
      gain.gain.setValueAtTime(0.045, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
      osc.connect(gain).connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration);
    } catch (_) {}
  }

  function showToast(message) {
    ui.toast.textContent = message;
    ui.toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => ui.toast.classList.remove("show"), 1800);
  }

  function announce(message) {
    ui.announcement.textContent = message;
    ui.announcement.classList.add("show");
    clearTimeout(announcementTimer);
    announcementTimer = setTimeout(() => ui.announcement.classList.remove("show"), 2200);
  }

  function dist(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function clamp(n, min, max) {
    return Math.max(min, Math.min(max, n));
  }

  function pathLength(points) {
    let total = 0;
    for (let i = 1; i < points.length; i++) total += dist(points[i - 1], points[i]);
    return total;
  }

  function positionOnPath(points, distance) {
    let left = distance;
    for (let i = 1; i < points.length; i++) {
      const segment = dist(points[i - 1], points[i]);
      if (left <= segment) {
        const t = segment ? left / segment : 0;
        return {
          x: points[i - 1].x + (points[i].x - points[i - 1].x) * t,
          y: points[i - 1].y + (points[i].y - points[i - 1].y) * t,
          angle: Math.atan2(points[i].y - points[i - 1].y, points[i].x - points[i - 1].x)
        };
      }
      left -= segment;
    }
    const end = points[points.length - 1];
    return { x: end.x, y: end.y, angle: 0 };
  }

  function updateUI() {
    const mission = missions[state.level];
    ui.level.textContent = `${state.level + 1} / ${missions.length}`;
    ui.life.textContent = `❤️ ${state.lives}`;
    ui.gold.textContent = `⭐ ${state.gold}`;
    ui.enemy.textContent = state.running
      ? `${Math.max(0, mission.count + (mission.boss ? 1 : 0) - state.resolved)}`
      : "0";
    ui.missionTitle.textContent = mission.title;
    ui.missionText.textContent = mission.text;

    const total = mission.count + (mission.boss ? 1 : 0);
    const percent = state.running ? (state.resolved / total) * 100 : 0;
    ui.progressBar.style.width = `${clamp(percent, 0, 100)}%`;
    ui.waveProgress.textContent = state.running ? `${state.resolved} / ${total}` : "待开始";
    ui.startWave.disabled = state.running || state.gameOver;
    ui.startWave.textContent = state.running ? "守护进行中…" : `开始第 ${state.level + 1} 关`;

    ui.pause.textContent = state.paused ? "▶" : "Ⅱ";
    ui.speed.textContent = `×${state.speed}`;
    ui.mute.textContent = state.muted ? "×" : "♪";

    const cooldown = Math.ceil(state.skillCooldown);
    ui.skill.disabled = cooldown > 0 || !state.running;
    ui.skillText.textContent = cooldown > 0 ? "月光蓄能中" : "立即释放";
    ui.skillCooldown.textContent = cooldown > 0 ? `${cooldown}s` : "";
    refreshInspector();
  }

  function refreshInspector() {
    const tower = state.selectedTower;
    if (!tower) {
      ui.inspector.classList.add("disabled");
      ui.selectedTowerLabel.textContent = "点击已部署角色";
      ui.towerLevel.textContent = "—";
      ui.towerDamage.textContent = "—";
      ui.towerRange.textContent = "—";
      ui.upgrade.disabled = true;
      ui.sell.disabled = true;
      ui.upgrade.textContent = "升级";
      return;
    }
    const base = towerTypes[tower.type];
    const damage = Math.round(base.damage * (1 + (tower.level - 1) * 0.62));
    const range = Math.round(base.range * (1 + (tower.level - 1) * 0.08));
    const cost = upgradeCost(tower);
    ui.inspector.classList.remove("disabled");
    ui.selectedTowerLabel.textContent = base.name;
    ui.towerLevel.textContent = `Lv.${tower.level}`;
    ui.towerDamage.textContent = damage;
    ui.towerRange.textContent = range;
    ui.upgrade.disabled = tower.level >= 3 || state.gold < cost;
    ui.upgrade.textContent = tower.level >= 3 ? "已满级" : `升级 ⭐${cost}`;
    ui.sell.disabled = false;
  }

  function upgradeCost(tower) {
    return Math.round(towerTypes[tower.type].cost * (0.65 + tower.level * 0.38));
  }

  function selectType(type) {
    state.selectedType = type;
    state.selectedTower = null;
    document.querySelectorAll(".tower-card").forEach((card) => {
      card.classList.toggle("selected", card.dataset.tower === type);
    });
    refreshInspector();
  }

  function placeTower(pad) {
    const type = towerTypes[state.selectedType];
    if (pad.tower) {
      state.selectedTower = pad.tower;
      refreshInspector();
      return;
    }
    if (state.gold < type.cost) {
      showToast(`星币不足，还需要 ${type.cost - state.gold}`);
      return;
    }
    const tower = {
      x: pad.x, y: pad.y, pad, type: state.selectedType,
      level: 1, cooldown: Math.random() * 0.25, angle: -Math.PI / 2,
      invested: type.cost, flash: 0
    };
    pad.tower = tower;
    state.gold -= type.cost;
    state.deployed += 1;
    state.selectedTower = tower;
    burst(pad.x, pad.y, type.color, 18, 75);
    floatingText(pad.x, pad.y - 28, `-${type.cost}`, "#8a5b17");
    sound("place");
    showToast(`${type.name} 已就位`);
    updateUI();
  }

  function upgradeSelected() {
    const tower = state.selectedTower;
    if (!tower || tower.level >= 3) return;
    const cost = upgradeCost(tower);
    if (state.gold < cost) {
      showToast("星币不足，先消灭一些奶龙吧");
      return;
    }
    state.gold -= cost;
    tower.invested += cost;
    tower.level += 1;
    tower.flash = 0.6;
    burst(tower.x, tower.y, "#ffd75e", 24, 95);
    floatingText(tower.x, tower.y - 35, `升级 Lv.${tower.level}`, "#7842aa");
    sound("coin");
    updateUI();
  }

  function sellSelected() {
    const tower = state.selectedTower;
    if (!tower) return;
    const refund = Math.round(tower.invested * 0.65);
    state.gold += refund;
    tower.pad.tower = null;
    burst(tower.x, tower.y, "#bcaec5", 12, 55);
    floatingText(tower.x, tower.y - 25, `+${refund}`, "#4f8b55");
    state.selectedTower = null;
    showToast(`守护队员已撤回，返还 ${refund} 星币`);
    updateUI();
  }

  function createEnemy(typeKey, routeKey) {
    const base = enemyTypes[typeKey];
    const hpScale = 1 + state.level * 0.2;
    const speedScale = 1 + state.level * 0.025;
    const path = paths[routeKey];
    const pos = positionOnPath(path, 0);
    state.enemies.push({
      type: typeKey,
      route: routeKey,
      path,
      pathLength: pathLength(path),
      progress: 0,
      x: pos.x,
      y: pos.y,
      angle: pos.angle,
      hp: Math.round(base.hp * hpScale),
      maxHp: Math.round(base.hp * hpScale),
      speed: base.speed * speedScale,
      reward: Math.round(base.reward * (1 + state.level * 0.08)),
      damage: base.damage,
      size: base.size,
      color: base.color,
      slow: 1,
      slowTimer: 0,
      frozen: 0,
      hitFlash: 0,
      dead: false,
      bob: Math.random() * TAU
    });
  }

  function startWave() {
    if (state.running || state.gameOver) return;
    state.running = true;
    state.spawned = 0;
    state.resolved = 0;
    state.spawnTimer = 0.25;
    state.kills = 0;
    state.levelStartLives = state.lives;
    announce(`${missions[state.level].title} 开始！`);
    updateUI();
  }

  function spawnForMission() {
    const mission = missions[state.level];
    if (state.spawned < mission.count) {
      const type = mission.pool[state.spawned % mission.pool.length];
      const route = mission.routes[state.spawned % mission.routes.length];
      createEnemy(type, route);
      state.spawned += 1;
      state.spawnTimer = mission.interval;
      return;
    }
    if (mission.boss && state.spawned === mission.count) {
      createEnemy("boss", "north");
      state.spawned += 1;
      state.spawnTimer = 999;
      announce("⚠ 巨型奶龙从北门出现！");
    }
  }

  function damageEnemy(enemy, amount, projectile) {
    if (enemy.dead) return;
    enemy.hp -= amount;
    enemy.hitFlash = 0.1;
    if (projectile.slow) {
      enemy.slow = Math.min(enemy.slow, projectile.slow);
      enemy.slowTimer = Math.max(enemy.slowTimer, projectile.slowTime);
    }
    if (enemy.hp <= 0) {
      enemy.dead = true;
      state.gold += enemy.reward;
      state.kills += 1;
      state.totalKills += 1;
      state.resolved += 1;
      burst(enemy.x, enemy.y, enemy.color, enemy.type === "boss" ? 38 : 12, enemy.type === "boss" ? 135 : 65);
      floatingText(enemy.x, enemy.y - enemy.size, `+${enemy.reward}`, "#9a6814");
      if (enemy.type === "boss") {
        announce("巨型奶龙被击退了！");
        sound("win");
      } else if (Math.random() < 0.16) {
        sound("coin");
      }
    }
  }

  function fireTower(tower, enemy) {
    const base = towerTypes[tower.type];
    const damage = base.damage * (1 + (tower.level - 1) * 0.62);
    tower.angle = Math.atan2(enemy.y - tower.y, enemy.x - tower.x);
    tower.flash = 0.11;
    state.projectiles.push({
      x: tower.x + Math.cos(tower.angle) * 20,
      y: tower.y + Math.sin(tower.angle) * 20,
      target: enemy,
      damage,
      speed: tower.type === "star" ? 320 : 440,
      color: base.projectile,
      size: tower.type === "star" ? 8 : 5,
      slow: base.slow || null,
      slowTime: base.slowTime || 0,
      splash: base.splash ? base.splash * (1 + (tower.level - 1) * 0.12) : 0,
      dead: false
    });
    sound("hit");
  }

  function update(dt) {
    if (state.paused || !state.introClosed || state.gameOver) return;
    const scaled = dt * state.speed;

    if (state.skillCooldown > 0) state.skillCooldown = Math.max(0, state.skillCooldown - scaled);
    if (state.freezeTime > 0) state.freezeTime = Math.max(0, state.freezeTime - scaled);

    if (state.running) {
      state.spawnTimer -= scaled;
      if (state.spawnTimer <= 0) spawnForMission();
    }

    for (const enemy of state.enemies) {
      if (enemy.dead) continue;
      if (enemy.slowTimer > 0) {
        enemy.slowTimer -= scaled;
      } else {
        enemy.slow = 1;
      }
      enemy.hitFlash = Math.max(0, enemy.hitFlash - scaled);
      enemy.bob += scaled * 5;
      if (state.freezeTime <= 0) enemy.progress += enemy.speed * enemy.slow * scaled;
      const pos = positionOnPath(enemy.path, enemy.progress);
      enemy.x = pos.x;
      enemy.y = pos.y;
      enemy.angle = pos.angle;
      if (enemy.progress >= enemy.pathLength - 4) {
        enemy.dead = true;
        state.lives = Math.max(0, state.lives - enemy.damage);
        state.resolved += 1;
        burst(core.x, core.y, "#ef5c68", enemy.type === "boss" ? 32 : 14, 90);
        floatingText(core.x, core.y - 44, `-${enemy.damage} 核心`, "#d33f52");
        sound("hurt");
        if (state.lives <= 0) loseGame();
      }
    }

    for (const pad of pads) {
      const tower = pad.tower;
      if (!tower) continue;
      const base = towerTypes[tower.type];
      const range = base.range * (1 + (tower.level - 1) * 0.08);
      tower.cooldown -= scaled;
      tower.flash = Math.max(0, tower.flash - scaled);
      if (tower.cooldown <= 0) {
        let target = null;
        let bestProgress = -1;
        for (const enemy of state.enemies) {
          if (!enemy.dead && dist(tower, enemy) <= range && enemy.progress > bestProgress) {
            target = enemy;
            bestProgress = enemy.progress;
          }
        }
        if (target) {
          fireTower(tower, target);
          tower.cooldown = base.rate / (1 + (tower.level - 1) * 0.16);
        }
      }
    }

    for (const projectile of state.projectiles) {
      if (projectile.dead) continue;
      const target = projectile.target;
      if (!target || target.dead) {
        projectile.dead = true;
        continue;
      }
      const d = dist(projectile, target);
      const travel = projectile.speed * scaled;
      if (d <= travel + target.size) {
        projectile.dead = true;
        damageEnemy(target, projectile.damage, projectile);
        if (projectile.splash) {
          for (const enemy of state.enemies) {
            if (!enemy.dead && enemy !== target && dist(target, enemy) <= projectile.splash) {
              damageEnemy(enemy, projectile.damage * 0.58, projectile);
            }
          }
          burst(target.x, target.y, projectile.color, 15, 85);
        } else {
          burst(target.x, target.y, projectile.color, 5, 35);
        }
      } else {
        projectile.x += (target.x - projectile.x) / d * travel;
        projectile.y += (target.y - projectile.y) / d * travel;
      }
    }

    for (const particle of state.particles) {
      particle.life -= scaled;
      particle.x += particle.vx * scaled;
      particle.y += particle.vy * scaled;
      particle.vx *= 0.98;
      particle.vy *= 0.98;
    }
    for (const text of state.floating) {
      text.life -= scaled;
      text.y -= 25 * scaled;
    }

    state.enemies = state.enemies.filter((e) => !e.dead);
    state.projectiles = state.projectiles.filter((p) => !p.dead);
    state.particles = state.particles.filter((p) => p.life > 0);
    state.floating = state.floating.filter((t) => t.life > 0);

    if (state.running) {
      const mission = missions[state.level];
      const total = mission.count + (mission.boss ? 1 : 0);
      if (state.resolved >= total && state.enemies.length === 0) completeLevel();
    }
    updateUI();
  }

  function completeLevel() {
    state.running = false;
    const mission = missions[state.level];
    state.gold += mission.bonus;
    const perfect = state.lives === state.levelStartLives;
    sound("win");
    ui.resultIcon.textContent = state.level === missions.length - 1 ? "🏆" : "✨";
    ui.resultEyebrow.textContent = state.level === missions.length - 1 ? "最终守护成功" : "本关完成";
    ui.resultTitle.textContent = state.level === missions.length - 1 ? "生活园安全了！" : "这一波守住了！";
    ui.resultText.textContent = perfect
      ? `零损伤通关！获得关卡奖励 ${mission.bonus} 星币。`
      : `核心还剩 ${state.lives} 点，获得关卡奖励 ${mission.bonus} 星币。`;
    ui.resultStats.innerHTML = `
      <div><span>击退奶龙</span><strong>${state.kills}</strong></div>
      <div><span>核心状态</span><strong>${state.lives}/20</strong></div>
      <div><span>通关评价</span><strong>${perfect ? "★★★" : state.lives >= 10 ? "★★" : "★"}</strong></div>
    `;
    ui.resultBtn.textContent = state.level === missions.length - 1 ? "再守护一次" : "进入下一关";
    ui.resultBtn.dataset.action = state.level === missions.length - 1 ? "restart" : "next";
    ui.result.classList.add("show");
    updateUI();
  }

  function loseGame() {
    state.running = false;
    state.gameOver = true;
    ui.resultIcon.textContent = "💔";
    ui.resultEyebrow.textContent = "核心失守";
    ui.resultTitle.textContent = "差一点就守住了";
    ui.resultText.textContent = "调整守护队的位置，多使用冰晶减速和角色升级，再试一次吧。";
    ui.resultStats.innerHTML = `
      <div><span>到达关卡</span><strong>${state.level + 1}</strong></div>
      <div><span>累计击退</span><strong>${state.totalKills}</strong></div>
      <div><span>已部署</span><strong>${state.deployed}</strong></div>
    `;
    ui.resultBtn.textContent = "重新开始";
    ui.resultBtn.dataset.action = "restart";
    ui.result.classList.add("show");
    updateUI();
  }

  function resetGame() {
    state.level = 0;
    state.lives = 20;
    state.gold = 260;
    state.kills = 0;
    state.totalKills = 0;
    state.deployed = 0;
    state.selectedTower = null;
    state.enemies = [];
    state.projectiles = [];
    state.particles = [];
    state.floating = [];
    state.running = false;
    state.paused = false;
    state.spawned = 0;
    state.resolved = 0;
    state.skillCooldown = 0;
    state.freezeTime = 0;
    state.gameOver = false;
    pads.forEach((pad) => { pad.tower = null; });
    selectType("scout");
    updateUI();
  }

  function nextLevel() {
    state.level += 1;
    state.enemies = [];
    state.projectiles = [];
    state.spawned = 0;
    state.resolved = 0;
    state.skillCooldown = Math.min(state.skillCooldown, 10);
    state.selectedTower = null;
    announce(`新的威胁：${missions[state.level].title}`);
    updateUI();
  }

  function useSkill() {
    if (!state.running || state.skillCooldown > 0) return;
    state.freezeTime = 3;
    state.skillCooldown = 24;
    for (const enemy of state.enemies) {
      burst(enemy.x, enemy.y, "#bcecff", 5, 28);
    }
    sound("skill");
    announce("🌙 月光守护！全场暂停 3 秒");
    updateUI();
  }

  function burst(x, y, color, count = 10, speed = 60) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * TAU;
      const velocity = speed * (0.35 + Math.random() * 0.65);
      state.particles.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        color,
        size: 2 + Math.random() * 4,
        life: 0.35 + Math.random() * 0.45,
        maxLife: 0.8
      });
    }
  }

  function floatingText(x, y, text, color) {
    state.floating.push({ x, y, text, color, life: 0.9, maxLife: 0.9 });
  }

  function roundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function drawMap() {
    if (mapImage.complete && mapImage.naturalWidth) {
      ctx.drawImage(mapImage, 0, 0, W, H);
    } else {
      ctx.fillStyle = "#d8e1e6";
      ctx.fillRect(0, 0, W, H);
    }
    ctx.fillStyle = "rgba(244, 239, 247, .36)";
    ctx.fillRect(0, 0, W, H);
    const vignette = ctx.createRadialGradient(core.x, core.y, 70, core.x, core.y, 770);
    vignette.addColorStop(0, "rgba(255,255,255,.03)");
    vignette.addColorStop(1, "rgba(55,33,67,.2)");
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
  }

  function drawRoutes(time) {
    ctx.save();
    ctx.lineCap = "round";
    ctx.lineJoin = "round";
    for (const [key, points] of Object.entries(paths)) {
      ctx.beginPath();
      ctx.moveTo(points[0].x, points[0].y);
      for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y);
      ctx.strokeStyle = "rgba(255,255,255,.72)";
      ctx.lineWidth = 24;
      ctx.stroke();
      ctx.strokeStyle = key === "north" || key === "south"
        ? "rgba(124,77,171,.48)"
        : "rgba(232,91,128,.48)";
      ctx.lineWidth = 5;
      ctx.setLineDash([13, 14]);
      ctx.lineDashOffset = -time * 28;
      ctx.stroke();
    }
    ctx.setLineDash([]);

    for (const [key, gate] of Object.entries(gates)) {
      const active = missions[state.level].routes.includes(key) || (missions[state.level].boss && key === "north");
      ctx.save();
      ctx.translate(gate.x, gate.y);
      ctx.rotate(gate.angle);
      ctx.fillStyle = active ? "rgba(220,69,91,.93)" : "rgba(90,82,99,.72)";
      roundedRect(-25, -21, 50, 42, 13);
      ctx.fill();
      ctx.strokeStyle = "white";
      ctx.lineWidth = 3;
      ctx.stroke();
      ctx.fillStyle = "white";
      ctx.beginPath();
      ctx.moveTo(9, 0);
      ctx.lineTo(-6, -9);
      ctx.lineTo(-6, 9);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.font = "700 13px Microsoft YaHei UI";
      ctx.textAlign = "center";
      ctx.fillStyle = "rgba(48,41,69,.82)";
      ctx.fillText(gate.label, gate.x, gate.y + (key === "north" ? 47 : key === "south" ? -38 : 43));
    }
    ctx.restore();
  }

  function drawCore(time) {
    const pulse = 1 + Math.sin(time * 3) * 0.035;
    ctx.save();
    ctx.translate(core.x, core.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = "rgba(124,66,169,.18)";
    ctx.beginPath();
    ctx.arc(0, 0, 65, 0, TAU);
    ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.93)";
    ctx.beginPath();
    ctx.arc(0, 0, 49, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = state.freezeTime > 0 ? "#82dcff" : "#8e49ba";
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = "#8e49ba";
    roundedRect(-30, -24, 60, 48, 11);
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.font = "900 18px Microsoft YaHei UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("4号楼", 0, -2);
    ctx.fillStyle = "#ffd75e";
    ctx.font = "16px sans-serif";
    ctx.fillText("★", 0, 18);
    ctx.restore();

    roundedRect(core.x - 48, core.y + 57, 96, 22, 11);
    ctx.fillStyle = "rgba(45,34,56,.82)";
    ctx.fill();
    ctx.fillStyle = "white";
    ctx.font = "700 11px Microsoft YaHei UI";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(`守护核心  ${state.lives}/20`, core.x, core.y + 68);
  }

  function drawPad(pad, time) {
    if (pad.tower) return;
    const affordable = state.gold >= towerTypes[state.selectedType].cost;
    const pulse = 1 + Math.sin(time * 3 + pad.pulse) * 0.09;
    ctx.save();
    ctx.translate(pad.x, pad.y);
    ctx.scale(pulse, pulse);
    ctx.fillStyle = affordable ? "rgba(255,255,255,.7)" : "rgba(255,255,255,.45)";
    ctx.beginPath();
    ctx.arc(0, 0, 25, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = affordable ? "rgba(117,60,166,.78)" : "rgba(100,92,106,.5)";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = affordable ? "#7b3daf" : "#8c8590";
    ctx.font = "700 22px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("+", 0, -1);
    ctx.restore();
  }

  function drawFox(tower, time) {
    const base = towerTypes[tower.type];
    const selected = state.selectedTower === tower;
    const bob = Math.sin(time * 3 + tower.x) * 1.8;
    const scale = 1 + (tower.level - 1) * 0.07 + (tower.flash > 0 ? 0.08 : 0);
    ctx.save();
    ctx.translate(tower.x, tower.y + bob);

    if (selected) {
      const range = base.range * (1 + (tower.level - 1) * 0.08);
      ctx.fillStyle = `${base.color}18`;
      ctx.strokeStyle = `${base.color}88`;
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 8]);
      ctx.beginPath();
      ctx.arc(0, 0, range, 0, TAU);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    ctx.fillStyle = "rgba(45,34,56,.2)";
    ctx.beginPath();
    ctx.ellipse(0, 29, 28 * scale, 8 * scale, 0, 0, TAU);
    ctx.fill();

    const aura = ctx.createRadialGradient(0, -8, 5, 0, -8, 48 * scale);
    aura.addColorStop(0, `${base.color}44`);
    aura.addColorStop(0.7, `${base.color}18`);
    aura.addColorStop(1, `${base.color}00`);
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, -8, 48 * scale, 0, TAU);
    ctx.fill();

    if (linabellImage.complete && linabellImage.naturalWidth) {
      ctx.save();
      ctx.shadowColor = `${base.color}aa`;
      ctx.shadowBlur = 8;
      ctx.drawImage(linabellImage, -39 * scale, -70 * scale, 78 * scale, 117 * scale);
      ctx.restore();
    }

    roundedRect(-19, 34 * scale, 38, 13, 7);
    ctx.fillStyle = "rgba(45,34,56,.82)";
    ctx.fill();
    ctx.fillStyle = "#ffdd57";
    for (let i = 0; i < tower.level; i++) {
      ctx.beginPath();
      ctx.arc(-8 + i * 8, 40 * scale, 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  function drawEnemy(enemy, time) {
    ctx.save();
    ctx.translate(enemy.x, enemy.y + Math.sin(enemy.bob) * 2);
    const s = enemy.size / 18;
    if (enemy.hitFlash > 0) ctx.globalAlpha = 0.55;

    ctx.fillStyle = "rgba(45,34,56,.22)";
    ctx.beginPath();
    ctx.ellipse(0, 22 * s, 21 * s, 6 * s, 0, 0, TAU);
    ctx.fill();

    if (nailongImage.complete && nailongImage.naturalWidth) {
      const facing = Math.cos(enemy.angle) >= 0 ? 1 : -1;
      ctx.scale(facing, 1);
      ctx.save();
      ctx.shadowColor = enemy.type === "boss" ? "rgba(112,58,142,.55)" : "rgba(155,98,22,.35)";
      ctx.shadowBlur = enemy.type === "boss" ? 14 : 5;
      ctx.drawImage(nailongImage, -26 * s, -48 * s, 52 * s, 78 * s);
      ctx.restore();
      ctx.scale(facing, 1);
    }

    if (enemy.type === "tank" || enemy.type === "boss") {
      ctx.fillStyle = enemy.type === "boss" ? "rgba(126,66,169,.94)" : "rgba(91,112,134,.94)";
      ctx.beginPath();
      ctx.arc(0, -37 * s, 10 * s, 0, TAU);
      ctx.fill();
      ctx.fillStyle = "white";
      ctx.font = `900 ${enemy.type === "boss" ? 13 * s : 11 * s}px sans-serif`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(enemy.type === "boss" ? "★" : "盾", 0, -37 * s);
    }

    if (enemy.slow < 1 || state.freezeTime > 0) {
      ctx.strokeStyle = "rgba(121,220,255,.92)";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, -5 * s, 30 * s, 0, TAU);
      ctx.stroke();
      ctx.fillStyle = "#d6f7ff";
      ctx.font = `${13 * s}px sans-serif`;
      ctx.fillText("❄", -20 * s, -28 * s);
    }
    ctx.restore();

    const barWidth = enemy.type === "boss" ? 88 : 42;
    const y = enemy.y - enemy.size * 2.8 - 13;
    roundedRect(enemy.x - barWidth / 2, y, barWidth, 6, 3);
    ctx.fillStyle = "rgba(51,39,55,.5)";
    ctx.fill();
    const hpWidth = barWidth * clamp(enemy.hp / enemy.maxHp, 0, 1);
    if (hpWidth > 0) {
      roundedRect(enemy.x - barWidth / 2, y, hpWidth, 6, 3);
      ctx.fillStyle = enemy.hp / enemy.maxHp < .3 ? "#ee5b67" : "#67b95b";
      ctx.fill();
    }
  }

  function drawProjectile(p) {
    ctx.save();
    ctx.shadowColor = p.color;
    ctx.shadowBlur = 12;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawEffects() {
    for (const p of state.particles) {
      ctx.globalAlpha = clamp(p.life / p.maxLife, 0, 1);
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, TAU);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (const text of state.floating) {
      ctx.globalAlpha = clamp(text.life / text.maxLife, 0, 1);
      ctx.fillStyle = text.color;
      ctx.font = "900 15px Microsoft YaHei UI";
      ctx.textAlign = "center";
      ctx.fillText(text.text, text.x, text.y);
    }
    ctx.globalAlpha = 1;
  }

  function drawPause() {
    if (!state.paused || !state.introClosed) return;
    ctx.fillStyle = "rgba(45,31,55,.45)";
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "rgba(255,255,255,.95)";
    roundedRect(W / 2 - 105, H / 2 - 47, 210, 94, 22);
    ctx.fill();
    ctx.fillStyle = "#5e367b";
    ctx.textAlign = "center";
    ctx.font = "900 26px Microsoft YaHei UI";
    ctx.fillText("守护暂停", W / 2, H / 2 - 5);
    ctx.fillStyle = "#8b7d94";
    ctx.font = "12px Microsoft YaHei UI";
    ctx.fillText("按空格键或右上角继续", W / 2, H / 2 + 25);
  }

  function draw(time) {
    ctx.clearRect(0, 0, W, H);
    drawMap();
    drawRoutes(time);
    pads.forEach((pad) => drawPad(pad, time));
    drawCore(time);
    pads.forEach((pad) => { if (pad.tower) drawFox(pad.tower, time); });
    state.enemies.forEach((enemy) => drawEnemy(enemy, time));
    state.projectiles.forEach(drawProjectile);
    drawEffects();
    drawPause();
  }

  function loop(now) {
    const dt = Math.min((now - state.lastTime) / 1000, 0.04);
    state.lastTime = now;
    update(dt);
    draw(now / 1000);
    requestAnimationFrame(loop);
  }

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * W / rect.width,
      y: (event.clientY - rect.top) * H / rect.height
    };
  }

  canvas.addEventListener("click", (event) => {
    if (!state.introClosed || state.paused) return;
    const point = canvasPoint(event);
    let hit = null;
    for (const pad of pads) {
      if (dist(point, pad) <= 36) {
        hit = pad;
        break;
      }
    }
    if (hit) {
      placeTower(hit);
    } else {
      state.selectedTower = null;
      refreshInspector();
    }
  });

  document.querySelectorAll(".tower-card").forEach((card) => {
    card.addEventListener("click", () => selectType(card.dataset.tower));
  });

  ui.enter.addEventListener("click", () => {
    state.introClosed = true;
    ui.intro.classList.remove("show");
    sound("place");
    showToast("点击地图光圈部署勇气玲娜贝儿");
  });

  ui.startWave.addEventListener("click", startWave);
  ui.upgrade.addEventListener("click", upgradeSelected);
  ui.sell.addEventListener("click", sellSelected);
  ui.skill.addEventListener("click", useSkill);

  ui.pause.addEventListener("click", () => {
    if (!state.introClosed) return;
    state.paused = !state.paused;
    updateUI();
  });

  ui.speed.addEventListener("click", () => {
    state.speed = state.speed === 1 ? 2 : 1;
    updateUI();
    showToast(`游戏速度 ×${state.speed}`);
  });

  ui.mute.addEventListener("click", () => {
    state.muted = !state.muted;
    updateUI();
  });

  ui.resultBtn.addEventListener("click", () => {
    const action = ui.resultBtn.dataset.action;
    ui.result.classList.remove("show");
    if (action === "restart") {
      resetGame();
      showToast("新的守护任务开始");
    } else {
      nextLevel();
    }
  });

  window.addEventListener("keydown", (event) => {
    if (event.code === "Space") {
      event.preventDefault();
      if (state.introClosed && !ui.result.classList.contains("show")) {
        state.paused = !state.paused;
        updateUI();
      }
    }
    if (event.key === "1") selectType("scout");
    if (event.key === "2") selectType("frost");
    if (event.key === "3") selectType("star");
  });

  window.__gameDebug = {
    state,
    pads,
    startWave,
    snapshot: () => ({
      level: state.level + 1,
      lives: state.lives,
      gold: state.gold,
      enemies: state.enemies.length,
      towers: pads.filter((p) => p.tower).length,
      running: state.running,
      paused: state.paused
    })
  };

  updateUI();
  requestAnimationFrame(loop);
})();
