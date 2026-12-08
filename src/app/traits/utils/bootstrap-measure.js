// Measuring, for CHANNEL_BOOTSTRAP_PLACEMENT. These read the document and
// change nothing; what they return is plain numbers.

export const rectOf = (el) => {
  const { left, top, width, height } = el.getBoundingClientRect();

  return { left, top, width, height };
};

const clips = (el) =>
  /auto|scroll|hidden|clip/.test(
    `${window.getComputedStyle(el).overflowX} ${window.getComputedStyle(el).overflowY}`,
  );

/**
 * What a floating element must stay inside: the window, less whatever any
 * element round it cuts off (one that scrolls, or hides what overflows it).
 * This is what Bootstrap's positioning library calls the clipping parents.
 */
export const boundaryOf = (el) => {
  const { documentElement, body } = document;
  let boundary = {
    left: 0,
    top: 0,
    right: documentElement.clientWidth,
    bottom: documentElement.clientHeight,
  };

  for (
    let parent = el.parentElement;
    parent !== null && parent !== body && parent !== documentElement;
    parent = parent.parentElement
  ) {
    if (clips(parent)) {
      const { left, top, right, bottom } = parent.getBoundingClientRect();

      boundary = {
        left: Math.max(boundary.left, left),
        top: Math.max(boundary.top, top),
        right: Math.min(boundary.right, right),
        bottom: Math.min(boundary.bottom, bottom),
      };
    }
  }

  return boundary;
};
