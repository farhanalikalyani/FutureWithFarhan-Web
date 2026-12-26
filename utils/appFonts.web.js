// The same fonts for the website, cut down to Latin, Greek and maths characters
// (assets/fonts/web, about a third of the size). Text shows at once in a system
// font and changes over when the font arrives. The icon font leaves out the
// "-sharp" icons and the brand logos that the app does not use: to use one, make
// the file again from @expo/vector-icons (see docs/web-fonts.md).
import { FontDisplay } from "expo-font";

const text = (uri) => ({ uri, display: FontDisplay.SWAP });

export const APP_FONTS = {
  Inter_400Regular: text(require("../assets/fonts/web/Inter_400Regular.woff2")),
  Inter_500Medium: text(require("../assets/fonts/web/Inter_500Medium.woff2")),
  Inter_600SemiBold: text(require("../assets/fonts/web/Inter_600SemiBold.woff2")),
  Inter_700Bold: text(require("../assets/fonts/web/Inter_700Bold.woff2")),
  PlusJakartaSans_700Bold: text(require("../assets/fonts/web/PlusJakartaSans_700Bold.woff2")),
  PlusJakartaSans_800ExtraBold: text(require("../assets/fonts/web/PlusJakartaSans_800ExtraBold.woff2")),
  // The name @expo/vector-icons looks for, so it does not load its own larger file.
  ionicons: { uri: require("../assets/fonts/web/Ionicons.woff2"), display: FontDisplay.BLOCK },
};
