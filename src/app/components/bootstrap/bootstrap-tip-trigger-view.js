import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapTipTriggerTraits } from 'traits/bootstrap/bootstrap-tip-trigger-traits.js';

// What a tooltip or a popover belongs to: an element that says
// `data-bs-toggle="tooltip"` or `"popover"`, adopted where its region rendered
// it. The markup is Bootstrap's, unchanged.
//
// It reports the pointer and the focus coming onto it and leaving (a press is
// broadcast by its region), and when CHANNEL_BOOTSTRAP calls on it, it answers
// with what its tip says, which is its own `data-bs-*`, and where it is. It
// does not make the tip: that is another view's, born from the channel. What
// it keeps of the tip is its id, in `aria-describedby`.
//
// props.el: the element. It has an id (bsRegion$AdoptComponents).
export class BootstrapTipTriggerView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapTipTriggerTraits];
    props.channels = [
      'CHANNEL_BOOTSTRAP',
      'CHANNEL_BOOTSTRAP_PLACEMENT',
      // The route channel replays its last event to a new listener. This view
      // is born during a page's own arrival: that event is not its to act on.
      ['CHANNEL_ROUTE', true],
    ];
    super(props);
  }

  addActionListeners() {
    const called = new ChannelPayloadFilter({
      target: (selector) =>
        BootstrapTipTriggerTraits.bsTipTrigger$IsNamedBy(
          this.props.el,
          selector,
        ),
    });
    const own = new ChannelPayloadFilter({
      triggerId: (triggerId) => triggerId === this.props.el.id,
    });
    // The window moved while this element's tip is shown.
    const whileShown = new ChannelPayloadFilter({
      action: () => this.props.el.hasAttribute('aria-describedby'),
    });

    return [
      ['CHANNEL_BOOTSTRAP_TIP_CALL_EVENT', 'bsTipTrigger$OnCall', called],
      ['CHANNEL_BOOTSTRAP_TIP_SHOW_EVENT', 'bsTipTrigger$OnShow', own],
      ['CHANNEL_BOOTSTRAP_TIP_HIDDEN_EVENT', 'bsTipTrigger$OnHidden', own],
      [
        'CHANNEL_BOOTSTRAP_PLACEMENT_STALE_EVENT',
        'bsTipTrigger$OnMoved',
        whileShown,
      ],
      // Its page is leaving, and takes the element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return this.bsTipTrigger$BroadcastEvents();
  }

  onRendered() {
    this.bsTipTrigger$FixTitle();
  }
}
