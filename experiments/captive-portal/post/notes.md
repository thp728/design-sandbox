# Captive portal, redesigned · post notes

**Point**: The Pune Airport Wi-Fi login, redesigned so the departures board is the only airport detail: every digit you type lands on a split-flap.

**Technique**: Each cell is four CSS halves. The top flap falls to the hinge on `rotateX` with ease-in and darkens as it turns, then the bottom flap lands with ease-out. Every frame is a pure function of time, so a scripted pointer take is captured frame by frame in headless Chrome and encoded with ffmpeg.

**Before**: attach the original screenshot by hand, from `../reference/original-portal.png`. It shows AAI's own portal, so post it as commentary next to the concept.

## Alt text

- `captive-portal.png`: A dark macOS-style window titled "Join FreeWiFi@AAI" on a dusky gradient desktop. Inside, a Pune Airport Wi-Fi login: the AAI emblem, "Pune Airport, Free Wi-Fi", and the code PNQ in three split-flap tiles. Below, a yellow progress segment, the heading "Enter your mobile number", a +91 prefix, ten empty split-flap cells, and an unlit Send code button. A caption reads "Redesign concept, not affiliated with Airports Authority of India".
- `captive-portal.mp4`: A pointer clicks the number field, and a mobile number flips into the cells one digit at a time. Send code turns yellow and is clicked. The screen moves to "Enter the 6-digit code", the code flips in, and "Checking code" shows briefly before the digits turn yellow. The board then rolls over, letter by letter, to "You're online" with a departures-style row: Network WI-FI, Status CONNECTED, Time left 3:59:42, counting down. The window's Cancel changes to Done. Everything flips back to blank and the loop restarts.

## Credits

- Inter, Rasmus Andersson, SIL Open Font License 1.1.
- Airports Authority of India emblem, via Wikimedia Commons (CC BY-SA 4.0). The mark belongs to AAI. This is an unaffiliated redesign concept.
- The time left and session length are invented for the mock.
