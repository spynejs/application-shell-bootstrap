import { SpyneTrait } from 'spyne';

const isVisible = (el) =>
  el.getClientRects().length > 0 &&
  window.getComputedStyle(el).getPropertyValue('visibility') === 'visible';

export class BootstrapScrollspyTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsScrollspy$';
    super(context, traitPrefix);
  }

  // Whether the element scrolls itself. One that does not is watched against
  // the window (Bootstrap's own reading of `overflow-y`).
  static bsScrollspy$ScrollsItself(el) {
    return window.getComputedStyle(el).overflowY !== 'visible';
  }

  // It says it is there once the region round it has finished rendering, so
  // the region that has its nav is listening when the channel calls for the
  // links.
  static bsScrollspy$OnRendered() {
    this.setTimeout(() => this.bsScrollspy$Begin(), 0);
  }

  /**
   * Says it is there, with its options, which are its own `data-bs-*` as they
   * are now. Also what begins it again when a view asks for a refresh.
   */
  static bsScrollspy$Begin(e, props = this.props) {
    const { el } = props;
    const { bsTarget = '', bsRootMargin, bsOffset, bsThreshold } = el.dataset;
    const action = 'CHANNEL_BOOTSTRAP_SCROLLSPY_READY_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        spyId: el.id,
        target: bsTarget,
        rootMargin: bsRootMargin,
        offset: bsOffset,
        threshold: bsThreshold,
        smoothScroll: el.dataset.bsSmoothScroll,
      },
      action,
    );
  }

  static bsScrollspy$OnScroll() {
    this.bsScrollspy$Measure();
  }

  static bsScrollspy$OnWindowChange() {
    this.bsScrollspy$Measure();
  }

  static bsScrollspy$OnResize() {
    this.bsScrollspy$Measure();
  }

  /**
   * Measures, and tells the channel. What is sent is numbers: how far it has
   * scrolled, how tall it is, and for each element in it that has an id and
   * can be seen, where its top is from the top edge of what scrolls, and its
   * height. Which of those are sections is not known here: the channel keeps
   * the ones a link points at.
   */
  static bsScrollspy$Measure(e, props = this.props) {
    const { el } = props;
    const scrollsItself = this.bsScrollspy$ScrollsItself(el);
    const { documentElement } = document;
    const root = scrollsItself ? el : documentElement;
    const edge = scrollsItself
      ? el.getBoundingClientRect().top + el.clientTop
      : 0;
    const sections = [...el.querySelectorAll('[id]')]
      .filter(isVisible)
      .map((section) => {
        const { top, height } = section.getBoundingClientRect();

        return {
          id: section.id,
          top: top - edge,
          height,
          offsetTop: section.offsetTop,
        };
      });
    const action = 'CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        spyId: el.id,
        target: el.dataset.bsTarget ?? '',
        scrollTop: root.scrollTop,
        viewHeight: root.clientHeight,
        scrollHeight: root.scrollHeight,
        sections,
      },
      action,
    );
  }

  static bsScrollspy$OnGoto(e) {
    this.bsScrollspy$GoTo(e.payload.hash);
  }

  static bsScrollspy$OnNavPress(e) {
    this.bsScrollspy$GoTo(e.payload.hash);
  }

  /**
   * Goes to one of its sections: smoothly where it says
   * `data-bs-smooth-scroll="true"`, at once where it does not. A hash that
   * names nothing in it is not its to answer.
   *
   * In this app an address is a route, so the link's own jump never happens:
   * the element moves itself in both cases.
   */
  static bsScrollspy$GoTo(hash, props = this.props) {
    const { el } = props;
    const section = [...el.querySelectorAll('[id]')].find(
      ({ id }) => `#${id}` === hash,
    );

    if (section === undefined) {
      return;
    }

    const root = this.bsScrollspy$ScrollsItself(el) ? el : window;
    const smooth = el.dataset.bsSmoothScroll === 'true';

    root.scrollTo({
      top: section.offsetTop - el.offsetTop,
      behavior: smooth ? 'smooth' : 'instant',
    });
  }
}
