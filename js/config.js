// ============================================================
// EDIT ALL YOUR PERSONAL CONTENT HERE
// ============================================================
const CONFIG = {
  recipientName: "Rithanya",
  senderName: "Neeraj Pasupuleti",

  welcome: {
    title: "Welcome to Digital Birthday Celebrations",
    credit: "Developed by Neeraj Pasupuleti, Founding Team at Aadi Hub",
    button: "Continue"
  },

  // Lock screen
  lockScreen: {
    line: "Hey Rithanya... I made something just for you. Are you ready?",
    button: "Tap to begin"
  },

  countdownTeasers: ["Close your eyes...", "No peeking...", "Okay... now open them"],

  curtainLines: [
    "Today is a very special day...",
    "Because someone amazing was born..."
  ],
  curtainButton: "Who?",

  birthdayTitle: "Happy Birthday, Rithanya!",
  birthdaySub: "But wait... the surprises have just begun...",
  birthdayButton: "Show me",

  scratchQuotes: [
    { text: "Keep being the beautiful soul you are. The world needs more people like you.", lang: "en" }
  ],

  gifts: [
    {
      type: "photo",
      title: "A memory I treasure",
      src: "images/box1.jpg",
      dialogue: "Why did you open this box? 👀\n\nDid you really think there was a diamond inside? 😂\n\nAnyway... curiosity level: 100%.",
      button: "Next surprise, please"
    },
    {
      type: "photo",
      title: "A reason to smile",
      src: "images/box2.jpg",
      dialogue: "Wow! You actually came this far? 😭\n\nYour patience deserves an award.\n\nUnfortunately, the award is in the next box. 😂",
      button: "Okay, one more"
    },
    {
      type: "photo",
      title: "A little moment",
      src: "images/box3.jpg",
      dialogue: "Congratulations! 🎉\n\nYou've successfully opened 3 boxes.\n\nYour prize? Absolutely nothing.\n\nJust kidding... maybe. 👀",
      button: "Reveal the final surprise"
    }
  ],

  goldenBox: {
    intro: "Okay Rithanya... this one is actually special!",
    sub: "Your final surprise is waiting.",
    button: "Open Your Mystery Gift"
  },

  book: {
    coverTitle: "A LITTLE BOOK ABOUT YOU",
    coverName: "RITHANYA",
    coverSubtitle: "A little collection of beautiful things about a wonderful person.",
    coverFooter: "Made with warm wishes, just for you.",
    pages: [
      { letter: "R", word: "Radiant", text: "Your presence brings a little extra brightness to the moments around you. Never stop shining." },
      { letter: "I", word: "Inspiring", text: "Keep believing in yourself, exploring new possibilities, and inspiring others through your journey." },
      { letter: "T", word: "Thoughtful", text: "Small acts of kindness and thoughtfulness can make a big difference. That's something worth celebrating." },
      { letter: "H", word: "Hopeful", text: "May you always have the courage to dream big and the hope to turn those dreams into reality." },
      { letter: "A", word: "Ambitious", text: "May your determination take you closer to every goal you've ever wished to achieve." },
      { letter: "N", word: "Natural", text: "Never feel the need to be someone else. Being genuinely yourself is something beautiful." },
      { letter: "Y", word: "Youthful at Heart", text: "Keep your curiosity alive, your smile bright, and your excitement for life's little adventures." },
      { letter: "A", word: "Admirable", text: "Your individuality is what makes you special. Keep growing, keep glowing, and keep being you." }
    ],
    final: {
      heading: "AND THAT'S THE STORY OF YOU...",
      paragraphs: [
        "Dear Rithanya,",
        "Eight letters, eight little qualities, and countless reasons to celebrate the wonderful person you are.",
        "I hope this birthday brings you happiness, new opportunities, beautiful memories, and everything your heart wishes for.",
        "Never stop smiling, dreaming, and being yourself.",
        "Wishing you a truly wonderful birthday!"
      ],
      signature: "With warm wishes,\nFrom someone who wishes to make your day a little more special."
    }
  },

  memories: [
    { src: "images/photo1.jpg", caption: "[Our first memory together]" },
    { src: "images/photo2.jpg", caption: "[That day we laughed so much]" },
    { src: "images/photo3.jpg", caption: "[My favorite photo of you]" },
    { src: "images/photo4.jpg", caption: "[A moment I'll never forget]" },
    { src: "images/photo5.jpg", caption: "[You + me = my happy place]" },
    { src: "images/photo6.jpg", caption: "[To many more memories...]" }
  ],

  cakeName: "Rithanya",
  wishText: "Close your eyes, make a wish... and let the universe hear it",

  finalLine: "Finally you ate cake, i think you enjoyed the digital experience, so once again happy birthday",

  audio: {
    ambient: "assets/A New Chapter Begins.mp3",
    heartbeat: "media/heartbeat.wav",
    reveal: "media/reveal.wav",
    sparkle: "media/sparkle.wav",
    birthday: "media/birthday.wav"
  },

  easterEggs: [
    "You are my favorite notification",
    "Still thinking about your smile...",
    "PS: You're adorable.",
    "My heart does this little jump for you.",
    "You + Me = Always."
  ]
};

window.CONFIG = CONFIG;
