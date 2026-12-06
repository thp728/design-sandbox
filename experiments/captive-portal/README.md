# Captive portal, redesigned

- **Track**: micro-interaction
- **Style**: a calm, dark product UI in a macOS captive window, where the airport shows up only in split-flap cells and one signage-yellow accent
- **Technique**: split-flap cells built from four CSS halves rotated on `rotateX`, with every frame a pure function of time, so a scripted pointer take can be captured frame by frame with Playwright
- **Learned from**: [@sofianedesign](https://x.com/sofianedesign) for the redesign-series format, and the 2FA and test-counter posts liked on X on 2026-11-14 for one signature detail on a quiet surface
- **Status**: kit ready
- **Run**: `npm install`, then `npm run serve` and open the printed URL. `npm run capture` writes the post kit; `node capture.mjs stills 0 6.3 9` writes review stills to `frames/stills/`.
- **Credits**:
  - Inter, by Rasmus Andersson, SIL Open Font License 1.1, from [google/fonts](https://github.com/google/fonts/tree/main/ofl/inter). License in `fonts/OFL-inter.txt`.
  - The Airports Authority of India emblem, from [Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Airports_authority_of_India_Logo.png) (uploaded by Mahafujalam6131, CC BY-SA 4.0), recoloured white with a CSS mask. The mark belongs to AAI. It's used as the redesign exception in PRODUCT.md allows, and the frame says the piece is an unaffiliated concept.
  - The icons, the window chrome and the pointer are drawn in this folder.

## The idea

The Wi-Fi portal at Pune Airport (screenshot in [reference/original-portal.png](reference/original-portal.png), taken 2026-11-14) opens on a "Login via Mobile Number" dropdown, a photo background, an odd stepper on +91, and a vague caution. The redesign keeps the same three steps (number, code, online) and makes the departures board the one airport detail: the IATA code PNQ, every digit you type, and the connected screen are split-flap cells.

## Flow

1. **Number**: +91 is a plain prefix that would open a country picker. Each digit flips into its own cell. Send code stays unlit until the 10th digit lands.
2. **Code**: six cells, the number it was sent to with Change, a resend countdown, and the caution moved to where it matters: "Don't share this code. Airport staff will never ask for it." The code checks itself after the 6th digit.
3. **Online**: a departures row with Network, Status and Time left, ticking. The window's Cancel becomes Done. The 4-hour session and its countdown are invented for the mock.

## How it's built

- `main.js` schedules every change in the take on a timeline (`T`). `render(t)` draws the frame at time `t`: the flaps, the pane transitions, the pointer and the button states. Nothing reads the wall clock except the live loop.
- A `Flap` holds a list of changes. Each change flips through a chain of characters: the old one, a few seeded random ones, then the new one. Each flip has two halves. The top flap falls to the hinge with ease-in, like gravity, and darkens as it turns. The bottom flap then lands with ease-out and brightens.
- Panes enter with opacity, a 10 px rise and a 4 px blur that clears, staggered 45 ms. They exit faster than they enter.
- `capture.mjs` serves the folder, opens it in headless Chrome at 1280×720 and 1.5× scale, seeks each of 390 frames, screenshots the stage, and encodes with ffmpeg.

The installable component, with real input, a wrong-code state and a send error, lives in [studio](../../studio/) as the `captive-portal` and `split-flap` registry items.

Later: a light version as its own post.
