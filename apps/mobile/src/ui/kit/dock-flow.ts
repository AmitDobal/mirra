import { createContext, useContext } from "react";

/**
 * True inside the tab shell while the tab dock is visible (spec r5-revamp L-5). The dock is
 * a row of the tab layout, not a layer over it, so a tab screen's body ends where the dock
 * starts. `Screen` and `ScreenScroll` read this and stop adding their own dock clearance.
 */
export const DockFlowContext = createContext(false);

export const useDockInFlow = (): boolean => useContext(DockFlowContext);
