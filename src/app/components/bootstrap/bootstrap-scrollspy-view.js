import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapScrollspyTraits } from 'traits/bootstrap/bootstrap-scrollspy-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One spied element: what carries `data-bs-spy="scroll"`, adopted where its
// region rendered it. The markup is Bootstrap's, unchanged.
//
// It knows its own sections and nothing of the nav that follows it. When it
// scrolls it measures where its sections are and tells CHANNEL_BOOTSTRAP, in
// plain numbers; the channel decides which section is the current one, and the
// region that has the nav marks the link. A press on one of that nav's links
// comes back here as a section to go to.
//
// props.el: the spied element. It has an id (bsRegion$AdoptComponents).
export class BootstrapScrollspyView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapScrollspyTraits];
    props.channels = [
      'CHANNEL_BOOTSTRAP',
      'CHANNEL_UI',
      'CHANNEL_WINDOW',
      // The route channel replays its last event to a new listener. This view
      // is born during a page's own arrival: that event is not its to act on.
      ['CHANNEL_ROUTE', true],
    ];
    super(props);
  }

  addActionListeners() {
    const own = new ChannelPayloadFilter({
      spyId: (spyId) => spyId === this.props.el.id,
    });
    const named = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });
    // The nav this element says it follows, in its `data-bs-target`.
    const fromItsNav = new ChannelPayloadFilter({
      nav: (nav) => nav === (this.props.el.dataset.bsTarget ?? ''),
    });
    // Its own scroll, and no other element's.
    const ownScroll = new ChannelPayloadFilter({
      srcElement: (scrolled) => scrolled?.el === this.props.el,
    });

    return [
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_CALL_EVENT',
        'bsScrollspy$Measure',
        own,
      ],
      ['CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_EVENT', 'bsScrollspy$Begin', named],
      ['CHANNEL_BOOTSTRAP_SCROLLSPY_GOTO_EVENT', 'bsScrollspy$OnGoto', named],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_NAV_PRESS_EVENT',
        'bsScrollspy$OnNavPress',
        fromItsNav,
      ],
      ['CHANNEL_UI_SCROLL_EVENT', 'bsScrollspy$OnScroll', ownScroll],
      // An element that does not scroll itself is watched against the window.
      ['CHANNEL_WINDOW_SCROLL_EVENT', 'bsScrollspy$OnWindowChange'],
      ['CHANNEL_WINDOW_RESIZE_EVENT', 'bsScrollspy$OnResize'],
      // Its page is leaving, and takes the element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [['[data-bs-spy="scroll"]', 'scroll']];
  }

  onRendered() {
    this.bsScrollspy$OnRendered();
  }
}
