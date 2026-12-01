import { Alert, Platform } from "react-native";

export function notify(title, message) {
  if (Platform.OS === "web") {
    window.alert(message ? title + "\n\n" + message : title);
  } else {
    Alert.alert(title, message);
  }
}

export function confirmAction(title, message, onConfirm, confirmLabel = "Confirm") {
  if (Platform.OS === "web") {
    const prompt = message ? title + "\n\n" + message : title;
    if (window.confirm(prompt)) {
      Promise.resolve(onConfirm?.()).catch((e) => console.log("Action error:", e));
    }
  } else {
    Alert.alert(title, message, [
      { text: "Cancel", style: "cancel" },
      {
        text: confirmLabel,
        style: "destructive",
        onPress: () => {
          Promise.resolve(onConfirm?.()).catch((e) => console.log("Action error:", e));
        },
      },
    ]);
  }
}
