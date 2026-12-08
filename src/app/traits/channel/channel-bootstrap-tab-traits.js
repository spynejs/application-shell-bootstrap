import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

// What a tab says of itself, in Bootstrap's three spellings.
const TOGGLES = ['tab', 'pill', 'list'];
const KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];

export class ChannelBootstrapTabTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapTab$';
    super(context, traitPrefix);
  }

  static channelBootstrapTab$Acquire() {
    // A press on a tab.
    const pressFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      bsToggle: (toggle) => TOGGLES.includes(toggle),
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', pressFilter).subscribe(
      this.channelBootstrapTab$OnPress.bind(this),
    );

    // A key that moves among tabs, while the focus is on one.
    const keyFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_KEYDOWN_EVENT',
      bsToggle: (toggle) => TOGGLES.includes(toggle),
      event: (keyEvent) => KEYS.includes(keyEvent.key),
    });

    this.getChannel('CHANNEL_UI', keyFilter).subscribe(
      this.channelBootstrapTab$OnKey.bind(this),
    );
  }

  // The pressed tab is the event's srcElement: the list it is in takes it.
  static channelBootstrapTab$OnPress(e) {
    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_TAB_PRESS_EVENT',
      { ...e.payload },
      e.srcElement,
      e.event,
    );
  }

  // The key is the tabs' now, not the page's (see the dropdown's keys).
  static channelBootstrapTab$OnKey(e) {
    e.event.preventDefault();

    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_TAB_STEP_EVENT',
      { key: e.event.key },
      e.srcElement,
      e.event,
    );
  }

  // A view asked: `target` is a selector for the tab (not its pane).
  static channelBootstrapTab$OnShowRequest(e) {
    const { target = '' } = e.payload;

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_TAB_CALL_EVENT', {
      tab: target,
    });
  }

  /**
   * A list of tabs has changed which of its tabs is the active one, and says
   * which panes that concerns: the one to show and the one to hide, each by
   * selector. The panes are told.
   */
  static channelBootstrapTab$OnChangeRequest(e) {
    const { listId, show = '', hide = '' } = e.payload;

    if (hide !== '') {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_TAB_HIDE_EVENT', {
        listId,
        target: hide,
        related: show,
      });
    }

    if (show !== '') {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_TAB_SHOW_EVENT', {
        listId,
        target: show,
        related: hide,
      });
    }
  }
}
