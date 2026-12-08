import { SpyneTrait } from 'spyne';

export class NavBreadcrumbViewTraits extends SpyneTrait {
  constructor(context) {
    super(context, 'navBreadcrumbView$');
  }

  /**
   * Pure derivation: everything this crumb needs to render, computed from
   * the route payload plus this view's own coordinates (bcProps, navLevel).
   *
   *  isVisible  — route's active paths include any of this crumb's keys (and not home)
   *  isActive   — deeper path levels exist beyond this crumb (it links "up")
   *  isSelected — this crumb owns pathInnermost: the terminal crumb (aria-current)
   */
  static navBreadcrumbView$DeriveState(payload, props = this.props) {
    const { bcProps, navLevel, navLinks } = props;
    const { paths = [], pathInnermost, routeData = {} } = payload;

    const isHome = routeData.pageId === 'home';
    const onCurrentPath = bcProps.some((p) => paths.includes(p));

    const isVisible = !isHome && onCurrentPath;
    const isSelected = isVisible && bcProps.includes(pathInnermost);
    const isActive = isVisible && paths.length > navLevel;

    if (!isVisible) return { isVisible, isActive, isSelected };

    // The route's keys from the top down to this crumb. A link is this crumb's
    // only when it agrees with the route on every one of them: two branches may
    // use the same id at a level (`contact` under two pages), and a match on
    // this level's key alone would take the first of them.
    const ownKeys = paths.slice(0, navLevel);

    const navLink = navLinks.find(
      (link) =>
        link.navLevel === navLevel &&
        ownKeys.every((p) => link[p] === routeData[p]),
    );

    return { isVisible, isActive, isSelected, navLink };
  }

  static navBreadcrumbView$UpdateLink(e) {
    const { payload } = e;
    const { isVisible, isActive, isSelected, navLink } =
      this.navBreadcrumbView$DeriveState(payload);

    // A crumb with nothing to say is not shown: one off the route's path, or
    // one at a level the nav links have no entry for.
    const isShown = isVisible && navLink !== undefined;

    this.props.el$.setClass(
      [
        'breadcrumbs-item',
        !isShown && 'breadcrumbs-item--hidden',
        isActive ? 'breadcrumbs-item--active' : 'breadcrumbs-item--inactive',
      ]
        .filter(Boolean)
        .join(' '),
    );

    // aria-current marks the terminal crumb only; hidden/terminal leave the tab order
    if (isSelected) {
      this.props.el.setAttribute('aria-current', 'page');
    } else {
      this.props.el.removeAttribute('aria-current');
    }
    this.props.el.tabIndex = isSelected || !isShown ? -1 : 0;

    // A crumb that is not shown keeps no link to follow.
    if (!isShown) {
      this.props.link$.el.innerText = '';
      this.props.link$.el.removeAttribute('href');
      return;
    }

    this.props.link$.el.innerText = navLink.title;

    // Only ancestors link "up". The terminal crumb is the current page: with
    // no href it leaves the tab order and reads as text (the --inactive class
    // gates pointer interaction in CSS).
    if (isActive) {
      this.props.link$.el.href = navLink.href;
    } else {
      this.props.link$.el.removeAttribute('href');
    }

    // Write this link's route coordinates into its dataset — dataset reads are
    // live, so the crumb remains a correct ROUTE link as the app navigates.
    for (const key of payload.paths) {
      if (navLink[key] !== undefined) {
        this.props.link$.el.dataset[key] = navLink[key];
      }
    }
  }

  navBreadcrumbView$UIBreadcrumbOnRendered() {
    this.props.link$ = this.props.el$('a');
    if (this.props.initPayload) {
      this.navBreadcrumbView$UpdateLink({ payload: this.props.initPayload });
    }
  }
}
