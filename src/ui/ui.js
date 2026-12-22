/** Interface around the scene: top bar, hints, countdown, final actions and dialogs. */
import { load, save } from '../core/storage.js';
import { textOf } from '../design/texts.js';
import { LANGS, lang, onLangChange, setLang, t } from '../i18n/index.js';
import { AUTHOR, REPO_URL, VERSION } from '../config.js';
import { $, $$, copyText, el, icon, openDialog } from './dom.js';
import { renderQr } from './qr.js';
import { Studio } from './studio.js';
import { saveVoucher, voucherCanvas } from './voucher.js';

const GHOST = { duration: 1700, iterations: 2 };
const LANG_NAMES = { ca: 'Català', es: 'Castellano', en: 'English' };
const UNITS = { d: 86400, h: 3600, m: 60, s: 1 };

export class UI {
  /** mode: 'demo' (home), 'recipient' (shared link), 'test' (sender trying it) or 'studio' */
  constructor(app) {
    this.app = app;
    this.studio = new Studio(app, this);
    this.bindBar();
    this.bindFinal();
    this.bindDialogs();
    onLangChange(() => this.refreshTexts());
    this.refreshTexts();
    setInterval(() => this.lockTick(), 500);
  }

  bindBar() {
    const { app } = this;
    this.bindLang();
    $('#sound').addEventListener('click', () => {
      app.sound.ensure();
      app.sound.setEnabled(!app.sound.enabled);
      save('sound', app.sound.enabled ? '1' : '0');
      this.refreshSound();
    });
    $('#create').addEventListener('click', () => this.studio.open());
    $('#back-to-studio').addEventListener('click', () => this.studio.open());
    $('#onetap').addEventListener('click', () => app.exp && app.exp.autoAdvance());
    $('#lock-skip').addEventListener('click', () => {
      app.unlocked = true;
      this.lockTick();
    });
  }

  /** The language menu: a button with the current code and a list in the style of the app. */
  bindLang() {
    const button = $('#lang-open');
    const menu = $('#lang-menu');
    const items = LANGS.map((code) => {
      const item = el('button', { type: 'button', role: 'menuitemradio', lang: code, 'data-lang': code });
      item.append(LANG_NAMES[code], icon('check'));
      item.addEventListener('click', () => {
        setLang(code, { remember: true });
        toggle(false);
        button.focus();
      });
      return item;
    });
    const toggle = (open) => {
      menu.hidden = !open;
      button.setAttribute('aria-expanded', String(open));
      if (open) items[LANGS.indexOf(lang())].focus();
    };
    menu.append(...items);
    button.addEventListener('click', () => toggle(menu.hidden));
    menu.addEventListener('keydown', (event) => {
      const at = items.indexOf(document.activeElement);
      const next = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }[event.key];
      if (event.key === 'Escape') {
        toggle(false);
        button.focus();
      } else if (next !== undefined) items.at(next % items.length).focus();
      else return;
      event.preventDefault();
      event.stopPropagation();
    });
    addEventListener('pointerdown', (event) => {
      if (!menu.hidden && !event.target.closest('#lang')) toggle(false);
    });
    menu.addEventListener('focusout', (event) => {
      if (event.relatedTarget && !event.relatedTarget.closest('#lang')) toggle(false);
    });
  }

  bindFinal() {
    const { app } = this;
    $('#final-again').addEventListener('click', () => {
      this.hideFinal();
      app.restart();
    });
    $('#final-create').addEventListener('click', () => this.studio.open());
    $('#final-save').addEventListener('click', () => this.saveVoucher());
    $('#react-btn').addEventListener('click', () => this.toggleReactions());
    $$('#react .emo').forEach((button) =>
      button.addEventListener('click', () => this.react(button.textContent)),
    );
  }

  bindDialogs() {
    $('#about-open').addEventListener('click', () => openDialog($('#about')));
    $$('[data-donate]').forEach((button) =>
      button.addEventListener('click', () => {
        $('#about').close();
        openDialog($('#donate'));
      }),
    );
    $('#about-source').href = REPO_URL;
    $('#about-license').href = `${REPO_URL}/blob/main/LICENSE`;
    $('#about-author').href = AUTHOR.url;
    $('#about-author').textContent = AUTHOR.name;
    $('#touch-copy').addEventListener('click', async () => {
      this.toast(t((await copyText(location.href)) ? 'share.copied' : 'share.copyFail'));
    });
  }

  refreshTexts() {
    $('#lang-open').textContent = lang().toUpperCase();
    $('#lang-open').setAttribute('aria-label', `${t('ui.language')}: ${LANG_NAMES[lang()]}`);
    $$('[data-lang]').forEach((item) => item.setAttribute('aria-checked', String(item.dataset.lang === lang())));
    $('#about-version').textContent = t('about.version', { version: VERSION });
    this.refreshSound();
    this.studio.refreshLang();
    if (this.app.exp && this.mode) {
      this.greet();
      if (!$('#final').hidden) this.showFinal(this.app.exp.data);
    }
  }

  refreshSound() {
    const { enabled } = this.app.sound;
    $('#sound').setAttribute('aria-pressed', String(enabled));
    $('#sound').setAttribute('aria-label', t(enabled ? 'ui.soundOff' : 'ui.soundOn'));
  }

  setMode(mode) {
    this.mode = mode;
    document.body.dataset.mode = mode;
    $('#create').hidden = mode !== 'demo';
    $('#back-to-studio').hidden = mode !== 'test';
  }

  /** "Marta left you a gift": only while the box is untouched. */
  greet() {
    const show = this.mode === 'recipient' && this.app.exp.phase === 'bow' && !this.app.locked();
    const { data } = this.app.exp;
    $('#greet').hidden = !show;
    $('#greet-title').textContent = t('greet.title', data);
    $('#greet-sub').textContent = t('greet.sub', data);
  }

  /* ---- called by the scene ---- */

  onPhase(phase) {
    document.body.dataset.phase = phase;
    this.hideHintText();
    if (phase !== 'bow') document.body.classList.add('touched');
  }

  live(text) {
    const node = $('#live');
    node.textContent = '';
    setTimeout(() => {
      node.textContent = text;
    }, 50);
  }

  editText(slot) {
    this.studio.editText(slot);
  }

  openTag() {
    this.studio.openTag();
  }

  tapProp(view) {
    this.studio.tapProp(view);
  }

  tip(text) {
    const node = $('#flip-tip');
    clearTimeout(this.tipTimer);
    if (text) {
      node.textContent = text;
      this.tipTimer = setTimeout(() => node.classList.remove('on'), 6000);
    }
    node.classList.toggle('on', !!text);
  }

  /** A translucent fingertip that shows the next gesture. */
  ghost(hint, text) {
    const { app } = this;
    const a = app.toScreen(hint.from);
    const b = app.toScreen(hint.to);
    const dot = $('#ghost');
    const trail = $('#ghost-trail');
    const path = $('path', trail);
    const mx = (a.x + b.x) / 2 + (b.y - a.y) * 0.12;
    const my = (a.y + b.y) / 2 - (b.x - a.x) * 0.12;
    trail.setAttribute('viewBox', `0 0 ${app.width} ${app.height}`);
    path.setAttribute('d', `M${a.x},${a.y} Q${mx},${my} ${b.x},${b.y}`);
    dot.hidden = false;
    trail.toggleAttribute('hidden', false);
    const length = path.getTotalLength();
    path.style.strokeDasharray = `${length}`;
    const frames = [];
    for (let i = 0; i <= 20; i++) {
      const p = i / 20;
      const f = Math.min(1, Math.max(0, (p - 0.2) / 0.65));
      const k = f * f * (3 - 2 * f);
      const at = (from, mid, to) => (1 - k) ** 2 * from + 2 * (1 - k) * k * mid + k * k * to;
      const scale = p < 0.15 ? 1.25 - p : p > 0.9 ? 1.1 : 0.92;
      frames.push({
        transform: `translate(${at(a.x, mx, b.x)}px, ${at(a.y, my, b.y)}px) scale(${scale})`,
        opacity: p < 0.08 ? p / 0.08 : p > 0.88 ? (1 - p) / 0.12 : 1,
        offset: p,
      });
    }
    this.stopGhost();
    this.dotAnim = dot.animate(frames, GHOST);
    this.trailAnim = path.animate(
      [
        { strokeDashoffset: length, opacity: 0 },
        { strokeDashoffset: length, opacity: 0, offset: 0.2 },
        { strokeDashoffset: 0, opacity: 0.7, offset: 0.85 },
        { strokeDashoffset: 0, opacity: 0 },
      ],
      GHOST,
    );
    this.dotAnim.onfinish = () => this.hideGhost();
    if (text) this.showHintText(text);
  }

  stopGhost() {
    if (this.dotAnim) this.dotAnim.cancel();
    if (this.trailAnim) this.trailAnim.cancel();
  }

  hideGhost() {
    this.stopGhost();
    $('#ghost').hidden = true;
    $('#ghost-trail').toggleAttribute('hidden', true);
  }

  showHintText(text) {
    $('#hint-text').textContent = text;
    $('#hint').classList.add('on');
  }

  hideHintText() {
    $('#hint').classList.remove('on');
  }

  /* ---- the end ---- */

  showFinal(gift) {
    const final = $('#final');
    const cta = $('#final-cta');
    cta.hidden = !gift.url;
    $('#final-host').textContent = '';
    if (gift.url) {
      cta.href = gift.url;
      $('#final-cta-label').textContent = textOf(gift, 'cta') || t('ui.openGift');
      const host = new URL(gift.url).hostname.replace(/^www\./, '');
      $('#final-host').textContent = t('ui.opensAt', { host });
    }
    // Whoever receives a gift can reply, keep it and replay it, but never edit it.
    $('#final-react').hidden = this.mode !== 'recipient';
    $('#final-edit').hidden = this.mode === 'recipient';
    $('#final-create-label').textContent = t(this.mode === 'test' ? 'final.edit' : 'final.create');
    this.closeReactions();
    if (gift.secret && final.hidden) {
      setTimeout(() => {
        const { exp } = this.app;
        if (exp.phase === 'done' && !exp.envelope.unveiled) this.tip(t('tip.behind'));
      }, 1400);
    }
    $('#create').hidden = true;
    final.hidden = false;
    requestAnimationFrame(() => final.classList.add('on'));
  }

  /** Room the final buttons take at the bottom, in pixels; the card stays clear of it. */
  finalHeight(gift) {
    const inset = parseFloat(getComputedStyle($('#final')).paddingBottom) || 20;
    return inset + (gift.url ? 184 : 88);
  }

  hideFinal() {
    this.tip('');
    $('#final').classList.remove('on');
    $('#final').hidden = true;
    $('#create').hidden = this.mode !== 'demo';
  }

  toggleReactions() {
    const open = $('#react').classList.toggle('open');
    $('#react-btn').setAttribute('aria-expanded', String(open));
  }

  closeReactions() {
    $('#react').classList.remove('open');
    $('#react-btn').setAttribute('aria-expanded', 'false');
  }

  react(emoji) {
    const { from, title } = this.app.exp.data;
    const text = t('final.message', { emoji, from, title });
    this.closeReactions();
    if (navigator.share) navigator.share({ text }).catch(() => {});
    else window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener');
  }

  async saveVoucher() {
    const { style, data, photo } = this.app.exp;
    const saved = await saveVoucher(voucherCanvas(style, data, photo), this.app.quality.coarse);
    if (saved) this.toast(t('voucher.saved'));
  }

  /* ---- countdown ---- */

  lockTick() {
    const { app } = this;
    if (!app.exp) return;
    const previewing = this.studio.previewsLock();
    const show = previewing || app.locked();
    const box = $('#lock');
    if (box.hidden === show) {
      box.hidden = !show;
      if (show) this.hideHintText();
      this.greet();
      if (!show && this.wasLocked && !app.unlocked && this.mode !== 'studio') {
        this.toast(t('lock.open'));
        app.sound.chime();
        app.exp.kick(0.3, 0.3);
        app.exp.idleTime = 3;
      }
    }
    this.wasLocked = show;
    if (!show) return;
    const gift = previewing ? this.studio.gift() : app.exp.data;
    $('#lock-title').textContent = t('lock.title', gift);
    $('#lock-skip').hidden = this.mode !== 'test';
    let left = Math.max(0, Math.floor((gift.lock - Date.now()) / 1000));
    for (const [unit, seconds] of Object.entries(UNITS)) {
      $(`[data-u=${unit}]`).textContent = Math.floor(left / seconds);
      left %= seconds;
    }
  }

  /* ---- notices ---- */

  toast(text) {
    const node = $('#toast');
    node.textContent = text;
    node.classList.add('on');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => node.classList.remove('on'), 2800);
  }

  showBrokenLink() {
    openDialog($('#broken'));
  }

  /** On a computer, once per visit: this is meant to be touched. */
  remindTouch() {
    if (matchMedia('(any-pointer: coarse)').matches || sessionFlag('touch-note')) return;
    $('#touch-scan').hidden = !renderQr($('#touch-qr'), location.href);
    openDialog($('#touch-note'));
  }
}

function sessionFlag(name) {
  try {
    const seen = sessionStorage.getItem(`opengft-${name}`);
    sessionStorage.setItem(`opengft-${name}`, '1');
    return !!seen;
  } catch {
    return false;
  }
}

export const soundWasOn = () => load('sound') !== '0';
