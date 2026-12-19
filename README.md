# 9NRadio WebSDR — Release 0.1

An original, mobile-responsive KiwiSDR workspace for the 9NRadio project.

## What works in this release

- Responsive dark navy / gold / orange 9NRadio interface.
- Save, search, select and remove KiwiSDR receiver URLs.
- Receiver list is stored locally in the browser (localStorage).
- Opens a selected KiwiSDR web interface in the workspace iframe.
- Quick-tune URL handoff for common frequency and mode selections.
- Open receiver separately when embedding is blocked.
- PWA manifest, app icon and basic offline shell caching.
- Blogger embed template for a separately hosted app.

## Important integration boundary

This is the first working KiwiSDR integration milestone. It delegates the live audio, demodulation, waterfall and receiver-side controls to the selected receiver's official web UI. It does **not** yet implement a custom KiwiSDR WebSocket client or custom native waterfall/audio pipeline.

Why: KiwiSDR's external client protocol is not a simple documented public REST API. A native client must correctly implement the WebSocket handshake, stream framing, ADPCM audio decoding, waterfall handling, receiver command sequencing, and respect each receiver operator's external API policy. The official KiwiSDR repository and `kiwiclient` project are useful technical references. Do not assume every public receiver permits third-party protocol clients.

## Run locally

You can open `index.html` for a quick UI preview, but PWA service workers require HTTPS or localhost.

Recommended local server:

```bash
python3 -m http.server 8080
```

Then visit `http://localhost:8080`.

## Add a receiver

1. Obtain a public KiwiSDR receiver's direct URL from its operator or public directory.
2. Use the full address, including port, for example `https://host.example:8073/`.
3. Select **Add KiwiSDR receiver**.
4. Enter a display name and URL.
5. Select the receiver from the left list.

A browser may block an HTTP receiver embedded inside an HTTPS 9NRadio site (mixed-content protection). A receiver may also disallow framing using `X-Frame-Options` or CSP `frame-ancestors`. Use **Open separately** in those cases. HTTPS hosting does not bypass receiver-side framing restrictions.

Some KiwiSDR instances may ignore the frequency query parameter or use a different URL behavior. If so, tune inside the receiver's own interface.

## Deploy standalone

Upload the contents of this folder to any static HTTPS host, such as GitHub Pages, Cloudflare Pages, Netlify, or your own web server. No build step or backend is required for this release.

## Blogger integration

1. Deploy the standalone app first.
2. Open `blogger/9nradio-blogger-embed.html`.
3. Replace `https://YOUR-DEPLOYED-APP-URL.example/` with your deployed HTTPS URL.
4. Paste the snippet into Blogger > Layout > Add a Gadget > HTML/JavaScript.

For a full-page Blogger integration, use a dedicated page and a larger iframe height. Your Blogger theme may impose width constraints.

## Project structure

```text
9nradio-websdr/
├── index.html
├── styles.css
├── app.js
├── manifest.webmanifest
├── sw.js
├── assets/
│   └── icon.svg
├── blogger/
│   └── 9nradio-blogger-embed.html
└── docs/
    └── NEXT-STEPS.md
```

## Next engineering milestones

1. Native KiwiSDR WebSocket adapter (audio, S-meter and waterfall).
2. Operator-policy-aware public receiver directory with caching.
3. Receiver map and geographic filters.
4. Independent audio controls and a custom waterfall renderer.
5. OpenWebRX and Web-888 adapters.
6. Decoder modules only where receiver protocol/data and browser performance support them.

## Privacy

Saved receiver names and URLs stay in this browser's localStorage. This release does not include analytics, accounts, tracking, or a 9NRadio server.
