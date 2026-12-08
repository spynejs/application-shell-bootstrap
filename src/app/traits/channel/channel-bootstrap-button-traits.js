import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

export class ChannelBootstrapButtonTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapButton$';
    super(context, traitPrefix);
  }

  static channelBootstrapButton$Acquire() {
    // A press on anything that says `data-bs-toggle="button"`.
    const toggleFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      bsToggle: 'button',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', toggleFilter).subscribe(
      this.channelBootstrapButton$OnToggleClick.bind(this),
    );
  }

  // The pressed button is the event's srcElement: the region it is in turns
  // it on or off.
  static channelBootstrapButton$OnToggleClick(e) {
    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_EVENT',
      { ...e.payload, target: '' },
      e.srcElement,
      e.event,
    );
  }

  // A view asked: `target` is a selector for the button or buttons.
  static channelBootstrapButton$OnToggleRequest(e) {
    const { target = '' } = e.payload;

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_EVENT', {
      target,
    });
  }
}
