import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { targetSelectorFrom } from 'traits/utils/bootstrap-options.js';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

export class ChannelBootstrapAlertTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapAlert$';
    super(context, traitPrefix);
  }

  static channelBootstrapAlert$Acquire() {
    // A press on anything that says `data-bs-dismiss="alert"`.
    const dismissFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      bsDismiss: 'alert',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', dismissFilter).subscribe(
      this.channelBootstrapAlert$OnDismissClick.bind(this),
    );
  }

  /**
   * The pressed element may name the alert (`data-bs-target`, or an `href`
   * that is a selector). Where it names none, the alert is the one it is in,
   * and only that alert's view can tell: the press itself is passed on.
   */
  static channelBootstrapAlert$OnDismissClick(e) {
    const href = e.srcElement.el.getAttribute('href');
    const target = targetSelectorFrom({ ...e.payload, href });

    if (target !== '') {
      this.channelBootstrapAlert$Close(target);
      return;
    }

    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_ALERT_DISMISS_EVENT',
      { ...e.payload },
      e.srcElement,
      e.event,
    );
  }

  // A view asked, with no element's attributes behind it.
  static channelBootstrapAlert$OnCloseRequest(e) {
    this.channelBootstrapAlert$Close(e.payload.target ?? '');
  }

  static channelBootstrapAlert$Close(target) {
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_ALERT_CLOSE_EVENT', { target });
  }

  // An alert says it has gone.
  static channelBootstrapAlert$OnClosedRequest(e) {
    const { alertId } = e.payload;

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_ALERT_CLOSED_EVENT', {
      alertId,
    });
  }
}
