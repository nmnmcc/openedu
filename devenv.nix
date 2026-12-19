{
  pkgs,
  lib,
  config,
  inputs,
  ...
}:

let
  playwrightBrowsers = pkgs.playwright-driver.selectBrowsers {
    withChromium = true;
    withChromiumHeadlessShell = true;
    withFirefox = false;
    withWebkit = false;
    withFfmpeg = false;
  };
in
{
  languages = {
    javascript = {
      enable = true;
      package = pkgs.nodejs_26;
      pnpm = {
        enable = true;
        install.enable = true;
      };
    };
  };

  packages = [
    pkgs.git
    pkgs.nixfmt
    pkgs.playwright-test
  ];

  env = {
    PLAYWRIGHT_BROWSERS_PATH = "${playwrightBrowsers}";
    PLAYWRIGHT_SKIP_BROWSER_DOWNLOAD = "1";
    PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS = "true";
    PLAYWRIGHT_NODEJS_PATH = "${pkgs.nodejs_26}/bin/node";
    NODE_PATH = "${pkgs.playwright-test}/lib/node_modules";
  };
}
