import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import {
  conformDropdownOptions,
  pressClosesDropdown,
} from 'traits/utils/bootstrap-options.js';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

const UI_CLICK = 'CHANNEL_UI_CLICK_EVENT';
const UI_KEYDOWN = 'CHANNEL_UI_KEYDOWN_EVENT';
const STEPS = { ArrowDown: 1, ArrowUp: -1 };

// A dropdown is the element that holds its toggle and its menu, and is known
// by that element's id (bsRegion$AdoptComponents gives it one).
const dropdownIdOf = (el) => el?.parentElement?.id ?? '';

// The dropdown a selector names: the dropdown itself, or its toggle.
const dropdownIdFromSelector = (selector) => {
  try {
    const el = document.querySelector(selector);

    return el?.matches('[data-bs-toggle="dropdown"]')
      ? dropdownIdOf(el)
      : (el?.id ?? '');
  } catch {
    return '';
  }
};

export class ChannelBootstrapDropdownTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapDropdown$';
    super(context, traitPrefix);
  }

  static channelBootstrapDropdown$Acquire() {
    // A press on anything that says `data-bs-toggle="dropdown"`. The toggle's
    // dataset is the payload: its bsAutoClose, bsOffset, bsDisplay and
    // bsReference are the dropdown's options.
    const toggleFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsToggle: 'dropdown',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', toggleFilter).subscribe(
      this.channelBootstrapDropdown$OnToggleClick.bind(this),
    );

    // A key, while the focus is on a dropdown's toggle or in its menu.
    const keyFilter = new ChannelPayloadFilter({
      selector: ['[data-bs-toggle="dropdown"]', '.dropdown-menu'],
      action: UI_KEYDOWN,
      event: (keyEvent) =>
        keyEvent.key === 'Escape' || STEPS[keyEvent.key] !== undefined,
    });

    this.getChannel('CHANNEL_UI', keyFilter).subscribe(
      this.channelBootstrapDropdown$OnKey.bind(this),
    );
  }

  static channelBootstrapDropdown$OnToggleClick(e) {
    const dropdownId = dropdownIdOf(e.srcElement.el);

    if (this.props.dropdowns[dropdownId] !== undefined) {
      this.channelBootstrapDropdown$Hide(dropdownId);
    } else {
      this.channelBootstrapDropdown$Show(dropdownId, e.payload);
    }
  }

  /**
   * Escape closes an open dropdown and gives the focus back to its toggle. The
   * arrow keys open it if it is closed and move through its items. In a field,
   * the arrow keys are the field's.
   */
  static channelBootstrapDropdown$OnKey(e) {
    const { key, target } = e.event;
    const dropdownId = dropdownIdOf(e.srcElement.el);
    const isOpen = this.props.dropdowns[dropdownId] !== undefined;
    const inField = /input|textarea/i.test(target?.tagName ?? '');

    if (key === 'Escape') {
      if (isOpen) {
        this.channelBootstrapDropdown$Hide(dropdownId, true);
      }
      return;
    }

    if (inField) {
      return;
    }

    // The key is the menu's now, not the page's: the window does not scroll.
    // The grammar declares a default stopped per element, not per key, so the
    // trait that admits a key stops its default, for the keys it handles and
    // no others.
    e.event.preventDefault();

    if (isOpen === false) {
      // The toggle's options ride its own keydown; the menu's keydown comes
      // only from a dropdown that is already open.
      this.channelBootstrapDropdown$Show(dropdownId, e.payload);
    }

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_DROPDOWN_STEP_EVENT', {
      dropdownId,
      step: STEPS[key],
    });
  }

  // A view asked, with no toggle's attributes behind it. `target` names the
  // dropdown or its toggle.
  static channelBootstrapDropdown$OnShowRequest(e) {
    const { target = '', ...options } = e.payload;

    this.channelBootstrapDropdown$Show(dropdownIdFromSelector(target), options);
  }

  static channelBootstrapDropdown$OnHideRequest(e) {
    const { target = '' } = e.payload;

    this.channelBootstrapDropdown$Hide(dropdownIdFromSelector(target));
  }

  /**
   * An open dropdown's own view reports a press somewhere in the window, or a
   * Tab: where it was, and the dropdown's `data-bs-auto-close` as it is now.
   * The channel decides from those whether the dropdown closes.
   */
  static channelBootstrapDropdown$OnPressRequest(e) {
    const { dropdownId, bsAutoClose, onToggle, inMenu, inField, isTab } =
      e.payload;
    const open = this.props.dropdowns[dropdownId];

    if (open === undefined) {
      return;
    }

    const { autoClose } = conformDropdownOptions({
      autoClose: bsAutoClose ?? open.autoClose,
    });

    if (pressClosesDropdown({ autoClose, onToggle, inMenu, inField, isTab })) {
      this.channelBootstrapDropdown$Hide(dropdownId);
    }
  }

  static channelBootstrapDropdown$Show(dropdownId, given = {}) {
    if (dropdownId === '' || this.props.dropdowns[dropdownId] !== undefined) {
      return;
    }

    const options = conformDropdownOptions({
      autoClose: given.bsAutoClose ?? given.autoClose,
      offset: given.bsOffset ?? given.offset,
      display: given.bsDisplay ?? given.display,
      reference: given.bsReference ?? given.reference,
    });

    this.props.dropdowns[dropdownId] = options;
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_EVENT', {
      dropdownId,
      ...options,
    });
  }

  static channelBootstrapDropdown$Hide(dropdownId, focusToggle = false) {
    if (this.props.dropdowns[dropdownId] === undefined) {
      return;
    }

    delete this.props.dropdowns[dropdownId];
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_EVENT', {
      dropdownId,
      focusToggle,
    });
  }
}
