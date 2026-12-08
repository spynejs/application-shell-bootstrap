// Which section a scrollspy says is the current one. Bootstrap leaves the
// watching to the browser's IntersectionObserver and decides from what the
// observer reports; here the spied element measures its sections when it
// scrolls, and these work out what the observer would have reported and what
// Bootstrap decides from it. Everything is arithmetic on plain numbers: no
// SpyneJS, no document.

// A scrollspy's options, from its `data-bs-*` or from a request.
//
//   rootMargin    the observer's margin, as CSS writes one. Default
//                 '0px 0px -25%'. The deprecated `offset`, where it is a
//                 number other than 0, makes it '<offset>px 0px -30%'.
//   threshold     the shares of a section that count, ascending. Default
//                 [0.1, 0.5, 1].
//   smoothScroll  true | false. Default false.
export const conformScrollspyOptions = ({
  rootMargin,
  offset,
  threshold,
  smoothScroll,
} = {}) => {
  const px = Number.parseFloat(offset);
  const shares = (
    Array.isArray(threshold) ? threshold : String(threshold ?? '').split(',')
  )
    .map((value) => Number.parseFloat(value))
    .filter((value) => Number.isNaN(value) === false)
    .sort((a, b) => a - b);
  const margin =
    typeof rootMargin === 'string' && rootMargin.trim() !== ''
      ? rootMargin
      : '0px 0px -25%';

  return {
    rootMargin: Number.isNaN(px) || px === 0 ? margin : `${px}px 0px -30%`,
    threshold: shares.length > 0 ? shares : [0.1, 0.5, 1],
    smoothScroll: smoothScroll === true || smoothScroll === 'true',
  };
};

// The top and bottom of a margin written as CSS writes one (one to four
// values, pixels or percentages of the height), in pixels.
export const verticalMarginsOf = (rootMargin, viewHeight) => {
  const values = String(rootMargin).trim().split(/\s+/);
  const px = (value = '0px') =>
    value.endsWith('%')
      ? (Number.parseFloat(value) / 100) * viewHeight
      : Number.parseFloat(value) || 0;

  return { top: px(values[0]), bottom: px(values[2] ?? values[0]) };
};

/**
 * What the observer would say of one section now: whether it meets the
 * watched band (touching counts, as it does for the observer), and how many of
 * the thresholds its visible share has passed.
 *
 *   section  { top, height }  top is from the top edge of what scrolls
 *   band     { top, bottom }  the watched part of what scrolls
 */
export const observationOf = (section, band, threshold) => {
  const top = Math.max(section.top, band.top);
  const bottom = Math.min(section.top + section.height, band.bottom);
  const isIntersecting = bottom >= top;
  const visible = Math.max(0, bottom - top);
  const ratio =
    section.height > 0 ? visible / section.height : Number(isIntersecting);
  const passed = threshold.findIndex((share) => share > ratio);

  return {
    isIntersecting,
    index: passed === -1 ? threshold.length : passed,
  };
};

// A scrollspy as it is before anything has been measured.
export const newSpyState = () => ({
  // What was last said of each section, by its hash.
  seen: {},
  active: null,
  visibleEntryTop: 0,
  parentScrollTop: 0,
});

/**
 * One measurement. Returns the spy's new state and what follows from it, in
 * order:
 *
 *   { clear: '#id' }                     the section has left: its link is
 *                                        no longer the active one
 *   { activate: '#id', previous }        the section is the current one
 *
 * A section is reported only when what is said of it has changed, as the
 * observer reports it: the first time, when it comes in or goes out, and when
 * its visible share crosses a threshold. From the reports the choice is
 * Bootstrap's own (_observerCallback): going down, the lowest reported section
 * that is in; going up, the highest; at the very top, the first one in.
 *
 *   state      from newSpyState, or the state the last call returned
 *   sections   [{ id, top, height, offsetTop }] in the order of their links
 *   scrollTop  how far what scrolls has scrolled
 *   viewHeight the height of what scrolls
 */
export const spyStep = ({
  state,
  sections,
  scrollTop,
  viewHeight,
  rootMargin,
  threshold,
}) => {
  const margins = verticalMarginsOf(rootMargin, viewHeight);
  const band = { top: -margins.top, bottom: viewHeight + margins.bottom };
  const seen = { ...state.seen };
  const reported = sections.filter((section) => {
    const hash = `#${section.id}`;
    const now = observationOf(section, band, threshold);
    const before = seen[hash];

    seen[hash] = now;

    return (
      before === undefined ||
      before.isIntersecting !== now.isIntersecting ||
      before.index !== now.index
    );
  });
  const goingDown = scrollTop >= state.parentScrollTop;
  const steps = [];
  let { active, visibleEntryTop } = state;
  const activate = (section) => {
    const hash = `#${section.id}`;

    visibleEntryTop = section.offsetTop;

    if (active !== hash) {
      steps.push({ activate: hash, previous: active });
      active = hash;
    }
  };

  for (const section of reported) {
    const hash = `#${section.id}`;

    if (seen[hash].isIntersecting === false) {
      active = null;
      steps.push({ clear: hash });
      continue;
    }

    const isLower = section.offsetTop >= visibleEntryTop;

    if (goingDown && isLower) {
      activate(section);
      // Not scrolled at all: the first section that is in stays the one.
      if (scrollTop === 0) {
        break;
      }
      continue;
    }

    if (goingDown === false && isLower === false) {
      activate(section);
    }
  }

  return {
    state: { seen, active, visibleEntryTop, parentScrollTop: scrollTop },
    steps,
  };
};
