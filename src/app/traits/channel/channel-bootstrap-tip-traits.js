import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { timer } from 'rxjs';
import {
  conformTipOptions,
  conformTipTriggers,
  tipHasContent,
} from 'traits/utils/bootstrap-options.js';
import { idNamedBy, idSelectorOf } from 'traits/utils/bootstrap-selector.js';

const EVENT = (name) => `CHANNEL_BOOTSTRAP_TIP_${name}_EVENT`;
// What the element a tooltip or a popover belongs to reports of itself.
const UI = {
  CHANNEL_UI_CLICK_EVENT: 'click',
  CHANNEL_UI_MOUSEENTER_EVENT: 'hoverIn',
  CHANNEL_UI_MOUSELEAVE_EVENT: 'hoverOut',
  CHANNEL_UI_FOCUSIN_EVENT: 'focusIn',
  CHANNEL_UI_FOCUSOUT_EVENT: 'focusOut',
};
const NO_TRIGGER = { click: false, hover: false, focus: false };

// The tooltip and the popover. A popover is a tooltip with a header and a
// body, shown on a press where the tooltip is shown on hover and focus: one
// set of steps serves both, and `kind` says which. "Tip" is Bootstrap's own
// word for the element that is shown.
//
// What is kept, by the id of the element each belongs to: which of its
// triggers are on, whether it is shown, and the id of the tip that is.
export class ChannelBootstrapTipTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapTip$';
    super(context, traitPrefix);
  }

  static channelBootstrapTip$Acquire() {
    // A press, the pointer or the focus, on anything that says
    // `data-bs-toggle="tooltip"` or `"popover"`.
    const ownEventFilter = new ChannelPayloadFilter({
      bsToggle: (toggle) => toggle === 'tooltip' || toggle === 'popover',
      action: (action) => UI[action] !== undefined,
    });

    this.getChannel('CHANNEL_UI', ownEventFilter).subscribe(
      this.channelBootstrapTip$OnUiEvent.bind(this),
    );
  }

  static channelBootstrapTip$StateOf(triggerId) {
    const { tipTriggers } = this.props;

    tipTriggers[triggerId] ??= {
      triggerId,
      active: { ...NO_TRIGGER },
      hovered: false,
      shown: false,
      delay: { show: 0, hide: 0 },
      seq: 0,
    };

    return tipTriggers[triggerId];
  }

  // What runs later runs only if nothing has been asked of it since.
  static channelBootstrapTip$After(state, ms, fn) {
    state.seq += 1;

    const { seq, triggerId } = state;

    timer(ms).subscribe(() => {
      if (this.props.tipTriggers[triggerId]?.seq === seq) {
        fn();
      }
    });
  }

  /**
   * The element reports a press, the pointer or the focus. Which of those
   * count is its `data-bs-trigger` (a tooltip: hover and focus; a popover: a
   * press). Each that counts is turned on or off, and the tip comes or goes
   * with them: it stays for as long as any is on (Bootstrap's _setListeners).
   */
  static channelBootstrapTip$OnUiEvent(e) {
    const { el } = e.srcElement;
    const what = UI[e.action];
    const { triggers, delay } = conformTipTriggers(e.payload);

    if (el.id === '') {
      return;
    }

    const state = this.channelBootstrapTip$StateOf(el.id);
    const stillInside = () => el.contains(e.event.relatedTarget);

    state.delay = delay;

    if (what === 'click' && triggers.includes('click')) {
      state.active.click = !(state.shown && state.active.click);
      if (state.shown) {
        this.channelBootstrapTip$Leave(state);
      } else {
        this.channelBootstrapTip$Enter(state);
      }
    } else if (what === 'hoverIn' && triggers.includes('hover')) {
      state.active.hover = true;
      this.channelBootstrapTip$Enter(state);
    } else if (what === 'hoverOut' && triggers.includes('hover')) {
      state.active.hover = stillInside();
      this.channelBootstrapTip$Leave(state);
    } else if (what === 'focusIn' && triggers.includes('focus')) {
      state.active.focus = true;
      this.channelBootstrapTip$Enter(state);
    } else if (what === 'focusOut' && triggers.includes('focus')) {
      state.active.focus = stillInside();
      this.channelBootstrapTip$Leave(state);
    }
  }

  static channelBootstrapTip$Enter(state) {
    if (state.shown || state.hovered) {
      state.hovered = true;
      return;
    }

    state.hovered = true;
    this.channelBootstrapTip$After(state, state.delay.show, () => {
      if (state.hovered) {
        this.channelBootstrapTip$Call(state.triggerId);
      }
    });
  }

  static channelBootstrapTip$Leave(state) {
    if (Object.values(state.active).includes(true)) {
      return;
    }

    state.hovered = false;
    this.channelBootstrapTip$After(state, state.delay.hide, () => {
      if (state.hovered === false) {
        this.channelBootstrapTip$Hide(state);
      }
    });
  }

  // ---------------------------------------------
  // Showing
  // ---------------------------------------------

  // Calls on the element a tip belongs to, by selector: its own view answers
  // with what the tip says and where the element is.
  static channelBootstrapTip$Call(triggerId, given = {}) {
    this.sendChannelPayload(EVENT('CALL'), {
      ...given,
      target: idSelectorOf(triggerId),
    });
  }

  /**
   * A view asked, with no pointer or focus behind it. Either it names the
   * element the tip belongs to (`target`), and that element answers; or it
   * gives everything itself: what the tip says, and the rectangle it stands
   * beside (`reference`), under a name of its own (`owner`). The second way
   * needs no attribute and no element of Bootstrap's at all.
   */
  static channelBootstrapTip$OnShowRequest(e) {
    const { target = '', owner = '', reference, ...given } = e.payload;
    const triggerId = owner !== '' ? owner : idNamedBy(target);

    // Nothing is over it and nothing left it: once shown it stays, where a
    // tip the pointer left while it was coming in goes again (Bootstrap's
    // `_isHovered` is null for a tip shown this way, and false for that one).
    if (triggerId !== '') {
      this.channelBootstrapTip$StateOf(triggerId).hovered = null;
    }

    if (reference !== undefined && owner !== '') {
      this.channelBootstrapTip$Open(owner, reference, given);
      return;
    }

    if (target !== '') {
      this.sendChannelPayload(EVENT('CALL'), { ...given, target });
    }
  }

  static channelBootstrapTip$OnReadyRequest(e) {
    const { triggerId, reference, ...said } = e.payload;

    this.channelBootstrapTip$Open(triggerId, reference, said);
  }

  // One tip is born. What has nothing to say shows nothing.
  static channelBootstrapTip$Open(triggerId, reference, said) {
    const state = this.channelBootstrapTip$StateOf(triggerId);
    const options = conformTipOptions(said);

    if (state.shown || tipHasContent(options) === false) {
      return;
    }

    this.props.tipSeq += 1;
    state.shown = true;
    state.tipId = `${options.kind}${this.props.tipSeq}`;
    state.seq += 1;

    this.sendChannelPayload(EVENT('SHOW'), {
      ...options,
      tipId: state.tipId,
      triggerId,
      reference,
    });
  }

  // The tip has its place and has begun to fade in: it says how long that is.
  static channelBootstrapTip$OnPlacedRequest(e) {
    const { tipId, triggerId, fadeMs = 0 } = e.payload;
    const state = this.props.tipTriggers[triggerId];

    if (state === undefined || state.tipId !== tipId) {
      return;
    }

    state.fadeMs = fadeMs;
    timer(fadeMs).subscribe(() => {
      const now = this.props.tipTriggers[triggerId];

      if (now === undefined || now.tipId !== tipId || now.shown === false) {
        return;
      }

      this.sendChannelPayload(EVENT('SHOWN'), { tipId, triggerId });

      // The pointer left while it was coming in.
      if (now.hovered === false) {
        this.channelBootstrapTip$Leave(now);
      }

      now.hovered = false;
    });
  }

  // What it stands beside has moved: the tip is told the new rectangle.
  static channelBootstrapTip$OnMovedRequest(e) {
    const { triggerId, reference } = e.payload;
    const state = this.props.tipTriggers[triggerId];

    if (state?.shown === true) {
      this.sendChannelPayload(EVENT('REFERENCE'), {
        tipId: state.tipId,
        triggerId,
        reference,
      });
    }
  }

  // ---------------------------------------------
  // Going
  // ---------------------------------------------

  static channelBootstrapTip$OnHideRequest(e) {
    const { target = '', owner = '' } = e.payload;
    const triggerId = owner !== '' ? owner : idNamedBy(target);
    const state = this.props.tipTriggers[triggerId];

    if (state !== undefined) {
      this.channelBootstrapTip$Hide(state);
    }
  }

  static channelBootstrapTip$Hide(state) {
    if (state.shown === false) {
      return;
    }

    const { tipId, triggerId, fadeMs = 0 } = state;

    state.shown = false;
    state.active = { ...NO_TRIGGER };
    state.hovered = false;
    state.seq += 1;
    this.sendChannelPayload(EVENT('HIDE'), { tipId, triggerId });

    timer(fadeMs).subscribe(() => {
      this.sendChannelPayload(EVENT('HIDDEN'), { tipId, triggerId });
    });
  }

  // A modal that goes takes the tips with it (Bootstrap hides the ones in it).
  static channelBootstrapTip$HideAll() {
    Object.values(this.props.tipTriggers).forEach((state) =>
      this.channelBootstrapTip$Hide(state),
    );
  }
}
