# NUMERO QUEST — Asset and Audio Guide

## What's included

- A transparent lion-cub guide illustration.
- Two editable SVG scene backgrounds.
- Number-card illustrations for numerals 1–10.
- Six illustrated objects and ten interface icons.
- Offline spoken recordings for numerals 1–10.
- Six short sound effects.
- Twelve spoken instructions and feedback prompts.
- `js/core/audio.js`, a browser audio helper.
- `asset-preview.html`, a local page for checking the complete asset pack.

## Preview the asset pack

Open `asset-preview.html` in Google Chrome. Click a sound button to test playback. The browser may require a click before it permits audio playback. No internet connection or server is required for these assets.

## Using the audio controller

Add the following before your app's main JavaScript file:

```html
<script src="js/core/audio.js"></script>
<script src="js/app.js"></script>
```

Examples:

```js
NumeroAudio.playSfx('correct');
NumeroAudio.playVoice('feedback/great-job');
NumeroAudio.playVoice('instructions/find-number');
NumeroAudio.playNumber(8);
NumeroAudio.setMuted(true);  // mute all audio
NumeroAudio.setVolume(0.7); // volume from 0.0 to 1.0
NumeroAudio.stopAll();
```

Call `NumeroAudio.unlock()` from a user interaction such as the Start button if you later add generated Web Audio fallback sounds.

## File naming rules

- Keep sound names lowercase and hyphen-separated.
- Number recordings must remain `number-1.wav` through `number-10.wav`.
- Keep activity instruction names stable so game modules can call them reliably.
- Use local relative paths only; do not add remote audio/image URLs.

## Voice note

The included spoken prompts are synthetic English speech generated locally with eSpeak. They are provided as functional starter voice assets, not as professionally recorded child-directed voice acting. A future approved human voice recording can replace each WAV file while retaining the same filename, so no game code changes are needed.

## Offline note

All image and WAV assets are local files. The browser's built-in speech synthesis is only a fallback when a WAV file cannot be played; its available voices depend on the device. The packaged WAV prompts are the preferred offline voice source.


## MANIE welcome narration refinement

The welcome narration now introduces MANIE (Mastering Activities for Numeral Identification through Engaging Educational Games) and its number-learning purpose. The welcome screen keeps the existing mascot and scenery; only its title and footer copy are refined.
