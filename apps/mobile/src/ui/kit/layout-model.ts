/**
 * Pure safe-area math for `Screen` (spec r5-revamp §3). No React Native imports.
 * Rule: content, sticky CTA zone and tab dock never share pixels. The scroll body ends
 * where the footer starts; the footer ends where the dock or the home indicator starts.
 */

export type Insets = { readonly top: number; readonly bottom: number };

export type ScreenLayoutInput = {
  readonly insets: Insets;
  /** A fixed header is rendered above the scroll body. */
  readonly hasHeader: boolean;
  /** A sticky CTA zone is rendered below the scroll body. */
  readonly hasFooter: boolean;
  /** The floating tab dock is visible on this screen. */
  readonly dock: boolean;
  /**
   * The dock is a row of the tab layout under this screen (see `dockZone`), so the screen
   * itself needs no dock clearance and no home-indicator padding. Default false.
   */
  readonly dockInFlow?: boolean;
};

export type ScreenLayout = {
  /** Top padding of the header (or of the body when there is no header). */
  readonly topPad: number;
  /** Top padding inside the scroll body. */
  readonly bodyTop: number;
  /** Bottom padding inside the scroll body. */
  readonly bodyBottom: number;
  /** Bottom padding of the sticky CTA zone. */
  readonly footerBottom: number;
};

const MARGIN = 20;
const FOOTER_MIN = 16;
const DOCK_CLEARANCE = 96;
const BODY_END = 24;
const DOCK_HEIGHT = 64;
const DOCK_GAP_TOP = 12;
const DOCK_GAP_BOTTOM = 20;

const safe = (n: number): number => (Number.isFinite(n) && n > 0 ? n : 0);

export const screenLayout = ({
  insets,
  hasHeader,
  hasFooter,
  dock,
  dockInFlow = false,
}: ScreenLayoutInput): ScreenLayout => {
  const top = safe(insets.top);
  const bottom = safe(insets.bottom);
  if (dock && dockInFlow) {
    // The dock row below owns the bottom edge: the body and the footer only need air.
    return {
      topPad: top,
      bodyTop: hasHeader ? 0 : MARGIN,
      bodyBottom: BODY_END,
      footerBottom: hasFooter ? DOCK_GAP_TOP : 0,
    };
  }
  const dockPad = dock ? DOCK_CLEARANCE + bottom : 0;
  // Footer present: the body only needs breathing room; the footer owns the bottom edge.
  const bodyBottom = hasFooter ? BODY_END : dock ? dockPad : Math.max(bottom, FOOTER_MIN) + BODY_END;
  const footerBottom = hasFooter ? (dock ? dockPad : Math.max(bottom, FOOTER_MIN)) : 0;
  return {
    topPad: top,
    bodyTop: hasHeader ? 0 : MARGIN,
    bodyBottom,
    footerBottom,
  };
};

export type DockZone = {
  /** Height of the dock row in the tab layout. */
  readonly height: number;
  /** Space under the dock pill (home indicator or the minimum gap). */
  readonly padBottom: number;
  /** Space above the dock pill. */
  readonly padTop: number;
};

/**
 * The tab dock's own row (spec r5-revamp L-5). Tab content sits above this row in normal
 * flow, so content and dock can never share pixels at any scroll position.
 */
export const dockZone = (insets: Insets): DockZone => {
  const padBottom = Math.max(safe(insets.bottom), DOCK_GAP_BOTTOM);
  return { height: DOCK_GAP_TOP + DOCK_HEIGHT + padBottom, padBottom, padTop: DOCK_GAP_TOP };
};

/** Smallest side that still meets the 44 pt tap target; grows a too-small control with hitSlop. */
export const hitSlopFor = (size: number, min = 44): number => {
  if (!Number.isFinite(size) || size <= 0) return 0;
  return size >= min ? 0 : Math.ceil((min - size) / 2);
};
