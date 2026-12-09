import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { timer } from 'rxjs';
import { conformToastOptions } from 'traits/utils/bootstrap-options.js';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

const EVENT = (name) => `CHANNEL_BOOTSTRAP_TOAST_${name}_EVENT`;
// What a toast's own element reports, and what each says about the pointer or
// the focus being on it.
const ENTERS = {
  CHANNEL_UI_MOUSEOVER_EVENT: ['hover', true],
  CHANNEL_UI_MOUSEOUT_EVENT: ['hover', false],
  CHANNEL_UI_FOCUSIN_EVENT: ['focus', true],
  CHANNEL_UI_FOCUSOUT_EVENT: ['focus', false],
};

export class ChannelBootstrapToastTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapToast$';
    super(context, traitPrefix);
  }

  static channelBootstrapToast$Acquire() {
    // A press on anything that says `data-bs-dismiss="toast"`.
    const dismissFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      bsDismiss: 'toast',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', dismissFilter).subscribe(
      this.channelBootstrapToast$OnDismissClick.bind(this),
    );

    // The pointer or the focus coming onto a toast, or leaving it.
    const ownEventFilter = new ChannelPayloadFilter({
      selector: '.toast',
      action: (action) => ENTERS[action] !== undefined,
    });

    this.getChannel('CHANNEL_UI', ownEventFilter).subscribe(
      this.channelBootstrapToast$OnOwnUiEvent.bind(this),
    );
  }

  // What runs later runs only if the toast is still at the step that asked.
  static channelBootstrapToast$After(toastId, ms, fn) {
    const toast = this.props.toasts[toastId];

    toast.seq += 1;

    const { seq } = toast;

    timer(ms).subscribe(() => {
      if (this.props.toasts[toastId]?.seq === seq) {
        fn();
      }
    });
  }

  /**
   * Going to another page: the toasts of the page that left are let go. A page
   * that asks for a toast as it arrives asks in the same moment, before this
   * runs, and that toast is the new page's: it is kept.
   */
  static channelBootstrapToast$LetGo() {
    const { toasts } = this.props;

    this.props.toasts = Object.fromEntries(
      Object.entries(toasts).filter(([, toast]) => toast.justAsked === true),
    );
  }

  // A view asked. Bootstrap has no attribute that shows a toast: it is always
  // asked for. The options are optional and win over the toast's attributes.
  static channelBootstrapToast$OnShowRequest(e) {
    const { target = '', autohide, delay, animation } = e.payload;

    this.sendChannelPayload(EVENT('CALL'), {
      target,
      autohide,
      delay,
      animation,
    });
  }

  // The toast that was called answers with its options and its fade's length.
  static channelBootstrapToast$OnReadyRequest(e) {
    const { toastId, fadeMs = 0, ...given } = e.payload;
    const options = conformToastOptions(given);
    const seq = this.props.toasts[toastId]?.seq ?? 0;

    const toast = {
      ...options,
      fadeMs,
      seq,
      hover: false,
      focus: false,
      justAsked: true,
    };

    this.props.toasts[toastId] = toast;
    timer(0).subscribe(() => {
      toast.justAsked = false;
    });

    this.sendChannelPayload(EVENT('SHOW'), { toastId, ...options });
    this.channelBootstrapToast$After(toastId, fadeMs, () => {
      this.sendChannelPayload(EVENT('SHOWN'), { toastId });
      this.channelBootstrapToast$ScheduleHide(toastId);
    });
  }

  // It hides itself after its delay, unless the pointer or the focus is on it.
  static channelBootstrapToast$ScheduleHide(toastId) {
    const toast = this.props.toasts[toastId];

    if (toast === undefined || toast.autohide === false) {
      return;
    }
    if (toast.hover === true || toast.focus === true) {
      return;
    }

    this.channelBootstrapToast$After(toastId, toast.delay, () =>
      this.channelBootstrapToast$Hide(toastId),
    );
  }

  static channelBootstrapToast$OnOwnUiEvent(e) {
    const { el } = e.srcElement;
    const toast = this.props.toasts[el.id];
    const [what, isOn] = ENTERS[e.action];

    if (toast === undefined) {
      return;
    }

    // Moving between two things inside the toast is not leaving it.
    if (isOn === false && el.contains(e.event.relatedTarget)) {
      return;
    }

    toast[what] = isOn;

    // One that is already going keeps going: there is nothing left to hold.
    if (toast.leaving === true) {
      return;
    }

    // Whatever was counting down stops; it starts again when both are off.
    toast.seq += 1;
    this.channelBootstrapToast$ScheduleHide(el.id);
  }

  // The pressed element is the event's srcElement: the toast it is in goes.
  static channelBootstrapToast$OnDismissClick(e) {
    this.sendChannelPayload(
      EVENT('DISMISS'),
      { ...e.payload },
      e.srcElement,
      e.event,
    );
  }

  // A view asked for a toast to go, by selector: the toast answers by id.
  static channelBootstrapToast$OnHideRequest(e) {
    const { target = '' } = e.payload;

    this.sendChannelPayload(EVENT('RECALL'), { target });
  }

  // A toast that was dismissed or recalled says which it is.
  static channelBootstrapToast$OnLeaveRequest(e) {
    this.channelBootstrapToast$Hide(e.payload.toastId);
  }

  static channelBootstrapToast$Hide(toastId) {
    const toast = this.props.toasts[toastId];

    if (toast === undefined || toast.leaving === true) {
      return;
    }

    toast.leaving = true;
    this.sendChannelPayload(EVENT('HIDE'), { toastId });
    this.channelBootstrapToast$After(toastId, toast.fadeMs, () => {
      delete this.props.toasts[toastId];
      this.sendChannelPayload(EVENT('HIDDEN'), { toastId });
    });
  }
}
