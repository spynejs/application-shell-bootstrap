import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapBackdropTraits } from 'traits/bootstrap/bootstrap-backdrop-traits.js';

// One backdrop: Bootstrap's `.modal-backdrop`, the dimmed layer behind an open
// modal. It is born from a BACKDROP_SHOW on CHANNEL_BOOTSTRAP, fades in, and
// when the channel hides it, fades out and removes itself.
//
// A press never lands on a modal's: the modal covers the window above it, and
// the press is the modal's to report. An offcanvas leaves its backdrop bare, so
// that one reports a press on itself, and says whose it is (`data-owner`).
//
// props.data: { owner, kind, animated } — the id of what it stands behind, the
// kind of component that is ('modal' | 'offcanvas'), and whether it fades.
export class BootstrapBackdropView extends ViewStream {
  constructor(props = {}) {
    const { kind = 'modal', animated = false } = props.data;

    props.class = animated ? `${kind}-backdrop fade` : `${kind}-backdrop`;
    props.dataset = { owner: props.data.owner };
    props.traits = [BootstrapBackdropTraits];
    props.channels = ['CHANNEL_BOOTSTRAP'];
    super(props);
  }

  addActionListeners() {
    const own = new ChannelPayloadFilter({
      owner: (owner) => owner === this.props.data.owner,
    });

    return [
      ['CHANNEL_BOOTSTRAP_BACKDROP_HIDE_EVENT', 'bsBackdrop$OnHide', own],
      ['CHANNEL_BOOTSTRAP_RESET_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return this.bsBackdrop$BroadcastEvents();
  }

  onRendered() {
    this.bsBackdrop$Show();
  }
}
