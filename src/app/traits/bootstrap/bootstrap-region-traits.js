import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { BootstrapModalView } from 'components/bootstrap/bootstrap-modal-view.js';
import { BootstrapDropdownView } from 'components/bootstrap/bootstrap-dropdown-view.js';
import { BootstrapAlertView } from 'components/bootstrap/bootstrap-alert-view.js';
import { BootstrapCollapseView } from 'components/bootstrap/bootstrap-collapse-view.js';
import { BootstrapTabListView } from 'components/bootstrap/bootstrap-tab-list-view.js';
import { BootstrapTabPaneView } from 'components/bootstrap/bootstrap-tab-pane-view.js';
import { BootstrapToastView } from 'components/bootstrap/bootstrap-toast-view.js';
import { BootstrapOffcanvasView } from 'components/bootstrap/bootstrap-offcanvas-view.js';
import { BootstrapTipTriggerView } from 'components/bootstrap/bootstrap-tip-trigger-view.js';
import { BootstrapCarouselView } from 'components/bootstrap/bootstrap-carousel-view.js';
import { BootstrapScrollspyView } from 'components/bootstrap/bootstrap-scrollspy-view.js';
import { OFFCANVAS } from 'traits/utils/bootstrap-selector.js';
import { targetSelectorFrom } from 'traits/utils/bootstrap-options.js';

// What a region broadcasts, where its markup has it: [selector, event].
const PLACEHOLDER_LINK =
  'a[href="#"]:not([data-bs-toggle]):not([data-bs-dismiss])';
const BROADCASTS = [
  ['[data-bs-toggle]', 'click'],
  ['[data-bs-dismiss]', 'click'],
  // A link to nowhere, as Bootstrap's examples write a link: see
  // bsRegion$PrepareLinks.
  [PLACEHOLDER_LINK, 'click'],
];

const TAB =
  '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]';

// The components that are given a view of their own: what finds their elements
// in a region, their view class, and the word their ids begin with where the
// markup gave none. A dropdown is the element that holds a toggle and its menu
// (Bootstrap's own reading: the toggle's parent).
const ADOPTED = [
  {
    elementsIn: (region) => [...region.querySelectorAll('.modal')],
    ViewClass: BootstrapModalView,
    idPrefix: 'bs-modal',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll(OFFCANVAS)],
    ViewClass: BootstrapOffcanvasView,
    idPrefix: 'bs-offcanvas',
  },
  {
    elementsIn: (region) => [
      ...new Set(
        [...region.querySelectorAll('[data-bs-toggle="dropdown"]')].map(
          (toggle) => toggle.parentElement,
        ),
      ),
    ],
    ViewClass: BootstrapDropdownView,
    idPrefix: 'bs-dropdown',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll('.alert')],
    ViewClass: BootstrapAlertView,
    idPrefix: 'bs-alert',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll('.collapse')],
    ViewClass: BootstrapCollapseView,
    idPrefix: 'bs-collapse',
  },
  {
    // A list of tabs is what holds the tabs: the nearest `.nav`, `.list-group`
    // or `[role="tablist"]` (Bootstrap's own reading).
    elementsIn: (region) => [
      ...new Set(
        [...region.querySelectorAll(TAB)]
          .map((tab) => tab.closest('.nav, .list-group, [role="tablist"]'))
          .filter((list) => list !== null),
      ),
    ],
    ViewClass: BootstrapTabListView,
    idPrefix: 'bs-tabs',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll('.tab-pane')],
    ViewClass: BootstrapTabPaneView,
    idPrefix: 'bs-tab-pane',
  },
  {
    elementsIn: (region) => [
      ...region.querySelectorAll(
        '[data-bs-toggle="tooltip"], [data-bs-toggle="popover"]',
      ),
    ],
    ViewClass: BootstrapTipTriggerView,
    idPrefix: 'bs-tip',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll('.carousel')],
    ViewClass: BootstrapCarouselView,
    idPrefix: 'bs-carousel',
  },
  {
    elementsIn: (region) => [
      ...region.querySelectorAll('[data-bs-spy="scroll"]'),
    ],
    ViewClass: BootstrapScrollspyView,
    idPrefix: 'bs-scrollspy',
  },
  {
    elementsIn: (region) => [...region.querySelectorAll('.toast')],
    ViewClass: BootstrapToastView,
    idPrefix: 'bs-toast',
  },
];

let adoptedCount = 0;

export class BootstrapRegionTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsRegion$';
    super(context, traitPrefix);
  }

  // A modal or an offcanvas that has closed says which element opened it: the
  // element is the event's srcElement. It is this region's to focus only if it is in it.
  // (The region's element is read when a payload arrives: this is asked for
  // before the region has one.)
  static bsRegion$ActionListeners() {
    const openedFromHere = new ChannelPayloadFilter({
      srcElement: (opener) => this.props.el.contains(opener?.el ?? null),
    });

    return [
      [
        'CHANNEL_BOOTSTRAP_MODAL_HIDDEN_EVENT',
        'bsRegion$ReturnFocus',
        openedFromHere,
      ],
      [
        'CHANNEL_BOOTSTRAP_OFFCANVAS_HIDDEN_EVENT',
        'bsRegion$ReturnFocus',
        openedFromHere,
      ],
      ['CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_EVENT', 'bsRegion$OnButtonToggle'],
      ['CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_EVENT', 'bsRegion$OnCollapseShow'],
      ['CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_EVENT', 'bsRegion$OnCollapseHide'],
      // A region that composes BootstrapScrollspyNavTraits (BootstrapRegionView
      // does) also answers for the navs in it that a scrollspy follows.
      ...(this.bsScrollspyNav$ActionListeners?.() ?? []),
    ];
  }

  // Only what the markup has is declared, so a region of plain text declares
  // nothing.
  static bsRegion$BroadcastEvents(props = this.props) {
    return [
      ...BROADCASTS.filter(
        ([selector]) => props.el.querySelector(selector) !== null,
      ),
      ...(this.bsScrollspyNav$BroadcastEvents?.() ?? []),
    ];
  }

  static bsRegion$OnRendered() {
    this.bsRegion$PrepareLinks();
    // The navs a scrollspy follows are marked before the scrollspy is adopted.
    this.bsScrollspyNav$Prepare?.();
    this.bsRegion$AdoptComponents();
  }

  /**
   * A link that toggles or dismisses is not followed: Bootstrap stops the
   * browser's own handling of it. Here that is declared on the element, which
   * is where the UI channel reads it.
   *
   * Neither is a link to `#`. In this app an address is a route, and `#` would
   * be read as a move to another page.
   *
   * A link may name what it toggles by its `href` (Bootstrap reads that where
   * there is no `data-bs-target`). The payload of a press is the pressed
   * element's dataset, so the `href` is put there, as `href`: the channel is
   * told what the link names, and does not go to the element to ask.
   */
  static bsRegion$PrepareLinks(props = this.props) {
    props.el
      .querySelectorAll(
        `a[data-bs-toggle], a[data-bs-dismiss], ${PLACEHOLDER_LINK}`,
      )
      .forEach((link) => {
        link.dataset.eventPreventDefault = 'true';
        link.dataset.href = link.getAttribute('href') ?? '';
      });
  }

  /**
   * Each component in the markup that has a life of its own is adopted by its
   * own view, where it is. An adopted element is known by its id, so one with
   * none is given one.
   */
  static bsRegion$AdoptComponents(props = this.props) {
    ADOPTED.forEach(({ elementsIn, ViewClass, idPrefix }) => {
      elementsIn(props.el).forEach((el) => {
        if (el.id === '') {
          adoptedCount += 1;
          el.id = `${idPrefix}-${adoptedCount}`;
        }

        new ViewClass({ el });
      });
    });
  }

  // The element that opened a modal or an offcanvas gets the focus back when
  // that has gone, if it can still be seen (Bootstrap does the same).
  static bsRegion$ReturnFocus(e) {
    const { el } = e.srcElement;

    if (el.getClientRects().length > 0) {
      el.focus();
    }
  }

  /**
   * A button that stays pressed (`data-bs-toggle="button"`): `.active` and
   * `aria-pressed` turn together. The button is the one that was pressed, if
   * it is in this region, or the ones a request named that are in it.
   */
  static bsRegion$OnButtonToggle(e, props = this.props) {
    const { target = '' } = e.payload;
    const pressed = e.srcElement?.el;
    const named = (selector) => {
      try {
        return [...props.el.querySelectorAll(selector)];
      } catch {
        return [];
      }
    };
    const buttons =
      target !== ''
        ? named(target)
        : [pressed].filter((el) => el && props.el.contains(el));

    buttons.forEach((button) => {
      button.setAttribute('aria-pressed', button.classList.toggle('active'));
    });
  }

  // The controls of this region that open and shut a collapse, each with what
  // its selector names (one collapse or several).
  static bsRegion$CollapseTriggersOf(collapseId, props = this.props) {
    const named = (selector) => {
      try {
        return selector === '' ? [] : [...document.querySelectorAll(selector)];
      } catch {
        return [];
      }
    };

    return [...props.el.querySelectorAll('[data-bs-toggle="collapse"]')]
      .map((trigger) => ({
        trigger,
        targets: named(
          targetSelectorFrom({
            bsTarget: trigger.dataset.bsTarget,
            href: trigger.getAttribute('href'),
          }),
        ),
      }))
      .filter(({ targets }) => targets.some((el) => el.id === collapseId));
  }

  // A collapse is opening: what controls it says so.
  static bsRegion$OnCollapseShow(e) {
    this.bsRegion$CollapseTriggersOf(e.payload.collapseId).forEach(
      ({ trigger }) => {
        trigger.classList.remove('collapsed');
        trigger.setAttribute('aria-expanded', 'true');
      },
    );
  }

  // A collapse is shutting. A control of several says so once the first of
  // them is shut (Bootstrap's own reading).
  static bsRegion$OnCollapseHide(e) {
    const { collapseId } = e.payload;

    this.bsRegion$CollapseTriggersOf(collapseId)
      .filter(
        ({ targets }) =>
          targets[0].id === collapseId ||
          targets[0].classList.contains('show') === false,
      )
      .forEach(({ trigger }) => {
        trigger.classList.add('collapsed');
        trigger.setAttribute('aria-expanded', 'false');
      });
  }
}
