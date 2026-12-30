/* Project content — copy taken from matthieuc.com.
   `screen` renders a placeholder app screen inside the phone mockup
   (real assets aren’t included, so the image space is reserved with a mockup). */
window.PROJECTS = [
  {
    id: "vibe-coding",
    page: "lab",
    badge: "Showcase",
    image: "images/lab-crate.webp?v=2",
    imageDark: "images/lab-crate-dark.webp?v=2",
    name: "The Lab",
    year: "2026",
    tagline: "Designing by building",
    description:
      "A few things I’ve designed and built end-to-end, in code.",
    accent: "#111111",
    role: "Designer & builder: end-to-end, from concept to shipped product",
    team: "Solo",
    // Hover preview on the feed card: Cabin's iPhone recordings play inside the
    // phone of the card image. `screen` = the screen's box in % of the image
    // (left, top, width, height), measured on images/lab-crate.webp.
    preview: {
      name: "Cabin",
      screen: [32.617, 13.021, 34.766, 133.94],
      v: 3,   // cache-buster for the clips below
      clips: [
        { label: "Crate", src: "media/cabin-crate" },
        { label: "Album", src: "media/cabin-album" },
        { label: "Now Playing", src: "media/cabin-nowplaying" },
        { label: "Map", src: "media/cabin-map" },
      ],
    },
    overview:
      "Prototyping in code closes the gap between design and product: faster validation, higher-fidelity decisions, and a real feel for constraints. This is a living collection of things I’ve designed and built myself, starting with this very portfolio.",
  },
  {
    id: "ornikar",
    page: "ornikar",
    badge: "Case study",
    image: "images/ornikar.webp",
    imageDark: "images/ornikar-dark.webp",
    name: "Ornikar",
    year: "2026",
    tagline: "Smart lesson planning & tracking",
    description:
      "An onboarding that builds your lesson schedule from day one, with a dashboard to monitor upcoming sessions, progress and make adjustments on the go.",
    accent: "#5b2a63",
    screen: "conduite",
    role: "Product designer: UX Designer, Usability Tester, Visual design, Small prototype",
    team: "1 PM, 2 Engineers, 1 Product Designer",
    // Hover preview on the feed card: the same phone, its screen moving through
    // the new flow. Overlays are card-sized and repaint only the phone.
    preview: {
      name: "Ornikar",
      overlay: true,
      stills: [
        { label: "Entry card" },
        { label: "Progress", src: "images/feed-ornikar-2.webp" },
        { label: "My Journey", src: "images/feed-ornikar-3.webp" },
      ],
    },
    overview:
      "Ornikar disrupted the French driving school market by offering a more affordable and flexible alternative, but as the platform scaled, key friction points in the user experience were holding back engagement and conversion.",
  },
  {
    id: "alan",
    page: "alan",
    badge: "Showcase",
    image: "images/alan.webp",
    imageDark: "images/alan-dark.webp",
    name: "Alan",
    year: "2026",
    tagline: "Digital detox, gamified",
    description:
      "A new experience that helps Alan users build healthier screen habits through personalized goals, a visual progress map, quizzes and a reward system built on berries and badges.",
    accent: "#1a6be0",
    screen: "alan",
    role: "Product designer: UX Designer, Visual design, Prototype",
    team: "1 PM, Engineers, 1 Product Designer",
    // Hover preview on the feed card: the key screens, in the order a user meets them
    preview: {
      name: "Alan",
      stills: [
        { label: "Goal", src: "images/feed-alan-1.webp" },
        { label: "Dashboard", src: "images/feed-alan-2.webp" },
        { label: "Quiz", src: "images/feed-alan-3.webp" },
      ],
    },
    overview:
      "Alan wanted to help members build healthier relationships with their screens. The challenge was turning a hard, abstract goal (spending less time on your phone) into something motivating, playful and easy to stick with.",
  },
  // ---- Tools: skills I made, free to copy. Each card plays its demo while it's on
  // screen and has a "Copy prompt" capsule (script.js). `prompt` is what it copies;
  // `demo.items` are the clips (media/<src>.mp4 + .hevc.mp4) or stills it cycles through,
  // named by the glass tabs above the device.
  {
    id: "proximity-bloom",
    page: "tools/proximity-bloom",
    badge: "Skill",
    tool: true,
    image: "images/tool-proximity-bloom.webp",
    name: "Proximity Bloom",
    year: "2026",
    tagline: "A NameDrop glow, as a skill",
    description:
      "The animation Cabin plays when an album arrives from the Mac, packaged so Claude can build it in any SwiftUI app.",
    prompt:
      "Install the Proximity Bloom skill: download https://matthieuc.com/tools/proximity-bloom.zip and unzip it into ~/.claude/skills/, so that ~/.claude/skills/proximity-bloom/SKILL.md exists. Then read SKILL.md and tell me in a few lines what it can build for my app.",
    demo: {
      device: "iphone",
      v: 1,
      still: "images/bloom-received.webp",   // shown instead of the clips under reduced motion / Save-Data
      items: [
        { label: "Ambient Wave", src: "media/bloom-wave", poster: "images/bloom-wave-lock.webp" },
        { label: "Apple", src: "media/bloom-apple", poster: "images/bloom-lock.webp" },
        { label: "CRT", src: "media/bloom-crt", poster: "images/bloom-lock.webp" },
      ],
    },
  },
  {
    id: "device-showcase",
    page: "tools/device-showcase",
    badge: "Skill",
    tool: true,
    image: "images/tool-device-showcase.webp",
    name: "Device Showcase",
    year: "2026",
    tagline: "Present work like a keynote",
    description:
      "Your app on a MacBook or iPhone screen, glass tabs to switch sections and views, and a focus mode that folds them into a notch menu. Plain HTML, CSS and JavaScript.",
    prompt:
      "Install the Device Showcase skill: download https://matthieuc.com/tools/device-showcase.zip and unzip it into ~/.claude/skills/, so that ~/.claude/skills/device-showcase/SKILL.md exists. Then read SKILL.md and ask me what to showcase.",
    demo: {
      device: "mac",
      items: [
        { label: "Write", src: "images/studio-w-text.webp" },
        { label: "Topics", src: "images/studio-topics.webp" },
        { label: "Instagram", src: "images/studio-ig-museum.webp" },
        { label: "Reel", src: "images/studio-rl-evening.webp" },
      ],
    },
  },
];
