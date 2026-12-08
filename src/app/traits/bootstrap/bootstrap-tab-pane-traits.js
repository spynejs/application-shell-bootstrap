import { SpyneTrait } from 'spyne';
import { transitionMsOf } from 'traits/utils/bootstrap-transition.js';

export class BootstrapTabPaneTraits extends SpyneTrait {
  constructor(context) {
    let traitPrefix = 'bsTabPane$';
    super(context, traitPrefix);
  }

  // How long the pane's fade takes: nothing, where it has no `.fade`.
  static bsTabPane$FadeMs(el) {
    return el.classList.contains('fade') ? transitionMsOf(el) : 0;
  }

  // Bootstrap gives a pane the role its markup did not.
  static bsTabPane$SetInitialAttributes(props = this.props) {
    if (props.el.hasAttribute('role') === false) {
      props.el.setAttribute('role', 'tabpanel');
    }
  }

  // The pane takes its place at once and fades in when the old one has gone.
  static bsTabPane$Show() {
    const { el } = this.props;

    el.classList.add('active');
    this.setTimeout(
      () => el.classList.toggle('show', el.classList.contains('active')),
      BootstrapTabPaneTraits.bsTabPane$FadeMs(el),
    );
  }

  static bsTabPane$Hide() {
    const { el } = this.props;

    el.classList.remove('active');
    this.setTimeout(
      () => el.classList.toggle('show', el.classList.contains('active')),
      BootstrapTabPaneTraits.bsTabPane$FadeMs(el),
    );
  }
}
