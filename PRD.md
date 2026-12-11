# Tamga — Product Requirements Document (PRD)

**Version:** 1.0 (draft for sign-off)
**Date:** 2026-12-06
**Event:** Zama Developer Program Mainnet Season 5 — Special Bounty: Confidential Gaming
**Deadline:** 14 December 2026, 23:59 AOE. ⏳ CONFIRM the submission form link on Zama's Season 5 page before the final day.
**Story source:** `TAMGA_Story_Bible.pdf` (Draft 2). This PRD implements that story. Where the two disagree, the story bible decides the narrative and this PRD decides the build.
**Where this file lives:** the repository root (`mynuclearcode/tamga/PRD.md`).

Unverified facts are marked `⏳ VERIFY`. Check each one before relying on it.

---

## 0. How to read this document

| Reader | Sections |
|---|---|
| Frontend developer | 1–4, 5 (full), 6, 7, 12, 14 |
| Contract developer | 1–3, 8, 9, 14 |
| Backend developer | 1–3, 10, 11, 14 |
| Art and audio | 5.1, 5.2, 13 |
| Producer (scope, schedule, submission) | 1, 2, 14, 15, 16, 17 |

Section order follows build priority: **the UI comes first (§5)**, then the systems behind it (§6–11), then the plan (§14).

---

## 1. Product summary

**Tamga** is a 2D pixel-art story adventure in five chapters, set in Vitrea, a winter city where a grieving ruler has made everything glass. Purses, crates, dice, ballots and gift boxes must all be transparent, so nobody can bluff, surprise anyone or keep anything private. Wren, a seventeen-year-old courier, inherits the Tamga Ring. It presses a *tamga*, a brass mark that turns wax into a cipher seal. Anything under a tamga can be played with, added up and compared without anyone opening it, and when it is broken in public, anyone can check the result is genuine.

Each chapter brings back one kind of game that glass destroyed. Each of those games runs on **Zama's FHEVM on Sepolia**: its hidden state is encrypted onchain, its chance is drawn onchain, and its reveals are verified onchain. The city is an allegory of a public blockchain, and the tamga is FHE. The closing motto, *"Nothing peeked, everything proven,"* is the bounty brief in five words.

### 1.1 Why the name
A tamga is the seal-mark that Turkic and Mongol steppe clans stamped on their property. It is a single real word, short, easy to say in any language, and it literally means a seal. No game with this name turned up on Steam, itch.io or among web3 projects in a search on 2026-12-06. ⏳ VERIFY trademark, domain and X handle before the video and X post.

### 1.2 Goals (bounty)
1. **All five chapters can be played end to end**, with every chapter's sealed game running on Sepolia with encrypted state, onchain randomness and a verified reveal.
2. **The judging criteria, met in the product itself:**
   - **Gameplay and UX:** a story people want to finish, and encryption that feels physical (seals, lamps, wells), not technical.
   - **Confidentiality design:** every game states what is sealed and why the game breaks under glass.
   - **Fairness:** every random draw comes from a Moon Well (`FHE.randEuint*`), and every reveal carries Ledger's VERIFIED stamp, backed by `FHE.checkSignatures` and a transaction link.
   - **Functionality:** a full round of every game is playable on Sepolia.
   - **Code quality:** one shared contract pattern, tested, documented.
3. **Friction-free entry:** play as a guest in one click, or sign in with an email for an embedded wallet. No browser extension is needed, and there is no wallet popup on every move.
4. **A 3-minute video** told through the story (§16).

### 1.3 Non-goals (v1)
- A full game engine. Phaser handles the viewport. Combat, physics puzzles and procedural levels are out.
- Mainnet, real money, or a token with value. All stakes are play tokens on Sepolia.
- The flashback interludes, the multiplayer Night Market hub, sealed post, New Game+ and the Sideline booth. These are post-deadline ideas (story bible §8, §9, §11).
- Native mobile apps. The web build is responsive and touch-capable.
- Voice acting.

---

## 2. Locked decisions

| # | Decision | Why |
|---|---|---|
| D1 | Title **Tamga**. In-world terms: a *seal* is the wax closure, a *tamga* is the mark that makes it a cipher seal. | Story bible §3.2 |
| D2 | **Frontend: Vite + React + TypeScript for screens and overlays; Phaser for the gameplay viewport only.** | No server rendering needed; Phaser handles sprites, camera and input; React handles UI |
| D3 | **Contracts: Hardhat, from Zama's `fhevm-hardhat-template`.** | Zama's official tooling, mock FHE for fast tests, the documented Sepolia path |
| D4 | **Accounts: Privy embedded wallet (email or Google login) for signed-in players; guest mode with a browser-generated wallet.** ⏳ VERIFY Privy's Sepolia support and the option to sign without a confirmation dialog. | One-click play; no popup per move |
| D5 | **Backend: Node.js (Fastify + TypeScript) with MongoDB Atlas.** Stores users, guest sessions, cloud saves, faucet drips and friend-seat invites. | User requirement; a small, typed API |
| D6 | **Art: free asset packs, recoloured into Tamga's two palettes**, with every licence recorded. | User decision; §13 |
| D7 | Wren is a fixed protagonist, not player-named. | The ending depends on who she is |
| D8 | Chapter 4 is stealth (**Lanternfall**), then the **Appraisal** duel. | Story bible §14 |
| D9 | Story mode plays against **onchain NPCs**: NPC secrets and hidden choices are drawn and computed onchain, so even the developers can't peek. One game, **the Tidegate**, also lets a friend take the inspector's seat by invite link. | Story bible §11.7–11.8 |
| D10 | Pixel canvas **320×180**, scaled by whole-number multiples, never smoothed. | Crisp pixels at every size |
| D11 | **No "FHE" wording in story UI.** The story uses the in-world vocabulary. Technical terms appear only in Ledger's codex footnotes, the README and the "under the hood" drawer. | The judges' UX criterion: encryption should feel simple |
| D12 | Play-token stakes and gifts use an **ERC-7984 confidential token, "Wax" (cWAX)**, from `@openzeppelin/confidential-contracts`. | Payouts can be private too (story bible §5) |
| D13 | **Local-first saves**: progress is written to the browser first and synced to the API when a session exists. | The game works even if the API is asleep |

---

## 3. Players and principles

### 3.1 Players
- **The judge:** has about five minutes. Must reach a sealed game within 60 seconds of landing, see a verified reveal, and understand why it needed encryption. Gets a **"Judge's path"** button on the main menu (§5.3) that jumps to Chapter 1's sealed game with a guest wallet already funded.
- **The story player:** plays the whole game in 45–75 minutes across sessions.
- **The friend:** opens an invite link and plays the Tidegate inspector in under a minute, as a guest.

### 3.2 Design principles (every UI decision traces back to one)
1. **Glass is cold, a tamga is warm.** Transparent things are pale blue and show their insides. Sealed things are brass and wax and show nothing. This rule is never broken (§5.1).
2. **Every reveal is a ceremony.** The same bell, the same wax break, the same VERIFIED stamp, and the same link, in every game.
3. **Waiting is part of the world.** Chain latency is shown as world events: the wax is cooling, the bell-ringer is climbing the tower. A raw spinner never appears.
4. **The game works before the chain does.** Every screen runs on a mock engine first (Phases 1–8). The chain replaces it behind the same interface (Phase 12).
5. **Readable first.** Pixel art is the frame. Body text stays large and legible, and a text-size setting exists.

---

## 4. Repository layout

npm workspaces, one repository, named `tamga`.

```text
tamga/
  PRD.md
  README.md
  docs/                      # architecture.md, contracts.md, tx-hashes.md, judging.md, asset-licences.md
  apps/
    game/                    # Vite + React + Phaser client
      public/assets/         # backgrounds/ characters/ portraits/ environments/ icons/ items/ maps/ ui/ audio/ fonts/
      src/
        app/                 # boot, screen machine, overlay stack, providers
        screens/             # MainMenu, ChapterSelect, WorldMap, Gameplay, ChapterComplete, Credits
        overlays/            # Dialogue, Inventory, Codex, Pause, Settings, Confirm, ItemInspect
        components/          # ui primitives and game components (§5.12)
        sealed/              # sealed-table UI kit and the six game boards (§5.11)
        phaser/              # Phaser game config, scenes, bridge (event bus)
        engine/              # SealedGameEngine interface, MockEngine, ChainEngine
        state/               # store, persistence, sync
        wallet/              # Privy, guest wallet, funding
        fhe/                 # Zama relayer SDK wrapper
        styles/              # tokens.css, fonts.css, reset.css
    api/                     # Fastify + MongoDB service
      src/ routes/ db/ auth/ faucet/ tables/
  packages/
    contracts/               # Hardhat (from fhevm-hardhat-template)
    content/                 # story data: chapters, locations, scenes, dialogue, items, codex, NPCs
    shared/                  # TypeScript types, ABIs, Sepolia addresses
```

---

## 5. UI specification (built first)

### 5.1 Visual identity

**Canvas and scaling.** All pixel art is authored for a 320×180 canvas. The game picks the largest scale at which 320×180 fits the window, and fills the rest of the window with more view (up to 640×360), not a border. Settings can fix a whole-number scale for sharper pixels. Use CSS `image-rendering: pixelated`, and Phaser `pixelArt: true` and `roundPixels: true`.

**Two palettes.** ⏳ STYLE: final hex values are fixed in Phase 1 from the recoloured packs.

| Token group | Use | Character |
|---|---|---|
| `--glass-*` (≈10 colours) | Transparent objects, the Bureau, cold light | Pale cyan, blue-white, steel |
| `--candle-*` (≈10 colours) | Tamga seals, warm light, the restored city | Brass, amber, oxblood wax, ember orange |
| `--ink-*` (≈6 colours) | Text, frames, shadows | Near-black to parchment |
| `--state-*` | Locked, available, in progress, completed, danger, verified | Each paired with an icon or pattern, never colour alone |

The palette drifts by chapter: Chapter 1 is mostly glass, and Chapter 5 is mostly candle. Each chapter's record holds its own palette weighting (§7.2).

**Type.** ⏳ VERIFY the licences (both are expected to be SIL OFL).
- Display and headings: **Pixelify Sans**.
- Labels, buttons and HUD: **Silkscreen**, uppercase, at a minimum of 8 px on the base canvas (16 px at 2×).
- Dialogue and long text: **Pixelify Sans** regular, at least 16 CSS px at the default text size. A text-size setting gives 1×, 1.25× or 1.5×.

**Frames and panels.** 9-slice pixel frames (8 px corners) in three styles: **glass** (thin, pale, slightly transparent), **parchment** (warm, for dialogue and inventory) and **brass** (for sealed-game tables). Panels use a 1-px inner highlight and a hard 2-px drop shadow. No blur, no gradients, no glassmorphism. The joke writes itself, and we don't make it.

**Buttons (`PixelButton`).** Four states drawn as sprites: idle, hover (raised 1 px plus a highlight), pressed (down 1 px, no shadow) and focus (a 2-px dashed candle-gold outline that is always visible during keyboard or controller navigation). Disabled buttons are dimmed and show a small lock glyph.

**Motion.** Steps, not easing: sprite frames at 8–12 fps and screen wipes in 6–8 discrete steps. With reduced motion on, wipes become cuts and idle animations stop, but the reveal ceremony keeps its stamp.

### 5.2 The glass-vs-tamga rule in UI
- A **glass** element shows its content: a number inside a translucent box.
- A **sealed** element shows a brass tamga on wax with a 4-frame pulse, and **never** shows its content, not even as a placeholder or tooltip.
- **Reading by your own lamp** (private decryption) draws a small warm lamp glow around the sealed element, and the value appears inside the glow, on this player's screen only.
- **Unsealing in the Square** (public reveal) is a full ceremony (§5.11).

### 5.3 Main Menu
- **Landing page (before the menu):** fills the window and scrolls. The hero has the logotype, one sentence, **Start the game**, and Tamsin and Wren talking on a broken wall above night-time Vitrea. Below, "How does it work?" and the five chapters as cards, right and left, while the sky goes from glass to candlelight. `?judge=1` and friend invites skip it.
- **Background:** a parallax view of Vitrea at night with 3 layers, slow snowfall and the Spire glinting. Over the course of the game, curtains appear in windows according to the player's furthest completed chapter.
- **Title:** the TAMGA logotype in brass, with the tamga mark beside it.
- **Buttons:**
  - **New Game** starts the Prologue. If a save exists, it confirms first.
  - **Continue** loads the last save. It is disabled, with a tooltip, when no save exists.
  - **Chapter Select**.
  - **Judge's Path** opens Chapter 1's sealed game directly, with a guest wallet and a short explainer card.
  - **Settings**.
  - **Credits**.
- **Corner badges:** "Sepolia testnet" and the account chip (guest name or signed-in name, plus the wallet balance in a tiny brass counter).
- **First visit:** a one-screen choice: **Play as guest** or **Sign in**, with a single sentence on what each means (§11). It can be changed later in Settings → Account.

### 5.4 Chapter Select
- The five chapters sit on one continuous illustrated scroll, a strip of Vitrea from the Lower Ring to the Spire, with a candle path linking the cards. The path lights up as chapters complete.
- **A `ChapterCard` contains:**
  - the chapter number (I–V) and title
  - card art (a 96×54 crop of the chapter's key background)
  - a one-line description from the content data
  - a state badge
  - a progress bar (objectives completed / total)
  - the seal on Tamsin's letter that the chapter opens (empty wax, or a pressed tamga)
- **States:**
  - **Locked:** frosted glass over the art, a padlock, and the text "Complete Chapter N−1".
  - **Available:** a gentle candle glow.
  - **In progress:** a progress bar and a "Resume" button.
  - **Completed:** a pressed tamga and "Replay".
- The Prologue is a small card before Chapter I and is always available.
- A new game unlocks only the Prologue and Chapter I. Completing chapter N unlocks N+1 (§7.4).
- **Mobile:** cards stack vertically, and the scroll becomes a vertical path.

### 5.5 World Map
- **Map:** a 640×360 illustrated map of Vitrea, drawn at 2× the canvas size and scrollable. Drag, arrow keys or the stick pan it; pinch or wheel zooms between 1× and 2×, at whole-number steps only.
- **Five wards:** the Lower Ring, Brinehook Docks, the Millreach, the Glass Spire, and "the City" (Chapter 5, which spans the whole map).
- **`MapLocation` markers** for each location in the content data:
  - undiscovered (hidden)
  - discovered but locked (frosted)
  - available
  - current (Wren's portrait pin)
  - has-objective (a small wax drop)
  - has-sealed-game (a brass tamga)
- **Location panel** (side panel on desktop, bottom sheet on mobile): art thumbnail, name, ward, objectives here, collectibles found (x / y), and **Travel**. Travel is allowed only between discovered locations and plays a 6-step courier-walk wipe.
- **Night counter:** the corner shows "Nights to Midwinter: N", the story's clock, driven by chapter progress.
- **Chapter 5:** every ward lights up, and a dotted courier route links the gift deliveries.

### 5.6 Gameplay screen
**Viewport.** The Phaser canvas is 320×180 at integer scale, side-scrolling. It shows parallax backgrounds (3 layers), a ground and platform tile layer, and Wren as a 16×32 sprite with idle, walk, run and interact animations. NPCs are 16×32 with idle animations and a speech-bubble indicator. Interactables are highlighted with a 1-px candle outline when Wren is in range.

**HUD.** The HUD is a DOM overlay scaled with the canvas. It never covers the middle 60% of the view.
- **Top left:**
  - **Nerve** (health), 5 pips. Nerve drops when Wren is spotted in Lanternfall or caught in a failed bluff, and refills at rest points. Running out restarts the scene, never the chapter.
  - **Lamp oil** (stamina), a bar. Running uses it, and some sealed-game actions spend it (for example a wick reading in Chapter 1). It refills over time.
- **Top right:** the objective tracker (the current objective, with a 1-line hint toggle).
- **Bottom right:** shortcuts for Inventory (I), Map (M) and Pause (Esc), each with its key or button glyph for the current input device.
- **Toasts:** collectible found, objective updated, codex page added, and sealed-game events. They stack top-centre and auto-dismiss after 3 s.

**Interaction.**
- In range of an object or NPC, a context prompt appears ("E Talk", "E Inspect", "E Sit at the table").
- Inspecting opens the **ItemInspect** overlay (art, name, Ledger's one-line note).
- Talking opens **Dialogue** (§5.7).
- Sitting at a sealed table opens that chapter's **sealed-game board** (§5.11) over the dimmed viewport.

**Input.**
- **Keyboard:** WASD or arrows to move, Shift to run, E or Space to interact, I, M, Esc.
- **Gamepad:** the standard mapping, shown with button glyphs.
- **Touch:** a left-thumb d-pad and right-thumb A/B buttons. On phones in portrait, a "turn your phone" card appears.

**Engine boundary.** React talks to Phaser only through a typed event bus (`phaser/bridge.ts`):
- React to Phaser: `scene:load`, `player:freeze`, `player:unfreeze`, `npc:emote`.
- Phaser to React: `interact`, `zone:enter`, `zone:exit`, `collectible:pickup`.

Phaser never touches game state directly. This is the integration boundary the original UI brief asked for.

### 5.7 Dialogue
- **Layout:** a parchment box along the bottom third, with a 48×48 portrait on the left (and on the right for the second speaker in two-person scenes). The speaker's name sits on a brass tab.
- **Text:** a typewriter reveal at about 40 characters per second. Pressing the interact key once completes the line, and pressing again advances. A ▼ indicator pulses when the line is complete.
- **Long text:** paginates automatically at the box's line limit. The box never scrolls.
- **Choices:** 2–4 `DialogueChoice` buttons, navigable by keyboard or controller. Choices can be gated by an inventory item, a flag or a completed objective, and gated choices show the requirement greyed out.
- **History:** H opens a scrollable log of the scene so far.
- **Data-driven:** scenes are graphs of nodes in the content package (§7.3). Nodes support multiple participants, branching, flags, item grants and removals, objective updates, codex unlocks, camera cues for Phaser, and a `startSealedGame` action.
- **Story rule:** dialogue never calls the cryptography by name (D11).

### 5.8 Inventory
- **Layout:** an overlay with a parchment frame. A category rail (Key Items, Letters, Tools, Collectibles, Wax) sits beside a 6×4 grid of 16×16 icons at 2×, with a detail pane showing larger art, name, description, quantity and the "Use" or "Inspect" action.
- **Equipment slots (2):** **Ring** (the Tamga Ring, always equipped after the Prologue) and **Lantern** (Chapter 4).
- **Empty state:** "Your satchel is empty. Couriers travel light."
- **Tamsin's Letter** is a key item with its own view: five wax seals on the envelope. Opened seals show their fragment text, and the fifth shows only "Addressed to Orrin Vale." In Chapter 5 this is where the player can try to open the last seal (§5.11, Gift Ring).
- **The Wax balance** (cWAX) appears in the Wax category as a sealed coin purse. Its amount shows only when the player reads it by their own lamp. The confidential balance is decrypted for this player only.

### 5.9 Pause menu
- **Options:** Resume, Inventory, World Map, Codex, Settings, Save Game, Main Menu.
- **Leaving with unsaved progress** opens a confirm dialog: "Leave without saving? Your last save was N minutes ago." with **Save and leave**, **Leave** and **Cancel**.
- A sealed game in progress is never lost by pausing. Its state lives onchain, and the board reopens where it was (§6.4).

### 5.10 Settings
- **Audio:** master, music and effects sliders (0–100, in steps of 10).
- **Display:** pixel scale (auto, or a fixed 2×–6×), fullscreen, and a screen-shake toggle.
- **Text:** text size (1×, 1.25×, 1.5×) and text speed (slow, normal, instant).
- **Motion:** reduced motion on, off, or following the system setting.
- **Controls:** a read-only binding chart for keyboard, gamepad and touch.
- **Account:** guest or signed-in status, upgrade a guest to an account, export the guest key (with a warning), sign out, and wallet balance plus a "Top up" button (the faucet, §10.4).
- **Under the hood:** a toggle that shows small transaction links and contract names on sealed boards. It is off by default and turned on for the Judge's Path.
- **Reset settings** asks for confirmation.
- **Persistence:** settings save to `localStorage` immediately, and sync to the API when a session exists.

### 5.11 Sealed-game boards

**Shared kit (`sealed/kit`).** Every board is built from these components:

| Component | What it does |
|---|---|
| `TamgaToken` | A sealed value: wax, the brass mark and a pulse. Props: `size`, `state` (sealed, reading, revealed). |
| `LampReading` | A private-decrypt affordance. It shows "Read by your own lamp", spends Lamp oil if the rules say so, and displays the value inside the glow. |
| `UnsealCeremony` | Public reveal in four steps: bell → wax cracks (6 frames) → the value appears → Ledger's VERIFIED stamp with an optional tx link. Its pending stages are named in-world (§3.2 principle 3). |
| `MoonWellDraw` | Shows that a value came from onchain chance ("Drawn from the Moon Well · block N"). |
| `SealedHand` | A row of tamga tokens for a player's hidden holdings. |
| `TableSeat` | A seat with a portrait, a name, the seat type (player, NPC or friend) and a turn indicator. |
| `TurnBanner` | Shows whose turn it is, and when the board is waiting for a reveal. |
| `UnderTheHood` | A collapsible drawer listing the contract, function names, handle counts and tx links. Visible only when the setting is on. |
| `GlassModeButton` | A post-deadline "replay under glass" button. Present but hidden behind a flag in v1. |

**Board 1: the Long Wick (Chapter 1).**
- **Layout:** the great iron lantern in the centre, with the wick shown as a sealed brass coil and a pot counter. The crowd's NPC seats run around the bottom. Wren's actions are **Buy a spark** (costs 1 Wax) and **Read the wick** (costs Lamp oil; shows a band: long, burning low, or embers).
- **After each spark:** a short "still burning…" or a BURST ceremony.
- **On a burst:** the full burn log is unsealed as a scroll.

**Board 2: the Tidegate (Chapter 2).**
- **Layout:** three gates in sequence. The packing step uses a crate with slots for goods plus the hidden contraband item, and the result is sealed. The declaration is a public slate on which Wren writes "4 apples".
- **Turn:** the inspector (Grell, or a friend) chooses Wave, Bribe or Inspect. An inspection runs a one-bit ceremony: HONEST or LIED.
- **Scoreboard:** fines and compensation.
- **Friend mode:** an invite panel with a link and code, and the seat shows the friend's guest name.

**Board 3a: Granary Nights (Chapter 3).**
- **Layout:** the glass granary is drawn opaque once sealed. Six household seats each have a sealed take token. Wren's take is set with a slider (0–10 sacks) and then sealed.
- **Each morning:** a bell ceremony reveals one bit (SURVIVED or STARVED) and a stock band (plenty, low, critical) drawn as the granary's light.
- **Five nights.** Starvation offers a retry.

**Board 3b: the Lantern Vote (Chapter 3).**
- Seven villager seats each cast a sealed ballot, and Wren casts hers.
- The count is unsealed as tally marks on the barn door. Ballots are never shown.

**Board 4a: Lanternfall (Chapter 4).**
- **Grid:** a 12×12 top-down floor plan, the one board that is not side-view. Wren's position is shown only on her own screen, through her own lamp. Wardens move openly.
- **Moves:** four arrow buttons that seal a direction.
- **Lanterns:** a lit lantern shows WARM or COLD on that warden's tile. Every fifth turn the great lens sweeps and reveals a quadrant on the map.
- **Capture:** a ceremony, after which Wren drops a floor (Nerve −1).
- **Floors:** 3.

**Board 4b: the Appraisal (Chapter 4).**
- **Layout:** two seats facing across a mirror table. On Wren's side she sees **Silas's card value** (granted to her) and her own card as an unopenable tamga. Mirror reflections of her own card are deliberately drawn blank.
- **Rounds:** 3. Actions are Offer trade, Refuse, and Blind swap.
- **Final ceremony:** both cards unseal together, and then Ledger's archive cutscene plays.

**Board 5: the Gift Ring (Chapter 5).**
1. **Formation:** eight seats around the Spire's Midwinter tree. Each one's name is sealed and drawn into the Well. The ring forms in batches, shown as "the Well is turning…".
2. **Assignment:** each player sees only their own receiver, by their own lamp.
3. **Gifts:** Wren's gift is a sealed Wax amount she chooses.
4. **Courier route:** this is the overworld delivery sequence (§5.5).
5. **Morning:** everyone seals a guess of who their giver is. The ring is then unsealed link by link around the tree, and the scores follow.
6. **The fifth seal:** on the Letter view (§5.8), "Open the last seal" sends a real user-decryption request. The relayer refuses because the ACL never granted it, and the board shows *"This seal is not addressed to you."* Players who never try get the hidden achievement "Never Peeked".

### 5.12 Component list

| Group | Components |
|---|---|
| Primitives | `PixelButton`, `PixelPanel` (glass, parchment, brass), `PixelSlider`, `PixelToggle`, `PixelTabs`, `Modal`, `ConfirmDialog`, `NotificationToast`, `Tooltip`, `KeyGlyph` |
| Shell | `ScreenRouter`, `OverlayStack`, `Wipe`, `BootLoader`, `AccountChip`, `TestnetBadge` |
| Menus | `MainMenu`, `FirstVisitChoice`, `SettingsPanel`, `Credits` |
| Chapters | `ChapterSelector`, `ChapterCard`, `LetterSealStrip`, `ChapterComplete` |
| Map | `WorldMap`, `MapLocation`, `LocationPanel`, `NightCounter`, `CourierRoute` |
| Gameplay | `GameViewport` (Phaser host), `GameHUD`, `HealthIndicator` (Nerve), `StaminaIndicator` (Lamp oil), `ObjectiveTracker`, `InteractPrompt`, `TouchControls` |
| Dialogue | `DialogueBox`, `CharacterPortrait`, `DialogueChoice`, `DialogueHistory` |
| Inventory | `InventoryGrid`, `InventoryItem`, `ItemDetail`, `EquipmentSlots`, `LetterView`, `WaxPurse` |
| Codex | `Codex`, `CodexPage` (Ledger's Noted pages) |
| Sealed | the kit in §5.11 and six boards: `LongWickBoard`, `TidegateBoard`, `GranaryBoard`, `LanternVoteBoard`, `LanternfallBoard`, `AppraisalBoard`, `GiftRingBoard` |

### 5.13 Chapter Complete
- **Layout:** full screen. "Chapter N — Complete", the chapter art, a 2–3 line summary from content, the objectives completed (x / y), collectibles found (x / y), time played, and the **Proof Card**: every sealed reveal in the chapter with its tx link. "Copy" copies the links, and "Save image" exports a 1200×630 PNG for the X post.
- **The letter beat:** the elder's letter-of-passage animation plays. The seal on Tamsin's letter cracks and the fragment appears (story bible §6).
- **Buttons:** **Next Chapter** and **Return to Chapter Select**.
- **Effect:** completing the chapter writes progress and unlocks the next chapter (§7.4).

### 5.14 Copy rules
*Changed on 10 December 2026, by the user's decision: plain language everywhere. These rules replace any older wording quoted elsewhere in this PRD.*
- **Plain, everyday English.** Short, natural sentences that a new player or a non-native speaker understands the first time. No riddles, no clipped lines, no old-fashioned words.
- **Invented words are few, and explained when they first appear:** Vitrea, the Glass Law (all privacy is banned), the Bureau (it enforces the law), seal (hides something from everyone), tamga (the mark on a seal), Moon Well (gives random results nobody can choose or see). Characters and places keep their names.
- **One word per idea, everywhere:** "coins" (not Wax), "lives" (not Nerve), "reveal" (not unseal), "look privately" (not read by your own lamp), "guards" (not wardens), "the Governor" (not the Glazier), "practice mode" (not stand-in), "test funds" (not purse, when it means Sepolia ETH).
- **The player always knows what to do.** Each scene ends by pointing to the next step, the HUD and map show it (`state/guide.ts`), and each game shows its goal, its rules and what stays hidden before it starts (`sealed/rules.ts`).
- The words FHE, ciphertext, handle, relayer and KMS appear only in the notes' "How it really works" lines, the Technical details drawer, the README and docs.
- Waits and errors say what is happening and what to do: "Waiting for confirmation", "The network is busy. Wait a moment, then try again."

### 5.15 Responsive targets

| Form factor | Canvas scale | Layout changes |
|---|---|---|
| Desktop ≥ 1280 px | 4×–6× | Full map with a side panel; inventory at grid 6×4 plus a detail pane |
| Tablet 768–1279 px | 3×–4× | Map with a bottom sheet; the HUD compacts to icons with values |
| Phone landscape | 2× | Touch controls; dialogue covers the bottom 40%; the inventory grid is 4×6 with details in a sheet |
| Phone portrait | 2× | Only the landing page is read upright. **Start the game** goes fullscreen and locks landscape where the browser allows it (Android); elsewhere (iPhone) the whole game is drawn turned a quarter clockwise. |

On touch screens every control is at least 44 px (map pins 34 px when zoomed out), and controls keep clear of the notch.

### 5.16 Accessibility
- Every interactive element can be reached by keyboard and controller, and focus is always visible.
- States never depend on colour alone (icons and patterns, §5.1).
- Text size, text speed and reduced-motion settings (§5.10). A pause button stops the motion on the landing page, the Main Menu and the ending.
- Messages stay for at least 5 seconds, longer while pointed at; problems stay until closed.
- Text is at least 4.5:1 against its background and is never cut off.
- Captions for all sound cues that carry meaning (bell = reveal, gong = capture).
- No timers on choices, except where a sealed game's rules require one, and those can be paused in story mode.

---

## 6. Game client architecture

### 6.1 Screens and overlays
- **Screen machine:** one active screen at a time: `boot → landing → menu → chapterSelect → worldMap → gameplay → chapterComplete`, plus `credits`. Transitions run through `Wipe`.
- **Overlay stack:** overlays push onto a stack (dialogue, inventory, codex, pause, settings, itemInspect, confirm, sealedBoard), and Esc pops the top. While any overlay is open, Phaser input is frozen.
- **Routing:** no URL router. A `?judge=1` query string boots straight into the Judge's Path, and `#dev` opens a design-system page in development builds only.

### 6.2 State
- A single store built on `useSyncExternalStore` (no state library), split into slices: `progress`, `session` (screen, chapter, location, position), `player` (Nerve, Lamp oil), `inventory`, `flags`, `settings`, `account`, `sealed` (live sealed-game sessions).
- **Actions** are plain functions. **Selectors** are memoised. Content data is read-only and imported from `packages/content`.

### 6.3 Persistence and sync (local-first)
- Every meaningful change (objective, item, chapter state, settings) writes to `localStorage` under `tamga:v1:*` within 250 ms, debounced.
- With a session (guest or account), the client `PUT`s the save to the API, debounced to 5 s and also flushed on pause and on save. Conflicts are resolved last-writer-wins on `updatedAt`, and a newer remote save on boot asks the player which save to keep.
- **Save slots:** 1 autosave plus 3 manual slots.

### 6.4 Sealed-game engine boundary
Every board talks to one interface, so Phases 7–8 run on a mock and Phase 12 swaps in the chain without touching the board UI.

```ts
interface SealedGameEngine<G extends GameId> {
  open(params: OpenParams<G>): Promise<TableRef>;          // create or join a table
  act(table: TableRef, action: Action<G>): Promise<ActResult>; // encrypt inputs, send tx
  readOwn(table: TableRef, what: OwnValue<G>): Promise<bigint | boolean>; // user decryption
  reveal(table: TableRef): Promise<RevealResult>;          // public decrypt + finalize tx
  subscribe(table: TableRef, cb: (s: TableState<G>) => void): Unsubscribe;
}
```

- **`MockEngine`** runs each game's rules in the browser with seeded randomness and fake delays matching Sepolia's typical timings, so the waiting states get designed and tested.
- **`ChainEngine`** uses viem, the wallet layer (§11) and the Zama SDK wrapper (§11.3).

### 6.5 Performance budget
- Initial load under 2.5 MB gzip, excluding audio. Each chapter's art and audio is lazy-loaded when the chapter starts.
- Sprite atlases are packed per chapter, 60 fps on a mid-range laptop at 4×, and no layout shift when the HUD appears.

---

## 7. Content and data model

### 7.1 Content rules
- **All story content lives in `packages/content`** as TypeScript data files validated by zod schemas in tests: chapters, locations, scenes (dialogue graphs), items, objectives, collectibles, codex pages and NPCs.
- **No component imports a specific chapter.** Screens render whatever the content says. This keeps the original brief's rule that content and UI stay separate. The difference from that brief is that the content is now the real story.
- **Exactly five chapters plus the Prologue** in the v1 configuration.

### 7.2 Types

```ts
type ChapterId = 'prologue' | 'ch1' | 'ch2' | 'ch3' | 'ch4' | 'ch5';
type ChapterStatus = 'locked' | 'available' | 'inProgress' | 'completed';

interface Chapter {
  id: ChapterId; number: 0 | 1 | 2 | 3 | 4 | 5; title: string; description: string;
  theme: string;                 // e.g. "Provable chance, private outcome"
  ward: WardId; art: { card: string; complete: string; palette: PaletteWeighting };
  locations: LocationId[]; objectives: ObjectiveId[]; collectibles: CollectibleId[];
  scenes: SceneId[]; sealedGames: GameId[];
  letterSeal?: { index: 1 | 2 | 3 | 4 | 5; grantedBy: NpcId; fragment: string | null };
  unlockCondition: { type: 'start' } | { type: 'chapterComplete'; chapter: ChapterId };
}

interface Location { id: LocationId; ward: WardId; name: string; mapPos: { x: number; y: number };
  scene: string; discoveredBy: Condition; objectives: ObjectiveId[]; sealedGame?: GameId; }

interface Scene { id: SceneId; participants: NpcId[]; start: NodeId; nodes: Record<NodeId, DialogueNode>; }
interface DialogueNode { speaker: NpcId | 'narrator'; text: string; portrait?: Expression;
  choices?: DialogueChoice[]; next?: NodeId; effects?: Effect[]; }
interface DialogueChoice { label: string; next: NodeId; requires?: Condition; effects?: Effect[]; }
type Effect = { give: ItemId; qty?: number } | { take: ItemId; qty?: number } | { flag: string; value: boolean }
  | { objective: ObjectiveId; status: 'active' | 'done' } | { codex: CodexId }
  | { startSealedGame: GameId } | { camera: CameraCue } | { completeChapter: ChapterId };

interface InventoryItem { id: ItemId; name: string; description: string; icon: string;
  category: 'key' | 'letter' | 'tool' | 'collectible' | 'wax'; stackable: boolean; }

interface GameState { currentChapter: ChapterId; currentScreen: ScreenId; currentLocation: LocationId;
  playerPosition: { x: number; y: number }; playerStats: { nerve: number; lampOil: number };
  inventory: Record<ItemId, number>; completedObjectives: ObjectiveId[];
  unlockedLocations: LocationId[]; flags: Record<string, boolean>; }

interface PlayerProgress { completedChapters: ChapterId[]; unlockedChapters: ChapterId[];
  collectedItems: CollectibleId[]; letterSealsOpened: number[];
  savedPosition: { chapter: ChapterId; location: LocationId; x: number; y: number };
  sealedResults: SealedResult[]; achievements: string[]; lastPlayed: string; }

interface SealedResult { game: GameId; chapter: ChapterId; table: string; outcome: string;
  reveals: { txHash: `0x${string}`; label: string }[]; at: string; }
```

### 7.3 Content volume (v1)

| Chapter | Locations | Scenes | Items | Collectibles | Codex pages |
|---|---|---|---|---|---|
| Prologue | 1 (Hask & Daughter) | 3 | 3 (Ring, Letter, glass slates) | 0 | 2 |
| I The Lamplit Market | 4 | 6 | 3 | 6 Wick Stubs | 3 |
| II Brinehook Docks | 5 | 7 | 4 | 5 Manifest Scraps | 3 |
| III The Millreach | 5 | 7 | 3 | 5 Grain Tallies | 3 |
| IV The Glass Spire | 5 | 7 | 3 (Lantern…) | 6 Archive Folios | 3 |
| V The Longest Night | 6 (all wards) | 8 | 2 | 0 | 2 |

Dialogue is written from the story bible. Each scene is 8–25 nodes, and the total is about 40 scenes.

### 7.4 Progression rules
- **A new game** unlocks the Prologue and Chapter I. Prologue completion is required before Chapter I can be marked complete.
- **A chapter completes** when all its *required* objectives are done. That always includes winning, or finishing, its sealed game: a loss retries the game, and the chapter never fails.
- **Completing chapter N:** status becomes `completed`, N+1 becomes `available`, the letter seal for N is opened, the curtains on the main menu update, and the Proof Card is stored.
- **Replaying** a completed chapter never relocks anything, and new sealed results are added to that chapter's Proof Card.

---

## 8. The sealed games (rules and onchain design)

Every game uses the same onchain pattern (§9.1). All randomness comes from `FHE.randEuint*` with power-of-two bounds. Every public reveal is two transactions: **act** (it calls `FHE.makePubliclyDecryptable` and emits `RevealRequested(revealId, handles)`), then **finalize** (`finalize(revealId, cleartexts, proof)` calls `FHE.checkSignatures`, applies the result and marks `revealId` used).

| Game | Chapter | Sealed | Revealed | NPC role onchain | Under glass it breaks because… |
|---|---|---|---|---|---|
| Long Wick | I | Wick length; each burn | "burning" or "burst" after each spark; the full log at the end | Crowd sparks are public NPC actions sent by the client's story script | Whoever sees the remaining length snipes the last spark |
| Tidegate | II | Crate contents | Honesty bit, on inspection only | Grell's choice is drawn onchain from his "suspicion" (`randEuint8` against a public threshold that the player's tells shift); a friend can take the seat | The inspector reads every crate |
| Granary Nights | III | Stock, regrowth, every take | Survived bit + stock band each morning | NPC takes = public personality base + `randEuint8(4)`, adjusted by public influence flags from dialogue, computed onchain | The visible board turns the commons into a race |
| Lantern Vote | III | Every ballot | The count only | NPC ballots are `randEuint8(16) < trust`, with trust a public score earned in the chapter | Voters vote as they are watched to vote |
| Lanternfall | IV | Wren's x, y; her move directions | Lantern warm/cold bits; quadrant every 5th turn; capture bit | Warden patrols are public, deterministic routes | Her position would be readable |
| Appraisal | IV | Both cards | Silas's per-round action bit; both cards at the end | Silas's policy is computed homomorphically from the card he can "see" (Wren's) against a threshold; only his resulting action is revealed | Each player would read their own card |
| Gift Ring | V | The ring; each gift's Wax amount; guesses | Each giver's own receiver (privately); the ring and scores in the morning | NPC seats are contract-held seat ids; their gifts and guesses come from onchain random draws | Everyone would see who is buying for them |

**Size limits.** Keep each transaction within the HCU budget (20M total, 5M depth per tx; §9.3):
- the Gift Ring sorts 8 seats with a 19-comparator network split across about 4 transactions;
- the Lantern Vote and Granary use at most 8 seats;
- the Lanternfall grid is 12×12 (`euint8` coordinates).

---

## 9. Contracts

### 9.1 Shared base: `SealedTable.sol`
- **Inherits:** `ZamaEthereumConfig`.
- **Table lifecycle:** `createTable(gameParams) → tableId`, `joinSeat(tableId, seat)`, seats typed `Player | Npc | Friend`, a `phase` enum, and a turn index.
- **Reveal pipeline:**
  - `_requestReveal(tableId, bytes32[] handles, ResultKind)` stores a `PendingReveal` and emits `RevealRequested`.
  - `finalize(revealId, bytes cleartexts, bytes proof)` calls `FHE.checkSignatures(handles, cleartexts, proof)`, checks the reveal is not yet used, routes to the game's `_onReveal(kind, decoded)`, and emits `Revealed(revealId, txLabel)`.
- **Turn lock:** a table with a pending reveal accepts no new action until finalized. Anyone may call `finalize`, so a stuck table can always be pushed forward.
- **ACL helpers:** `_grant(handle, addr)` wraps `FHE.allowThis` + `FHE.allow`, and `_grantAllBut(handle, seats, exclude)` is used by the Appraisal.
- **Events:** `TableCreated`, `SeatJoined`, `Acted`, `RevealRequested`, `Revealed`, `TableClosed`. The client and the Proof Card read these.

### 9.2 Game contracts
`LongWick.sol`, `Tidegate.sol`, `Granary.sol` (with `LanternVote` as a mode of the same contract), `Lanternfall.sol`, `Appraisal.sol`, `GiftRing.sol`, plus `Wax.sol` (ERC-7984 play token, faucet-mintable with a per-address cooldown). The rules for each are in §8 and story bible §§ Chapter 1–5.

### 9.3 Facts from docs.zama.org (read 2026-12-06)
- **Types:** `ebool`, `euint8/16/32/64/128`, `eaddress`, `euint256`. Arithmetic wraps, so clamp with `select`/`min`.
- **Randomness:** `FHE.randEuintX(bound)` takes a **power-of-two** bound and works only in transactions.
- **Division:** `FHE.div`/`FHE.rem` take only a plaintext divisor.
- **ACL:** `allow`, `allowThis`, `allowTransient`, `makePubliclyDecryptable`, `isAllowed`. Inputs come in as `externalEuintX` + `inputProof` through `FHE.fromExternal`.
- **Public decryption:** asynchronous. Off-chain the SDK returns cleartexts and a proof, and `FHE.checkSignatures` verifies them on-chain. Handle order matters.
- **HCU limits:** 20,000,000 total and 5,000,000 depth per transaction. ✅ Confirmed in `HCULimit.sol` (`@fhevm/host-contracts`) on 2026-12-08; measured per function in `docs/contracts-hcu.md`.
- ✅ Versions (2026-12-08, from the template): `@fhevm/solidity` 0.11.1 (pinned as a peer by `@openzeppelin/confidential-contracts` 0.5.3), `@fhevm/hardhat-plugin` 0.4.2, `@fhevm/mock-utils` 0.4.2, Hardhat 2.28, solc 0.8.27 (cancun).

### 9.4 Tests (Hardhat with FHEVM mock mode)
- **Every game:** a full round from start to verified reveal; every phase guard; a replayed `finalize` reverts; acting while a reveal is pending reverts.
- **Invariants:**
  - The Appraisal never grants a player their own card.
  - The Gift Ring forms a single cycle with no self-gifts, over 200 random seeds.
  - Lanternfall coordinates never leave the 0–11 range.
  - The Granary stock never wraps below 0.
  - Wax supply equals minted minus burned.
- **Budget:** every public function's worst case is measured against the HCU limits and kept under 80% of them.
- **Target:** `npx hardhat test` green, and coverage reported in the README.

### 9.5 Deployment
- `packages/contracts/scripts/deploy.ts` deploys Wax and the six games to Sepolia and writes `packages/shared/src/addresses.sepolia.json`. Contracts are verified on Etherscan through `hardhat-verify` (`verify:verify`, run by the deploy script; the template's own task).
- Every deployed address and one full-round tx set per game is recorded in `docs/tx-hashes.md`.

---

## 10. Backend API (Node.js + MongoDB Atlas)

### 10.1 Stack
Fastify, TypeScript, the official `mongodb` driver, `zod` validation, `@fastify/cors`, `@fastify/rate-limit`, JWTs (`jose`), viem (signature checks and faucet transfers), and `@privy-io/node` (Privy access-token verification; `@privy-io/server-auth` is deprecated, checked in Phase 10).

Hosting: **Render** (decided in Phase 9; `render.yaml` at the repo root). Atlas runs on a free M0 cluster.

### 10.2 Collections

| Collection | Fields | Indexes |
|---|---|---|
| `users` | `_id`, `kind: 'guest' \| 'account'`, `privyDid?`, `displayName`, `addresses[]`, `createdAt`, `lastSeenAt`, `upgradedFrom?` | unique `privyDid` (sparse), `addresses` |
| `saves` | `userId`, `slot: 'auto' \| 1 \| 2 \| 3`, `progress`, `gameState`, `settings`, `version`, `updatedAt` | unique (`userId`, `slot`) |
| `nonces` | `address`, `nonce`, `expiresAt` | TTL on `expiresAt` (5 min) |
| `faucetDrips` | `userId`, `address`, `amountWei`, `txHash`, `at` | (`address`, `at`), (`userId`, `at`) |
| `tables` | `code`, `game`, `contract`, `tableId`, `hostUserId`, `friendUserId?`, `expiresAt` | unique `code`, TTL on `expiresAt` (24 h) |

**Data minimisation:** no email addresses, names or IP addresses are stored. Privy keeps the identity, and we keep only the Privy DID. This is a game about privacy, and the backend should practise it.

### 10.3 Endpoints

| Method | Path | Purpose |
|---|---|---|
| POST | `/auth/nonce` (alias `/auth/guest/nonce`) | Takes an address and returns a nonce message |
| POST | `/auth/guest/verify` | Takes the signed nonce, creates or loads the guest user, returns a JWT |
| POST | `/auth/privy` | Takes a Privy access token and the nonce signed by the account's wallet, verifies both, creates or loads the account user, returns a JWT |
| POST | `/auth/upgrade` | Guest JWT plus a Privy token and a signed nonce: the guest becomes the account, or merges into an existing one (addresses join; each save slot keeps the newer copy) |
| GET / PATCH | `/me` | Profile; display name |
| GET / PUT | `/saves/:slot` | Cloud saves (§6.3) |
| POST | `/faucet/drip` | Sends Sepolia ETH (for gas) and mints Wax to the user's address |
| POST | `/tables` | Creates a friend-seat invite for a Tidegate table and returns a code and link |
| GET / POST | `/tables/:code`, `/tables/:code/join` | Friend joins as a guest |
| GET | `/health` | Liveness and Atlas ping |

### 10.4 Faucet rules
- The faucet sends **0.05 Sepolia ETH** per drip, at most once every 24 h per user *and* per address, under a global daily cap (1 ETH, so 20 players a day). Tuned in Phase 12 from the measured gas of each game (`docs/contracts-gas.md`): enough for a whole table of every game but Lanternfall at 1–2 gwei. A table opens on Sepolia only when the purse covers its gas.
- The faucet key lives only in the API's environment. The balance is monitored, and `/health` reports "faucet low".
- In-game the faucet is "Top up your purse". The Judge's Path drips automatically.

### 10.5 Security
- CORS is limited to the game's origin, and every route is rate-limited (stricter on auth and faucet). Every body is validated with zod.
- JWTs are short-lived (24 h) and stored in memory plus `sessionStorage`, never in `localStorage`.
- Guest signatures are checked against the nonce and expire after 5 min.
- No secrets are ever sent to the client. `.env.example` lists every variable.

---

## 11. Wallets and the FHE client

### 11.1 Account mode (Privy)
- Email and Google login create an **embedded EVM wallet** on Sepolia. External wallets (for example MetaMask) are also offered through Privy for players who prefer them.
- The viem `WalletClient` uses Privy's EIP-1193 provider.
- Game transactions and EIP-712 decryption permits are signed **without a confirmation dialog**, after one up-front consent screen ("Tamga will sign game moves for you on Sepolia testnet."). In `@privy-io/react-auth` 3.x this is `embeddedWallets.showWalletUIs: false` (checked in Phase 10). External wallets still ask, as their owners expect.
- Privy's package is large, so it loads only when someone signs in or returns signed in; a guest never downloads it.

### 11.2 Guest mode
- On first "Play as guest", the client generates a key with viem `generatePrivateKey`, stores it in IndexedDB, signs the API nonce, and receives a guest JWT. The faucet then drips automatically.
- Settings → Account warns: "Guest progress lives on this device." It offers **Export key** and **Upgrade to an account**, which links the guest wallet to the Privy account in `users` and moves the saves.
- Onchain history stays at the guest address. Proof Cards keep their links.

### 11.3 FHE client wrapper (`src/fhe/`)
- One SDK instance per session, created lazily when the first sealed game opens.
- `encrypt(contract, values)` takes typed values (`{ type: 'euint8', value }`, …) and returns handles and the `inputProof`. (The 3.x SDK's `sdk.encrypt` replaces the older `createEncryptedInput(...).add8(...).encrypt()` builder.)
- `decryptOwn(handle, contract)` performs user decryption with the EIP-712 permit, signed silently by the embedded or guest wallet and cached for its TTL.
- `publicDecrypt(handles)` returns cleartexts and the proof for `finalize`.
- Package: **`@zama-fhe/sdk` ^3.9.2** (pinned in Phase 10; `@zama-fhe/relayer-sdk` is deprecated). Its Sepolia preset carries the relayer (`relayer.testnet.zama.org`, no key needed) and the ACL and KMS addresses; encryption runs in a Web Worker when the browser allows. The SDK loads in its own chunk the first time a seal is made or read. ⏳ The live smoke test (dev menu → "Seal one value on Sepolia") runs once the deployed page can be opened.
- Every SDK error is mapped to an in-world message (§5.14), with the raw error in the Under the hood drawer.

---

## 12. Testing (client and API)
- **Vitest:**
  - store and progression rules (§7.4)
  - content schema validation (every scene node reachable, every `next` resolves, every item id exists)
  - MockEngine game rules, with the same seeds as the contract tests where possible
  - API route tests against an in-memory store (`MemoryStore`, with the same rules as the Atlas store), decided in Phase 9 instead of `mongodb-memory-server`.
- **Playwright** smoke test: New Game → Prologue → Chapter I sealed game on MockEngine → Chapter Complete → Chapter II unlocked. One run at desktop size, one at phone-landscape size.
- **Manual checklist per chapter on Sepolia** in Phase 12, recorded in `docs/tx-hashes.md`.

---

## 13. Assets (free packs, recoloured)
- **Sources:** prefer **CC0**. **CC-BY** is allowed, with credit on the Credits screen. **No NC, ND or "personal use only" licences.** Every file is recorded in `apps/game/public/assets/manifest.json` (path, source URL, author, licence, changes made) and in `docs/asset-licences.md`. ⏳ VERIFY each pack's licence page at download time, and save a copy of the licence text.
- **Recolouring:** every sprite is mapped to the glass, candle and ink palettes (§5.1). Glass and sealed versions of the same prop are made by palette swap plus an overlay: a transparency pattern for glass, and the wax-and-tamga overlay for sealed.
- **Original art we make ourselves (small):** the TAMGA logotype, the tamga mark (16×16 and 32×32), the wax-crack animation (6 frames), Ledger's VERIFIED stamp, the lamp glow, and the five-seal letter.

| Asset | Size | Frames | Count |
|---|---|---|---|
| Wren | 16×32 | idle 4, walk 6, run 6, interact 3 | 1 |
| NPCs (Tamsin, Ledger, Orrin, Silas, Ossery, Marrow, Grell, Hesper, Pell, wardens, villagers) | 16×32 (Ledger 16×16) | idle 2–4 | ~14 |
| Portraits | 48×48 | 3–4 expressions | 9 |
| Tiles | 16×16 | — | per-ward tilesets ×4 |
| Parallax backgrounds | 320×180 ×3 layers | — | ~22 locations |
| World map | 640×360 | — | 1 (+ Chapter 5 lit variant) |
| UI 9-slice frames | 24×24 (8-px corners) | — | glass, parchment, brass |
| Icons and items | 16×16 | — | ~40 |
| Audio | SFX and 5 music loops | — | ⏳ CC0 sources, same rules |

---

## 14. Implementation plan (12 phases; all UI first)

Each phase is the smallest unit that ends with something clickable and a clear exit. Phases 1–8 are UI only, on mock data and the MockEngine. Phases 9–12 replace the mocks with real systems. Each phase ends on a pull request into `main`, and its boxes are ticked here.

**Local machine rules (2026-12-07; full text in `CLAUDE.md`, and they override the global dependency rule):** nothing is installed locally, and no dev server, build, test run or Hardhat command runs on this machine. Dependencies are added to `package.json` only, using versions already installed in sibling projects so they are known to exist. Vercel installs and builds, and its build runs `tsc` before `vite build`. The only local check is a typecheck with a sibling's TypeScript (`node ../Relay/node_modules/typescript/bin/tsc -p apps/game/tsconfig.local.json`). Consequences:
- The pre-phase Sepolia relayer check moves into Phase 10, where it runs in the deployed client.
- Vitest, Playwright and Hardhat tests (§9.4, §12) are written in their phases but run on the user's command, never automatically here. The exception, by the user's decision in Phase 11: Hardhat compiles and tests `packages/contracts` on this machine (no GitHub Actions workflow).

### Phase 1: Repository and pixel design system (~4 h)
- [x] Create the `tamga` repository with npm workspaces (§4): `apps/game` (Vite + React + TS), `packages/content`, `packages/shared`. Add empty `apps/api` and `packages/contracts` folders. Move this PRD to the root.
- [x] Add `tokens.css` (the glass, candle, ink and state palettes; spacing in 1-px multiples), the fonts (§5.1) and a reset.
- [x] Build the integer-scale stage: a 320×180 logical canvas wrapper, letterboxing, and crisp rendering.
- [x] Build the primitives: `PixelButton` (4 states), `PixelPanel` (3 styles), `PixelSlider`, `PixelToggle`, `PixelTabs`, `Modal`, `ConfirmDialog`, `NotificationToast`, `Tooltip`, `KeyGlyph`.
- [x] Add a `#dev` design-system page showing every primitive and state.
- [x] Start `manifest.json` and `docs/asset-licences.md`. Frames are drawn in CSS for now and swapped for recoloured pack art when packs are chosen. Fonts load from Google Fonts, with no font package.
- **Exit:** the `#dev` page shows every primitive, crisp at 2×–6×, with keyboard focus visible. Checked locally by typecheck, and visually on the Vercel preview.

### Phase 2: App shell, main menu and settings (~4 h)
- [x] `ScreenRouter` (screen machine), `OverlayStack`, `Wipe`, `BootLoader`.
- [x] Main Menu (§5.3) with a placeholder parallax and every button wired. Continue is disabled when there is no save. Judge's Path is a stub.
- [x] `FirstVisitChoice` (guest or sign-in), stubbed to a local flag for now.
- [x] `SettingsPanel` (§5.10): every control works and persists to `localStorage`. The Account tab is a placeholder.
- [x] Credits screen, read from the asset manifest and a credits file.
- [x] The store skeleton (§6.2) with the `settings` slice.
- **Exit:** the player can boot, open every menu item and change settings, and settings survive a refresh.

### Phase 3: Chapter Select, progression and Chapter Complete (~4 h)
- [x] Content package: chapter records for the Prologue and I–V (titles, descriptions and themes from the story bible), with zod schemas.
- [x] `progress` slice and the rules (§7.4); local persistence; New Game and Continue now real.
- [x] `ChapterSelector` with `ChapterCard` in all four states, the candle path and `LetterSealStrip`.
- [x] `ChapterComplete` screen (§5.13), with a Proof Card on mock entries and a working PNG export.
- [x] A dev menu action "complete current chapter" to exercise unlocking.
- **Exit:** completing chapters in the dev menu unlocks the next one, updates the cards and letter seals, and survives a refresh.

### Phase 4: World Map (~4 h)
- [x] Location records for every chapter (§7.3) with map positions.
- [x] `WorldMap` with pan and integer zoom (mouse, touch and keys), `MapLocation` in all marker states, and `LocationPanel` (side panel, or bottom sheet on mobile).
- [x] Travel between discovered locations, with the courier wipe, and the `NightCounter`.
- [x] The Chapter 5 "whole city" variant and a static `CourierRoute`.
- **Exit:** the player can move from Chapter Select to the map and travel between discovered locations, and locked or undiscovered places behave correctly.

### Phase 5: Gameplay viewport, HUD and pause (~5 h)
- [x] The Phaser host `GameViewport` with `pixelArt` config and one side-scrolling scene template (parallax, tile layer, bounds, camera follow).
- [x] Wren's sprite with movement, run and animations; an NPC and an interactable with outlines; interaction zones.
- [x] The typed event bus (§5.6). Phaser freezes when an overlay opens.
- [x] `GameHUD`: Nerve, Lamp oil, `ObjectiveTracker`, shortcuts and `InteractPrompt`; toasts wired.
- [x] Keyboard, gamepad and `TouchControls`; the rotate card on phone portrait.
- [x] `PauseMenu` with the unsaved-progress confirm and save slots.
- **Exit:** Wren walks through one placeholder location on keyboard, gamepad and touch; the HUD updates; pause, save and load work.

### Phase 6: Dialogue, inventory, codex and the Prologue (~5 h)
- [x] Dialogue runner on scene graphs (§7.2): `DialogueBox`, `CharacterPortrait`, choices, conditions, effects, pagination, history.
- [x] `InventoryGrid`, `ItemDetail`, equipment slots, the empty state, and `LetterView` with five seals.
- [x] `Codex` with Ledger's Noted pages.
- [x] Write the Prologue's 3 scenes and Chapter I's 6 scenes as content, and swap in the first real art for Hask & Daughter and the Market Row.
- **Exit:** the Prologue plays from start to finish (talk, receive the Ring and Letter, codex pages unlock), ending at Chapter I on the map.

### Phase 7: Sealed-table kit and the Chapter I–II boards on the MockEngine (~5 h)
- [x] `SealedGameEngine` interface and `MockEngine` (§6.4) with realistic waiting stages.
- [x] The kit: `TamgaToken`, `LampReading`, `UnsealCeremony`, `MoonWellDraw`, `SealedHand`, `TableSeat`, `TurnBanner`, `UnderTheHood`.
- [x] `LongWickBoard` (with the mock crowd) and `TidegateBoard` (with the friend-seat UI, using a local stub for the invite).
- [x] Chapter I can be completed (scenes and sealed game), and Chapter II's scenes are written.
- **Exit:** Chapters I and II can be played end to end on the MockEngine, and each reveal shows the full ceremony.

### Phase 8: Chapter III–V boards on the MockEngine (~6 h)
- [x] `GranaryBoard` and `LanternVoteBoard`, plus Chapter III's scenes.
- [x] `LanternfallBoard` (top-down grid), `AppraisalBoard` (the mirror table), plus Chapter IV's scenes and the archive cutscene.
- [x] `GiftRingBoard`, the courier-route delivery loop, Chapter V's scenes, the "Open the last seal" refusal (mocked), the ending and the Never Peeked achievement.
- [ ] Playwright smoke test (§12) and the responsive pass at every form factor (§5.15). *The test is written (`e2e/`), and not yet run; the responsive pass needs the visual check on a real device.*
- **Exit:** the whole game can be played on the MockEngine from New Game to the curtains ending, on desktop and phone landscape. **UI complete.**

### Phase 9: API and MongoDB Atlas (~4 h)
- [x] `apps/api`: Fastify, config and env validation, the Atlas connection, the collections and indexes (§10.2).
- [x] Guest auth (nonce, then verify) and the JWT; `/me`; `/saves/:slot`; `/health`.
- [x] Faucet route with its limits (sends ETH; the Wax mint is stubbed until Phase 11).
- [x] Tables (friend-seat invites).
- [ ] Route tests; deploy to the chosen host; `.env.example`. *Tests and `.env.example` are written, and Render is chosen (`render.yaml`); the tests have not been run, and the deploy waits on the Atlas cluster and faucet key.*
- **Exit:** the deployed API creates guest users, stores and returns saves, and drips Sepolia ETH within its limits.

### Phase 10: Wallets, accounts and cloud saves in the client (~4 h)
- [x] Guest wallet (§11.2) and the `FirstVisitChoice` made real.
- [x] Privy embedded wallet login (§11.1), the `/auth/privy` route, and guest-to-account upgrade.
- [x] `AccountChip`, the balance, "Top up your purse", and the Settings → Account tab.
- [x] Cloud-save sync and conflict prompt (§6.3).
- [ ] The FHE client wrapper (§11.3), initialised against Sepolia with a single live `encrypt` call as a smoke test. *The wrapper is written and typechecks against the real SDK; the live call waits on opening the deployed page.*
- *Not yet run end to end: the exit needs the API on Render (Atlas, faucet key), a Privy app, and `VITE_API_URL` / `VITE_PRIVY_APP_ID` on Vercel.*
- **Exit:** a new browser can play as a guest, be funded, sign in with email, upgrade, and see the same saves on a second device.

### Phase 11: Contracts and tests (~8 h)
- [x] `packages/contracts` from `fhevm-hardhat-template`, plus `@openzeppelin/confidential-contracts`.
- [x] `SealedTable` base (§9.1) and `Wax` (ERC-7984 with a faucet mint).
- [x] `LongWick`, `Tidegate`, `Granary` (+ vote mode), `Lanternfall`, `Appraisal`, `GiftRing`.
- [x] Tests and invariants (§9.4); HCU measurements written into `docs/contracts-hcu.md` by every test run (linked from `docs/contracts.md`).
- [ ] Deploy to Sepolia and verify; `addresses.sepolia.json`. *(`scripts/deploy.ts` and `scripts/rounds.ts` are written and dry-run on the mock; the live run needs a funded deployer key and an Etherscan key.)*
- [x] Turn on the Wax mint in the faucet (`WAX_ADDRESS` on Render; the faucet key is the Wax minter).
- **Exit:** `npx hardhat test` green, all seven contracts deployed and verified on Sepolia, and one scripted full round per game recorded in `docs/tx-hashes.md`.

### Phase 12: Chain integration, end-to-end on Sepolia, and the submission (~6 h)
- [x] `ChainEngine` (§6.4) for every board. The MockEngine stays as an offline fallback when the chain is unreachable, clearly labelled.
- [x] Real reveals inside `UnsealCeremony` (tx links, VERIFIED backed by `finalize`). The last-seal refusal uses a real decryption denial.
- [x] The Tidegate friend seat over the API invite and a second guest wallet (`#table=CODE` opens the friend's seat).
- [ ] A full playthrough on Sepolia, Chapters I–V. Waits on the Sepolia deploy. *(Done: the gas per game and chapter, measured on the mock in `docs/contracts-gas.md`, and the faucet tuned to 0.05 ETH.)*
- [x] README (setup, architecture, what's encrypted and why, how to verify a reveal), `docs/*`, and the Credits. *(The team's names wait on Q6.)*
- [ ] Deploy the game. Make the Judge's Path work from a fresh browser in under 60 s. Waits on the Sepolia deploy, the API env and the Vercel env.
- [ ] Record the 3-minute video (§16), post on X, and submit the form.
- **Exit:** a judge opening the link can play a sealed round and verify it on Sepolia, and the submission is in.

### Schedule

| Date | Phases |
|---|---|
| Sun 7 Dec | 1, 2 |
| Mon 8 Dec | 3, 4 |
| Tue 9 Dec | 5, 6 |
| Wed 10 Dec | 7, start 8 |
| Thu 11 Dec | finish 8, 9 |
| Fri 12 Dec | 10, start 11 |
| Sat 13 Dec | finish 11, 12 |
| Sun 14 Dec | 12 finish, video, X post, submit by 23:59 AOE |

**The honest risk:** the chain comes last by design, so any FHE surprise lands late. The pre-phase relayer check and the shared `SealedTable` pattern reduce that risk. **If Sunday arrives short**, submit with Chapter I and the Tidegate fully onchain and the other boards still on the MockEngine. The game stays complete as a story and partly onchain, and the README must say so plainly.

---

## 15. Submission package
- Public GitHub repository (MIT), with the README and docs.
- The live game URL, with the Judge's Path link (`?judge=1`).
- Sepolia contract addresses (verified) and `docs/tx-hashes.md`.
- A 3-minute video, pitched in person on camera (the rules require a real person; AI voice or video is not considered).
- An X post with the Proof Card image and the links.
- The submission form. ⏳ CONFIRM the link.

## 16. Video outline (3 minutes)
1. **0:00–0:20:** you on camera: "On a public blockchain everything is glass…"
2. **0:20–1:10:** Chapter I under seal, with the ceremony, Ledger's stamp and the Sepolia link.
3. **1:10–1:50:** a montage of the Tidegate honesty bit, the Lantern Vote count, Lanternfall's lanterns, and Silas unable to read his own card.
4. **1:50–2:30:** Chapter V: the Gift Ring, the courier route, and "This seal is not addressed to you."
5. **2:30–3:00:** the architecture in one screen, then the curtains going up: *"Nothing peeked, everything proven."*

## 17. Open questions

| # | Question | Owner | Needed by |
|---|---|---|---|
| Q1 | Privy app id and dashboard settings (Sepolia, signing without a dialog) | User | Phase 10 |
| Q2 | MongoDB Atlas cluster and connection string | User | Phase 9 |
| Q3 | API host (Render, Railway or Fly) and game host (Vercel or Netlify) | User | Phases 9 and 12 |
| Q4 | Sepolia ETH to fund the faucet wallet (about 0.5 ETH ⏳ estimate) | User | Phase 9 |
| Q5 | Domain and X handle for "Tamga" (trademark check) | User | Phase 12 |
| Q6 | Team members to credit | User | Phase 12 |

## 18. Glossary

| Term | Meaning |
|---|---|
| Seal / tamga | A sealed value (encrypted handle). The tamga is the mark that makes a seal a cipher seal. |
| Moon Well | Onchain encrypted randomness (`FHE.randEuint*`). |
| Read by your own lamp | User decryption: only this player sees the value. |
| Unsealing in the Square | Public decryption plus `FHE.checkSignatures` in a `finalize` transaction. |
| Letter of passage | An ACL grant (`FHE.allow`). |
| Ledger's VERIFIED stamp | The UI mark for a reveal whose proof was checked on-chain. |
| Wax (cWAX) | The ERC-7984 confidential play token used for stakes and gifts. |
| MockEngine / ChainEngine | The two implementations of the sealed-game interface (§6.4). |
| Judge's Path | A one-click route from the menu to a funded Chapter I sealed game. |
