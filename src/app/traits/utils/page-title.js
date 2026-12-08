/**
 * A page's title, as the browser's tab and a search result show it.
 *
 * A page of its own is "its title | the site's title": the page's `title` in
 * app.model.json, then the title index.tmpl.html gives the site. The home
 * page, a page with no title, and an address that is no page have the site's
 * title alone.
 *
 * It is one rule with two readers, and they must agree: the app writes it on
 * every page change (AppPageTitleTraits), and the static build writes it into
 * each page's own file (scripts/build-static.mjs). So it is plain JavaScript
 * with nothing imported, which Node can read as the browser does.
 */
export const pageTitle = (page = {}, siteTitle = '') => {
  const { pageId, topicId, optionId, title, is404 } = page;
  const isHome = pageId === 'home' && !topicId && !optionId;
  const own = typeof title === 'string' ? title.trim() : '';

  if (isHome || is404 === true || own === '') {
    return siteTitle;
  }

  return siteTitle ? `${own} | ${siteTitle}` : own;
};
