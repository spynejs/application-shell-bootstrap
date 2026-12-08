import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapToastTraits } from 'traits/bootstrap/bootstrap-toast-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One toast: Bootstrap's `.toast` element, adopted where its region rendered
// it. It answers a call with its options (`data-bs-autohide`, `data-bs-delay`,
// `data-bs-animation`) and then does each step CHANNEL_BOOTSTRAP says. The
// channel keeps the time: how long the toast stays, and that it stays while
// the pointer or the focus is on it, which this view reports.
//
// props.el: the `.toast` element. It has an id (bsRegion$AdoptComponents).
export class BootstrapToastView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapToastTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', ['CHANNEL_ROUTE', true]];
    super(props);
  }

  addActionListeners() {
    const named = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });
    const own = new ChannelPayloadFilter({
      toastId: (toastId) => toastId === this.props.el.id,
    });
    const pressedInside = new ChannelPayloadFilter({
      srcElement: (pressed) => this.props.el.contains(pressed?.el ?? null),
    });

    return [
      ['CHANNEL_BOOTSTRAP_TOAST_CALL_EVENT', 'bsToast$OnCall', named],
      ['CHANNEL_BOOTSTRAP_TOAST_SHOW_EVENT', 'bsToast$OnShow', own],
      ['CHANNEL_BOOTSTRAP_TOAST_SHOWN_EVENT', 'bsToast$OnShown', own],
      ['CHANNEL_BOOTSTRAP_TOAST_HIDE_EVENT', 'bsToast$OnHide', own],
      ['CHANNEL_BOOTSTRAP_TOAST_HIDDEN_EVENT', 'bsToast$OnHidden', own],
      ['CHANNEL_BOOTSTRAP_TOAST_RECALL_EVENT', 'bsToast$Leave', named],
      ['CHANNEL_BOOTSTRAP_TOAST_DISMISS_EVENT', 'bsToast$Leave', pressedInside],
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [
      ['.toast', 'mouseover'],
      ['.toast', 'mouseout'],
      ['.toast', 'focusin'],
      ['.toast', 'focusout'],
    ];
  }

  onRendered() {}
}
