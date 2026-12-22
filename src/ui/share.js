/** The share dialog: a link that only lets people open the gift. */
import { photoToParam } from '../core/photo.js';
import { giftToHash } from '../design/gift.js';
import { t } from '../i18n/index.js';
import { $, copyText, openDialog } from './dom.js';
import { renderQr } from './qr.js';

const LONG_LINK = 2500; // beyond this, some apps may cut the link
const MAX_WHATSAPP_WEB = 4000; // wa.me receives the text in its own address

export class ShareDialog {
  constructor(app, ui) {
    this.app = app;
    this.ui = ui;
    $('#share-copy').addEventListener('click', () => this.copy());
    $('#share-link').addEventListener('focus', (event) => event.target.select());
    $('#share-native').addEventListener('click', () => this.native());
  }

  open(gift) {
    const photo = this.app.draftPhoto ? photoToParam(this.app.draftPhoto.img) : '';
    this.gift = gift;
    this.link = location.origin + location.pathname + giftToHash(gift, photo);
    const fits = renderQr($('#share-qr'), this.link);
    const message = `${t('share.message', gift)}\n${this.link}`;
    $('#share-lead').textContent = t(fits ? 'share.lead' : 'share.leadLong');
    $('#share-link').value = this.link;
    $('#share-preview').href = this.link;
    $('#share-wa').href = `https://wa.me/?text=${encodeURIComponent(message)}`;
    $('#share-wa').hidden = this.link.length > MAX_WHATSAPP_WEB;
    $('#share-native').hidden = !navigator.share;
    $('#share-long').hidden = this.link.length < LONG_LINK;
    $('#share-local').hidden = !/^(localhost|127\.|\[::1\])/.test(location.hostname);
    openDialog($('#share'));
    $('#share-copy').focus();
  }

  async copy() {
    const label = $('#share-copy-label');
    const done = await copyText(this.link);
    if (!done) {
      $('#share-link').focus();
      $('#share-hint').textContent = t('share.copyFail');
      return;
    }
    label.textContent = t('share.copied');
    $('#share-hint').textContent = '';
    clearTimeout(this.timer);
    this.timer = setTimeout(() => {
      label.textContent = t('share.copy');
    }, 2200);
  }

  async native() {
    try {
      await navigator.share({
        title: t('share.nativeTitle', this.gift),
        text: t('share.message', this.gift),
        url: this.link,
      });
    } catch {
      /* closed without sharing */
    }
  }
}
