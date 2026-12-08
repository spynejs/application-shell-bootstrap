import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';

const REQUEST = (name) => `CHANNEL_BOOTSTRAP_COLLAPSE_${name}_REQUEST`;

export class BootstrapCollapseTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsCollapse$';
    super(context, traitPrefix);
  }

  // Which way it opens.
  static bsCollapse$Dimension(el) {
    return el.classList.contains('collapse-horizontal') ? 'width' : 'height';
  }

  static bsCollapse$OnCall(e) {
    const { el } = this.props;

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        collapseId: el.id,
        want: e.payload.want,
        shown: el.classList.contains('show'),
        parent: el.dataset.bsParent ?? '',
      },
      REQUEST('READY'),
    );
  }

  /**
   * Another collapse is opening and names a parent. If this one is open, is
   * inside that parent, and is not inside a collapse of its own in there, it
   * asks to be shut (Bootstrap's accordion).
   */
  static bsCollapse$OnSiblingOpening(e) {
    const { el } = this.props;
    let parent = null;

    try {
      parent = document.querySelector(e.payload.parent);
    } catch {
      parent = null;
    }

    const outer = el.parentElement.closest('.collapse');
    const isNested =
      outer !== null && parent !== null && parent.contains(outer);

    if (
      parent !== null &&
      parent.contains(el) &&
      isNested === false &&
      el.classList.contains('show')
    ) {
      this.sendInfoToChannel(
        'CHANNEL_BOOTSTRAP',
        { target: `#${el.id}` },
        REQUEST('HIDE'),
      );
    }
  }

  static bsCollapse$Show() {
    const { el } = this.props;
    const dimension = BootstrapCollapseTraits.bsCollapse$Dimension(el);
    const scrollSize = dimension === 'width' ? 'scrollWidth' : 'scrollHeight';

    el.classList.remove('collapse');
    el.classList.add('collapsing');
    el.style[dimension] = '0';

    this.setTimeout(() => this.bsCollapse$Settle(true), transitionMsOf(el));
    el.style[dimension] = `${el[scrollSize]}px`;
  }

  static bsCollapse$Hide() {
    const { el } = this.props;
    const dimension = BootstrapCollapseTraits.bsCollapse$Dimension(el);

    el.style[dimension] = `${el.getBoundingClientRect()[dimension]}px`;
    // Read once so the browser takes the size as the transition's start.
    void el.offsetHeight;

    el.classList.add('collapsing');
    el.classList.remove('collapse', 'show');

    this.setTimeout(() => this.bsCollapse$Settle(false), transitionMsOf(el));
    el.style[dimension] = '';
  }

  static bsCollapse$Settle(shown) {
    const { el } = this.props;

    el.classList.remove('collapsing');
    el.classList.add('collapse');
    el.classList.toggle('show', shown);
    el.style[BootstrapCollapseTraits.bsCollapse$Dimension(el)] = '';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { collapseId: el.id, shown },
      REQUEST('SETTLED'),
    );
  }
}
