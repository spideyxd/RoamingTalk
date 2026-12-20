// Learn more: https://docs.expo.dev/guides/customizing-metro/
const { getDefaultConfig } = require('expo/metro-config');

/** @type {import('expo/metro-config').MetroConfig} */
const config = getDefaultConfig(__dirname);

// The offline content snapshot ships as a prebuilt SQLite file (assets/content/content.db).
config.resolver.assetExts.push('db');

module.exports = config;
