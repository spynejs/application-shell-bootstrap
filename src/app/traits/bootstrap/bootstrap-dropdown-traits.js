import { SpyneTrait } from 'spyne';
import { dropdownPlacementFrom } from 'traits/utils/bootstrap-placement.js';
import { boundaryOf, rectOf } from 'traits/utils/bootstrap-measure.js';

const TOGGLE = '[data-bs-toggle="dropdown"]';
const MENU = '.dropdown-menu';
const ITEMS = '.dropdown-menu .dropdown-item:not(.disabled):not(:disabled)';

const isVisible = (el) => el.getClientRects().length > 0;

// A toggle's menu, by Bootstrap's own reading: the menu after the toggle, or
// the one before it, or the first in the element that holds them both.
const siblingMenu = (toggle, towards) => {
  let el = toggle[towards];

  while (el !== null && el.matches(MENU) === false) {
    el = el[towards];
  }

  return el;
};
const menuOf = (toggle) =>
  siblingMenu(toggle, 'nextElementSibling') ??
  siblingMenu(toggle, 'previousElementSibling') ??
  toggle.parentElement.querySelector(MENU);

// The toggle and the menu that carry a dropdown's id, and the menus that are open.
const partsOf = (el, dropdownId) =>
  [TOGGLE, MENU].map((part) =>
    [...el.querySelectorAll(part)].find(
      (found) => found.dataset.dropdownId === dropdownId,
    ),
  );
const openMenusOf = (el) => [...el.querySelectorAll(`${MENU}.show`)];

export class BootstrapDropdownTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsDropdown$';
    super(context, traitPrefix);
  }

  // The toggle and the menu are told whose they are. The payload of a press or
  // a key on either is its dataset, so the dropdown's id goes with it. One
  // element may hold more than one toggle, each with a menu of its own (an
  // input group with a dropdown at each end): the first pair is known by the
  // element's id, and each pair after it by that id and its number.
  static bsDropdown$Prepare(props = this.props) {
    const { el } = props;

    [...el.querySelectorAll(TOGGLE)]
      .filter((toggle) => toggle.parentElement === el)
      .forEach((toggle, index) => {
        const dropdownId = index === 0 ? el.id : `${el.id}-${index + 1}`;
        const menu = menuOf(toggle);

        toggle.dataset.dropdownId = dropdownId;
        if (menu !== null) {
          menu.dataset.dropdownId = dropdownId;
        }
      });
  }

  // Whether a dropdown's id is one of this element's.
  static bsDropdown$Owns(el, dropdownId) {
    return partsOf(el, dropdownId)[0] !== undefined;
  }

  static bsDropdown$IsOpen(el) {
    return openMenusOf(el).length > 0;
  }

  /**
   * Opens: the toggle takes the focus and says it is expanded, and the menu is
   * shown. A menu that is placed asks for its place; one that is not (a
   * dropdown in a navbar, or one told `data-bs-display="static"`) is left to
   * Bootstrap's own CSS, which reads `data-bs-popper` for it.
   */
  static bsDropdown$OnShow(e, props = this.props) {
    const { el } = props;
    const [toggle, menu] = partsOf(el, e.payload.dropdownId);
    const { display, reference, offset } = e.payload;
    const isStatic = display === 'static' || el.closest('.navbar') !== null;

    // What the menu is placed by, kept on the menu until it closes: a later
    // resize asks again with the same.
    menu.dataset.bsPlacedBy = JSON.stringify({ reference, offset, isStatic });

    toggle.focus();
    toggle.setAttribute('aria-expanded', 'true');
    menu.classList.add('show');
    toggle.classList.add('show');

    if (isStatic) {
      menu.dataset.bsPopper = 'static';
    } else {
      this.bsDropdown$AskForPlace();
    }
  }

  /**
   * Measures, and asks CHANNEL_BOOTSTRAP_PLACEMENT where the menu goes. What is
   * sent is rectangles and a placement: the menu's size, the rectangle of what
   * it hangs from (its toggle, or the whole dropdown where the toggle says
   * `data-bs-reference="parent"`), and the edges it must stay inside.
   */
  static bsDropdown$AskForPlace(e, props = this.props) {
    openMenusOf(props.el).forEach((menu) =>
      this.bsDropdown$AskForPlaceOf(menu),
    );
  }

  static bsDropdown$AskForPlaceOf(menu, props = this.props) {
    const { el } = props;
    const { dropdownId } = menu.dataset;
    const { reference, offset, isStatic } = JSON.parse(
      menu.dataset.bsPlacedBy ?? '{}',
    );

    if (isStatic === true) {
      return;
    }

    const { documentElement } = document;
    const isEnd =
      window.getComputedStyle(menu).getPropertyValue('--bs-position').trim() ===
      'end';
    const placement = dropdownPlacementFrom({
      classes: [...el.classList],
      isEnd,
      rtl: documentElement.dir === 'rtl',
    });
    const action = 'CHANNEL_BOOTSTRAP_PLACEMENT_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP_PLACEMENT',
      {
        placeId: dropdownId,
        placement,
        offset,
        reference: rectOf(
          reference === 'parent' ? el : partsOf(el, dropdownId)[0],
        ),
        floating: { width: menu.offsetWidth, height: menu.offsetHeight },
        boundary: boundaryOf(menu),
      },
      action,
    );
  }

  /**
   * The place is known. It is given in the window's coordinates; the menu is
   * positioned from the element it is offset from, so it is moved by the
   * difference. The styles are the ones Bootstrap's positioning library writes,
   * so Bootstrap's own CSS for a placed menu applies as it does there.
   */
  static bsDropdown$OnPlaced(e, props = this.props) {
    const { placeId, placement, x, y } = e.payload;
    const [, menu] = partsOf(props.el, placeId);
    const from = menu.offsetParent ?? document.body;
    const origin = from.getBoundingClientRect();
    const left = Math.round(
      x - origin.left - from.clientLeft + from.scrollLeft,
    );
    const top = Math.round(y - origin.top - from.clientTop + from.scrollTop);

    menu.style.position = 'absolute';
    menu.style.inset = '0px auto auto 0px';
    menu.style.margin = '0px';
    menu.style.transform = `translate(${left}px, ${top}px)`;
    menu.dataset.popperPlacement = placement;
  }

  // Closes, and is as it was before it opened.
  static bsDropdown$OnHide(e, props = this.props) {
    const [toggle, menu] = partsOf(props.el, e.payload.dropdownId);

    menu.classList.remove('show');
    toggle.classList.remove('show');
    toggle.setAttribute('aria-expanded', 'false');
    ['position', 'inset', 'margin', 'transform'].forEach((property) =>
      menu.style.removeProperty(property),
    );
    delete menu.dataset.popperPlacement;
    delete menu.dataset.bsPopper;
    delete menu.dataset.bsPlacedBy;

    if (e.payload.focusToggle === true) {
      toggle.focus();
    }
  }

  /**
   * An arrow key: the focus moves to the next item, or the one before. From
   * the toggle it goes to the first item, or to the last for the up arrow. It
   * stops at the ends.
   */
  static bsDropdown$OnStep(e, props = this.props) {
    const { dropdownId, step } = e.payload;
    const [, menu] = partsOf(props.el, dropdownId);
    const items = [...props.el.querySelectorAll(ITEMS)].filter(
      (item) => menu.contains(item) && isVisible(item),
    );

    if (items.length === 0) {
      return;
    }

    const at = items.indexOf(document.activeElement);
    const startAt = step < 0 ? items.length - 1 : 0;
    const next =
      at === -1 ? startAt : Math.max(0, Math.min(at + step, items.length - 1));

    items[next].focus();
  }

  static bsDropdown$OnWindowPress(e) {
    this.bsDropdown$ReportPress(e.event.target, false);
  }

  static bsDropdown$OnWindowTab(e) {
    this.bsDropdown$ReportPress(e.event.target, true);
  }

  /**
   * Says where a press or a Tab landed, as far as each open dropdown here can
   * tell, and its toggle's `data-bs-*` as they are now. It does not close
   * itself: the channel decides.
   */
  static bsDropdown$ReportPress(target, isTab, props = this.props) {
    const action = 'CHANNEL_BOOTSTRAP_DROPDOWN_PRESS_REQUEST';

    openMenusOf(props.el).forEach((menu) => {
      const { dropdownId } = menu.dataset;
      const [toggle] = partsOf(props.el, dropdownId);

      this.sendInfoToChannel(
        'CHANNEL_BOOTSTRAP',
        {
          ...toggle.dataset,
          dropdownId,
          onToggle: toggle.contains(target),
          inMenu: menu.contains(target),
          inField: /input|select|option|textarea|form/i.test(
            target?.tagName ?? '',
          ),
          isTab,
        },
        action,
      );
    });
  }
}
