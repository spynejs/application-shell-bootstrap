import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapDropdownTraits } from 'traits/bootstrap/bootstrap-dropdown-traits.js';

// One dropdown: the element that holds a `data-bs-toggle="dropdown"` toggle and
// its `.dropdown-menu`, adopted where its region rendered it. The markup is
// Bootstrap's, unchanged. Where the element holds two toggles, each with its
// menu, it is both dropdowns (bsDropdown$Prepare).
//
// It opens and closes when CHANNEL_BOOTSTRAP says, and puts its menu where
// CHANNEL_BOOTSTRAP_PLACEMENT says. A press on its toggle is broadcast by the
// region the toggle is in; what this view reports itself is a key pressed on
// its toggle or in its menu, and, while it is open, where a press in the window
// landed. The channel decides from those whether it closes.
//
// props.el: the dropdown's element. It has an id (bsRegion$AdoptComponents).
export class BootstrapDropdownView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapDropdownTraits];
    props.channels = [
      'CHANNEL_BOOTSTRAP',
      'CHANNEL_BOOTSTRAP_PLACEMENT',
      'CHANNEL_WINDOW',
      // The route channel replays its last event to a new listener. This view
      // is born during a page's own arrival: that event is not its to act on.
      ['CHANNEL_ROUTE', true],
    ];
    super(props);
  }

  addActionListeners() {
    const own = new ChannelPayloadFilter({
      dropdownId: (dropdownId) =>
        BootstrapDropdownTraits.bsDropdown$Owns(this.props.el, dropdownId),
    });
    const ownPlace = new ChannelPayloadFilter({
      placeId: (placeId) =>
        BootstrapDropdownTraits.bsDropdown$Owns(this.props.el, placeId),
    });
    // What the window reports is this dropdown's only while it is open.
    const whileOpen = new ChannelPayloadFilter({
      action: () => BootstrapDropdownTraits.bsDropdown$IsOpen(this.props.el),
    });
    const pressWhileOpen = new ChannelPayloadFilter({
      event: (mouseEvent) =>
        mouseEvent.button !== 2 &&
        BootstrapDropdownTraits.bsDropdown$IsOpen(this.props.el),
    });
    const tabWhileOpen = new ChannelPayloadFilter({
      event: (keyEvent) =>
        keyEvent.key === 'Tab' &&
        BootstrapDropdownTraits.bsDropdown$IsOpen(this.props.el),
    });

    return [
      ['CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_EVENT', 'bsDropdown$OnShow', own],
      ['CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_EVENT', 'bsDropdown$OnHide', own],
      ['CHANNEL_BOOTSTRAP_DROPDOWN_STEP_EVENT', 'bsDropdown$OnStep', own],
      [
        'CHANNEL_BOOTSTRAP_PLACEMENT_RESULT_EVENT',
        'bsDropdown$OnPlaced',
        ownPlace,
      ],
      [
        'CHANNEL_BOOTSTRAP_PLACEMENT_STALE_EVENT',
        'bsDropdown$AskForPlace',
        whileOpen,
      ],
      [
        'CHANNEL_WINDOW_CLICK_EVENT',
        'bsDropdown$OnWindowPress',
        pressWhileOpen,
      ],
      ['CHANNEL_WINDOW_KEYUP_EVENT', 'bsDropdown$OnWindowTab', tabWhileOpen],
      // Its page is leaving, and takes the dropdown's element with it.
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [
      ['[data-bs-toggle="dropdown"]', 'keydown'],
      ['.dropdown-menu', 'keydown'],
    ];
  }

  onRendered() {
    this.bsDropdown$Prepare();
  }
}
