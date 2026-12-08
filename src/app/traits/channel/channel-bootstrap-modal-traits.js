import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { timer } from 'rxjs';
import {
  conformModalOptions,
  targetSelectorFrom,
} from 'traits/utils/bootstrap-options.js';
import { idNamedBy, isEnabled } from 'traits/utils/bootstrap-selector.js';

const UI_CLICK = 'CHANNEL_UI_CLICK_EVENT';
const UI_MOUSEDOWN = 'CHANNEL_UI_MOUSEDOWN_EVENT';
const UI_KEYDOWN = 'CHANNEL_UI_KEYDOWN_EVENT';

export class ChannelBootstrapModalTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapModal$';
    super(context, traitPrefix);
  }

  static channelBootstrapModal$Acquire() {
    // A press on anything that says `data-bs-toggle="modal"`.
    const toggleFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsToggle: 'modal',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', toggleFilter).subscribe(
      this.channelBootstrapModal$OnToggleClick.bind(this),
    );

    // A press on anything that says `data-bs-dismiss="modal"`.
    const dismissFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsDismiss: 'modal',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', dismissFilter).subscribe(
      this.channelBootstrapModal$OnDismissClick.bind(this),
    );

    // What a modal's own element reports: a press on it, and a key while the
    // focus is in it. Its dataset rides each one.
    const ownEventFilter = new ChannelPayloadFilter({
      selector: '.modal',
      action: (action) => [UI_CLICK, UI_MOUSEDOWN, UI_KEYDOWN].includes(action),
    });

    this.getChannel('CHANNEL_UI', ownEventFilter).subscribe(
      this.channelBootstrapModal$OnOwnUiEvent.bind(this),
    );
  }

  // ---------------------------------------------
  // What asks for a modal
  // ---------------------------------------------

  static channelBootstrapModal$OnToggleClick(e) {
    const href = e.srcElement.el.getAttribute('href');
    const target = targetSelectorFrom({ ...e.payload, href });

    this.channelBootstrapModal$Call(
      { target, toggle: true, trigger: { ...e.payload } },
      e.srcElement,
    );
  }

  // A view asked, with no element's attributes behind it.
  static channelBootstrapModal$OnShowRequest(e) {
    const { target = '', backdrop, keyboard, focus } = e.payload;

    this.channelBootstrapModal$Call({
      target,
      toggle: false,
      trigger: {},
      backdrop,
      keyboard,
      focus,
    });
  }

  /**
   * Calls for a modal by its selector. The channel does not know the modal: the
   * view that owns it hears the call, and answers with READY. A selector that
   * names no modal is answered by nothing, and nothing happens.
   */
  static channelBootstrapModal$Call(call, opener = {}) {
    if (call.target === '') {
      return;
    }

    const action = 'CHANNEL_BOOTSTRAP_MODAL_CALL_EVENT';

    this.props.modalOpeners[call.target] = opener;
    this.sendChannelPayload(action, call, opener);
  }

  /**
   * The modal that was called answers. One that is already open is closed by a
   * toggle and left alone by anything else; one on its way in or out is left
   * alone (Bootstrap ignores a call during a transition). Any other modal that
   * is open is closed: one is shown at a time.
   */
  static channelBootstrapModal$OnReadyRequest(e) {
    const {
      modalId,
      target,
      toggle = false,
      trigger = {},
      animated = false,
      fadeMs = 0,
      dialogMs = 0,
    } = e.payload;
    const { modals, modalOpeners } = this.props;
    const opener = modalOpeners[target] ?? {};

    delete modalOpeners[target];

    if (modals[modalId] !== undefined) {
      if (toggle === true) {
        this.channelBootstrapModal$Hide(modalId);
      }
      return;
    }

    Object.keys(modals).forEach((id) => this.channelBootstrapModal$Hide(id));

    this.props.modalSeq += 1;

    const options = conformModalOptions(e.payload);
    const modal = {
      ...options,
      modalId,
      target,
      trigger,
      animated,
      fadeMs: animated ? fadeMs : 0,
      dialogMs: animated ? dialogMs : 0,
      opener,
      seq: this.props.modalSeq,
      phase: 'showing',
      pressOnBackdrop: false,
    };

    modals[modalId] = modal;

    this.channelBootstrap$HoldScroll('modal', 'modal-open');
    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_MODAL_SHOW_EVENT',
      { modalId, target, trigger, ...options },
      opener,
    );

    if (options.backdrop !== false) {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_BACKDROP_SHOW_EVENT', {
        owner: modalId,
        kind: 'modal',
        animated,
      });
    }

    // The backdrop comes in first; the modal follows it.
    this.channelBootstrapModal$After(
      modal,
      options.backdrop !== false ? modal.fadeMs : 0,
      'channelBootstrapModal$Reveal',
    );
  }

  // ---------------------------------------------
  // The steps in
  // ---------------------------------------------

  // Runs a step of a modal's life after a wait, if the modal is still the one
  // that began the wait: a page change, or the modal's own end, cancels it.
  static channelBootstrapModal$After(modal, ms, method) {
    const { modalId, seq } = modal;

    timer(ms).subscribe(() => {
      const now = this.props.modals[modalId];

      if (now !== undefined && now.seq === seq) {
        this[method](now);
      }
    });
  }

  static channelBootstrapModal$Reveal(modal) {
    const { modalId } = modal;

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_MODAL_REVEAL_EVENT', {
      modalId,
    });
    this.channelBootstrapModal$After(
      modal,
      modal.dialogMs,
      'channelBootstrapModal$Shown',
    );
  }

  static channelBootstrapModal$Shown(modal) {
    const { modalId, target, trigger, focus, opener } = modal;

    modal.phase = 'shown';
    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_MODAL_SHOWN_EVENT',
      { modalId, target, trigger, focus },
      opener,
    );
  }

  // ---------------------------------------------
  // What asks a modal to go
  // ---------------------------------------------

  static channelBootstrapModal$OnDismissClick(e) {
    const selector = targetSelectorFrom(e.payload);
    const modalId =
      selector !== ''
        ? idNamedBy(selector)
        : (e.srcElement.el.closest('.modal')?.id ?? '');

    this.channelBootstrapModal$Hide(modalId);
  }

  static channelBootstrapModal$OnHideRequest(e) {
    const { target = '', modalId = '' } = e.payload;

    this.channelBootstrapModal$Hide(
      modalId !== '' ? modalId : idNamedBy(target),
    );
  }

  /**
   * A modal's own element: a press on it, or a key while the focus is in it.
   * The element's dataset is the payload, so its `data-bs-backdrop` and
   * `data-bs-keyboard` are read as they are at this moment, over what the modal
   * was opened with.
   *
   * A press counts as outside the dialog only when it both began and ended on
   * the modal itself, the area round the dialog: a drag that began in a field
   * and ended outside does not close it.
   */
  static channelBootstrapModal$OnOwnUiEvent(e) {
    const { el } = e.srcElement;
    const modal = this.props.modals[el.id];

    if (modal === undefined || modal.phase !== 'shown') {
      return;
    }

    const onItself = e.event.target === el;
    const { bsBackdrop, bsKeyboard } = e.payload;
    const now = conformModalOptions({
      backdrop: bsBackdrop ?? modal.backdrop,
      keyboard: bsKeyboard ?? modal.keyboard,
    });

    if (e.action === UI_MOUSEDOWN) {
      modal.pressOnBackdrop = onItself;
      return;
    }

    if (e.action === UI_KEYDOWN) {
      if (e.event.key !== 'Escape') {
        return;
      }
      if (now.keyboard === true) {
        this.channelBootstrapModal$Hide(el.id);
      } else {
        this.channelBootstrapModal$Static(modal);
      }
      return;
    }

    const pressedOutside = modal.pressOnBackdrop === true && onItself;

    modal.pressOnBackdrop = false;

    if (pressedOutside === false || now.backdrop === false) {
      return;
    }

    if (now.backdrop === 'static') {
      this.channelBootstrapModal$Static(modal);
    } else {
      this.channelBootstrapModal$Hide(el.id);
    }
  }

  static channelBootstrapModal$Static({ modalId, target }) {
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_MODAL_STATIC_EVENT', {
      modalId,
      target,
    });
  }

  // ---------------------------------------------
  // The steps out
  // ---------------------------------------------

  // Only a modal that is fully shown goes: one still coming in, or already
  // going, is left to finish.
  static channelBootstrapModal$Hide(modalId) {
    const modal = this.props.modals[modalId];

    if (modal === undefined || modal.phase !== 'shown') {
      return;
    }

    const { target } = modal;

    modal.phase = 'hiding';
    this.channelBootstrapTip$HideAll();
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_MODAL_HIDE_EVENT', {
      modalId,
      target,
    });
    this.channelBootstrapModal$After(
      modal,
      modal.fadeMs,
      'channelBootstrapModal$Concealed',
    );
  }

  // The modal is out. Its backdrop goes after it.
  static channelBootstrapModal$Concealed(modal) {
    const { modalId } = modal;

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_MODAL_CONCEALED_EVENT', {
      modalId,
    });
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_BACKDROP_HIDE_EVENT', {
      owner: modalId,
    });
    this.channelBootstrapModal$After(
      modal,
      modal.backdrop !== false ? modal.fadeMs : 0,
      'channelBootstrapModal$Hidden',
    );
  }

  static channelBootstrapModal$Hidden(modal) {
    const { modalId, target, trigger, opener } = modal;

    delete this.props.modals[modalId];

    // The page scrolls again when the last modal is gone.
    if (Object.keys(this.props.modals).length === 0) {
      this.channelBootstrap$ReleaseScroll('modal', 'modal-open');
    }

    this.sendChannelPayload(
      'CHANNEL_BOOTSTRAP_MODAL_HIDDEN_EVENT',
      { modalId, target, trigger },
      opener,
    );
  }
}
