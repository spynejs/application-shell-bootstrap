import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapCollapseTraits } from 'traits/bootstrap/bootstrap-collapse-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One collapse: Bootstrap's `.collapse` element, adopted where its region
// rendered it. An accordion's panel is one of these with a `data-bs-parent`.
//
// It answers a call with whether it is open and what its parent is, and then
// opens or shuts when CHANNEL_BOOTSTRAP says. Its height (or width, for
// `.collapse-horizontal`) is measured here, at the moment it moves.
//
// props.el: the `.collapse` element. It has an id (bsRegion$AdoptComponents).
export class BootstrapCollapseView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapCollapseTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', ['CHANNEL_ROUTE', true]];
    super(props);
  }

  addActionListeners() {
    const called = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });
    const own = new ChannelPayloadFilter({
      collapseId: (collapseId) => collapseId === this.props.el.id,
    });
    // Another collapse is opening and closes its siblings.
    const another = new ChannelPayloadFilter({
      collapseId: (collapseId) => collapseId !== this.props.el.id,
    });

    return [
      ['CHANNEL_BOOTSTRAP_COLLAPSE_CALL_EVENT', 'bsCollapse$OnCall', called],
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_SIBLINGS_EVENT',
        'bsCollapse$OnSiblingOpening',
        another,
      ],
      ['CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_EVENT', 'bsCollapse$Show', own],
      ['CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_EVENT', 'bsCollapse$Hide', own],
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {}
}
