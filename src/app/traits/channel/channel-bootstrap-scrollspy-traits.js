import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import {
  conformScrollspyOptions,
  newSpyState,
  spyStep,
} from 'traits/utils/bootstrap-scrollspy.js';

const EVENT = (name) => `CHANNEL_BOOTSTRAP_SCROLLSPY_${name}_EVENT`;

export class ChannelBootstrapScrollspyTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapScrollspy$';
    super(context, traitPrefix);
  }

  static channelBootstrapScrollspy$Acquire() {
    // A press on a link of a nav that a scrollspy follows. The region the nav
    // is in marks those links (bsScrollspyNav$Prepare) and broadcasts them.
    const navPressFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      srcElement: (pressed) => pressed?.el?.dataset?.scrollspyNav !== undefined,
    });

    this.getChannel('CHANNEL_UI', navPressFilter).subscribe(
      this.channelBootstrapScrollspy$OnNavPress.bind(this),
    );
  }

  /**
   * A spied element is there, or was asked to begin again. The channel does
   * not know the nav it follows: whichever region has that nav hears the call
   * and answers with the sections its links point at.
   */
  static channelBootstrapScrollspy$OnReadyRequest(e) {
    const { spyId, target = '', ...given } = e.payload;

    this.props.scrollspies[spyId] = {
      ...conformScrollspyOptions(given),
      ...newSpyState(),
      target,
      hashes: [],
    };
    this.sendChannelPayload(EVENT('LINKS_CALL'), { spyId, target });
  }

  // The nav's region answers. The spied element measures now, as the browser's
  // observer reports once when it starts watching.
  static channelBootstrapScrollspy$OnLinksRequest(e) {
    const { spyId, hashes = [] } = e.payload;
    const spy = this.props.scrollspies[spyId];

    if (spy === undefined) {
      return;
    }

    spy.hashes = hashes;
    this.sendChannelPayload(EVENT('MEASURE_CALL'), { spyId });
  }

  /**
   * The spied element scrolled, or changed size, and says where its sections
   * are. Only the sections a link points at count, in the order of the links.
   * What follows is said in Bootstrap's order: a link is cleared when its
   * section leaves, and one is made the active one when its section is the
   * current one, which is `activate.bs.scrollspy`.
   */
  static channelBootstrapScrollspy$OnMeasureRequest(e) {
    const { spyId, sections = [], scrollTop = 0, viewHeight = 0 } = e.payload;
    const spy = this.props.scrollspies[spyId];

    if (spy === undefined) {
      return;
    }

    const { target, hashes, rootMargin, threshold } = spy;
    const linked = hashes
      .map((hash) => sections.find(({ id }) => `#${id}` === hash))
      .filter((section) => section !== undefined);
    const { state, steps } = spyStep({
      state: spy,
      sections: linked,
      scrollTop,
      viewHeight,
      rootMargin,
      threshold,
    });

    Object.assign(spy, state);

    steps.forEach(({ clear, activate, previous }) => {
      if (clear !== undefined) {
        this.sendChannelPayload(EVENT('CLEAR'), {
          spyId,
          target,
          cleared: clear,
        });
      } else {
        this.sendChannelPayload(EVENT('ACTIVATE'), {
          spyId,
          target,
          active: activate,
          previous,
        });
      }
    });
  }

  // A view asked a spied element, by selector, to begin again (Bootstrap's
  // refresh): its nav or its sections have changed.
  static channelBootstrapScrollspy$OnRefreshRequest(e) {
    const { target = '' } = e.payload;

    this.sendChannelPayload(EVENT('REFRESH'), { target });
  }

  // A view asked a spied element, by selector, to go to one of its sections.
  static channelBootstrapScrollspy$OnGotoRequest(e) {
    const { target = '', hash = '' } = e.payload;

    this.sendChannelPayload(EVENT('GOTO'), { target, hash });
  }

  /**
   * A link in a followed nav was pressed. The link says which nav it is in;
   * the spied element that follows that nav goes to the section, if it has it.
   */
  static channelBootstrapScrollspy$OnNavPress(e) {
    const { el } = e.srcElement;
    const hash = decodeURI(el.hash ?? '');

    if (hash === '' || hash === '#') {
      return;
    }

    this.sendChannelPayload(
      EVENT('NAV_PRESS'),
      { nav: el.dataset.scrollspyNav, hash },
      e.srcElement,
    );
  }
}
