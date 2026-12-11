// =====================================================================
//  EDIT THIS FILE to personalise everything. No other file needs touching.
// =====================================================================

export const CONFIG = {
  // ---- basics -------------------------------------------------------
  name: "Sonam",
  from: "Your Friend",          // <-- PUT YOUR NAME HERE (shown at the end of the letter)
  age: 24,                      // she turns 24 on 12 Dec 2026
  birthdayText: "12 December",

  // ---- PIN screen ---------------------------------------------------
  passcode: "2002",
  pinTitle: "A little surprise\nis waiting for you",
  pinHint: "Hint: the year you were born ✨",

  // Optional: lock the surprise until a date (local time of the phone).
  // Example: "2026-12-12"  -> before that day she sees a "not yet" message.
  // Leave as null to open any time (good for testing).
  unlockDate: null,
  lockedMessage: "Not yet! 🔒\nCome back on her birthday ✨",

  // ---- balloons (4 balloons -> 4 lines, they join into one sentence) --
  balloonMessages: ["You are so", "special,", "talented &", "deeply loved 💖"],

  // ---- bouquet ------------------------------------------------------
  bouquetTitle: "Your Rose Bouquet",
  bouquetCaption: "Roses for someone who makes everything bloom 🌹\n(tap the roses · drag to spin)",

  // ---- photos -------------------------------------------------------
  // Easiest: put pictures in the /photos folder and name them
  //   1.jpg, 2.jpg, 3.jpg ... (jpg, jpeg, png or webp all work, up to 20)
  // They are detected automatically. Or list them yourself here:
  //   photos: [{ src: "photos/a.jpg", caption: "Best day ever" }, ...]
  photos: [],
  captions: [
    "Happy Birthday! 🎂",
    "Pure sunshine ☀️",
    "Never change 💖",
    "Queen energy 👑",
    "Cutest smile ✨",
    "Main character 🎬",
    "Best vibes 🌸",
    "Legend 🔥",
    "So proud of you 🥹",
    "Forever my favourite 💫",
    "Creative genius 🎨",
    "Cheers to you 🥂",
  ],
  photosTitle: "Some Sweet Moments",

  // ---- letter -------------------------------------------------------
  letterTitle: "A Message From My Heart",
  letterGreeting: "Dear Sonam,",
  letter: [
    "❤️🎂 Happy Birthday to the most special person in my life! 🥹❤️",
    "Whenever life gets difficult, remember that you are never alone. I'll always be here to support you, care for you, listen to you, and celebrate every little and big achievement of yours. Your happiness matters to me more than words can explain.No matter where life takes us, our friendship will always remain special. Stay blessed, keep shining, and never change the amazing person you are.❤️",
    "I honestly don't know how to put into words how much you mean to me. You are more than just a best friend; you are family, my happiness, my comfort, and one of the biggest blessings in my life. I'm truly grateful to have someone like you by my side.",
     "Thank you for being such a kind, real and supportive friend. I'm really grateful to have you in my life.",
  ],
  letterClosing: "With lots of love & respect,",

  // ---- gift / cake --------------------------------------------------
  giftTitle: "One Last Thing...",
  giftHint: "Tap the gift 🎁",
  wishText: "Make a wish 🕯️\nthen blow into your phone's mic 🎤\nto blow out the candles",
  wishTextNoMic: "Make a wish 🕯️\nthen tap the button below\nto blow out the candles",
  finalTitle: "Happy Birthday",
  finalLine: "May this year bring you countless beautiful moments ✨",

  // ---- music --------------------------------------------------------
  // Optional background song. Put an mp3 in /music and set the path:
  //   music: "music/song.mp3"
  // Leave null for sound effects + the birthday tune only.
  music: "music/song.mp3",
};
