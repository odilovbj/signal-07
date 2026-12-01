// Player: Ryn Kade, junior field researcher. The sprite is composed from
// pixel primitives so every animation shares identical proportions, and the
// silhouette stays readable at 12x20. Shop outfits recolour the jacket, pack
// and trim without changing that silhouette.
import { C, withAlpha } from '../art/palette.js';
import { px } from '../art/pixel.js';

const SPEED = 58;
const RUN_SPEED = 92;

// ---- outfits -------------------------------------------------------------
const DEFAULT_OUTFIT = Object.freeze({
  jacket: C.amber,
  jacketL: C.amberLite,
  jacketD: C.amberDeep,
  pack: C.slate2,
  packL: C.steelLite,
  pants: '#22333f',
  boot: '#101a20',
  trim: C.cyan,
});

export const OUTFITS = Object.freeze({
  default: DEFAULT_OUTFIT,
  lab_coat: { jacket: C.bone, jacketL: C.white, jacketD: C.mist, pack: C.slate, packL: C.bone, pants: '#2b3a46', boot: '#131c22', trim: C.cyanBright },
  hazmat: { jacket: C.green, jacketL: C.greenLite, jacketD: C.moss, pack: C.greenDark, packL: C.greenLite, pants: '#2c4026', boot: '#16241a', trim: C.greenLite },
  stealth: { jacket: C.navy2, jacketL: C.slate, jacketD: C.deep, pack: C.ink, packL: C.slate2, pants: '#16222c', boot: '#0b1218', trim: C.violetLite },
  command: { jacket: C.amberDeep, jacketL: C.amber, jacketD: C.amberDark, pack: C.steel, packL: C.bone, pants: '#1d2b36', boot: '#0f171d', trim: C.amberLite },
  void_walker: { jacket: C.violetDark, jacketL: C.violet, jacketD: '#241d36', pack: C.violetDark, packL: C.violetLite, pants: '#2a2340', boot: '#161128', trim: C.violetLite },
  ryn_kade: DEFAULT_OUTFIT,
  dr_voss: { jacket: C.violet, jacketL: C.violetLite, jacketD: C.violetDark, pack: C.slate, packL: C.violetLite, pants: '#2b2a3d', boot: '#14121f', trim: C.violetLite },
  eng_chen: { jacket: C.teal, jacketL: C.cyan, jacketD: C.tealDeep, pack: C.slate2, packL: C.cyan, pants: '#21323a', boot: '#0f1a20', trim: C.cyanBright },
  agent_k: { jacket: C.slate2, jacketL: C.steel, jacketD: C.deep, pack: C.ink, packL: C.rose, pants: '#1a2430', boot: '#0a1016', trim: C.roseLite },
});

export function outfitFor(skinId, characterId) {
  if (skinId && skinId !== 'default' && OUTFITS[skinId]) return OUTFITS[skinId];
  if (characterId && OUTFITS[characterId]) return OUTFITS[characterId];
  return DEFAULT_OUTFIT;
}

export class Player {
  constructor(x = 96, y = 154, facing = 'up') {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.vx = 0;
    this.vy = 0;
    this.walkPhase = 0;
    this.idlePhase = Math.random() * 4;
    this.moving = false;
    this.blocked = false;
    this.pose = 'idle';
    this.poseTime = 0;
    this.poseDur = 0;
    this.stepTimer = 0;
    this.stepSide = 1;
    this.width = 9;
    this.height = 6;
    this.speed = SPEED;
    this.outfit = DEFAULT_OUTFIT;
  }

  setOutfit(outfit) {
    this.outfit = outfit || DEFAULT_OUTFIT;
  }

  setPosition(x, y, facing = this.facing) {
    this.x = x;
    this.y = y;
    this.facing = facing;
    this.vx = 0;
    this.vy = 0;
    this.moving = false;
    this.pose = 'idle';
  }

  faceToward(dx, dy) {
    if (Math.abs(dx) > Math.abs(dy)) this.facing = dx > 0 ? 'right' : 'left';
    else if (dy !== 0) this.facing = dy > 0 ? 'down' : 'up';
  }

  playPose(name, dur) {
    this.pose = name;
    this.poseTime = 0;
    this.poseDur = dur;
  }

  update(dt, input, room, opts = {}) {
    const locked = !!opts.locked;
    let ix = 0;
    let iy = 0;
    if (!locked) {
      if (input.isDown('left')) ix -= 1;
      if (input.isDown('right')) ix += 1;
      if (input.isDown('up')) iy -= 1;
      if (input.isDown('down')) iy += 1;
    }
    const len = Math.hypot(ix, iy);
    if (len > 0) {
      ix /= len;
      iy /= len;
      this.faceToward(ix, iy);
    }
    const sprint = !locked && input.isDown('run');
    const target = (sprint ? RUN_SPEED : SPEED) * (opts.speedScale ?? 1);
    const accel = 16;
    this.vx += (ix * target - this.vx) * Math.min(1, accel * dt);
    this.vy += (iy * target - this.vy) * Math.min(1, accel * dt);
    if (len === 0) {
      this.vx *= Math.max(0, 1 - 18 * dt);
      this.vy *= Math.max(0, 1 - 18 * dt);
    }
    const wasMoving = this.moving;
    this.moving = Math.hypot(this.vx, this.vy) > 6 && !locked;

    if (this.moving) {
      const dist = Math.hypot(this.vx, this.vy) * dt;
      this.walkPhase += dist / (sprint ? 5.0 : 6.2);
      this.stepTimer -= dt;
      if (this.stepTimer <= 0) {
        this.stepTimer = sprint ? 0.26 : 0.34;
        let material = 'metal';
        if (room) {
          const tx = Math.floor(this.x / 16);
          const ty = Math.floor(this.y / 16);
          const ch = room.floorChars?.[ty]?.[tx];
          if (ch === ',') material = 'grate';
        }
        this.stepSide *= -1;
        opts.audio?.sfx('step', {
          volume: sprint ? 0.95 : 0.72,
          material,
          pan: this.stepSide * 0.18,
        });
      }
    } else {
      this.idlePhase += dt;
      this.stepTimer = 0;
    }
    if (!wasMoving && this.moving) this.walkPhase = 0.1;

    if (room) this._moveWithCollision(dt, room, opts.solidFilter);

    if (this.poseDur > 0) {
      this.poseTime += dt;
      if (this.poseTime >= this.poseDur) this.pose = 'idle';
    }
  }

  _moveWithCollision(dt, room, solidFilter) {
    const tryAxis = (dx, dy) => {
      if (dx === 0 && dy === 0) return;
      const steps = Math.ceil(Math.hypot(dx, dy) / 3);
      for (let i = 0; i < steps; i++) {
        const nx = this.x + dx / steps;
        const ny = this.y + dy / steps;
        if (room.isSolidAt(nx, ny, this.width, this.height, solidFilter)) {
          if (dx !== 0) this.vx = 0;
          if (dy !== 0) this.vy = 0;
          return;
        }
        this.x = nx;
        this.y = ny;
      }
    };
    tryAxis(this.vx * dt, 0);
    tryAxis(0, this.vy * dt);
    const b = room.bounds;
    this.x = Math.min(b.x + b.w - 6, Math.max(b.x + 6, this.x));
    this.y = Math.min(b.y + b.h - 4, Math.max(b.y + 8, this.y));
  }

  draw(ctx, cam, outfit = this.outfit) {
    const x = Math.round(this.x - cam.x);
    const y = Math.round(this.y - cam.y);
    drawResearcher(ctx, x, y, this.facing, this._frame(), this.moving, this.idlePhase, this.pose, this.poseTime, outfit || DEFAULT_OUTFIT);
  }

  _frame() {
    if (!this.moving) return Math.sin(this.idlePhase * 1.7) > 0.6 ? 1 : 0;
    const phase = Math.floor(this.walkPhase) % 4;
    return [0, 1, 0, 2][phase] ?? 0;
  }
}

// ---- sprite composition -------------------------------------------------

// Player sprite: 14 x 22, composed from primitives so all directions and
// poses keep identical proportions. Readable silhouette: bright head, jacket,
// dark legs, steel backpack on the side/back views.
const SKIN = C.skin;
const SKIN_L = C.skinLite;
const SKIN_D = C.skinShadow;
const HAIR = C.hairDark;
const HAIR_L = C.hairLite;

function drawResearcher(ctx, x, y, dir, frame, moving, idlePhase, pose, poseTime, o) {
  const bob = moving ? (frame === 1 || frame === 3 ? -1 : 0) : Math.sin(idlePhase * 1.6) > 0.85 ? -1 : 0;
  const swing = moving ? [0, 1, 0, -1][frame] : 0;
  const top = y - 22 + bob;

  ctx.fillStyle = withAlpha(C.ink, 0.42);
  ctx.beginPath();
  ctx.ellipse(x, y, 6.5, 2.4, 0, 0, Math.PI * 2);
  ctx.fill();

  if (dir === 'down') drawDown(ctx, x, top, swing, pose, poseTime, o);
  else if (dir === 'up') drawUp(ctx, x, top, swing, o);
  else drawSide(ctx, x, top, dir, swing, pose, poseTime, o);
}

function headFront(ctx, x, top) {
  px(ctx, x - 5, top, 10, 9, C.ink);
  px(ctx, x - 4, top + 1, 8, 7, SKIN);
  px(ctx, x - 4, top + 1, 8, 1, SKIN_L);
  px(ctx, x - 4, top, 8, 3, HAIR);
  px(ctx, x - 5, top + 2, 1, 4, HAIR);
  px(ctx, x + 4, top + 2, 1, 4, HAIR);
  px(ctx, x + 2, top, 2, 1, HAIR_L);
  px(ctx, x - 3, top + 4, 2, 2, C.white);
  px(ctx, x - 2, top + 4, 1, 2, C.ink);
  px(ctx, x + 2, top + 4, 2, 2, C.white);
  px(ctx, x + 2, top + 4, 1, 2, C.ink);
  px(ctx, x - 1, top + 6, 3, 1, SKIN_D);
  px(ctx, x + 4, top + 3, 1, 3, C.steel);
  px(ctx, x + 4, top + 5, 1, 1, C.cyan);
}

function torsoFront(ctx, x, top, pose, o) {
  px(ctx, x - 6, top + 7, 12, 11, C.ink);
  px(ctx, x - 5, top + 8, 10, 9, o.jacket);
  px(ctx, x - 5, top + 8, 10, 1, o.jacketL);
  px(ctx, x + 3, top + 8, 2, 9, o.jacketD);
  px(ctx, x - 5, top + 8, 1, 8, o.jacketL);
  px(ctx, x - 3, top + 8, 2, 1, C.bone);
  px(ctx, x + 2, top + 8, 2, 1, C.bone);
  px(ctx, x, top + 9, 1, 6, o.jacketD);
  px(ctx, x + 2, top + 11, 2, 1, o.trim);
  px(ctx, x - 5, top + 15, 10, 1, C.ink);
  px(ctx, x - 6, top + 15, 2, 2, C.steel);
  px(ctx, x - 6, top + 15, 1, 1, o.packL);
  const lift = pose === 'react' ? -2 : 0;
  px(ctx, x - 7, top + 9 + lift, 2, 6, o.jacket);
  px(ctx, x + 5, top + 9 + lift, 2, 6, o.jacket);
  px(ctx, x - 7, top + 15 + lift, 2, 2, SKIN);
  px(ctx, x + 5, top + 15 + lift, 2, 2, SKIN);
}

function legsFront(ctx, x, top, swing, o) {
  const lLift = swing > 0 ? 1 : 0;
  const rLift = swing < 0 ? 1 : 0;
  px(ctx, x - 5, top + 17, 10, 6, C.ink);
  px(ctx, x - 4, top + 17, 3, 5 - lLift, o.pants);
  px(ctx, x + 1, top + 17, 3, 5 - rLift, o.pants);
  px(ctx, x - 4, top + 21 - lLift, 4, 1, o.boot);
  px(ctx, x + 1, top + 21 - rLift, 4, 1, o.boot);
}

function drawDown(ctx, x, top, swing, pose, poseTime, o) {
  legsFront(ctx, x, top, swing, o);
  torsoFront(ctx, x, top, pose, o);
  headFront(ctx, x, top);
  if (pose === 'inspect') px(ctx, x - 2, top + 8, 4, 1, withAlpha(C.ink, 0.4));
  if (pose === 'react') {
    px(ctx, x - 1, top + 7, 2, 1, C.ink);
    if (Math.sin(poseTime * 12) > 0) {
      px(ctx, x - 9, top + 8, 1, 1, o.jacketL);
      px(ctx, x + 9, top + 9, 1, 1, o.jacketL);
    }
  }
}

function drawUp(ctx, x, top, swing, o) {
  legsFront(ctx, x, top, swing, o);
  px(ctx, x - 6, top + 7, 12, 11, C.ink);
  px(ctx, x - 5, top + 8, 10, 9, o.jacket);
  px(ctx, x - 5, top + 8, 10, 1, o.jacketL);
  px(ctx, x + 3, top + 8, 2, 9, o.jacketD);
  px(ctx, x - 5, top + 15, 10, 1, C.ink);
  px(ctx, x - 4, top + 8, 8, 7, o.pack);
  px(ctx, x - 4, top + 8, 8, 1, o.packL);
  px(ctx, x - 4, top + 8, 1, 7, o.packL);
  px(ctx, x + 2, top + 8, 1, 7, C.steel);
  px(ctx, x - 1, top + 10, 2, 2, o.trim);
  px(ctx, x - 4, top + 14, 8, 1, C.navy);
  px(ctx, x - 7, top + 9, 2, 6, o.jacket);
  px(ctx, x + 5, top + 9, 2, 6, o.jacket);
  px(ctx, x - 7, top + 15, 2, 2, SKIN);
  px(ctx, x + 5, top + 15, 2, 2, SKIN);
  px(ctx, x - 5, top, 10, 9, C.ink);
  px(ctx, x - 4, top + 1, 8, 7, HAIR);
  px(ctx, x - 4, top + 5, 8, 3, C.hair);
  px(ctx, x + 2, top + 1, 2, 2, HAIR_L);
  px(ctx, x - 4, top + 6, 8, 1, C.hairDark);
  px(ctx, x + 4, top + 3, 1, 3, C.steel);
}

function drawSide(ctx, x, top, dir, swing, pose, poseTime, o) {
  const s = dir === 'right' ? 1 : -1;
  px(ctx, x - 1, top + 9, 2, 6, o.jacketD);
  // legs
  px(ctx, x - 4, top + 17, 9, 6, C.ink);
  px(ctx, x - 3, top + 17, 3, 6, o.pants);
  px(ctx, x + 1, top + 17, 3, 6 - (swing > 0 ? 1 : 0), o.pants);
  px(ctx, x - 4, top + 21 - (swing > 0 ? 1 : 0), 4, 1, o.boot);
  px(ctx, x + 1, top + 21, 4, 1, o.boot);
  // backpack
  px(ctx, x - s * 6 - (s > 0 ? 1 : 0), top + 8, 4, 7, C.ink);
  px(ctx, x - s * 6 - (s > 0 ? 0 : 1), top + 8, 3, 7, o.pack);
  px(ctx, x - s * 6 - (s > 0 ? 0 : 1), top + 8, 3, 1, o.packL);
  px(ctx, x - s * 4, top + 11, 1, 2, o.trim);
  // torso
  px(ctx, x - 5, top + 7, 11, 11, C.ink);
  px(ctx, x - 4, top + 8, 9, 9, o.jacket);
  px(ctx, x - 4, top + 8, 9, 1, o.jacketL);
  px(ctx, x - s * 4, top + 8, 2, 9, o.jacketD);
  px(ctx, x - 4, top + 15, 9, 1, C.ink);
  px(ctx, x - s * 3, top + 11, 2, 1, o.trim);
  // head
  px(ctx, x - 5, top, 10, 9, C.ink);
  px(ctx, x - 4 + s, top + 1, 7, 7, SKIN);
  px(ctx, x - 4 + s, top + 1, 7, 1, SKIN_L);
  px(ctx, x - s * 4, top, 7, 3, HAIR);
  px(ctx, x - s * 4, top + 2, 2, 4, HAIR);
  px(ctx, x - s * 3, top + 1, 1, 1, HAIR_L);
  px(ctx, x + s * 2, top + 4, 2, 2, C.white);
  px(ctx, x + s * 2, top + 4, 1, 2, C.ink);
  px(ctx, x + s * 3, top + 6, 1, 1, SKIN_D);
  px(ctx, x + s * 4, top + 3, 1, 3, C.steel);
  px(ctx, x + s * 4, top + 5, 1, 1, pose === 'react' && Math.sin(poseTime * 14) > 0 ? o.jacketL : C.cyan);
  // front arm
  const reach = pose === 'interact' || pose === 'inspect' ? 3 : 0;
  const lift = pose === 'react' ? -2 : 0;
  const ax = x + s * (4 + reach);
  px(ctx, ax, top + 9 + lift, 2, 6, o.jacket);
  px(ctx, ax, top + 15 + lift, 2, 2, SKIN);
  if (pose === 'react') {
    px(ctx, ax, top + 7 + lift, 2, 1, o.jacketL);
    if (Math.sin(poseTime * 12) > 0) px(ctx, ax + s * 2, top + 8 + lift, 1, 1, o.jacketL);
  }
}
