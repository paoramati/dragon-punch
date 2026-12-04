(() => {
  "use strict";

  const canvas = document.querySelector("#game-canvas");
  const ctx = canvas.getContext("2d");
  const status = document.querySelector("#game-status");
  const controls = [...document.querySelectorAll("[data-action]")];
  const W = 960, H = 540, FLOOR = 424;
  const keys = new Set();
  const held = new Set();
  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

  let state = "title", last = 0, time = 0, camera = 0, shake = 0;
  let player = null, enemies = [], particles = [], pickups = [], score = 0, defeated = 0, wave = 1, combo = 0, comboTimer = 0;
  let audio = null, muted = true, banner = 0, bannerText = "", spawnTimer = 0;
  let highScore = Number(localStorage.getItem("dragon-punch-high-score") || 0);

  function reset() {
    player = { x: 130, y: 365, vx: 0, vy: 0, hp: 100, maxHp: 100, face: 1,
      attack: 0, attackKind: "", cooldown: 0, invuln: 0, special: 1, stun: 0,
      anim: 0, walk: 0, knock: 0 };
    enemies = []; particles = []; pickups = [];
    score = 0; defeated = 0; wave = 1; combo = 0; comboTimer = 0;
    camera = 0; shake = 0; spawnTimer = 0.7; bannerText = "THE DOCKS — NIGHT SHIFT"; banner = 2.2;
    for (let i = 0; i < 3; i++) spawnEnemy(i % 2 ? 650 + i * 90 : 470 + i * 90);
    state = "playing";
    status.textContent = "Fight through the docks. Clear the gang and take down the boss.";
  }

  function spawnEnemy(x, boss = false) {
    const type = boss ? "boss" : (Math.random() < 0.28 ? "runner" : "thug");
    enemies.push({ x, y: rand(350, 410), vx: 0, hp: boss ? 260 : type === "runner" ? 42 : 62,
      maxHp: boss ? 260 : type === "runner" ? 42 : 62, type, face: -1,
      attack: 0, cooldown: rand(0.4, 1.2), stun: 0, invuln: 0, anim: rand(0, 6),
      hitFlash: 0, dead: false, boss });
  }

  function sound(freq = 180, duration = 0.07, type = "square", volume = 0.035) {
    if (muted) return;
    try {
      audio ||= new (window.AudioContext || window.webkitAudioContext)();
      const osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = type; osc.frequency.setValueAtTime(freq, audio.currentTime);
      gain.gain.setValueAtTime(volume, audio.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + duration);
      osc.connect(gain); gain.connect(audio.destination); osc.start(); osc.stop(audio.currentTime + duration);
    } catch (_) { muted = true; }
  }

  function burst(x, y, color, count = 8, power = 150) {
    for (let i = 0; i < count; i++) {
      const a = rand(0, Math.PI * 2), s = rand(power * 0.25, power);
      particles.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s,
        life: rand(0.2, 0.55), max: 0.55, color, size: rand(2, 5) });
    }
  }

  function attack(kind) {
    if (state !== "playing" || player.cooldown > 0 || player.stun > 0) return;
    if (kind === "special") {
      if (player.special < 1) return;
      player.special = 0; player.attack = 0.42; player.attackKind = "special";
      player.cooldown = 0.72; shake = 12; sound(75, 0.22, "sawtooth", 0.07);
      burst(player.x + player.face * 34, player.y - 48, "#ffb347", 22, 260);
    } else {
      player.attack = kind === "heavy" ? 0.34 : 0.23;
      player.attackKind = kind; player.cooldown = kind === "heavy" ? 0.48 : 0.29;
      sound(kind === "heavy" ? 105 : 230, 0.07, "square");
    }
    const range = kind === "special" ? 145 : kind === "heavy" ? 92 : 72;
    const damage = kind === "special" ? 92 : kind === "heavy" ? 34 : 19;
    let hits = 0;
    for (const e of enemies) {
      if (e.dead || e.invuln > 0) continue;
      const dx = (e.x - player.x) * player.face;
      if (dx > -18 && dx < range && Math.abs(e.y - player.y) < 52) {
        e.hp -= damage; e.invuln = 0.18; e.stun = kind === "special" ? 0.5 : 0.25;
        e.vx = player.face * (kind === "special" ? 560 : kind === "heavy" ? 350 : 220);
        e.hitFlash = 0.13; hits++; burst(e.x, e.y - 48, kind === "special" ? "#ffcf70" : "#f6e6cb", 7, 130);
        if (e.hp <= 0) {
          e.dead = true; defeated++; score += e.boss ? 1500 : e.type === "runner" ? 180 : 250;
          burst(e.x, e.y - 35, e.boss ? "#ff8d45" : "#e9b6a0", e.boss ? 28 : 14, 230);
          if (!e.boss && Math.random() < 0.22) pickups.push({ x: e.x, y: e.y, life: 10, type: "health" });
          if (e.boss) { state = "victory"; bannerText = "DOCKSIDE LEGEND!"; banner = 99; highScore = Math.max(highScore, score); localStorage.setItem("dragon-punch-high-score", highScore); }
        }
      }
    }
    if (hits) {
      combo++; comboTimer = 1.4; score += hits * 25;
      if (combo > 1) sound(320 + Math.min(combo, 12) * 35, 0.08, "triangle", 0.025);
    } else combo = 0;
  }

  function update(dt) {
    time += dt;
    if (state !== "playing") {
      particles.forEach(p => { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 500 * dt; p.life -= dt; });
      particles = particles.filter(p => p.life > 0);
      return;
    }
    const p = player;
    p.cooldown = Math.max(0, p.cooldown - dt); p.attack = Math.max(0, p.attack - dt);
    p.invuln = Math.max(0, p.invuln - dt); p.stun = Math.max(0, p.stun - dt);
    p.walk += Math.abs(p.vx) * dt * 0.025;
    comboTimer -= dt; if (comboTimer <= 0) combo = 0;
    banner = Math.max(0, banner - dt);
    if (held.has("left") || keys.has("ArrowLeft") || keys.has("KeyA")) p.vx = -245;
    else if (held.has("right") || keys.has("ArrowRight") || keys.has("KeyD")) p.vx = 245;
    else p.vx *= Math.pow(0.0008, dt);
    if (held.has("up") || keys.has("ArrowUp") || keys.has("KeyW")) p.vy = -175;
    else if (held.has("down") || keys.has("ArrowDown") || keys.has("KeyS")) p.vy = 175;
    else p.vy *= Math.pow(0.0008, dt);
    if (p.stun > 0) { p.vx *= 0.8; p.vy *= 0.8; }
    if (p.vx) p.face = Math.sign(p.vx);
    p.x = clamp(p.x + p.vx * dt, 35, 2700);
    p.y = clamp(p.y + p.vy * dt, 320, 420);
    if (p.hp <= 0) { state = "gameover"; bannerText = "KNOCKED OUT"; banner = 99; return; }
    camera += (clamp(p.x - 300, 0, 1800) - camera) * Math.min(1, dt * 5);

    for (const e of enemies) {
      if (e.dead) continue;
      e.cooldown -= dt; e.stun = Math.max(0, e.stun - dt); e.invuln = Math.max(0, e.invuln - dt);
      e.hitFlash = Math.max(0, e.hitFlash - dt); e.anim += dt * 8;
      const dx = p.x - e.x, dy = p.y - e.y;
      e.face = dx >= 0 ? 1 : -1;
      if (e.stun > 0) e.x += e.vx * dt;
      else {
        const gap = Math.abs(dx);
        if (gap > (e.boss ? 72 : 55) || Math.abs(dy) > 34) {
          e.x += Math.sign(dx) * (e.type === "runner" ? 125 : e.boss ? 78 : 92) * dt;
          e.y += Math.sign(dy) * Math.min(Math.abs(dy), 75 * dt);
        } else if (e.cooldown <= 0 && p.invuln <= 0 && p.attack <= 0) {
          e.cooldown = e.boss ? 1.05 : rand(1.05, 1.65);
          e.attack = e.boss ? 0.48 : 0.32;
          if (Math.abs(dx) < 78 && Math.abs(dy) < 45) {
            p.hp = Math.max(0, p.hp - (e.boss ? 17 : e.type === "runner" ? 9 : 12));
            p.invuln = 0.55; p.stun = 0.18; p.vx = -e.face * 210;
            shake = 6; burst(p.x, p.y - 48, "#ff6b5e", 7, 110); sound(85, 0.12, "sawtooth", 0.045);
          }
        }
      }
      e.x = clamp(e.x, 20, 2800); e.y = clamp(e.y, 320, 420);
    }
    enemies = enemies.filter(e => !e.dead);
    spawnTimer -= dt;
    if (defeated >= 10 && !enemies.some(e => e.boss) && wave === 1) {
      wave = 2; bannerText = "THE DOCK BOSS — IRON JAW"; banner = 2.5; spawnEnemy(p.x + 520, true);
    } else if (wave === 1 && enemies.length < 4 && defeated < 10 && spawnTimer <= 0) {
      spawnEnemy(clamp(p.x + rand(360, 560), 380, 2750)); spawnTimer = rand(1.1, 1.8);
    }
    for (const item of pickups) {
      item.life -= dt;
      if (Math.abs(item.x - p.x) < 34 && Math.abs(item.y - p.y) < 40) {
        p.hp = Math.min(p.maxHp, p.hp + 28); item.life = 0; score += 100;
        burst(item.x, item.y - 15, "#8cff9a", 12, 100); sound(640, 0.12, "sine");
      }
    }
    pickups = pickups.filter(i => i.life > 0);
    for (const part of particles) { part.x += part.vx * dt; part.y += part.vy * dt; part.vx *= 0.96; part.vy = part.vy * 0.96 + 220 * dt; part.life -= dt; }
    particles = particles.filter(particle => particle.life > 0);
    shake = Math.max(0, shake - dt * 28);
    if (score > highScore) highScore = score;
  }

  function rounded(x, y, w, h, r, color) {
    ctx.fillStyle = color; ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fill();
  }

  function background() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#101a35"); sky.addColorStop(0.58, "#3b2948"); sky.addColorStop(1, "#d06a49");
    ctx.fillStyle = sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = "#ffb16b"; ctx.beginPath(); ctx.arc(760, 142, 54, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 0.2; ctx.fillStyle = "#fff0bc"; ctx.beginPath(); ctx.arc(760, 142, 70, 0, Math.PI * 2); ctx.fill(); ctx.globalAlpha = 1;
    for (let layer = 0; layer < 3; layer++) {
      const speed = [0.12, 0.28, 0.52][layer], base = [265, 310, 355][layer];
      const width = [110, 82, 125][layer];
      for (let i = -2; i < 14; i++) {
        const x = i * width - (camera * speed % width);
        const h = 70 + ((i * 37 + layer * 19 + 900) % 120);
        ctx.fillStyle = ["#202b43", "#253044", "#302d42"][layer];
        ctx.fillRect(x, base - h, width - 5, h);
        for (let wx = x + 12; wx < x + width - 12; wx += 23) for (let wy = base - h + 16; wy < base - 10; wy += 24) {
          ctx.fillStyle = (Math.floor(wx + wy) % 3) ? "#e68b67" : "#e9bd78";
          ctx.globalAlpha = 0.28 + 0.12 * Math.sin(time * 2 + wx); ctx.fillRect(wx, wy, 7, 10);
        }
        ctx.globalAlpha = 1;
      }
    }
    ctx.fillStyle = "#29283b"; ctx.fillRect(0, 365, W, 175);
    ctx.fillStyle = "#464052"; ctx.fillRect(0, 365, W, 5);
    // Wet pavement reflections and lane markings.
    for (let i = 0; i < 18; i++) {
      const x = (i * 83 - camera * 0.9) % (W + 90);
      ctx.globalAlpha = 0.1; ctx.fillStyle = i % 2 ? "#ffb06f" : "#73a7c2";
      ctx.fillRect(x, 388 + (i % 4) * 28, 35 + (i % 3) * 17, 2);
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = "#6d4b4a"; ctx.fillRect(0, 438, W, 4);
    for (let i = 0; i < 9; i++) {
      const x = (i * 150 - camera * 0.7) % (W + 120);
      ctx.fillStyle = "#a65d50"; ctx.fillRect(x, 445, 82, 5);
    }
    // Dockside props.
    for (let i = 0; i < 8; i++) {
      const x = (i * 240 - camera * 0.85 + 2400) % (W + 180);
      ctx.fillStyle = "#60434a"; ctx.fillRect(x, 325, 58, 40);
      ctx.strokeStyle = "#bd805b"; ctx.lineWidth = 3; ctx.strokeRect(x + 3, 328, 52, 34);
      ctx.beginPath(); ctx.moveTo(x + 5, 330); ctx.lineTo(x + 53, 360); ctx.moveTo(x + 53, 330); ctx.lineTo(x + 5, 360); ctx.stroke();
    }
    ctx.fillStyle = "#d78b61"; ctx.font = "bold 11px monospace"; ctx.fillText("PIER 09  //  EAST HARBOR", 22, 510);
  }

  function drawFighter(entity, isPlayer = false) {
    const x = entity.x - camera, y = entity.y;
    if (x < -100 || x > W + 100) return;
    const moving = Math.abs(entity.vx || 0) > 20;
    const swing = entity.attack > 0;
    const step = moving ? Math.sin(entity.anim * 1.8) * 7 : Math.sin(time * 3 + entity.anim) * 1.5;
    ctx.save(); ctx.translate(x, y);
    // Shadow.
    ctx.fillStyle = "rgba(8,9,20,.42)"; ctx.beginPath(); ctx.ellipse(0, 2, entity.boss ? 30 : 22, 7, 0, 0, Math.PI * 2); ctx.fill();
    if (entity.invuln > 0 && Math.floor(time * 22) % 2) ctx.globalAlpha = 0.5;
    const scale = entity.boss ? 1.28 : 1; ctx.scale(scale, scale);
    // Legs and boots.
    const pants = isPlayer ? "#253a60" : entity.boss ? "#4a2638" : "#30303d";
    rounded(-15, -37 + step, 12, 35, 4, pants); rounded(3, -37 - step, 12, 35, 4, pants);
    rounded(-18, -7 + step, 17, 8, 3, "#171c2a"); rounded(1, -7 - step, 18, 8, 3, "#171c2a");
    // Torso silhouette.
    const coat = isPlayer ? "#e5a34e" : entity.boss ? "#9e3546" : entity.type === "runner" ? "#48a2a1" : "#9a5661";
    rounded(-20, -79, 40, 45, 8, coat);
    if (isPlayer) {
      rounded(-20, -67, 40, 8, 3, "#f4d28a");
      ctx.fillStyle = "#f7e4bb"; ctx.fillRect(-3, -78, 6, 36);
    } else {
      rounded(-20, -73, 40, 8, 2, entity.boss ? "#e6a24f" : "#252b3d");
      if (entity.boss) { ctx.fillStyle = "#f7c36e"; ctx.fillRect(-14, -58, 28, 5); }
    }
    // Arms, with attack extension.
    const arm = swing ? 22 : 0;
    ctx.strokeStyle = isPlayer ? "#e6b18a" : "#b87970"; ctx.lineWidth = 10; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(-16, -68); ctx.lineTo(-24, -48); ctx.moveTo(16, -68);
    ctx.lineTo(entity.face * (swing ? 39 + arm * 0.2 : 24), swing ? -56 : -48); ctx.stroke();
    if (swing && isPlayer) {
      ctx.strokeStyle = entity.attackKind === "special" ? "#ffd36a" : "#fff0d0"; ctx.lineWidth = entity.attackKind === "heavy" ? 7 : 4;
      ctx.globalAlpha = 0.85; ctx.beginPath(); ctx.arc(entity.face * 29, -59, entity.attackKind === "special" ? 48 : 30, -1.2, 1.1); ctx.stroke(); ctx.globalAlpha = 1;
    }
    // Neck and head.
    rounded(-7, -88, 14, 13, 4, "#c98969");
    ctx.fillStyle = isPlayer ? "#d99b74" : "#bb806e"; ctx.beginPath(); ctx.arc(0, -96, 16, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = isPlayer ? "#252c40" : entity.boss ? "#201c2a" : "#3b2836";
    ctx.beginPath(); ctx.arc(0, -101, 16, Math.PI, Math.PI * 2); ctx.fill();
    if (isPlayer) { ctx.fillStyle = "#f1c16d"; ctx.fillRect(-14, -103, 28, 5); }
    else if (entity.boss) { ctx.fillStyle = "#ffcf7d"; ctx.fillRect(-13, -99, 7, 3); ctx.fillRect(6, -99, 7, 3); }
    else { ctx.fillStyle = "#e6d3bd"; ctx.fillRect(-13, -95, 7, 3); }
    // Face direction / eye.
    ctx.fillStyle = "#261e2b"; ctx.fillRect(entity.face * 6 - 2, -98, 3, 3);
    ctx.restore();
    if (!isPlayer && entity.hp < entity.maxHp) {
      const bw = entity.boss ? 72 : 42, by = y - 124;
      rounded(x - bw / 2, by, bw, 5, 3, "#261d2c");
      rounded(x - bw / 2, by, bw * Math.max(0, entity.hp / entity.maxHp), 5, 3, entity.boss ? "#f2a14d" : "#e65c64");
    }
  }

  function drawHud() {
    rounded(18, 16, 300, 66, 10, "rgba(10,15,30,.82)");
    ctx.fillStyle = "#f8e9cf"; ctx.font = "bold 14px monospace"; ctx.fillText("KAI  //  THE STREET DRAGON", 32, 38);
    rounded(32, 49, 190, 12, 6, "#382d3c");
    rounded(32, 49, 190 * (player.hp / player.maxHp), 12, 6, player.hp > 30 ? "#e96c61" : "#ff3f55");
    ctx.fillStyle = "#e8c8ae"; ctx.font = "11px monospace"; ctx.fillText(Math.ceil(player.hp) + " / 100", 230, 59);
    rounded(18, 91, 180, 32, 8, "rgba(10,15,30,.72)");
    ctx.fillStyle = "#f5d08b"; ctx.font = "bold 12px monospace"; ctx.fillText("DRAGON BURST", 31, 111);
    rounded(122, 101, 60, 7, 4, "#382d3c"); rounded(122, 101, 60 * player.special, 7, 4, "#f4b65d");
    ctx.textAlign = "right"; ctx.fillStyle = "#fff0d8"; ctx.font = "bold 20px monospace"; ctx.fillText(String(score).padStart(6, "0"), 938, 34);
    ctx.font = "10px monospace"; ctx.fillStyle = "#d4b4a7"; ctx.fillText("SCORE", 938, 49); ctx.textAlign = "left";
    if (combo > 1) { ctx.fillStyle = "#ffcf76"; ctx.font = "bold 25px monospace"; ctx.fillText(combo + " HIT COMBO!", 360, 66); }
    ctx.fillStyle = "#f4d8c3"; ctx.font = "bold 12px monospace"; ctx.fillText(wave === 1 ? "DOCKSIDE RUMBLE" : "FINAL SHOWDOWN", 775, 83);
  }

  function render() {
    ctx.setTransform(canvas.width / W, 0, 0, canvas.height / H, 0, 0);
    ctx.clearRect(0, 0, W, H);
    background();
    ctx.save();
    if (shake > 0) ctx.translate(rand(-shake, shake), rand(-shake / 2, shake / 2));
    for (const item of pickups) {
      const x = item.x - camera; ctx.globalAlpha = 0.7 + Math.sin(time * 7) * 0.25;
      ctx.fillStyle = "#8cff9a"; ctx.beginPath(); ctx.arc(x, item.y - 22, 12, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#163d36"; ctx.fillRect(x - 2, item.y - 29, 4, 14); ctx.fillRect(x - 7, item.y - 24, 14, 4); ctx.globalAlpha = 1;
    }
    const actors = [...enemies, ...(player ? [player] : [])].sort((a, b) => a.y - b.y);
    for (const actor of actors) drawFighter(actor, actor === player);
    for (const part of particles) {
      ctx.globalAlpha = Math.max(0, part.life / part.max); ctx.fillStyle = part.color;
      ctx.fillRect(part.x - camera, part.y, part.size, part.size); ctx.globalAlpha = 1;
    }
    ctx.restore();
    if (player && (state === "playing" || state === "gameover" || state === "victory")) drawHud();
    if (banner > 0 && state === "playing") {
      ctx.globalAlpha = Math.min(1, banner * 2);
      rounded(270, 142, 420, 48, 8, "rgba(12,17,32,.78)");
      ctx.textAlign = "center"; ctx.fillStyle = "#ffd28a"; ctx.font = "bold 18px monospace"; ctx.fillText(bannerText, 480, 172); ctx.textAlign = "left"; ctx.globalAlpha = 1;
    }
    if (state === "title" || state === "gameover" || state === "victory") drawOverlay();
  }

  function drawOverlay() {
    ctx.fillStyle = "rgba(8,10,24,.72)"; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = "center";
    ctx.shadowColor = "#ff8a54"; ctx.shadowBlur = 22;
    ctx.fillStyle = "#ffcf82"; ctx.font = "900 62px system-ui"; ctx.fillText("DRAGON PUNCH", 480, 170);
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#f6e7d1"; ctx.font = "bold 17px monospace";
    const title = state === "title" ? "ONE FIGHTER. ONE VERY BAD NIGHT." : state === "victory" ? "THE HARBOR BELONGS TO YOU." : "THE STREETS WIN THIS ROUND.";
    ctx.fillText(title, 480, 210);
    if (state === "title") {
      ctx.fillStyle = "#eab27c"; ctx.font = "14px monospace";
      ctx.fillText("A neon-soaked, old-school beat 'em up.", 480, 253);
      ctx.fillText("Throw hands. Build combos. Unleash the DRAGON BURST.", 480, 278);
    } else {
      ctx.fillStyle = "#ffd28a"; ctx.font = "bold 20px monospace"; ctx.fillText("SCORE  " + String(score).padStart(6, "0"), 480, 265);
      ctx.fillStyle = "#d6c2bd"; ctx.font = "13px monospace"; ctx.fillText("BEST  " + String(Math.max(highScore, score)).padStart(6, "0"), 480, 291);
    }
    rounded(355, 330, 250, 54, 12, "#e77850");
    ctx.fillStyle = "#1d1b2c"; ctx.font = "bold 18px monospace";
    ctx.fillText(state === "title" ? "PRESS ENTER TO FIGHT" : "PRESS ENTER TO RETRY", 480, 364);
    ctx.fillStyle = "#c9b9c4"; ctx.font = "12px monospace";
    ctx.fillText("ARROWS / WASD MOVE  •  J PUNCH  •  K HEAVY  •  L DRAGON BURST", 480, 425);
    ctx.fillText("M TOGGLE SOUND  •  TOUCH CONTROLS AVAILABLE BELOW", 480, 448);
    ctx.textAlign = "left";
  }

  function frame(now) {
    const dt = Math.min(0.033, (now - last) / 1000 || 0); last = now;
    update(dt); render(); requestAnimationFrame(frame);
  }

  function keyDown(event) {
    const key = event.code;
    if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Space"].includes(key)) event.preventDefault();
    keys.add(key);
    if (key === "Enter" || key === "Space") { if (state !== "playing") reset(); }
    if (key === "KeyJ" && !event.repeat) attack("light");
    if (key === "KeyK" && !event.repeat) attack("heavy");
    if (key === "KeyL" && !event.repeat) attack("special");
    if (key === "KeyM" && !event.repeat) { muted = !muted; status.textContent = muted ? "Sound muted." : "Sound enabled."; if (!muted) sound(520, 0.08, "sine"); }
  }
  window.addEventListener("keydown", keyDown);
  window.addEventListener("keyup", event => keys.delete(event.code));
  window.addEventListener("blur", () => { keys.clear(); held.clear(); });
  canvas.addEventListener("pointerdown", () => { if (state !== "playing") reset(); });
  controls.forEach(button => {
    const action = button.dataset.action;
    const start = event => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); if (["left","right","up","down"].includes(action)) held.add(action); else attack(action); };
    const end = event => { event.preventDefault(); held.delete(action); };
    button.addEventListener("pointerdown", start);
    button.addEventListener("pointerup", end); button.addEventListener("pointercancel", end); button.addEventListener("lostpointercapture", end);
  });
  function resize() {
    const rect = canvas.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.max(1, Math.round(rect.width * dpr)); canvas.height = Math.max(1, Math.round(rect.height * dpr));
  }
  new ResizeObserver(resize).observe(canvas); resize();
  status.textContent = "Press Enter to start. Defeat 10 dock thugs, then face Iron Jaw.";
  requestAnimationFrame(frame);
})();
