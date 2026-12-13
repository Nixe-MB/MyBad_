/* =====================================================================
   content.js  —  THE ONLY FILE YOU NEED TO EDIT BY HAND TO CHANGE YOUR SITE'S CONTENT
   The easy way to add things:   python3 tools/add.py      (it edits this file for you)
   Lines containing  @@GALLERY@@  (inside a comment) are insertion markers used by that tool. Do not delete them.
   Full guide: GUIDE.md  (also on the site: guide.html)
   ===================================================================== */
window.SITE = {
  name: "MyBad_",
  tagline: "hobbyist · tinkerer · cat person · clover collector",
  bio: "Just a person with too many hobbies: tiny electronics, stories at 2am, pixel art, lofi, and a cat that looks like a wet Oreo. This site is my bedroom wall, workbench and arcade in one window.",
  info: { name: "MyBad_", id: "@MyBad_", prns: "he/him", type: "Hobbyist · Maker · Writer" },
  version: "3.0.0",
  /* Your GitHub + other website (these are the only outside links on the site) */
  github: { user: "Nixe-MB", site: "https://nixe-mb.github.io/MyBad-Gallery/index.html", note: "My other website" },
  sites: [
    { label: "MyBad Gallery", url: "https://nixe-mb.github.io/MyBad-Gallery/index.html", icon: "📷", note: "My other site — the gallery." },
    { label: "GitHub: Nixe-MB", url: "https://github.com/Nixe-MB", icon: "🐙", note: "All my repos." }
  ],
  socials: [
    { label: "GitHub", url: "https://github.com/Nixe-MB", icon: "🐙" },
    { label: "MyBad Gallery", url: "https://nixe-mb.github.io/MyBad-Gallery/index.html", icon: "📷" }
  ],
  /* Optional: put real meow recordings (mp3/ogg/wav) in assets/audio/ and list them here. Empty = synthesized meows. */
  meowSamples: [],
  /* Optional shared comments (giscus). Needs a PUBLIC GitHub repo with Discussions turned on — fill these 4 from https://giscus.app */
  giscus: { repo: "", repoId: "", category: "", categoryId: "" },
  timeline: [
    { y: "2026", t: "Wrote The Purring Cat", d: "First story on this site." },
    { y: "2026", t: "MyBad_ MP3 player V5.0", d: "ESP32 firmware, OLED UI, encoder, BLE." },
    { y: "2026", t: "Built this website", d: "Then kept adding things to it. Oops." }
  ],
  uses: ["ESP32", "DFPlayer Mini", "SSD1306 OLED", "Arduino IDE", "KiCad", "VS Code", "Git", "A very old laptop", "Too much coffee"],
  /* defaults for the Hobby Hub (visitors' own edits stay in their browser) */
  hub: {
    hobbies: [
      { id: "tinker", icon: "🔌", name: "Tinkering", desc: "ESP32s, sensors and blinky lights", lvl: 5, xp: 40 },
      { id: "write", icon: "✍️", name: "Writing", desc: "Short stories, mostly about cats", lvl: 4, xp: 60 },
      { id: "draw", icon: "🎨", name: "Drawing", desc: "Pixel art and sketches", lvl: 3, xp: 20 },
      { id: "game", icon: "🎮", name: "Gaming", desc: "Playing games and dreaming up my own", lvl: 6, xp: 10 },
      { id: "lofi", icon: "🎧", name: "Lofi & music", desc: "Beats to code and nap to", lvl: 4, xp: 75 },
      { id: "cats", icon: "🐈", name: "Cats", desc: "Professional cat appreciator", lvl: 9, xp: 90 },
      { id: "clover", icon: "🍀", name: "Clover hunting", desc: "Good luck, one leaf at a time", lvl: 2, xp: 30 }
    ],
    habits: ["Drink water", "Draw something", "Write 100 words", "Stretch", "Touch grass (or a clover)"],
    goals: ["Finish the MP3 player redesign", "Write 5 more stories", "Find a real four-leaf clover", "Draw one pixel sprite a week", "Make a game prototype"],
    shelves: {
      games: [{ t: "(example) A game I love", s: "playing", r: 5 }],
      anime: [{ t: "(example) A show to watch", s: "planned", r: 0 }],
      books: [{ t: "(example) A book on my shelf", s: "reading", r: 4 }],
      music: [{ t: "(example) A song on repeat", s: "done", r: 5 }]
    }
  },
  /* ---------- STORIES (PDFs + in-site reader) ---------- */
  stories: [
    {
      id: "purring-cat", title: "The Purring Cat", date: "2026-10-05", tags: ["short story", "cat", "feels"],
      blurb: "A tired worker, a sick cat that looks like a wet Oreo, and the loop of work that never stops.",
      quote: "For the whole span of my adulthood, I have been left wondering what is the real reason a cat purr on my side when I am down.",
      cover: "assets/img/cat-art.png", pdf: "assets/pdf/The_Purring_Cat.pdf",
      text: [
 "I am very tired and always down. It felt like I am on a big moving loop that have no way escape even of by being cut. I have no one except of my own house cat that looks like a wet Oreo cookies that has been mushed up. It’s funny but I like my cat that way because when I see it when I came home from work and stuff, I am not alone. I wish I can bring my cat outside too, but then again, my cat was also sick. I have no way of treating her, not now, I have to keep moving forward and step aside my tiredness so that I can earn not for me but for her.",
 "Every day and every night I grind my bone till I’m dusted and bound to stopping. But I keep going. Because there is always something waiting for me at home. Something small. Something warm. Something that makes the silence feel less empty. My cat.",
 "She is a strange little thing. Black and white, all mushed together like a wet Oreo cookie someone had stepped on and decided was still worth keeping. Yes, again and again that’s what I always thought. Her fur is never quite right. Her eyes are quite tired. Sometimes she barely moves when I come through the door. But she always looks at me. And somehow, that is enough. “I'm home,” I whisper. She doesn't answer.",
 "She only shifts beneath the blanket. I put my things down and sit beside her. My hands are rough from the day's work. They smell like metal, dust, and everything I wish I could leave behind at the door.",
 "I reach out and touch her head. Then after I do that, she leans into my palm. For a moment, the loop stops. No work. No bills. No tomorrow. Just her. I wish so badly that I could take her outside. Let her feel and see the sun. Let her feel the grass beneath her paws. Let her chase something stupid and small, like she used to do. But she has been sick for a while now. And I have been telling myself the same lie every morning.",
 "“Just a little longer.”",
 "“Just one more shift.”",
 "“Just one more paycheck.”",
 "“Just one more day.”",
 "Then I'll have enough. Enough for all those different medicines. Enough for all those healthy-looking foods. Enough for the things she clearly deserves. Enough to finally rest. Ans so,",
 "I leave again.",
 "And I work.",
 "And I come home.",
 "And the loop turns.",
 "Again.",
 "Again.",
 "Again.",
 "Until one evening, I open the door and the house is quieter than usual. “I'm home.” Nothing. I freeze. Then I hear something different than usual. A tiny sound came from the bedroom. I rushed over as quickly as I can throwing all the stuff I have to the ground without thinking. She is lying beneath the blanket and she looks weaker than before.",
 "I sit beside her. “Hey,” I whisper. “I'm here.” Her eyes open. And somehow, despite everything, she smiles. Not with her mouth. She has never needed to clearly. I know it from her eyes and it’s always those eyes. I take her into my arms. For once, I don't think about work and anything else. I don't think about tomorrow. I don't think about the loop. I just simply hold her.",
 "And then I suddenly hear it. A faint, trembling sound against my chest.",
 "Prrrrrr.",
 "I laugh. It comes out so broken. “You're happy I'm home?” The purring grows a little louder. And suddenly, something inside me becomes painfully clear. All this time, I thought I was working so I could save her and keep her treated. I thought I was carrying the weight of the world for her. I always thought I needed to keep moving because stopping meant quickly losing everything. But she never asked for any of that.",
 "She never cared how much money I made. She never cared when those medicines I bought never work on her. She never cared how tired my hands were. She never cared whether I succeeded. She only waited for me to come home. And every night, when I walked through that door, she was telling me the same thing without words.",
 "“You came back.”",
 "I look down at her. The little wet Oreo. My ridiculous, stubborn, beautiful cat. And I finally understand. Maybe the point was never to escape the loop. Maybe the point was knowing who I was coming home to. Her purring continues beneath my hand.",
 "Soft.",
 "Steady.",
 "Warm.",
 "And for the first time in a very long time, I allow myself to stop. Not because I have finished everything. Not because the world has become so kinder to us. But because she is here. And I am also here. And for tonight, that is enough.",
 "I stay there for a little longer, my hand still resting gently against her head. She feels so small beneath my palm now. Smaller than she ever did before. I can feel the faint rise and fall of her breathing, it’s very slow and uneven, as though even breathing has become another task, she has to force herself to finish. I keep stroking her fur anyway. She always like it when I do that. Or perhaps it was never really the fur she liked. Perhaps it was simply knowing that someone was there.",
 "The room is quiet, but not completely. Somewhere outside, a vehicle passes. The clock continues to move. The world continues to do what it has always done, completely unaware that mine has become calm. I look at her and remember all the nights I came home exhausted, all the times I dropped my things onto the floor and complained about how difficult everything was. She would only look at me from her little corner, blinking those tired eyes before slowly making her way toward me. I used to think she was asking for food. Now I wonder if she was asking me to stay.",
 "Her eyes open again and then she looks at me. I smile. “I'm still here.” Her head moves just slightly toward my hand, and I feel that familiar vibration against my palm again.",
 "Prrrrrr.",
 "It is quieter than before. Almost so fragile. I let out a small laugh. “Still purring something?”",
 "Her eyes narrow gently, the way they always do when she is comfortable. I remember how I used to joke that she looked like a wet Oreo someone had dropped on the floor and forgotten to pick up. She never seemed offended. She would simply sit there, looking at me as if she understood every stupid thing I said.",
 "Maybe she did.",
 "I hold her a little closer. And for once, I don't ask her to get better. I don't promise that tomorrow will be different. I don't tell her that I'll work harder. I don't tell her that I'll find a way. I just tell her that I love her.",
 "The words feel strange coming out of my mouth. Maybe because I have spent so much of my life trying to prove love through things I could buy, things I could fix, and sacrifices I could make. I had forgotten that sometimes love is nothing more complicated than staying beside someone when there is nothing left to fix.",
 "Her purring continues. Then it slowly becomes softer. And then softer. I listened carefully, afraid that if I look away for even a second, I might miss it. Her eyes slowly close. I wait. For a moment, I think she is simply sleeping. So, I still keep my hand where it is.",
 "I keep talking to her about those meaningless things that I have in my back pocket. About the work I hated the most. About the food I wanted to eat when we finally get have a free time that we always thought about. About how ridiculous she looked when she slept as her flexible body made her look like a mushed up wet Oreo cookie as those bright white skin, black long hair and those black spots on her body really did make an impact on her appearance. About how I always wanted to take her outside someday to go to a beach or nearby park. About all the ordinary things I thought I would have more time to say.",
 "She doesn't answer. But I keep talking anyway. Because somehow, the silence doesn't feel empty anymore. It feels like she is listening. Then I notice that the faint warmth beneath my hand is disappearing. The purring is gone. And I finally understand why she had been so happy when I came home.",
 "It wasn't because I had brought food. It wasn't because I had medicine. It wasn't because I had somehow succeeded in making our lives better.",
 "She was happy because I came back. Every single time. No matter how late. No matter how tired. No matter how broken and down I looked when I walked through that door.",
 "I always came back to her. And she waited. Until she couldn't anymore. I close my sparkling eyes and hold her carefully against me. The loop has now finally stopped. Not because I escaped it. Not because I won in it. Not because tomorrow suddenly became easier. It stopped because there is nowhere left for me to run tonight.",
 "And as I sit there with my little wet Oreo in my arms, I then realize that all those years I thought I was carrying her through life... Maybe she was the one carrying me."
]
    }
    /*@@STORIES@@*/
  ],
  /* ---------- PROJECTS (hobby builds) ---------- */
  works: [
    { id: "mybad-mp3", title: "MyBad_ MP3 Player", year: 2026, status: "In progress", tags: ["ESP32", "Audio", "OLED", "BLE"],
      blurb: "Pocket MP3 player on an ESP32 with a DFPlayer, SSD1306 OLED UI and a rotary encoder. V5.0 firmware shipped; touchscreen + Bluetooth audio redesign next.",
      specs: { MCU: "ESP32", Audio: "DFPlayer Mini", Display: "SSD1306 OLED", Input: "Rotary encoder", Wireless: "BLE", Firmware: "V5.0" },
      parts: ["ESP32 dev board", "DFPlayer Mini", "SSD1306 0.96\" OLED", "Rotary encoder", "microSD card", "Speaker / headphone jack"],
      img: "", link: "" },
    { id: "metroidvania", title: "2D Metroidvania (concept)", year: 2026, status: "Idea", tags: ["Game dev", "Pixel art", "Idea"],
      blurb: "A dream game: a big connected map, new abilities that open old doors, and a very good cat. Right now it is concept art and notes.",
      specs: { Genre: "Metroidvania", Style: "Pixel art", Stage: "Brainstorming" }, parts: ["Concept sketches", "Map notes", "Ability list"], img: "", link: "" },
    { id: "template", title: "Your Next Project (edit me!)", year: 2027, status: "Idea", tags: ["Idea"],
      blurb: "Run  python3 tools/add.py work  to add a real one, or copy one of these blocks by hand.",
      specs: { Difficulty: "Yes", Coffee: "Required" }, parts: ["Imagination", "Jumper wires"], img: "", link: "" }
    /*@@WORKS@@*/
  ],
  /* ---------- GALLERY ---------- */
  gallery: [
    { t: "Wet Oreo (my art)", src: "assets/img/cat-art.png", tag: "art", note: "The cat from The Purring Cat." },
    { t: "Generated sunset", gen: 8, tag: "generated" }, { t: "Generated clovers", gen: 4, tag: "generated" }, { t: "Generated aurora", gen: 2, tag: "generated" },
    { t: "Generated pixels", gen: 5, tag: "generated" }, { t: "Generated circuit", gen: 1, tag: "generated" }, { t: "Generated blocks", gen: 3, tag: "generated" },
    { t: "Generated waves", gen: 6, tag: "generated" }, { t: "Generated confetti", gen: 7, tag: "generated" }
    /*@@GALLERY@@*/
  ],
  /* ---------- VIDEOS ---------- */
  videos: [
    { t: "Demo reel (add yours)", yt: "", file: "", tag: "build", note: "Placeholder: run  python3 tools/add.py video  to replace it." },
    { t: "Build log #1", yt: "", file: "", tag: "build", note: "Placeholder slot." }
    /*@@VIDEOS@@*/
  ],
  repos: [
    { name: "MyBad-Gallery", desc: "My other website (gallery)", lang: "HTML", url: "https://github.com/Nixe-MB/MyBad-Gallery" }
  ],
  /* Dev log: add.py appends here automatically whenever you add a picture / video / story / project */
  devlog: [
    { d: "2026-12-10", tag: "site", t: "Portfolio v3.0 — the big hobby update", body: "New: floating radio + 12 lofi tracks, ambience mixer, 14 arcade games, Hobby Hub, Lucky Corner, Cat Maker, Sticky Wall, Mochi the helper, 15 wallpapers, new cat art, loader, and a smarter add.py." },
    { d: "2026-10-05", tag: "story", t: "Published The Purring Cat", body: "Short story about a tired worker and a very small, very patient cat." }
    /*@@LOG@@*/
  ],
  facts: ["An ESP32 has two Xtensa cores and can run FreeRTOS tasks on both.", "A 10 kΩ pull-up keeps a floating input from dreaming.", "I²C needs pull-ups; SPI usually does not.", "DFPlayer Mini reads FAT32 microSD cards up to 32 GB.", "PWM dims an LED by switching it faster than your eye can notice.", "A byte is 8 bits; a nibble is 4; a cat is 1 (loaf).", "Debouncing a button is about patience, not code.", "The first computer bug was a real moth, 1947.", "Only about 1 in 10,000 clovers has four leaves.", "Cats purr at 25–150 Hz, which may help bones heal.", "A group of cats is called a clowder.", "Lofi hip hop got big because it is brilliant for focus: no lyrics, steady tempo."],
  buttons88: [["Made on","a potato"],["Best viewed","in any browser"],["Cat","powered"],["No AI","art here"],["Meow","!!!"],["Y2K","forever"],["Free","hugs"],["Lucky","clover"]],
  quotes: ["It works on my breadboard.", "Have you tried turning it off and on again?", "Segfault? In this economy?", "sudo make me a sandwich", "There are 10 kinds of people.", "Debugging is being the detective in a crime movie where you are also the murderer.", "Pull-up resistors: because floating is for pools.", "Real cats purr at 25–150 Hz.", "Luck is just preparation meeting a clover.", "One more pixel. Then sleep."],
  kaomoji: ["(´▽`)♪","(=^･ω･^=)","ヽ(•‿•)ノ","(≧◡≦)","(¬_¬)","(╯°□°)╯︵ ┻━┻","¯\\_(ツ)_/¯","(ﾉ◕ヮ◕)ﾉ*:･ﾟ✧","(｡•́︿•̀｡)","૮₍ ˶•⤙•˶ ₎ა","ʕ•ᴥ•ʔ","(ᵔᴥᵔ)","(•̀ᴗ•́)و","(T_T)","(ง'̀-'́)ง","(づ｡◕‿‿◕｡)づ","☘(◕‿◕)☘"]
};
