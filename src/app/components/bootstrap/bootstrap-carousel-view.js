import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapCarouselTraits } from 'traits/bootstrap/bootstrap-carousel-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One carousel: Bootstrap's `.carousel` element, adopted where its region
// rendered it. The markup is Bootstrap's, unchanged.
//
// It does not move itself. It answers a call with what it is: its options (its
// own `data-bs-*`), how many slides it has, which is the active one and how
// long its transition takes. CHANNEL_BOOTSTRAP decides from that which slide
// comes, keeps the time between slides, and says each step; this view writes
// the classes Bootstrap's CSS moves the slides on, and the indicators.
//
// What it reports of itself: a press on its controls and indicators, a key
// while the focus is in it, the pointer coming onto it and leaving, and where a
// touch began and ended. Each carries a dataset, and the channel reads it.
//
// props.el: the `.carousel` element. It has an id (bsRegion$AdoptComponents).
export class BootstrapCarouselView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapCarouselTraits];
    props.channels = [
      'CHANNEL_BOOTSTRAP',
      // The route channel replays its last event to a new listener. This view
      // is born during a page's own arrival: that event is not its to act on.
      ['CHANNEL_ROUTE', true],
    ];
    super(props);
  }

  addActionListeners() {
    // A call names a carousel by selector: this one's, if it matches it.
    const named = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });
    // The steps name the carousel by its id.
    const own = new ChannelPayloadFilter({
      carouselId: (carouselId) => carouselId === this.props.el.id,
    });

    return [
      ['CHANNEL_BOOTSTRAP_CAROUSEL_CALL_EVENT', 'bsCarousel$OnCall', named],
      ['CHANNEL_BOOTSTRAP_CAROUSEL_TICK_EVENT', 'bsCarousel$OnTick', own],
      ['CHANNEL_BOOTSTRAP_CAROUSEL_SLIDE_EVENT', 'bsCarousel$OnSlide', own],
      ['CHANNEL_BOOTSTRAP_CAROUSEL_SLID_EVENT', 'bsCarousel$OnSlid', own],
      // Its page is leaving, and takes the carousel's element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return this.bsCarousel$BroadcastEvents();
  }

  onRendered() {
    this.bsCarousel$OnRendered();
  }
}
