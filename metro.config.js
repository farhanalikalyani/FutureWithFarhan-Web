const { getDefaultConfig } = require("expo/metro-config");

const config = getDefaultConfig(__dirname);
// The website's fonts (assets/fonts/web).
config.resolver.assetExts.push("woff2");

module.exports = config;
