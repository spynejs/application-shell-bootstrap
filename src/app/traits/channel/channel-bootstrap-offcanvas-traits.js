import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { timer } from 'rxjs';
import {
  conformOffcanvasOptions,
  offcanvasKeepsFocus,
  targetSelectorFrom,
} from 'traits/utils/bootstrap-options.js';
import {
  idNamedBy,
  isEnabled,
  OFFCANVAS,
} from 'traits/utils/bootstrap-selector.js';

const UI_CLICK = 'CHANNEL_UI_CLICK_EVENT';
const UI_KEYDOWN = 'CHANNEL_UI_KEYDOWN_EVENT';
const EVENT = (name) => `CHANNEL_BOOTSTRAP_OFFCANVAS_${name}_EVENT`;

// The offcanvas stands on what the modal stands on: the backdrop, the scroll
// lock, the focus kept inside. What differs is said here: it slides, its
// backdrop is pressed directly, and the page behind may be left to scroll.
export class ChannelBootstrapOffcanvasTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapOffcanvas$';
    super(context, traitPrefix);
  }

  static channelBootstrapOffcanvas$Acquire() {
    // A press on anything that says `data-bs-toggle="offcanvas"`.
    const toggleFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsToggle: 'offcanvas',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', toggleFilter).subscribe(
      this.channelBootstrapOffcanvas$OnToggleClick.bind(this),
    );

    // A press on anything that says `data-bs-dismiss="offcanvas"`.
    const dismissFilter = new ChannelPayloadFilter({
      action: UI_CLICK,
      bsDismiss: 'offcanvas',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', dismissFilter).subscribe(
      this.channelBootstrapOffcanvas$OnDismissClick.bind(this),
    );

    // A key while the focus is in an offcanvas, reported by its own element.
    const ownKeyFilter = new ChannelPayloadFilter({
      selector: OFFCANVAS,
      action: UI_KEYDOWN,
    });

    this.getChannel('CHANNEL_UI', ownKeyFilter).subscribe(
      this.channelBootstrapOffcanvas$OnOwnKey.bind(this),
    );

    // A press on an offcanvas's backdrop. The backdrop says whose it is.
    const backdropFilter = new ChannelPayloadFilter({
      selector: '.offcanvas-backdrop',
      action: UI_CLICK,
    });

    this.getChannel('CHANNEL_UI', backdropFilter).subscribe(
      this.channelBootstrapOffcanvas$OnBackdropPress.bind(this),
    );
  }

  // ---------------------------------------------
  // What asks for an offcanvas
  // ---------------------------------------------

  static channelBootstrapOffcanvas$OnToggleClick(e) {
    const href = e.srcElement.el.getAttribute('href');
    const target = targetSelectorFrom({ ...e.payload, href });

    this.channelBootstrapOffcanvas$Call(
      { target, toggle: true, trigger: { ...e.payload } },
      e.srcElement,
    );
  }

  // A view asked, with no element's attributes behind it.
  static channelBootstrapOffcanvas$OnShowRequest(e) {
    const { target = '', backdrop, keyboard, scroll } = e.payload;

    this.channelBootstrapOffcanvas$Call({
      target,
      toggle: false,
      trigger: {},
      backdrop,
      keyboard,
      scroll,
    });
  }

  // Calls for an offcanvas by its selector: the view that owns it answers.
  static channelBootstrapOffcanvas$Call(call, opener = {}) {
    if (call.target === '') {
      return;
    }

    this.props.offcanvasOpeners[call.target] = opener;
    this.sendChannelPayload(EVENT('CALL'), call, opener);
  }

  /**
   * The offcanvas that was called answers. One that is open is closed by a
   * toggle and left alone by anything else. Any other that is open is closed:
   * one is shown at a time.
   */
  static channelBootstrapOffcanvas$OnReadyRequest(e) {
    const {
      offcanvasId,
      target,
      toggle = false,
      trigger = {},
      slideMs = 0,
    } = e.payload;
    const { offcanvases, offcanvasOpeners } = this.props;
    const opener = offcanvasOpeners[target] ?? {};

    delete offcanvasOpeners[target];

    if (offcanvases[offcanvasId] !== undefined) {
      if (toggle === true) {
        this.channelBootstrapOffcanvas$Hide(offcanvasId);
      }
      return;
    }

    Object.keys(offcanvases).forEach((id) =>
      this.channelBootstrapOffcanvas$Hide(id),
    );

    this.props.offcanvasSeq += 1;

    const options = conformOffcanvasOptions(e.payload);
    const offcanvas = {
      ...options,
      offcanvasId,
      target,
      trigger,
      slideMs,
      opener,
      seq: this.props.offcanvasSeq,
      phase: 'showing',
    };

    offcanvases[offcanvasId] = offcanvas;

    if (options.backdrop !== false) {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_BACKDROP_SHOW_EVENT', {
        owner: offcanvasId,
        kind: 'offcanvas',
        animated: true,
      });
    }

    if (options.scroll === false) {
      this.channelBootstrap$HoldScroll(`offcanvas:${offcanvasId}`);
    }

    this.sendChannelPayload(
      EVENT('SHOW'),
      { offcanvasId, target, trigger, ...options },
      opener,
    );
    this.channelBootstrapOffcanvas$After(
      offcanvas,
      slideMs,
      'channelBootstrapOffcanvas$Shown',
    );
  }

  // Runs a step after a wait, if the offcanvas is still the one that began it.
  static channelBootstrapOffcanvas$After(offcanvas, ms, method) {
    const { offcanvasId, seq } = offcanvas;

    timer(ms).subscribe(() => {
      const now = this.props.offcanvases[offcanvasId];

      if (now !== undefined && now.seq === seq) {
        this[method](now);
      }
    });
  }

  static channelBootstrapOffcanvas$Shown(offcanvas) {
    const { offcanvasId, target, trigger, opener } = offcanvas;

    offcanvas.phase = 'shown';
    this.sendChannelPayload(
      EVENT('SHOWN'),
      {
        offcanvasId,
        target,
        trigger,
        keepsFocus: offcanvasKeepsFocus(offcanvas),
      },
      opener,
    );
  }

  // ---------------------------------------------
  // What asks an offcanvas to go
  // ---------------------------------------------

  static channelBootstrapOffcanvas$OnDismissClick(e) {
    const selector = targetSelectorFrom(e.payload);
    const offcanvasId =
      selector !== ''
        ? idNamedBy(selector)
        : (e.srcElement.el.closest(OFFCANVAS)?.id ?? '');

    this.channelBootstrapOffcanvas$Hide(offcanvasId);
  }

  static channelBootstrapOffcanvas$OnHideRequest(e) {
    const { target = '', offcanvasId = '' } = e.payload;

    this.channelBootstrapOffcanvas$Hide(
      offcanvasId !== '' ? offcanvasId : idNamedBy(target),
    );
  }

  // Escape closes it, unless it was told `data-bs-keyboard="false"`.
  static channelBootstrapOffcanvas$OnOwnKey(e) {
    const offcanvas = this.props.offcanvases[e.srcElement.el.id];

    if (offcanvas === undefined || e.event.key !== 'Escape') {
      return;
    }

    if (offcanvas.keyboard === true) {
      this.channelBootstrapOffcanvas$Hide(offcanvas.offcanvasId);
    } else {
      this.channelBootstrapOffcanvas$Static(offcanvas);
    }
  }

  // A press on its backdrop closes it, unless the backdrop is static.
  static channelBootstrapOffcanvas$OnBackdropPress(e) {
    const offcanvas = this.props.offcanvases[e.payload.owner];

    if (offcanvas === undefined) {
      return;
    }

    if (offcanvas.backdrop === 'static') {
      this.channelBootstrapOffcanvas$Static(offcanvas);
    } else {
      this.channelBootstrapOffcanvas$Hide(offcanvas.offcanvasId);
    }
  }

  // hidePrevented.bs.offcanvas. Nothing shows it: Bootstrap only says so.
  static channelBootstrapOffcanvas$Static({ offcanvasId, target }) {
    this.sendChannelPayload(EVENT('STATIC'), { offcanvasId, target });
  }

  // ---------------------------------------------
  // The steps out
  // ---------------------------------------------

  // Only an offcanvas that is fully in goes: one still sliding is left to
  // finish.
  static channelBootstrapOffcanvas$Hide(offcanvasId) {
    const offcanvas = this.props.offcanvases[offcanvasId];

    if (offcanvas === undefined || offcanvas.phase !== 'shown') {
      return;
    }

    const { target } = offcanvas;

    offcanvas.phase = 'hiding';
    this.sendChannelPayload(EVENT('HIDE'), { offcanvasId, target });
    // Its backdrop fades as it slides out.
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_BACKDROP_HIDE_EVENT', {
      owner: offcanvasId,
    });
    this.channelBootstrapOffcanvas$After(
      offcanvas,
      offcanvas.slideMs,
      'channelBootstrapOffcanvas$Hidden',
    );
  }

  static channelBootstrapOffcanvas$Hidden(offcanvas) {
    const { offcanvasId, target, trigger, opener, scroll } = offcanvas;

    delete this.props.offcanvases[offcanvasId];

    if (scroll === false) {
      this.channelBootstrap$ReleaseScroll(`offcanvas:${offcanvasId}`);
    }

    this.sendChannelPayload(
      EVENT('HIDDEN'),
      { offcanvasId, target, trigger },
      opener,
    );
  }
}
