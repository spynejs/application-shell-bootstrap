import { SpyneTrait } from 'spyne';

export class NavMenuDrawerViewTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'navMenuDrawerView$';
    super(context, traitPrefix);
  }

  static navMenuDrawerView$SetActiveLink(e) {
    const { routeData } = e.payload;
    // Every key of the route, so a page above a third level (/work/items)
    // and the pages below it (/work/items/one) each match one link only.
    const { pageId, topicId = '', optionId = '' } = routeData;
    const activeSel = `a.site-nav-link[data-page-id='${pageId}'][data-topic-id='${topicId}'][data-option-id='${optionId}']`;
    this.props.el$('a.site-nav-link').setActiveItem('selected', activeSel);
  }
}
