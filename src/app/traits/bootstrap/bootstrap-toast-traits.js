import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';
import { optionIsOn } from 'traits/utils/bootstrap-options.js';

export class BootstrapToastTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsToast$';
    super(context, traitPrefix);
  }

  /**
   * Called for. An option that came with the call wins, and is written onto
   * the element. A toast that animates is given `.fade`, as Bootstrap gives
   * it, before its fade is measured.
   */
  static bsToast$OnCall(e) {
    const { el } = this.props;
    const { autohide, delay, animation } = e.payload;
    const given = {
      bsAutohide: autohide,
      bsDelay: delay,
      bsAnimation: animation,
    };

    Object.keys(given)
      .filter((key) => given[key] !== undefined)
      .forEach((key) => {
        el.dataset[key] = String(given[key]);
      });

    const animated = optionIsOn(el.dataset.bsAnimation);

    el.classList.toggle('fade', animated);

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        toastId: el.id,
        autohide: el.dataset.bsAutohide,
        delay: el.dataset.bsDelay,
        animation: el.dataset.bsAnimation,
        fadeMs: animated ? transitionMsOf(el) : 0,
      },
      'CHANNEL_BOOTSTRAP_TOAST_READY_REQUEST',
    );
  }

  static bsToast$OnShow() {
    const { el } = this.props;

    el.classList.remove('hide');
    // Read once so the browser takes this as the fade's start.
    void el.offsetHeight;
    el.classList.add('show', 'showing');
  }

  static bsToast$OnShown() {
    this.props.el.classList.remove('showing');
  }

  static bsToast$OnHide() {
    this.props.el.classList.add('showing');
  }

  static bsToast$OnHidden() {
    const { el } = this.props;

    el.classList.add('hide');
    el.classList.remove('showing', 'show');
  }

  // Dismissed from inside, or recalled by name: the toast says which it is.
  static bsToast$Leave() {
    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { toastId: this.props.el.id },
      'CHANNEL_BOOTSTRAP_TOAST_LEAVE_REQUEST',
    );
  }
}
