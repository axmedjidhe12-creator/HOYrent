// The launcher icon follows the phone's light or dark theme on Android.
//
// app.json holds the light icon (white, navy house). Expo has no setting for a dark one, so this
// adds the same resources again under the "night" qualifier: Android itself then picks the right one.
// iOS needs no plugin: see ios.icon in app.json.
/* global module */
const fs = require("fs");
const path = require("path");
const { AndroidConfig, withAndroidColorsNight, withDangerousMod } = require("expo/config-plugins");

module.exports = (config, { foregroundImage, backgroundColor }) => {
  config = withAndroidColorsNight(config, (mod) => {
    mod.modResults = AndroidConfig.Colors.assignColorValue(mod.modResults, {
      name: "iconBackground",
      value: backgroundColor,
    });
    return mod;
  });

  // One size is enough: "night" counts before the screen density, and Android scales the picture.
  // xxxhdpi of a 108dp layer is 432 x 432 pixels.
  return withDangerousMod(config, [
    "android",
    async (mod) => {
      const { projectRoot, platformProjectRoot } = mod.modRequest;
      const folder = path.join(platformProjectRoot, "app/src/main/res/mipmap-night-xxxhdpi");
      await fs.promises.mkdir(folder, { recursive: true });
      await fs.promises.copyFile(
        path.resolve(projectRoot, foregroundImage),
        path.join(folder, "ic_launcher_foreground.png")
      );
      return mod;
    },
  ]);
};
