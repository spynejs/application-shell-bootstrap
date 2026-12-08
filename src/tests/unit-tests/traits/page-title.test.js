import { expect } from 'chai';
import { pageTitle } from '/src/app/traits/utils/page-title.js';

describe('pageTitle', () => {
  const site = 'Application Shell';

  it('should give a page its title, then the site’s', () => {
    expect(pageTitle({ pageId: 'about', title: 'About Us' }, site)).to.eq(
      'About Us | Application Shell',
    );
  });

  it('should give the home page the site’s title alone', () => {
    expect(pageTitle({ pageId: 'home', title: 'Landing page' }, site)).to.eq(
      site,
    );
  });

  it('should treat a page under home as a page of its own', () => {
    expect(
      pageTitle({ pageId: 'home', topicId: 'news', title: 'News' }, site),
    ).to.eq('News | Application Shell');
  });

  it('should give a page at the second and third level its own title', () => {
    expect(
      pageTitle(
        { pageId: 'page-view', topicId: 'card-a', title: 'Card A' },
        site,
      ),
    ).to.eq('Card A | Application Shell');
    expect(
      pageTitle(
        { pageId: 'a', topicId: 'b', optionId: 'c', title: 'Movement' },
        site,
      ),
    ).to.eq('Movement | Application Shell');
  });

  it('should give a page with no title, or only spaces, the site’s', () => {
    expect(pageTitle({ pageId: 'about' }, site)).to.eq(site);
    expect(pageTitle({ pageId: 'about', title: '   ' }, site)).to.eq(site);
  });

  it('should trim a title', () => {
    expect(pageTitle({ pageId: 'about', title: ' About Us ' }, site)).to.eq(
      'About Us | Application Shell',
    );
  });

  it('should give an address that is no page the site’s title', () => {
    expect(pageTitle({ pageId: '404', is404: true }, site)).to.eq(site);
    expect(
      pageTitle({ pageId: 'about', title: 'About', is404: true }, site),
    ).to.eq(site);
  });

  it('should give a page its title alone where the site has none', () => {
    expect(pageTitle({ pageId: 'about', title: 'About Us' }, '')).to.eq(
      'About Us',
    );
  });
});
