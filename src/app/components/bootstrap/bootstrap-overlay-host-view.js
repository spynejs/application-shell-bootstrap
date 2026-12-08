import { ViewStream } from 'spyne';
import { BootstrapOverlayHostTraits } from 'traits/bootstrap/bootstrap-overlay-host-traits.js';

// What stands behind an open modal, and what floats over the page: one
// persistent, empty region. It adds a backdrop when CHANNEL_BOOTSTRAP shows
// one, and a tooltip or a popover when it shows one of those; each removes
// itself.
// It also stops the page behind from scrolling while the channel says it is
// locked, and lets it scroll again after.
//
// It takes no room: a backdrop covers the window wherever it is in the page.
export class BootstrapOverlayHostView extends ViewStream {
  constructor(props = {}) {
    props.id = 'bootstrap-overlay-host';
    props.traits = [BootstrapOverlayHostTraits];
    props.channels = ['CHANNEL_BOOTSTRAP'];
    super(props);
  }

  addActionListeners() {
    return [
      ['CHANNEL_BOOTSTRAP_BACKDROP_SHOW_EVENT', 'bsOverlayHost$OnBackdropShow'],
      ['CHANNEL_BOOTSTRAP_SCROLL_LOCK_EVENT', 'bsOverlayHost$OnScrollLock'],
      ['CHANNEL_BOOTSTRAP_TIP_SHOW_EVENT', 'bsOverlayHost$OnTipShow'],
      ['CHANNEL_BOOTSTRAP_RESET_EVENT', 'bsOverlayHost$OnReset'],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {}
}
