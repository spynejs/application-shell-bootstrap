import { ChannelPayloadFilter, ViewStream } from 'spyne';
import { BootstrapTabListTraits } from 'traits/bootstrap/bootstrap-tab-list-traits.js';

// One list of tabs: Bootstrap's `.nav`, `.list-group` or `[role="tablist"]`
// whose items say `data-bs-toggle="tab"`, `"pill"` or `"list"`, adopted where
// its region rendered it.
//
// It keeps which of its tabs is the active one: the classes, `aria-selected`
// and `tabindex` on its own tabs. The panes are not its elements. It tells
// CHANNEL_BOOTSTRAP which pane to show and which to hide, and each pane does
// that for itself (bootstrap-tab-pane-view.js).
//
// props.el: the list's element. It has an id (bsRegion$AdoptComponents).
export class BootstrapTabListView extends ViewStream {
  constructor(props = {}) {
    props.traits = [BootstrapTabListTraits];
    props.channels = ['CHANNEL_BOOTSTRAP', ['CHANNEL_ROUTE', true]];
    super(props);
  }

  addActionListeners() {
    const fromItsTab = new ChannelPayloadFilter({
      srcElement: (tab) => this.props.el.contains(tab?.el ?? null),
    });
    const namesItsTab = new ChannelPayloadFilter({
      tab: (selector) =>
        BootstrapTabListTraits.bsTabList$TabNamed(this.props.el, selector) !==
        null,
    });

    return [
      ['CHANNEL_BOOTSTRAP_TAB_PRESS_EVENT', 'bsTabList$OnPress', fromItsTab],
      ['CHANNEL_BOOTSTRAP_TAB_STEP_EVENT', 'bsTabList$OnStep', fromItsTab],
      ['CHANNEL_BOOTSTRAP_TAB_CALL_EVENT', 'bsTabList$OnCall', namesItsTab],
      ['CHANNEL_ROUTE_CHANGE_EVENT', 'disposeViewStream'],
    ];
  }

  broadcastEvents() {
    return [
      ['[data-bs-toggle="tab"]', 'keydown'],
      ['[data-bs-toggle="pill"]', 'keydown'],
      ['[data-bs-toggle="list"]', 'keydown'],
    ].filter(([selector]) => this.props.el.querySelector(selector) !== null);
  }

  onRendered() {
    this.bsTabList$SetInitialAttributes();
  }
}
