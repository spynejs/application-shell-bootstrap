import { SpyneTrait } from 'spyne';
import { BootstrapBackdropView } from 'components/bootstrap/bootstrap-backdrop-view.js';
import { BootstrapTipView } from 'components/bootstrap/bootstrap-tip-view.js';

// What sits at the window's edge and would jump when the page's scrollbar goes:
// Bootstrap gives the first kind room on the right, and pulls the second back.
const FIXED = '.fixed-top, .fixed-bottom, .is-fixed, .sticky-top';
const STICKY = '.sticky-top';

// An element's inline value is kept in an attribute while it is changed, and
// put back from it (Bootstrap's ScrollBarHelper does the same).
const keep = (el, property) => {
  const inline = el.style.getPropertyValue(property);

  if (inline !== '') {
    el.setAttribute(`data-bs-${property}`, inline);
  }
};

const restore = (el, property) => {
  const kept = el.getAttribute(`data-bs-${property}`);

  if (kept === null) {
    el.style.removeProperty(property);
    return;
  }

  el.removeAttribute(`data-bs-${property}`);
  el.style.setProperty(property, kept);
};

const shift = (el, property, by) => {
  const now = Number.parseFloat(
    window.getComputedStyle(el).getPropertyValue(property),
  );

  keep(el, property);
  el.style.setProperty(property, `${now + by}px`);
};

export class BootstrapOverlayHostTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsOverlayHost$';
    super(context, traitPrefix);
  }

  // The region adds the backdrop and keeps no handle on it.
  static bsOverlayHost$OnBackdropShow(e) {
    this.appendView(new BootstrapBackdropView({ data: e.payload }));
  }

  // A tooltip or a popover: added here, as Bootstrap adds it to the body.
  static bsOverlayHost$OnTipShow(e) {
    this.appendView(new BootstrapTipView({ data: { ...e.payload } }));
  }

  // The lock, and a class a holder wants on the body, are separate things:
  // the class goes when its holder lets go, the lock when the last one does.
  static bsOverlayHost$OnScrollLock(e) {
    const { locked, bodyClass = '', bodyClassOn = locked } = e.payload;

    if (locked === true) {
      this.bsOverlayHost$Lock();
    } else {
      this.bsOverlayHost$Unlock();
    }

    if (bodyClass !== '') {
      document.body.classList.toggle(bodyClass, bodyClassOn === true);
    }
  }

  static bsOverlayHost$OnReset() {
    this.bsOverlayHost$Unlock();
    document.body.classList.remove('modal-open');
  }

  /**
   * The page behind stops scrolling. Its scrollbar goes with that, so the
   * width it had is given back as padding, to the page and to whatever is
   * fixed to the window's edge: nothing moves sideways.
   */
  static bsOverlayHost$Lock() {
    const { body, documentElement } = document;

    if (body.dataset.bsScrollLocked === 'true') {
      return;
    }

    const width = Math.abs(window.innerWidth - documentElement.clientWidth);

    body.dataset.bsScrollLocked = 'true';
    keep(body, 'overflow');
    body.style.overflow = 'hidden';
    shift(body, 'padding-right', width);
    document
      .querySelectorAll(FIXED)
      .forEach((el) => shift(el, 'padding-right', width));
    document
      .querySelectorAll(STICKY)
      .forEach((el) => shift(el, 'margin-right', -width));
  }

  static bsOverlayHost$Unlock() {
    const { body } = document;

    if (body.dataset.bsScrollLocked !== 'true') {
      return;
    }

    delete body.dataset.bsScrollLocked;
    restore(body, 'overflow');
    restore(body, 'padding-right');
    document
      .querySelectorAll(FIXED)
      .forEach((el) => restore(el, 'padding-right'));
    document
      .querySelectorAll(STICKY)
      .forEach((el) => restore(el, 'margin-right'));
  }
}
