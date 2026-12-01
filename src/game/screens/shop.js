// Shop Scene — spend SUDO points and gems on skins, characters, and upgrades.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, circleRing, radialLight } from '../../art/pixel.js';
import { font } from '../../art/font.js';

const SKINS = [
  { id: 'default', name: 'STANDARD', price: { gems: 0, sudo: 0 }, desc: 'Default field uniform.', type: 'skin' },
  { id: 'lab_coat', name: 'LAB COAT', price: { gems: 2, sudo: 50 }, desc: 'Clean white coat. +research XP gain.', type: 'skin' },
  { id: 'hazmat', name: 'HAZMAT SUIT', price: { gems: 5, sudo: 150 }, desc: 'Sealed suit. Immune to radiation zones.', type: 'skin' },
  { id: 'stealth', name: 'STEALTH SUIT', price: { gems: 8, sudo: 300 }, desc: 'Dark weave. Enemies detect you slower.', type: 'skin' },
  { id: 'command', name: 'COMMAND GEAR', price: { gems: 12, sudo: 500 }, desc: 'Officer variant. +credits from contracts.', type: 'skin' },
  { id: 'void_walker', name: 'VOID WALKER', price: { gems: 20, sudo: 1000 }, desc: 'Phase-shifted. Walk through hazards.', type: 'skin' },
];

const PIP_SKINS = [
  { id: 'default', name: 'STANDARD PIP', price: { gems: 0, sudo: 0 }, desc: 'Original companion drone.', type: 'pip_skin' },
  { id: 'golden', name: 'GILDED PIP', price: { gems: 3, sudo: 100 }, desc: 'Gold-plated chassis. +SUDO from missions.', type: 'pip_skin' },
  { id: 'prototype', name: 'PROTOTYPE PIP', price: { gems: 6, sudo: 250 }, desc: 'Early model. Expanded voice vocabulary.', type: 'pip_skin' },
  { id: 'corrupted', name: 'CORRUPTED PIP', price: { gems: 10, sudo: 400 }, desc: 'Glitched core. Reveals hidden paths.', type: 'pip_skin' },
  { id: 'prime', name: 'PRIME PIP', price: { gems: 15, sudo: 800 }, desc: 'Ultimate form. All bonuses active.', type: 'pip_skin' },
];

const CHARACTERS = [
  { id: 'ryn_kade', name: 'RYN KADE', price: { gems: 0, sudo: 0 }, desc: 'Junior Field Researcher.', type: 'character' },
  { id: 'dr_voss', name: 'DR. SERA VOSS', price: { gems: 25, sudo: 2000 }, desc: 'Chief Biologist. +bio mission speed.', type: 'character' },
  { id: 'eng_chen', name: 'ENGINEER CHEN', price: { gems: 20, sudo: 1800 }, desc: 'Systems Engineer. +tech puzzle speed.', type: 'character' },
  { id: 'agent_k', name: 'AGENT K-7', price: { gems: 30, sudo: 2500 }, desc: 'Network Operative. +stealth, +credits.', type: 'character' },
];

const UPGRADES = [
  { id: 'scanner', name: 'SIGNAL SCANNER', price: { gems: 5, sudo: 200 }, desc: 'Auto-filter carrier noise in surveys.', type: 'upgrade' },
  { id: 'gem_finder', name: 'GEM RESONATOR', price: { gems: 10, sudo: 400 }, desc: 'Gems pulse visibly on map. +spawn rate.', type: 'upgrade' },
  { id: 'sudo_boost', name: 'SUDO AMPLIFIER', price: { gems: 15, sudo: 600 }, desc: '+25% SUDO from all sources.', type: 'upgrade' },
  { id: 'fast_travel', name: 'SUBORBITAL LIFT', price: { gems: 8, sudo: 300 }, desc: 'Instant travel between unlocked nodes.', type: 'upgrade' },
];

export class ShopScene {
  constructor(app, save) {
    this.app = app;
    this.save = save;
    this.tab = 0;
    this.sel = 0;
    this.time = 0;
    this.flash = 0;
    this.tabs = ['SKINS', 'PIP', 'CHARACTERS', 'UPGRADES'];
    this.items = [SKINS, PIP_SKINS, CHARACTERS, UPGRADES];
    this.confirmBuy = false;
    this.confirmItem = null;
  }

  itemsForTab() {
    return this.items[this.tab] || [];
  }

  update(dt, input, audio) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (input.wasPressed('cancel') || input.wasPressed('archive')) {
      if (this.confirmBuy) { this.confirmBuy = false; audio?.sfx('ui_back'); return; }
      audio?.sfx('ui_back');
      return { close: true };
    }
    if (this.confirmBuy) {
      if (input.wasPressed('left') || input.wasPressed('right')) {
        this.confirmBuy = false;
        audio?.sfx('ui_move');
        return;
      }
      if (input.wasPressed('confirm') || input.wasPressed('interact')) {
        this._buy(this.confirmItem, audio);
        this.confirmBuy = false;
        return;
      }
      return;
    }
    const items = this.itemsForTab();
    if (input.wasPressed('left')) {
      this.tab = (this.tab + this.tabs.length - 1) % this.tabs.length;
      this.sel = 0;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('right')) {
      this.tab = (this.tab + 1) % this.tabs.length;
      this.sel = 0;
      audio?.sfx('ui_move');
    }
    if (items.length > 0) {
      if (input.wasPressed('up')) {
        this.sel = (this.sel + items.length - 1) % items.length;
        audio?.sfx('ui_move');
      }
      if (input.wasPressed('down')) {
        this.sel = (this.sel + 1) % items.length;
        audio?.sfx('ui_move');
      }
    }
    if (input.wasPressed('confirm') || input.wasPressed('interact')) {
      const item = items[this.sel];
      if (item) {
        const owned = this._isOwned(item);
        if (owned) {
          this._equip(item);
          audio?.sfx('ui_confirm');
        } else {
          this.confirmBuy = true;
          this.confirmItem = item;
          audio?.sfx('hint');
        }
      }
    }
  }

  _isOwned(item) {
    if (item.type === 'skin') return this.save.ownedSkins?.includes(item.id) || false;
    if (item.type === 'pip_skin') return this.save.ownedPipSkins?.includes(item.id) || false;
    if (item.type === 'character') return this.save.ownedCharacters?.includes(item.id) || false;
    if (item.type === 'upgrade') return this.save.upgrades?.includes(item.id) || false;
    return false;
  }

  _equip(item) {
    if (item.type === 'skin') this.save.selectedSkin = item.id;
    if (item.type === 'pip_skin') this.save.selectedPipSkin = item.id;
    if (item.type === 'character') this.save.selectedCharacter = item.id;
    if (item.type === 'upgrade') {
      if (!this.save.upgrades.includes(item.id)) this.save.upgrades.push(item.id);
    }
    this.flash = 0.8;
  }

  _buy(item, audio) {
    const gems = item.price?.gems || 0;
    const sudo = item.price?.sudo || 0;
    if ((this.save.gems || 0) < gems || (this.save.sudoPoints || 0) < sudo) {
      audio?.sfx('deny');
      this.flash = 1;
      return false;
    }
    this.save.gems = (this.save.gems || 0) - gems;
    this.save.sudoPoints = (this.save.sudoPoints || 0) - sudo;
    if (item.type === 'skin') { if (!this.save.ownedSkins) this.save.ownedSkins = []; this.save.ownedSkins.push(item.id); this.save.selectedSkin = item.id; }
    if (item.type === 'pip_skin') { if (!this.save.ownedPipSkins) this.save.ownedPipSkins = []; this.save.ownedPipSkins.push(item.id); this.save.selectedPipSkin = item.id; }
    if (item.type === 'character') { if (!this.save.ownedCharacters) this.save.ownedCharacters = []; this.save.ownedCharacters.push(item.id); this.save.selectedCharacter = item.id; }
    if (item.type === 'upgrade') { if (!this.save.upgrades) this.save.upgrades = []; this.save.upgrades.push(item.id); }
    audio?.sfx('solve');
    this.flash = 0.8;
    return true;
  }

  draw(ctx, app) {
    const t = this.time;
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.95));
    px(ctx, 8, 6, 368, 204, C.ink);
    px(ctx, 9, 7, 366, 202, C.slate);
    px(ctx, 10, 8, 364, 200, withAlpha(C.deep, 0.98));
    hline(ctx, 11, 8, 362, C.teal);
    for (const [bx, by, dx, dy] of [[11, 8, 1, 1], [373, 8, -1, 1], [11, 207, 1, -1], [373, 207, -1, -1]]) {
      px(ctx, dx > 0 ? bx : bx - 6, by, 7, 1, C.amber);
      px(ctx, bx, dy > 0 ? by : by - 6, 1, 7, C.amber);
    }
    font.draw(ctx, 'S.U.D.O. REQUISITIONS', 20, 14, { color: C.cyanBright });
    font.draw(ctx, `SUDO: ${this.save.sudoPoints || 0}  GEMS: ${this.save.gems || 0}`, 364, 14, { color: C.amberLite, align: 'right' });
    hline(ctx, 18, 24, 348, withAlpha(C.teal, 0.4));
    this.tabs.forEach((tab, i) => {
      const x = 18 + i * 87;
      const sel = i === this.tab;
      px(ctx, x, 27, 84, 12, sel ? withAlpha(C.amber, 0.16) : withAlpha(C.navy, 0.5));
      if (sel) px(ctx, x, 27, 84, 1, C.amber);
      font.draw(ctx, tab, x + 42, 30, { color: sel ? C.amberLite : C.steelLite, align: 'center' });
    });
    hline(ctx, 18, 40, 348, withAlpha(C.slate, 0.5));

    const items = this.itemsForTab();
    const listX = 20;
    const listY = 48;
    items.forEach((item, i) => {
      const y = listY + i * 22;
      const sel = i === this.sel;
      const owned = this._isOwned(item);
      const equipped = this._isEquipped(item);
      const canAfford = (this.save.gems || 0) >= (item.price?.gems || 0) && (this.save.sudoPoints || 0) >= (item.price?.sudo || 0);
      px(ctx, listX, y, 180, 20, sel ? withAlpha(C.amber, 0.14) : withAlpha(C.navy, owned ? 0.6 : 0.4));
      if (sel) px(ctx, listX, y, 2, 20, C.amber);
      const nameColor = owned ? (equipped ? C.cyanBright : C.mist) : (canAfford ? C.bone : C.slate2);
      font.draw(ctx, item.name, listX + 6, y + 4, { color: nameColor, maxWidth: 168 });
      const gems = item.price?.gems || 0;
      const sudo = item.price?.sudo || 0;
      let priceStr = owned ? (equipped ? 'EQUIPPED' : 'OWNED') : `${gems > 0 ? gems + 'G' : ''}${gems > 0 && sudo > 0 ? ' + ' : ''}${sudo > 0 ? sudo + 'S' : ''}`;
      font.draw(ctx, priceStr, listX + 174, y + 4, { color: owned ? C.greenLite : (canAfford ? C.amberLite : C.rose), align: 'right' });
    });

    const item = items[this.sel];
    const dx = 208;
    const dy = 48;
    const dw = 168;
    px(ctx, dx, dy, dw, 136, withAlpha(C.navy, 0.86));
    px(ctx, dx, dy, dw, 1, withAlpha(C.amber, 0.6));
    px(ctx, dx, dy, 3, 136, C.amber);
    if (item) {
      const owned = this._isOwned(item);
      const equipped = this._isEquipped(item);
      const canAfford = (this.save.gems || 0) >= (item.price?.gems || 0) && (this.save.sudoPoints || 0) >= (item.price?.sudo || 0);
      font.draw(ctx, item.name, dx + 10, dy + 8, { color: owned ? C.cyanBright : (canAfford ? C.bone : C.rose) });
      font.drawWrapped(ctx, item.desc, dx + 10, dy + 22, dw - 20, { color: C.mist, lineHeight: 9, maxLines: 4 });
      px(ctx, dx + 10, dy + 60, dw - 20, 1, withAlpha(C.slate, 0.5));
      const gems = item.price?.gems || 0;
      const sudo = item.price?.sudo || 0;
      if (owned) {
        font.draw(ctx, equipped ? 'E · UNEQUIP' : 'E · EQUIP', dx + 10, dy + 68, { color: C.cyan });
      } else {
        font.draw(ctx, `COST: ${gems > 0 ? gems + ' GEMS' : ''}${gems > 0 && sudo > 0 ? ' + ' : ''}${sudo > 0 ? sudo + ' SUDO' : ''}`, dx + 10, dy + 68, { color: canAfford ? C.amberLite : C.rose });
        font.draw(ctx, 'E · PURCHASE', dx + 10, dy + 78, { color: canAfford ? C.cyan : C.slate2 });
      }
      this._drawPreview(ctx, item, dx + dw / 2, dy + 110, owned || canAfford);
    }
    if (this.confirmBuy && this.confirmItem) {
      this._drawConfirm(ctx);
    }
    font.draw(ctx, '← → TAB   ↑ ↓ SELECT   E BUY/EQUIP   ESC BACK', 192, 200, { color: C.slate2, align: 'center' });
  }

  _isEquipped(item) {
    if (item.type === 'skin') return this.save.selectedSkin === item.id;
    if (item.type === 'pip_skin') return this.save.selectedPipSkin === item.id;
    if (item.type === 'character') return this.save.selectedCharacter === item.id;
    if (item.type === 'upgrade') return this.save.upgrades?.includes(item.id) || false;
    return false;
  }

  _drawPreview(ctx, item, x, y, visible) {
    if (!visible) { font.draw(ctx, 'LOCKED', x, y, { color: C.slate2, align: 'center', scale: 2 }); return; }
    if (item.type === 'skin' || item.type === 'character') {
      px(ctx, x - 6, y - 8, 12, 16, C.ink);
      const colors = { default: C.amber, lab_coat: C.bone, hazmat: C.greenLite, stealth: C.slate, command: C.amberLite, void_walker: C.violetLite, dr_voss: C.violet, eng_chen: C.teal, agent_k: C.steel };
      const c = colors[item.id] || C.amber;
      px(ctx, x - 4, y - 7, 8, 6, c);
      px(ctx, x - 4, y - 7, 8, 1, C.white);
      px(ctx, x - 1, y - 1, 2, 4, C.skin);
      px(ctx, x + 1, y - 1, 2, 4, C.skin);
    } else if (item.type === 'pip_skin') {
      px(ctx, x - 4, y - 6, 8, 8, C.ink);
      const colors = { default: C.cyan, golden: C.amber, prototype: C.teal, corrupted: C.rose, prime: C.violet };
      const c = colors[item.id] || C.cyan;
      circleFill(ctx, x, y, 3, c);
      px(ctx, x - 3, y - 5, 6, 1, c);
    } else {
      const icons = { scanner: '📡', gem_finder: '💎', sudo_boost: '⚡', fast_travel: '🚀' };
      font.draw(ctx, icons[item.id] || '⬆', x, y, { align: 'center', scale: 3 });
    }
  }

  _drawConfirm(ctx) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.72));
    const w = 280; const h = 70; const x = 52; const y = 73;
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, C.slate);
    px(ctx, x + 2, y + 2, w - 4, h - 4, withAlpha(C.navy, 0.98));
    hline(ctx, x + 3, y + 2, w - 6, C.rose);
    font.draw(ctx, 'CONFIRM PURCHASE?', x + 12, y + 10, { color: C.roseLite });
    font.drawWrapped(ctx, `Buy ${this.confirmItem.name} for ${this.confirmItem.price?.gems || 0}G + ${this.confirmItem.price?.sudo || 0}S?`, x + 12, y + 24, w - 24, { color: C.mist, lineHeight: 10, maxLines: 2 });
    const opts = ['YES', 'NO'];
    opts.forEach((label, i) => {
      const sel = i === 0;
      const bx = x + 40 + i * 180;
      px(ctx, bx, y + h - 24, 100, 16, sel ? withAlpha(C.rose, 0.18) : withAlpha(C.navy2, 0.8));
      px(ctx, bx, y + h - 24, 100, 1, sel ? C.roseLite : C.slate);
      font.draw(ctx, label, bx + 50, y + h - 19, { color: sel ? C.roseLite : C.mist, align: 'center' });
    });
  }
}

function circleFill(ctx, x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}
