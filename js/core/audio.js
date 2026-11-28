
/* NUMERO QUEST offline audio controller
 * Load this file with: <script src="js/core/audio.js"></script>
 * Exposes window.NumeroAudio. All audio files are local project assets.
 */
(function (global) {
  'use strict';

  const ROOT = 'assets/audio/';
  const SFX = new Set([
    'click', 'correct', 'incorrect', 'card-flip',
    'star-collect', 'level-complete'
  ]);

  const VOICE = new Set([
    'feedback/great-job', 'feedback/excellent', 'feedback/well-done',
    'feedback/try-again', 'feedback/you-did-it',
    'instructions/welcome', 'instructions/find-number',
    'instructions/number-matching', 'instructions/listen-and-choose',
    'instructions/number-hunt', 'instructions/number-challenge',
    'instructions/results'
  ]);

  // Client-recorded voice file formats
  const VOICE_EXTENSIONS = {
    'instructions/welcome': '.m4a',

    'feedback/great-job': '.wav',
    'feedback/excellent': '.wav',
    'feedback/well-done': '.wav',
    'feedback/try-again': '.wav',
    'feedback/you-did-it': '.wav',

    'instructions/find-number': '.wav',
    'instructions/number-matching': '.wav',
    'instructions/listen-and-choose': '.wav',
    'instructions/number-hunt': '.wav',
    'instructions/number-challenge': '.wav',
    'instructions/results': '.wav'
  };

  let muted = false;
  let masterVolume = 0.9;
  let audioContext = null;
  const active = new Set();
  let musicAudio = null;
  let voiceQueue = Promise.resolve();
  let voiceActive = false;
  let resumeMusicAfterVoice = false;
  let preferredVoice = null;

  function chooseClearVoice() {
    if (!('speechSynthesis' in global)) return;

    const voices = global.speechSynthesis.getVoices() || [];

    preferredVoice =
      voices.find(v =>
        /male|man|david|mark|daniel|alex|fred|guy|tom/i.test(v.name) &&
        /^en/i.test(v.lang)
      ) ||
      voices.find(v => /^en/i.test(v.lang)) ||
      null;
  }

  if ('speechSynthesis' in global) {
    chooseClearVoice();
    global.speechSynthesis.onvoiceschanged = chooseClearVoice;
  }

  function getContext() {
    const AudioContextClass = global.AudioContext || global.webkitAudioContext;
    if (!AudioContextClass) return null;

    if (!audioContext) audioContext = new AudioContextClass();

    if (audioContext.state === 'suspended') {
      audioContext.resume().catch(() => {});
    }

    return audioContext;
  }

  function playFile(relativePath, volume) {
    return new Promise((resolve) => {
      if (muted) return resolve(false);

      const audio = new Audio(ROOT + relativePath);
      audio.preload = 'auto';
      audio.volume = Math.max(0, Math.min(1, masterVolume * volume));
      active.add(audio);

      const cleanup = () => {
        active.delete(audio);
        audio.onended = null;
        audio.onerror = null;
      };

      audio.onended = () => {
        cleanup();
        resolve(true);
      };

      audio.onerror = () => {
        cleanup();
        resolve(false);
      };

      const result = audio.play();

      if (result && typeof result.catch === 'function') {
        result.catch(() => {
          cleanup();
          resolve(false);
        });
      }
    });
  }

  function fallbackTone(name) {
    const ctx = getContext();
    if (!ctx || muted) return;

    const map = {
      click: [660],
      correct: [523, 659, 784],
      incorrect: [392, 330],
      'card-flip': [880, 660],
      'star-collect': [659, 784, 1047, 1319],
      'level-complete': [523, 659, 784, 1047, 1319]
    };

    const notes = map[name] || [660];
    const start = ctx.currentTime + 0.02;

    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.type = 'sine';
      oscillator.frequency.value = frequency;

      const at = start + index * 0.14;
      gain.gain.setValueAtTime(0.0001, at);
      gain.gain.exponentialRampToValueAtTime(
        0.12 * masterVolume, at + 0.015
      );
      gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.20);

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.start(at);
      oscillator.stop(at + 0.22);
    });
  }

  function speakFallback(text, options) {
    if (muted || !('speechSynthesis' in global) || !text) return false;

    global.speechSynthesis.cancel();
    chooseClearVoice();

    const utterance = new SpeechSynthesisUtterance(String(text));
    utterance.lang = (options && options.lang) || 'en-US';
    utterance.rate = (options && options.rate) || 0.88;
    utterance.pitch = (options && options.pitch) || 0.95;
    utterance.volume = 1;

    if (preferredVoice) utterance.voice = preferredVoice;

    global.speechSynthesis.speak(utterance);
    return true;
  }

  function queueVoiceTask(task) {
    voiceQueue = voiceQueue.then(async () => {
      if (muted) return false;

      voiceActive = true;
      resumeMusicAfterVoice = !!(musicAudio && !musicAudio.paused);

      if (musicAudio) musicAudio.pause();

      try {
        return await task();
      } finally {
        voiceActive = false;

        if (resumeMusicAfterVoice && !muted && musicAudio) {
          musicAudio.play().catch(() => {});
        }

        resumeMusicAfterVoice = false;
      }
    }).catch(() => false);

    return voiceQueue;
  }

  async function playSfx(name, volume) {
    if (!SFX.has(name)) {
      throw new Error('Unknown Numero Quest sound effect: ' + name);
    }

    const played = await playFile(
      'sfx/' + name + '.wav',
      volume == null ? 1 : volume
    );

    if (!played) fallbackTone(name);
    return played;
  }

  function playVoice(name, volume) {
    if (!VOICE.has(name)) {
      throw new Error('Unknown Numero Quest voice prompt: ' + name);
    }

    const fallbackText = {
      'feedback/great-job': 'Great job!',
      'feedback/excellent': 'Excellent!',
      'feedback/well-done': 'Well done!',
      'feedback/try-again': 'Good try. Let us try again.',
      'feedback/you-did-it': 'You did it! You are a number star!',

      'instructions/welcome':
        'Welcome to M A N I E, Mastering Activities for Numeral Identification through Engaging Educational Games. In M A N I E, we learn to recognize numbers one through ten through fun games. Let us learn, play, and identify. Are you ready? Let us begin!',

      'instructions/find-number':
        'Look at the big number. Find the same number.',

      'instructions/number-matching':
        'Find two cards with the same number.',

      'instructions/listen-and-choose':
        'Listen carefully. Which number did you hear?',

      'instructions/number-hunt':
        'Can you find the number I say?',

      'instructions/number-challenge':
        'Let us try the number challenge. Earn one star for each correct answer.',

      'instructions/results':
        'You finished the activity. Great work, number explorer!'
    };

    return queueVoiceTask(async () => {
      // Use the correct recording extension for each voice.
      const extension = VOICE_EXTENSIONS[name] || '.wav';

      const played = await playFile(
        'voice/' + name + extension,
        volume == null ? 1 : volume
      );

      // Keep the original speech fallback if a recording cannot play.
      if (!played) speakFallback(fallbackText[name]);

      return played;
    });
  }

  function playNumber(number, volume) {
    const n = Number(number);

    if (!Number.isInteger(n) || n < 1 || n > 10) {
      throw new RangeError('Number audio supports integers 1–10 only.');
    }

    return queueVoiceTask(async () => {
      // Client-recorded number voices are M4A files.
      const played = await playFile(
        'numbers/number-' + n + '.m4a',
        volume == null ? 1 : volume
      );

      if (!played) {
        speakFallback(
          ['one', 'two', 'three', 'four', 'five',
           'six', 'seven', 'eight', 'nine', 'ten'][n - 1]
        );
      }

      return played;
    });
  }

  function playMusic() {
    if (muted) return false;

    if (!musicAudio) {
      musicAudio = new Audio(ROOT + 'music/quest-theme-v2.wav');
      musicAudio.loop = true;
      musicAudio.volume = Math.min(.16, masterVolume * .20);
    }

    if (musicAudio.paused) {
      musicAudio.play().catch(() => {});
    }

    return true;
  }

  function stopMusic() {
    if (musicAudio) {
      musicAudio.pause();
      musicAudio.currentTime = 0;
    }
  }

  function setMuted(value) {
    muted = Boolean(value);

    if (muted && 'speechSynthesis' in global) {
      global.speechSynthesis.cancel();
    }

    if (muted) {
      stopAll();
      stopMusic();
    } else {
      playMusic();
    }

    return muted;
  }

  function setVolume(value) {
    const n = Number(value);

    if (!Number.isFinite(n)) {
      throw new TypeError('Volume must be a number from 0 to 1.');
    }

    masterVolume = Math.max(0, Math.min(1, n));

    if (musicAudio) {
      musicAudio.volume = Math.min(.16, masterVolume * .20);
    }

    return masterVolume;
  }

  function stopAll() {
    active.forEach((audio) => {
      audio.pause();
      audio.currentTime = 0;
    });

    active.clear();
    voiceQueue = Promise.resolve();
    voiceActive = false;
    resumeMusicAfterVoice = false;

    if ('speechSynthesis' in global) {
      global.speechSynthesis.cancel();
    }
  }

  function unlock() {
    getContext();
  }

  global.NumeroAudio = Object.freeze({
    playSfx,
    playVoice,
    playNumber,
    playMusic,
    stopMusic,
    speak: speakFallback,
    setMuted,
    setVolume,
    stopAll,
    unlock,
    isMuted: () => muted,
    getVolume: () => masterVolume
  });

})(window);
