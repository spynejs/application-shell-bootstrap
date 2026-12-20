import { expect } from 'chai';
import {
  arrowAlong,
  dropdownPlacementFrom,
  oppositeOf,
  place,
} from '/src/app/traits/utils/bootstrap-placement.js';
import {
  conformModalOptions,
  conformOffcanvasOptions,
  conformTipOptions,
  conformTipTriggers,
  conformToastOptions,
  offcanvasKeepsFocus,
  optionIsOn,
  pressClosesDropdown,
  targetSelectorFrom,
  tipHasContent,
} from '/src/app/traits/utils/bootstrap-options.js';
import { sanitizeHtml } from '/src/app/traits/utils/bootstrap-sanitize.js';
import {
  conformCarouselOptions,
  neighborIndex,
  swipeDirection,
} from '/src/app/traits/utils/bootstrap-carousel.js';
import { transitionMsFrom } from '/src/app/traits/utils/bootstrap-transition.js';
import { BootstrapDropdownTraits } from '/src/app/traits/bootstrap/bootstrap-dropdown-traits.js';

// The arithmetic and the option reading behind the Bootstrap components. None
// of these touch a view or a channel.

const boundary = { left: 0, top: 0, right: 1000, bottom: 800 };

describe('bootstrap placement', () => {
  const reference = { left: 400, top: 300, width: 100, height: 40 };
  const floating = { width: 160, height: 60 };

  it('should put a bottom-start menu under its toggle, the offset away', () => {
    expect(
      place({
        reference,
        floating,
        boundary,
        placement: 'bottom-start',
        offset: [0, 2],
      }),
    ).to.deep.eq({ placement: 'bottom-start', x: 400, y: 342 });
  });

  it('should center a top tooltip over its reference', () => {
    expect(
      place({
        reference,
        floating,
        boundary,
        placement: 'top',
        offset: [0, 6],
      }),
    ).to.deep.eq({ placement: 'top', x: 370, y: 234 });
  });

  it('should take the opposite side where the one asked for does not fit', () => {
    const low = { ...reference, top: 770 };

    expect(
      place({ reference: low, floating, boundary, placement: 'bottom-start' })
        .placement,
    ).to.eq('top-start');
    expect(oppositeOf('right-end')).to.eq('left-end');
  });

  it('should try the fallback placements in order', () => {
    const atTop = { ...reference, top: 10 };

    expect(
      place({
        reference: atTop,
        floating,
        boundary,
        placement: 'top',
        fallbackPlacements: ['top', 'right', 'bottom', 'left'],
      }).placement,
    ).to.eq('right');
  });

  it('should slide along its side to stay inside the boundary', () => {
    const atEdge = { ...reference, left: 950, width: 40 };
    const { x } = place({
      reference: atEdge,
      floating,
      boundary,
      placement: 'bottom',
    });

    expect(x).to.eq(840);
  });

  it('should put the arrow under the middle of the reference', () => {
    expect(
      arrowAlong({
        reference,
        floating,
        corner: { x: 370, y: 234 },
        placement: 'top',
        arrowLength: 12,
      }),
    ).to.eq(74);
  });

  it('should measure the arrow from inside a border, and land on the half pixel', () => {
    expect(
      arrowAlong({
        reference: { left: 105, top: 0, width: 136.21875, height: 38 },
        floating: { width: 114.609375, height: 55 },
        corner: { x: 105 + 136.21875 / 2 - 114.609375 / 2, y: -63 },
        placement: 'top',
        arrowLength: 16,
        inside: { width: 113, height: 53 },
      }),
    ).to.be.closeTo(48.5, 1e-9);
  });

  it('should keep the arrow on the floating element', () => {
    expect(
      arrowAlong({
        reference: { ...reference, left: 950, width: 40 },
        floating,
        corner: { x: 700, y: 0 },
        placement: 'bottom',
        arrowLength: 12,
      }),
    ).to.eq(148);
  });

  it('should read a dropdown’s placement from its classes', () => {
    expect(dropdownPlacementFrom({ classes: ['dropdown'] })).to.eq(
      'bottom-start',
    );
    expect(dropdownPlacementFrom({ classes: ['dropup'], isEnd: true })).to.eq(
      'top-end',
    );
    expect(dropdownPlacementFrom({ classes: ['dropend'] })).to.eq(
      'right-start',
    );
    expect(dropdownPlacementFrom({ classes: ['dropstart'], rtl: true })).to.eq(
      'right-start',
    );
    expect(dropdownPlacementFrom({ classes: ['dropdown-center'] })).to.eq(
      'bottom',
    );
  });
});

describe('bootstrap options', () => {
  it('should read an option given as an attribute’s text or as a value', () => {
    expect(optionIsOn('false')).to.eq(false);
    expect(optionIsOn(false)).to.eq(false);
    expect(optionIsOn('true')).to.eq(true);
    expect(optionIsOn(undefined)).to.eq(true);
    expect(optionIsOn(undefined, false)).to.eq(false);
  });

  it('should give a modal its defaults, and keep a static backdrop', () => {
    expect(conformModalOptions()).to.deep.eq({
      backdrop: true,
      keyboard: true,
      focus: true,
    });
    expect(
      conformModalOptions({ backdrop: 'static', keyboard: 'false' }),
    ).to.deep.eq({
      backdrop: 'static',
      keyboard: false,
      focus: true,
    });
  });

  it('should take a target from data-bs-target, or from an href that is a selector', () => {
    expect(targetSelectorFrom({ bsTarget: '#a', href: '#b' })).to.eq('#a');
    expect(targetSelectorFrom({ href: '#b' })).to.eq('#b');
    expect(targetSelectorFrom({ href: '#' })).to.eq('');
    expect(targetSelectorFrom({ href: '/about' })).to.eq('');
  });

  it('should decide whether a press closes a dropdown', () => {
    expect(pressClosesDropdown({})).to.eq(true);
    expect(pressClosesDropdown({ autoClose: false })).to.eq(false);
    expect(pressClosesDropdown({ onToggle: true })).to.eq(false);
    expect(pressClosesDropdown({ autoClose: 'inside', inMenu: false })).to.eq(
      false,
    );
    expect(pressClosesDropdown({ autoClose: 'outside', inMenu: true })).to.eq(
      false,
    );
    expect(pressClosesDropdown({ inMenu: true, inField: true })).to.eq(false);
    expect(pressClosesDropdown({ inMenu: true, isTab: true })).to.eq(false);
  });

  it('should give a toast five seconds unless told otherwise', () => {
    expect(conformToastOptions()).to.deep.eq({
      autohide: true,
      delay: 5000,
      animation: true,
    });
    expect(
      conformToastOptions({ autohide: 'false', delay: '10000' }),
    ).to.deep.eq({
      autohide: false,
      delay: 10000,
      animation: true,
    });
  });

  it('should let the page behind an offcanvas scroll only when told', () => {
    expect(conformOffcanvasOptions()).to.deep.eq({
      backdrop: true,
      keyboard: true,
      scroll: false,
    });
    expect(
      conformOffcanvasOptions({ scroll: 'true', backdrop: 'false' }),
    ).to.deep.eq({
      backdrop: false,
      keyboard: true,
      scroll: true,
    });
  });

  it('should keep the focus in an offcanvas unless the page is scrollable and bare', () => {
    expect(offcanvasKeepsFocus({ backdrop: true, scroll: false })).to.eq(true);
    expect(offcanvasKeepsFocus({ backdrop: true, scroll: true })).to.eq(true);
    expect(offcanvasKeepsFocus({ backdrop: false, scroll: true })).to.eq(false);
  });

  it('should show a tooltip on hover and focus, a popover on a press', () => {
    expect(conformTipTriggers({ bsToggle: 'tooltip' }).triggers).to.deep.eq([
      'hover',
      'focus',
    ]);
    expect(conformTipTriggers({ bsToggle: 'popover' }).triggers).to.deep.eq([
      'click',
    ]);
    expect(
      conformTipTriggers({ bsToggle: 'popover', bsTrigger: 'focus' }).triggers,
    ).to.deep.eq(['focus']);
    expect(conformTipTriggers({ bsTrigger: 'manual' }).triggers).to.deep.eq([]);
  });

  it('should read a tip’s delay as one number or as show and hide', () => {
    expect(conformTipTriggers({ bsDelay: '300' }).delay).to.deep.eq({
      show: 300,
      hide: 300,
    });
    expect(
      conformTipTriggers({ bsDelay: '{"show":500,"hide":100}' }).delay,
    ).to.deep.eq({
      show: 500,
      hide: 100,
    });
    expect(conformTipTriggers({}).delay).to.deep.eq({ show: 0, hide: 0 });
  });

  it('should place a tooltip on top and a popover on the right by default', () => {
    expect(conformTipOptions({ kind: 'tooltip', title: 'a' })).to.include({
      placement: 'top',
      html: false,
      animation: true,
    });
    expect(conformTipOptions({ kind: 'tooltip' }).offset).to.deep.eq([0, 6]);
    expect(conformTipOptions({ kind: 'popover' }).placement).to.eq('right');
    expect(conformTipOptions({ kind: 'popover' }).offset).to.deep.eq([0, 8]);
    expect(
      conformTipOptions({
        kind: 'popover',
        placement: 'bottom',
        offset: '10,20',
      }),
    ).to.include({
      placement: 'bottom',
    });
  });

  it('should show nothing where a tip has nothing to say', () => {
    expect(tipHasContent({ kind: 'tooltip', title: '', content: 'x' })).to.eq(
      false,
    );
    expect(tipHasContent({ kind: 'popover', title: '', content: 'x' })).to.eq(
      true,
    );
    expect(tipHasContent({ kind: 'tooltip', title: 'x', content: '' })).to.eq(
      true,
    );
  });
});

describe('bootstrap sanitizeHtml', () => {
  it('should keep what the allow-list allows', () => {
    expect(sanitizeHtml('<em>Tooltip</em> <u>with</u> <b>HTML</b>')).to.eq(
      '<em>Tooltip</em> <u>with</u> <b>HTML</b>',
    );
  });

  it('should drop scripts, handlers and unsafe addresses', () => {
    expect(sanitizeHtml('<b onclick="x()">a</b><script>x()</script>')).to.eq(
      '<b>a</b>',
    );
    expect(sanitizeHtml('<a href="javascript:x()">a</a>')).to.eq('<a>a</a>');
    expect(sanitizeHtml('<a href="https://example.com" style="x">a</a>')).to.eq(
      '<a href="https://example.com">a</a>',
    );
    expect(sanitizeHtml('<iframe src="x"></iframe>ok')).to.eq('ok');
  });
});

describe('bootstrap carousel helpers', () => {
  it('should come round at the ends only where it wraps', () => {
    expect(
      neighborIndex({ count: 3, active: 2, isNext: true, wrap: true }),
    ).to.eq(0);
    expect(
      neighborIndex({ count: 3, active: 2, isNext: true, wrap: false }),
    ).to.eq(2);
    expect(
      neighborIndex({ count: 3, active: 0, isNext: false, wrap: true }),
    ).to.eq(2);
    expect(
      neighborIndex({ count: 3, active: 1, isNext: true, wrap: true }),
    ).to.eq(2);
  });

  it('should give a carousel Bootstrap’s defaults', () => {
    expect(conformCarouselOptions()).to.deep.eq({
      interval: 5000,
      keyboard: true,
      pause: 'hover',
      ride: false,
      touch: true,
      wrap: true,
    });
    expect(
      conformCarouselOptions({ ride: 'carousel', interval: '2000' }),
    ).to.include({
      ride: 'carousel',
      interval: 2000,
    });
  });

  it('should not read a short drag as a swipe', () => {
    expect(swipeDirection(10)).to.eq('');
    expect(swipeDirection(-39)).to.eq('');
    expect(swipeDirection(80)).to.not.eq('');
    expect(swipeDirection(-80)).to.not.eq(swipeDirection(80));
  });
});

describe('bootstrap transition time', () => {
  it('should add the first duration and the first delay', () => {
    expect(
      transitionMsFrom({ transitionDuration: '0.15s', transitionDelay: '0s' }),
    ).to.eq(150);
    expect(
      transitionMsFrom({
        transitionDuration: '0.3s, 1s',
        transitionDelay: '0.1s',
      }),
    ).to.eq(400);
    expect(
      transitionMsFrom({ transitionDuration: '0s', transitionDelay: '0s' }),
    ).to.eq(0);
    expect(transitionMsFrom()).to.eq(0);
  });
});

describe('bsDropdown$Prepare', () => {
  const held = (html) => {
    const el = document.createElement('div');

    el.id = 'held';
    el.innerHTML = html;
    BootstrapDropdownTraits.bsDropdown$Prepare({ el });

    return [...el.children].map((part) => part.dataset.dropdownId);
  };
  const toggle = '<button data-bs-toggle="dropdown"></button>';
  const menu = '<ul class="dropdown-menu"></ul>';

  it('should give a toggle and its menu the id of the element that holds them', () => {
    expect(held(`${toggle}${menu}`)).to.deep.eq(['held', 'held']);
  });

  it('should pair a split button with the menu after its toggle', () => {
    expect(held(`<button></button>${toggle}${menu}`)).to.deep.eq([
      undefined,
      'held',
      'held',
    ]);
  });

  it('should pair a toggle with the menu before it where none comes after', () => {
    expect(held(`${menu}${toggle}`)).to.deep.eq(['held', 'held']);
  });

  it('should give each of two toggles in one element a dropdown of its own', () => {
    expect(held(`${toggle}${menu}<input>${toggle}${menu}`)).to.deep.eq([
      'held',
      'held',
      undefined,
      'held-2',
      'held-2',
    ]);
  });

  it('should say which ids are its own', () => {
    const el = document.createElement('div');

    el.id = 'held';
    el.innerHTML = `${toggle}${menu}<input>${toggle}${menu}`;
    BootstrapDropdownTraits.bsDropdown$Prepare({ el });

    expect(BootstrapDropdownTraits.bsDropdown$Owns(el, 'held-2')).to.eq(true);
    expect(BootstrapDropdownTraits.bsDropdown$Owns(el, 'other')).to.eq(false);
  });
});
