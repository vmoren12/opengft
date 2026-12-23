/**
 * Writing on a phone. The on-screen keyboard hides half the screen, so while a text is being
 * written the studio shrinks to the field in hand, right above the keyboard, and the gift moves
 * to the room that is left: what is typed is always in sight.
 */
import { clamp } from '../core/math.js';
import { t } from '../i18n/index.js';
import { $, $$, el, icon } from './dom.js';

const WRITABLE = 'input:not([type]), input[type=text], input[type=url], textarea';
const MIN_KEYBOARD = 120; // smaller changes are browser bars coming and going
const PATIENCE = 900; // how long to wait for a keyboard before assuming there is a real one
const PANEL = [204, 252];

export class Keyboard {
  constructor(app, studio) {
    this.app = app;
    this.studio = studio;
    this.panel = $('#studio');
    this.scroll = $('#studio .scroll');
    this.view = window.visualViewport;
    this.wide = matchMedia('(min-width: 900px) and (min-aspect-ratio: 1/1)');
    this.lying = matchMedia('(max-width: 899px) and (min-aspect-ratio: 6/5)');
    this.touch = matchMedia('(pointer: coarse)');
    this.guess = 0.4; // share of the screen the keyboard takes, until we have seen it
    this.build();
    this.panel.addEventListener('focusin', (event) => this.focus(event.target));
    this.panel.addEventListener('focusout', () => setTimeout(() => this.blur(), 60));
    this.panel.addEventListener('keydown', (event) => this.key(event));
    if (!this.view) return;
    this.view.addEventListener('resize', () => this.layout());
    this.view.addEventListener('scroll', () => this.layout());
  }

  build() {
    const button = (name, run) => {
      const node = el('button', { type: 'button', class: 'round' }, icon(name));
      node.addEventListener('click', run);
      return node;
    };
    this.prev = button('up', () => this.step(-1));
    this.next = button('down', () => this.step(1));
    this.done = el('button', { type: 'button', class: 'pill' });
    this.done.addEventListener('click', () => this.field && this.field.blur());
    this.bar = el('div', { class: 'typing-bar' }, this.prev, this.next, this.done);
    // Pressing these must not take the focus away: the keyboard would close and open again.
    for (const type of ['pointerdown', 'mousedown']) this.bar.addEventListener(type, (event) => event.preventDefault());
    this.panel.prepend(this.bar);
  }

  focus(target) {
    if (!this.view || !this.touch.matches || !target.matches(WRITABLE)) return;
    if (!this.field) {
      this.measure();
      this.since = performance.now();
    }
    this.field = target;
    this.prev.setAttribute('aria-label', t('studio.prevField'));
    this.next.setAttribute('aria-label', t('studio.nextField'));
    this.done.textContent = t('studio.done');
    const all = this.fields();
    this.prev.disabled = all[0] === target;
    this.next.disabled = all.at(-1) === target;
    this.layout();
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.layout(), PATIENCE + 20);
    // Once more after the browser has done its own scrolling.
    requestAnimationFrame(() => this.show());
  }

  blur() {
    if (!this.field || document.activeElement === this.field) return;
    if (this.panel.contains(document.activeElement) && document.activeElement.matches(WRITABLE)) return;
    const { field } = this;
    this.field = null;
    clearTimeout(this.timer);
    this.layout();
    this.show(field);
  }

  /** Height left above the keyboard, or 0 without one; before it appears, a guess, so that nothing jumps when it does. */
  room() {
    const { full } = this;
    const seen = this.view.height * this.view.scale;
    if (full - seen > MIN_KEYBOARD) {
      this.guess = 1 - seen / full;
      this.none = false;
      return seen;
    }
    if (performance.now() - this.since < PATIENCE && !this.none) return full * (1 - this.guess);
    this.none = true;
    return 0;
  }

  /** Some browsers shrink the page itself when the keyboard opens: remember its full height. */
  measure() {
    const { clientWidth: width, clientHeight: height } = document.documentElement;
    if (!this.field || width !== this.width) this.full = height;
    this.width = width;
    return height;
  }

  layout() {
    if (!this.view) return;
    const page = this.measure();
    const room = this.field ? this.room() : 0;
    const typing = room > 0;
    const compact = typing && !this.wide.matches;
    const root = document.documentElement.style;
    const top = typing ? this.view.offsetTop : 0;
    // On a phone lying down there is no room for anything but the field.
    const panel = room < 330 ? room : clamp(room * 0.5, ...PANEL);
    root.setProperty('--kb', `${typing ? Math.max(0, page - top - room) : 0}px`);
    root.setProperty('--typing-h', `${panel}px`);
    document.body.classList.toggle('typing', compact);
    this.app.typing = compact ? { top, height: this.lying.matches ? room : room - panel } : null;
    if (typing) this.show();
  }

  /** Brings the field, with its label, to the top of the panel. */
  show(field = this.field) {
    if (!field || !field.isConnected) return;
    const box = field.closest('.field') || field;
    const { scroll } = this;
    const from = scroll.getBoundingClientRect();
    const at = box.getBoundingClientRect();
    const margin = document.body.classList.contains('typing') ? 4 : Math.max(76, (from.height - at.height) / 2);
    scroll.scrollTop += at.top - from.top - margin;
  }

  fields() {
    return $$(WRITABLE, this.scroll).filter((node) => node.offsetParent && !node.readOnly);
  }

  step(by) {
    const all = this.fields();
    const to = all[all.indexOf(this.field) + by];
    if (to) to.focus({ preventScroll: true });
  }

  /** The key at the corner of the keyboard goes on to the next field instead of sending the form. */
  key(event) {
    if (event.key !== 'Enter' || event.isComposing || !this.touch.matches) return;
    if (!event.target.matches('input') || !event.target.matches(WRITABLE)) return;
    event.preventDefault();
    if (event.target.enterKeyHint === 'next' && !this.next.disabled) this.step(1);
    else event.target.blur();
  }
}
