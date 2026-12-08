import { SpyneTrait } from 'spyne';
import { pageTitle } from 'traits/utils/page-title.js';

export class AppPageTitleTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'appPageTitle$';
    super(context, traitPrefix);
  }

  /**
   * The site's title, kept before any page changes it. It is the document's
   * own title as the app starts; in a page's own file written by the static
   * build that title is already the page's, so the build leaves the site's on
   * the root element (`data-site-title`) and it is read from there.
   */
  static appPageTitle$KeepSiteTitle() {
    this.props.siteTitle =
      document.documentElement.dataset.siteTitle ?? document.title;
  }

  /** The page the app has moved to gives the document its title. */
  static appPageTitle$OnPageData(e) {
    document.title = pageTitle(e.payload, this.props.siteTitle);
  }
}
