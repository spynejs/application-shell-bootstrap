import { SpyneTrait } from 'spyne';
import { rectOf } from 'traits/utils/bootstrap-measure.js';
import { isNamedBy, idSelectorOf } from 'traits/utils/bootstrap-selector.js';

// An option that came with a call, and the `data-bs-*` it is written to.
const GIVEN = {
  kind: 'bsToggle',
  title: 'bsTitle',
  content: 'bsContent',
  html: 'bsHtml',
  placement: 'bsPlacement',
  offset: 'bsOffset',
  customClass: 'bsCustomClass',
  animation: 'bsAnimation',
};

export class BootstrapTipTriggerTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsTipTrigger$';
    super(context, traitPrefix);
  }

  static bsTipTrigger$IsNamedBy(el, selector) {
    return isNamedBy(el, selector);
  }

  // Its own element, by its id. The pointer's coming and going do not bubble:
  // they are heard on the element itself.
  static bsTipTrigger$BroadcastEvents(props = this.props) {
    const itself = idSelectorOf(props.el.id);

    return ['mouseenter', 'mouseleave', 'focusin', 'focusout'].map((event) => [
      itself,
      event,
    ]);
  }

  /**
   * A `title` would be shown by the browser as its own tooltip, beside
   * Bootstrap's. It is moved to `data-bs-original-title`, and an element with
   * no text and no label takes it as its `aria-label` (Bootstrap's _fixTitle).
   */
  static bsTipTrigger$FixTitle(props = this.props) {
    const { el } = props;
    const title = el.getAttribute('title');

    if (!title) {
      return;
    }

    if (!el.getAttribute('aria-label') && !el.textContent.trim()) {
      el.setAttribute('aria-label', title);
    }

    el.setAttribute('data-bs-original-title', title);
    el.removeAttribute('title');
  }

  /**
   * Called on. It answers with what its tip says, which is its `data-bs-*` as
   * they are now, and the rectangle it occupies in the window. An option that
   * came with the call wins, and is written onto the element.
   */
  static bsTipTrigger$OnCall(e, props = this.props) {
    const { el } = props;

    Object.keys(GIVEN)
      .filter((key) => e.payload[key] !== undefined)
      .forEach((key) => {
        el.dataset[GIVEN[key]] = String(e.payload[key]);
      });

    const { dataset } = el;
    const action = 'CHANNEL_BOOTSTRAP_TIP_READY_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      {
        triggerId: el.id,
        kind: dataset.bsToggle === 'popover' ? 'popover' : 'tooltip',
        title: dataset.bsTitle ?? dataset.bsOriginalTitle ?? '',
        content: dataset.bsContent,
        html: dataset.bsHtml,
        placement: dataset.bsPlacement,
        offset: dataset.bsOffset,
        customClass: dataset.bsCustomClass,
        animation: dataset.bsAnimation,
        reference: rectOf(el),
      },
      action,
    );
  }

  // Its tip is shown: assistive technology is told which element describes it.
  static bsTipTrigger$OnShow(e, props = this.props) {
    props.el.setAttribute('aria-describedby', e.payload.tipId);
  }

  static bsTipTrigger$OnHidden(e, props = this.props) {
    if (props.el.getAttribute('aria-describedby') === e.payload.tipId) {
      props.el.removeAttribute('aria-describedby');
    }
  }

  // The window scrolled or was resized: where the element is now.
  static bsTipTrigger$OnMoved(e, props = this.props) {
    const action = 'CHANNEL_BOOTSTRAP_TIP_MOVED_REQUEST';

    this.sendInfoToChannel(
      'CHANNEL_BOOTSTRAP',
      { triggerId: props.el.id, reference: rectOf(props.el) },
      action,
    );
  }
}
