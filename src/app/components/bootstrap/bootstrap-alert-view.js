import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapAlertTraits } from 'traits/bootstrap/bootstrap-alert-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One alert: Bootstrap's `.alert` element, adopted where its region rendered
// it. It goes when CHANNEL_BOOTSTRAP says so: named by a selector, or because
// the press that dismissed it was inside it.
//
// props.el: the `.alert` element. It has an id (bsRegion$AdoptComponents).
export class BootstrapAlertView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapAlertTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', ['CHANNEL_ROUTE', true]];
    super(props);
  }

  addActionListeners() {
    const named = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });
    const pressedInside = new ChannelPayloadFilter({
      srcElement: (pressed) => this.props.el.contains(pressed?.el ?? null),
    });

    return [
      ['CHANNEL_BOOTSTRAP_ALERT_CLOSE_EVENT', 'bsAlert$Close', named],
      ['CHANNEL_BOOTSTRAP_ALERT_DISMISS_EVENT', 'bsAlert$Close', pressedInside],
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {}
}
