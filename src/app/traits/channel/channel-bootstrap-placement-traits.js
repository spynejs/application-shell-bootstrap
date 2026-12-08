import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { arrowAlong, place } from 'traits/utils/bootstrap-placement.js';

const WINDOW_CHANGES = {
  CHANNEL_WINDOW_RESIZE_EVENT: 'resize',
  CHANNEL_WINDOW_SCROLL_EVENT: 'scroll',
};

export class ChannelBootstrapPlacementTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapPlacement$';
    super(context, traitPrefix);
  }

  static channelBootstrapPlacement$OnRegistered() {
    // The window was resized or scrolled (both are debounced in the app
    // config): a place worked out before may no longer fit.
    const windowChangeFilter = new ChannelPayloadFilter({
      action: (action) => WINDOW_CHANGES[action] !== undefined,
    });

    this.getChannel('CHANNEL_WINDOW', windowChangeFilter).subscribe(
      this.channelBootstrapPlacement$OnWindowChange.bind(this),
    );
  }

  static channelBootstrapPlacement$OnWindowChange(e) {
    const action = 'CHANNEL_BOOTSTRAP_PLACEMENT_STALE_EVENT';

    this.sendChannelPayload(action, { reason: WINDOW_CHANGES[e.action] });
  }

  static channelBootstrapPlacement$OnRequest(e) {
    const { placeId, reference, floating, boundary, placement, offset } =
      e.payload;
    const { fallbackPlacements } = e.payload;
    const action = 'CHANNEL_BOOTSTRAP_PLACEMENT_RESULT_EVENT';
    const result = place({
      reference,
      floating,
      boundary,
      placement,
      offset,
      fallbackPlacements,
    });

    // What has an arrow says how long it is, and is told where it goes.
    const { arrowLength, inside } = e.payload;
    const arrow =
      arrowLength === undefined
        ? undefined
        : arrowAlong({
            reference,
            floating,
            corner: result,
            placement: result.placement,
            arrowLength,
            inside,
          });

    this.sendChannelPayload(action, { placeId, ...result, arrow });
  }
}
