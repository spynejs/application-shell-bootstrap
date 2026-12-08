import { SpyneTrait } from 'spyne';
import { targetSelectorFrom } from 'traits/utils/bootstrap-options.js';

const TAB =
  '[data-bs-toggle="tab"], [data-bs-toggle="pill"], [data-bs-toggle="list"]';
const isDisabled = (tab) =>
  tab.disabled === true || tab.classList.contains('disabled');
const paneSelectorOf = (tab) =>
  tab === null || tab === undefined
    ? ''
    : targetSelectorFrom({
        bsTarget: tab.dataset.bsTarget,
        href: tab.getAttribute('href'),
      });

export class BootstrapTabListTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsTabList$';
    super(context, traitPrefix);
  }

  // The tab of this list a selector names, or null.
  static bsTabList$TabNamed(el, selector) {
    if (typeof selector !== 'string' || selector === '') {
      return null;
    }

    try {
      return (
        [...el.querySelectorAll(TAB)].find((tab) => tab.matches(selector)) ??
        null
      );
    } catch {
      return null;
    }
  }

  /**
   * What Bootstrap writes on a list of tabs when it first meets it: the roles,
   * `aria-selected` on each tab, and `tabindex="-1"` on the ones that are not
   * active, so that Tab reaches the active tab and the arrow keys the rest.
   * Nothing the markup already says is overwritten.
   */
  static bsTabList$SetInitialAttributes(props = this.props) {
    const setIfAbsent = (el, name, value) => {
      if (el.hasAttribute(name) === false) {
        el.setAttribute(name, value);
      }
    };

    setIfAbsent(props.el, 'role', 'tablist');

    props.el.querySelectorAll(TAB).forEach((tab) => {
      const isActive = tab.classList.contains('active');
      const outer = tab.closest('.nav-item, .list-group-item');

      tab.setAttribute('aria-selected', isActive);
      if (outer !== null && outer !== tab) {
        setIfAbsent(outer, 'role', 'presentation');
      }
      if (isActive === false) {
        tab.setAttribute('tabindex', '-1');
      }
      setIfAbsent(tab, 'role', 'tab');
    });
  }

  static bsTabList$OnPress(e) {
    this.bsTabList$Activate(e.srcElement.el);
  }

  static bsTabList$OnCall(e) {
    const tab = BootstrapTabListTraits.bsTabList$TabNamed(
      this.props.el,
      e.payload.tab,
    );

    this.bsTabList$Activate(tab);
  }

  /**
   * An arrow key, Home or End, with the focus on one of the tabs: the focus
   * goes to the next tab that is not disabled, round the ends, and that tab
   * becomes the active one.
   */
  static bsTabList$OnStep(e, props = this.props) {
    const tabs = [...props.el.querySelectorAll(TAB)].filter(
      (tab) => isDisabled(tab) === false,
    );
    const { key } = e.payload;
    const from = tabs.indexOf(e.srcElement.el);
    const forward = key === 'ArrowRight' || key === 'ArrowDown';
    const stepped = (from + (forward ? 1 : -1) + tabs.length) % tabs.length;
    const to = { Home: 0, End: tabs.length - 1 }[key] ?? stepped;
    const next = tabs[to];

    if (next === undefined) {
      return;
    }

    next.focus({ preventScroll: true });
    this.bsTabList$Activate(next);
  }

  // The tab becomes the active one of its list, and the panes are told.
  static bsTabList$Activate(tab, props = this.props) {
    if (
      tab === null ||
      tab === undefined ||
      isDisabled(tab) ||
      tab.classList.contains('active')
    ) {
      return;
    }

    const previous =
      [...props.el.querySelectorAll(TAB)].find((other) =>
        other.classList.contains('active'),
      ) ?? null;

    if (previous !== null) {
      previous.classList.remove('active');
      previous.setAttribute('aria-selected', false);
      previous.setAttribute('tabindex', '-1');
    }

    tab.classList.add('active');
    tab.setAttribute('aria-selected', true);
    tab.removeAttribute('tabindex');

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        listId: props.el.id,
        show: paneSelectorOf(tab),
        hide: paneSelectorOf(previous),
      },
      'CHANNEL_BOOTSTRAP_TAB_CHANGE_REQUEST',
    );
  }
}
