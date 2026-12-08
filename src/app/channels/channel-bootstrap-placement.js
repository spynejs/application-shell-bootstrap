import { Channel } from 'spyne';
import { ChannelBootstrapPlacementTraits } from 'traits/channel/channel-bootstrap-placement-traits.js';

// Where a floating element goes beside the element it belongs to. Bootstrap
// leaves this to a positioning library; here it is a channel. A view measures
// its own elements and asks; the channel works out the place
// (traits/utils/bootstrap-placement.js) and answers; the view applies it. No
// element is passed: a request is rectangles and a placement, and an answer is
// a corner.
//
//   in, from the view that owns the floating element:
//   CHANNEL_BOOTSTRAP_PLACEMENT_REQUEST
//       { placeId, reference, floating, boundary, placement, offset,
//         fallbackPlacements }
//       placeId    the asker's own word for what it is placing; it comes back
//       reference  { left, top, width, height }
//       floating   { width, height }
//       boundary   { left, top, right, bottom }
//       placement  one of Bootstrap's twelve, 'bottom-start' and so on
//       offset     [skidding, distance]
//       arrowLength  optional: the length of the floating element's arrow
//                  along the side it will be on
//
//   out:
//   CHANNEL_BOOTSTRAP_PLACEMENT_RESULT_EVENT  { placeId, placement, x, y,
//                                               arrow }
//       the placement taken, which is the opposite side where the one asked for
//       did not fit, and the floating element's top-left corner. arrow: how
//       far along its side the arrow goes, where a length was given
//   CHANNEL_BOOTSTRAP_PLACEMENT_STALE_EVENT   { reason: 'resize' | 'scroll' }
//       the window changed: whatever is placed measures and asks again
//
// It keeps nothing. It does not replay.
export class ChannelBootstrapPlacement extends Channel {
  constructor(name, props = {}) {
    name = 'CHANNEL_BOOTSTRAP_PLACEMENT';
    props.traits = [ChannelBootstrapPlacementTraits];
    super(name, props);
  }

  onRegistered() {
    this.channelBootstrapPlacement$OnRegistered();
  }

  addRegisteredActions() {
    return [
      [
        'CHANNEL_BOOTSTRAP_PLACEMENT_REQUEST',
        'channelBootstrapPlacement$OnRequest',
      ],
      'CHANNEL_BOOTSTRAP_PLACEMENT_RESULT_EVENT',
      'CHANNEL_BOOTSTRAP_PLACEMENT_STALE_EVENT',
    ];
  }
}
