import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapTipTraits } from 'traits/bootstrap/bootstrap-tip-traits.js';

// One tip: Bootstrap's `.tooltip` or `.popover` element, with the markup
// Bootstrap's own template gives it. It is born from a TIP_SHOW on
// CHANNEL_BOOTSTRAP, in the overlay host, where Bootstrap would put it in the
// body. It asks CHANNEL_BOOTSTRAP_PLACEMENT where it goes, fades in there, and
// when the channel hides it, fades out and removes itself.
//
// It knows the element it belongs to only as a rectangle, given with the show
// and again whenever that element says it has moved.
//
// props.data: { tipId, triggerId, kind, title, content, html, placement,
// offset, fallbackPlacements, customClass, animation, reference }
const TEMPLATES = {
  tooltip: '<div class="tooltip-arrow"></div><div class="tooltip-inner"></div>',
  popover:
    '<div class="popover-arrow"></div><h3 class="popover-header"></h3><div class="popover-body"></div>',
};

export class BootstrapTipView extends ViewStream {
  constructor(props = {}) {
    const { tipId, kind, animation, customClass } = props.data;

    props.id = tipId;
    props.class = [
      kind,
      `bs-${kind}-auto`,
      animation ? 'fade' : '',
      customClass,
    ]
      .filter((name) => name !== '')
      .join(' ');
    props.template = TEMPLATES[kind];
    props.traits = [BootstrapTipTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', 'CHANNEL_BOOTSTRAP_PLACEMENT'];
    super(props);
  }

  addActionListeners() {
    const own = new ChannelPayloadFilter({
      tipId: (tipId) => tipId === this.props.data.tipId,
    });
    const ownPlace = new ChannelPayloadFilter({
      placeId: (placeId) => placeId === this.props.data.tipId,
    });

    return [
      ['CHANNEL_BOOTSTRAP_PLACEMENT_RESULT_EVENT', 'bsTip$OnPlaced', ownPlace],
      ['CHANNEL_BOOTSTRAP_TIP_REFERENCE_EVENT', 'bsTip$OnReference', own],
      ['CHANNEL_BOOTSTRAP_TIP_HIDE_EVENT', 'bsTip$OnHide', own],
      ['CHANNEL_BOOTSTRAP_RESET_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {
    this.bsTip$Fill();
    // The answer comes back at once, and this view is not listening until it
    // has rendered: it asks on the next turn. Nothing shows meanwhile, since a
    // tip is transparent until it is placed.
    this.setTimeout(() => this.bsTip$AskForPlace(), 0);
  }
}
