import { SpyneTrait, ChannelPayloadFilter } from 'spyne';

export class ChannelBootstrapTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'channelBootstrap$';
    super(context, traitPrefix);
  }

  static channelBootstrap$OnRegistered() {
    // Each component acquires what it reads from the UI channel.
    this.channelBootstrapModal$Acquire();
    this.channelBootstrapDropdown$Acquire();
    this.channelBootstrapAlert$Acquire();
    this.channelBootstrapButton$Acquire();
    this.channelBootstrapCollapse$Acquire();
    this.channelBootstrapTab$Acquire();
    this.channelBootstrapToast$Acquire();
    this.channelBootstrapOffcanvas$Acquire();
    this.channelBootstrapTip$Acquire();
    this.channelBootstrapCarousel$Acquire();
    this.channelBootstrapScrollspy$Acquire();

    // Going to another page. The page's views dispose themselves on the same
    // event; what the channel held for them is let go here.
    const routeChangeFilter = new ChannelPayloadFilter({
      action: 'CHANNEL_ROUTE_CHANGE_EVENT',
    });

    this.getChannel('CHANNEL_ROUTE', routeChangeFilter).subscribe(
      this.channelBootstrap$OnRouteChange.bind(this),
    );
  }

  static channelBootstrap$OnRouteChange() {
    const action = 'CHANNEL_BOOTSTRAP_RESET_EVENT';

    this.props.modals = {};
    this.props.modalOpeners = {};
    this.props.dropdowns = {};
    this.props.collapsing = {};
    this.channelBootstrapToast$LetGo();
    this.props.offcanvases = {};
    this.props.offcanvasOpeners = {};
    this.props.tipTriggers = {};
    this.props.carousels = {};
    this.props.carouselSwipes = {};
    this.props.scrollspies = {};
    this.props.scrollHolders = {};
    this.sendChannelPayload(action, { reason: 'route' });
  }

  /**
   * The page behind stops scrolling for as long as anything holds it: an open
   * modal, an open offcanvas. Each holder says so under its own name, and the
   * page scrolls again when the last has let go. `bodyClass` is a class the
   * holder wants on the body for as long as it holds (`modal-open`).
   */
  static channelBootstrap$HoldScroll(holder, bodyClass = '') {
    this.props.scrollHolders[holder] = true;
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_SCROLL_LOCK_EVENT', {
      locked: true,
      bodyClass,
      bodyClassOn: true,
    });
  }

  static channelBootstrap$ReleaseScroll(holder, bodyClass = '') {
    delete this.props.scrollHolders[holder];
    this.sendChannelPayload('CHANNEL_BOOTSTRAP_SCROLL_LOCK_EVENT', {
      locked: Object.keys(this.props.scrollHolders).length > 0,
      bodyClass,
      bodyClassOn: false,
    });
  }
}
