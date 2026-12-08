import { ViewStream } from 'spyne';
import { BootstrapRegionTraits } from 'traits/bootstrap/bootstrap-region-traits.js';
import { BootstrapScrollspyNavTraits } from 'traits/bootstrap/bootstrap-scrollspy-nav-traits.js';

// A region of Bootstrap markup: what a page item is in this project. Its
// template is Bootstrap's own markup, as Bootstrap's documentation writes it,
// and it is given to the page unchanged.
//
// The region does two things for that markup, and no more:
//
//   it broadcasts a press on anything that carries `data-bs-toggle` or
//   `data-bs-dismiss`. The pressed element's dataset is the payload, so every
//   `data-bs-*` on it reaches CHANNEL_BOOTSTRAP as a value (bsToggle, bsTarget,
//   and whatever else the author put there);
//
//   it gives each component in the markup that has a life of its own (a modal)
//   to a view of its own, which adopts the element where it is.
//
// It decides nothing. What a press means is the channel's.
//
// A view that does more with its markup composes BootstrapRegionTraits and adds
// its own listeners to bsRegion$ActionListeners().
export class BootstrapRegionView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapRegionTraits, BootstrapScrollspyNavTraits];
    props.channels = ['CHANNEL_BOOTSTRAP'];
    super(props);
  }

  addActionListeners() {
    return this.bsRegion$ActionListeners();
  }

  broadcastEvents() {
    return this.bsRegion$BroadcastEvents();
  }

  onRendered() {
    this.bsRegion$OnRendered();
  }
}
