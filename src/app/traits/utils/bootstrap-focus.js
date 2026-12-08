// What the keyboard can reach inside an element, in the order it reaches it
// (Bootstrap's focusableChildren): links, buttons, fields, anything with a
// tabindex, anything editable; less what is disabled, hidden, or taken out of
// the order with a negative tabindex.
const FOCUSABLE = [
  'a',
  'button',
  'input',
  'textarea',
  'select',
  'details',
  '[tabindex]',
  '[contenteditable="true"]',
]
  .map((selector) => `${selector}:not([tabindex^="-"])`)
  .join(',');

const isDisabled = (el) =>
  el.disabled === true ||
  el.classList.contains('disabled') ||
  (el.hasAttribute('disabled') && el.getAttribute('disabled') !== 'false');

const isVisible = (el) =>
  el.getClientRects().length > 0 &&
  window.getComputedStyle(el).getPropertyValue('visibility') === 'visible';

export const focusableWithin = (el) =>
  [...el.querySelectorAll(FOCUSABLE)].filter(
    (child) => !isDisabled(child) && isVisible(child),
  );

/**
 * The focus went outside an element that keeps it. It is brought back to the
 * element's first control, or to its last where the focus left backwards, by
 * Shift and Tab from the first; an element with no controls takes it itself
 * (Bootstrap's FocusTrap).
 */
export const focusBackInto = (el, cameFrom) => {
  const controls = focusableWithin(el);

  if (controls.length === 0) {
    el.focus();
    return;
  }

  const leftBackwards = cameFrom === controls[0] || cameFrom === el;

  (leftBackwards ? controls[controls.length - 1] : controls[0]).focus();
};
