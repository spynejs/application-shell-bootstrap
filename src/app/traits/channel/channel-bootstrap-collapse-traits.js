import { SpyneTrait, ChannelPayloadFilter } from 'spyne';
import { targetSelectorFrom } from 'traits/utils/bootstrap-options.js';
import { isEnabled } from 'traits/utils/bootstrap-selector.js';

export class ChannelBootstrapCollapseTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrapCollapse$';
    super(context, traitPrefix);
  }

  static channelBootstrapCollapse$Acquire() {
    // A press on anything that says `data-bs-toggle="collapse"`.
    const toggleFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_UI_CLICK_EVENT',
      bsToggle: 'collapse',
      srcElement: isEnabled,
    });

    this.getChannel('CHANNEL_UI', toggleFilter).subscribe(
      this.channelBootstrapCollapse$OnToggleClick.bind(this),
    );
  }

  // The trigger names what it opens and closes: one element or several.
  static channelBootstrapCollapse$OnToggleClick(e) {
    const href = e.srcElement.el.getAttribute('href');
    const target = targetSelectorFrom({ ...e.payload, href });

    this.channelBootstrapCollapse$Call(target, 'toggle');
  }

  static channelBootstrapCollapse$OnShowRequest(e) {
    this.channelBootstrapCollapse$Call(e.payload.target ?? '', 'show');
  }

  static channelBootstrapCollapse$OnHideRequest(e) {
    this.channelBootstrapCollapse$Call(e.payload.target ?? '', 'hide');
  }

  static channelBootstrapCollapse$OnToggleRequest(e) {
    this.channelBootstrapCollapse$Call(e.payload.target ?? '', 'toggle');
  }

  // Every collapse the selector names answers for itself.
  static channelBootstrapCollapse$Call(target, want) {
    if (target === '') {
      return;
    }

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_COLLAPSE_CALL_EVENT', {
      target,
      want,
    });
  }

  /**
   * A collapse that was called says what it is: whether it is open, and the
   * parent it closes its siblings in (`data-bs-parent`, an accordion). One
   * that is on its way open or shut is left to finish.
   */
  static channelBootstrapCollapse$OnReadyRequest(e) {
    const { collapseId, want, shown, parent = '' } = e.payload;
    const { collapsing } = this.props;
    const show = want === 'toggle' ? shown === false : want === 'show';

    if (collapsing[collapseId] === true || show === shown) {
      return;
    }

    collapsing[collapseId] = true;

    if (show === false) {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_EVENT', {
        collapseId,
      });
      return;
    }

    if (parent !== '') {
      this.sendChannelPayload('CHANNEL_BOOTSTRAP_COLLAPSE_SIBLINGS_EVENT', {
        collapseId,
        parent,
      });
    }

    this.sendChannelPayload('CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_EVENT', {
      collapseId,
      parent,
    });
  }

  // A collapse has finished opening or shutting: the time was its own
  // transition's.
  static channelBootstrapCollapse$OnSettledRequest(e) {
    const { collapseId, shown } = e.payload;
    const action = shown
      ? 'CHANNEL_BOOTSTRAP_COLLAPSE_SHOWN_EVENT'
      : 'CHANNEL_BOOTSTRAP_COLLAPSE_HIDDEN_EVENT';

    delete this.props.collapsing[collapseId];
    this.sendChannelPayload(action, { collapseId });
  }
}
