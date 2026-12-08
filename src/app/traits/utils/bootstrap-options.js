// Bootstrap's options, as they arrive and as they are used. An option arrives
// as the text of a `data-bs-*` attribute ('static', 'false', 'true', '') or as a
// value a view sent in a request (false, true, 'static'). These give each its
// one meaning. They are plain functions: no SpyneJS, no document.

// 'false' and false are no; anything else that was given is yes.
export const optionIsOn = (value, whenAbsent = true) => {
  if (value === undefined || value === null || value === '') {
    return whenAbsent;
  }

  return value !== false && value !== 'false';
};

// A modal's options, from what its element says and what a request said. The
// request's word is the later one, so it wins (Bootstrap: options passed in
// JavaScript win over data attributes).
//
//   backdrop  true | 'static' | false   default true
//   keyboard  true | false              default true
//   focus     true | false              default true
export const conformModalOptions = ({ backdrop, keyboard, focus } = {}) => ({
  backdrop: backdrop === 'static' ? 'static' : optionIsOn(backdrop),
  keyboard: optionIsOn(keyboard),
  focus: optionIsOn(focus),
});

// The selector an element points at: its `data-bs-target`, or its `href` where
// that is a selector and not an address (Bootstrap's getSelector).
export const targetSelectorFrom = ({ bsTarget, href } = {}) => {
  if (typeof bsTarget === 'string' && bsTarget !== '' && bsTarget !== '#') {
    return bsTarget;
  }

  if (typeof href === 'string' && /^[#.]/.test(href) && href !== '#') {
    return href;
  }

  return '';
};

// A dropdown's options, from its toggle's `data-bs-*` (bsAutoClose, bsOffset,
// bsDisplay, bsReference) or from the same names without the prefix in a
// request.
//
//   autoClose  true | 'inside' | 'outside' | false   default true
//   offset     [skidding, distance]                   default [0, 2]
//   display    'dynamic' | 'static'                   default 'dynamic'
//   reference  'toggle' | 'parent'                    default 'toggle'
export const conformDropdownOptions = ({
  autoClose,
  offset,
  display,
  reference,
} = {}) => {
  const numbers = (
    Array.isArray(offset) ? offset : String(offset ?? '').split(',')
  )
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isNaN(value) === false);

  return {
    autoClose:
      autoClose === 'inside' || autoClose === 'outside'
        ? autoClose
        : optionIsOn(autoClose),
    offset: numbers.length === 2 ? numbers : [0, 2],
    display: display === 'static' ? 'static' : 'dynamic',
    reference: reference === 'parent' ? 'parent' : 'toggle',
  };
};

/**
 * Whether a press, or a Tab, closes an open dropdown (Bootstrap's clearMenus).
 *
 *   autoClose  the dropdown's option
 *   onToggle   it was on the dropdown's own toggle: the toggle's own press
 *              decides, not this
 *   inMenu     it was inside the dropdown's menu
 *   inField    it was on a form control
 *   isTab      it was the Tab key, not a press
 */
export const pressClosesDropdown = ({
  autoClose = true,
  onToggle = false,
  inMenu = false,
  inField = false,
  isTab = false,
}) => {
  if (autoClose === false || onToggle === true) {
    return false;
  }
  if (autoClose === 'inside' && inMenu === false) {
    return false;
  }
  if (autoClose === 'outside' && inMenu === true) {
    return false;
  }
  // Tabbing through the menu, or using a field in it, leaves it open.
  if (inMenu === true && (isTab === true || inField === true)) {
    return false;
  }

  return true;
};

// A toast's options, from its `data-bs-*` or from a request.
//
//   autohide   true | false     default true
//   delay      milliseconds     default 5000
//   animation  true | false     default true
export const conformToastOptions = ({ autohide, delay, animation } = {}) => {
  const ms = Number.parseInt(delay, 10);

  return {
    autohide: optionIsOn(autohide),
    delay: Number.isNaN(ms) || ms < 0 ? 5000 : ms,
    animation: optionIsOn(animation),
  };
};

// An offcanvas's options, from its `data-bs-*` or from a request.
//
//   backdrop  true | 'static' | false   default true
//   keyboard  true | false              default true
//   scroll    true | false              default false: the page behind does
//                                       not scroll while it is open
export const conformOffcanvasOptions = ({
  backdrop,
  keyboard,
  scroll,
} = {}) => ({
  backdrop: backdrop === 'static' ? 'static' : optionIsOn(backdrop),
  keyboard: optionIsOn(keyboard),
  scroll: optionIsOn(scroll, false),
});

// Whether an open offcanvas keeps the focus inside it: it does unless the page
// behind is both scrollable and uncovered (Bootstrap's own rule).
export const offcanvasKeepsFocus = ({ backdrop, scroll }) =>
  scroll === false || backdrop !== false;

// What a tooltip and a popover each start from where nothing says otherwise.
const TIP_DEFAULTS = {
  tooltip: { placement: 'top', trigger: 'hover focus', offset: [0, 6] },
  popover: { placement: 'right', trigger: 'click', offset: [0, 8] },
};
const TIP_PLACEMENTS = ['top', 'right', 'bottom', 'left'];

// A delay is one number for both, or `{"show": n, "hide": n}`.
const tipDelayFrom = (delay) => {
  const one = Number.parseInt(delay, 10);

  if (
    Number.isNaN(one) === false &&
    String(delay).trim().startsWith('{') === false
  ) {
    return { show: one, hide: one };
  }

  try {
    const { show = 0, hide = 0 } =
      typeof delay === 'string' ? JSON.parse(delay) : (delay ?? {});

    return { show: Number(show) || 0, hide: Number(hide) || 0 };
  } catch {
    return { show: 0, hide: 0 };
  }
};

// The options of a tooltip or a popover that say when it shows: read from the
// `data-bs-*` of what it belongs to (bsToggle, bsTrigger, bsDelay).
//
//   kind      'tooltip' | 'popover'
//   triggers  some of 'click', 'hover', 'focus'; none for 'manual'
//   delay     { show, hide } in milliseconds
export const conformTipTriggers = ({ bsToggle, bsTrigger, bsDelay } = {}) => {
  const kind = bsToggle === 'popover' ? 'popover' : 'tooltip';
  const said =
    typeof bsTrigger === 'string' && bsTrigger.trim() !== ''
      ? bsTrigger
      : TIP_DEFAULTS[kind].trigger;

  return {
    kind,
    triggers: said
      .split(' ')
      .filter((trigger) => ['click', 'hover', 'focus'].includes(trigger)),
    delay: tipDelayFrom(bsDelay),
  };
};

// The options that say what it shows and where.
//
//   title, content  text, or HTML where html is true
//   html            true | false                      default false
//   placement       'top' | 'right' | 'bottom' | 'left', optionally with
//                   '-start' or '-end'                default top / right
//   offset          [skidding, distance]              default [0, 6] / [0, 8]
//   customClass     class names added to it
//   animation       true | false                      default true
export const conformTipOptions = ({
  kind,
  title,
  content,
  html,
  placement,
  offset,
  customClass,
  animation,
} = {}) => {
  const base = TIP_DEFAULTS[kind === 'popover' ? 'popover' : 'tooltip'];
  const numbers = (
    Array.isArray(offset) ? offset : String(offset ?? '').split(',')
  )
    .map((value) => Number.parseInt(value, 10))
    .filter((value) => Number.isNaN(value) === false);
  const side = String(placement ?? '').split('-')[0];

  return {
    kind: kind === 'popover' ? 'popover' : 'tooltip',
    title: String(title ?? ''),
    content: String(content ?? ''),
    html: optionIsOn(html, false),
    placement: TIP_PLACEMENTS.includes(side) ? placement : base.placement,
    offset: numbers.length === 2 ? numbers : base.offset,
    customClass: String(customClass ?? ''),
    animation: optionIsOn(animation),
    fallbackPlacements: TIP_PLACEMENTS,
  };
};

// Whether there is anything to show: a tooltip needs a title, a popover a
// title or a content.
export const tipHasContent = ({ kind, title, content }) =>
  title !== '' || (kind === 'popover' && content !== '');
