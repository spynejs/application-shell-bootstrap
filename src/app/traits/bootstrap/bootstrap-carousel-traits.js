import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';
import { optionIsOn } from 'traits/utils/bootstrap-options.js';

const ITEM = '.carousel-item';
const INDICATORS = '.carousel-indicators';
const CONTROLS = '[data-bs-slide], [data-bs-slide-to]';

// What a carousel reports of its own element, and of what is in it. Only what
// the markup has is declared.
const BROADCASTS = [
  ['[data-bs-slide]', 'click'],
  ['[data-bs-slide-to]', 'click'],
  ['.carousel', 'keydown'],
  ['.carousel', 'mouseover'],
  ['.carousel', 'mouseout'],
  ['.carousel', 'pointerdown'],
  ['.carousel', 'pointerup'],
  // See bsCarousel$Prepare: a picture is not dragged where a slide is swiped.
  ['.carousel-item img', 'dragstart'],
];

// The options a call may bring, and the attribute each is on the element.
const OPTIONS = {
  ride: 'bsRide',
  interval: 'bsInterval',
  pause: 'bsPause',
  wrap: 'bsWrap',
  keyboard: 'bsKeyboard',
  touch: 'bsTouch',
};

// A screen that is touched (Bootstrap's Swipe.isSupported).
const touchIsSupported = () =>
  'ontouchstart' in document.documentElement || navigator.maxTouchPoints > 0;

// On the page and not hidden by its styles (Bootstrap's isVisible).
const isVisible = (el) =>
  el.getClientRects().length > 0 &&
  window.getComputedStyle(el).getPropertyValue('visibility') === 'visible';

export class BootstrapCarouselTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsCarousel$';
    super(context, traitPrefix);
  }

  static bsCarousel$BroadcastEvents(props = this.props) {
    return BROADCASTS.filter(
      ([selector]) =>
        props.el.matches(selector) || props.el.querySelector(selector) !== null,
    );
  }

  static bsCarousel$OnRendered() {
    this.bsCarousel$Prepare();
    // The channel lets go of what it held for the page before when the page
    // changes. This carousel is born in that same moment, so it says what it
    // is just after it.
    this.setTimeout(() => this.bsCarousel$Answer({ want: 'register' }), 0);
  }

  /**
   * A control that is a link is not followed: Bootstrap stops the browser's
   * own handling of it, and here that is declared on the element.
   *
   * A carousel that is swiped, on a screen that is touched, takes Bootstrap's
   * `pointer-event` class (its CSS leaves a sideways touch to the carousel),
   * and its pictures are not dragged.
   */
  static bsCarousel$Prepare(props = this.props) {
    const { el } = props;

    [...el.querySelectorAll(CONTROLS)]
      .filter((control) => control.tagName === 'A')
      .forEach((control) => {
        control.dataset.eventPreventDefault = 'true';
        control.dataset.href = control.getAttribute('href') ?? '';
      });

    if (optionIsOn(el.dataset.bsTouch) && touchIsSupported()) {
      el.classList.add('pointer-event');
      el.dataset.swipes = 'true';
      el.querySelectorAll(`${ITEM} img`).forEach((img) => {
        img.dataset.eventPreventDefault = 'true';
      });
    }
  }

  /**
   * Called for. An option that came with the call wins, and is written onto
   * the element, so that what the element says and what the carousel does stay
   * one thing. Then it answers.
   */
  static bsCarousel$OnCall(e, props = this.props) {
    const { el } = props;
    const { target, ...call } = e.payload;

    Object.keys(OPTIONS)
      .filter((option) => call[option] !== undefined)
      .forEach((option) => {
        el.dataset[OPTIONS[option]] = String(call[option]);
        delete call[option];
      });

    this.bsCarousel$Answer(call);
  }

  // The time between slides is up. The carousel says whether it can be seen:
  // one that cannot does not move.
  static bsCarousel$OnTick() {
    this.bsCarousel$Answer({ want: 'tick' });
  }

  /**
   * Says what the carousel is at this moment, with what was asked of it: its
   * options as its attributes give them, its slides and the time each asks
   * for, the active one, how long a slide takes to come in, and whether it can
   * be seen.
   */
  static bsCarousel$Answer(call, props = this.props) {
    const { el } = props;
    const items = [...el.querySelectorAll(ITEM)];
    const active = items.findIndex((item) => item.classList.contains('active'));
    const animated = el.classList.contains('slide');
    const { bsRide, bsInterval, bsPause, bsWrap, bsKeyboard, bsTouch } =
      el.dataset;
    const action = 'CHANNEL_BOOTSTRAP_CAROUSEL_READY_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        ...call,
        carouselId: el.id,
        ride: bsRide,
        interval: bsInterval,
        pause: bsPause,
        wrap: bsWrap,
        keyboard: bsKeyboard,
        touch: bsTouch,
        count: items.length,
        active,
        intervals: items.map(
          (item) => Number.parseInt(item.dataset.bsInterval, 10) || 0,
        ),
        animated,
        slideMs: animated ? transitionMsOf(items[active] ?? items[0]) : 0,
        visible: document.hidden === false && isVisible(el),
        rtl: document.documentElement.dir === 'rtl',
      },
      action,
    );
  }

  /**
   * A slide begins. The indicator of the one that is coming becomes the active
   * one. The slide that is coming is put on the side it comes from; once the
   * browser has drawn it there, both are given the class they move on.
   */
  static bsCarousel$OnSlide(e, props = this.props) {
    const { from, to, order } = e.payload;
    const items = [...props.el.querySelectorAll(ITEM)];
    const leaving = items[from];
    const coming = items[to];
    const isNext = order === 'next';
    const orderClass = isNext ? 'carousel-item-next' : 'carousel-item-prev';
    const sideClass = isNext ? 'carousel-item-start' : 'carousel-item-end';

    this.bsCarousel$SetActiveIndicator(to);

    if (leaving === undefined || coming === undefined) {
      return;
    }

    coming.classList.add(orderClass);
    // The browser has to draw it once before the class, or nothing moves.
    void coming.offsetHeight;
    leaving.classList.add(sideClass);
    coming.classList.add(sideClass);
  }

  // The slide is in: it is the active one, and neither carries a class of the
  // move.
  static bsCarousel$OnSlid(e, props = this.props) {
    const { from, to, order } = e.payload;
    const items = [...props.el.querySelectorAll(ITEM)];
    const leaving = items[from];
    const coming = items[to];
    const isNext = order === 'next';
    const orderClass = isNext ? 'carousel-item-next' : 'carousel-item-prev';
    const sideClass = isNext ? 'carousel-item-start' : 'carousel-item-end';

    if (leaving === undefined || coming === undefined) {
      return;
    }

    coming.classList.remove(sideClass, orderClass);
    coming.classList.add('active');
    leaving.classList.remove('active', orderClass, sideClass);
  }

  // The indicator of a slide says it is the current one, to the eye and to
  // assistive technology.
  static bsCarousel$SetActiveIndicator(index, props = this.props) {
    const indicators = props.el.querySelector(INDICATORS);

    if (indicators === null) {
      return;
    }

    const was = indicators.querySelector('.active');
    const now = indicators.querySelector(`[data-bs-slide-to="${index}"]`);

    if (was !== null) {
      was.classList.remove('active');
      was.removeAttribute('aria-current');
    }

    if (now !== null) {
      now.classList.add('active');
      now.setAttribute('aria-current', 'true');
    }
  }
}
