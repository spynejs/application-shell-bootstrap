import { SpyneTrait, ChannelPayloadFilter } from 'spyne';

const SPY = '[data-bs-spy="scroll"]';
// A link that points at a section: an address that is only a hash, and not
// the placeholder `#`. A dropdown's toggle is not one.
const SECTION_LINK = '[href^="#"]:not([href="#"]):not([data-bs-toggle])';
const LINK_ITEMS = '.nav-link, .nav-item > .nav-link, .list-group-item';

const isDisabled = (el) =>
  el.disabled === true || el.classList.contains('disabled');

const hashOf = (link) => {
  try {
    return decodeURI(link.hash ?? '');
  } catch {
    return '';
  }
};

// The nav a selector names in a region, or null. No selector names the region
// itself, as Bootstrap falls back to the whole page.
const navIn = (regionEl, selector) => {
  if (selector === '') {
    return regionEl;
  }

  try {
    return regionEl.querySelector(selector);
  } catch {
    return null;
  }
};

// What a region does for the navs in it that a scrollspy follows. A spied
// element knows nothing of its nav, which is somewhere else in the region:
// the region answers for the nav's links, and marks the one whose section is
// the current one.
//
// Composed by a region beside BootstrapRegionTraits. Its methods read
// `props.el`, the region's element, and nothing outside it.
export class BootstrapScrollspyNavTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsScrollspyNav$';
    super(context, traitPrefix);
  }

  // The selectors of the navs that the spied elements in a region follow.
  static bsScrollspyNav$TargetsIn(regionEl) {
    return [
      ...new Set(
        [...regionEl.querySelectorAll(SPY)]
          .map((spy) => spy.dataset.bsTarget ?? '')
          .filter((selector) => navIn(regionEl, selector) !== null),
      ),
    ];
  }

  // What the region listens for. The nav is read when a payload arrives: this
  // is asked for before the region has an element.
  static bsScrollspyNav$ActionListeners() {
    const navIsHere = new ChannelPayloadFilter({
      target: (selector) => navIn(this.props.el, selector ?? '') !== null,
    });

    return [
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_CALL_EVENT',
        'bsScrollspyNav$OnLinksCall',
        navIsHere,
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_ACTIVATE_EVENT',
        'bsScrollspyNav$OnActivate',
        navIsHere,
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_CLEAR_EVENT',
        'bsScrollspyNav$OnClear',
        navIsHere,
      ],
    ];
  }

  // What the region broadcasts: a press on a section link of a followed nav.
  static bsScrollspyNav$BroadcastEvents(props = this.props) {
    return this.bsScrollspyNav$TargetsIn(props.el)
      .map((selector) =>
        selector === '' ? SECTION_LINK : `${selector} ${SECTION_LINK}`,
      )
      .filter((selector) => props.el.querySelector(selector) !== null)
      .map((selector) => [selector, 'click']);
  }

  /**
   * The section links of each followed nav are not followed as addresses: in
   * this app an address is a route, and `#section` would be read as a move to
   * another page. That is declared on the link, where the UI channel reads it.
   * Each link is also told which nav it is in, so the channel knows a press on
   * it for what it is.
   */
  static bsScrollspyNav$Prepare(props = this.props) {
    this.bsScrollspyNav$TargetsIn(props.el).forEach((selector) => {
      navIn(props.el, selector)
        .querySelectorAll(SECTION_LINK)
        .forEach((link) => {
          link.dataset.eventPreventDefault = 'true';
          link.dataset.scrollspyNav = selector;
        });
    });
  }

  // The sections a nav's links point at, in the order of the links. A link
  // that is disabled points at nothing (Bootstrap's own reading).
  static bsScrollspyNav$OnLinksCall(e, props = this.props) {
    const { spyId, target = '' } = e.payload;
    const hashes = [...navIn(props.el, target).querySelectorAll('[href]')]
      .filter((link) => isDisabled(link) === false)
      .map(hashOf)
      .filter((hash) => hash.length > 1);
    const action = 'CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { spyId, target, hashes: [...new Set(hashes)] },
      action,
    );
  }

  static bsScrollspyNav$LinkFor(nav, hash) {
    return [...nav.querySelectorAll('[href]')].find(
      (link) => isDisabled(link) === false && hashOf(link) === hash,
    );
  }

  static bsScrollspyNav$ClearWithin(el) {
    el.classList.remove('active');
    el.querySelectorAll('[href].active').forEach((link) =>
      link.classList.remove('active'),
    );
  }

  /**
   * A section is the current one. Every link of the nav is cleared and the
   * section's link is made the active one, with what stands over it: the
   * toggle of the dropdown it is an item of, or, in a nested nav, the link
   * that comes before each nav it is inside (Bootstrap's _activateParents).
   */
  static bsScrollspyNav$OnActivate(e, props = this.props) {
    const { target = '', active } = e.payload;
    const nav = navIn(props.el, target);
    const link = BootstrapScrollspyNavTraits.bsScrollspyNav$LinkFor(
      nav,
      active,
    );

    BootstrapScrollspyNavTraits.bsScrollspyNav$ClearWithin(nav);

    if (link === undefined) {
      return;
    }

    link.classList.add('active');

    if (link.classList.contains('dropdown-item')) {
      link
        .closest('.dropdown')
        ?.querySelector('.dropdown-toggle')
        ?.classList.add('active');
      return;
    }

    for (
      let group = link.parentElement?.closest('.nav, .list-group') ?? null;
      group !== null;
      group = group.parentElement?.closest('.nav, .list-group') ?? null
    ) {
      let before = group.previousElementSibling;

      while (before !== null && before.matches(LINK_ITEMS) === false) {
        before = before.previousElementSibling;
      }

      before?.classList.add('active');
    }
  }

  // A section has left what is watched: its own link is cleared, and no other.
  static bsScrollspyNav$OnClear(e, props = this.props) {
    const { target = '', cleared } = e.payload;
    const link = BootstrapScrollspyNavTraits.bsScrollspyNav$LinkFor(
      navIn(props.el, target),
      cleared,
    );

    if (link !== undefined) {
      BootstrapScrollspyNavTraits.bsScrollspyNav$ClearWithin(link);
    }
  }
}
