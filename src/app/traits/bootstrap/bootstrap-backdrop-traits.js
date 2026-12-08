import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';

export class BootstrapBackdropTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsBackdrop$';
    super(context, traitPrefix);
  }

  static bsBackdrop$BroadcastEvents(props = this.props) {
    return props.data.kind === 'offcanvas'
      ? [['.offcanvas-backdrop', 'click']]
      : [];
  }

  // The browser has to draw it once before the class, or it does not fade.
  static bsBackdrop$Show(props = this.props) {
    void props.el.offsetHeight;
    props.el.classList.add('show');
  }

  // Fades out, and is gone when the fade is over.
  static bsBackdrop$OnHide(e, props = this.props) {
    const fadeMs = transitionMsOf(props.el);

    props.el.classList.remove('show');
    this.setTimeout(() => this.disposeViewStream(), fadeMs);
  }
}
