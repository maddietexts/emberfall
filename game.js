(() => {
  "use strict";
  const SAVE_KEY = "emberfall.save.v1";
  const $ = (id) => document.getElementById(id);
  const canvas = $("game");
  const ctx = canvas.getContext("2d");
  let W = canvas.width, H = canvas.height;
  function computeCanvasSize() {
    const vw = Math.max(320, Math.round(window.innerWidth || 914));
    const vh = Math.max(480, Math.round(window.innerHeight || 643));
    return { nw: vw, nh: vh };
  }
  {
    const { nw, nh } = computeCanvasSize();
    canvas.width = nw;
    canvas.height = nh;
    W = nw;
    H = nh;
  }

  const RARITIES = [
    { id: "common", name: "Common", color: "#bdbdbd", mult: 1, weight: 65, salvage: 1, bonus: 0 },
    { id: "magic", name: "Magic", color: "#4a82ff", mult: 1.35, weight: 25, salvage: 3, bonus: 1 },
    { id: "rare", name: "Rare", color: "#f0d232", mult: 1.8, weight: 9, salvage: 8, bonus: 2 },
    { id: "legendary", name: "Legendary", color: "#ff8220", mult: 2.5, weight: 1, salvage: 20, bonus: 3 },
  ];
  const SLOTS = [
    { id: "sword", name: "Staff", stat: "damage", label: "spell damage" },
    { id: "robe", name: "Robe", stat: "health", label: "health" },
    { id: "helm", name: "Hat", stat: "health", label: "health" },
    { id: "gloves", name: "Gloves", stat: "speed", label: "attack speed" },
    { id: "ring", name: "Ring", stat: "crit", label: "critical chance" },
    { id: "amulet", name: "Amulet", stat: "critDmg", label: "critical damage" },
  ];
  const PREFIX = {
    common: ["Worn", "Plain", "Old"],
    magic: ["Glimmering", "Charged", "Runed"],
    rare: ["Radiant", "Ancient", "Stormforged"],
    legendary: ["Eternal", "Infernal", "Starlit"],
  };
  const DUNGEONS = [
    { id: "crypt", name: "Hollow Crypt", bg: "assets/bg_crypt.png", monster: "assets/monster_crypt.png", elite: "assets/elite_crypt.png", enemy: "Crypt Imp", hp: 1, tint: "#3a3036" },
    { id: "frost", name: "Frozen Cavern", bg: "assets/bg_frost.png", monster: "assets/monster_frost.png", elite: "assets/elite_frost.png", enemy: "Frost Brute", hp: 2.5, tint: "#20384c" },
    { id: "storm", name: "Storm Citadel", bg: "assets/bg_storm.png", monster: "assets/monster_storm.png", elite: "assets/elite_storm.png", enemy: "Storm Wisp", hp: 6, tint: "#241d40" },
  ];
  const SPELLS = [
    { id: "fire", name: "Fire Bolt", img: "assets/spell_fire.png", castAnim: "fire", color: "#ff8a2a", desc: "Fires an orange flaming bolt at the nearest monster.", mult: 1.35, cooldown: 0.9 },
    { id: "ice", name: "Frost Nova", img: "assets/spell_ice.png", castAnim: "ice", color: "#7ad7ff", desc: "Bursts in an ice-blue ring around the Sorcerer, damaging and slowing nearby monsters.", mult: 1.05, aoe: 165, cooldown: 3.5 },
    { id: "lightning", name: "Chain Lightning", img: "assets/spell_lightning.png", castAnim: "lightning", color: "#c3a6ff", desc: "Jumps sideways between up to four monsters in a jagged violet chain.", mult: 1.15, chain: 4, cooldown: 2.6 },
    { id: "meteor", name: "Meteor", img: "assets/spell_meteor.png", castAnim: "fire", color: "#ff6a22", desc: "Calls down a fiery meteor on a target area, exploding on impact.", mult: 2.2, aoe: 118, cooldown: 5.0 },
    { id: "ice_lance", name: "Ice Lance", img: "assets/spell_ice_lance.png", castAnim: "ice", color: "#6ee8ff", desc: "Fires a piercing ice shard straight through a line of monsters.", mult: 1.45, cooldown: 2.0 },
    { id: "storm_call", name: "Storm Call", img: "assets/spell_storm_call.png", castAnim: "lightning", color: "#e6d4ff", desc: "Strikes up to four monsters with thick vertical lightning bolts from the sky.", mult: 1.75, targets: 4, cooldown: 4.5 },
  ];
  const DEFAULT_ACTIVE_ABILITIES = ["fire", "ice", "lightning", "meteor"];
  function spellById(id) { return SPELLS.find((s) => s.id === id) || SPELLS[0]; }
  const KILLS_FOR_ELITE_AT = 0.5;
  // Normal kills before the boss, per dungeon (Hollow Crypt, Frozen Cavern, Storm Citadel).
  const KILLS_TO_BOSS_BY_DUNGEON = [60, 60, 60];
  function killsToBoss() { return KILLS_TO_BOSS_BY_DUNGEON[state.dungeon] || 60; }
  // Slower first-run pacing so each dungeon takes about 3 to 5 minutes.
  const PACING_HP = 7.5;

  const images = {};
  function loadImage(src) {
    if (!images[src]) {
      const img = new Image();
      img.src = src;
      images[src] = img;
    }
    return images[src];
  }
  ["assets/sorcerer_idle.png", "assets/sorcerer_cast.png", "assets/sorcerer_walk.png", "assets/boss.png", "assets/chest_closed.png", "assets/chest_open.png", "assets/legendary_beam.png", "assets/hit_spark.png",
    "assets/enemy_bone_shard.png", "assets/enemy_ice_spike.png", "assets/enemy_storm_bolt.png", "assets/elite_outline.png",
    "assets/warn_elite_ground.png", "assets/warn_boss_circle.png", "assets/warn_boss_line.png", "assets/boss_rupture_spikes.png",
    "assets/boss_volley_orb.png", "assets/boss_strike_impact.png", "assets/enemy_hit_impact.png", "assets/boss_enrage_glow.png",
    "assets/ui_joystick_base.png", "assets/ui_joystick_knob.png", "assets/ui_ability_frame.png", "assets/monster_crypt_b.png", "assets/monster_frost_b.png", "assets/monster_storm_b.png", "assets/prop_crypt_pillar.png", "assets/prop_crypt_torch_0.png", "assets/prop_crypt_torch_1.png", "assets/prop_crypt_torch_2.png", "assets/prop_crypt_bones.png", "assets/prop_frost_pillar.png", "assets/prop_frost_brazier_0.png", "assets/prop_frost_brazier_1.png", "assets/prop_frost_brazier_2.png", "assets/prop_frost_crystals.png", "assets/prop_storm_pillar.png", "assets/prop_storm_conduit_0.png", "assets/prop_storm_conduit_1.png", "assets/prop_storm_conduit_2.png", "assets/prop_storm_runes.png", "assets/fx_frost_crystal.png",
    "assets/fx_meteor_explosion.png", "assets/fx_storm_bolt.png", "assets/fx_storm_bolt_jagged.png", "assets/fx_storm_bolt_e.png", "assets/fx_storm_bolt_h.png", "assets/fx_storm_bolt_t.png", "assets/fx_storm_bolt_w.png", "assets/fx_storm_bolt_y.png", "assets/fx_storm_bolt_v.png", "assets/fx_storm_bolt_tall_1.png", "assets/fx_storm_bolt_tall_2.png", "assets/fx_storm_bolt_tall_3.png", "assets/fx_storm_bolt_tall_4.png", "assets/ui_icon_inventory.png", "assets/ui_icon_skills.png", "assets/ui_icon_upgrades.png", "assets/ui_icon_map.png", "assets/fx_storm_ground.png", "assets/fx_chain_lightning.png", "assets/fx_chain_hit.png",
    ...DUNGEONS.flatMap((d) => [d.bg, d.monster, d.elite]),
    ...SPELLS.map((s) => s.img),
    ...RARITIES.flatMap((r) => SLOTS.map((s) => `assets/loot_${r.id}_${s.id}.png`))
  ].forEach(loadImage);

  // Multi-frame pixel-art animations
  const ANIM_COUNTS = { sorcerer: 6, enemy: 5 };
  const animPath = (name, act, i) => `assets/anim/${name}_${act}_${i}.png`;
  for (const act of ["idle", "walk", "cast", "hit"]) {
    for (let i = 0; i < 6; i++) loadImage(animPath("sorcerer", act, i));
  }
  for (const spell of ["fire", "ice", "lightning"]) {
    for (let i = 0; i < 6; i++) loadImage(`assets/anim/spells/sorcerer_cast_${spell}_${i}.png`);
  }
  for (const name of ["monster_crypt", "monster_crypt_b", "monster_frost", "monster_frost_b", "monster_storm", "monster_storm_b", "elite_crypt", "elite_frost", "elite_storm", "boss"]) {
    for (const act of ["idle", "move", "attack", "hit", "death"]) {
      const count = name === "boss" && act === "death" ? 8 : 5;
      for (let i = 0; i < count; i++) loadImage(animPath(name, act, i));
    }
  }
  const GEAR_PREFIX_RARITY = {
    worn: "common", plain: "common", old: "common",
    glimmering: "magic", charged: "magic", runed: "magic",
    radiant: "rare", ancient: "rare", stormforged: "rare",
    eternal: "legendary", infernal: "legendary", starlit: "legendary",
  };
  const VISIBLE_GEAR = ["helm", "robe", "sword", "gloves"];
  function gearPrefix(item) {
    const first = String(item?.name || "").trim().split(/\s+/)[0].toLowerCase();
    if (GEAR_PREFIX_RARITY[first]) return first;
    if (item?.name === "Apprentice Staff") return "plain";
    return { common: "plain", magic: "glimmering", rare: "ancient", legendary: "eternal" }[item?.rarity] || "plain";
  }
  function gearLayerSrc(slot, item, act, frame) {
    const prefix = gearPrefix(item);
    return `assets/anim/gear/${slot}_${GEAR_PREFIX_RARITY[prefix]}_${prefix}_${act}_${frame}.png`;
  }
  function itemIconSrc(item) {
    if (VISIBLE_GEAR.includes(item.slot)) {
      const prefix = gearPrefix(item);
      return `assets/loot_${GEAR_PREFIX_RARITY[prefix]}_${prefix}_${item.slot}.png`;
    }
    return `assets/loot_${item.rarity}_${item.slot}.png`;
  }
  for (const slot of ["robe", "sword", "helm"]) {
    for (const act of ["idle", "walk", "cast", "hit"]) {
      for (let i = 0; i < 6; i++) loadImage(`assets/anim/gear/erase/${slot}_${act}_${i}.png`);
    }
  }
  const heroCanvas = document.createElement("canvas");
  heroCanvas.width = 46;
  heroCanvas.height = 46;
  const heroCtx = heroCanvas.getContext("2d");
  heroCtx.imageSmoothingEnabled = false;
  for (const slot of VISIBLE_GEAR) {
    for (const [prefix, rarity] of Object.entries(GEAR_PREFIX_RARITY)) {
      for (const act of ["idle", "walk", "cast", "hit"]) {
        for (let i = 0; i < 6; i++) loadImage(`assets/anim/gear/${slot}_${rarity}_${prefix}_${act}_${i}.png`);
      }
      loadImage(`assets/loot_${rarity}_${prefix}_${slot}.png`);
    }
  }
  function pingPong(count, t, fps) {
    const cycle = Math.max(1, (count - 1) * 2);
    let k = Math.floor(t * fps) % cycle;
    if (k < 0) k += cycle;
    return k < count ? k : cycle - k;
  }
  function oneShot(count, elapsed, duration) {
    return Math.max(0, Math.min(count - 1, Math.floor((elapsed / duration) * count)));
  }
  function drawFrame(src, fallback, x, y, w, h, alpha = 1) {
    const img = loadImage(src);
    if (img.complete && img.naturalWidth) drawImage(src, x, y, w, h, alpha);
    else if (fallback) drawImage(fallback, x, y, w, h, alpha);
  }

  // ---------- state ----------
  function freshState() {
    return {
      gold: 0, materials: 0, skillPoints: 0,
      skills: { fire: 1, ice: 1, lightning: 1, meteor: 1, ice_lance: 1, storm_call: 1 },
      activeAbilities: [...DEFAULT_ACTIVE_ABILITIES],
      equipped: { sword: null, robe: null, helm: null, gloves: null, ring: null, amulet: null },
      inventory: [],
      unlocked: 1,
      dungeon: 0,
      difficulty: [1, 1, 1],
      cleared: [0, 0, 0],
      kills: 0,
      totalKills: 0,
      sound: true,
      lastSeen: Date.now(),
      nextId: 1,
      level: 1,
      xp: 0,
    };
  }
  let state = load();
  function load() {
    const base = freshState();
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        const merged = Object.assign(base, parsed);
        merged.skills = Object.assign({}, freshState().skills, parsed.skills || {});
        const validIds = new Set(SPELLS.map((s) => s.id));
        if (!Array.isArray(merged.activeAbilities) || merged.activeAbilities.length !== 4 || new Set(merged.activeAbilities).size !== 4 || !merged.activeAbilities.every((id) => validIds.has(id))) {
          merged.activeAbilities = [...DEFAULT_ACTIVE_ABILITIES];
        }
        return merged;
      }
    } catch (e) {}
    return base;
  }
  function save() {
    state.lastSeen = Date.now();
    try { localStorage.setItem(SAVE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  // starter gear
  if (state.equipped.sword && state.equipped.sword.name === "Apprentice Wand") state.equipped.sword.name = "Apprentice Staff";
  if (!state.equipped.sword) {
    const starter = makeItem("sword", "common", 1);
    starter.name = "Apprentice Staff";
    state.equipped.sword = starter;
  }

  // ---------- items ----------
  function makeItem(slotId, rarityId, level, minRarity) {
    const slot = SLOTS.find((s) => s.id === slotId) || SLOTS[Math.floor(Math.random() * SLOTS.length)];
    let rarity = RARITIES.find((r) => r.id === rarityId);
    if (!rarity) rarity = rollRarity(minRarity);
    const prefixes = PREFIX[rarity.id];
    const base = 6 + level * 4;
    const variance = 0.85 + Math.random() * 0.3;
    const value = Math.max(1, Math.round(base * rarity.mult * variance));
    const item = {
      id: state.nextId++,
      slot: slot.id,
      rarity: rarity.id,
      level,
      name: `${prefixes[Math.floor(Math.random() * prefixes.length)]} ${slot.name}`,
      stats: {},
      upgrade: 0,
    };
    if (slot.stat === "health") item.stats.health = value * 3;
    else if (slot.stat === "crit") item.stats.crit = Math.max(1, Math.round(value * 0.35));
    else if (slot.stat === "speed") item.stats.speed = Math.max(1, Math.round(value * 0.3));
    else if (slot.stat === "critDmg") item.stats.critDmg = Math.max(1, Math.round(value * 0.8));
    else item.stats.damage = value;
    item.main = slot.stat;
    const bonusPool = ["damage", "health", "crit", "speed", "critDmg"].filter((k) => k !== slot.stat);
    for (let i = bonusPool.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [bonusPool[i], bonusPool[j]] = [bonusPool[j], bonusPool[i]]; }
    for (let i = 0; i < rarity.bonus; i++) {
      const k = bonusPool[i];
      const add = k === "health" ? Math.round(value * 1.2) : k === "damage" ? Math.max(1, Math.round(value * 0.3)) : Math.max(1, Math.round(value * 0.15));
      item.stats[k] = (item.stats[k] || 0) + add;
    }
    if (rarity.id === "legendary") {
      const effects = [
        { id: "split", text: "Splitting Flame: Fire Bolt splits into 3 bolts" },
        { id: "freeze", text: "Deep Freeze: Frost Nova freezes monsters for 1 second" },
        { id: "arc", text: "Storm Arc: Chain Lightning jumps to 2 extra monsters" },
      ];
      item.effect = effects[Math.floor(Math.random() * effects.length)];
    }
    item.power = itemPower(item);
    return item;
  }
  function itemPower(item) {
    const s = item.stats;
    const up = 1 + (item.upgrade || 0) * 0.10;
    return Math.round(((s.damage || 0) * 4 + (s.health || 0) * 0.1 + (s.crit || 0) * 3 + (s.speed || 0) * 3 + (s.critDmg || 0)) * up);
  }
  function rollRarity(minRarity) {
    let pool = RARITIES;
    if (minRarity) {
      const idx = RARITIES.findIndex((r) => r.id === "rare");
      const legChance = minRarity === "chest" ? 25 : 10;
      pool = RARITIES.slice(idx).filter((r) => r.id !== "common" && r.id !== "magic").map((r) => ({ ...r, weight: r.id === "legendary" ? legChance : 100 - legChance }));
    }
    const total = pool.reduce((a, r) => a + r.weight, 0);
    let roll = Math.random() * total;
    for (const r of pool) {
      roll -= r.weight;
      if (roll <= 0) return RARITIES.find((x) => x.id === r.id);
    }
    return RARITIES[0];
  }
  function rarityInfo(id) { return RARITIES.find((r) => r.id === id); }
  function heroStats() {
    let damage = 8, health = 100 + 10 * Math.max(0, (state.level || 1) - 1), crit = 5, speed = 0, critDmg = 150;
    const effects = {};
    for (const slot of SLOTS) {
      const it = state.equipped[slot.id];
      if (!it) continue;
      const up = 1 + (it.upgrade || 0) * 0.10;
      const mainUp = (k) => (it.main === k ? up : 1);
      damage += (it.stats.damage || 0) * mainUp("damage");
      health += (it.stats.health || 0) * mainUp("health");
      crit += (it.stats.crit || 0) * mainUp("crit");
      speed += (it.stats.speed || 0) * mainUp("speed");
      critDmg += (it.stats.critDmg || 0) * mainUp("critDmg");
      if (it.effect) effects[it.effect.id] = true;
    }
    const skillBonus = 1 + (state.skills.fire + state.skills.ice + state.skills.lightning - 3) * 0.08;
    damage *= skillBonus;
    const aps = (1 / 0.55) * (1 + Math.min(speed, 100) / 100);
    return { damage, health, crit: Math.min(crit, 75), aps, critDmg, effects };
  }
  function heroPower() {
    const s = heroStats();
    return Math.round(s.damage * s.aps * (1 + (s.crit / 100) * (s.critDmg / 100)) + s.health / 10);
  }
  function heroMaxHp() {
    return Math.max(1, Math.round(heroStats().health));
  }
  function isUpgrade(item) {
    const cur = state.equipped[item.slot];
    return !cur || item.power > cur.power;
  }
  function itemLevel() {
    const d = state.dungeon;
    return 1 + d * 3 + (state.difficulty[d] - 1) * 4 + Math.floor(state.cleared[d] / 2);
  }
  function addToInventory(item) {
    state.inventory.unshift(item);
    if (state.inventory.length > 40) {
      // auto salvage the weakest non-upgrade overflow
      const removed = state.inventory.splice(40);
      removed.forEach((it) => { state.materials += rarityInfo(it.rarity).salvage; });
    }
  }

  // ---------- audio ----------
  let audio = null;
  function ac() {
    if (!state.sound) return null;
    if (!audio) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      audio = new AC();
    }
    if (audio.state === "suspended") audio.resume().catch(() => {});
    return audio;
  }
  function tone(freq, dur, type = "sine", vol = 0.05, delay = 0, slide = 0) {
    const a = ac();
    if (!a) return;
    const t = a.currentTime + delay;
    const o = a.createOscillator();
    const g = a.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(a.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  }
  const sfx = {
    hit(spell) {
      if (spell === "fire") tone(180, 0.12, "sawtooth", 0.025, 0, -80);
      else if (spell === "meteor") { tone(110, 0.28, "sawtooth", 0.04, 0, -60); tone(240, 0.18, "triangle", 0.025, 0.03, -120); }
      else if (spell === "ice" || spell === "ice_lance") tone(900, 0.12, "triangle", 0.025, 0, 300);
      else if (spell === "storm_call") { tone(1600, 0.14, "square", 0.018, 0, -900); tone(140, 0.22, "sawtooth", 0.03, 0.02, -70); }
      else tone(1400, 0.08, "square", 0.012, 0, -600);
    },
    drop(rarity) {
      const base = { common: 520, magic: 660, rare: 780, legendary: 880 }[rarity] || 520;
      tone(base, 0.12, "sine", 0.05);
      tone(base * 1.5, 0.16, "sine", 0.04, 0.08);
      if (rarity === "rare") tone(base * 2, 0.2, "triangle", 0.035, 0.16);
    },
    legendary() {
      [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, 0.45, "triangle", 0.06, i * 0.09));
      tone(130, 0.9, "sawtooth", 0.03, 0, 40);
    },
    upgrade() {
      [440, 554, 659, 880].forEach((f, i) => tone(f, 0.18, "square", 0.025, i * 0.06));
    },
    equip() { tone(600, 0.1, "triangle", 0.05); tone(900, 0.14, "triangle", 0.05, 0.07); },
    chest() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.3, "triangle", 0.05, i * 0.08)); },
    boss() { tone(90, 0.8, "sawtooth", 0.05, 0, -30); },
    enemyHit(kind) {
      if (kind === "boss") tone(95, 0.14, "sawtooth", 0.015, 0, -45);
      else if (kind === "elite") tone(135, 0.09, "sawtooth", 0.012, 0, -50);
      else tone(175, 0.07, "triangle", 0.009, 0, -55);
    },
    bossEnrage() {
      tone(110, 0.45, "sawtooth", 0.038, 0, 95);
      tone(220, 0.40, "square", 0.022, 0.08, 120);
      tone(80, 0.65, "sawtooth", 0.038, 0.16, -25);
    },
  };
  document.addEventListener("pointerdown", () => ac(), { once: true });

  // ---------- battle ----------
  const battle = {
    hero: { x: W * 0.3, y: H * 0.55, castUntil: 0, hp: 100, lastHitTime: -999, hitFlashUntil: 0 },
    monsters: [],
    projectiles: [],
    meteors: [],
    cooldowns: { fire: 0, ice: 0, lightning: 0, meteor: 0, ice_lance: 0, storm_call: 0 },
    enemyAttacks: [],
    enemyWarnings: [],
    effects: [],
    numbers: [],
    drops: [],
    beams: [],
    spawnTimer: 0,
    castTimer: 0,
    spellIndex: 0,
    phase: "waves", // waves, elite, boss, chest
    kills: 0,
    eliteSpawned: false,
    pauseUntil: 0,
    time: 0,
    chest: null,
    shake: 0,
    corpses: [],
    spawnCount: 0,
  };

  function dungeon() { return DUNGEONS[state.dungeon]; }
  function diffMult() { return 1 + (state.difficulty[state.dungeon] - 1) * 0.6; }
  function monsterHp(kind) {
    const base = 30 * PACING_HP * dungeon().hp * diffMult() * (1 + state.dungeon * 0.15);
    if (kind === "elite") return base * 6;
    if (kind === "boss") return base * 16;
    return base * (0.8 + Math.random() * 0.4);
  }
  function spawnMonster(kind = "normal", x, y) {
    const m = {
      kind,
      variant: kind === "normal" ? (battle.spawnCount++ % 2) : 0,
      x: x ?? W - 60 - Math.random() * 80,
      y: y ?? 60 + Math.random() * (H - 120),
      hp: monsterHp(kind),
      maxHp: 0,
      speed: kind === "boss" ? 18 : 28 + Math.random() * 18,
      hit: 0,
      alive: true,
      wobble: Math.random() * 6,
    };
    m.maxHp = m.hp;
    battle.monsters.push(m);
    return m;
  }
  const MAX_NORMAL_ALIVE = 7;
  const MAX_NORMAL_WITH_ELITE = 3;
  function normalAlive() { return battle.monsters.filter((m) => m.alive && m.kind === "normal").length; }
  // Crowd limit: while an elite is alive, at most 3 normal monsters stay alongside it.
  // Extra normal monsters leave without counting as kills.
  function trimNormalsForElite() {
    const normals = battle.monsters.filter((m) => m.alive && m.kind === "normal");
    if (normals.length <= MAX_NORMAL_WITH_ELITE) return;
    const h = battle.hero;
    normals.sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
    for (const m of normals.slice(MAX_NORMAL_WITH_ELITE)) {
      m.alive = false;
      m.deathRecorded = true;
      battle.effects.push({ type: "death", x: m.x, y: m.y, life: 0.4, max: 0.4, color: "#8a7fa8" });
    }
  }
  function spawnGroup(limit = MAX_NORMAL_ALIVE) {
    // Groups of 2 to 4, but a group never takes the normal count above the limit (7, or 3 while an elite is alive).
    const room = limit - normalAlive();
    if (room <= 0) return;
    const n = Math.min(room, 2 + Math.floor(Math.random() * 3));
    const cy = 70 + Math.random() * (H - 140);
    for (let i = 0; i < n; i++) spawnMonster("normal", Math.min(W - 42, W - 150 + i * 34 + Math.random() * 16), cy + (Math.random() - 0.5) * 120);
  }
  function showGateEntrance() {
    const el = $("gateEntrance");
    if (!el) return;
    const i = state.dungeon;
    $("gateTitle").textContent = DUNGEONS[i].name;
    $("gateRank").textContent = `Gate rank ${RANKS[Math.min(RANKS.length - 1, i + state.difficulty[i] - 1)].name}`;
    el.hidden = true;
    void el.offsetWidth;
    el.hidden = false;
    clearTimeout(showGateEntrance.timer);
    showGateEntrance.timer = setTimeout(() => { el.hidden = true; }, 1500);
  }

  battle.hero.hp = heroMaxHp();

  function resetDungeonRun() {
    battle.monsters = [];
    setTimeout(showGateEntrance, 0);
    battle.corpses = [];
    battle.projectiles = [];
    battle.meteors = [];
    battle.enemyAttacks = [];
    battle.enemyWarnings = [];
    battle.drops = battle.drops.filter((d) => d.flying);
    battle.phase = "waves";
    battle.kills = 0;
    battle.eliteSpawned = false;
    battle.chest = null;
    battle.spawnTimer = 0;
    battle.hero.x = W * 0.3;
    battle.hero.y = H * 0.55;
    battle.hero.hp = heroMaxHp();
    battle.hero.lastHitTime = -999;
    battle.hero.hitFlashUntil = 0;
  }

  function nearestMonster(x, y, exclude) {
    let best = null, bd = Infinity;
    for (const m of battle.monsters) {
      if (!m.alive || (exclude && exclude.includes(m))) continue;
      const d = Math.hypot(m.x - x, m.y - y);
      if (d < bd) { bd = d; best = m; }
    }
    return best;
  }

  const input = { joyX: 0, joyY: 0, keys: new Set(), facingX: 1, facingY: 0 };

  function effectiveCooldown(spell) {
    const aps = heroStats().aps || 1.5;
    const haste = 1 + Math.max(0, aps - 1.5) * 0.12;
    return Math.max(0.45, spell.cooldown / haste);
  }

  function castAbility(spellId) {
    const paused = battle.time < battle.pauseUntil || !$("chestModal").hidden || !$("offlineModal").hidden;
    if (paused) return false;
    const spell = spellById(spellId);
    if ((battle.cooldowns[spell.id] || 0) > 0.01) return false;

    const h = battle.hero;
    const target = nearestMonster(h.x, h.y);
    battle.cooldowns[spell.id] = effectiveCooldown(spell);
    h.castStart = battle.time;
    h.castUntil = battle.time + 0.48;
    h.castSpell = spell.castAnim || "fire";

    if (spell.id === "fire") {
      if (target && heroStats().effects.split) {
        const targets = [target];
        const others = battle.monsters.filter((m) => m.alive && m !== target).sort((a, b) => Math.hypot(a.x - target.x, a.y - target.y) - Math.hypot(b.x - target.x, b.y - target.y));
        for (const m of others) { if (targets.length >= 3) break; targets.push(m); }
        targets.forEach((t, i) => battle.projectiles.push({ spell, x: h.x + 20, y: h.y - 14 + (i - 1) * 8, target: t, speed: 660, alive: true, factor: 0.6 }));
      } else if (target) {
        battle.projectiles.push({ spell, x: h.x + 20, y: h.y - 14, target, speed: 660, alive: true });
      } else {
        const ang = Math.atan2(input.facingY, input.facingX);
        battle.projectiles.push({ spell, x: h.x + Math.cos(ang) * 24, y: h.y + Math.sin(ang) * 18 - 10, vx: Math.cos(ang) * 660, vy: Math.sin(ang) * 660, angle: ang, linear: true, pierce: false, hitSet: new Set(), life: 0.9, alive: true });
      }
      sfx.hit("fire");
    } else if (spell.id === "ice") {
      const r = spell.aoe;
      battle.effects.push({ type: "iceRing", x: h.x, y: h.y + 6, life: 0.55, max: 0.55, r, freeze: !!heroStats().effects.freeze, underHero: true });
      for (const m of battle.monsters) {
        if (m.alive && Math.hypot(m.x - h.x, m.y - h.y) <= r) {
          damage(m, spell, 1);
          m.slowUntil = battle.time + 2.2;
          if (heroStats().effects.freeze) m.freezeUntil = battle.time + 1.0;
          battle.effects.push({ type: "sprite", img: spell.img, x: m.x, y: m.y, life: 0.3, max: 0.3, size: 54 });
        }
      }
      sfx.hit("ice");
    } else if (spell.id === "lightning") {
      const hits = target ? [target] : [];
      if (target) {
        const chainMax = spell.chain + (heroStats().effects.arc ? 2 : 0);
        while (hits.length < chainMax) {
          const last = hits[hits.length - 1];
          const next = nearestMonster(last.x, last.y, hits);
          if (!next || Math.hypot(next.x - last.x, next.y - last.y) > 260) break;
          hits.push(next);
        }
      }
      const pts = hits.length
        ? [{ x: h.x + 20, y: h.y - 16 }, ...hits.map((m) => ({ x: m.x, y: m.y - 6 }))]
        : [{ x: h.x + 20, y: h.y - 16 }, { x: clampX(h.x + input.facingX * 190, 24), y: clampY(h.y + input.facingY * 140, 80) }];
      battle.effects.push({ type: "chainLightning", points: pts, life: 0.34, max: 0.34, color: spell.color });
      hits.forEach((m, i) => {
        damage(m, spell, 1 - i * 0.12);
        battle.effects.push({ type: "chainHit", x: m.x, y: m.y - 6, life: 0.3, max: 0.3, size: heroStats().effects.arc ? 42 : 36 });
      });
      sfx.hit("lightning");
    } else if (spell.id === "meteor") {
      const tx = target ? target.x : clampX(h.x + input.facingX * 160, 48);
      const ty = target ? target.y : clampY(h.y + input.facingY * 120, 110);
      battle.meteors.push({
        spell,
        tx, ty,
        sx: Math.min(W - 10, tx + 110),
        sy: Math.max(-40, ty - 260),
        elapsed: 0,
        duration: 0.42,
        trailTimer: 0,
      });
      sfx.hit("fire");
    } else if (spell.id === "ice_lance") {
      const ang = target ? Math.atan2(target.y - h.y, target.x - h.x) : Math.atan2(input.facingY, input.facingX);
      battle.projectiles.push({
        spell,
        x: h.x + Math.cos(ang) * 28,
        y: h.y + Math.sin(ang) * 24 - 8,
        vx: Math.cos(ang) * 760,
        vy: Math.sin(ang) * 760,
        angle: ang,
        linear: true,
        pierce: true,
        hitSet: new Set(),
        life: 1.2,
        alive: true,
      });
      sfx.hit("ice_lance");
    } else if (spell.id === "storm_call") {
      const living = battle.monsters.filter((m) => m.alive).sort((a, b) => Math.hypot(a.x - h.x, a.y - h.y) - Math.hypot(b.x - h.x, b.y - h.y));
      const struck = living.slice(0, spell.targets || 4);
      const strikePts = struck.length
        ? struck.map((m) => ({ x: m.x, y: m.y, m }))
        : [0, 1, 2].map((i) => ({ x: clampX(h.x + (i - 1) * 90 + input.facingX * 90, 40), y: clampY(h.y + input.facingY * 60 + (i % 2 ? -30 : 30), 120), m: null }));
      const sortedPts = strikePts.slice().sort((a, b) => a.x - b.x);
      const minGap = 54;
      const boltXs = sortedPts.map((pt) => Math.max(28, Math.min(W - 28, pt.x)));
      for (let pass = 0; pass < 8; pass++) {
        for (let i = 1; i < boltXs.length; i++) {
          if (boltXs[i] - boltXs[i - 1] < minGap) {
            const mid = (boltXs[i] + boltXs[i - 1]) / 2;
            boltXs[i - 1] = Math.max(28, mid - minGap / 2);
            boltXs[i] = Math.min(W - 28, mid + minGap / 2);
          }
        }
        for (let i = boltXs.length - 2; i >= 0; i--) {
          if (boltXs[i + 1] - boltXs[i] < minGap) {
            boltXs[i] = Math.max(28, boltXs[i + 1] - minGap);
          }
        }
      }
      sortedPts.forEach((pt, idx) => {
        battle.effects.push({ type: "stormBolt", x: boltXs[idx], y: pt.y, life: 0.3, max: 0.3, delay: idx * 0.04, variant: idx % 4 });
        if (pt.m && pt.m.alive) damage(pt.m, spell, 1);
      });
      battle.shake = Math.max(battle.shake, 0.14);
      sfx.hit("storm_call");
    }

    updateAbilityButtonsUI();
    return true;
  }

  function useAbilitySlot(slotIndex) {
    const id = state.activeAbilities[slotIndex];
    if (!id) return false;
    const btn = document.querySelector(`.ability-btn[data-slot="${slotIndex}"]`);
    if (btn) {
      btn.classList.add("pressed");
      setTimeout(() => btn.classList.remove("pressed"), 110);
    }
    return castAbility(id);
  }

  function damage(m, spell, factor = 1) {
    if (!m.alive) return;
    const s = heroStats();
    const crit = Math.random() * 100 < s.crit;
    const lvlBonus = 1 + ((state.level || 1) - 1) * 0.02;
    let dmg = s.damage * lvlBonus * spell.mult * factor * (state.skills[spell.id] ? 1 + (state.skills[spell.id] - 1) * 0.15 : 1) * (0.9 + Math.random() * 0.2);
    if (crit) dmg *= s.critDmg / 100;
    dmg = Math.max(1, Math.round(dmg));
    m.hp -= dmg;
    m.hit = 0.12;
    battle.numbers.push({ x: m.x + (Math.random() - 0.5) * 20, y: m.y - 30, text: String(dmg), life: 0.8, crit, color: crit ? "#ffd84a" : spell.color });
    if (spell.id !== "lightning" && spell.id !== "storm_call") battle.effects.push({ type: "hit", x: m.x, y: m.y, life: 0.18, max: 0.18, color: spell.color });
    if (m.hp <= 0) kill(m);
  }

  const RANKS = [
    { name: "Initiate", min: 1 }, { name: "Adept", min: 5 }, { name: "Veteran", min: 10 },
    { name: "Champion", min: 18 }, { name: "Master", min: 28 }, { name: "Paragon", min: 40 },
  ];
  function rankFor(level) {
    let r = RANKS[0];
    for (const x of RANKS) if (level >= x.min) r = x;
    return r.name;
  }
  function xpNeeded(level) { return Math.round(100 * Math.pow(level, 1.5)); }
  function gainXp(amount) {
    state.level = state.level || 1;
    state.xp = (state.xp || 0) + amount;
    const oldRank = rankFor(state.level);
    let leveled = false;
    while (state.xp >= xpNeeded(state.level)) {
      state.xp -= xpNeeded(state.level);
      state.level++;
      leveled = true;
    }
    if (leveled) {
      const newRank = rankFor(state.level);
      if (newRank !== oldRank) showMoment("New Rank", newRank, true);
      else showMoment("Level Up", `Level ${state.level}`, false);
      battle.effects.push({ type: "nova", x: battle.hero.x, y: battle.hero.y, life: 0.8, max: 0.8, color: "#ffe27a", r: 90 });
      sfx.upgrade();
    }
  }
  let momentTimer = 0;
  function showMoment(title, sub, rankUp, extraClass) {
    const el = $("moment");
    if (!el) return;
    el.innerHTML = `<div class="moment-title">${title}</div><div class="moment-sub">${sub}</div>`;
    el.className = "moment" + (rankUp ? " rankup" : "") + (extraClass ? " " + extraClass : "");
    el.hidden = false;
    clearTimeout(momentTimer);
    momentTimer = setTimeout(() => { el.hidden = true; }, 2000);
  }

  function kill(m) {
    m.alive = false;
    m.deathRecorded = true;
    battle.corpses.push({
      kind: m.kind, variant: m.variant || 0, x: m.x, y: m.y, dungeon: dungeon().id,
      start: battle.time, duration: m.kind === "boss" ? 1.6 : 0.75,
    });
    state.totalKills++;
    gainXp((2 + itemLevel()) * (m.kind === "boss" ? 30 : m.kind === "elite" ? 10 : 1));
    state.gold += Math.round((2 + itemLevel()) * (m.kind === "boss" ? 25 : m.kind === "elite" ? 8 : 1));
    battle.effects.push({ type: "death", x: m.x, y: m.y, life: 0.4, max: 0.4, color: m.kind === "boss" ? "#ff6a3a" : "#d8c8ff" });

    if (m.kind === "boss") {
      // Boss defeated during a warned attack: warnings and boss attacks disappear immediately.
      battle.enemyWarnings = battle.enemyWarnings.filter((w) => !w.isBoss && w.owner !== m);
      battle.enemyAttacks = battle.enemyAttacks.filter((a) => !a.isBoss);
      dropLoot(m.x, m.y, makeItem(null, null, itemLevel() + 1, "rare"));
      battle.phase = "chest";
      battle.chest = { x: m.x, y: m.y, opened: false };
      state.skillPoints++;
      state.cleared[state.dungeon]++;
      sfx.boss();
      showBanner("Boss defeated! A reward chest appears.");
      // Let the full 8-frame boss defeat animation play before the reward window opens.
      setTimeout(openChestModal, 1700);
      return;
    }
    if (m.kind === "elite") {
      dropLoot(m.x, m.y, makeItem(null, null, itemLevel(), "elite"));
      battle.phase = "waves";
      showBanner("Elite defeated! Rare loot guaranteed.");
    } else {
      battle.kills++;
      // frequent drops: about 45% per normal kill, so something drops every few seconds
      if (Math.random() < 0.45) dropLoot(m.x, m.y, makeItem(null, null, itemLevel()));
      else if (Math.random() < 0.5) {
        state.materials += 1;
        battle.drops.push({ material: true, x: m.x, y: m.y, sx: m.x, sy: m.y, t: 0, flying: true });
      }
    }
    const progress = battle.kills / killsToBoss();
    if (!battle.eliteSpawned && progress >= KILLS_FOR_ELITE_AT && battle.phase === "waves") {
      battle.eliteSpawned = true;
      battle.phase = "elite";
      spawnMonster("elite", W - 110, H / 2);
      trimNormalsForElite();
      showCombatBanner("Elite", dungeon().enemy, 1.2, "");
      showBanner(`Elite ${dungeon().enemy} appears!`);
    }
    if (battle.eliteSpawned && battle.kills >= killsToBoss() && battle.phase === "waves" && !battle.monsters.some((x) => x.alive && x.kind === "boss")) {
      battle.phase = "boss";
      battle.monsters.forEach((x) => { if (x.kind === "normal") x.alive = false; });
      spawnMonster("boss", W - 110, H / 2);
      showBanner("The Dungeon Warden awakens!");
      sfx.boss();
    }
  }

  function dropLoot(x, y, item) {
    const drop = { item, x, y, sx: x, sy: y, t: 0, flying: false, grounded: 0.5 };
    battle.drops.push(drop);
    sfx.drop(item.rarity);
    if (item.rarity === "legendary") {
      battle.beams.push({ x, y, life: 1.8, max: 1.8 });
      battle.pauseUntil = battle.time + 0.9;
      battle.shake = 0.3;
      sfx.legendary();
      toast(`Legendary drop: ${item.name}!`, "legendary");
      showMoment("Legendary", item.name + (item.effect ? ` · ${item.effect.text.split(":")[0]}` : ""), false, "legendary-moment");
    }
  }

  function collect(drop) {
    if (drop.material) return;
    const item = drop.item;
    addToInventory(item);
    if (isUpgrade(item)) {
      toast(`▲ ${item.name} is an upgrade. Tap it to equip.`, "");
    }
    renderInventory();
  }

  let bannerTimer = 0;
  function showBanner(text) {
    const b = $("banner");
    b.textContent = text;
    b.hidden = false;
    bannerTimer = 2.6;
  }
  let combatBannerTimer = 0;
  function showCombatBanner(title, sub, duration = 1.2, extraClass = "") {
    const el = $("combatBanner");
    if (!el) return;
    el.innerHTML = `<div class="combat-banner-title">${title}</div>` + (sub ? `<div class="combat-banner-sub">${sub}</div>` : "");
    el.className = "combat-banner" + (extraClass ? " " + extraClass : "");
    el.hidden = false;
    combatBannerTimer = duration;
  }

  function clampX(x, pad = 28) { return Math.max(pad, Math.min(W - pad, x)); }
  function clampY(y, pad = 28) { return Math.max(pad, Math.min(H - pad, y)); }

  function damageHero(kind, impactX, impactY, isBossStrike = false) {
    const h = battle.hero;
    const maxHp = heroMaxHp();
    const pct = kind === "boss" ? 0.05 : kind === "elite" ? 0.03 : 0.01;
    const dmg = Math.max(1, Math.round(maxHp * pct));
    h.hp = Math.max(1, Math.min(maxHp, h.hp - dmg));
    h.lastHitTime = battle.time;
    h.hitFlashUntil = battle.time + 0.14;
    if (h.nextHurt === undefined || battle.time >= h.nextHurt) {
      h.hurtStart = battle.time;
      h.hurtUntil = battle.time + 0.42;
      h.nextHurt = battle.time + 0.6;
    }
    const ix = impactX !== undefined ? impactX : h.x;
    const iy = impactY !== undefined ? impactY : h.y;
    battle.effects.push({
      type: "sprite",
      img: isBossStrike ? "assets/boss_strike_impact.png" : "assets/enemy_hit_impact.png",
      x: ix,
      y: iy,
      life: isBossStrike ? 0.36 : 0.24,
      max: isBossStrike ? 0.36 : 0.24,
      size: isBossStrike ? 88 : (kind === "elite" ? 54 : 42),
    });
    if (isBossStrike) battle.shake = Math.max(battle.shake, 0.22);
    battle.numbers.push({
      x: h.x + (Math.random() - 0.5) * 18,
      y: h.y - 42,
      text: `-${dmg}`,
      color: kind === "boss" ? "#ff5c4a" : kind === "elite" ? "#ffaa52" : "#ff8d8d",
      crit: false,
      life: 0.7,
    });
    sfx.enemyHit(kind);
  }

  // one enemy attack damages the Sorcerer only once, even when it has several projectiles
  let nextAttackGroup = 1;
  function spawnEnemyProjectile({ x, y, angle, speed, img, size, kind, isBoss = false, splitAt = 0, splitAngles = null, trailImg = null, group = null }) {
    battle.enemyAttacks.push({
      type: "projectile",
      x: clampX(x, 16),
      y: clampY(y, 16),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      angle,
      speed,
      img,
      trailImg: trailImg || img,
      size,
      kind,
      isBoss,
      splitAt,
      splitAngles,
      group: group ? group : { id: nextAttackGroup++, hit: false },
      traveled: 0,
      trailTimer: 0,
      alive: true,
    });
  }

  function spawnIceSpikeLine({ sx, sy, tx, ty, kind, wide = false }) {
    const dx = tx - sx, dy = ty - sy;
    const dist = Math.max(40, Math.hypot(dx, dy));
    const ux = dx / dist, uy = dy / dist;
    const px = -uy, py = ux;
    const steps = wide ? 5 : 4;
    battle.enemyAttacks.push({
      type: "iceLine",
      sx, sy, ux, uy, px, py,
      dist: Math.min(dist + 18, W * 0.75),
      steps,
      wide,
      kind,
      isBoss: false,
      stepIndex: 0,
      timer: 0,
      interval: 0.085,
      hitHero: false,
      alive: true,
    });
  }

  function launchNormalAttack(m) {
    const h = battle.hero;
    const dId = dungeon().id;
    m.attackStart = battle.time;
    const ang = Math.atan2(h.y - m.y, h.x - m.x);
    if (dId === "crypt") {
      spawnEnemyProjectile({
        x: m.x - 14, y: m.y, angle: ang, speed: 260,
        img: "assets/enemy_bone_shard.png", size: 36, kind: "normal",
      });
    } else if (dId === "frost") {
      spawnIceSpikeLine({ sx: m.x - 16, sy: m.y + 10, tx: h.x, ty: h.y + 8, kind: "normal", wide: false });
    } else {
      spawnEnemyProjectile({
        x: m.x - 14, y: m.y, angle: ang, speed: 300,
        img: "assets/enemy_storm_bolt.png", size: 38, kind: "normal",
      });
    }
  }

  function startEliteWarning(m) {
    const h = battle.hero;
    const tx = clampX(h.x, 48);
    const ty = clampY(h.y, 48);
    m.warningActive = true;
    battle.enemyWarnings.push({
      kind: "elite",
      dungeonId: dungeon().id,
      owner: m,
      isBoss: false,
      x: tx,
      y: ty,
      radius: 48,
      elapsed: 0,
      duration: 0.5,
    });
  }

  function launchEliteAttack(w) {
    const m = w.owner;
    if (m) {
      m.warningActive = false;
      m.attackStart = battle.time;
    }
    const sx = m ? m.x - 18 : clampX(w.x + 180);
    const sy = m ? m.y : w.y;
    const ang = Math.atan2(w.y - sy, w.x - sx);
    if (w.dungeonId === "crypt") {
      const spreadGroup = { id: nextAttackGroup++, hit: false };
      for (const off of [-0.22, 0, 0.22]) {
        spawnEnemyProjectile({
          x: sx, y: sy, angle: ang + off, speed: 270,
          img: "assets/enemy_bone_shard.png", size: 42, kind: "elite", group: spreadGroup,
        });
      }
    } else if (w.dungeonId === "frost") {
      spawnIceSpikeLine({ sx, sy: sy + 12, tx: w.x, ty: w.y + 10, kind: "elite", wide: true });
    } else {
      const dist = Math.hypot(w.x - sx, w.y - sy);
      spawnEnemyProjectile({
        x: sx, y: sy, angle: ang, speed: 295,
        img: "assets/enemy_storm_bolt.png", size: 46, kind: "elite",
        splitAt: Math.max(55, dist * 0.45),
        splitAngles: [-0.20, 0.20],
      });
    }
  }

  function startBossWarning(m) {
    const h = battle.hero;
    const attacks = ["strike", "rupture", "volley"];
    const idx = (m.bossAttackIndex || 0) % attacks.length;
    m.bossAttackIndex = idx + 1;
    const atk = attacks[idx];
    const tx = clampX(h.x, 68);
    const ty = clampY(h.y, 68);
    m.warningActive = true;
    if (atk === "strike") {
      m.windupUntil = battle.time + 0.6;
      battle.enemyWarnings.push({
        kind: "boss_strike",
        owner: m,
        isBoss: true,
        x: tx,
        y: ty,
        radius: 56,
        elapsed: 0,
        duration: 0.6,
      });
    } else if (atk === "rupture") {
      battle.enemyWarnings.push({
        kind: "boss_rupture",
        owner: m,
        isBoss: true,
        x: tx,
        y: ty,
        radius: 66,
        elapsed: 0,
        duration: 0.8,
      });
    } else {
      const baseAng = Math.atan2(ty - m.y, tx - m.x);
      battle.enemyWarnings.push({
        kind: "boss_volley",
        owner: m,
        isBoss: true,
        sx: clampX(m.x - 24, 30),
        sy: clampY(m.y, 30),
        x: tx,
        y: ty,
        angles: [baseAng - 0.24, baseAng, baseAng + 0.24],
        length: Math.min(440, Math.hypot(tx - m.x, ty - m.y) + 120),
        elapsed: 0,
        duration: 0.7,
      });
    }
  }

  function launchBossAttack(w) {
    const m = w.owner;
    if (!m || !m.alive) return;
    m.warningActive = false;
    m.windupUntil = 0;
    m.attackStart = battle.time;
    const h = battle.hero;
    if (w.kind === "boss_strike") {
      // Heavy melee hit with bright impact; misses if Sorcerer moved outside warned area
      battle.effects.push({
        type: "sprite",
        img: "assets/boss_strike_impact.png",
        x: w.x,
        y: w.y,
        life: 0.42,
        max: 0.42,
        size: 108,
      });
      if (Math.hypot(h.x - w.x, h.y - w.y) <= w.radius) {
        damageHero("boss", h.x, h.y, true);
      }
    } else if (w.kind === "boss_rupture") {
      // Spikes burst from marked circle; misses if Sorcerer is outside circle
      const offsets = [[0, 0], [-28, 12], [28, 10], [-14, -18], [16, -16]];
      for (const [ox, oy] of offsets) {
        battle.effects.push({
          type: "sprite",
          img: "assets/boss_rupture_spikes.png",
          x: clampX(w.x + ox, 24),
          y: clampY(w.y + oy, 24),
          life: 0.55,
          max: 0.55,
          size: ox === 0 ? 78 : 56,
        });
      }
      battle.shake = Math.max(battle.shake, 0.2);
      if (Math.hypot(h.x - w.x, h.y - w.y) <= w.radius) {
        damageHero("boss", h.x, h.y, false);
      }
    } else if (w.kind === "boss_volley") {
      const volleyGroup = { id: nextAttackGroup++, hit: false };
      for (const ang of w.angles) {
        spawnEnemyProjectile({
          x: w.sx, y: w.sy, angle: ang, speed: 320, group: volleyGroup,
          img: "assets/boss_volley_orb.png", size: 46, kind: "boss", isBoss: true,
        });
      }
    }
  }
  function toast(text, cls) {
    const el = document.createElement("div");
    el.className = "toast " + (cls || "");
    el.textContent = text;
    $("toasts").appendChild(el);
    setTimeout(() => el.remove(), 2700);
    while ($("toasts").children.length > 3) $("toasts").firstChild.remove();
  }

  function update(dt) {
    battle.time += dt;
    if (bannerTimer > 0) {
      bannerTimer -= dt;
      if (bannerTimer <= 0) $("banner").hidden = true;
    }
    if (combatBannerTimer > 0) {
      combatBannerTimer -= dt;
      if (combatBannerTimer <= 0 && $("combatBanner")) $("combatBanner").hidden = true;
    }
    battle.shake = Math.max(0, battle.shake - dt);
    battle.beams.forEach((b) => (b.life -= dt));
    battle.beams = battle.beams.filter((b) => b.life > 0);
    battle.corpses = battle.corpses.filter((c) => battle.time - c.start < c.duration);
    battle.effects.forEach((e) => (e.life -= dt));
    battle.effects = battle.effects.filter((e) => e.life > 0);
    battle.numbers.forEach((n) => { n.life -= dt; n.y -= 40 * dt; });
    battle.numbers = battle.numbers.filter((n) => n.life > 0);

    // loot flies to hero
    for (const d of battle.drops) {
      if (!d.flying) {
        d.grounded -= dt;
        if (d.grounded <= 0) d.flying = true;
        continue;
      }
      d.t = Math.min(1, d.t + dt * 1.8);
      const e = d.t * d.t;
      d.x = d.sx + (battle.hero.x - d.sx) * e;
      d.y = d.sy + (battle.hero.y - d.sy) * e - Math.sin(d.t * Math.PI) * 50;
      if (d.t >= 1) {
        d.done = true;
        collect(d);
      }
    }
    battle.drops = battle.drops.filter((d) => !d.done);

    const paused = battle.time < battle.pauseUntil || !$("chestModal").hidden || !$("offlineModal").hidden;
    if (paused) return;

    // spawning
    if (battle.phase === "waves" || battle.phase === "elite") {
      battle.spawnTimer -= dt;
      const alive = normalAlive();
      // While an elite is alive, normal monsters keep arriving, but never more than 3 at once.
      const eliteUp = battle.phase === "elite" && battle.monsters.some((m) => m.alive && m.kind === "elite");
      const limit = eliteUp ? MAX_NORMAL_WITH_ELITE : MAX_NORMAL_ALIVE;
      if (battle.spawnTimer <= 0 && alive < limit) {
        spawnGroup(limit);
        battle.spawnTimer = 1.6;
      }
    }
    for (const m of battle.monsters) {
      if (!m.alive && !m.deathRecorded) {
        m.deathRecorded = true;
        battle.corpses.push({ kind: m.kind, variant: m.variant || 0, x: m.x, y: m.y, dungeon: dungeon().id, start: battle.time, duration: 0.6 });
      }
    }
    battle.monsters = battle.monsters.filter((m) => m.alive);

    // hero health clamping & recovery (4% of max HP per second continuously during combat)
    const h = battle.hero;
    const maxHp = heroMaxHp();
    if (h.hp === undefined || isNaN(h.hp)) h.hp = maxHp;
    if (h.hp < maxHp) {
      h.hp = Math.min(maxHp, h.hp + maxHp * 0.04 * dt);
    }
    h.hp = Math.max(1, Math.min(maxHp, h.hp));

    // monsters move toward hero and perform visible dungeon/elite/boss attacks
    for (const m of battle.monsters) {
      const dx = h.x - m.x, dy = h.y - m.y;
      const dist = Math.hypot(dx, dy) || 1;
      const stop = m.kind === "boss" ? 120 : 70;
      const frozen = !!(m.freezeUntil && battle.time < m.freezeUntil);
      m.moving = dist > stop && !frozen && !m.warningActive;
      if (m.alive) {
        // Boss second phase below 50% health
        if (m.kind === "boss" && !m.enraged && m.hp / m.maxHp < 0.5) {
          m.enraged = true;
          showCombatBanner("Dungeon Warden enraged", "", 2.0, "boss-enrage");
          sfx.bossEnrage();
          if (m.nextAttack !== undefined && m.nextAttack > battle.time + 2.0) {
            m.nextAttack = battle.time + 2.0;
          }
        }
        if (m.nextAttack === undefined) {
          if (m.kind === "boss") m.nextAttack = battle.time + 1.4;
          else if (m.kind === "elite") m.nextAttack = battle.time + 1.2;
          else m.nextAttack = battle.time + 0.9 + Math.random() * 1.6;
        }
        // Frozen monsters cannot start an attack
        if (!frozen && !m.warningActive && battle.time >= m.nextAttack && battle.time >= battle.pauseUntil) {
          if (m.kind === "boss") {
            startBossWarning(m);
            m.nextAttack = battle.time + (m.enraged ? 2.0 : 3.0);
          } else if (m.kind === "elite") {
            startEliteWarning(m);
            m.nextAttack = battle.time + 2.4;
          } else {
            launchNormalAttack(m);
            m.nextAttack = battle.time + 1.6 + Math.random() * 1.0;
          }
        }
      }
      if (dist > stop && !m.warningActive) {
        const sp = frozen ? 0 : m.speed * (m.slowUntil && battle.time < m.slowUntil ? 0.5 : 1);
        m.x += (dx / dist) * sp * dt;
        m.y += (dy / dist) * sp * dt;
      }
      if (m.hit > 0 && !m.wasHit) m.hitStart = battle.time;
      m.wasHit = m.hit > 0;
      m.hit = Math.max(0, m.hit - dt);
      if (m.hitStart !== undefined && battle.time - m.hitStart < 0.3) m.hitAnim = true;
      else m.hitAnim = false;
    }

    // update active enemy warnings (elite 0.5s, boss 0.6/0.8/0.7s)
    const remainingWarnings = [];
    for (const w of battle.enemyWarnings) {
      if (w.owner && !w.owner.alive) {
        // Cancel warning if owner died before firing
        continue;
      }
      w.elapsed += dt;
      if (w.elapsed >= w.duration) {
        if (w.isBoss) launchBossAttack(w);
        else launchEliteAttack(w);
      } else {
        remainingWarnings.push(w);
      }
    }
    battle.enemyWarnings = remainingWarnings;

    // update active enemy projectiles and ice spike lines (continue even if monster dies)
    for (const a of battle.enemyAttacks) {
      if (!a.alive) continue;
      if (a.type === "projectile") {
        const step = a.speed * dt;
        a.x += a.vx * dt;
        a.y += a.vy * dt;
        a.traveled += step;
        a.trailTimer -= dt;
        if (a.trailTimer <= 0) {
          a.trailTimer = 0.045;
          battle.effects.push({
            type: "sprite",
            img: a.trailImg,
            x: a.x,
            y: a.y,
            life: 0.16,
            max: 0.16,
            size: a.size * 0.65,
            trail: true,
          });
        }
        if (a.splitAt > 0 && a.traveled >= a.splitAt && a.splitAngles) {
          a.alive = false;
          for (const off of a.splitAngles) {
            spawnEnemyProjectile({
              x: a.x, y: a.y, angle: a.angle + off, speed: a.speed * 1.05,
              img: a.img, size: Math.round(a.size * 0.82), kind: a.kind, isBoss: a.isBoss,
              group: a.group,
            });
          }
          continue;
        }
        if (Math.hypot(a.x - h.x, a.y - h.y) <= 28) {
          a.alive = false;
          if (!a.group.hit) {
            a.group.hit = true;
            damageHero(a.kind, h.x, h.y, false);
          }
          continue;
        }
        if (a.x < 10 || a.x > W - 10 || a.y < 10 || a.y > H - 10) {
          a.alive = false;
        }
      } else if (a.type === "iceLine") {
        a.timer -= dt;
        if (a.timer <= 0) {
          a.timer = a.interval;
          a.stepIndex++;
          const frac = a.stepIndex / a.steps;
          const cx = clampX(a.sx + a.ux * a.dist * frac, 22);
          const cy = clampY(a.sy + a.uy * a.dist * frac, 22);
          const offsets = a.wide ? [-18, 0, 18] : [0];
          for (const off of offsets) {
            const sx = clampX(cx + a.px * off, 20);
            const sy = clampY(cy + a.py * off, 20);
            battle.effects.push({
              type: "sprite",
              img: "assets/enemy_ice_spike.png",
              x: sx,
              y: sy,
              life: 0.42,
              max: 0.42,
              size: a.wide ? 48 : 38,
            });
            if (!a.hitHero && Math.hypot(sx - h.x, sy - h.y) <= (a.wide ? 42 : 34)) {
              a.hitHero = true;
              damageHero(a.kind, h.x, h.y, false);
            }
          }
          if (a.stepIndex >= a.steps) a.alive = false;
        }
      }
    }
    battle.enemyAttacks = battle.enemyAttacks.filter((a) => a.alive);
    // tick ability cooldowns
    for (const s of SPELLS) {
      if ((battle.cooldowns[s.id] || 0) > 0) {
        battle.cooldowns[s.id] = Math.max(0, battle.cooldowns[s.id] - dt);
      }
    }

    // active player movement via joystick or keyboard (WASD / Arrow keys)
    let mx = input.joyX, my = input.joyY;
    if (input.keys.has("KeyA") || input.keys.has("ArrowLeft")) mx -= 1;
    if (input.keys.has("KeyD") || input.keys.has("ArrowRight")) mx += 1;
    if (input.keys.has("KeyW") || input.keys.has("ArrowUp")) my -= 1;
    if (input.keys.has("KeyS") || input.keys.has("ArrowDown")) my += 1;
    const mag = Math.hypot(mx, my);
    if (mag > 0.05) {
      const clampedMag = Math.min(1, mag);
      const nx = mx / mag, ny = my / mag;
      const moveSpeed = 215;
      h.x += nx * clampedMag * moveSpeed * dt;
      h.y += ny * clampedMag * moveSpeed * dt;
      input.facingX = nx;
      input.facingY = ny;
    }
    const topPad = H > W ? 120 : 96;
    const botPad = H > W ? 135 : 105;
    h.x = Math.max(36, Math.min(W - 36, h.x));
    h.y = Math.max(topPad, Math.min(H - botPad, h.y));

    // falling meteors
    const activeMeteors = [];
    for (const met of battle.meteors) {
      met.elapsed += dt;
      const frac = Math.min(1, met.elapsed / met.duration);
      const cx = met.sx + (met.tx - met.sx) * frac;
      const cy = met.sy + (met.ty - met.sy) * frac;
      met.trailTimer -= dt;
      if (met.trailTimer <= 0) {
        met.trailTimer = 0.04;
        battle.effects.push({ type: "sprite", img: "assets/spell_fire.png", x: cx, y: cy, life: 0.24, max: 0.24, size: 36, trail: true });
      }
      if (met.elapsed >= met.duration) {
        battle.effects.push({ type: "meteorExplosion", x: met.tx, y: met.ty, life: 0.52, max: 0.52, r: met.spell.aoe });
        battle.shake = Math.max(battle.shake, 0.22);
        for (const m of battle.monsters) {
          if (m.alive && Math.hypot(m.x - met.tx, m.y - met.ty) <= met.spell.aoe) {
            damage(m, met.spell, 1);
          }
        }
        sfx.hit("meteor");
      } else {
        activeMeteors.push(met);
      }
    }
    battle.meteors = activeMeteors;

    // projectiles (homing fire bolts + linear piercing ice lance)
    for (const p of battle.projectiles) {
      if (p.linear) {
        p.life -= dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.trailTimer = (p.trailTimer || 0) - dt;
        if (p.trailTimer <= 0) {
          p.trailTimer = 0.03;
          const trailImg = p.spell.id === "ice_lance" ? "assets/spell_ice.png" : "assets/spell_fire.png";
          battle.effects.push({ type: "sprite", img: trailImg, x: p.x, y: p.y, life: 0.2, max: 0.2, size: 22, trail: true });
        }
        for (const m of battle.monsters) {
          if (!m.alive || p.hitSet.has(m)) continue;
          const hitRad = m.kind === "boss" ? 56 : m.kind === "elite" ? 42 : 34;
          if (Math.hypot(m.x - p.x, m.y - p.y) <= hitRad) {
            p.hitSet.add(m);
            damage(m, p.spell, p.factor || 1);
            if (p.spell.id === "ice_lance") {
              m.slowUntil = Math.max(m.slowUntil || 0, battle.time + 1.2);
              battle.effects.push({ type: "sprite", img: "assets/spell_ice.png", x: m.x, y: m.y, life: 0.25, max: 0.25, size: 46 });
            } else {
              battle.effects.push({ type: "sprite", img: p.spell.img, x: m.x, y: m.y, life: 0.3, max: 0.3, size: 68 });
              p.alive = false;
              break;
            }
          }
        }
        if (p.life <= 0 || p.x < -40 || p.x > W + 40 || p.y < -40 || p.y > H + 40) p.alive = false;
        continue;
      }
      if (!p.target.alive) {
        const nt = nearestMonster(p.x, p.y);
        if (!nt) { p.alive = false; continue; }
        p.target = nt;
      }
      const dx = p.target.x - p.x, dy = p.target.y - p.y;
      const dist = Math.hypot(dx, dy);
      const step = p.speed * dt;
      if (p.spell.id === "fire") {
        p.trailTimer = (p.trailTimer || 0) - dt;
        if (p.trailTimer <= 0) {
          p.trailTimer = 0.025;
          battle.effects.push({ type: "sprite", img: "assets/spell_fire.png", x: p.x, y: p.y, life: 0.22, max: 0.22, size: p.factor ? 24 : 30, trail: true });
        }
      }
      if (dist <= step + 12) {
        p.alive = false;
        battle.effects.push({ type: "sprite", img: p.spell.img, x: p.target.x, y: p.target.y, life: 0.35, max: 0.35, size: p.spell.id === "fire" ? 80 : 68 });
        if (p.spell.id === "fire") battle.effects.push({ type: "fireBurst", x: p.target.x, y: p.target.y, life: 0.35, max: 0.35 });
        damage(p.target, p.spell, p.factor || 1);
        sfx.hit(p.spell.id);
      } else {
        p.x += (dx / dist) * step;
        p.y += (dy / dist) * step;
      }
    }
    battle.projectiles = battle.projectiles.filter((p) => p.alive);

    if (battle.phase === "chest" && battle.chest && $("chestModal").hidden && battle.chest.waiting) {
      // waiting for player to open; auto-open after a while so idle play continues
      battle.chest.waiting -= dt;
    }
  }

  const STORM_BOLT_VARIANTS = ["assets/fx_storm_bolt_tall_1.png", "assets/fx_storm_bolt_tall_2.png", "assets/fx_storm_bolt_tall_3.png", "assets/fx_storm_bolt_tall_4.png"];
  // horizontal centre of each tall bolt's bright core at its bottom end, as a fraction of sprite width
  const STORM_BOLT_CORE_X = [0.5, 0.5, 0.5, 0.5];
  // canvas-space y just below the top HUD controls (level, dungeon status, resources, panel buttons)
  function stormBoltTopY() {
    const hud = document.querySelector(".hud-top");
    if (!hud) return 0;
    let bottom = 0;
    hud.querySelectorAll("button, .levelbox, .dungeon-box, .stat-pill").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) bottom = Math.max(bottom, r.bottom);
    });
    const cr = canvas.getBoundingClientRect();
    if (!cr.height) return 0;
    return Math.max(0, (bottom - cr.top) * (H / cr.height) + 4);
  }

  // Storm Call bolts and their ground flashes are drawn before the monsters,
  // so struck monsters stay visible even where several bolts land close together.
  function drawStormBolt(e) {
    const a = e.life / e.max;
      // four different generated tall pixel-art bolts; neighbouring strikes use different drawings (no mirroring)
      const boltImg = loadImage(STORM_BOLT_VARIANTS[(e.variant || 0) % STORM_BOLT_VARIANTS.length]);
      const groundImg = loadImage("assets/fx_storm_ground.png");
      // jagged, branching vertical bolt, partly transparent so monsters underneath stay visible;
      // runs from just below the top controls down to the struck monster
      const topY = stormBoltTopY();
      const boltBottom = e.y + 8;
      const boltH = Math.max(40, boltBottom - topY);
      const boltTop = boltBottom - boltH;
      if (boltImg.complete && boltImg.naturalWidth) {
        // uniform scale keeps the generated bolt's proportions, so branches are not stretched into strands
        const boltW = Math.min(50, Math.max(38, Math.round(boltH * (boltImg.naturalWidth / boltImg.naturalHeight))));
        ctx.save();
        ctx.imageSmoothingEnabled = false;
        ctx.globalAlpha = a > 0.15 ? 1 : a / 0.15;
        const coreX = STORM_BOLT_CORE_X[(e.variant || 0) % STORM_BOLT_CORE_X.length];
        ctx.drawImage(boltImg, e.x - boltW * coreX, boltTop, boltW, boltH);
        ctx.restore();
      }
      if (groundImg.complete && groundImg.naturalWidth) {
        const gSize = 116 * (1.15 - a * 0.3);
        drawImage("assets/fx_storm_ground.png", e.x, e.y + 6, 112, 80, 0.85 * Math.min(1, a * 1.5));
      }
        }

  // ---------- drawing ----------
  function drawImage(src, x, y, w, h, alpha = 1) {
    const img = loadImage(src);
    if (!img.complete || !img.naturalWidth) return;
    ctx.globalAlpha = alpha;
    ctx.drawImage(img, Math.round(x - w / 2), Math.round(y - h / 2), Math.round(w), Math.round(h));
    ctx.globalAlpha = 1;
  }
  // Monster name text ("Elite", "Dungeon Warden") is skipped when it would overlap an ability button or ability label.
  // Monster sprites are never hidden; only the name text is left undrawn for that frame.
  function monsterNameHitsAbilityControls(text, x, y, fontPx) {
    const cr = canvas.getBoundingClientRect();
    if (!cr.width || !cr.height) return false;
    const sx = canvas.width / cr.width, sy = canvas.height / cr.height;
    const w = ctx.measureText(text).width;
    const l = x - w / 2 - 2, r = x + w / 2 + 2, t = y - fontPx - 2, b = y + fontPx * 0.35 + 2;
    const els = document.querySelectorAll("#abilityBar .ability-btn, #abilityBar .ab-label");
    for (const el of els) {
      const q = el.getBoundingClientRect();
      if (!q.width || !q.height) continue;
      const ql = (q.left - cr.left) * sx - 3, qr = (q.right - cr.left) * sx + 3;
      const qt = (q.top - cr.top) * sy - 3, qb = (q.bottom - cr.top) * sy + 3;
      if (l < qr && r > ql && t < qb && b > qt) return true;
    }
    return false;
  }

  function draw() {
    const d = dungeon();
    ctx.save();
    ctx.imageSmoothingEnabled = false;
    if (battle.shake > 0) ctx.translate((Math.random() - 0.5) * 8, (Math.random() - 0.5) * 8);
    const bg = loadImage(d.bg);
    if (bg.complete && bg.naturalWidth) {
      const iw = bg.naturalWidth, ih = bg.naturalHeight;
      if (true) {
        // Integer 2x pixel-art tiling for all dungeons (36x36->72, 48x48->96, 80x80->160)
        const tw = iw * 2, th = ih * 2;
        const ox = Math.round((W - tw) / 2) % tw;
        const oy = Math.round((H - th) / 2) % th;
        const startX = ox > 0 ? ox - tw : ox;
        const startY = oy > 0 ? oy - th : oy;
        for (let y = startY; y < H; y += th) {
          for (let x = startX; x < W; x += tw) {
            ctx.drawImage(bg, x, y, tw, th);
          }
        }
      } else {
        const sc = Math.max(W / iw, H / ih);
        const dw = iw * sc, dh = ih * sc;
        ctx.drawImage(bg, (W - dw) / 2, (H - dh) / 2, dw, dh);
      }
    } else {
      ctx.fillStyle = d.tint;
      ctx.fillRect(0, 0, W, H);
    }
    const grad = ctx.createRadialGradient(W / 2, H / 2, 80, W / 2, H / 2, Math.max(W, H) * 0.72);
    grad.addColorStop(0, "rgba(0,0,0,0)");
    grad.addColorStop(1, "rgba(0,0,0,0.38)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // Dungeon environmental pixel-art details (pillars, animated lights/conduits along sides, scattered floor props)
    {
      const propFrame = Math.floor(battle.time * 6) % 3;
      const propSet = d.id === "frost"
        ? { pillar: "assets/prop_frost_pillar.png", light: "assets/prop_frost_brazier_" + propFrame + ".png", floor: "assets/prop_frost_crystals.png" }
        : d.id === "storm"
          ? { pillar: "assets/prop_storm_pillar.png", light: "assets/prop_storm_conduit_" + propFrame + ".png", floor: "assets/prop_storm_runes.png" }
          : { pillar: "assets/prop_crypt_pillar.png", light: "assets/prop_crypt_torch_" + propFrame + ".png", floor: "assets/prop_crypt_bones.png" };
      if (W >= 700) {
        const floorPts = [
          [W * 0.22, H * 0.28], [W * 0.44, H * 0.22], [W * 0.76, H * 0.34],
          [W * 0.28, H * 0.72], [W * 0.58, H * 0.80], [W * 0.74, H * 0.64],
        ];
        for (const [bx, by] of floorPts) drawImage(propSet.floor, bx, by, 48, 36);
        const sideYs = [Math.round(H * 0.26), Math.round(H * 0.49), Math.round(H * 0.71)];
        for (const sy of sideYs) {
          drawImage(propSet.pillar, 92, sy, 64, 88);
          drawImage(propSet.pillar, W - 92, sy, 64, 88);
        }
        const lightYs = [Math.round(H * 0.20), Math.round(H * 0.41), Math.round(H * 0.62)];
        for (const ty of lightYs) {
          drawImage(propSet.light, 34, ty, 48, 72);
          drawImage(propSet.light, W - 34, ty, 48, 72);
        }
      } else {
        const floorPts = [
          [W * 0.20, H * 0.17], [W * 0.76, H * 0.19],
          [W * 0.30, H * 0.68], [W * 0.66, H * 0.72],
        ];
        for (const [bx, by] of floorPts) drawImage(propSet.floor, bx, by, 48, 36);
        const pYs = [Math.round(H * 0.26), Math.round(H * 0.57)];
        for (const py of pYs) {
          drawImage(propSet.pillar, 30, py, 64, 88);
          drawImage(propSet.pillar, W - 30, py, 64, 88);
        }
        const tYs = [Math.round(H * 0.38), Math.round(H * 0.66)];
        for (const ty of tYs) {
          drawImage(propSet.light, 24, ty, 48, 72);
          drawImage(propSet.light, W - 24, ty, 48, 72);
        }
      }
    }

    // beams
    for (const b of battle.beams) {
      drawImage("assets/legendary_beam.png", b.x, b.y - 90, 154, 260, Math.min(1, b.life / 0.6));
    }

    // chest
    if (battle.chest) drawImage(battle.chest.opened ? "assets/chest_open.png" : "assets/chest_closed.png", battle.chest.x, battle.chest.y, 92, 92);

    // ground warning marks (generated pixel-art assets)
    for (const w of battle.enemyWarnings) {
      const p = Math.min(1, w.elapsed / w.duration);
      const pulse = 0.72 + Math.sin(battle.time * 22) * 0.22;
      if (w.kind === "elite") {
        const sz = w.radius * 2 * (0.9 + p * 0.15);
        drawImage("assets/warn_elite_ground.png", w.x, w.y, sz, sz * 0.72, pulse);
      } else if (w.kind === "boss_rupture" || w.kind === "boss_strike") {
        const sz = w.radius * 2 * (0.92 + p * 0.12);
        drawImage("assets/warn_boss_circle.png", w.x, w.y, sz, sz * 0.76, Math.min(1, pulse + 0.12));
      } else if (w.kind === "boss_volley") {
        const lineImg = loadImage("assets/warn_boss_line.png");
        if (lineImg.complete && lineImg.naturalWidth) {
          for (const ang of w.angles) {
            // Clamp endpoint inside combat area so lines stay visible at phone width
            let len = w.length;
            const cos = Math.cos(ang), sin = Math.sin(ang);
            if (cos < -0.001) len = Math.min(len, (w.sx - 24) / -cos);
            if (cos > 0.001) len = Math.min(len, (W - 24 - w.sx) / cos);
            if (sin < -0.001) len = Math.min(len, (w.sy - 24) / -sin);
            if (sin > 0.001) len = Math.min(len, (H - 24 - w.sy) / sin);
            len = Math.max(48, len);
            ctx.save();
            ctx.translate(w.sx, w.sy);
            // warn_boss_line points left (PI), so rotate by ang - Math.PI
            ctx.rotate(ang - Math.PI);
            ctx.globalAlpha = Math.min(1, pulse + 0.1);
            ctx.drawImage(lineImg, -len, -18, len, 36);
            ctx.restore();
          }
        }
      }
    }

    for (const e of battle.effects) if (e.type === "stormBolt") drawStormBolt(e);

    // monsters
    const sorted = [...battle.monsters].sort((a, b) => a.y - b.y);
    for (const m of sorted) {
      const bob = Math.sin(battle.time * 6 + m.wobble) * 3;
      let size = 72;
      let src = (m.kind === "normal" && m.variant === 1) ? ("assets/monster_" + d.id + "_b.png") : d.monster;
      if (m.kind === "elite") { size = 96; src = d.elite; }
      if (m.kind === "boss") { size = 160; src = "assets/boss.png"; }
      const animName = m.kind === "boss"
        ? "boss"
        : (m.kind === "normal" && m.variant === 1)
          ? ("monster_" + d.id + "_b")
          : `${m.kind === "elite" ? "elite" : "monster"}_${d.id}`;
      let act = "idle";
      let frame = pingPong(5, battle.time + m.wobble, 7);
      if (m.moving) {
        act = "move";
        frame = pingPong(5, battle.time + m.wobble, 9);
      }
      if (m.kind === "boss" && m.windupUntil && battle.time < m.windupUntil) {
        act = "attack";
        frame = 1; // weapon raised during 0.6s Warden Strike warning
      }
      if (m.attackStart !== undefined && battle.time - m.attackStart < 0.5) {
        act = "attack";
        frame = oneShot(5, battle.time - m.attackStart, 0.5);
      }
      if (m.hitAnim && m.hitStart !== undefined) {
        act = "hit";
        frame = oneShot(5, battle.time - m.hitStart, 0.3);
      }
      if (m.kind === "elite") {
        // Exact integer 2x pixel-art elite ring (56x56 -> 112x112)
        drawImage("assets/elite_outline.png", m.x, m.y, 112, 112, 1);
      } else if (m.kind === "boss" && m.enraged) {
        const gsz = size * (1.22 + Math.sin(battle.time * 8) * 0.05);
        drawImage("assets/boss_enrage_glow.png", m.x, m.y, gsz, gsz, 0.92);
      }
      drawFrame(animPath(animName, act, frame), src, m.x, m.y, size, size);
      if (m.freezeUntil && battle.time < m.freezeUntil) {
        drawImage("assets/spell_ice.png", m.x, m.y, size * 0.9, size * 0.9, 0.45);
      }
      if (m.kind !== "normal" || m.hp < m.maxHp) {
        const bw = size * 0.8;
        ctx.fillStyle = "rgba(0,0,0,.6)";
        ctx.fillRect(m.x - bw / 2, m.y - size / 2 - 10, bw, 6);
        ctx.fillStyle = m.kind === "boss" ? "#ff5a3a" : m.kind === "elite" ? "#ffc83a" : "#e05050";
        ctx.fillRect(m.x - bw / 2, m.y - size / 2 - 10, bw * Math.max(0, m.hp / m.maxHp), 6);
      }
      if (m.kind === "boss") {
        ctx.fillStyle = "#ffb08a";
        ctx.font = "bold 14px system-ui";
        ctx.textAlign = "center";
        if (!monsterNameHitsAbilityControls("Dungeon Warden", m.x, m.y - size / 2 - 16, 14)) ctx.fillText("Dungeon Warden", m.x, m.y - size / 2 - 16);
      } else if (m.kind === "elite") {
        ctx.fillStyle = "#ffd34a";
        ctx.font = "bold 12px system-ui";
        ctx.textAlign = "center";
        if (!monsterNameHitsAbilityControls("Elite", m.x, m.y - size / 2 - 14, 12)) ctx.fillText("Elite", m.x, m.y - size / 2 - 14);
      }
    }

    // defeated enemies play their death frames
    for (const c of battle.corpses) {
      const name = c.kind === "boss" ? "boss" : (c.kind === "normal" && c.variant === 1) ? ("monster_" + c.dungeon + "_b") : `${c.kind === "elite" ? "elite" : "monster"}_${c.dungeon}`;
      const size = c.kind === "boss" ? 160 : c.kind === "elite" ? 96 : (c.dungeon === "crypt" ? 72 : 66);
      const frame = oneShot(c.kind === "boss" ? 8 : 5, battle.time - c.start, c.duration);
      const fade = battle.time - c.start > c.duration * 0.8 ? Math.max(0, (c.duration - (battle.time - c.start)) / (c.duration * 0.2)) : 1;
      drawFrame(animPath(name, "death", frame), null, c.x, c.y, size, size, fade);
    }

    // under-hero ground effects (e.g. Frost Nova ring around Sorcerer) so equipped gear stays clear
    for (const e of battle.effects) {
      if (!e.underHero) continue;
      const a = e.life / e.max;
      if (e.type === "iceRing") {
        const radius = e.r * (1 - a * 0.72);
        const alpha = a > 0.18 ? 1 : a / 0.18;
        ctx.save();
        ctx.globalAlpha = alpha;
        const ringDots = 40;
        for (let i = 0; i < ringDots; i++) {
          const ang = (i / ringDots) * Math.PI * 2;
          const px = Math.round((e.x + Math.cos(ang) * radius) / 2) * 2;
          const py = Math.round((e.y + Math.sin(ang) * radius * 0.72) / 2) * 2;
          ctx.fillStyle = "#110e18";
          ctx.fillRect(px - 4, py - 4, 8, 8);
          ctx.fillStyle = i % 2 === 0 ? "#c8f4ff" : "#56c8f5";
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
        ctx.restore();
        const count = e.freeze ? 16 : 12;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const size = e.freeze ? 40 : 36;
          drawImage("assets/fx_frost_crystal.png", e.x + Math.cos(ang) * radius, e.y + Math.sin(ang) * radius * 0.72, size, size, alpha);
        }
      }
    }

    // meteor target ground rings
    for (const met of battle.meteors) {
      const frac = Math.min(1, met.elapsed / met.duration);
      drawImage("assets/warn_boss_circle.png", met.tx, met.ty, met.spell.aoe * 1.85, met.spell.aoe * 1.35, 0.35 + frac * 0.45);
    }

    // hero
    const h = battle.hero;
    const moved = h.lastX !== undefined && Math.hypot(h.x - h.lastX, h.y - h.lastY) > 0.05;
    if (moved) h.lastMove = battle.time;
    h.lastX = h.x;
    h.lastY = h.y;
    const moving = h.lastMove !== undefined && battle.time - h.lastMove < 0.15;
    let heroAct = "idle";
    let heroFrame = pingPong(6, battle.time, 6);
    let heroSrc;
    if (moving) {
      heroAct = "walk";
      heroFrame = pingPong(6, battle.time, 10);
    }
    if (battle.time < h.castUntil && h.castStart !== undefined) {
      heroAct = "cast";
      heroFrame = oneShot(6, battle.time - h.castStart, 0.48);
    }
    if (h.hurtUntil !== undefined && battle.time < h.hurtUntil && h.hurtStart !== undefined) {
      heroAct = "hit";
      heroFrame = oneShot(6, battle.time - h.hurtStart, 0.42);
    }
    heroSrc = heroAct === "cast" && h.castSpell
      ? `assets/anim/spells/sorcerer_cast_${h.castSpell}_${heroFrame}.png`
      : animPath("sorcerer", heroAct, heroFrame);
    const fallbackHero = heroAct === "cast" ? "assets/sorcerer_cast.png" : heroAct === "walk" ? "assets/sorcerer_walk.png" : "assets/sorcerer_idle.png";
    // Crisp pixel-art ground shadow under Sorcerer (replaces soft translucent blue aura)
    ctx.fillStyle = "#110e18";
    ctx.globalAlpha = 0.42;
    ctx.fillRect(Math.round(h.x - 16), Math.round(h.y + 34), 32, 6);
    ctx.fillRect(Math.round(h.x - 12), Math.round(h.y + 32), 24, 10);
    ctx.globalAlpha = 1;
    const heroSize = 92;
    // hide the Sorcerer's built-in robe and staff where equipped designs replace them,
    // so each robe keeps its own silhouette and each staff shows its full shaft
    const baseImg = loadImage(heroSrc);
    const baseReady = baseImg.complete && baseImg.naturalWidth;
    const eraseSlots = [];
    for (const slot of ["robe", "sword", "helm"]) {
      const item = state.equipped[slot];
      if (!item || !item.rarity) continue;
      const layer = loadImage(gearLayerSrc(slot, item, heroAct, heroFrame));
      const mask = loadImage(`assets/anim/gear/erase/${slot}_${heroAct}_${heroFrame}.png`);
      if (layer.complete && layer.naturalWidth && mask.complete && mask.naturalWidth) eraseSlots.push(mask);
    }
    if (baseReady && eraseSlots.length) {
      heroCanvas.width = 46;
      heroCanvas.height = 46;
      heroCtx.imageSmoothingEnabled = false;
      heroCtx.clearRect(0, 0, 46, 46);
      heroCtx.drawImage(baseImg, 0, 0, 46, 46);
      heroCtx.globalCompositeOperation = "destination-out";
      for (const mask of eraseSlots) heroCtx.drawImage(mask, 0, 0, 46, 46);
      heroCtx.globalCompositeOperation = "source-over";
      ctx.drawImage(heroCanvas, h.x - heroSize / 2, h.y - heroSize / 2, heroSize, heroSize);
    } else {
      drawFrame(heroSrc, fallbackHero, h.x, h.y, heroSize, heroSize);
    }
    // equipped gear layers follow the current animation frame
    for (const slot of ["robe", "sword", "gloves", "helm"]) {
      const item = state.equipped[slot];
      if (!item || !item.rarity) continue;
      const gearSrc = gearLayerSrc(slot, item, heroAct, heroFrame);
      const gi = loadImage(gearSrc);
      if (gi.complete && gi.naturalWidth) ctx.drawImage(gi, h.x - heroSize / 2, h.y - heroSize / 2, heroSize, heroSize);
    }
    // brief hit flash when an enemy attack lands (never hides equipped gear)
    if (h.hitFlashUntil && battle.time < h.hitFlashUntil) {
      const fa = (h.hitFlashUntil - battle.time) / 0.14;
      drawImage("assets/enemy_hit_impact.png", h.x, h.y - 4, 48, 48, fa * 0.65);
    }
    // Sorcerer health bar: green, above the Sorcerer, always visible during combat
    {
      const maxHp = heroMaxHp();
      const ratio = Math.max(0, Math.min(1, (h.hp ?? maxHp) / maxHp));
      const bw = 68, bh = 7;
      const bx = Math.max(8, Math.min(W - bw - 8, h.x - bw / 2));
      const by = Math.max(8, h.y - heroSize / 2 - 12);
      ctx.fillStyle = "rgba(0,0,0,0.75)";
      ctx.fillRect(bx - 1, by - 1, bw + 2, bh + 2);
      ctx.fillStyle = "#1a3b22";
      ctx.fillRect(bx, by, bw, bh);
      ctx.fillStyle = "#42e068";
      ctx.fillRect(bx, by, Math.max(2, bw * ratio), bh);
      ctx.fillStyle = "#8dffaa";
      ctx.fillRect(bx, by, Math.max(2, bw * ratio), 2);
    }

    // enemy projectiles (rotated along travel vector; sprites face left by default)
    for (const a of battle.enemyAttacks) {
      if (a.type !== "projectile") continue;
      const img = loadImage(a.img);
      if (!img.complete || !img.naturalWidth) continue;
      ctx.save();
      ctx.translate(a.x, a.y);
      ctx.rotate(a.angle - Math.PI);
      ctx.drawImage(img, -a.size / 2, -a.size / 2, a.size, a.size);
      ctx.restore();
    }

    // projectiles
    for (const p of battle.projectiles) {
      if (p.spell.id === "ice_lance") {
        const img = loadImage(p.spell.img);
        if (img.complete && img.naturalWidth) {
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.angle || 0);
          ctx.drawImage(img, -44, -22, 88, 44);
          ctx.restore();
        }
      } else {
        drawImage(p.spell.img, p.x, p.y, 46, 46);
      }
    }

    // falling meteors
    for (const met of battle.meteors) {
      const frac = Math.min(1, met.elapsed / met.duration);
      const cx = met.sx + (met.tx - met.sx) * frac;
      const cy = met.sy + (met.ty - met.sy) * frac;
      drawImage("assets/spell_meteor.png", cx, cy, 96, 96, 0.98);
    }

    // effects
    for (const e of battle.effects) {
      if (e.underHero) continue;
      const a = e.life / e.max;
      if (e.type === "chainLightning") {
        const segImg = loadImage("assets/fx_chain_lightning.png");
        for (let i = 1; i < e.points.length; i++) {
          const prev = e.points[i - 1], pt = e.points[i];
          const dx = pt.x - prev.x, dy = pt.y - prev.y;
          const dist = Math.max(24, Math.hypot(dx, dy));
          const ang = Math.atan2(dy, dx);
          if (segImg.complete && segImg.naturalWidth) {
            ctx.save();
            ctx.translate((prev.x + pt.x) / 2, (prev.y + pt.y) / 2);
            ctx.rotate(ang);
            ctx.imageSmoothingEnabled = false;
            ctx.globalAlpha = a > 0.15 ? 1 : a / 0.15;
            ctx.drawImage(segImg, -dist / 2, -14, dist, 28);
            ctx.restore();
          }
        }
        continue;
      } else if (e.type === "stormBolt") {
        // drawn earlier, behind the monsters (see drawStormBolt)
        continue;
      } else if (e.type === "meteorExplosion") {
        const sz = Math.round((e.r * 1.65 * (1.12 - a * 0.24)) / 2) * 2;
        drawImage("assets/fx_meteor_explosion.png", e.x, e.y, sz, sz, a > 0.18 ? 1 : a / 0.18);
        continue;
      }
      if (e.type === "lightning") {
        ctx.globalAlpha = Math.min(1, a * 1.4);
        for (let i = 1; i < e.points.length; i++) {
          const prev = e.points[i - 1], pt = e.points[i];
          const steps = 12;
          for (let s = 0; s <= steps; s++) {
            const t = s / steps;
            const px = Math.round((prev.x + (pt.x - prev.x) * t) / 2) * 2;
            const py = Math.round((prev.y + (pt.y - prev.y) * t) / 2) * 2;
            ctx.fillStyle = "#110e18";
            ctx.fillRect(px - 4, py - 4, 8, 8);
            ctx.fillStyle = "#e8d4ff";
            ctx.fillRect(px - 2, py - 2, 4, 4);
          }
        }
        ctx.globalAlpha = 1;
      } else if (e.type === "nova") {
        const rad = e.r * (1.1 - a * 0.6);
        const dots = 28;
        ctx.globalAlpha = Math.min(1, a * 1.5);
        for (let i = 0; i < dots; i++) {
          const ang = (i / dots) * Math.PI * 2;
          const px = Math.round((e.x + Math.cos(ang) * rad) / 2) * 2;
          const py = Math.round((e.y + Math.sin(ang) * rad * 0.72) / 2) * 2;
          ctx.fillStyle = "#110e18";
          ctx.fillRect(px - 4, py - 4, 8, 8);
          ctx.fillStyle = "#56c8f5";
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
      } else if (e.type === "chainHit") {
        ctx.imageSmoothingEnabled = false;
        const sz = (e.size || 36) * (1.08 - a * 0.1);
        drawImage("assets/fx_chain_hit.png", e.x, e.y, sz, sz, a > 0.15 ? 1 : a / 0.15);
      } else if (e.type === "hit") {
        drawImage("assets/hit_spark.png", e.x, e.y, 48, 48, Math.min(1, a * 1.5));
      } else if (e.type === "death") {
        ctx.globalAlpha = Math.min(1, a * 1.4);
        for (let i = 0; i < 8; i++) {
          const ang = i * 0.785;
          const r = (1 - a) * 36;
          const px = Math.round((e.x + Math.cos(ang) * r) / 2) * 2;
          const py = Math.round((e.y + Math.sin(ang) * r) / 2) * 2;
          ctx.fillStyle = "#110e18";
          ctx.fillRect(px - 4, py - 4, 8, 8);
          ctx.fillStyle = e.color;
          ctx.fillRect(px - 2, py - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
      } else if (e.type === "sprite") {
        const scale = e.trail ? 0.55 + a * 0.45 : 1.3 - a * 0.3;
        drawImage(e.img, e.x, e.y, e.size * scale, e.size * scale, a * (e.trail ? 0.75 : 1));
      } else if (e.type === "iceRing") {
        const radius = e.r * (1 - a * 0.85);
        const count = e.freeze ? 18 : 12;
        for (let i = 0; i < count; i++) {
          const ang = (i / count) * Math.PI * 2;
          const size = (e.freeze ? 30 : 24) * (0.6 + (1 - a) * 0.4);
          drawImage("assets/spell_ice.png", e.x + Math.cos(ang) * radius, e.y + Math.sin(ang) * radius * 0.7, size, size, Math.min(1, a * 1.4));
        }
      } else if (e.type === "fireBurst") {
        for (let i = 0; i < 8; i++) {
          const ang = i * Math.PI / 4;
          const r = (1 - a) * 34;
          drawImage("assets/spell_fire.png", e.x + Math.cos(ang) * r, e.y + Math.sin(ang) * r, 26 * a + 10, 26 * a + 10, a);
        }
      }
    }

    // drops
    for (const dr of battle.drops) {
      if (dr.material) {
        ctx.fillStyle = "#9fe7ff";
        ctx.beginPath(); ctx.arc(dr.x, dr.y, 5, 0, Math.PI * 2); ctx.fill();
        continue;
      }
      const r = rarityInfo(dr.item.rarity);
      const glowSize = { common: 16, magic: 20, rare: 27, legendary: 34 }[dr.item.rarity] || 18;
      const glowAlpha = { common: 0.18, magic: 0.28, rare: 0.45, legendary: 0.6 }[dr.item.rarity] || 0.25;
      const pulse = 1 + Math.sin(battle.time * 6) * 0.08;
      const glow = ctx.createRadialGradient(dr.x, dr.y, 2, dr.x, dr.y, glowSize * pulse);
      glow.addColorStop(0, r.color);
      glow.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = glow;
      ctx.globalAlpha = glowAlpha;
      ctx.beginPath(); ctx.arc(dr.x, dr.y, glowSize * pulse, 0, Math.PI * 2); ctx.fill();
      ctx.globalAlpha = 1;
      drawImage(itemIconSrc(dr.item), dr.x, dr.y, 42, 42);
      if (!dr.flying) {
        ctx.fillStyle = r.color;
        ctx.font = "bold 11px system-ui";
        ctx.textAlign = "center";
        ctx.fillText(dr.item.name, dr.x, dr.y - 24);
      }
    }

    // damage numbers
    ctx.textAlign = "center";
    for (const n of battle.numbers) {
      ctx.globalAlpha = Math.min(1, n.life / 0.4);
      ctx.font = n.crit ? "bold 24px system-ui" : "bold 17px system-ui";
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(0,0,0,.8)";
      ctx.strokeText(n.crit ? n.text + "!" : n.text, n.x, n.y);
      ctx.fillStyle = n.color;
      ctx.fillText(n.crit ? n.text + "!" : n.text, n.x, n.y);
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }

  // ---------- UI ----------
  function statText(item) {
    const up = 1 + (item.upgrade || 0) * 0.10;
    const m = (k) => (item.main === k ? up : 1);
    const parts = [];
    if (item.stats.damage) parts.push(`+${Math.round(item.stats.damage * m("damage"))} spell damage`);
    if (item.stats.health) parts.push(`+${Math.round(item.stats.health * m("health"))} health`);
    if (item.stats.crit) parts.push(`+${Math.round(item.stats.crit * m("crit"))}% critical chance`);
    if (item.stats.speed) parts.push(`+${Math.round(item.stats.speed * m("speed"))}% attack speed`);
    if (item.stats.critDmg) parts.push(`+${Math.round(item.stats.critDmg * m("critDmg"))}% critical damage`);
    if (item.effect) parts.push(item.effect.text);
    return parts.join(", ");
  }
  function upgradeCost(item) { return 5 * ((item.upgrade || 0) + 1); }

  function itemCard(item, equipped) {
    const el = document.createElement("div");
    const up = !equipped && isUpgrade(item);
    el.className = `item ${item.rarity}${up ? " upgrade" : ""}`;
    const r = rarityInfo(item.rarity);
    el.innerHTML = `
      ${up ? '<span class="arrow" title="Upgrade">▲</span>' : ""}
      <img src="${itemIconSrc(item)}" alt="" />
      <span class="iname" style="color:${r.color}">${item.name}${item.upgrade ? " +" + item.upgrade : ""}</span>
      <span class="istat">${r.name} · ${statText(item)}</span>
      <span class="ipower">Power ${item.power ?? itemPower(item)}</span>
      ${item.effect ? `<span class="ieffect">${item.effect.text}</span>` : ""}
      <div class="actions"></div>`;
    if (item.effect) el.title = item.effect.text;
    const actions = el.querySelector(".actions");
    if (!equipped) {
      const eq = document.createElement("button");
      eq.className = "equip";
      eq.textContent = "Equip";
      eq.addEventListener("click", () => equip(item.id));
      actions.appendChild(eq);
      const sv = document.createElement("button");
      sv.textContent = `Salvage +${r.salvage}`;
      sv.addEventListener("click", () => salvage(item.id));
      actions.appendChild(sv);
      if (up) el.addEventListener("dblclick", () => equip(item.id));
    }
    const cost = upgradeCost(item);
    const ub = document.createElement("button");
    ub.classList.add("cost-btn");
    ub.textContent = `Upgrade: ${cost} materials`;
    ub.disabled = state.materials < cost || (item.upgrade || 0) >= 10;
    ub.addEventListener("click", () => upgradeItem(item, equipped));
    actions.appendChild(ub);
    return el;
  }

  function renderInventory() {
    const eq = $("equipped");
    eq.innerHTML = "";
    for (const slot of SLOTS) {
      const it = state.equipped[slot.id];
      if (it) eq.appendChild(itemCard(it, true));
      else {
        const e = document.createElement("div");
        e.className = "empty";
        e.textContent = `${slot.name}: empty`;
        eq.appendChild(e);
      }
    }
    const inv = $("inventory");
    inv.innerHTML = "";
    if (!state.inventory.length) {
      const e = document.createElement("div");
      e.className = "empty";
      e.textContent = "Loot drops here as monsters fall.";
      inv.appendChild(e);
    }
    const sorted = [...state.inventory].sort((a, b) => (isUpgrade(b) - isUpgrade(a)) || (b.power - a.power));
    sorted.forEach((it) => inv.appendChild(itemCard(it, false)));
    $("invCount").textContent = `(${state.inventory.length}/40)`;
    renderTop();
  }
  function renderTop() {
    $("power").textContent = heroPower().toLocaleString();
    $("gold").textContent = Math.floor(state.gold).toLocaleString();
    $("materials").textContent = state.materials.toLocaleString();
    if ($("level")) {
      const lv = state.level || 1;
      $("level").textContent = `Level ${lv}`;
      $("rank").textContent = rankFor(lv);
      $("xpFill").style.width = Math.min(100, ((state.xp || 0) / xpNeeded(lv)) * 100) + "%";
    }
    $("soundBtn").textContent = state.sound ? "SFX On" : "SFX Off";
    const d = dungeon();
    $("dungeonName").textContent = d.name;
    $("difficultyLabel").textContent = `Diff ${state.difficulty[state.dungeon]}`;
    updateAbilityButtonsUI();
    const labels = { waves: "Clearing monsters", elite: "Elite monster", boss: "Boss fight", chest: "Reward chest" };
    $("phaseLabel").textContent = labels[battle.phase] || "";
    let pct;
    if (battle.phase === "boss") {
      const b = battle.monsters.find((m) => m.kind === "boss");
      pct = b ? 90 + 10 * (1 - b.hp / b.maxHp) : 90;
    } else if (battle.phase === "chest") pct = 100;
    else pct = Math.min(90, (battle.kills / killsToBoss()) * 90);
    $("progressFill").style.width = pct + "%";
  }
  function assignAbilityToSlot(spellId, slotIndex) {
    const cur = [...state.activeAbilities];
    const existingIdx = cur.indexOf(spellId);
    if (existingIdx === slotIndex) return;
    if (existingIdx !== -1) {
      // swap slots so all 4 buttons stay distinct
      cur[existingIdx] = cur[slotIndex];
      cur[slotIndex] = spellId;
    } else {
      cur[slotIndex] = spellId;
    }
    state.activeAbilities = cur;
    renderAbilityButtons();
    renderSkills();
    save();
    toast(`${spellById(spellId).name} set to button ${slotIndex + 1}.`);
  }

  function renderAbilityButtons() {
    document.querySelectorAll("#abilityBar .ability-btn").forEach((btn) => {
      const idx = Number(btn.dataset.slot);
      const spell = spellById(state.activeAbilities[idx]);
      const icon = btn.querySelector(".ab-icon");
      const lbl = btn.querySelector(".ab-label");
      if (icon) icon.src = spell.img;
      if (lbl) lbl.textContent = spell.name;
      btn.setAttribute("aria-label", `Slot ${idx + 1}: ${spell.name}`);
      btn.dataset.spellId = spell.id;
    });
    updateAbilityButtonsUI();
  }

  function updateAbilityButtonsUI() {
    document.querySelectorAll("#abilityBar .ability-btn").forEach((btn) => {
      const idx = Number(btn.dataset.slot);
      const spell = spellById(state.activeAbilities[idx]);
      const rem = battle.cooldowns[spell.id] || 0;
      const cdEl = btn.querySelector(".ab-cd");
      const sweep = btn.querySelector(".ab-sweep");
      if (rem > 0.04) {
        btn.classList.add("on-cd");
        const total = Math.max(rem, btn._cdTotal && btn.dataset.cdSpell === spell.id ? btn._cdTotal : rem);
        btn._cdTotal = total;
        btn.dataset.cdSpell = spell.id;
        if (sweep) {
          sweep.hidden = false;
          const frac = Math.max(0, Math.min(1, rem / total));
          sweep.style.setProperty("--cd-sweep", (frac * 360).toFixed(1) + "deg");
        }
        if (cdEl) {
          cdEl.hidden = false;
          cdEl.textContent = rem.toFixed(1);
        }
      } else {
        btn.classList.remove("on-cd");
        btn._cdTotal = 0;
        if (sweep) sweep.hidden = true;
        if (cdEl) cdEl.hidden = true;
      }
    });
  }

  function renderSkills() {
    const strip = $("activeSlotsBar");
    if (strip) {
      strip.innerHTML = "";
      state.activeAbilities.forEach((id, idx) => {
        const s = spellById(id);
        const chip = document.createElement("div");
        chip.className = "slot-chip";
        chip.innerHTML = `<img src="${s.img}" alt="" /><div class="slot-chip-text"><span class="slot-chip-num">Button ${idx + 1}</span><span class="slot-chip-name">${s.name}</span></div>`;
        strip.appendChild(chip);
      });
    }
    const box = $("skills");
    box.innerHTML = "";
    for (const s of SPELLS) {
      const row = document.createElement("div");
      row.className = "skill";
      const modKey = { fire: "split", ice: "freeze", lightning: "arc" }[s.id];
      const modText = { fire: "Splitting Flame: Fire Bolt splits into 3 bolts", ice: "Deep Freeze: Frost Nova freezes monsters for 1 second", lightning: "Storm Arc: Chain Lightning jumps to 2 extra monsters" }[s.id];
      const modActive = !!(modKey && heroStats().effects[modKey]);
      const lvl = state.skills[s.id] || 1;

      const top = document.createElement("div");
      top.className = "skill-top";
      top.innerHTML = `<img src="${s.img}" alt="" /><div><strong style="color:${s.color}">${s.name}</strong> · Lv ${lvl} · <span class="skill-cd">${s.cooldown.toFixed(1)}s&nbsp;CD</span><br><span class="fine">${s.desc}</span>${modActive ? `<br><span class="legend-mod" title="${modText}">Legendary: ${modText}</span>` : ""}</div>`;
      const b = document.createElement("button");
      b.className = "hud-btn";
      b.textContent = "Level up";
      b.disabled = state.skillPoints <= 0;
      b.addEventListener("click", () => {
        if (state.skillPoints <= 0) return;
        state.skillPoints--;
        state.skills[s.id] = (state.skills[s.id] || 1) + 1;
        sfx.upgrade();
        renderSkills();
        renderTop();
        save();
      });
      top.appendChild(b);
      row.appendChild(top);

      const slotsRow = document.createElement("div");
      slotsRow.className = "skill-slots";
      const lbl = document.createElement("span");
      lbl.className = "skill-slots-label";
      lbl.textContent = "Button:";
      slotsRow.appendChild(lbl);
      const activeIdx = state.activeAbilities.indexOf(s.id);
      for (let i = 0; i < 4; i++) {
        const sb = document.createElement("button");
        sb.type = "button";
        sb.className = "slot-assign-btn" + (activeIdx === i ? " equipped-slot" : "");
        sb.textContent = activeIdx === i ? `Btn ${i + 1} ✓` : `Btn ${i + 1}`;
        sb.dataset.spell = s.id;
        sb.dataset.assignSlot = String(i);
        sb.addEventListener("click", () => assignAbilityToSlot(s.id, i));
        slotsRow.appendChild(sb);
      }
      row.appendChild(slotsRow);
      box.appendChild(row);
    }
    $("skillPoints").textContent = state.skillPoints;
  }

  function renderUpgrades() {
    if ($("upgradesPower")) $("upgradesPower").textContent = heroPower().toLocaleString();
    if ($("upgradesMaterials")) $("upgradesMaterials").textContent = state.materials.toLocaleString();
    if ($("upgradesGold")) $("upgradesGold").textContent = Math.floor(state.gold).toLocaleString();
    const list = $("upgradesList");
    if (!list) return;
    list.innerHTML = "";
    for (const slot of SLOTS) {
      const item = state.equipped[slot.id];
      const row = document.createElement("div");
      row.className = "upgrade-row";
      if (!item) {
        row.innerHTML = `<div class="fine">—</div><div><div class="up-name">${slot.name}</div><div class="up-stat">No item equipped</div></div><div></div>`;
        list.appendChild(row);
        continue;
      }
      const r = rarityInfo(item.rarity);
      const up = item.upgrade || 0;
      const cost = upgradeCost(item);
      row.innerHTML = `<img src="${itemIconSrc(item)}" alt="" /><div><div class="up-name" style="color:${r.color}">${item.name}${up ? ` +${up}` : ""}</div><div class="up-stat">${slot.name} · Power ${item.power} · ${statText(item)}</div></div>`;
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "hud-btn";
      if (up >= 10) {
        btn.textContent = "Max +10";
        btn.disabled = true;
      } else {
        btn.classList.add("cost-btn");
        btn.textContent = `Upgrade: ${cost} materials`;
        btn.disabled = state.materials < cost;
        btn.addEventListener("click", () => { upgradeItem(item, true); renderUpgrades(); });
      }
      row.appendChild(btn);
      list.appendChild(row);
    }
  }
  function renderMap() {
    const box = $("map");
    box.innerHTML = "";
    DUNGEONS.forEach((d, i) => {
      const unlocked = i < state.unlocked;
      const node = document.createElement("button");
      node.type = "button";
      const isNext = unlocked && i === state.unlocked - 1 && i > 0 && state.cleared[i] === 0;
      node.className = "node" + (unlocked ? "" : " locked") + (i === state.dungeon ? " current" : "") + (isNext ? " next" : "");
      node.innerHTML = `<img src="assets/gate_portal.png" alt="" /><span><strong>${d.name}</strong><span class="meta">Gate rank ${RANKS[Math.min(RANKS.length - 1, i + state.difficulty[i] - 1)].name} · ${unlocked ? `Difficulty ${state.difficulty[i]} · cleared ${state.cleared[i]} time${state.cleared[i] === 1 ? "" : "s"}` : `Locked. Defeat the boss of ${DUNGEONS[i - 1].name}.`}${i === state.dungeon ? " · You are here" : ""}${isNext ? " · Next unlocked" : ""}</span></span>`;
      node.disabled = !unlocked;
      node.addEventListener("click", () => {
        if (!unlocked || i === state.dungeon) return;
        state.dungeon = i;
        resetDungeonRun();
        renderAll();
        save();
      });
      box.appendChild(node);
    });
    // next difficulty
    const last = DUNGEONS.length - 1;
    if (state.cleared[last] > 0) {
      const node = document.createElement("button");
      node.type = "button";
      node.className = "node next";
      node.innerHTML = `<img src="assets/gate_portal.png" alt="" /><span><strong>Raise difficulty</strong><span class="meta">Replay every dungeon at difficulty ${Math.max(...state.difficulty) + 1} for stronger loot.</span></span>`;
      node.addEventListener("click", () => {
        state.difficulty = state.difficulty.map((x) => x + 1);
        state.dungeon = 0;
        resetDungeonRun();
        renderAll();
        toast("Difficulty raised. Stronger monsters, stronger loot.");
        save();
      });
      box.appendChild(node);
    }
  }
  function renderAll() {
    renderInventory();
    renderSkills();
    renderUpgrades();
    renderMap();
    renderAbilityButtons();
    renderTop();
  }

  function equip(id) {
    const idx = state.inventory.findIndex((it) => it.id === id);
    if (idx < 0) return;
    const before = heroPower();
    const item = state.inventory.splice(idx, 1)[0];
    const old = state.equipped[item.slot];
    state.equipped[item.slot] = item;
    if (old) state.inventory.unshift(old);
    const after = heroPower();
    sfx.equip();
    if (after > before) {
      sfx.upgrade();
      toast(`Equipped ${item.name}. Power ${before.toLocaleString()} → ${after.toLocaleString()}`);
      battle.effects.push({ type: "nova", x: battle.hero.x, y: battle.hero.y, life: 0.6, max: 0.6, color: "#5dff7a", r: 70 });
    } else {
      toast(`Equipped ${item.name}.`);
    }
    renderInventory();
    save();
  }
  function salvage(id) {
    const idx = state.inventory.findIndex((it) => it.id === id);
    if (idx < 0) return;
    const item = state.inventory.splice(idx, 1)[0];
    const gain = rarityInfo(item.rarity).salvage;
    state.materials += gain;
    toast(`Salvaged ${item.name} for ${gain} materials.`);
    renderInventory();
    save();
  }
  function upgradeItem(item, equipped) {
    const cost = upgradeCost(item);
    if (state.materials < cost || (item.upgrade || 0) >= 10) return;
    const before = heroPower();
    state.materials -= cost;
    item.upgrade = (item.upgrade || 0) + 1;
    item.power = itemPower(item);
    sfx.upgrade();
    toast(equipped ? `${item.name} upgraded to +${item.upgrade}. Power ${before.toLocaleString()} → ${heroPower().toLocaleString()}` : `${item.name} upgraded to +${item.upgrade}.`);
    renderInventory();
    save();
  }
  $("salvageBtn").addEventListener("click", () => {
    const keep = [], gone = [];
    state.inventory.forEach((it) => (isUpgrade(it) || it.rarity === "legendary" ? keep : gone).push(it));
    if (!gone.length) { toast("No weaker items to salvage."); return; }
    const gain = gone.reduce((a, it) => a + rarityInfo(it.rarity).salvage, 0);
    state.materials += gain;
    state.inventory = keep;
    toast(`Salvaged ${gone.length} weaker items for ${gain} materials.`);
    renderInventory();
    save();
  });

  // overlay panels (Inventory, Skills, Upgrades, Map)
  let openPanelName = null;
  const PANEL_TITLES = { inventory: "Inventory", skills: "Skills", upgrades: "Upgrades", map: "Dungeon Map" };
  function openPanel(name) {
    if (openPanelName === name) { closePanel(); return; }
    openPanelName = name;
    $("panelTitle").textContent = PANEL_TITLES[name] || name;
    document.querySelectorAll(".panel-page").forEach((p) => (p.hidden = p.id !== "panel-" + name));
    document.querySelectorAll(".panel-nav-btn").forEach((b) => b.classList.toggle("active", b.dataset.panel === name));
    if (name === "inventory") renderInventory();
    if (name === "skills") renderSkills();
    if (name === "upgrades") renderUpgrades();
    if (name === "map") renderMap();
    $("panelOverlay").hidden = false;
  }
  function closePanel() {
    openPanelName = null;
    $("panelOverlay").hidden = true;
    document.querySelectorAll(".panel-nav-btn").forEach((b) => b.classList.remove("active"));
  }
  document.querySelectorAll(".panel-nav-btn").forEach((btn) => {
    btn.addEventListener("click", () => openPanel(btn.dataset.panel));
  });
  $("panelCloseBtn").addEventListener("click", closePanel);
  $("panelOverlay").addEventListener("click", (e) => {
    if (e.target === $("panelOverlay")) closePanel();
  });
  if ($("upgradesSalvageBtn")) {
    $("upgradesSalvageBtn").addEventListener("click", () => {
      $("salvageBtn").click();
      renderUpgrades();
    });
  }

  // virtual joystick (pointer + touch support)
  const joyZone = $("joystickZone");
  const joyKnob = $("joyKnob");
  let joyPointerId = null;
  const JOY_MAX_R = 36;
  function updateJoystickFromClient(clientX, clientY) {
    const rect = joyZone.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > JOY_MAX_R) {
      dx = (dx / dist) * JOY_MAX_R;
      dy = (dy / dist) * JOY_MAX_R;
    }
    joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    input.joyX = dx / JOY_MAX_R;
    input.joyY = dy / JOY_MAX_R;
  }
  function resetJoystick() {
    joyPointerId = null;
    joyZone.classList.remove("active");
    joyKnob.style.transform = "translate(0px, 0px)";
    input.joyX = 0;
    input.joyY = 0;
  }
  joyZone.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    joyPointerId = e.pointerId;
    joyZone.classList.add("active");
    if (joyZone.setPointerCapture) {
      try { joyZone.setPointerCapture(e.pointerId); } catch (_) {}
    }
    updateJoystickFromClient(e.clientX, e.clientY);
  });
  joyZone.addEventListener("pointermove", (e) => {
    if (joyPointerId === null || e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystickFromClient(e.clientX, e.clientY);
  });
  joyZone.addEventListener("pointerup", (e) => {
    if (joyPointerId === null || e.pointerId !== joyPointerId) return;
    resetJoystick();
  });
  joyZone.addEventListener("pointercancel", (e) => {
    if (joyPointerId === null || e.pointerId !== joyPointerId) return;
    resetJoystick();
  });

  // ability buttons
  document.querySelectorAll("#abilityBar .ability-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      useAbilitySlot(Number(btn.dataset.slot));
    });
  });

  // keyboard controls (desktop WASD/Arrows + 1-4 abilities + Escape)
  window.addEventListener("keydown", (e) => {
    if (e.target && (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA")) return;
    if (["KeyW", "KeyA", "KeyS", "KeyD", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) {
      input.keys.add(e.code);
      if (e.code.startsWith("Arrow")) e.preventDefault();
    }
    if (e.key === "1") useAbilitySlot(0);
    else if (e.key === "2") useAbilitySlot(1);
    else if (e.key === "3") useAbilitySlot(2);
    else if (e.key === "4") useAbilitySlot(3);
    else if (e.key === "Escape" && openPanelName) closePanel();
  });
  window.addEventListener("keyup", (e) => {
    input.keys.delete(e.code);
  });
  window.addEventListener("blur", () => {
    input.keys.clear();
    resetJoystick();
  });

  // resize handler
  window.addEventListener("resize", () => {
    const { nw, nh } = computeCanvasSize();
    if (nw !== W || nh !== H) {
      canvas.width = nw;
      canvas.height = nh;
      W = nw;
      H = nh;
      battle.hero.x = clampX(battle.hero.x, 36);
      battle.hero.y = clampY(battle.hero.y, 96);
    }
  });
  $("soundBtn").addEventListener("click", () => {
    state.sound = !state.sound;
    if (state.sound) ac();
    renderTop();
    save();
  });

  // chest
  let chestItems = [];
  let chestAuto = 0;
  function openChestModal() {
    if (!battle.chest || battle.phase !== "chest") return;
    const chestSlots = SLOTS.map((s) => s.id).sort(() => Math.random() - 0.5).slice(0, 3);
    chestItems = [
      makeItem(chestSlots[0], null, itemLevel() + 2, "chest"),
      makeItem(chestSlots[1], "rare", itemLevel() + 1),
      makeItem(chestSlots[2], "rare", itemLevel() + 1),
    ];
    const order = { common: 0, magic: 1, rare: 2, legendary: 3 };
    chestItems.sort((a, b) => order[a.rarity] - order[b.rarity]);
    $("chestImg").src = "assets/chest_closed.png";
    $("chestImg").className = "shaking";
    $("chestBurst").className = "chest-burst";
    $("chestLoot").innerHTML = "";
    $("chestBtn").textContent = "Open chest";
    $("chestBtn").dataset.stage = "closed";
    $("chestModal").hidden = false;
    clearTimeout(chestAuto);
    chestAuto = setTimeout(() => {
      if ($("chestModal").hidden) return;
      if ($("chestBtn").dataset.stage === "closed") $("chestBtn").click();
      chestAuto = setTimeout(() => { if (!$("chestModal").hidden && $("chestBtn").dataset.stage === "open") $("chestBtn").click(); }, 5000);
    }, 1500);
  }
  $("chestBtn").addEventListener("click", () => {
    const btn = $("chestBtn");
    if (btn.dataset.stage === "closed") {
      btn.dataset.stage = "opening";
      btn.textContent = "Opening...";
      btn.disabled = true;
      $("chestImg").src = "assets/chest_open.png";
      $("chestImg").className = "opening";
      if (battle.chest) battle.chest.opened = true;
      sfx.chest();
      const order = { common: 0, magic: 1, rare: 2, legendary: 3 };
      const best = chestItems.reduce((a, b) => (order[b.rarity] > order[a.rarity] ? b : a), chestItems[0]);
      const burst = $("chestBurst");
      burst.style.setProperty("--burst", rarityInfo(best.rarity).color);
      burst.className = "chest-burst active";
      const loot = $("chestLoot");
      loot.innerHTML = "";
      chestItems.forEach((it) => addToInventory(it));
      chestItems.forEach((it, i) => {
        setTimeout(() => {
          if ($("chestModal").hidden) return;
          const card = itemCard(it, false);
          card.querySelector(".actions").innerHTML = "";
          card.classList.add("reveal");
          const note = loot.querySelector("p.fine");
          if (note) loot.insertBefore(card, note); else loot.appendChild(card);
          if (it.rarity === "legendary") sfx.legendary();
          else sfx.drop(it.rarity);
        }, i * 300);
      });
      const bonusGold = 50 * itemLevel();
      const bonusMat = 10 + state.dungeon * 5;
      state.gold += bonusGold;
      state.materials += bonusMat;
      const note = document.createElement("p");
      note.className = "fine";
      note.textContent = `+${bonusGold} gold, +${bonusMat} materials, +1 skill point`;
      loot.appendChild(note);
      setTimeout(() => {
        btn.disabled = false;
        btn.textContent = "Continue";
        btn.dataset.stage = "open";
      }, chestItems.length * 300);
      renderInventory();
      // unlock next dungeon
      if (state.dungeon + 1 < DUNGEONS.length && state.unlocked < state.dungeon + 2) {
        state.unlocked = state.dungeon + 2;
        toast(`${DUNGEONS[state.dungeon + 1].name} unlocked! See the map.`);
      }
      renderMap();
      renderSkills();
      save();
    } else {
      $("chestModal").hidden = true;
      clearTimeout(chestAuto);
      // move to next unlocked dungeon automatically, otherwise repeat with higher difficulty
      if (state.dungeon + 1 < state.unlocked) state.dungeon++;
      else if (state.dungeon === DUNGEONS.length - 1) {
        state.difficulty = state.difficulty.map((x) => x + 1);
        state.dungeon = 0;
        toast(`Difficulty ${state.difficulty[0]} is unlocked for all three dungeons.`);
      }
      battle.chest = null;
      resetDungeonRun();
      renderAll();
      save();
    }
  });

  // offline rewards
  function checkOffline() {
    const away = (Date.now() - (state.lastSeen || Date.now())) / 1000;
    if (away < 60) return;
    const seconds = Math.min(away, 8 * 3600);
    const power = heroPower();
    const kills = Math.floor(seconds / 4);
    const gold = Math.floor(kills * (2 + itemLevel()) * 0.5);
    const xp = Math.floor(kills * (2 + itemLevel()) * 0.5);
    const materials = Math.floor(seconds / 40);
    const items = [];
    const count = Math.min(8, Math.floor(seconds / 90) + 1);
    for (let i = 0; i < count; i++) items.push(makeItem(null, null, itemLevel()));
    const mins = Math.floor(seconds / 60);
    const hrs = Math.floor(mins / 60);
    $("offlineText").textContent = `Your Sorcerer kept fighting for ${hrs ? hrs + " h " : ""}${mins % 60} min while you were away (power ${power.toLocaleString()}).`;
    $("offlineList").innerHTML = `<li>${kills.toLocaleString()} monsters defeated</li><li>${gold.toLocaleString()} gold</li><li>${materials.toLocaleString()} upgrade materials</li><li>${xp.toLocaleString()} experience</li><li>${items.length} item${items.length === 1 ? "" : "s"}: ${items.map((it) => `<span style="color:${rarityInfo(it.rarity).color}">${it.name}</span>`).join(", ")}</li>`;
    $("offlineModal").hidden = false;
    $("claimBtn").onclick = () => {
      state.gold += gold;
      state.materials += materials;
      items.forEach(addToInventory);
      gainXp(xp);
      $("offlineModal").hidden = true;
      sfx.chest();
      toast("Offline earnings claimed.");
      if (items.some((it) => it.rarity === "legendary")) sfx.legendary();
      renderAll();
      save();
    };
  }

  // loop
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(dt);
    draw();
    requestAnimationFrame(frame);
  }
  setInterval(renderTop, 250);
  setInterval(save, 5000);
  window.addEventListener("pagehide", save);
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) save();
    else if (Date.now() - (state.lastSeen || Date.now()) >= 60000 && $("offlineModal").hidden) checkOffline();
  });

  // expose a little for testing
  window.emberfall = { get state() { return state; }, battle, heroPower, SPELLS, castAbility, useAbilitySlot, openPanel, closePanel, reset: () => { localStorage.removeItem(SAVE_KEY); location.reload(); } };

  checkOffline();
  resetDungeonRun();
  renderAll();
  requestAnimationFrame(frame);
})();
