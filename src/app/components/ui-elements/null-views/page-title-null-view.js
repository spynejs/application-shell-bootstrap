import { ViewStream } from 'spyne';
import { AppPageTitleTraits } from 'traits/app/app-page-title-traits.js';

/**
 * The document's title, kept to the page the app is on.
 *
 * The title is not in any view's element, so no view that draws a page owns
 * it. This view has no presence of its own (appendToNull) and is added once,
 * by the app container; it hears each page the app channel announces and
 * writes that page's title.
 */
export class PageTitleNullView extends ViewStream {
  constructor(props = {}) {
    props.channels = ['CHANNEL_APP'];
    props.traits = [AppPageTitleTraits];
    super(props);
  }

  addActionListeners() {
    return [
      [
        'CHANNEL_APP_INIT_EVENT|CHANNEL_APP_PAGE_DATA_EVENT',
        'appPageTitle$OnPageData',
      ],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {
    this.appPageTitle$KeepSiteTitle();
  }
}
