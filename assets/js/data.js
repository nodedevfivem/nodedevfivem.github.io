/*
  NODE Development: project data
  -------------------------------------------------------------
  Once the backend (apiBase) is connected, projects are managed in the
  admin panel and this list is only used if the backend can't be reached.

  repo:      "owner/name" of the GitHub repo that holds the Releases.
             The site reads the latest version, changelog, download
             link and download count from it automatically.
             If a repo name is wrong or private, the site falls back
             to the version/date/downloads written here.
  platform:  "windows" | "android" | "fivem" | "games"
  status:    "released" | "development" | "planning"
*/
window.NODE_CONFIG = {
  // Address of your node-api Cloudflare Worker, e.g. "https://node-api.yourname.workers.dev"
  // Leave empty to show the built-in project list below.
  apiBase: "https://node-api.nodedevelopmentfivem.workers.dev",
  githubUser: "nodedevfivem",
  discordInvite: "nDNpeZGPjC",
  // Owner-only Node Social Command Center (protected by its own login)
  commandCenterUrl: "https://nodedev-dr3.pages.dev/app",
  // Type this anywhere on the site to open the owner console
  adminSecret: "nodeadmin"
};

window.NODE_PLATFORMS = {
  windows: { name: "Windows", plural: "Windows apps", page: "software.html?platform=windows" },
  android: { name: "Android", plural: "Android apps", page: "software.html?platform=android" },
  fivem:   { name: "FiveM",   plural: "FiveM scripts", page: "fivem.html" },
  games:   { name: "Games",   plural: "Games", page: "games.html" }
};

window.NODE_PROJECTS = [
  {
    slug: "node-browser",
    name: "NODE Browser",
    platform: "windows",
    status: "released",
    repo: "nodedevfivem/NODE-Browser",
    tagline: "Modern browsing, NODE powered.",
    description: "A free Windows web browser built for people who game. NODE Game Sense spots supported games and quiets background tabs while you play, so your frames go to the game and not the browser.",
    features: [
      "NODE Game Sense: automatic game detection with a performance preset",
      "Works with FiveM, GTA V, Valorant, CS2, Apex Legends, Fortnite and Roblox",
      "Add your own games (up to 16 executables per profile)",
      "Tab suspension that leaves active, pinned and audio tabs alone",
      "Profiles, split-screen browsing, tab groups and a download manager",
      "Built-in NODE Shields, NODE Notepad and NODE Sound Booster",
      "Verified automatic updates from GitHub"
    ],
    requirements: ["Windows 10 or 11 (64-bit)", "Microsoft Edge WebView2 Runtime"],
    version: "0.11.0", date: "2026-10-15", downloads: 21
  },
  {
    slug: "node-buzz",
    name: "NODE Buzz",
    platform: "windows",
    status: "released",
    repo: "nodedevfivem/NODE-Buzz",
    tagline: "Connect. Chat. Express yourself.",
    description: "A free desktop messenger for chatting with friends, with the classic BUZZ that shakes their window. Themes, animated profile pictures and beta voice calls come built in.",
    features: [
      "Private and group chats with typing indicators and unread counts",
      "Classic BUZZ alerts with window shake and sound",
      "Friends list, requests and status (Available, Away, Busy, Invisible)",
      "Beta voice calling with mute and microphone selection",
      "12 colour themes, custom wallpapers and animated GIF/WebP avatars",
      "Compact buddy-list mode or a wide chat layout",
      "Signed automatic updates from GitHub"
    ],
    requirements: ["Windows 10 or 11 (64-bit)", "4 GB RAM and 1 GB free storage recommended", "A free NODE Buzz account", "Microphone and speakers for voice calls", "Microsoft Edge WebView2 Runtime for voice calls"],
    version: "0.4.21", date: "2026-10-19", downloads: 15
  },
  {
    slug: "node-tv",
    name: "NODE-TV",
    platform: "windows",
    status: "released",
    repo: "nodedevfivem/NODE-TV",
    tagline: "Your entertainment couch.",
    description: "Watch live TV from around the world, including Philippine channels, on a retro wooden TV. Browse by region or category, keep favourites and jump back to what you watched last.",
    features: [
      "Worldwide and Philippine channels, by region or category, with search",
      "Favourites, recently watched and a program guide where available",
      "Fullscreen with or without the TV frame, plus keyboard shortcuts",
      "Eight themes, CRT effects and adjustable static sound",
      "Accounts with sign-in, password recovery and an access dashboard",
      "SHA-256 verified updates from GitHub"
    ],
    requirements: ["Windows 10 or 11 (64-bit)", "4 GB RAM (8 GB recommended)", "5 Mbps internet, 10 Mbps for HD", "A NODE TV account, activated by an admin"],
    version: "0.1.18", date: "2026-10-24", downloads: 9
  },
  {
    slug: "node-pc-autoshutdown",
    name: "NODE PC Shutdown Timer",
    platform: "windows",
    status: "released",
    repo: "nodedevfivem/NODE-PC-Shutdown-Timer",
    tagline: "Shut down on schedule.",
    description: "A small Windows utility that turns your PC off when you tell it to. It uses Windows Task Scheduler, so a scheduled shutdown still happens after you close the app.",
    features: [
      "Schedule by date and time, or use quick presets",
      "Cancel or reschedule any time",
      "Lives in the system tray",
      "Optional reminders and wake-from-sleep",
      "Safer force-close controls",
      "Updates checked with SHA-256 and RSA-signed manifests"
    ],
    requirements: ["Windows 10 or 11"],
    version: "1.0.3", date: "2026-10-16", downloads: 3
  },
  {
    slug: "node-player-android",
    name: "NODE-Player Mobile",
    platform: "android",
    status: "released",
    repo: "nodedevfivem/NODE-Player-Mobile",
    tagline: "Listen and reminisce.",
    description: "An offline music player for the songs already on your phone. No account, no subscription, no ads: just your library, playlists and background playback.",
    features: [
      "Plays local audio with no internet or account",
      "Scans your music folders and imports MP3s from Downloads",
      "Browse by songs, artists and albums, with search and sorting",
      "Favourites, playlists and custom song names",
      "Shuffle, repeat and a mini player",
      "Lock-screen and Bluetooth controls",
      "In-app update checks from GitHub"
    ],
    requirements: ["Android 10 or newer (Android 11+ recommended)", "2 GB RAM", "About 66 MB plus space for your music"],
    version: "0.1.2", date: "2026-10-21", downloads: 3
  },
  {
    slug: "node-livery-studio",
    name: "NODE Livery Studio",
    platform: "fivem",
    status: "development",
    repo: "",
    tagline: "Restyle any vehicle's livery.",
    description: "A livery studio for FiveM servers that lets players change the livery on any vehicle.",
    features: ["Works with any vehicle that supports liveries", "Built for FiveM servers"],
    requirements: ["A FiveM server"],
    version: "", date: "", downloads: 0
  },
  {
    slug: "strike-one",
    name: "Strike One",
    platform: "games",
    status: "development",
    repo: "nodedevfivem/strikeone",
    site: "https://strikeone.pages.dev",
    tagline: "60 players. One island. One winner.",
    description: "A futuristic battle royale for PC. Drop from the plane, loot, and outlast up to 59 others in solo, duo or squad matches. Official release is planned for mid-January 2027.",
    features: [
      "Up to 60 players or 15 squads per match",
      "Solo, duo and squad modes",
      "Eight operators, from Recon to Heavy",
      "Plane drop, parachute and enterable buildings",
      "Low, Medium and High graphics for budget PCs",
      "Online matches run on NODE servers"
    ],
    requirements: ["Windows 10 or 11", "Internet connection"],
    version: "", date: "", downloads: 0
  },
  {
    slug: "open-world-rp",
    name: "Open-world RP",
    platform: "games",
    status: "planning",
    repo: "",
    tagline: "A Philippine city to live in.",
    description: "An open-world multiplayer roleplay game set in a Philippine-inspired city, for Windows PC and Android. Jobs, cars, a character creator and a living city, with 32 to 64 players per server.",
    features: ["Character creator", "Police, EMS and mechanic jobs", "Side jobs like farming", "PC and Android"],
    requirements: [],
    version: "", date: "", downloads: 0
  }
];

/* Shown on the Updates page if GitHub can't be reached */
window.NODE_FALLBACK_RELEASES = [
  { slug: "node-tv", version: "0.1.18", date: "2026-10-24", notes: "Fixed updater repair and GitHub release detection. Added a required-update screen." },
  { slug: "node-tv", version: "0.1.16", date: "2026-10-24", notes: "Maintenance release." },
  { slug: "node-player-android", version: "0.1.2", date: "2026-10-21", notes: "Added in-app update notifications." },
  { slug: "node-buzz", version: "0.4.21", date: "2026-10-19", notes: "Latest NODE Buzz release." },
  { slug: "node-pc-autoshutdown", version: "1.0.3", date: "2026-10-16", notes: "Latest Shutdown Timer release." },
  { slug: "node-browser", version: "0.11.0", date: "2026-10-15", notes: "Added NODE Game Sense." }
];
