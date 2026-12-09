// Whether a selector names an element. A selector the browser cannot read, or
// an empty one, names nothing.
export const isNamedBy = (el, selector) => {
  if (typeof selector !== 'string' || selector === '') {
    return false;
  }

  try {
    return el.matches(selector);
  } catch {
    return false;
  }
};

// A control that is disabled asks for nothing (Bootstrap's isDisabled). Given
// the srcElement of a payload.
export const isEnabled = (srcElement) => {
  const el = srcElement?.el;

  return (
    el !== undefined &&
    el.disabled !== true &&
    el.classList.contains('disabled') === false
  );
};

// The id of the element a selector names, or '' where it names none.
export const idNamedBy = (selector) => {
  try {
    return document.querySelector(selector)?.id ?? '';
  } catch {
    return '';
  }
};

// The id of the dropdown a selector names: the dropdown itself, or its toggle
// or its menu, which carry the dropdown's id (bsDropdown$Prepare).
export const dropdownIdNamedBy = (selector) => {
  try {
    const el = document.querySelector(selector);

    return el?.dataset.dropdownId ?? el?.id ?? '';
  } catch {
    return '';
  }
};

// An offcanvas, or one that is an offcanvas only below a breakpoint.
export const OFFCANVAS =
  '.offcanvas, .offcanvas-sm, .offcanvas-md, .offcanvas-lg, .offcanvas-xl, .offcanvas-xxl';

// The selector that names an element by its id, whatever characters the id
// has. Where there is no `CSS.escape` (the static build draws the pages
// without a browser) the characters a selector cannot hold are escaped here.
export const idSelectorOf = (id) =>
  `#${
    typeof window.CSS?.escape === 'function'
      ? window.CSS.escape(id)
      : String(id).replace(/[^\w-]/g, '\\$&')
  }`;
