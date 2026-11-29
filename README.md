# QR Code Generator for Dupin

Generate a local QR code from Dupin with `qr <type> <content>`. Typing `qr` shows help. QR data and images stay on the device; the extension makes no network requests and declares no network capability. It stores a TIFF for Dupin's preview and a PNG for clipboard copying.

## Install

```sh
dupin ext install github:tanahiro2010/dupin-qr-plugin
```

## Commands

```text
qr text Wi-Fiのパスワードは受付に聞いてください
qr url https://example.com
qr wifi --ssid "Cafe WiFi" --password "secret" --security WPA
qr wifi --ssid Guest --security nopass
qr wifi --ssid "Hidden network" --password "secret" --security WPA --hidden
```

Wi-Fi options are `--ssid` (required), `--password`, `--security WPA|WEP|nopass` (defaults to `WPA`) and `--hidden`. WPA/WEP requires a password; `nopass` forbids one. Put values with spaces in single or double quotes. Backslash escapes the next character outside single quotes. Wi-Fi payload escaping covers `\\`, `;`, `,`, `:` and `"`.

The result displays the QR image and its payload. Enter copies the QR image. Choose **Copy payload** to copy the URL, text or Wi-Fi string. Image copying needs the extension's `clipboard:write` permission; image display needs `storage`.

## Build and check

```sh
npm ci
npm run build
dupin ext check .
dupin ext test .
```

The release workflow rebuilds and bundles `dist/main.js`, checks TypeScript, and publishes an installable `.tgz` asset whenever a `v*` tag is pushed. Runtime dependencies are [`nayuki-qr-code-generator`](https://github.com/nayuki/QR-Code-generator) 1.8.0 and [`fflate`](https://github.com/101arrowz/fflate) 0.8.3, both MIT licensed. UTF-8 payloads use ECI assignment 26 so scanners know how to decode Japanese and other UTF-8 content. In-package 1-bit encoders produce a TIFF for Dupin's preview and a PNG for Dupin's clipboard API.

Wi-Fi payload fields follow [ZXing's documented Wi-Fi QR format](https://github.com/zxing/zxing/wiki/Barcode-Contents#wi-fi-network-config-android-ios-11), including escaping `\\`, `;`, `,`, `:` and `"`.

## Files

- `src/main.ts`: Dupin search result, image copy action and orchestration.
- `src/command.ts` and `src/wifi.ts`: command and Wi-Fi payload parsing and validation.
- `src/qr.ts`: QR matrix generation with UTF-8 ECI.
- `src/raster.ts`, `src/tiff.ts` and `src/png.ts`: shared QR raster, TIFF preview and PNG clipboard image.
- `src/storage.ts`: image blob lifecycle in Dupin storage.
- `dist/main.js`: bundled guest module Dupin loads.
- `fixtures/`: help, payload, clipboard text-copy and input-validation replays.
- `THIRD_PARTY_NOTICES.md`: dependency copyright and license notice.
