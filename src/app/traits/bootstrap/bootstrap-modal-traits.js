import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';
import { focusBackInto } from 'traits/utils/bootstrap-focus.js';

export class BootstrapModalTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsModal$';
    super(context, traitPrefix);
  }

  // What dismisses a modal from inside it is told whose it is. The payload of
  // a press is the pressed element's dataset, so the modal's id goes with it.
  static bsModal$Prepare(props = this.props) {
    const { el } = props;

    el.querySelectorAll('[data-bs-dismiss="modal"]').forEach((control) => {
      control.dataset.modalId = el.id;
    });
  }

  // Whether a selector names this element. A selector the browser cannot read
  // names nothing.
  static bsModal$IsNamedBy(el, selector) {
    try {
      return el.matches(selector);
    } catch {
      return false;
    }
  }

  /**
   * Whether the focus has left a modal that keeps it: the modal is shown, it
   * was not told `data-bs-focus="false"`, and what took the focus is not the
   * modal or inside it.
   */
  static bsModal$FocusHasLeft(el, focusEvent) {
    const { target } = focusEvent;

    return (
      el.classList.contains('show') &&
      el.dataset.bsFocus !== 'false' &&
      target !== document &&
      target !== el &&
      el.contains(target) === false
    );
  }

  /**
   * Called for. The modal answers with what it is: its options, which are its
   * `data-bs-*` attributes as they are now, and how long its transitions take.
   * An option that came with the call wins, and is written onto the element,
   * so that what the element says and what the modal does stay one thing.
   */
  static bsModal$OnCall(e) {
    const { el } = this.props;
    const { target, toggle, trigger, backdrop, keyboard, focus } = e.payload;
    const given = {
      bsBackdrop: backdrop,
      bsKeyboard: keyboard,
      bsFocus: focus,
    };

    Object.keys(given)
      .filter((key) => given[key] !== undefined)
      .forEach((key) => {
        el.dataset[key] = String(given[key]);
      });

    const { bsBackdrop, bsKeyboard, bsFocus, ...rest } = el.dataset;
    const action = 'CHANNEL_BOOTSTRAP_MODAL_READY_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        ...rest,
        modalId: el.id,
        target,
        toggle,
        trigger,
        backdrop: bsBackdrop,
        keyboard: bsKeyboard,
        focus: bsFocus,
        animated: el.classList.contains('fade'),
        fadeMs: transitionMsOf(el),
        dialogMs: transitionMsOf(el.querySelector('.modal-dialog')),
      },
      action,
    );
  }

  // Comes in: shown to the browser and to assistive technology as a dialog,
  // from its top, then given the class its transition runs on.
  static bsModal$OnReveal(e, props = this.props) {
    const { el } = props;
    const body = el.querySelector('.modal-body');

    el.style.display = 'block';
    el.removeAttribute('aria-hidden');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('role', 'dialog');
    el.scrollTop = 0;
    if (body !== null) {
      body.scrollTop = 0;
    }

    // The browser has to draw it once before the class, or nothing moves.
    void el.offsetHeight;
    el.classList.add('show');
  }

  // Fully in. A modal that keeps the focus takes it.
  static bsModal$OnShown(e, props = this.props) {
    if (e.payload.focus === true) {
      props.el.focus();
    }
  }

  /**
   * The focus went outside. It is brought back to the modal's first control,
   * or to its last where the focus left backwards, by Shift and Tab from the
   * first; a modal with no controls takes it itself.
   */
  static bsModal$OnFocusLeft(e, props = this.props) {
    focusBackInto(props.el, e.event.relatedTarget);
  }

  /**
   * A press outside, or Escape, that this modal does not close on. It shakes
   * once (Bootstrap's `modal-static`) and takes the focus. A modal taller than
   * the window is already scrolling and is left as it is.
   */
  static bsModal$OnStatic(e, props = this.props) {
    const { el } = props;
    const isOverflowing =
      el.scrollHeight > document.documentElement.clientHeight;
    const initialOverflowY = el.style.overflowY;

    if (
      initialOverflowY === 'hidden' ||
      el.classList.contains('modal-static')
    ) {
      return;
    }

    if (isOverflowing === false) {
      el.style.overflowY = 'hidden';
    }

    const dialogMs = transitionMsOf(el.querySelector('.modal-dialog'));
    const steady = () => {
      el.classList.remove('modal-static');
      this.setTimeout(() => {
        el.style.overflowY = initialOverflowY;
      }, dialogMs);
    };

    el.classList.add('modal-static');
    this.setTimeout(steady, dialogMs);
    el.focus();
  }

  // Goes: the class its transition runs on is taken away.
  static bsModal$OnHide(e, props = this.props) {
    props.el.classList.remove('show');
  }

  // Out: nothing of it is shown, to the browser or to assistive technology.
  static bsModal$OnConcealed(e, props = this.props) {
    const { el } = props;

    el.style.display = 'none';
    el.setAttribute('aria-hidden', 'true');
    el.removeAttribute('aria-modal');
    el.removeAttribute('role');
  }
}
