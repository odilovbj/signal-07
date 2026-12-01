// Shop Scene — spend SUDO points and gems on skins, PIP chassis, characters
// and station upgrades. Gems are the premium currency: every gem item is a
// permanent unlock, while SUDO pays for field gear and consumable-grade perks.
import { C, withAlpha } from '../../art/palette.js';
import { px, hline, circleFill } from '../../art/pixel.js';
import { font } from '../../art/font.js';
import { PIP_SKINS } from '../pip.js';
import { OUTFITS } from '../player.js';

const SKINS = [
  { id: 'default', name: 'STANDARD', price: { gems: 0, sudo: 0 }, desc: 'Default field uniform. Amber jacket, steel pack, station trim.', type: 'skin' },
  { id: 'lab_coat', name: 'LAB COAT', price: { gems: 2, sudo: 80 }, desc: 'Clean white coat. Reads as research staff on every deck.', type: 'skin' },
  { id: 'hazmat', name: 'HAZMAT SUIT', price: { gems: 5, sudo: 220 }, desc: 'Sealed green suit. Built for rooms the station gave up on.', type: 'skin' },
  { id: 'stealth', name: 'STEALTH SUIT', price: { gems: 8, sudo: 420 }, desc: 'Matte dark weave. Vanishes against unlit bulkheads.', type: 'skin' },
  { id: 'command', name: 'COMMAND GEAR', price: { gems: 12, sudo: 700 }, desc: 'Officer variant. Deep amber plating with bone trim.', type: 'skin' },
  { id: 'void_walker', name: 'VOID WALKER', price: { gems: 20, sudo: 1200 }, desc: 'Phase-shifted violet shell. The premium field outfit.', type: 'skin' },
];

const PIP_SKINS_SHOP = [
  { id: 'default', name: 'STANDARD PIP', price: { gems: 0, sudo: 0 }, desc: 'Original survey drone. Cyan eye, steel chassis.', type: 'pip_skin' },
  { id: 'golden', name: 'GILDED PIP', price: { gems: 3, sudo: 140 }, desc: 'Gold-plated chassis. Warm amber hull and glow.', type: 'pip_skin' },
  { id: 'prototype', name: 'PROTOTYPE PIP', price: { gems: 6, sudo: 320 }, desc: 'Early teal model from the signal lab shelf.', type: 'pip_skin' },
  { id: 'corrupted', name: 'CORRUPTED PIP', price: { gems: 10, sudo: 520 }, desc: 'Glitched violet core. The eye still works. Mostly.', type: 'pip_skin' },
  { id: 'prime', name: 'PRIME PIP', price: { gems: 15, sudo: 900 }, desc: 'White-hot chassis. The final build PIP never shipped.', type: 'pip_skin' },
];

const CHARACTERS = [
  { id: 'ryn_kade', name: 'RYN KADE', price: { gems: 0, sudo: 0 }, desc: 'Junior Field Researcher. The assignment is yours.', type: 'character' },
  { id: 'dr_voss', name: 'DR. SERA VOSS', price: { gems: 25, sudo: 2200 }, desc: 'Chief Biologist. Violet field coat, bone trim.', type: 'character' },
  { id: 'eng_chen', name: 'ENGINEER CHEN', price: { gems: 20, sudo: 1900 }, desc: 'Systems Engineer. Teal coveralls, cyan trim.', type: 'character' },
  { id: 'agent_k', name: 'AGENT K-7', price: { gems: 30, sudo: 2600 }, desc: 'Network Operative. Slate blacks, rose signal line.', type: 'character' },
];

const UPGRADES = [
  { id: 'scanner', name: 'SIGNAL SCANNER', price: { gems: 5, sudo: 240 }, desc: 'Field surveys start with the carrier filter engaged.', type: 'upgrade' },
  { id: 'gem_finder', name: 'GEM RESONATOR', price: { gems: 10, sudo: 460 }, desc: 'Gems spawn twice as often and pulse brighter on the deck.', type: 'upgrade' },
  { id: 'sudo_boost', name: 'SUDO AMPLIFIER', price: { gems: 15, sudo: 640 }, desc: '+25% SUDO from every mission and challenge payout.', type: 'upgrade' },
  { id: 'fast_travel', name: 'SUBORBITAL LIFT', price: { gems: 8, sudo: 340 }, desc: 'Faster bulkhead transit between decks and nodes.', type: 'upgrade' },
];

export const SHOP_TABS = [
  { key: 'skins', label: 'SKINS', items: SKINS },
  { key: 'pip', label: 'PIP', items: PIP_SKINS_SHOP },
  { key: 'characters', label: 'CREW', items: CHARACTERS },
  { key: 'upgrades', label: 'UPGRADES', items: UPGRADES },
];

export class ShopScene {
  constructor(app, save) {
    this.app = app;
    this.save = save;
    this.tab = 0;
    this.sel = 0;
    this.time = 0;
    this.flash = 0;
    this.notice = '';
    this.noticeT = 0;
    this.confirmBuy = false;
    this.confirmItem = null;
    this.confirmChoice = 1;
    this.onPurchase = null;
  }

  get tabs() {
    return SHOP_TABS;
  }

  itemsForTab() {
    return SHOP_TABS[this.tab]?.items || [];
  }

  _say(text, color = C.amberLite) {
    this.notice = text;
    this.noticeColor = color;
    this.noticeT = 2.4;
  }

  update(dt, input, audio, blocked) {
    this.time += dt;
    this.flash = Math.max(0, this.flash - dt);
    if (this.noticeT > 0) this.noticeT -= dt;
    if (blocked) return null;

    if (this.confirmBuy) {
      if (input.wasPressed('left') || input.wasPressed('right')) {
        this.confirmChoice = this.confirmChoice === 0 ? 1 : 0;
        audio?.sfx('ui_move');
        return null;
      }
      if (input.wasPressed('cancel')) {
        this.confirmBuy = false;
        audio?.sfx('ui_back');
        return null;
      }
      if (input.wasPressed('confirm') || input.wasPressed('interact')) {
        if (this.confirmChoice === 0) {
          this._buy(this.confirmItem, audio);
        } else {
          audio?.sfx('ui_back');
        }
        this.confirmBuy = false;
        return null;
      }
      return null;
    }

    if (input.wasPressed('cancel') || input.wasPressed('archive')) {
      audio?.sfx('ui_back');
      return { close: true };
    }

    if (input.wasPressed('left')) {
      this.tab = (this.tab + SHOP_TABS.length - 1) % SHOP_TABS.length;
      this.sel = 0;
      audio?.sfx('ui_move');
      return null;
    }
    if (input.wasPressed('right')) {
      this.tab = (this.tab + 1) % SHOP_TABS.length;
      this.sel = 0;
      audio?.sfx('ui_move');
      return null;
    }

    const items = this.itemsForTab();
    if (input.wasPressed('up')) {
      this.sel = (this.sel + items.length - 1) % items.length;
      audio?.sfx('ui_move');
    }
    if (input.wasPressed('down')) {
      this.sel = (this.sel + 1) % items.length;
      audio?.sfx('ui_move');
    }

    if (input.wasPressed('confirm') || input.wasPressed('interact')) {
      const item = items[this.sel];
      if (!item) return null;
      if (this._isOwned(item)) {
        if (item.type === 'upgrade') {
          audio?.sfx('deny');
          this._say('UPGRADE ALREADY INSTALLED', C.tealLite);
          return null;
        }
        this._equip(item);
        this._say(`${item.name} EQUIPPED`, C.cyanBright);
        audio?.sfx('ui_confirm');
      } else {
        this.confirmBuy = true;
        this.confirmItem = item;
        this.confirmChoice = 1;
        audio?.sfx('hint');
      }
    }
    return null;
  }

  _isOwned(item) {
    if (item.type === 'skin') return (this.save.ownedSkins || []).includes(item.id);
    if (item.type === 'pip_skin') return (this.save.ownedPipSkins || []).includes(item.id);
    if (item.type === 'character') return (this.save.ownedCharacters || []).includes(item.id);
    if (item.type === 'upgrade') return (this.save.upgrades || []).includes(item.id);
    return false;
  }

  _isEquipped(item) {
    if (item.type === 'skin') return this.save.selectedSkin === item.id;
    if (item.type === 'pip_skin') return this.save.selectedPipSkin === item.id;
    if (item.type === 'character') return this.save.selectedCharacter === item.id;
    if (item.type === 'upgrade') return (this.save.upgrades || []).includes(item.id);
    return false;
  }

  _equip(item) {
    if (item.type === 'skin') this.save.selectedSkin = item.id;
    if (item.type === 'pip_skin') this.save.selectedPipSkin = item.id;
    if (item.type === 'character') this.save.selectedCharacter = item.id;
    if (item.type === 'upgrade') {
      if (!Array.isArray(this.save.upgrades)) this.save.upgrades = [];
      if (!this.save.upgrades.includes(item.id)) this.save.upgrades.push(item.id);
    }
    this.flash = 0.8;
  }

  _buy(item, audio) {
    const gems = item.price?.gems || 0;
    const sudo = item.price?.sudo || 0;
    if ((this.save.gems || 0) < gems || (this.save.sudoPoints || 0) < sudo) {
      audio?.sfx('deny');
      this._say('INSUFFICIENT FUNDS', C.rose);
      this.flash = 0.7;
      return false;
    }
    this.save.gems = (this.save.gems || 0) - gems;
    this.save.sudoPoints = (this.save.sudoPoints || 0) - sudo;
    const list = {
      skin: 'ownedSkins',
      pip_skin: 'ownedPipSkins',
      character: 'ownedCharacters',
      upgrade: 'upgrades',
    }[item.type];
    if (list) {
      if (!Array.isArray(this.save[list])) this.save[list] = [];
      if (!this.save[list].includes(item.id)) this.save[list].push(item.id);
    }
    this._equip(item);
    audio?.sfx('solve');
    this.flash = 1;
    this._say(`${item.name} ACQUIRED`, C.greenLite);
    this.onPurchase?.(item);
    return true;
  }

  _canAfford(item) {
    return (this.save.gems || 0) >= (item.price?.gems || 0) && (this.save.sudoPoints || 0) >= (item.price?.sudo || 0);
  }

  draw(ctx) {
    const t = this.time;
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.96));
    px(ctx, 8, 5, 368, 206, C.ink);
    px(ctx, 9, 6, 366, 204, C.slate);
    px(ctx, 10, 7, 364, 202, withAlpha(C.deep, 0.99));
    hline(ctx, 11, 7, 362, C.teal);
    for (const [bx, by, dx, dy] of [[11, 7, 1, 1], [373, 7, -1, 1], [11, 207, 1, -1], [373, 207, -1, -1]]) {
      px(ctx, dx > 0 ? bx : bx - 6, by, 7, 1, C.amber);
      px(ctx, bx, dy > 0 ? by : by - 6, 1, 7, C.amber);
    }
    font.draw(ctx, 'S.U.D.O. REQUISITIONS', 20, 13, { color: C.cyanBright });
    font.draw(ctx, `${this.save.sudoPoints || 0} SUDO`, 300, 13, { color: C.amberLite, align: 'right' });
    font.draw(ctx, `${this.save.gems || 0} GEMS`, 370, 13, { color: C.violetLite, align: 'right' });
    hline(ctx, 18, 23, 348, withAlpha(C.teal, 0.4));

    SHOP_TABS.forEach((tab, i) => {
      const x = 18 + i * 87;
      const selected = i === this.tab;
      px(ctx, x, 26, 84, 12, selected ? withAlpha(C.amber, 0.18) : withAlpha(C.navy, 0.5));
      if (selected) px(ctx, x, 26, 84, 1, C.amber);
      font.draw(ctx, tab.label, x + 42, 29, { color: selected ? C.amberLite : C.steelLite, align: 'center' });
    });
    hline(ctx, 18, 39, 348, withAlpha(C.slate, 0.5));

    const items = this.itemsForTab();
    const listX = 20;
    const listY = 46;
    items.forEach((item, i) => {
      const y = listY + i * 23;
      const selected = i === this.sel;
      const owned = this._isOwned(item);
      const equipped = this._isEquipped(item);
      px(ctx, listX, y, 176, 21, selected ? withAlpha(C.amber, 0.15) : withAlpha(C.navy, owned ? 0.62 : 0.42));
      if (selected) px(ctx, listX, y, 2, 21, C.amber);
      const head = owned ? (equipped ? C.cyanBright : C.mist) : this._canAfford(item) ? C.bone : C.slate2;
      font.draw(ctx, item.name, listX + 7, y + 4, { color: head, maxWidth: 130 });
      let priceStr;
      if (owned) priceStr = item.type === 'upgrade' ? 'INSTALLED' : equipped ? 'EQUIPPED' : 'OWNED';
      else priceStr = `${item.price.gems > 0 ? `${item.price.gems}G` : ''}${item.price.gems > 0 && item.price.sudo > 0 ? ' + ' : ''}${item.price.sudo > 0 ? `${item.price.sudo}S` : ''}`;
      font.draw(ctx, priceStr, listX + 170, y + 4, {
        color: owned ? C.greenLite : this._canAfford(item) ? C.amberLite : C.rose,
        align: 'right',
      });
      if (item.price.gems > 0) {
        this._drawGem(ctx, listX + 7, y + 14, C.violetLite, 1);
        font.draw(ctx, 'PREMIUM', listX + 14, y + 13, { color: withAlpha(C.violetLite, 0.75) });
      }
    });

    const item = items[this.sel];
    const dx = 204;
    const dy = 46;
    const dw = 162;
    const dh = 140;
    px(ctx, dx, dy, dw, dh, withAlpha(C.navy, 0.9));
    px(ctx, dx, dy, dw, 1, withAlpha(C.amber, 0.6));
    px(ctx, dx, dy, 3, dh, C.amber);

    if (item) {
      const owned = this._isOwned(item);
      const equipped = this._isEquipped(item);
      const canAfford = this._canAfford(item);
      font.draw(ctx, item.name, dx + 10, dy + 8, { color: owned ? C.cyanBright : canAfford ? C.bone : C.rose });
      font.drawWrapped(ctx, item.desc, dx + 10, dy + 22, dw - 20, { color: C.mist, lineHeight: 10, maxLines: 4 });
      px(ctx, dx + 10, dy + 60, dw - 20, 1, withAlpha(C.slate, 0.5));
      this._drawPreview(ctx, item, dx + dw / 2, dy + 92, owned || canAfford);
      px(ctx, dx + 10, dy + 116, dw - 20, 1, withAlpha(C.slate, 0.5));

      if (owned) {
        const label = item.type === 'upgrade' ? 'INSTALLED' : equipped ? 'ACTIVE LOADOUT' : 'E · EQUIP';
        font.draw(ctx, label, dx + 10, dy + 121, { color: equipped ? C.greenLite : C.cyan });
      } else {
        font.draw(ctx, `COST ${item.price.gems || 0}G + ${item.price.sudo || 0}S`, dx + 10, dy + 121, {
          color: canAfford ? C.amberLite : C.rose,
        });
        font.draw(ctx, canAfford ? 'E · PURCHASE' : 'LOCKED · EARN MORE', dx + 10, dy + 131, {
          color: canAfford ? C.cyan : C.slate2,
        });
      }
    }

    if (this.confirmBuy && this.confirmItem) this._drawConfirm(ctx);
    if (this.noticeT > 0) {
      const w = Math.min(280, font.measure(this.notice) + 20);
      px(ctx, 192 - w / 2, 176, w, 13, C.ink);
      px(ctx, 192 - w / 2, 176, w, 1, this.noticeColor || C.amber);
      font.draw(ctx, this.notice, 192, 179, { color: this.noticeColor || C.amber, align: 'center' });
    }
    font.draw(ctx, '← → TAB   ↑ ↓ SELECT   E BUY / EQUIP   ESC BACK', 192, 198, {
      color: C.slate2,
      align: 'center',
    });
  }

  _drawGem(ctx, x, y, color, scale = 1) {
    px(ctx, x + scale, y, 2 * scale, scale, color);
    px(ctx, x, y + scale, 4 * scale, scale, color);
    px(ctx, x + scale, y + 2 * scale, 2 * scale, scale, color);
  }

  _drawPreview(ctx, item, x, y, visible) {
    if (!visible) {
      font.draw(ctx, 'LOCKED', x, y - 4, { color: C.slate2, align: 'center', scale: 2 });
      return;
    }
    if (item.type === 'skin' || item.type === 'character') {
      const o = OUTFITS[item.id] || OUTFITS.default;
      px(ctx, x - 8, y - 12, 16, 24, C.ink);
      px(ctx, x - 5, y - 9, 10, 9, o.jacket);
      px(ctx, x - 5, y - 9, 10, 1, o.jacketL);
      px(ctx, x + 3, y - 9, 2, 9, o.jacketD);
      px(ctx, x - 1, y + 12, 2, 4, o.pants);
      px(ctx, x + 2, y + 12, 2, 4, o.pants);
      px(ctx, x - 5, y - 1, 3, 2, C.skin);
      px(ctx, x + 2, y - 1, 3, 2, C.skin);
      px(ctx, x - 4, y - 15, 8, 7, C.ink);
      px(ctx, x - 3, y - 14, 6, 5, C.skin);
      px(ctx, x - 3, y - 14, 6, 2, C.hairDark);
      px(ctx, x - 2, y - 11, 1, 1, C.ink);
      px(ctx, x + 1, y - 11, 1, 1, C.ink);
    } else if (item.type === 'pip_skin') {
      const sk = PIP_SKINS[item.id] || PIP_SKINS.default;
      circleFill(ctx, x, y - 2, 7, sk.hull);
      circleFill(ctx, x - 1, y - 3, 4, sk.hullTop);
      px(ctx, x - 4, y - 1, 9, 5, C.ink);
      px(ctx, x - 3, y, 7, 3, C.cyanBright);
      px(ctx, x - 2, y, 2, 1, C.white);
      px(ctx, x, y - 13, 1, 4, sk.fin);
      px(ctx, x - 10, y - 4, 2, 4, sk.fin);
      px(ctx, x + 8, y - 4, 2, 4, sk.fin);
      px(ctx, x - 5, y + 7, 10, 1, withAlpha(sk.glow, 0.6));
    } else {
      // upgrade glyphs
      if (item.id === 'scanner') {
        circleFill(ctx, x, y, 6, C.tealDeep);
        px(ctx, x - 1, y - 1, 3, 3, C.cyanBright);
        px(ctx, x + 2, y + 2, 6, 1, C.cyan);
        px(ctx, x + 4, y + 4, 1, 1, C.cyan);
      } else if (item.id === 'gem_finder') {
        this._drawGem(ctx, x - 3, y - 6, C.violetLite, 2);
        px(ctx, x - 1, y - 4, 1, 1, C.white);
      } else if (item.id === 'sudo_boost') {
        px(ctx, x - 1, y - 8, 4, 6, C.amberLite);
        px(ctx, x - 3, y - 2, 5, 1, C.amber);
        px(ctx, x - 4, y - 1, 4, 6, C.amberLite);
        px(ctx, x - 2, y + 5, 2, 2, C.amber);
      } else {
        px(ctx, x - 6, y - 4, 6, 2, C.cyan);
        px(ctx, x - 3, y, 6, 2, C.cyanBright);
        px(ctx, x, y + 4, 6, 2, C.cyan);
      }
    }
  }

  _drawConfirm(ctx) {
    px(ctx, 0, 0, 384, 216, withAlpha(C.ink, 0.74));
    const w = 286;
    const h = 76;
    const x = 49;
    const y = 70;
    px(ctx, x + 2, y + 3, w, h, withAlpha(C.ink, 0.7));
    px(ctx, x, y, w, h, C.ink);
    px(ctx, x + 1, y + 1, w - 2, h - 2, C.slate);
    px(ctx, x + 2, y + 2, w - 4, h - 4, withAlpha(C.navy, 0.99));
    hline(ctx, x + 3, y + 2, w - 6, C.rose);
    font.draw(ctx, 'CONFIRM REQUISITION', x + 12, y + 10, { color: C.roseLite });
    font.drawWrapped(
      ctx,
      `${this.confirmItem.name} — ${this.confirmItem.price.gems || 0} GEMS + ${this.confirmItem.price.sudo || 0} SUDO`,
      x + 12,
      y + 24,
      w - 24,
      { color: C.bone, lineHeight: 10, maxLines: 2 }
    );
    ['BUY', 'CANCEL'].forEach((label, i) => {
      const selected = i === this.confirmChoice;
      const bx = x + 44 + i * 150;
      px(ctx, bx, y + h - 28, 104, 16, selected ? withAlpha(C.rose, 0.2) : withAlpha(C.navy2, 0.8));
      px(ctx, bx, y + h - 28, 104, 1, selected ? C.roseLite : C.slate);
      font.draw(ctx, label, bx + 52, y + h - 23, { color: selected ? C.roseLite : C.mist, align: 'center' });
    });
    font.draw(ctx, '← → CHOOSE   E CONFIRM', x + w / 2, y + h + 6, { color: C.slate2, align: 'center' });
  }
}
