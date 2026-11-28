# QR Code Generator for Dupin

Generate a local QR code from Dupin with `qr <type> <content>`. Typing `qr` shows help. QR data and images stay on the device; the extension makes no network requests and declares no network capability. It asks for storage to display its TIFF image and clipboard write to copy the image from its action.

## Commands

```text
qr text Wi-Fiのパスワードは受付に聞いてください
qr url https://example.com
qr wifi --ssid "Cafe WiFi" --password "secret" --security WPA
qr wifi --ssid Guest --security nopass
qr wifi --ssid "Hidden network" --password "secret" --security WPA --hidden
```

Wi-Fi options are `--ssid` (required), `--password`, `--security WPA|WEP|nopass` (defaults to `WPA`) and `--hidden`. WPA/WEP requires a password; `nopass` forbids one. Put values with spaces in single or double quotes. Backslash escapes the next character outside single quotes. Wi-Fi payload escaping covers `\\`, `;`, `,`, `:` and `"`.

The result displays the QR image and its payload. Enter copies the payload. Choose **Copy QR image** to put the QR picture on the clipboard. Clipboard image copying needs the extension's `clipboard:write` permission; image display needs `storage`.

## Build and check

```sh
npm ci
npm run build
dupin ext check .
dupin ext test .
```

The release workflow rebuilds and bundles `dist/main.js`, checks TypeScript, and publishes an installable `.tgz` asset whenever a `v*` tag is pushed. The only runtime dependency is [`nayuki-qr-code-generator`](https://github.com/nayuki/QR-Code-generator), version 1.8.0, MIT licensed. UTF-8 payloads use ECI assignment 26 so scanners know how to decode Japanese and other UTF-8 content. A small in-package uncompressed 1-bit TIFF encoder produces the image format Dupin's image viewer accepts.

Wi-Fi payload fields follow [ZXing's documented Wi-Fi QR format](https://github.com/zxing/zxing/wiki/Barcode-Contents#wi-fi-network-config-android-ios-11), including escaping `\\`, `;`, `,`, `:` and `"`.

## Files

- `src/main.ts`: Dupin search result, image copy action and orchestration.
- `src/command.ts` and `src/wifi.ts`: command and Wi-Fi payload parsing and validation.
- `src/qr.ts`: QR matrix generation with UTF-8 ECI.
- `src/tiff.ts`: TIFF image encoding.
- `src/storage.ts`: image blob lifecycle in Dupin storage.
- `dist/main.js`: bundled guest module Dupin loads.
- `fixtures/`: help, payload, clipboard text-copy and input-validation replays.
- `THIRD_PARTY_NOTICES.md`: dependency copyright and license notice.
