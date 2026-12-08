// Where a floating element goes beside the element it belongs to: a dropdown's
// menu beside its button, and later a tooltip or a popover beside its control.
// Everything here is arithmetic on rectangles. It reads no element and writes
// none: a view measures, CHANNEL_BOOTSTRAP_PLACEMENT asks this, the view
// applies the answer.
//
// A placement is a side, and optionally where along that side:
//   'top' | 'bottom' | 'left' | 'right', then '' | '-start' | '-end'
// which are the twelve Bootstrap documents. 'start' is the left or the top
// edge, as it is in the library Bootstrap uses; a caller writing for a
// right-to-left page swaps start and end before asking.

const OPPOSITE = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };

export const partsOf = (placement = 'bottom') => {
  const [side, align = 'center'] = placement.split('-');

  return { side, align };
};

const isVertical = (side) => side === 'top' || side === 'bottom';

// The same placement on the other side of the reference.
export const oppositeOf = (placement) => {
  const { side, align } = partsOf(placement);

  return align === 'center' ? OPPOSITE[side] : `${OPPOSITE[side]}-${align}`;
};

/**
 * The floating element's top-left corner for one placement, before any
 * correction. `offset` is Bootstrap's: [skidding, distance], along the
 * reference and away from it.
 */
export const cornerFor = ({ reference, floating, placement, offset }) => {
  const { side, align } = partsOf(placement);
  const [skidding = 0, distance = 0] = offset;
  const along = (start, length, size) => {
    if (align === 'start') {
      return start;
    }
    if (align === 'end') {
      return start + length - size;
    }
    return start + (length - size) / 2;
  };

  if (isVertical(side)) {
    return {
      x: along(reference.left, reference.width, floating.width) + skidding,
      y:
        side === 'bottom'
          ? reference.top + reference.height + distance
          : reference.top - floating.height - distance,
    };
  }

  return {
    x:
      side === 'right'
        ? reference.left + reference.width + distance
        : reference.left - floating.width - distance,
    y: along(reference.top, reference.height, floating.height) + skidding,
  };
};

// How far a floating element at a corner is past each edge of the boundary.
// Positive is past the edge.
const overflowAt = ({ x, y }, floating, boundary) => ({
  top: boundary.top - y,
  bottom: y + floating.height - boundary.bottom,
  left: boundary.left - x,
  right: x + floating.width - boundary.right,
});

// What a placement must not overflow, most important first: its own side, then
// the two ends of the side it lies along.
const checksFor = (placement, overflow) => {
  const { side } = partsOf(placement);
  const ends = isVertical(side) ? ['left', 'right'] : ['top', 'bottom'];

  return [side, ...ends].map((edge) => overflow[edge] <= 0);
};

const clamp = (value, min, max) => Math.max(min, Math.min(value, max));

/**
 * Places a floating element.
 *
 *   reference  { left, top, width, height }  the element it belongs to
 *   floating   { width, height }             the element being placed
 *   boundary   { left, top, right, bottom }  what it must stay inside
 *   placement  the placement asked for
 *   offset     [skidding, distance]
 *   fallbackPlacements  what to try when the placement does not fit, in order.
 *              Not given: the same placement on the opposite side.
 *
 * Returns { placement, x, y }: the placement it took and the floating
 * element's top-left corner, in the coordinates the rectangles were given in.
 *
 * It takes the first placement that fits whole. Where none does, it takes the
 * first that fits on its own side and one end, then the first that fits on its
 * own side, then the one asked for. Then it slides the element along its side
 * to keep it inside the boundary, but never so far that it leaves the
 * reference behind.
 */
export const place = ({
  reference,
  floating,
  boundary,
  placement = 'bottom',
  offset = [0, 0],
  fallbackPlacements,
}) => {
  const candidates = [
    placement,
    ...(fallbackPlacements ?? [oppositeOf(placement)]),
  ];
  const tried = candidates.map((candidate) => {
    const corner = cornerFor({
      reference,
      floating,
      placement: candidate,
      offset,
    });

    return {
      placement: candidate,
      corner,
      checks: checksFor(candidate, overflowAt(corner, floating, boundary)),
    };
  });
  const passes = (count) =>
    tried.find(({ checks }) => checks.slice(0, count).every(Boolean));
  const chosen = passes(3) ?? passes(2) ?? passes(1) ?? tried[0];
  const { side } = partsOf(chosen.placement);
  let { x, y } = chosen.corner;

  if (isVertical(side)) {
    const min = Math.max(boundary.left, reference.left - floating.width);
    const max = Math.min(
      boundary.right - floating.width,
      reference.left + reference.width,
    );

    x = max >= min ? clamp(x, min, max) : x;
  } else {
    const min = Math.max(boundary.top, reference.top - floating.height);
    const max = Math.min(
      boundary.bottom - floating.height,
      reference.top + reference.height,
    );

    y = max >= min ? clamp(y, min, max) : y;
  }

  return { placement: chosen.placement, x, y };
};

/**
 * Where the arrow of a placed tooltip or popover goes along the side it is on:
 * under the middle of the reference, and never off the end of the floating
 * element. It is measured from the start of the floating element's inside
 * (inside its border), which is where an arrow is positioned from.
 *
 * The sum is done in the order the library Bootstrap uses does it. The answer
 * is often exactly half a pixel, and which way that rounds depends on it.
 *
 *   corner       { x, y } where the floating element was placed
 *   arrowLength  the arrow's length along the side
 *   inside       { width, height } of the floating element inside its border;
 *                its whole size where none is given
 */
export const arrowAlong = ({
  reference,
  floating,
  corner,
  placement,
  arrowLength = 0,
  inside = floating,
}) => {
  const { side } = partsOf(placement);
  const [start, length, from, size, span] = isVertical(side)
    ? [reference.left, reference.width, corner.x, floating.width, inside.width]
    : [
        reference.top,
        reference.height,
        corner.y,
        floating.height,
        inside.height,
      ];
  const endDiff = length + start - from - size;
  const startDiff = from - start;
  const center = span / 2 - arrowLength / 2 + (endDiff / 2 - startDiff / 2);

  return clamp(center, 0, Math.max(0, span - arrowLength));
};

/**
 * The placement Bootstrap gives a dropdown's menu, from the classes on the
 * dropdown and the side the menu is aligned to (Bootstrap's _getPlacement).
 *
 *   classes  the dropdown's own class names
 *   isEnd    the menu is aligned to the end (`.dropdown-menu-end`, which sets
 *            the menu's --bs-position to 'end')
 *   rtl      the page reads right to left
 */
export const dropdownPlacementFrom = ({
  classes = [],
  isEnd = false,
  rtl = false,
}) => {
  const has = (name) => classes.includes(name);
  const start = rtl ? 'end' : 'start';
  const end = rtl ? 'start' : 'end';

  if (has('dropend')) {
    return rtl ? 'left-start' : 'right-start';
  }
  if (has('dropstart')) {
    return rtl ? 'right-start' : 'left-start';
  }
  if (has('dropup-center')) {
    return 'top';
  }
  if (has('dropdown-center')) {
    return 'bottom';
  }

  return `${has('dropup') ? 'top' : 'bottom'}-${isEnd ? end : start}`;
};
