import { ViewStream, safeClone, SpyneAppProperties } from 'spyne';
import { PageItemCoreTraits } from 'traits/page/page-item-core-traits.js';
import PageTmpl from './templates/page.tmpl.html';

export class PageView extends ViewStream {
  constructor(props = {}) {
    props.class = `page-view page-view-${props?.data?.pageId}`;
    props.channels = [['CHANNEL_ROUTE', true]];
    props.traits = [PageItemCoreTraits];
    props.data = safeClone(props.data);
    props.data.href = SpyneAppProperties.getHrefFromData(props.data);
    props.template = PageTmpl;

    super(props);
  }
  addActionListeners() {
    return [['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream']];
  }

  broadcastEvents() {
    // The page's links to other pages, wherever in the page they are. Only
    // those: a link that is a Bootstrap control is broadcast by the region it
    // is in (components/bootstrap/bootstrap-region-view.js), and one event must
    // not be sent twice.
    return [['a[data-channel="ROUTE"]', 'click']];
  }

  onRendered() {
    this.pageItemCore$onRendered();
  }
}
