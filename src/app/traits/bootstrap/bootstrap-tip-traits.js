import { SpyneTrait } from 'spyne';
import { partsOf } from 'traits/utils/bootstrap-placement.js';
import { boundaryOf } from 'traits/utils/bootstrap-measure.js';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';
import { sanitizeHtml } from 'traits/utils/bootstrap-sanitize.js';

export class BootstrapTipTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsTip$';
    super(context, traitPrefix);
  }

  /**
   * Says what it was given to say. Text is written as text; text that is
   * marked as HTML goes through the allow-list first. A popover with no title
   * has no header, and one with no content no body (Bootstrap removes them).
   */
  static bsTip$Fill(props = this.props) {
    const { el } = props;
    const { kind, title, content, html } = props.data;
    const write = (selector, text) => {
      const part = el.querySelector(selector);

      if (text === '') {
        part.remove();
      } else if (html === true) {
        part.innerHTML = sanitizeHtml(text);
      } else {
        part.textContent = text;
      }
    };

    el.setAttribute('role', 'tooltip');

    if (kind === 'popover') {
      write('.popover-header', title);
      write('.popover-body', content);
    } else {
      write('.tooltip-inner', title);
    }

    // It is measured from the window's corner, as it will be placed from it,
    // and without its arrow: the arrow hangs outside it and takes no room.
    el.querySelector(`.${kind}-arrow`).style.position = 'absolute';
    el.style.position = 'absolute';
    el.style.inset = '0px auto auto 0px';
    el.style.margin = '0px';
  }

  /**
   * Measures itself, and asks CHANNEL_BOOTSTRAP_PLACEMENT where it goes: its
   * size, its arrow's length, the rectangle it stands beside and the edges it
   * must stay inside.
   */
  static bsTip$AskForPlace(props = this.props) {
    const { el } = props;
    const { tipId, kind, placement, offset, fallbackPlacements, reference } =
      props.data;
    const arrow = el.querySelector(`.${kind}-arrow`);
    const action = 'CHANNEL_BOOTSTRAP_PLACEMENT_REQUEST';
    // Its size to the part of a pixel: text seldom ends on a whole one, and
    // half of it is where the middle is.
    const { width, height } = el.getBoundingClientRect();

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP_PLACEMENT',
      {
        placeId: tipId,
        placement,
        offset,
        fallbackPlacements,
        reference,
        floating: { width, height },
        boundary: boundaryOf(el),
        arrowLength: Math.max(arrow.offsetWidth, arrow.offsetHeight),
        inside: { width: el.clientWidth, height: el.clientHeight },
      },
      action,
    );
  }

  /**
   * The place is known. It is given in the window's coordinates; the tip is
   * positioned from the element it is offset from, so it is moved by the
   * difference. `data-popper-placement` is what Bootstrap's CSS reads to turn
   * the arrow to the right side. The first time, it then fades in, and tells
   * the channel how long that takes.
   */
  static bsTip$OnPlaced(e, props = this.props) {
    const { el } = props;
    const { tipId, triggerId, kind } = props.data;
    const { placement, x, y, arrow = 0 } = e.payload;
    const from = el.offsetParent ?? document.body;
    const origin = from.getBoundingClientRect();
    const size = el.getBoundingClientRect();
    const arrowEl = el.querySelector(`.${kind}-arrow`);
    const { side } = partsOf(placement);
    const alongX = side === 'top' || side === 'bottom';
    // A whole pixel, so the text is sharp. A tip to the left of what it stands
    // beside, or over it, has its far edge on the whole pixel, the edge
    // nearest that element: the library Bootstrap uses anchors those two by
    // their right and their bottom, and the two sides are compared to the
    // pixel.
    const whole = (near, length, farEdge) =>
      farEdge ? Math.round(near + length) - length : Math.round(near);
    const left = whole(
      x - origin.left - from.clientLeft + from.scrollLeft,
      size.width,
      side === 'left',
    );
    const top = whole(
      y - origin.top - from.clientTop + from.scrollTop,
      size.height,
      side === 'top',
    );
    // Half a pixel goes up, as it does there; the sum can land a hair under.
    const along = Math.round(Math.round(arrow * 1e4) / 1e4);

    el.style.transform = `translate(${left}px, ${top}px)`;
    el.dataset.popperPlacement = placement;

    arrowEl.style.position = 'absolute';
    arrowEl.style.left = alongX ? '0px' : '';
    arrowEl.style.top = alongX ? '' : '0px';
    arrowEl.style.transform = alongX
      ? `translate(${along}px, 0px)`
      : `translate(0px, ${along}px)`;

    if (el.classList.contains('show')) {
      return;
    }

    // The browser has to draw it once before the class, or it does not fade.
    void el.offsetHeight;
    el.classList.add('show');
    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { tipId, triggerId, fadeMs: transitionMsOf(el) },
      'CHANNEL_BOOTSTRAP_TIP_PLACED_REQUEST',
    );
  }

  // What it stands beside has moved: it asks for its place again.
  static bsTip$OnReference(e, props = this.props) {
    props.data.reference = e.payload.reference;
    this.bsTip$AskForPlace();
  }

  // Fades out, and is gone when the fade is over.
  static bsTip$OnHide(e, props = this.props) {
    const fadeMs = transitionMsOf(props.el);

    props.el.classList.remove('show');
    this.setTimeout(() => this.disposeViewStream(), fadeMs);
  }
}
