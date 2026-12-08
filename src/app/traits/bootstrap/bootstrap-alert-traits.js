import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';

export class BootstrapAlertTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsAlert$';
    super(context, traitPrefix);
  }

  // The alert fades, where it has `.fade`, and is then taken out of the page.
  static bsAlert$Close() {
    const { el } = this.props;
    const fadeMs = el.classList.contains('fade') ? transitionMsOf(el) : 0;

    el.classList.remove('show');
    this.setTimeout(() => this.bsAlert$Remove(), fadeMs);
  }

  static bsAlert$Remove() {
    const action = 'CHANNEL_BOOTSTRAP_ALERT_CLOSED_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { alertId: this.props.el.id },
      action,
    );
    this.disposeViewStream();
  }
}
