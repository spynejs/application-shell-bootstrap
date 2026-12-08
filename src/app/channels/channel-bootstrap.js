import { Channel } from 'spyne';
import { ChannelBootstrapTraits } from 'traits/channel/channel-bootstrap-traits.js';
import { ChannelBootstrapModalTraits } from 'traits/channel/channel-bootstrap-modal-traits.js';
import { ChannelBootstrapDropdownTraits } from 'traits/channel/channel-bootstrap-dropdown-traits.js';
import { ChannelBootstrapAlertTraits } from 'traits/channel/channel-bootstrap-alert-traits.js';
import { ChannelBootstrapButtonTraits } from 'traits/channel/channel-bootstrap-button-traits.js';
import { ChannelBootstrapCollapseTraits } from 'traits/channel/channel-bootstrap-collapse-traits.js';
import { ChannelBootstrapTabTraits } from 'traits/channel/channel-bootstrap-tab-traits.js';
import { ChannelBootstrapToastTraits } from 'traits/channel/channel-bootstrap-toast-traits.js';
import { ChannelBootstrapOffcanvasTraits } from 'traits/channel/channel-bootstrap-offcanvas-traits.js';
import { ChannelBootstrapTipTraits } from 'traits/channel/channel-bootstrap-tip-traits.js';
import { ChannelBootstrapCarouselTraits } from 'traits/channel/channel-bootstrap-carousel-traits.js';
import { ChannelBootstrapScrollspyTraits } from 'traits/channel/channel-bootstrap-scrollspy-traits.js';

// Bootstrap's behaviour, as a channel. No Bootstrap JavaScript runs in this
// app: what its scripts did is said here, in Bootstrap's own words, and done by
// the views that listen.
//
// A `data-bs-*` attribute is not a trigger here. It is a value: a view
// broadcasts its element's event, the element's dataset rides the payload, and
// this channel reads `bsToggle`, `bsTarget`, `bsDismiss`, `bsBackdrop` and the
// rest from it to decide what is being asked. The same values sent by a view
// with no attribute at all (sendInfoToChannel with a REQUEST below) are taken
// the same way.
//
// THE MODAL
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_MODAL_SHOW_REQUEST   { target, backdrop, keyboard, focus }
//                                          target: the modal's selector, as
//                                          `data-bs-target` gives it. The rest
//                                          are optional and are Bootstrap's own
//                                          options; given, they win over the
//                                          modal's attributes.
//   CHANNEL_BOOTSTRAP_MODAL_HIDE_REQUEST   { target }
//
//   in, from the modal's own view:
//   CHANNEL_BOOTSTRAP_MODAL_READY_REQUEST  { modalId, target, backdrop,
//                                          keyboard, focus, animated, fadeMs,
//                                          dialogMs, ... }
//                                          The modal that was called answers
//                                          with its options (its own
//                                          `data-bs-*`) and how long its
//                                          transitions take.
//
//   out, in the order a modal lives:
//   CHANNEL_BOOTSTRAP_MODAL_CALL_EVENT       { target, toggle, trigger, ... }
//                                            a modal is called for, by selector
//   CHANNEL_BOOTSTRAP_MODAL_SHOW_EVENT       show.bs.modal: { modalId, target,
//                                            trigger, backdrop, keyboard, focus }
//   CHANNEL_BOOTSTRAP_MODAL_REVEAL_EVENT     its backdrop is in: the modal
//                                            comes in now. { modalId }
//   CHANNEL_BOOTSTRAP_MODAL_SHOWN_EVENT      shown.bs.modal: { modalId, target,
//                                            trigger, focus }
//   CHANNEL_BOOTSTRAP_MODAL_STATIC_EVENT     hidePrevented.bs.modal: a press
//                                            outside, or Escape, that this
//                                            modal does not close on.
//   CHANNEL_BOOTSTRAP_MODAL_HIDE_EVENT       hide.bs.modal: { modalId, target }
//   CHANNEL_BOOTSTRAP_MODAL_CONCEALED_EVENT  the modal is out: its backdrop
//                                            goes now. { modalId }
//   CHANNEL_BOOTSTRAP_MODAL_HIDDEN_EVENT     hidden.bs.modal: { modalId, target,
//                                            trigger }. Its srcElement is the
//                                            element that opened the modal, so
//                                            the view that owns that element can
//                                            give it the focus back.
//
// `trigger` is the dataset of the element that called for the modal: every
// `data-bs-*` on a button rides to whatever listens for the modal it opens
// (Bootstrap's `event.relatedTarget`).
//
// THE DROPDOWN
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_REQUEST   { target, autoClose, offset,
//                                             display, reference }
//                                             target: a selector for the
//                                             dropdown or its toggle. The rest
//                                             are optional: Bootstrap's own
//                                             options.
//   CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_REQUEST   { target }
//
//   in, from an open dropdown's own view:
//   CHANNEL_BOOTSTRAP_DROPDOWN_PRESS_REQUEST  { dropdownId, bsAutoClose,
//                                             onToggle, inMenu, inField, isTab }
//                                             a press in the window, or a Tab:
//                                             where it landed, and the toggle's
//                                             `data-bs-auto-close` as it is now
//
//   out:
//   CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_EVENT     show.bs.dropdown: { dropdownId,
//                                             autoClose, offset, display,
//                                             reference }
//   CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_EVENT     hide.bs.dropdown: { dropdownId,
//                                             focusToggle }
//   CHANNEL_BOOTSTRAP_DROPDOWN_STEP_EVENT     an arrow key: { dropdownId,
//                                             step: 1 | -1 }
//
// Where the menu goes is not said here: the dropdown asks
// CHANNEL_BOOTSTRAP_PLACEMENT.
//
// THE ALERT
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_ALERT_CLOSE_REQUEST    { target }  the alert's selector
//   in, from an alert's own view:
//   CHANNEL_BOOTSTRAP_ALERT_CLOSED_REQUEST   { alertId }
//
//   out:
//   CHANNEL_BOOTSTRAP_ALERT_CLOSE_EVENT      close.bs.alert, by name: { target }
//   CHANNEL_BOOTSTRAP_ALERT_DISMISS_EVENT    close.bs.alert, by place: a press
//                                            on a `data-bs-dismiss="alert"`
//                                            that names no alert. Its
//                                            srcElement is what was pressed;
//                                            the alert it is in goes.
//   CHANNEL_BOOTSTRAP_ALERT_CLOSED_EVENT     closed.bs.alert: { alertId }
//
// THE BUTTON THAT STAYS PRESSED (`data-bs-toggle="button"`)
//
//   in:   CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_REQUEST  { target }
//   out:  CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_EVENT    { target } or, from a press,
//                                                  the button as srcElement
//
// THE COLLAPSE (and the accordion, which is collapses with a `data-bs-parent`)
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_REQUEST    { target }  a selector: one
//   CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_REQUEST    { target }  collapse or several
//   CHANNEL_BOOTSTRAP_COLLAPSE_TOGGLE_REQUEST  { target }
//   in, from a collapse's own view:
//   CHANNEL_BOOTSTRAP_COLLAPSE_READY_REQUEST   { collapseId, want, shown, parent }
//   CHANNEL_BOOTSTRAP_COLLAPSE_SETTLED_REQUEST { collapseId, shown }
//
//   out:
//   CHANNEL_BOOTSTRAP_COLLAPSE_CALL_EVENT      { target, want }
//   CHANNEL_BOOTSTRAP_COLLAPSE_SIBLINGS_EVENT  { collapseId, parent } one is
//                                              opening in a parent: the others
//                                              that are open in it ask to shut
//   CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_EVENT      show.bs.collapse   { collapseId }
//   CHANNEL_BOOTSTRAP_COLLAPSE_SHOWN_EVENT     shown.bs.collapse  { collapseId }
//   CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_EVENT      hide.bs.collapse   { collapseId }
//   CHANNEL_BOOTSTRAP_COLLAPSE_HIDDEN_EVENT    hidden.bs.collapse { collapseId }
//
// THE TABS (`data-bs-toggle="tab"`, `"pill"`, `"list"`)
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_TAB_SHOW_REQUEST    { target }  a selector for the tab
//   in, from a list of tabs' own view:
//   CHANNEL_BOOTSTRAP_TAB_CHANGE_REQUEST  { listId, show, hide }  the panes'
//                                         selectors
//
//   out:
//   CHANNEL_BOOTSTRAP_TAB_PRESS_EVENT     a tab was pressed: it is the srcElement
//   CHANNEL_BOOTSTRAP_TAB_STEP_EVENT      { key } an arrow key, Home or End on
//                                         a tab: it is the srcElement
//   CHANNEL_BOOTSTRAP_TAB_CALL_EVENT      { tab } a tab is asked for by selector
//   CHANNEL_BOOTSTRAP_TAB_HIDE_EVENT      hide.bs.tab: { listId, target, related }
//   CHANNEL_BOOTSTRAP_TAB_SHOW_EVENT      show.bs.tab: { listId, target, related }
//                                         target and related are panes' selectors
//
// THE TOAST
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_TOAST_SHOW_REQUEST   { target, autohide, delay, animation }
//   CHANNEL_BOOTSTRAP_TOAST_HIDE_REQUEST   { target }
//   in, from a toast's own view:
//   CHANNEL_BOOTSTRAP_TOAST_READY_REQUEST  { toastId, autohide, delay,
//                                          animation, fadeMs }
//   CHANNEL_BOOTSTRAP_TOAST_LEAVE_REQUEST  { toastId }
//
//   out:
//   CHANNEL_BOOTSTRAP_TOAST_CALL_EVENT     { target, ... }
//   CHANNEL_BOOTSTRAP_TOAST_SHOW_EVENT     show.bs.toast   { toastId, ... }
//   CHANNEL_BOOTSTRAP_TOAST_SHOWN_EVENT    shown.bs.toast  { toastId }
//   CHANNEL_BOOTSTRAP_TOAST_HIDE_EVENT     hide.bs.toast   { toastId }
//   CHANNEL_BOOTSTRAP_TOAST_HIDDEN_EVENT   hidden.bs.toast { toastId }
//   CHANNEL_BOOTSTRAP_TOAST_RECALL_EVENT   { target } asked to go, by selector
//   CHANNEL_BOOTSTRAP_TOAST_DISMISS_EVENT  a press on `data-bs-dismiss="toast"`:
//                                          it is the srcElement
//
// THE OFFCANVAS
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_REQUEST   { target, backdrop, keyboard,
//                                              scroll }
//   CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_REQUEST   { target } or { offcanvasId }
//   in, from an offcanvas's own view:
//   CHANNEL_BOOTSTRAP_OFFCANVAS_READY_REQUEST  { offcanvasId, target, backdrop,
//                                              keyboard, scroll, slideMs }
//
//   out:
//   CHANNEL_BOOTSTRAP_OFFCANVAS_CALL_EVENT     { target, toggle, trigger, ... }
//   CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_EVENT     show.bs.offcanvas
//   CHANNEL_BOOTSTRAP_OFFCANVAS_SHOWN_EVENT    shown.bs.offcanvas: { offcanvasId,
//                                              keepsFocus }
//   CHANNEL_BOOTSTRAP_OFFCANVAS_STATIC_EVENT   hidePrevented.bs.offcanvas
//   CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_EVENT     hide.bs.offcanvas
//   CHANNEL_BOOTSTRAP_OFFCANVAS_HIDDEN_EVENT   hidden.bs.offcanvas. Its
//                                              srcElement is what opened it.
//
// THE TOOLTIP AND THE POPOVER (`kind`: 'tooltip' | 'popover')
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_TIP_SHOW_REQUEST   { target, ... } the element it belongs
//                                        to, by selector; or, with no element
//                                        of Bootstrap's at all, { owner,
//                                        reference, kind, title, content, ... }:
//                                        a name of the asker's own and the
//                                        rectangle the tip stands beside.
//                                        Options: kind, title, content, html,
//                                        placement, offset, customClass,
//                                        animation.
//   CHANNEL_BOOTSTRAP_TIP_HIDE_REQUEST   { target } or { owner }
//   in, from the view of the element it belongs to:
//   CHANNEL_BOOTSTRAP_TIP_READY_REQUEST  { triggerId, reference, kind, title,
//                                        content, html, placement, offset,
//                                        customClass, animation }
//   CHANNEL_BOOTSTRAP_TIP_MOVED_REQUEST  { triggerId, reference }
//   in, from the tip's own view:
//   CHANNEL_BOOTSTRAP_TIP_PLACED_REQUEST { tipId, triggerId, fadeMs }
//
//   out:
//   CHANNEL_BOOTSTRAP_TIP_CALL_EVENT       { target, ... } the element is
//                                          called on, by selector
//   CHANNEL_BOOTSTRAP_TIP_SHOW_EVENT       show.bs.tooltip / show.bs.popover:
//                                          { tipId, triggerId, kind, title,
//                                          content, html, placement, offset,
//                                          fallbackPlacements, customClass,
//                                          animation, reference }
//   CHANNEL_BOOTSTRAP_TIP_SHOWN_EVENT      shown: { tipId, triggerId }
//   CHANNEL_BOOTSTRAP_TIP_REFERENCE_EVENT  { tipId, reference } what it stands
//                                          beside has moved
//   CHANNEL_BOOTSTRAP_TIP_HIDE_EVENT       hide: { tipId, triggerId }
//   CHANNEL_BOOTSTRAP_TIP_HIDDEN_EVENT     hidden: { tipId, triggerId }
//
// Where a tip goes is not said here: it asks CHANNEL_BOOTSTRAP_PLACEMENT.
//
// THE CAROUSEL
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_CAROUSEL_NEXT_REQUEST   { target }  the carousel's selector
//   CHANNEL_BOOTSTRAP_CAROUSEL_PREV_REQUEST   { target }
//   CHANNEL_BOOTSTRAP_CAROUSEL_TO_REQUEST     { target, index }
//   CHANNEL_BOOTSTRAP_CAROUSEL_PAUSE_REQUEST  { target }
//   CHANNEL_BOOTSTRAP_CAROUSEL_CYCLE_REQUEST  { target }
//                                             Each may bring Bootstrap's own
//                                             options (ride, interval, pause,
//                                             wrap, keyboard, touch); given,
//                                             they win over the attributes.
//   in, from a carousel's own view:
//   CHANNEL_BOOTSTRAP_CAROUSEL_READY_REQUEST  { carouselId, want, index,
//                                             direction, interacted, ride,
//                                             interval, pause, wrap, keyboard,
//                                             touch, count, active, intervals,
//                                             animated, slideMs, visible, rtl }
//                                             The carousel that was called
//                                             says what it is at this moment.
//
//   out:
//   CHANNEL_BOOTSTRAP_CAROUSEL_CALL_EVENT     { target, want, ... } a carousel
//                                             is called for, by selector
//   CHANNEL_BOOTSTRAP_CAROUSEL_TICK_EVENT     { carouselId } the time between
//                                             slides is up: it says whether it
//                                             can be seen
//   CHANNEL_BOOTSTRAP_CAROUSEL_SLIDE_EVENT    slide.bs.carousel: { carouselId,
//                                             from, to, order, direction }
//   CHANNEL_BOOTSTRAP_CAROUSEL_SLID_EVENT     slid.bs.carousel: the same
//
// THE SCROLLSPY (`data-bs-spy="scroll"`)
//
//   in, from any view:
//   CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_REQUEST  { target }  the spied
//                                                element's selector: it begins
//                                                again (Bootstrap's refresh)
//   CHANNEL_BOOTSTRAP_SCROLLSPY_GOTO_REQUEST     { target, hash }  it goes to
//                                                one of its sections
//   in, from a spied element's own view:
//   CHANNEL_BOOTSTRAP_SCROLLSPY_READY_REQUEST    { spyId, target, rootMargin,
//                                                offset, threshold,
//                                                smoothScroll }  target: its
//                                                nav's selector
//   CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_REQUEST  { spyId, target, scrollTop,
//                                                viewHeight, scrollHeight,
//                                                sections: [{ id, top, height,
//                                                offsetTop }] }
//   in, from the region that has the nav:
//   CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_REQUEST    { spyId, target, hashes }
//
//   out:
//   CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_CALL_EVENT   { spyId, target } which
//                                                  sections do this nav's
//                                                  links point at
//   CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_CALL_EVENT { spyId } measure now
//   CHANNEL_BOOTSTRAP_SCROLLSPY_ACTIVATE_EVENT     activate.bs.scrollspy:
//                                                  { spyId, target, active,
//                                                  previous }  active is the
//                                                  section's hash
//   CHANNEL_BOOTSTRAP_SCROLLSPY_CLEAR_EVENT        { spyId, target, cleared }
//                                                  a section has left: its
//                                                  link alone is cleared
//   CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_EVENT      { target }
//   CHANNEL_BOOTSTRAP_SCROLLSPY_GOTO_EVENT         { target, hash }
//   CHANNEL_BOOTSTRAP_SCROLLSPY_NAV_PRESS_EVENT    { nav, hash } a link of a
//                                                  followed nav was pressed:
//                                                  it is the srcElement
//
// Which section is the current one is worked out in
// traits/utils/bootstrap-scrollspy.js, from numbers the spied element measures.
//
// WHAT A MODAL AND AN OFFCANVAS STAND ON
//
//   CHANNEL_BOOTSTRAP_BACKDROP_SHOW_EVENT  { owner, kind, animated }
//   CHANNEL_BOOTSTRAP_BACKDROP_HIDE_EVENT  { owner }
//   CHANNEL_BOOTSTRAP_SCROLL_LOCK_EVENT    { locked, bodyClass, bodyClassOn }
//                                          locked for as long as anything
//                                          holds the page; the class is its
//                                          holder's own
//   CHANNEL_BOOTSTRAP_RESET_EVENT          { reason: 'route' } the page changed:
//                                          whatever is open is gone with it.
//
// It keeps the modals that are open, each with its options and the step it is
// at, and it owns the time between the steps. It does not replay: its actions
// are moments.
export class ChannelBootstrap extends Channel {
  constructor(name, props = {}) {
    name = 'CHANNEL_BOOTSTRAP';
    props.traits = [
      ChannelBootstrapTraits,
      ChannelBootstrapModalTraits,
      ChannelBootstrapDropdownTraits,
      ChannelBootstrapAlertTraits,
      ChannelBootstrapButtonTraits,
      ChannelBootstrapCollapseTraits,
      ChannelBootstrapTabTraits,
      ChannelBootstrapToastTraits,
      ChannelBootstrapOffcanvasTraits,
      ChannelBootstrapTipTraits,
      ChannelBootstrapCarouselTraits,
      ChannelBootstrapScrollspyTraits,
    ];
    super(name, props);
    // The modals that are open or on their way in or out, by their element's id.
    this.props.modals = {};
    // The element that called for a modal, by the selector it called with, kept
    // from the call until the modal answers.
    this.props.modalOpeners = {};
    this.props.modalSeq = 0;
    // The dropdowns that are open, by their element's id, each with the
    // options it was opened with.
    this.props.dropdowns = {};
    // The collapses that are on their way open or shut, by id.
    this.props.collapsing = {};
    // The toasts that are shown, by id, each with its options and whether the
    // pointer or the focus is on it.
    this.props.toasts = {};
    // The offcanvases that are open or sliding, by id, and what called each.
    this.props.offcanvases = {};
    this.props.offcanvasOpeners = {};
    this.props.offcanvasSeq = 0;
    // What each tooltip or popover belongs to, by that element's id: which of
    // its triggers are on, whether its tip is shown, and the tip's id.
    this.props.tipTriggers = {};
    this.props.tipSeq = 0;
    // The carousels that have said what they are, by id: where each is in a
    // slide, and what is counting down for it.
    this.props.carousels = {};
    // Where a touch on a carousel began, by the carousel's id, until it ends.
    this.props.carouselSwipes = {};
    // The spied elements, by id, each with its options, the sections its nav's
    // links point at, and what was last said of each.
    this.props.scrollspies = {};
    // What holds the page behind from scrolling, by the holder's own name.
    this.props.scrollHolders = {};
  }

  onRegistered() {
    this.channelBootstrap$OnRegistered();
  }

  addRegisteredActions() {
    return [
      [
        'CHANNEL_BOOTSTRAP_MODAL_SHOW_REQUEST',
        'channelBootstrapModal$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_MODAL_HIDE_REQUEST',
        'channelBootstrapModal$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_MODAL_READY_REQUEST',
        'channelBootstrapModal$OnReadyRequest',
      ],
      'CHANNEL_BOOTSTRAP_MODAL_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_REVEAL_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_SHOWN_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_STATIC_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_CONCEALED_EVENT',
      'CHANNEL_BOOTSTRAP_MODAL_HIDDEN_EVENT',
      [
        'CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_REQUEST',
        'channelBootstrapDropdown$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_REQUEST',
        'channelBootstrapDropdown$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_DROPDOWN_PRESS_REQUEST',
        'channelBootstrapDropdown$OnPressRequest',
      ],
      'CHANNEL_BOOTSTRAP_DROPDOWN_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_DROPDOWN_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_DROPDOWN_STEP_EVENT',
      [
        'CHANNEL_BOOTSTRAP_ALERT_CLOSE_REQUEST',
        'channelBootstrapAlert$OnCloseRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_ALERT_CLOSED_REQUEST',
        'channelBootstrapAlert$OnClosedRequest',
      ],
      'CHANNEL_BOOTSTRAP_ALERT_CLOSE_EVENT',
      'CHANNEL_BOOTSTRAP_ALERT_DISMISS_EVENT',
      'CHANNEL_BOOTSTRAP_ALERT_CLOSED_EVENT',
      [
        'CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_REQUEST',
        'channelBootstrapButton$OnToggleRequest',
      ],
      'CHANNEL_BOOTSTRAP_BUTTON_TOGGLE_EVENT',
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_REQUEST',
        'channelBootstrapCollapse$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_REQUEST',
        'channelBootstrapCollapse$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_TOGGLE_REQUEST',
        'channelBootstrapCollapse$OnToggleRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_READY_REQUEST',
        'channelBootstrapCollapse$OnReadyRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_COLLAPSE_SETTLED_REQUEST',
        'channelBootstrapCollapse$OnSettledRequest',
      ],
      'CHANNEL_BOOTSTRAP_COLLAPSE_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_COLLAPSE_SIBLINGS_EVENT',
      'CHANNEL_BOOTSTRAP_COLLAPSE_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_COLLAPSE_SHOWN_EVENT',
      'CHANNEL_BOOTSTRAP_COLLAPSE_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_COLLAPSE_HIDDEN_EVENT',
      [
        'CHANNEL_BOOTSTRAP_TAB_SHOW_REQUEST',
        'channelBootstrapTab$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TAB_CHANGE_REQUEST',
        'channelBootstrapTab$OnChangeRequest',
      ],
      'CHANNEL_BOOTSTRAP_TAB_PRESS_EVENT',
      'CHANNEL_BOOTSTRAP_TAB_STEP_EVENT',
      'CHANNEL_BOOTSTRAP_TAB_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_TAB_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_TAB_SHOW_EVENT',
      [
        'CHANNEL_BOOTSTRAP_TOAST_SHOW_REQUEST',
        'channelBootstrapToast$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TOAST_HIDE_REQUEST',
        'channelBootstrapToast$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TOAST_READY_REQUEST',
        'channelBootstrapToast$OnReadyRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TOAST_LEAVE_REQUEST',
        'channelBootstrapToast$OnLeaveRequest',
      ],
      'CHANNEL_BOOTSTRAP_TOAST_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_SHOWN_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_HIDDEN_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_RECALL_EVENT',
      'CHANNEL_BOOTSTRAP_TOAST_DISMISS_EVENT',
      [
        'CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_REQUEST',
        'channelBootstrapOffcanvas$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_REQUEST',
        'channelBootstrapOffcanvas$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_OFFCANVAS_READY_REQUEST',
        'channelBootstrapOffcanvas$OnReadyRequest',
      ],
      'CHANNEL_BOOTSTRAP_OFFCANVAS_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_OFFCANVAS_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_OFFCANVAS_SHOWN_EVENT',
      'CHANNEL_BOOTSTRAP_OFFCANVAS_STATIC_EVENT',
      'CHANNEL_BOOTSTRAP_OFFCANVAS_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_OFFCANVAS_HIDDEN_EVENT',
      [
        'CHANNEL_BOOTSTRAP_TIP_SHOW_REQUEST',
        'channelBootstrapTip$OnShowRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TIP_HIDE_REQUEST',
        'channelBootstrapTip$OnHideRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TIP_READY_REQUEST',
        'channelBootstrapTip$OnReadyRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TIP_PLACED_REQUEST',
        'channelBootstrapTip$OnPlacedRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_TIP_MOVED_REQUEST',
        'channelBootstrapTip$OnMovedRequest',
      ],
      'CHANNEL_BOOTSTRAP_TIP_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_TIP_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_TIP_SHOWN_EVENT',
      'CHANNEL_BOOTSTRAP_TIP_REFERENCE_EVENT',
      'CHANNEL_BOOTSTRAP_TIP_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_TIP_HIDDEN_EVENT',
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_NEXT_REQUEST',
        'channelBootstrapCarousel$OnNextRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_PREV_REQUEST',
        'channelBootstrapCarousel$OnPrevRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_TO_REQUEST',
        'channelBootstrapCarousel$OnToRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_PAUSE_REQUEST',
        'channelBootstrapCarousel$OnPauseRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_CYCLE_REQUEST',
        'channelBootstrapCarousel$OnCycleRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_CAROUSEL_READY_REQUEST',
        'channelBootstrapCarousel$OnReadyRequest',
      ],
      'CHANNEL_BOOTSTRAP_CAROUSEL_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_CAROUSEL_TICK_EVENT',
      'CHANNEL_BOOTSTRAP_CAROUSEL_SLIDE_EVENT',
      'CHANNEL_BOOTSTRAP_CAROUSEL_SLID_EVENT',
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_READY_REQUEST',
        'channelBootstrapScrollspy$OnReadyRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_REQUEST',
        'channelBootstrapScrollspy$OnLinksRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_REQUEST',
        'channelBootstrapScrollspy$OnMeasureRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_REQUEST',
        'channelBootstrapScrollspy$OnRefreshRequest',
      ],
      [
        'CHANNEL_BOOTSTRAP_SCROLLSPY_GOTO_REQUEST',
        'channelBootstrapScrollspy$OnGotoRequest',
      ],
      'CHANNEL_BOOTSTRAP_SCROLLSPY_LINKS_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_MEASURE_CALL_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_ACTIVATE_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_CLEAR_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_REFRESH_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_GOTO_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLLSPY_NAV_PRESS_EVENT',
      'CHANNEL_BOOTSTRAP_BACKDROP_SHOW_EVENT',
      'CHANNEL_BOOTSTRAP_BACKDROP_HIDE_EVENT',
      'CHANNEL_BOOTSTRAP_SCROLL_LOCK_EVENT',
      'CHANNEL_BOOTSTRAP_RESET_EVENT',
    ];
  }
}
