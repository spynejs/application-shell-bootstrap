import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';
import { focusBackInto } from 'traits/utils/bootstrap-focus.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';
import {
  conformOffcanvasOptions,
  offcanvasKeepsFocus,
} from 'traits/utils/bootstrap-options.js';

export class BootstrapOffcanvasTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsOffcanvas$';
    super(context, traitPrefix);
  }

  // What dismisses an offcanvas from inside it is told whose it is. The
  // payload of a press is the pressed element's dataset, so the offcanvas's id
  // goes with it.
  static bsOffcanvas$Prepare(props = this.props) {
    const { el } = props;

    el.querySelectorAll('[data-bs-dismiss="offcanvas"]').forEach((control) => {
      control.dataset.offcanvasId = el.id;
    });
  }

  static bsOffcanvas$IsNamedBy(el, selector) {
    return isNamedBy(el, selector);
  }

  // Its own element, by its id: the classes differ with the breakpoint.
  static bsOffcanvas$BroadcastEvents(props = this.props) {
    return [[`#${props.el.id}`, 'keydown']];
  }

  /**
   * Whether the focus has left an offcanvas that keeps it: it is fully in, its
   * options say it keeps the focus, and what took the focus is outside it.
   */
  static bsOffcanvas$FocusHasLeft(el, focusEvent) {
    const { target } = focusEvent;
    const { bsBackdrop, bsScroll } = el.dataset;
    const options = conformOffcanvasOptions({
      backdrop: bsBackdrop,
      scroll: bsScroll,
    });

    return (
      el.classList.contains('show') &&
      el.classList.contains('hiding') === false &&
      offcanvasKeepsFocus(options) &&
      target !== document &&
      target !== el &&
      el.contains(target) === false
    );
  }

  // Open, and no longer fixed to the window's edge: a responsive offcanvas
  // whose breakpoint the window has passed.
  static bsOffcanvas$IsOutgrown(el) {
    return (
      el.hasAttribute('aria-modal') &&
      el.classList.contains('show') &&
      window.getComputedStyle(el).position !== 'fixed'
    );
  }

  /**
   * Called for. It answers with its options, which are its `data-bs-*` as they
   * are now, and how long it takes to slide. An option that came with the call
   * wins, and is written onto the element.
   */
  static bsOffcanvas$OnCall(e) {
    const { el } = this.props;
    const { target, toggle, trigger, backdrop, keyboard, scroll } = e.payload;
    const given = {
      bsBackdrop: backdrop,
      bsKeyboard: keyboard,
      bsScroll: scroll,
    };

    Object.keys(given)
      .filter((key) => given[key] !== undefined)
      .forEach((key) => {
        el.dataset[key] = String(given[key]);
      });

    const { bsBackdrop, bsKeyboard, bsScroll, ...rest } = el.dataset;
    const action = 'CHANNEL_BOOTSTRAP_OFFCANVAS_READY_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        ...rest,
        offcanvasId: el.id,
        target,
        toggle,
        trigger,
        backdrop: bsBackdrop,
        keyboard: bsKeyboard,
        scroll: bsScroll,
        slideMs: transitionMsOf(el),
      },
      action,
    );
  }

  // Slides in: a dialog to assistive technology from the first moment.
  static bsOffcanvas$OnShow(e, props = this.props) {
    const { el } = props;

    el.setAttribute('aria-modal', 'true');
    el.setAttribute('role', 'dialog');
    el.classList.add('showing');
  }

  // Fully in. One that keeps the focus takes it.
  static bsOffcanvas$OnShown(e, props = this.props) {
    const { el } = props;

    el.classList.add('show');
    el.classList.remove('showing');

    if (e.payload.keepsFocus === true) {
      el.focus();
    }
  }

  static bsOffcanvas$OnFocusLeft(e, props = this.props) {
    focusBackInto(props.el, e.event.relatedTarget);
  }

  // Slides out, and lets the focus go.
  static bsOffcanvas$OnHide(e, props = this.props) {
    const { el } = props;

    if (el.contains(document.activeElement)) {
      document.activeElement.blur();
    }

    el.classList.add('hiding');
  }

  static bsOffcanvas$OnHidden(e, props = this.props) {
    const { el } = props;

    el.classList.remove('show', 'hiding');
    el.removeAttribute('aria-modal');
    el.removeAttribute('role');
  }

  // No longer an offcanvas at this width: it asks to be closed.
  static bsOffcanvas$OnOutgrown(e, props = this.props) {
    const action = 'CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { offcanvasId: props.el.id },
      action,
    );
  }
}
