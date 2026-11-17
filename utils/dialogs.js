import { Alert, Platform } from "react-native";

// Same call shape as Alert.alert, but it also works in a browser
export function confirmAlert(title, message, buttons) {
  if (Platform.OS === "web") {
    const ok = window.confirm(message ? title + "\n\n" + message : title);
    if (ok && buttons) {
      const go = buttons.find((b) => b.text !== "Cancel" && b.onPress);
      if (go) go.onPress();
    }
    return;
  }
  Alert.alert(title, message, buttons);
}