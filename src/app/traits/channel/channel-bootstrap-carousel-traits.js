import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { timer } from 'rxjs';
import {
  optionIsOn,
  targetSelectorFrom,
} from 'traits/utils/bootstrap-options.js';
import { isEnabled, idSelectorOf } from 'traits/utils/bootstrap-selector.js';
import {
  conformCarouselOptions,
  directionOfKey,
  directionOfOrder,
  neighbourIndex,
  orderOfDirection,
  swipeDirection,
} from 'traits/utils/bootstrap-carousel.js';

const EVENT = (name) => `CHANNEL_BOOTSTRAP_CAROUSEL_${name}_EVENT`;
const UI_CLICK = 'CHANNEL_UI_CLICK_EVENT';
// What a carousel's own element reports, and the method that reads each.
const OWN = {
  CHANNEL_UI_KEYDOWN_EVENT: 'channelBootstrapCarousel$OnKey',
  CHANNEL_UI_MOUSEOVER_EVENT: 'channelBootstrapCarousel$OnPointerOver',
  CHANNEL_UI_MOUSEOUT_EVENT: 'channelBootstrapCarousel$OnPointerOut',
  CHANNEL_UI_POINTERDOWN_EVENT: 'channelBootstrapCarousel$OnTouchStart',
  CHANNEL_UI_POINTERUP_EVENT: 'channelBootstrapCarousel$OnTouchEnd',
};
// The options a request may bring. They ride the call to the carousel, which
// writes them onto its element.
const OPTIONS = ['ride', 'interval', 'pause', 'wrap', 'keyboard', 'touch'];
// After a touch the browser sends the mouse's events too: this long is left
// for them before the carousel moves by itself again (Bootstrap's
// TOUCHEVENT_COMPAT_WAIT).
const TOUCH_COMPAT_WAIT = 500;

const isTouch = (pointerEvent) =>
  pointerEvent.pointerType === 'touch' || pointerEvent.pointerType === 'pen';

// A carousel's own selector, from its element.
const selectorOf = (el) => idSelectorOf(el.id);

export class ChannelBootstrapCarouselTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapCarousel$';
    super(context, traitPrefix);
  }

  static channelBootstrapCarousel$Acquire() {
    // A press on an indicator: anything that says `data-bs-slide-to`.
    const indicatorFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsSlideTo: (index) => typeof index === 'string',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', indicatorFilter).subscribe(
      this.channelBootstrapCarousel$OnIndicatorPress.bind(this),
    );

    // A press on a control: anything that says `data-bs-slide`.
    const controlFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsSlide: (order) => typeof order === 'string',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', controlFilter).subscribe(
      this.channelBootstrapCarousel$OnControlPress.bind(this),
    );

    // What a carousel's own element reports: a key while the focus is in it,
    // the pointer coming onto it and leaving, a touch beginning and ending.
    // Its dataset rides each one.
    const ownEventFilter = new ChannelPayloadFilter({
      selector: '.carousel',
      action: (action) => OWN[action] !== undefined,
    });

    this.getChannel('CHANNEL_UI', ownEventFilter).subscribe(
      this.channelBootstrapCarousel$OnOwnUiEvent.bind(this),
    );
  }

  // ---------------------------------------------
  // What asks a carousel to move
  // ---------------------------------------------

  /**
   * Calls for a carousel by its selector. The channel does not know the
   * carousel: the view that owns it hears the call, and answers with READY and
   * everything the channel needs to decide. A selector that names no carousel
   * is answered by nothing, and nothing happens.
   */
  static channelBootstrapCarousel$Call(call) {
    if (call.target === '') {
      return;
    }

    this.sendChannelPayload(EVENT('CALL'), call);
  }

  // The carousel is the one the indicator names, by `data-bs-target` or `href`.
  static channelBootstrapCarousel$OnIndicatorPress(e) {
    const href = e.srcElement.el.getAttribute('href');

    this.channelBootstrapCarousel$Call({
      target: targetSelectorFrom({ ...e.payload, href }),
      want: 'to',
      index: e.payload.bsSlideTo,
      interacted: true,
    });
  }

  // An element that says both is an indicator (Bootstrap reads the index
  // first).
  static channelBootstrapCarousel$OnControlPress(e) {
    if (e.payload.bsSlideTo !== undefined) {
      return;
    }

    const href = e.srcElement.el.getAttribute('href');

    this.channelBootstrapCarousel$Call({
      target: targetSelectorFrom({ ...e.payload, href }),
      want: e.payload.bsSlide === 'next' ? 'next' : 'prev',
      interacted: true,
    });
  }

  // A view asked, with no element's attributes behind it. Options that came
  // with the request go with the call.
  static channelBootstrapCarousel$Request(e, want) {
    const { target = '', index } = e.payload;
    const options = Object.fromEntries(
      OPTIONS.filter((option) => e.payload[option] !== undefined).map(
        (option) => [option, e.payload[option]],
      ),
    );

    this.channelBootstrapCarousel$Call({ ...options, target, want, index });
  }

  static channelBootstrapCarousel$OnNextRequest(e) {
    this.channelBootstrapCarousel$Request(e, 'next');
  }

  static channelBootstrapCarousel$OnPrevRequest(e) {
    this.channelBootstrapCarousel$Request(e, 'prev');
  }

  static channelBootstrapCarousel$OnToRequest(e) {
    this.channelBootstrapCarousel$Request(e, 'to');
  }

  static channelBootstrapCarousel$OnPauseRequest(e) {
    this.channelBootstrapCarousel$Request(e, 'pause');
  }

  static channelBootstrapCarousel$OnCycleRequest(e) {
    this.channelBootstrapCarousel$Request(e, 'cycle');
  }

  // ---------------------------------------------
  // What a carousel's own element reports
  // ---------------------------------------------

  static channelBootstrapCarousel$OnOwnUiEvent(e) {
    this[OWN[e.action]](e);
  }

  /**
   * An arrow key while the focus is in the carousel, but not in a field of it.
   * The key is the carousel's now, not the page's, so the browser's own
   * handling of it is stopped here, where it is known to be handled (see the
   * dropdown's keys).
   */
  static channelBootstrapCarousel$OnKey(e) {
    const direction = directionOfKey(e.event.key);

    if (direction === undefined || optionIsOn(e.payload.bsKeyboard) === false) {
      return;
    }
    if (/input|textarea/i.test(e.event.target?.tagName ?? '')) {
      return;
    }

    e.event.preventDefault();
    this.channelBootstrapCarousel$Call({
      target: selectorOf(e.srcElement.el),
      want: 'direction',
      direction,
    });
  }

  // Whether the pointer on a carousel holds it still: `data-bs-pause` is
  // 'hover', or is not given.
  static channelBootstrapCarousel$PausesOnHover({ bsPause = 'hover' }) {
    return bsPause === 'hover';
  }

  // The pointer came onto the carousel: it stops moving by itself. Moving
  // between two things inside it is not coming onto it.
  static channelBootstrapCarousel$OnPointerOver(e) {
    const { el } = e.srcElement;
    const carousel = this.props.carousels[el.id];

    if (
      carousel === undefined ||
      el.contains(e.event.relatedTarget) ||
      this.channelBootstrapCarousel$PausesOnHover(e.payload) === false
    ) {
      return;
    }

    this.channelBootstrapCarousel$Pause(carousel);
  }

  // The pointer left: it moves by itself again, if it is one that does.
  static channelBootstrapCarousel$OnPointerOut(e) {
    const { el } = e.srcElement;

    if (
      el.contains(e.event.relatedTarget) ||
      this.channelBootstrapCarousel$PausesOnHover(e.payload) === false
    ) {
      return;
    }

    this.channelBootstrapCarousel$Call({
      target: selectorOf(el),
      want: 'resume',
    });
  }

  // A carousel that is swiped carries Bootstrap's `pointer-event` class: its
  // view gives it that where `data-bs-touch` is on and the screen is touched.
  static channelBootstrapCarousel$IsSwiped(el) {
    return el.classList.contains('pointer-event');
  }

  // A finger or a pen went down: where, is kept until it comes up.
  static channelBootstrapCarousel$OnTouchStart(e) {
    const { el } = e.srcElement;

    if (this.channelBootstrapCarousel$IsSwiped(el) && isTouch(e.event)) {
      this.props.carouselSwipes[el.id] = e.event.clientX;
    }
  }

  /**
   * It came up. Far enough to one side, that is a swipe, and the slides move
   * that way. Either way the carousel is told a touch has ended: one that
   * pauses under the pointer waits before it moves by itself again.
   */
  static channelBootstrapCarousel$OnTouchEnd(e) {
    const { el } = e.srcElement;
    const { carouselSwipes } = this.props;
    const target = selectorOf(el);

    if (this.channelBootstrapCarousel$IsSwiped(el) === false) {
      return;
    }

    const startX = carouselSwipes[el.id];

    delete carouselSwipes[el.id];

    const direction =
      startX !== undefined && isTouch(e.event)
        ? swipeDirection(e.event.clientX - startX)
        : '';

    if (direction !== '') {
      this.channelBootstrapCarousel$Call({
        target,
        want: 'direction',
        direction,
      });
    }

    this.channelBootstrapCarousel$Call({ target, want: 'touchend' });
  }

  // ---------------------------------------------
  // The carousel answers
  // ---------------------------------------------

  /**
   * The carousel that was called says what it is at this moment. What the
   * channel holds for it is brought up to date, and what was asked is done.
   */
  static channelBootstrapCarousel$OnReadyRequest(e) {
    const { want, index, direction, interacted = false, visible } = e.payload;
    const carousel = this.channelBootstrapCarousel$Keep(e.payload);

    if (want === 'register') {
      // `data-bs-ride="carousel"`: it moves from the start.
      if (carousel.ride === 'carousel') {
        this.channelBootstrapCarousel$Cycle(carousel);
      }
      return;
    }

    if (want === 'next' || want === 'prev') {
      this.channelBootstrapCarousel$Slide(carousel, want);
    } else if (want === 'to') {
      this.channelBootstrapCarousel$To(carousel, index);
    } else if (want === 'direction') {
      this.channelBootstrapCarousel$Slide(
        carousel,
        orderOfDirection(direction, carousel.rtl),
      );
    } else if (want === 'pause') {
      this.channelBootstrapCarousel$Pause(carousel);
    } else if (want === 'cycle') {
      this.channelBootstrapCarousel$Cycle(carousel);
    } else if (want === 'resume') {
      this.channelBootstrapCarousel$MaybeCycle(carousel);
    } else if (want === 'touchend') {
      this.channelBootstrapCarousel$OnTouchEnded(carousel);
    } else if (want === 'tick' && visible === true) {
      // The time between slides is up, and the carousel can be seen.
      this.channelBootstrapCarousel$Slide(carousel, 'next');
    }

    // A press on a control or an indicator starts a carousel that rides.
    if (interacted === true) {
      this.channelBootstrapCarousel$MaybeCycle(carousel);
    }
  }

  // What the channel holds for a carousel: what it said of itself just now,
  // over where it is in a slide and what is counting down for it.
  static channelBootstrapCarousel$Keep(said) {
    const { carousels } = this.props;
    const { carouselId, count, intervals = [], rtl = false } = said;
    const { animated = false, slideMs = 0 } = said;
    const was = carousels[carouselId] ?? {
      sliding: false,
      cycling: false,
      heading: -1,
      pendingTo: null,
      cycleAfterSlid: false,
      currentInterval: 0,
      timers: {},
    };

    carousels[carouselId] = {
      ...was,
      ...conformCarouselOptions(said),
      carouselId,
      count,
      intervals,
      rtl,
      animated,
      slideMs,
      // While a slide is on its way the element still says the old one.
      active: was.sliding ? was.active : said.active,
    };

    return carousels[carouselId];
  }

  // Runs something for a carousel after a wait, if nothing has since taken the
  // place of that wait: a pause, another slide, a page change.
  static channelBootstrapCarousel$After(carousel, key, ms, fn) {
    const { carouselId } = carousel;
    const token = {};

    carousel.timers[key] = token;

    timer(ms).subscribe(() => {
      const now = this.props.carousels[carouselId];

      if (now !== undefined && now.timers[key] === token) {
        fn(now);
      }
    });
  }

  // ---------------------------------------------
  // Moving by itself
  // ---------------------------------------------

  /**
   * Starts the time between slides, from now. It is the time the slide being
   * shown asks for (its own `data-bs-interval`), or the carousel's. A carousel
   * told `data-bs-interval="false"` is not moved.
   */
  static channelBootstrapCarousel$Cycle(carousel) {
    const { sliding, heading, active, intervals, interval } = carousel;
    const shown = sliding ? heading : active;

    carousel.cycling = true;
    carousel.currentInterval = intervals[shown] || interval;
    this.channelBootstrapCarousel$Arm(carousel);
  }

  // Each time it is up the carousel is asked whether it can be seen, and the
  // time starts again.
  static channelBootstrapCarousel$Arm(carousel) {
    const { carouselId, currentInterval } = carousel;

    if (currentInterval <= 0) {
      carousel.timers.cycle = null;
      return;
    }

    this.channelBootstrapCarousel$After(
      carousel,
      'cycle',
      currentInterval,
      (now) => {
        this.channelBootstrapCarousel$Arm(now);
        this.sendChannelPayload(EVENT('TICK'), { carouselId });
      },
    );
  }

  static channelBootstrapCarousel$Pause(carousel) {
    carousel.cycling = false;
    carousel.timers.cycle = null;
  }

  // Moves by itself again, if it is a carousel that rides. One in the middle
  // of a slide starts when the slide is in.
  static channelBootstrapCarousel$MaybeCycle(carousel) {
    if (carousel.ride === false) {
      return;
    }

    if (carousel.sliding === true) {
      carousel.cycleAfterSlid = true;
      return;
    }

    this.channelBootstrapCarousel$Cycle(carousel);
  }

  // A touch ended on a carousel that pauses under the pointer: it holds, and
  // moves by itself again once the mouse's events that follow a touch are over.
  static channelBootstrapCarousel$OnTouchEnded(carousel) {
    if (carousel.pause !== 'hover') {
      return;
    }

    this.channelBootstrapCarousel$Pause(carousel);
    this.channelBootstrapCarousel$After(
      carousel,
      'touch',
      TOUCH_COMPAT_WAIT + (carousel.currentInterval || carousel.interval),
      (now) => this.channelBootstrapCarousel$MaybeCycle(now),
    );
  }

  // ---------------------------------------------
  // A slide
  // ---------------------------------------------

  /**
   * To one slide, by its place. A carousel in the middle of a slide goes
   * there when that slide is in.
   */
  static channelBootstrapCarousel$To(carousel, index) {
    const to = Number.parseInt(index, 10);

    if (Number.isNaN(to) || to < 0 || to > carousel.count - 1) {
      return;
    }

    if (carousel.sliding === true) {
      carousel.pendingTo = to;
      return;
    }

    if (to === carousel.active) {
      return;
    }

    this.channelBootstrapCarousel$Slide(
      carousel,
      to > carousel.active ? 'next' : 'prev',
      to,
    );
  }

  /**
   * One slide: slide.bs.carousel, and slid.bs.carousel when the slide's own
   * transition is over. A carousel in the middle of a slide ignores the call
   * (Bootstrap does the same). One that was moving by itself goes on doing
   * so, counting from the start of this slide.
   */
  static channelBootstrapCarousel$Slide(carousel, order, toIndex = null) {
    const { carouselId, count, active, wrap, rtl } = carousel;

    if (carousel.sliding === true || active < 0) {
      return;
    }

    const isNext = order === 'next';
    const to = toIndex ?? neighbourIndex({ count, active, isNext, wrap });

    if (to === active || to < 0) {
      return;
    }

    const slide = {
      carouselId,
      from: active,
      to,
      order,
      direction: directionOfOrder(order, rtl),
    };
    const wasCycling = carousel.cycling;

    this.channelBootstrapCarousel$Pause(carousel);
    carousel.sliding = true;
    carousel.heading = to;
    this.sendChannelPayload(EVENT('SLIDE'), slide);

    // A carousel without `.slide` does not animate: it is there at once.
    if (carousel.animated === false || carousel.slideMs === 0) {
      this.channelBootstrapCarousel$Slid(carousel, slide);
    } else {
      this.channelBootstrapCarousel$After(
        carousel,
        'slide',
        carousel.slideMs,
        (now) => this.channelBootstrapCarousel$Slid(now, slide),
      );
    }

    if (wasCycling === true) {
      this.channelBootstrapCarousel$Cycle(carousel);
    }
  }

  // The slide is in. What waited for it is done now: a slide that was asked
  // for by its place, and the start of moving by itself.
  static channelBootstrapCarousel$Slid(carousel, slide) {
    const { pendingTo, cycleAfterSlid } = carousel;

    carousel.sliding = false;
    carousel.active = slide.to;
    carousel.pendingTo = null;
    carousel.cycleAfterSlid = false;
    this.sendChannelPayload(EVENT('SLID'), slide);

    if (pendingTo !== null) {
      this.channelBootstrapCarousel$To(carousel, pendingTo);
    }

    if (cycleAfterSlid === true) {
      this.channelBootstrapCarousel$MaybeCycle(carousel);
    }
  }
}
