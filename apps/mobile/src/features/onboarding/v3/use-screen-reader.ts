import { useEffect, useState } from "react";
import { AccessibilityInfo } from "react-native";

/** VoiceOver / TalkBack on: auto screens show `Next`, give-backs wait for a tap (arch §4.4). */
export const useScreenReader = (): boolean => {
  const [on, setOn] = useState(false);
  useEffect(() => {
    let alive = true;
    AccessibilityInfo.isScreenReaderEnabled()
      .then((value) => {
        if (alive) setOn(value);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener("screenReaderChanged", (value) => {
      if (alive) setOn(value);
    });
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);
  return on;
};
