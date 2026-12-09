import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapModalTraits } from 'traits/bootstrap/bootstrap-modal-traits.js';

// One modal: Bootstrap's `.modal` element, adopted where its region rendered
// it. The markup is Bootstrap's, unchanged.
//
// The modal does not open or close itself. It answers a call with its options,
// which are its own `data-bs-*` attributes, and then does each step
// CHANNEL_BOOTSTRAP says: come in, take the focus, shake when a press outside
// is refused, go. What it reports of itself is a press on it and a key pressed
// while the focus is in it; its dataset rides both, and the channel decides
// from that whether it closes.
//
// props.el: the `.modal` element. It has an id (bsRegion$AdoptComponents).
export class BootstrapModalView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapModalTraits];
    props.channels = [
      'CHANNEL_BOOTSTRAP',
      'CHANNEL_WINDOW',
      // The route channel replays its last event to a new listener. This view
      // is born during a page's own arrival: that event is not its to act on.
      ['CHANNEL_ROUTE', true],
    ];
    super(props);
  }

  addActionListeners() {
    // A call names a modal by selector: this one's, if the selector matches it.
    const called = new ChannelPayloadFilter({
      target: (selector) =>
        BootstrapModalTraits.bsModal$IsNamedBy(this.props.el, selector),
    });
    // After the call, every step names the modal by its id.
    const own = new ChannelPayloadFilter({
      modalId: (modalId) => modalId === this.props.el.id,
    });
    // The focus has gone somewhere outside this modal while it is open and
    // keeps the focus.
    const focusLeft = new ChannelPayloadFilter({
      event: (focusEvent) =>
        BootstrapModalTraits.bsModal$FocusHasLeft(this.props.el, focusEvent),
    });

    return [
      ['CHANNEL_BOOTSTRAP_MODAL_CALL_EVENT', 'bsModal$OnCall', called],
      ['CHANNEL_BOOTSTRAP_MODAL_REVEAL_EVENT', 'bsModal$OnReveal', own],
      ['CHANNEL_BOOTSTRAP_MODAL_SHOWN_EVENT', 'bsModal$OnShown', own],
      ['CHANNEL_BOOTSTRAP_MODAL_STATIC_EVENT', 'bsModal$OnStatic', own],
      ['CHANNEL_BOOTSTRAP_MODAL_HIDE_EVENT', 'bsModal$OnHide', own],
      ['CHANNEL_BOOTSTRAP_MODAL_CONCEALED_EVENT', 'bsModal$OnConcealed', own],
      ['CHANNEL_WINDOW_FOCUSIN_EVENT', 'bsModal$OnFocusLeft', focusLeft],
      // Its page is leaving, and takes the modal's element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [
      ['.modal', 'mousedown'],
      ['.modal', 'click'],
      ['.modal', 'keydown'],
    ];
  }

  onRendered() {
    this.bsModal$Prepare();
  }
}
