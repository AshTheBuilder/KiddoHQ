window.APP_DATA = {
  storageKey: "summer-hq-state-v3",
  moods: [
    { id: "bright", emoji: "☀️", label: "Bright" },
    { id: "steady", emoji: "🌿", label: "Steady" },
    { id: "wobbly", emoji: "🌊", label: "Wobbly" },
    { id: "stormy", emoji: "⛈️", label: "Stormy" }
  ],
  kids: {
    olivia: {
      id: "olivia",
      name: "Livy",
      age: "Almost 13",
      worldName: "Livy's Summer Edit",
      vibe: "editorial",
      xpName: "Points",
      heroTitle: "Livy's Summer Edit",
      heroBody: "Curate the day.",
      anchors: [
        {
          id: "outside",
          label: "Outside",
          points: 15,
          prompts: ["Sunset walk", "Pool time", "Sketch outside", "Patio breakfast", "Read outside", "Explore somewhere new"]
        },
        {
          id: "movement",
          label: "Movement",
          points: 10,
          prompts: ["Dance break", "Stretch + music", "Walk + playlist", "Pilates", "Just move a little"]
        },
        {
          id: "room",
          label: "Room Reset",
          points: 10,
          prompts: ["Desk sweep", "Clothes reset", "Vanity tidy", "Shelf refresh", "Floor clear"]
        },
        {
          id: "create",
          label: "Create",
          points: 15,
          prompts: ["Podcast idea", "Edit photos", "Draw something weird", "Make a playlist", "Mood board", "Film something tiny", "Outfit styling", "Coding build"]
        },
        {
          id: "dressed",
          label: "Get Dressed",
          points: 10,
          prompts: ["Comfy fit", "Color moment", "Layer it", "Hair reset", "Tiny accessory"]
        },
        {
          id: "clarinet",
          label: "Clarinet",
          points: 15,
          prompts: ["Warm up", "One song", "Ten-minute practice", "Play something familiar"]
        },
        {
          id: "solo",
          label: "Solo Time",
          points: 10,
          prompts: ["Journal a little", "Quiet headphones", "Read alone", "Sketch alone", "Window seat reset"]
        }
      ],
      tiles: [
        { id: "studio", name: "Idea Studio", icon: "✦", thresholds: [0, 90, 220, 420] },
        { id: "shelf", name: "Book Shelf", icon: "☰", thresholds: [0, 70, 180, 360] },
        { id: "garden", name: "Mood Garden", icon: "❋", thresholds: [0, 80, 210, 390] }
      ],
      creativeArcs: [
        "Summer Playlist Era",
        "Photography Arc",
        "Podcast Arc",
        "Fashion Edit Arc",
        "Reading Era",
        "Creative Coding Arc",
        "Sketchbook Arc"
      ],
      summerAwards: [
        { id: "reading-award", title: "Reading Award", subtitle: "Award Earned", metric: "books", target: 2 },
        { id: "summer-scholar-award", title: "Summer Scholar Award", subtitle: "Recognition", metric: "readingMinutes", target: 180 },
        { id: "clarinet-award", title: "Clarinet Award", subtitle: "Special Mention", metric: "clarinetSessions", target: 3 },
        { id: "creative-award", title: "Creative Award", subtitle: "Award Earned", metric: "creativeEntries", target: 4 },
        { id: "consistency-award", title: "Consistency Award", subtitle: "Recognition", metric: "streak", target: 3 },
        { id: "quiet-strength-award", title: "Quiet Strength Award", subtitle: "Special Mention", metric: "soloSessions", target: 3 },
        { id: "thoughtful-human-award", title: "Thoughtful Human Award", subtitle: "Award Earned", metric: "wordUses", target: 4 },
        { id: "memory-keeper-award", title: "Memory Keeper Award", subtitle: "Recognition", metric: "completedDays", target: 5 }
      ],
      wordBank: [
        { word: "cinematic", definition: "Looks or feels like a movie scene." },
        { word: "vivid", definition: "Very bright, clear, or full of detail." },
        { word: "nostalgic", definition: "A feeling that makes you think warmly about the past." },
        { word: "chaotic", definition: "A little wild, messy, or all over the place." },
        { word: "elusive", definition: "Hard to catch, find, or explain." },
        { word: "magnetic", definition: "So interesting people are pulled toward it." },
        { word: "whimsical", definition: "Playful, imaginative, and a little unexpected." },
        { word: "uncanny", definition: "Strange in a way that feels surprisingly exact." },
        { word: "surreal", definition: "So unusual it almost feels like a dream." },
        { word: "meticulous", definition: "Very careful about tiny details." },
        { word: "radiant", definition: "Glowing with beauty, energy, or warmth." }
      ],
      rewards: [
        { id: "ol-1", title: "Coffee Shop Reading Trip", cost: 120 },
        { id: "ol-2", title: "Art Supply Budget", cost: 180 },
        { id: "ol-3", title: "New Book Budget", cost: 140 },
        { id: "ol-4", title: "Target Pick", cost: 220 },
        { id: "ol-5", title: "Movie Choice Night", cost: 90 },
        { id: "ol-6", title: "Thrift Budget", cost: 200 },
        { id: "ol-7", title: "Stay Up Late Pass", cost: 110 }
      ],
      prompts: ["Best moment", "Made today", "Little win", "Place I loved", "Creative artifact"],
      readingGoal: 20
    },
    jack: {
      id: "jack",
      name: "Jack",
      age: "7.5",
      worldName: "Jack's Quest Base",
      vibe: "quest",
      xpName: "XP",
      heroTitle: "Jack's Quest Base",
      heroBody: "Clear today's quests.",
      anchors: [
        {
          id: "outside",
          label: "Outside Mission",
          points: 15,
          prompts: ["Backyard mission", "Water challenge", "Explore mode", "Sidewalk adventure", "Nerf mission", "Nature hunt"]
        },
        {
          id: "movement",
          label: "Movement",
          points: 10,
          prompts: ["Obstacle course", "Ninja training", "Jump challenge", "Dance attack", "Animal walk challenge"]
        },
        {
          id: "room",
          label: "Room Reset",
          points: 10,
          prompts: ["Toy rescue", "Shelf reset", "Floor clear", "Mission cleanup", "Fast tidy"]
        },
        {
          id: "create",
          label: "Build/Create",
          points: 15,
          prompts: ["LEGO build", "Draw a creature", "Build a fort", "Invent a game", "Comic mission", "Make a secret map"]
        },
        {
          id: "dressed",
          label: "Get Dressed",
          points: 10,
          prompts: ["Hero outfit", "Fast change", "Sock match", "Mission-ready fit", "Favorite shirt"]
        },
        {
          id: "guitar",
          label: "Guitar",
          points: 15,
          prompts: ["Practice 10 minutes", "Learn a chord", "Play one song", "Jam session", "Perform for family"]
        },
        {
          id: "solo",
          label: "Solo Time",
          points: 10,
          prompts: ["Quiet build", "Book cave", "Puzzle time", "Draw alone", "Recharge mode"]
        }
      ],
      tiles: [
        { id: "base", name: "Quest Base", icon: "▣", level: 1, unlockDays: 0, unlockedText: "Base ready", x: 50, y: 52 },
        { id: "lab", name: "Build Lab", icon: "⬒", level: 2, unlockDays: 3, unlockedText: "Lab unlocked", x: 22, y: 28 },
        { id: "map", name: "Adventure Map", icon: "⬓", level: 3, unlockDays: 5, unlockedText: "Map unlocked", x: 52, y: 16 },
        { id: "guitar-garage", name: "Guitar Garage", icon: "♫", level: 3, unlockDays: 5, unlockedText: "Garage unlocked", x: 80, y: 30 },
        { id: "arena", name: "Training Arena", icon: "⬢", level: 4, unlockDays: 6, unlockedText: "Arena unlocked", x: 22, y: 74 },
        { id: "boss", name: "Boss Challenge", icon: "◆", level: 4, unlockDays: 7, unlockedText: "Boss challenge open", x: 78, y: 76 },
        { id: "secret", name: "Secret Zone", icon: "◈", level: 5, unlockDays: 10, unlockedText: "Secret zone live", x: 92, y: 12 }
      ],
      badges: [
        { id: "outside-explorer", name: "Outside Explorer", subtitle: "Award", metric: "outside", target: 4 },
        { id: "movement-master", name: "Movement Master", subtitle: "Award", metric: "movement", target: 4 },
        { id: "builder-award", name: "Builder Award", subtitle: "Award", metric: "create", target: 4 },
        { id: "guitar-award", name: "Guitar Award", subtitle: "Award", metric: "guitar", target: 4 },
        { id: "reading-ranger", name: "Reading Ranger", subtitle: "Award", metric: "readingBooks", target: 1 },
        { id: "room-reset-award", name: "Room Reset Award", subtitle: "Award", metric: "room", target: 4 },
        { id: "solo-strength", name: "Solo Strength", subtitle: "Award", metric: "solo", target: 4 },
        { id: "quest-champion", name: "Quest Champion", subtitle: "Award", metric: "completedDays", target: 6 }
      ],
      skillQuests: {
        shoeQuest: {
          id: "shoeQuest",
          name: "Shoe Quest",
          badge: "Loop Master",
          steps: ["Learn bunny ears", "Practice loops", "Tie one shoe alone", "Tie both shoes alone", "Speed round"]
        },
        guitarMilestones: {
          id: "guitarMilestones",
          name: "Guitar Garage",
          badges: ["First Chord", "Jam Builder", "Guitar Hero"],
          steps: ["Practice 3 days", "Learn a new chord", "Play a full song", "Practice for 20 minutes", "Perform for family"]
        }
      },
      wordBank: [
        { word: "colossal", definition: "Huge and extra big." },
        { word: "camouflage", definition: "Colors or patterns that help something blend in." },
        { word: "turbo", definition: "Super fast or powered up." },
        { word: "stomp", definition: "To step hard with your feet." },
        { word: "stealth", definition: "Moving quietly so no one notices." },
        { word: "zigzag", definition: "A path that keeps turning side to side." },
        { word: "gigantic", definition: "Really, really big." },
        { word: "slippery", definition: "Easy to slide on or hard to hold." },
        { word: "epic", definition: "So awesome it feels extra big and exciting." },
        { word: "launch", definition: "To send something forward or start it fast." }
      ],
      rewards: [
        { id: "ja-1", title: "Slurpee Stop", cost: 80 },
        { id: "ja-2", title: "Ice Cream Run", cost: 100 },
        { id: "ja-3", title: "Pick Dinner", cost: 140 },
        { id: "ja-4", title: "Movie Pick", cost: 120 },
        { id: "ja-5", title: "Extra Screen Time", cost: 160 },
        { id: "ja-6", title: "Five Below Trip", cost: 220 },
        { id: "ja-7", title: "LEGO Budget Boost", cost: 240 },
        { id: "ja-8", title: "Nerf Battle with Mama", cost: 180 }
      ],
      prompts: ["Coolest quest", "Something brave", "Something outside", "Something funny", "Build artifact"],
      readingGoal: 20
    }
  }
};
