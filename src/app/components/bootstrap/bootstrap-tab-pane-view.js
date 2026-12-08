import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapTabPaneTraits } from 'traits/bootstrap/bootstrap-tab-pane-traits.js';
import { isNamedBy } from 'traits/utils/bootstrap-selector.js';

// One pane of a set of tabs: Bootstrap's `.tab-pane`, adopted where its region
// rendered it. It shows and hides when CHANNEL_BOOTSTRAP names it, by selector,
// as the tab that points at it does.
//
// props.el: the `.tab-pane` element.
export class BootstrapTabPaneView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapTabPaneTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', ['CHANNEL_ROUTE', true]];
    super(props);
  }

  addActionListeners() {
    const named = new ChannelPayloadFilter({
      target: (selector) => isNamedBy(this.props.el, selector),
    });

    return [
      ['CHANNEL_BOOTSTRAP_TAB_SHOW_EVENT', 'bsTabPane$Show', named],
      ['CHANNEL_BOOTSTRAP_TAB_HIDE_EVENT', 'bsTabPane$Hide', named],
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [];
  }

  onRendered() {
    this.bsTabPane$SetInitialAttributes();
  }
}
