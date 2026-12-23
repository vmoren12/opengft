/** The studio: where a gift is written, dressed and shared. */
import { clamp } from '../core/math.js';
import { readPhoto } from '../core/photo.js';
import { randomFor } from '../design/canvas.js';
import { cardColors, drawSignature, paintCard } from '../design/card-art.js';
import { LIMITS, cleanGift, safeUrl } from '../design/gift.js';
import { CARD_DESIGNS, CARD_PAPERS, STAMPS, TITLE_FONTS } from '../design/options.js';
import { PATTERNS } from '../design/patterns.js';
import { STYLES, STYLE_IDS } from '../design/styles.js';
import { TEXT_SIZES, TEXT_SLOTS, textOf } from '../design/texts.js';
import { resolveTheme } from '../design/theme.js';
import { styleSwatchCanvas } from '../design/wrap-art.js';
import { inEveryLang, lang, t } from '../i18n/index.js';
import { EFFECT_IDS } from '../scene/effects.js';
import { $, $$, el, icon, pathIcon } from './dom.js';
import { Keyboard } from './keyboard.js';
import { ShareDialog } from './share.js';

const OCCASIONS = [
  { id: 'generico', icon: 'regalo', set: { design: 'clasica', paper: 'auto', face: 'gloock', finish: 'mate', stamp: 'none', effect: 'confetti' } },
  { id: 'navidad', icon: 'abeto', set: { design: 'clasica', paper: 'auto', face: 'gloock', finish: 'foil', stamp: 'abeto', effect: 'stardust' } },
  { id: 'cumple', icon: 'tarta', set: { design: 'cartel', paper: 'sol', face: 'bagel', finish: 'mate', stamp: 'tarta', effect: 'streamers' } },
  { id: 'amor', icon: 'corazon', set: { design: 'deco', paper: 'rosa', face: 'gloock', finish: 'foil', stamp: 'corazon', effect: 'petals' } },
  { id: 'viaje', icon: 'avion', set: { design: 'pase', paper: 'niebla', face: 'hanken', finish: 'mate', stamp: 'avion', effect: 'confetti' } },
  { id: 'gracias', icon: 'sol', set: { design: 'postal', paper: 'salvia', face: 'caveat', finish: 'mate', stamp: 'sol', effect: 'petals' } },
  { id: 'porquesi', icon: 'estrella', set: { design: 'clasica', paper: 'sol', face: 'caveat', finish: 'mate', stamp: 'estrella', effect: 'confetti' } },
];

const ACCENTS = ['#e5173f', '#d6401f', '#a85f00', '#23694a', '#1467d8', '#6b4de0', '#d6247e', '#1c2333'];
/** Suggested colours; where each row goes is up to the data-cols of index.html. */
const COLORS = {
  cta: ACCENTS,
  paper: ['#e5173f', '#ff6a3d', '#f7b32b', '#2f9e6b', '#1f7fd1', '#6b4de0', '#e86bb5', '#1c2333', '#fdf8ef'],
  motif: ['#ffffff', '#f3dfae', '#1c2333', '#e5173f', '#f7b32b', '#2f9e6b', '#8fd3ff', '#ffb3cf'],
  ribbon: ['#dcb765', '#fdf8ef', '#e5173f', '#2f5a45', '#7fa6c4', '#23273a', '#ff8fb8'],
  seal: ['#d3a94f', '#f7f3ea', '#e5173f', '#2f5a45', '#1f7fd1', '#23273a', '#ff8fb8'],
  wax: ['#a3182d', '#c9952c', '#2f5a45', '#1d3f7a', '#6b4de0', '#23273a'],
  box: ['#e9dfcc', '#ffffff', '#b98d5f', '#f4c9c9', '#c4d6e4', '#23273a'],
  lidc: ['#5a1626', '#c9952c', '#2f5a45', '#1d3f7a', '#23273a', '#ffffff'],
  box1c: ['#5a1626', '#c9952c', '#2f5a45', '#1d3f7a', '#23273a', '#ffffff'],
  box2c: ['#5a1626', '#c9952c', '#2f5a45', '#1d3f7a', '#23273a', '#ffffff'],
  env: ['#efe6d6', '#ffffff', '#c79c6c', '#f6d1cf', '#cfe0d2', '#232f5a'],
  tag: ['#f3ead9', '#ffffff', '#c79c6c', '#f6d1cf', '#cfe0d2', '#e5173f', '#23273a'],
  tagink: ['#1c1014', '#5a1626', '#14342b', '#1d2c5a', '#e5173f', '#fdf8ef'],
  cord: ['#c9a56a', '#fdf8ef', '#e5173f', '#2f5a45', '#7fa6c4', '#23273a'],
  bg: ['#ffffff', '#ff8f6b', '#c9f0dd', '#e3d8ff', '#e5173f', '#14342b'],
  ink: ['#1c1014', '#5a1626', '#14342b', '#1d2c5a', '#fdf8ef'],
  acc: ['#e5173f', '#c9952c', '#1f7fd1', '#2f9e6b', '#6b4de0', '#ff6a3d', '#ffffff'],
};

/** Which side of the gift to show while something is being edited. */
const VIEW_OF_COLOR = {
  seal: 'sello', wax: 'sobre', box: 'caja', lidc: 'tapa', box1c: 'caja', box2c: 'caja', env: 'sobre', tag: 'etiqueta', tagink: 'etiqueta', cord: 'etiqueta',
  bg: 'carta', ink: 'carta', acc: 'carta',
};
const VIEW_OF_SLOT = {
  tag1: 'etiqueta', tag3: 'etiqueta2', ring: 'sello', box1: 'caja', box2: 'caja',
  lid: 'tapa', brand: 'tapa', seal: 'sello', cta: 'boton', bhead: 'reverso', foil: 'reverso', btext: 'reverso',
};
const VIEW_OF_FIELD = {
  title: 'carta', msg: 'carta', finish: 'carta', hand: 'carta', tz: 'carta', secret: 'reverso',
  pt: 'regalo', rw: 'regalo', rf: 'regalo', pf: 'regalo', locked: 'regalo', lock: 'regalo', nobrand: 'tapa', hastag: 'etiqueta',
};
/** Every section, in the order the gift is opened, and what it shows on arrival. */
const HOME = {
  'p-paper': 'regalo', 'p-ribbon': 'regalo', 'p-seal': 'sello', 'p-box': 'tapa', 'p-env': 'sobre', tag: 'etiqueta',
  'c-msg': 'carta', 'c-photo': 'carta', 'c-design': 'carta', 'c-color': 'carta', 'c-back': 'reverso', 'c-open': 'carta',
};
const SECTIONS = Object.keys(HOME);
const FLIP = { caja: 'tapa', tapa: 'caja', carta: 'reverso', boton: 'reverso', reverso: 'carta', etiqueta: 'etiqueta2', etiqueta2: 'etiqueta' };
const TEXT_FIELDS = ['to', 'from', 'title', 'msg', 'url', 'secret', 'pt'];
const RADIOS = { finish: 'mate', hand: 'fina', tz: '1', rf: 'satin', pf: 'satin', rw: '1' };
const MAX_SIGNATURE_POINTS = 340;

export class Studio {
  constructor(app, ui) {
    this.app = app;
    this.ui = ui;
    this.tab = 'papel';
    this.sub = { p: 'p-paper', c: 'c-msg' };
    this.pickers = [];
    this.share = new ShareDialog(app, ui);
  }

  get draft() {
    return this.app.draft;
  }

  gift() {
    return cleanGift({ ...this.draft, lang: lang() });
  }

  previewsLock() {
    return this.ui.mode === 'studio' && this.where() === 'c-open' && this.draft.lock > Date.now();
  }

  /* ---- open and close ---- */

  open() {
    if (this.app.recipient) return;
    const { app, ui } = this;
    ui.hideFinal();
    ui.hideGhost();
    ui.hideHintText();
    if (!this.form) this.build();
    ui.setMode('studio');
    app.enterStudio();
    this.fillForm();
    $('#studio').hidden = false;
    requestAnimationFrame(() => $('#studio').classList.add('on'));
    this.sync();
    this.showTab(this.tab);
  }

  close() {
    $('#studio').classList.remove('on');
    $('#view-name').hidden = true;
    setTimeout(() => {
      if (this.ui.mode !== 'studio') $('#studio').hidden = true;
    }, 350);
  }

  tryIt() {
    this.readForm();
    this.app.startTest();
    this.close();
  }

  fillForm() {
    const { draft, form } = this;
    for (const name of TEXT_FIELDS) form[name].value = draft[name] || '';
    form.nobrand.checked = !!draft.nobrand;
    form.hastag.checked = !draft.notag;
    form.locked.checked = !!draft.lock;
    form.lock.value = draft.lock ? localTime(draft.lock) : '';
    $('#lock-field').hidden = !draft.lock;
    $('#msg-count').textContent = `${form.msg.value.length}/${LIMITS.msg}`;
    this.renderPhoto();
  }

  /* ---- construction ---- */

  build() {
    const node = $('#studio-form');
    this.form = node.elements;
    this.buildPickers();
    this.buildColors();
    this.buildTexts();
    this.setupPad();
    this.keyboard = new Keyboard(this.app, this);

    node.addEventListener('input', (event) => {
      const { name } = event.target;
      if (!name || name === 'photo') return;
      this.readForm();
      this.sync();
      this.changed(name === 'rw' || name === 'pt' || name === 'hastag');
      this.look(this.viewOfField(name));
    });
    node.addEventListener('focusin', (event) => this.look(this.viewOfField(event.target.name)));
    node.addEventListener('submit', (event) => {
      event.preventDefault();
      this.readForm();
      this.submit();
    });
    $('#studio-next').addEventListener('click', () => this.openSection(this.nextSection()));
    $('#view-name').addEventListener('click', () => this.turn());
    $$('[data-sub]').forEach((chip) => chip.addEventListener('click', () => this.openSection(chip.dataset.sub)));
    $$('[data-tab]').forEach((tab, i, tabs) => {
      tab.addEventListener('click', () => this.showTab(tab.dataset.tab));
      tab.addEventListener('keydown', (event) => {
        const step = { ArrowRight: 1, ArrowLeft: -1 }[event.key];
        if (!step) return;
        const next = tabs[(i + step + tabs.length) % tabs.length];
        next.focus();
        next.click();
      });
    });
    this.form.url.addEventListener('blur', () => this.checkUrl());
    this.form.photo.addEventListener('change', (event) => this.pickPhoto(event.target.files[0]));
    $('#photo-remove').addEventListener('click', () => this.setPhoto(null));
    $('#effect-play').addEventListener('click', () => this.app.demoEffect(this.draft.effect || 'confetti'));
    $('#studio-try').addEventListener('click', () => this.tryIt());
    $('#studio-close').addEventListener('click', () => {
      this.app.leaveStudio();
      this.close();
    });
    this.refreshLang();
  }

  /** Fills a container with one button per option and keeps it in step with the draft. */
  picker(selector, { ids, field, label, render, view, onPick, rebuild }) {
    const root = $(selector);
    const buttons = ids.map((id) => {
      const button = render(id);
      button.type = 'button';
      button.dataset.v = id;
      button.setAttribute('aria-pressed', 'false');
      button.addEventListener('click', () => {
        if (onPick) onPick(id);
        else this.draft[field] = id;
        this.sync();
        this.changed(rebuild);
        this.look(view);
      });
      return button;
    });
    root.append(...buttons);
    this.pickers.push({ buttons, field, label, fallback: ids[0] });
  }

  buildPickers() {
    const named = (cls, ...content) => el('button', { class: cls }, ...content, el('span', { class: 'label' }));
    const ids = (list) => list.map((option) => option.id);
    this.picker('#occasions', {
      ids: ids(OCCASIONS),
      field: 'occasion',
      label: (id) => t(`occasion.${id}.0`),
      render: (id) => named('chip soft', pathIcon(STAMPS[OCCASIONS.find((o) => o.id === id).icon])),
      onPick: (id) => this.applyOccasion(id),
      view: 'carta',
    });
    this.picker('#designs', {
      ids: ids(CARD_DESIGNS),
      field: 'design',
      label: (id) => t(`design.${id}`),
      render: () => named('thumb soft', el('canvas')),
      view: 'carta',
    });
    this.picker('#faces', {
      ids: ids(TITLE_FONTS),
      field: 'face',
      label: (id) => t(`font.${id}`),
      render: (id) => {
        const button = named('face soft');
        const font = TITLE_FONTS.find((f) => f.id === id);
        button.style.fontFamily = font.f;
        button.style.fontWeight = font.w || '400';
        return button;
      },
      view: 'carta',
    });
    this.picker('#stamps', {
      ids: Object.keys(STAMPS),
      field: 'stamp',
      label: (id) => t(`stamp.${id}`),
      render: (id) => el('button', { class: 'icon-pick soft' }, pathIcon(STAMPS[id])),
      view: 'carta',
    });
    this.picker('#bstamps', {
      ids: ['auto', ...Object.keys(STAMPS)],
      field: 'bstamp',
      label: (id) => (id === 'auto' ? t('studio.backStampAuto') : t(`stamp.${id}`)),
      render: (id) =>
        el('button', { class: `icon-pick soft ${id === 'auto' ? 'auto' : ''}` }, id === 'auto' ? icon('match') : pathIcon(STAMPS[id])),
      view: 'reverso',
    });
    this.picker('#swatches', {
      ids: STYLE_IDS,
      field: 'style',
      label: (id) => t(`style.${id}.0`),
      render: (id) => {
        const art = el('span', { class: 'swatch-img' }, styleSwatchCanvas(STYLES[id], 224));
        return named('swatch', art);
      },
      view: 'regalo',
      rebuild: true,
    });
    this.picker('#patterns', {
      ids: ids(PATTERNS),
      field: 'pattern',
      label: (id) => t(`pattern.${id}`),
      render: () => named('tile soft', el('canvas')),
      view: 'regalo',
      rebuild: true,
    });
    this.picker('#effects', {
      ids: EFFECT_IDS,
      field: 'effect',
      label: (id) => t(`effect.${id}.0`),
      render: (id) => named('effect soft', icon(id)),
      onPick: (id) => {
        this.draft.effect = id;
        this.app.demoEffect(id);
      },
    });
  }

  buildColors() {
    for (const root of $$('[data-cols]')) {
      for (const key of root.dataset.cols.split(' ')) {
        root.append(el('fieldset', { class: 'tight' }, el('legend', { class: 'legend' }), this.colorRail(key)));
      }
    }
  }

  colorRail(key) {
    const rail = el('div', { class: 'rail', 'data-col': key });
    const dot = (value, fill, cls = '') => {
      const button = el('button', { type: 'button', class: `dot soft ${cls}`, 'data-c': value }, el('i'));
      button.firstChild.style.background = fill;
      button.addEventListener('click', () => this.pickColor(key, value));
      rail.append(button);
    };
    dot('', '', 'adapt');
    if (key === 'bg') {
      for (const paper of CARD_PAPERS.filter((p) => p.bg)) dot(`p:${paper.id}`, paper.bg);
    }
    COLORS[key].forEach((color) => dot(color, color));
    const input = el('input', { type: 'color', value: COLORS[key][0] });
    input.addEventListener('input', (event) => {
      event.stopPropagation();
      this.pickColor(key, input.value);
    });
    rail.append(el('label', { class: 'dot soft own' }, el('i'), input));
    return rail;
  }

  buildTexts() {
    for (const root of $$('[data-texts]')) {
      for (const slot of root.dataset.texts.split(' ')) {
        const { max, block } = TEXT_SLOTS[slot];
        const input = block
          ? el('textarea', { id: `x-${slot}`, maxlength: max, rows: 2, enterkeyhint: 'enter' })
          : el('input', { id: `x-${slot}`, maxlength: max, enterkeyhint: 'done' });
        const undo = el('button', { type: 'button', class: 'undo' }, icon('again'));
        const label = el('label', { for: `x-${slot}` });
        const field = el('div', { class: 'field tx', 'data-slot': slot }, label, el('div', { class: 'tx-box' }, input, undo));
        if (block) field.append(el('div', { class: 'tx-style' }, this.sizeButtons(slot), this.colorRail(block)));
        input.addEventListener('input', (event) => {
          event.stopPropagation();
          this.setText(slot, input.value);
        });
        input.addEventListener('focus', () => {
          this.look(VIEW_OF_SLOT[slot] || 'carta');
        });
        undo.addEventListener('click', () => {
          this.setText(slot, null);
          input.value = textOf(this.gift(), slot);
          input.focus();
        });
        root.append(field);
      }
    }
  }

  /** Four letters that grow: the size of a phrase. */
  sizeButtons(slot) {
    const buttons = TEXT_SIZES.map((_, size) => {
      const button = el('button', { type: 'button', 'data-size': size }, 'A');
      button.addEventListener('click', () => {
        this.draft.ts = { ...this.draft.ts, [slot]: size };
        this.syncTexts();
        this.changed();
        this.look(VIEW_OF_SLOT[slot]);
      });
      return button;
    });
    return el('div', { class: 'sizes', role: 'group' }, ...buttons);
  }

  /* ---- language ---- */

  refreshLang() {
    if (!this.form) return;
    for (const { buttons, label } of this.pickers) {
      for (const button of buttons) {
        const text = label(button.dataset.v);
        const node = $('.label', button);
        if (node) node.textContent = text;
        else {
          button.setAttribute('aria-label', text);
          button.title = text;
        }
      }
    }
    for (const rail of $$('[data-col]')) {
      const name = t(`color.${rail.dataset.col}`);
      if (rail.previousElementSibling?.tagName === 'LEGEND') rail.previousElementSibling.textContent = name;
      for (const button of $$('button', rail)) {
        const value = button.dataset.c;
        const text = !value
          ? t('studio.match', { name })
          : `${name}: ${value.startsWith('p:') ? t(`cardPaper.${value.slice(2)}`) : value}`;
        button.setAttribute('aria-label', text);
        button.title = text;
        if (!value) button.firstChild.textContent = t('studio.auto');
      }
      $('.own', rail).title = t('studio.otherShort');
      $('.own input', rail).setAttribute('aria-label', t('studio.other', { name }));
    }
    for (const field of $$('.field.tx')) {
      const name = t(`slot.${field.dataset.slot}`);
      $('label', field).textContent = name;
      $('.undo', field).setAttribute('aria-label', t('studio.restore', { name }));
      for (const button of $$('[data-size]', field)) {
        const size = t(`studio.sizes.${button.dataset.size}`);
        button.setAttribute('aria-label', `${name}: ${size}`);
        button.title = size;
      }
    }
    this.sync();
    if (this.ui.mode === 'studio') {
      this.app.rebuildPreview();
      this.arrive();
    }
  }

  /* ---- navigation ---- */

  showTab(id) {
    this.tab = id;
    $$('[data-tab]').forEach((tab) => {
      const on = tab.dataset.tab === id;
      tab.setAttribute('aria-selected', String(on));
      tab.tabIndex = on ? 0 : -1;
    });
    $$('[data-pane]').forEach((pane) => {
      pane.hidden = pane.dataset.pane !== id;
    });
    // The tag and the card carry the same names: there is only one pair of fields, and it moves along.
    const names = $(`[data-names=${id}]`);
    if (names) names.append($('#names'));
    this.arrive();
  }

  /** Goes straight to a section, whatever tab it is in. */
  openSection(id) {
    if (id === 'tag') return this.showTab('etiqueta');
    this.showSub(id);
    this.showTab(id.startsWith('p') ? 'papel' : 'tarjeta');
  }

  nextSection() {
    return SECTIONS[SECTIONS.indexOf(this.where()) + 1];
  }

  showSub(id) {
    const group = id.split('-')[0];
    this.sub[group] = id;
    $$(`[data-subs="${group}"] [data-sub]`).forEach((chip) =>
      chip.setAttribute('aria-pressed', String(chip.dataset.sub === id)),
    );
    $$(`[data-subpane^="${group}-"]`).forEach((pane) => {
      pane.hidden = pane.dataset.subpane !== id;
    });
  }

  arrive() {
    const next = this.nextSection();
    const button = $('#studio-next');
    button.hidden = !next;
    if (next) button.replaceChildren(t('studio.next', { name: this.sectionName(next) }), icon('next'));
    $('#studio .scroll').scrollTop = 0;
    this.refreshPane();
    this.look(this.homeView());
  }

  sectionName(id) {
    const label = $(id === 'tag' ? '[data-tab=etiqueta] span' : `[data-sub=${id}] span`);
    return label.textContent;
  }

  /** The section on screen. */
  where() {
    if (this.tab === 'papel') return this.sub.p;
    return this.tab === 'etiqueta' ? 'tag' : this.sub.c;
  }

  homeView() {
    const where = this.where();
    return where === 'c-open' && this.draft.lock ? 'regalo' : HOME[where];
  }

  viewOfField(name) {
    if (name === 'to') return this.tab === 'etiqueta' ? 'etiqueta' : 'carta';
    if (name === 'from') return this.tab === 'etiqueta' ? 'etiqueta2' : 'carta';
    return VIEW_OF_FIELD[name];
  }

  look(view) {
    if (!view || this.ui.mode !== 'studio') return;
    if (view.startsWith('etiqueta') && this.draft.notag) view = 'regalo';
    document.body.dataset.view = view;
    if (this.app.view !== view) this.app.setStudioView(view);
    $('#cta-demo').textContent = textOf(this.gift(), 'cta') || t('ui.openGift');
    this.nameView();
  }

  /** Says what is being shown above the panel; a tap on it turns it over. */
  nameView() {
    const { view } = this.app;
    const node = $('#view-name');
    const turns = !!FLIP[view] || view === 'sobre';
    node.hidden = !view || view === 'boton' || this.previewsLock();
    node.disabled = !turns;
    $('span', node).textContent = t(`view.${view}`);
    $('.icon', node).toggleAttribute('hidden', !turns);
    node.setAttribute('aria-label', turns ? `${t(`view.${view}`)}. ${t('studio.turn')}` : t(`view.${view}`));
  }

  turn() {
    const { exp } = this.app;
    if (exp && exp.cardView) this.tapProp(exp.cardView);
  }

  /** A tap on the 3D preview: turn it over, or look at the other part of the box. */
  tapProp(view) {
    if (view.fam === 'sello') return;
    this.app.sound.whoosh(0.3);
    if (view.fam === 'sobre') view.side++;
    else this.look(FLIP[view.kind]);
  }

  /** A tap on a text of the 3D card: go to its field. */
  editText(slot) {
    const focus = (input) => {
      input.focus({ preventScroll: true });
      this.keyboard.show(input);
      input.select();
    };
    if (slot === 'sig') return this.reveal($('#pad'));
    if (slot === 'bstamp') return this.reveal($('#bstamps'));
    const input = $({ title: '#f-title', msg: '#f-msg', sign: '#f-from' }[slot] || `#x-${slot}`);
    this.reveal(input);
    focus(input);
  }

  /** Opens the tab, section and fold a control lives in. */
  reveal(node) {
    const pane = node.closest('[data-subpane]');
    const fold = node.closest('details');
    if (fold) fold.open = true;
    if (node.closest('#names') && this.tab === 'etiqueta') return;
    this.openSection(pane ? pane.dataset.subpane : 'c-msg');
  }

  /* ---- draft ---- */

  readForm() {
    const { form } = this;
    const picked = Object.fromEntries(
      Object.entries(RADIOS).map(([name, initial]) => [name, form[name].value || initial]),
    );
    this.app.draft = {
      ...this.draft,
      ...Object.fromEntries(TEXT_FIELDS.map((name) => [name, form[name].value])),
      ...picked,
      tz: Number(picked.tz),
      rw: Number(picked.rw),
      nobrand: form.nobrand.checked,
      notag: !form.hastag.checked,
      lock: this.readLock(),
    };
    $('#msg-count').textContent = `${form.msg.value.length}/${LIMITS.msg}`;
    if (!$('#url-error').hidden) this.checkUrl();
  }

  readLock() {
    const { form } = this;
    $('#lock-field').hidden = !form.locked.checked;
    if (!form.locked.checked) return 0;
    if (!form.lock.value) {
      const tomorrow = new Date(Date.now() + 864e5);
      tomorrow.setHours(9, 0, 0, 0);
      form.lock.value = localTime(+tomorrow);
    }
    return Date.parse(form.lock.value) || 0;
  }

  setText(slot, value) {
    const tx = { ...this.draft.tx };
    if (value === null || value === TEXT_SLOTS[slot].def(this.gift())) delete tx[slot];
    else tx[slot] = value;
    this.draft.tx = tx;
    this.changed();
    this.look(VIEW_OF_SLOT[slot] || 'carta');
  }

  pickColor(key, value) {
    const col = { ...this.draft.col };
    if (key === 'bg') {
      const preset = !value || value.startsWith('p:');
      this.draft.paper = value && preset ? value.slice(2) : 'auto';
      if (preset) for (const own of ['bg', 'ink', 'acc']) delete col[own];
      else col.bg = value;
    } else if (value) col[key] = value;
    else delete col[key];
    this.draft.col = col;
    this.markColors();
    this.look(VIEW_OF_COLOR[key] || 'regalo');
    this.changed();
  }

  applyOccasion(id) {
    const { draft, form } = this;
    const { set } = OCCASIONS.find((o) => o.id === id);
    // Only replace texts the sender has not written themselves.
    const suggested = (index) =>
      OCCASIONS.flatMap((o) => inEveryLang(`occasion.${o.id}.${index}`));
    for (const [name, index] of [['title', 1], ['msg', 2]]) {
      const current = form[name].value.trim();
      if (!current || suggested(index).includes(current)) form[name].value = t(`occasion.${id}.${index}`);
    }
    // The icon on the back follows the theme until another one is picked.
    Object.assign(draft, { bstamp: id === 'generico' ? 'regalo' : 'auto' }, set, { occasion: id });
    draft.col = { ...draft.col };
    for (const own of ['bg', 'ink', 'acc']) delete draft.col[own];
    for (const input of $$('input[name=finish]')) input.checked = input.value === set.finish;
    this.readForm();
    this.app.sound.ensure();
    this.app.sound.glint();
  }

  /** Reflects the draft in every control. */
  sync() {
    if (!this.form) return;
    const { draft } = this;
    for (const { buttons, field, fallback } of this.pickers) {
      const value = draft[field] || (field === 'occasion' ? null : fallback);
      for (const button of buttons) button.setAttribute('aria-pressed', String(button.dataset.v === value));
    }
    for (const [name, initial] of Object.entries(RADIOS)) {
      for (const input of $$(`input[name=${name}]`)) input.checked = input.value === String(draft[name] ?? initial);
    }
    $('#tag-fields').hidden = !!draft.notag;
    $('#pt-field').hidden = draft.pattern !== 'texto';
    $('#style-note').textContent = t(`style.${draft.style}.1`);
    $('#effect-note').textContent = t(`effect.${draft.effect || 'confetti'}.1`);
    this.markColors();
    this.syncTexts();
  }

  markColors() {
    const { col = {}, paper = 'auto' } = this.draft;
    for (const rail of $$('[data-col]')) {
      const key = rail.dataset.col;
      const value = col[key] || (key === 'bg' && paper !== 'auto' ? `p:${paper}` : '');
      let found = false;
      for (const button of $$('button', rail)) {
        const on = button.dataset.c === value;
        found ||= on;
        button.setAttribute('aria-pressed', String(on));
      }
      const own = $('.own', rail);
      own.setAttribute('aria-pressed', String(!found));
      own.firstChild.style.background = found ? '' : value;
    }
  }

  syncTexts() {
    const gift = this.gift();
    for (const field of $$('.field.tx')) {
      const { slot } = field.dataset;
      const { on } = TEXT_SLOTS[slot];
      const input = $(`#x-${slot}`);
      const size = this.draft.ts?.[slot] ?? 1;
      for (const button of $$('[data-size]', field)) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.size) === size));
      }
      field.hidden = !!(on && !on(gift));
      if (document.activeElement !== input) input.value = textOf(gift, slot);
      $('.undo', field).hidden = !(this.draft.tx && Object.hasOwn(this.draft.tx, slot));
    }
  }

  /** Saves the draft and refreshes the preview. rebuild: the box itself has changed. */
  changed(rebuild = false) {
    const { app } = this;
    app.saveDraft();
    clearTimeout(this.previewTimer);
    const onBox = (app.view || 'regalo') === 'regalo';
    this.previewTimer = setTimeout(() => app.previewChanged(), onBox ? (rebuild ? 120 : 260) : 70);
    this.refreshPane();
  }

  refreshPane() {
    clearTimeout(this.paneTimer);
    this.paneTimer = setTimeout(() => {
      if (this.tab === 'tarjeta') {
        this.paintDesigns();
        this.drawPad();
      }
      if (this.tab === 'papel') this.paintPatterns();
    }, 50);
    this.syncTexts();
  }

  paintDesigns() {
    const gift = this.gift();
    const theme = resolveTheme(gift);
    const photo = this.app.draftPhoto && this.app.draftPhoto.img;
    for (const thumb of $$('#designs .thumb')) {
      const canvas = $('canvas', thumb);
      const g = canvas.getContext('2d');
      const variant = { ...gift, design: thumb.dataset.v, thumb: 1 };
      canvas.width = 210;
      canvas.height = 294;
      g.scale(210 / 900, 210 / 900);
      paintCard(g, theme, variant, photo, cardColors(theme, variant), false);
    }
  }

  paintPatterns() {
    const gift = this.gift();
    for (const tile of $$('#patterns .tile')) {
      const theme = resolveTheme({ ...gift, pattern: tile.dataset.v });
      const canvas = $('canvas', tile);
      const g = canvas.getContext('2d');
      canvas.width = canvas.height = 150;
      g.fillStyle = theme.paper.base;
      g.fillRect(0, 0, 150, 150);
      theme.drawPattern(g, 150, 150, 210, randomFor(9));
    }
  }

  /* ---- signature ---- */

  setupPad() {
    const canvas = $('#pad canvas');
    let stroke = null;
    const points = () => this.draft.sig.reduce((sum, line) => sum + line.length, 0);
    const at = (event) => {
      const box = canvas.getBoundingClientRect();
      return [
        Math.round(clamp(((event.clientX - box.left) / box.width) * 255, 0, 255)),
        Math.round(clamp(((event.clientY - box.top) / box.height) * 102, 0, 102)),
      ];
    };
    const finish = () => {
      if (!stroke) return;
      stroke = null;
      this.changed();
    };
    canvas.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.draft.sig ||= [];
      if (points() > MAX_SIGNATURE_POINTS - 10) return this.ui.toast(t('studio.signFull'));
      canvas.setPointerCapture(event.pointerId);
      stroke = [at(event)];
      this.draft.sig.push(stroke);
      this.drawPad();
    });
    canvas.addEventListener('pointermove', (event) => {
      if (!stroke) return;
      const events = event.getCoalescedEvents ? event.getCoalescedEvents() : [];
      for (const moved of events.length ? events : [event]) {
        const p = at(moved);
        const last = stroke[stroke.length - 1];
        const far = Math.hypot(p[0] - last[0], p[1] - last[1]) >= 4;
        if (far && points() < MAX_SIGNATURE_POINTS) stroke.push(p);
      }
      this.drawPad();
    });
    canvas.addEventListener('pointerup', finish);
    canvas.addEventListener('pointercancel', finish);
    $('#sig-clear').addEventListener('click', () => {
      this.draft.sig = [];
      this.drawPad();
      this.changed();
    });
  }

  drawPad() {
    const canvas = $('#pad canvas');
    const width = canvas.clientWidth * 2;
    const sig = this.draft.sig || [];
    if (!width) return;
    canvas.width = width;
    canvas.height = Math.round(width * 0.4);
    drawSignature(canvas.getContext('2d'), sig, 0, 0, width, getComputedStyle($('#pad')).color);
    $('#pad').classList.toggle('has', sig.length > 0);
  }

  /* ---- photo ---- */

  async pickPhoto(file) {
    this.form.photo.value = '';
    if (!file) return;
    try {
      this.setPhoto(await readPhoto(file));
    } catch {
      this.ui.toast(t('studio.photoError'));
    }
  }

  setPhoto(photo) {
    this.app.draftPhoto = photo;
    this.app.saveDraftPhoto();
    this.renderPhoto();
    this.changed();
  }

  renderPhoto() {
    const photo = this.app.draftPhoto;
    $('#photo-thumb').hidden = $('#photo-remove').hidden = !photo;
    if (photo) $('#photo-thumb').src = photo.url;
    const label = $('#photo-add-label');
    label.dataset.t = photo ? 'studio.changePhoto' : 'studio.addPhoto';
    label.textContent = t(label.dataset.t);
  }

  /* ---- finish ---- */

  checkUrl() {
    const value = this.form.url.value.trim();
    const ok = !value || !!safeUrl(value);
    $('#url-error').hidden = ok;
    this.form.url.setAttribute('aria-invalid', String(!ok));
    return ok;
  }

  submit() {
    const { form } = this;
    const complain = (field, message) => {
      this.reveal(field);
      field.focus();
      if (message) this.ui.toast(message);
    };
    if (!form.to.value.trim()) return complain(form.to, t('studio.needTo'));
    if (!form.from.value.trim()) return complain(form.from, t('studio.needFrom'));
    if (!this.checkUrl()) return complain(form.url);
    this.share.open(this.gift());
  }
}

function localTime(ms) {
  return new Date(ms - new Date(ms).getTimezoneOffset() * 6e4).toISOString().slice(0, 16);
}
