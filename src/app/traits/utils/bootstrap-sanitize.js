// What a tooltip or a popover may show when it is told its text is HTML
// (`data-bs-html="true"`). Bootstrap passes that text through an allow-list
// before it reaches the page, and so does this: the same elements and
// attributes are let through, everything else is dropped. The text is parsed
// apart from the page and never run.

const ARIA = /^aria-[\w-]*$/i;
const ALLOWED = {
  '*': ['class', 'dir', 'id', 'lang', 'role', ARIA],
  a: ['target', 'href', 'title', 'rel'],
  img: ['src', 'srcset', 'alt', 'title', 'width', 'height'],
};
const PLAIN =
  'area b br col code dd div dl dt em hr h1 h2 h3 h4 h5 h6 i li ol p pre s small span sub sup strong u ul';

PLAIN.split(' ').forEach((tag) => {
  ALLOWED[tag] = [];
});

// Attributes that hold an address, and the addresses that are safe in one.
const ADDRESS_ATTRIBUTES = [
  'background',
  'cite',
  'href',
  'itemtype',
  'longdesc',
  'poster',
  'src',
  'xlink:href',
];
const SAFE_ADDRESS = /^(?!javascript:)(?:[a-z0-9+.-]+:|[^&:/?#]*(?:[/?#]|$))/i;

const attributeIsAllowed = (attribute, allowed) => {
  const name = attribute.nodeName.toLowerCase();

  if (allowed.includes(name)) {
    return ADDRESS_ATTRIBUTES.includes(name)
      ? SAFE_ADDRESS.test(attribute.nodeValue)
      : true;
  }

  return allowed.some((rule) => rule instanceof RegExp && rule.test(name));
};

export const sanitizeHtml = (unsafe) => {
  if (typeof unsafe !== 'string' || unsafe === '') {
    return '';
  }

  const parsed = new window.DOMParser().parseFromString(unsafe, 'text/html');

  [...parsed.body.querySelectorAll('*')].forEach((el) => {
    const tag = el.nodeName.toLowerCase();

    if (Object.keys(ALLOWED).includes(tag) === false) {
      el.remove();
      return;
    }

    const allowed = [...ALLOWED['*'], ...(ALLOWED[tag] ?? [])];

    [...el.attributes]
      .filter((attribute) => attributeIsAllowed(attribute, allowed) === false)
      .forEach((attribute) => el.removeAttribute(attribute.nodeName));
  });

  return parsed.body.innerHTML;
};
