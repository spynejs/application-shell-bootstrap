// How long an element's CSS transition takes, in milliseconds, from the values
// the browser has computed for it: the first duration and the first delay
// (Bootstrap's getTransitionDurationFromElement). 0 where there is none, which
// is also what a visitor who asked for reduced motion gets.
export const transitionMsFrom = ({
  transitionDuration = '0s',
  transitionDelay = '0s',
} = {}) => {
  const first = (value) => Number.parseFloat(String(value).split(',')[0]) || 0;
  const duration = first(transitionDuration);
  const delay = first(transitionDelay);

  if (duration === 0 && delay === 0) {
    return 0;
  }

  return (duration + delay) * 1000;
};

export const transitionMsOf = (el) =>
  el ? transitionMsFrom(window.getComputedStyle(el)) : 0;
