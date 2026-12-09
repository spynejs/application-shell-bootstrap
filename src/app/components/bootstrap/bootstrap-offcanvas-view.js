import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapOffcanvasTraits } from 'traits/bootstrap/bootstrap-offcanvas-traits.js';

// One offcanvas: Bootstrap's `.offcanvas` element (or `.offcanvas-lg` and the
// like, which is one only below a breakpoint), adopted where its region
// rendered it. The markup is Bootstrap's, unchanged.
//
// It does not open or close itself. It answers a call with its options, which
// are its own `data-bs-*` attributes, and then does each step CHANNEL_BOOTSTRAP
// says: slide in, take the focus, slide out. What it reports of itself is a key
// pressed while the focus is in it; the channel decides from that whether it
// closes.
//
// props.el: the offcanvas element. It has an id (bsRegion$AdoptComponents).
export class BootstrapOffcanvasView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapOffcanvasTraits];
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
    // A call names an offcanvas by selector: this one's, if it matches.
    const called = new ChannelPayloadFilter({
      target: (selector) =>
        BootstrapOffcanvasTraits.bsOffcanvas$IsNamedBy(this.props.el, selector),
    });
    // After the call, every step names the offcanvas by its id.
    const own = new ChannelPayloadFilter({
      offcanvasId: (offcanvasId) => offcanvasId === this.props.el.id,
    });
    // The focus has gone outside this offcanvas while it is open and keeps it.
    const focusLeft = new ChannelPayloadFilter({
      event: (focusEvent) =>
        BootstrapOffcanvasTraits.bsOffcanvas$FocusHasLeft(
          this.props.el,
          focusEvent,
        ),
    });
    // The window is wide enough now that this is no longer an offcanvas.
    const outgrown = new ChannelPayloadFilter({
      action: () =>
        BootstrapOffcanvasTraits.bsOffcanvas$IsOutgrown(this.props.el),
    });

    return [
      ['CHANNEL_BOOTSTRAP_OFFCANVAS_CALL_EVENT', 'bsOffcanvas$OnCall', called],
      ['CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_EVENT', 'bsOffcanvas$OnShow', own],
      ['CHANNEL_BOOTSTRAP_OFFCANVAS_SHOWN_EVENT', 'bsOffcanvas$OnShown', own],
      ['CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_EVENT', 'bsOffcanvas$OnHide', own],
      ['CHANNEL_BOOTSTRAP_OFFCANVAS_HIDDEN_EVENT', 'bsOffcanvas$OnHidden', own],
      ['CHANNEL_WINDOW_FOCUSIN_EVENT', 'bsOffcanvas$OnFocusLeft', focusLeft],
      ['CHANNEL_WINDOW_RESIZE_EVENT', 'bsOffcanvas$OnOutgrown', outgrown],
      // Its page is leaving, and takes the offcanvas's element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return this.bsOffcanvas$BroadcastEvents();
  }

  onRendered() {
    this.bsOffcanvas$Prepare();
  }
}
