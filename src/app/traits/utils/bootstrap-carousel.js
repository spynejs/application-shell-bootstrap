// The carousel's arithmetic: its options, which slide comes next, and how a
// side (a key, a swipe) becomes an order. Plain functions: no SpyneJS, no
// document.
import { optionIsOn } from 'traits/utils/bootstrap-options.js';

// A swipe shorter than this is a tap (Bootstrap's SWIPE_THRESHOLD).
const SWIPE_THRESHOLD = 40;

// The arrow keys, as the side the slides move to: the right arrow brings the
// next slide in, which moves everything left.
const KEY_TO_DIRECTION = { ArrowLeft: 'right', ArrowRight: 'left' };

export const directionOfKey = (key) => KEY_TO_DIRECTION[key];

// A carousel's options, from its `data-bs-*` or from a request.
//
//   interval  milliseconds; 0 where it was told false: it does not move by
//             itself                                   default 5000
//   keyboard  true | false                             default true
//   pause     'hover' | false                          default 'hover'
//             anything but 'hover' is false, as it is in Bootstrap
//   ride      'carousel' | true | false                default false
//             'carousel': it moves from the start; true: from the first time
//             it is used
//   touch     true | false                             default true
//   wrap      true | false                             default true
export const conformCarouselOptions = ({
  interval,
  keyboard,
  pause,
  ride,
  touch,
  wrap,
} = {}) => {
  const ms = Number.parseInt(interval, 10);
  const intervalIsOff = interval === false || interval === 'false';

  return {
    interval: intervalIsOff ? 0 : Number.isNaN(ms) || ms < 0 ? 5000 : ms,
    keyboard: optionIsOn(keyboard),
    pause: pause === undefined || pause === 'hover' ? 'hover' : false,
    ride: ride === 'carousel' ? 'carousel' : optionIsOn(ride, false),
    touch: optionIsOn(touch),
    wrap: optionIsOn(wrap),
  };
};

// The slide after the active one, or before it. Past an end it comes round,
// where the carousel wraps; where it does not, it stays at the end
// (Bootstrap's getNextActiveElement).
export const neighbourIndex = ({ count, active, isNext, wrap }) => {
  if (count === 0) {
    return -1;
  }
  if (active === -1) {
    return isNext === false && wrap ? count - 1 : 0;
  }

  const step = active + (isNext ? 1 : -1);
  const index = wrap ? (step + count) % count : step;

  return Math.max(0, Math.min(index, count - 1));
};

// The side the slides move to, as an order, and back. On a page that reads
// right to left the next slide comes from the other side.
export const orderOfDirection = (direction, rtl = false) => {
  if (rtl) {
    return direction === 'left' ? 'prev' : 'next';
  }

  return direction === 'left' ? 'next' : 'prev';
};

export const directionOfOrder = (order, rtl = false) => {
  if (rtl) {
    return order === 'prev' ? 'left' : 'right';
  }

  return order === 'prev' ? 'right' : 'left';
};

// The side a touch moved to, or '' where it did not move far enough to be a
// swipe.
export const swipeDirection = (deltaX) => {
  if (Math.abs(deltaX) <= SWIPE_THRESHOLD) {
    return '';
  }

  return deltaX > 0 ? 'right' : 'left';
};
