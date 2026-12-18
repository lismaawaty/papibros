import fs from "node:fs";
import path from "node:path";

const outDir = path.resolve("docs/uml");
fs.mkdirSync(outDir, { recursive: true });

const esc = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const STYLE = {
  actor: "shape=umlActor;verticalLabelPosition=bottom;verticalAlign=top;html=1;outlineConnect=0;fillColor=#e8f6ff;strokeColor=#1f3350;fontColor=#0b1221;fontSize=14;",
  usecase: "rounded=1;whiteSpace=wrap;html=1;fillColor=#2b2140;strokeColor=#c9a8ff;fontColor=#ffffff;",
  ext: "shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;fillColor=#12332a;strokeColor=#5ee08a;fontColor=#eaffef;",
  node: "rounded=1;whiteSpace=wrap;html=1;fillColor=#22344f;strokeColor=#7ff0ff;fontColor=#eaf7ff;",
  decision: "rhombus;whiteSpace=wrap;html=1;fillColor=#3a2a4d;strokeColor=#d6b3ff;fontColor=#ffffff;",
  device: "rounded=1;whiteSpace=wrap;html=1;fillColor=#123b2b;strokeColor=#5ee08a;fontColor=#eaffef;",
  start: "ellipse;whiteSpace=wrap;html=1;fillColor=#1f3b2b;strokeColor=#5ee08a;fontColor=#eaffef;",
  edge: "edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=block;jettySize=auto;orthogonalLoop=1;",
  dashed: "edgeStyle=orthogonalEdgeStyle;rounded=0;html=1;endArrow=open;dashed=1;jettySize=auto;orthogonalLoop=1;",
};

const diagrams = [
  {
    file: "01-use-case.drawio",
    name: "Use Case",
    nodes: [
      { id: "p", label: "Pemain 1<br/>(Host, laptop)", x: 70, y: 70, w: 60, h: 100, style: "actor" },
      { id: "h", label: "Pemain 2<br/>(Guest, laptop)", x: 70, y: 200, w: 60, h: 100, style: "actor" },
      { id: "g", label: "Pemain 3<br/>(Guest, ponsel)", x: 70, y: 330, w: 60, h: 100, style: "actor" },
      { id: "hp", label: "Pemain 4<br/>(Ponsel, sentuh)", x: 70, y: 460, w: 60, h: 100, style: "actor" },
      { id: "uc1", label: "Login / Daftar per Perangkat", x: 330, y: 40, w: 250, h: 56, style: "usecase" },
      { id: "uc4", label: "Gabung Room via Kode / URL", x: 330, y: 130, w: 250, h: 56, style: "usecase" },
      { id: "uc5", label: "Jalani Stage", x: 330, y: 220, w: 250, h: 56, style: "usecase" },
      { id: "uc10", label: "Tumbang dan Bangkit 2x per Stage", x: 330, y: 310, w: 250, h: 56, style: "usecase" },
      { id: "uc16", label: "Sinkron Stage dan Musuh (Host)", x: 330, y: 400, w: 250, h: 56, style: "usecase" },
      { id: "uc18", label: "Kontrol Joystick Landscape", x: 330, y: 490, w: 250, h: 56, style: "usecase" },
      { id: "uc15", label: "TAMAT lalu ke Menu", x: 660, y: 220, w: 220, h: 56, style: "usecase" },
      { id: "uc13", label: "Lihat Leaderboard", x: 660, y: 330, w: 220, h: 56, style: "usecase" },
      { id: "mqtt", label: "Broker MQTT EMQX", x: 940, y: 230, w: 180, h: 60, style: "ext" },
      { id: "api", label: "Vercel Leaderboard API", x: 940, y: 360, w: 180, h: 60, style: "ext" },
      { id: "db", label: "Supabase / GitHub JSON", x: 940, y: 480, w: 180, h: 60, style: "ext" },
    ],
    edges: [
      ["p", "uc1", ""],
      ["p", "uc5", ""],
      ["p", "uc13", ""],
      ["h", "uc4", ""],
      ["h", "uc16", ""],
      ["g", "uc4", ""],
      ["g", "uc18", ""],
      ["hp", "uc18", ""],
      ["uc4", "uc5", "include", "dashed"],
      ["uc18", "uc5", "include", "dashed"],
      ["uc5", "uc10", "extend: HP habis", "dashed"],
      ["uc10", "uc15", "extend: kawan maju stage", "dashed"],
      ["uc16", "mqtt", ""],
      ["uc18", "mqtt", "input lewat room"],
      ["uc13", "api", ""],
      ["api", "db", ""],
    ],
  },
  {
    file: "02-activity.drawio",
    name: "Activity",
    nodes: [
      { id: "start", label: "Mulai", x: 420, y: 40, w: 240, h: 50, style: "start" },
      { id: "menu", label: "Menu", x: 420, y: 120, w: 240, h: 50, style: "node" },
      { id: "login", label: "Sudah login?", x: 420, y: 200, w: 240, h: 60, style: "decision" },
      { id: "daftar", label: "Daftar / Login<br/>karena belum login", x: 720, y: 200, w: 220, h: 56, style: "node" },
      { id: "mode", label: "Pilih mode", x: 420, y: 300, w: 240, h: 60, style: "decision" },
      { id: "solo", label: "Main Solo", x: 120, y: 390, w: 220, h: 50, style: "node" },
      { id: "room", label: "Buat / Gabung Room", x: 720, y: 390, w: 220, h: 50, style: "node" },
      { id: "setup", label: "setupPhysics + HUD + musuh/bos", x: 420, y: 480, w: 240, h: 56, style: "node" },
      { id: "input", label: "Jenis input", x: 420, y: 560, w: 240, h: 60, style: "decision" },
      { id: "touch", label: "Joystick sentuh<br/>ATK/JMP/DGE/PAR/HP+", x: 120, y: 650, w: 220, h: 56, style: "node" },
      { id: "key", label: "Keyboard<br/>WASD / panah + J K F E", x: 720, y: 650, w: 220, h: 56, style: "node" },
      { id: "loop", label: "Gameplay + sinkron room", x: 420, y: 750, w: 240, h: 56, style: "node" },
      { id: "hp", label: "HP = 0?", x: 420, y: 840, w: 240, h: 60, style: "decision" },
      { id: "down", label: "TUMBANG<br/>HP 0, sisa bangkit 2x", x: 720, y: 840, w: 220, h: 56, style: "node" },
      { id: "gameover", label: "Game Over<br/>HP 0, semua tumbang", x: 420, y: 950, w: 240, h: 56, style: "node" },
      { id: "quest", label: "Misi selesai?", x: 420, y: 1040, w: 240, h: 60, style: "decision" },
      { id: "lanjut", label: "Belum, lanjut main", x: 120, y: 1040, w: 220, h: 56, style: "node" },
      { id: "tamat", label: "TAMAT<br/>misi selesai, stage 15", x: 720, y: 1040, w: 220, h: 56, style: "node" },
      { id: "result", label: "Result", x: 420, y: 1160, w: 240, h: 50, style: "node" },
      { id: "menu2", label: "Menu / awal lagi", x: 420, y: 1250, w: 240, h: 50, style: "start" },
    ],
    edges: [
      ["start", "menu", "", null, { lane: 380, side: "left" }],
      ["menu", "login", "", null, { lane: 385, side: "left" }],
      ["login", "mode", "", null, { lane: 675, side: "right" }],
      ["login", "daftar", "", null, { lane: 700, side: "right" }],
      ["daftar", "mode", "", null, { lane: 705, side: "right" }],
      ["mode", "solo", "", null, { lane: 380, side: "left" }],
      ["mode", "room", "", null, { lane: 690, side: "right" }],
      ["solo", "setup", "", null, { lane: 385, side: "right" }],
      ["room", "setup", "", null, { lane: 695, side: "right" }],
      ["setup", "input", "", null, { lane: 390, side: "left" }],
      ["input", "touch", "", null, { lane: 385, side: "left" }],
      ["input", "key", "", null, { lane: 690, side: "right" }],
      ["touch", "loop", "", null, { lane: 390, side: "right" }],
      ["key", "loop", "", null, { lane: 695, side: "right" }],
      ["loop", "hp", "", null, { lane: 380, side: "left" }],
      ["hp", "down", "", null, { lane: 690, side: "right" }],
      ["hp", "loop", "", null, { lane: 385, side: "left" }],
      ["hp", "gameover", "", null, { lane: 395, side: "left" }],
      ["down", "loop", "", null, { lane: 700, side: "right" }],
      ["gameover", "result", "", null, { lane: 390, side: "left" }],
      ["loop", "quest", "", null, { lane: 385, side: "left" }],
      ["quest", "tamat", "", null, { lane: 690, side: "right" }],
      ["quest", "lanjut", "", null, { lane: 395, side: "left" }],
      ["lanjut", "loop", "", null, { lane: 390, side: "left" }],
      ["tamat", "result", "", null, { lane: 705, side: "right" }],
      ["result", "menu2", "", null, { lane: 390, side: "left" }],
      ["menu2", "start", "", null, { lane: 370, side: "left" }],
    ],
  },
  {
    file: "03-sequence.drawio",
    name: "Sequence (Room Lintas Platform)",
    nodes: [
      { id: "a", label: "Host / Laptop<br/>keyboard", x: 40, y: 80, w: 180, h: 60, style: "device" },
      { id: "b", label: "Guest / Ponsel<br/>landscape + joystick", x: 40, y: 220, w: 180, h: 60, style: "device" },
      { id: "m", label: "Broker MQTT", x: 940, y: 150, w: 180, h: 60, style: "ext" },
      { id: "v", label: "Vercel API", x: 940, y: 330, w: 180, h: 60, style: "ext" },
      { id: "s1", label: "1. connect + subscribe", x: 320, y: 60, w: 240, h: 50, style: "node" },
      { id: "s2", label: "2. join /ludo?room=CODE", x: 320, y: 150, w: 240, h: 50, style: "node" },
      { id: "s3", label: "3. auto-start + stage", x: 320, y: 240, w: 240, h: 50, style: "node" },
      { id: "s4", label: "4. state {x,y,stage,alive,enemies[]}", x: 320, y: 330, w: 300, h: 50, style: "node" },
      { id: "s5", label: "5. touch joystick -> hits[] ke host", x: 320, y: 420, w: 300, h: 50, style: "node" },
      { id: "s6", label: "6. host terapkan hit, kirim HP baru", x: 320, y: 510, w: 300, h: 50, style: "node" },
      { id: "s7", label: "7. down -> kawan maju stage -> bangkit", x: 320, y: 600, w: 300, h: 50, style: "node" },
      { id: "s8", label: "8. finish -> submitScore -> Result/rejoin", x: 320, y: 690, w: 300, h: 50, style: "node" },
    ],
    edges: [
      ["a", "s1", ""],
      ["b", "s2", ""],
      ["s1", "m", ""],
      ["s2", "m", ""],
      ["m", "s3", ""],
      ["s3", "a", ""],
      ["s3", "b", ""],
      ["a", "s4", "loop 80ms"],
      ["b", "s4", "loop 80ms"],
      ["s4", "m", ""],
      ["b", "s5", "sentuh"],
      ["s5", "m", "hits[]"],
      ["m", "s6", ""],
      ["s6", "a", ""],
      ["a", "s7", ""],
      ["b", "s7", ""],
      ["b", "s8", ""],
      ["s8", "v", "REST"],
    ],
  },
  {
    file: "04-class.drawio",
    name: "Class",
    nodes: [
      { id: "scene", label: "PhaserScene", x: 40, y: 60, w: 170, h: 50, style: "node" },
      { id: "menu", label: "MenuScene", x: 40, y: 160, w: 170, h: 50, style: "node" },
      { id: "game", label: "GameScene<br/>stage, quest, revive,<br/>sinkron musuh", x: 40, y: 260, w: 190, h: 80, style: "node" },
      { id: "result", label: "ResultScene<br/>victory, roomCode", x: 40, y: 400, w: 190, h: 70, style: "node" },
      { id: "player", label: "Player<br/>hurt / respawn / revive<br/>handleInput", x: 330, y: 180, w: 220, h: 80, style: "node" },
      { id: "enemy", label: "Enemy<br/>kind, netControlled<br/>update / stomp", x: 330, y: 330, w: 220, h: 80, style: "node" },
      { id: "boss", label: "Boss<br/>phase, skillScale<br/>hurt / die / weakPoint", x: 330, y: 480, w: 220, h: 80, style: "node" },
      { id: "touch", label: "TouchControls<br/>axisX, axisY, enabled<br/>read / press / updateStick", x: 620, y: 260, w: 240, h: 80, style: "node" },
      { id: "room", label: "RoomConnection<br/>enemies[], hits[], highestStage<br/>send / setStage / getState", x: 620, y: 400, w: 240, h: 80, style: "node" },
      { id: "hud", label: "HUD (tanpa tombol kanan bawah)", x: 620, y: 540, w: 240, h: 60, style: "node" },
      { id: "mqtt", label: "MQTT Broker", x: 940, y: 400, w: 170, h: 50, style: "ext" },
    ],
    edges: [
      ["menu", "scene", "<<extends>>", "dashed"],
      ["game", "scene", "<<extends>>", "dashed"],
      ["result", "scene", "<<extends>>", "dashed"],
      ["game", "player", "1..2 players"],
      ["game", "enemy", "0..* enemies"],
      ["boss", "enemy", "<<extends>>", "dashed"],
      ["game", "touch", "input sentuh"],
      ["game", "room", "room"],
      ["game", "hud", "hud"],
      ["menu", "room", ""],
      ["room", "mqtt", "WSS"],
    ],
  },
  {
    file: "05-state.drawio",
    name: "State Machine",
    nodes: [
      { id: "pa", label: "Player: Alive", x: 40, y: 60, w: 180, h: 50, style: "node" },
      { id: "pd", label: "Downed", x: 40, y: 160, w: 180, h: 50, style: "node" },
      { id: "ps", label: "Spectator", x: 40, y: 260, w: 180, h: 50, style: "node" },
      { id: "pr", label: "Result", x: 40, y: 360, w: 180, h: 50, style: "start" },
      { id: "b1", label: "Boss Phase 1", x: 380, y: 60, w: 180, h: 50, style: "node" },
      { id: "b2", label: "Phase 2 MENGAMUK", x: 380, y: 160, w: 180, h: 50, style: "node" },
      { id: "b3", label: "Phase 3 MENYERANG", x: 380, y: 260, w: 180, h: 50, style: "node" },
      { id: "br", label: "Recover ke arena", x: 380, y: 360, w: 180, h: 50, style: "node" },
      { id: "bd", label: "Dead -> bossDown", x: 380, y: 460, w: 180, h: 50, style: "start" },
      { id: "rw", label: "Room: Waiting", x: 730, y: 60, w: 180, h: 50, style: "node" },
      { id: "rs", label: "Starting", x: 730, y: 160, w: 180, h: 50, style: "node" },
      { id: "rp", label: "Playing", x: 730, y: 260, w: 180, h: 50, style: "node" },
      { id: "rc", label: "Closed", x: 730, y: 360, w: 180, h: 50, style: "node" },
      { id: "st", label: "Run: Stage 1..15", x: 730, y: 500, w: 180, h: 50, style: "node" },
      { id: "tm", label: "TAMAT -> Menu", x: 730, y: 600, w: 180, h: 50, style: "start" },
    ],
    edges: [
      ["pa", "pd", "HP=0 & sisa bangkit>0"],
      ["pd", "pa", "3s / R / ketuk tombol"],
      ["pd", "ps", "sisa bangkit=0"],
      ["ps", "pa", "kawan maju stage"],
      ["pa", "pr", "finish"],
      ["b1", "b2", "HP<=66%"],
      ["b2", "b3", "HP<=33%"],
      ["b1", "br", "masuk lava / offscreen"],
      ["b2", "br", "masuk lava / offscreen"],
      ["br", "b1", "kembali"],
      ["b3", "bd", "HP=0"],
      ["rw", "rs", "2 pemain"],
      ["rs", "rp", "auto-start 3s"],
      ["rp", "rc", "finish"],
      ["rc", "rw", "rejoin"],
      ["st", "tm", "stage mod 15"],
    ],
  },
  {
    file: "06-component.drawio",
    name: "Component",
    nodes: [
      { id: "ph", label: "Phaser 3 App", x: 40, y: 60, w: 180, h: 50, style: "node" },
      { id: "boot", label: "Boot.js<br/>animasi WebP", x: 40, y: 160, w: 180, h: 60, style: "node" },
      { id: "menu", label: "Menu.js<br/>room + invite", x: 40, y: 270, w: 180, h: 60, style: "node" },
      { id: "game", label: "Game.js<br/>gameplay + quest", x: 40, y: 380, w: 180, h: 60, style: "node" },
      { id: "result", label: "Result.js<br/>hasil + leaderboard", x: 40, y: 490, w: 180, h: 60, style: "node" },
      { id: "touch", label: "touchControls.js<br/>joystick + tombol", x: 330, y: 380, w: 200, h: 60, style: "node" },
      { id: "net", label: "net.js<br/>enemies[], hits[]", x: 330, y: 490, w: 200, h: 60, style: "node" },
      { id: "api", label: "api.js + levels.js", x: 330, y: 600, w: 200, h: 60, style: "node" },
      { id: "orient", label: "index.html<br/>overlay orientasi", x: 330, y: 160, w: 200, h: 60, style: "node" },
      { id: "cdn", label: "Vercel Static CDN", x: 630, y: 160, w: 200, h: 60, style: "ext" },
      { id: "fn", label: "Serverless /api/leaderboard", x: 630, y: 490, w: 210, h: 60, style: "ext" },
      { id: "mqtt", label: "EMQX MQTT Broker", x: 910, y: 300, w: 200, h: 60, style: "ext" },
      { id: "db", label: "Supabase / GitHub JSON", x: 910, y: 490, w: 200, h: 60, style: "ext" },
    ],
    edges: [
      ["ph", "boot", ""],
      ["ph", "menu", ""],
      ["ph", "game", ""],
      ["ph", "result", ""],
      ["game", "touch", "sentuh"],
      ["game", "net", ""],
      ["menu", "net", ""],
      ["result", "api", ""],
      ["ph", "orient", ""],
      ["orient", "cdn", "HTTPS"],
      ["net", "mqtt", "WSS"],
      ["api", "fn", "REST"],
      ["fn", "db", "env vars"],
    ],
  },
  {
    file: "07-deployment.drawio",
    name: "Deployment",
    nodes: [
      { id: "lap", label: "Host / Laptop<br/>keyboard, browser", x: 40, y: 80, w: 200, h: 70, style: "device" },
      { id: "phone", label: "Guest / Ponsel landscape<br/>joystick + tombol sentuh", x: 40, y: 260, w: 210, h: 70, style: "device" },
      { id: "net", label: "Internet / DNS<br/>papibros.vercel.app", x: 380, y: 170, w: 220, h: 60, style: "node" },
      { id: "static", label: "Vercel Edge<br/>HTML/JS/WebP + overlay orientasi", x: 700, y: 80, w: 250, h: 70, style: "ext" },
      { id: "fn", label: "Serverless Function<br/>/api/leaderboard.js", x: 700, y: 250, w: 250, h: 70, style: "ext" },
      { id: "mqtt", label: "EMQX Public Broker<br/>wss://broker.emqx.io:8084/mqtt", x: 380, y: 420, w: 250, h: 70, style: "ext" },
      { id: "db", label: "Supabase (DATABASE_URL)", x: 700, y: 420, w: 250, h: 60, style: "ext" },
      { id: "gh", label: "GitHub JSON (GITHUB_TOKEN)", x: 700, y: 530, w: 250, h: 60, style: "ext" },
      { id: "git", label: "GitHub repo main", x: 40, y: 480, w: 200, h: 60, style: "node" },
    ],
    edges: [
      ["lap", "net", "HTTPS"],
      ["phone", "net", "HTTPS"],
      ["net", "static", ""],
      ["net", "fn", ""],
      ["lap", "mqtt", "WSS"],
      ["phone", "mqtt", "WSS"],
      ["fn", "db", ""],
      ["fn", "gh", "fallback"],
      ["git", "static", "git push"],
    ],
  },
  {
    file: "08-er-diagram.drawio",
    name: "ER Diagram - Supabase",
    nodes: [
      {
        id: "players",
        label: "players<br/>id PK, username UK, email UK<br/>password_hash, created_at<br/>is_active",
        x: 60, y: 80, w: 260, h: 140, style: "node",
      },
      {
        id: "levels",
        label: "levels<br/>id PK, code UK<br/>name, is_published<br/>created_at",
        x: 430, y: 80, w: 250, h: 130, style: "node",
      },
      {
        id: "runs",
        label: "runs<br/>id PK<br/>player_id FK, level_id FK<br/>status, started_at, finished_at<br/>time_ms, coins, score, validated",
        x: 800, y: 70, w: 280, h: 170, style: "node",
      },
      {
        id: "rooms",
        label: "rooms<br/>code PK<br/>host_username (logis ke players)<br/>stage, status<br/>created_at, updated_at",
        x: 60, y: 370, w: 260, h: 150, style: "node",
      },
      {
        id: "leaderboard",
        label: "leaderboard<br/>id PK, name<br/>stage, score, coins, time_ms<br/>created_at<br/>dibuat otomatis oleh API",
        x: 800, y: 380, w: 280, h: 150, style: "node",
      },
    ],
    edges: [
      ["players", "runs", "1 : N (player_id)", null, { lane: 745, side: "right" }],
      ["levels", "runs", "1 : N (level_id)", null, { lane: 760, side: "right" }],
      ["players", "rooms", "1 : N (host_username, logis)", "dashed", { lane: 350, side: "right" }],
    ],
  },
];

function buildDiagram(diagram) {
  const cells = ['<mxCell id="0" />', '<mxCell id="1" parent="0" />'];
  for (const node of diagram.nodes) {
    cells.push(
      `<mxCell id="${node.id}" value="${esc(node.label)}" style="${STYLE[node.style] || STYLE.node}" vertex="1" parent="1">` +
        `<mxGeometry x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" as="geometry" />` +
        `</mxCell>`
    );
  }
  const nodeMap = new Map(diagram.nodes.map((node) => [node.id, node]));
  diagram.edges.forEach(([source, target, label, kind, opts = {}], index) => {
    const sn = nodeMap.get(source);
    const tn = nodeMap.get(target);
    let edgeStyle = kind === "dashed" ? STYLE.dashed : STYLE.edge;
    if (label) {
      edgeStyle += "labelBackgroundColor=#ffffff;labelBorderColor=#0b1221;fontColor=#0b1221;fontSize=11;";
    }
    const labelX = opts.labelX ?? 0;
    const labelY = opts.labelY ?? -18 + (index % 5) * 12;
    let geometry = `<mxGeometry x="${Math.round(labelX)}" y="${Math.round(labelY)}" relative="1" as="geometry" />`;
    if (sn && tn) {
      const sy = sn.y + sn.h / 2;
      const ty = tn.y + tn.h / 2;
      let exitX;
      let entryX;
      let lane;
      if (opts.lane !== undefined) {
        lane = opts.lane;
        exitX = opts.side === "left" ? 0 : 1;
        entryX = opts.side === "left" ? 0 : 1;
      } else {
        const sameColumn = Math.abs(tn.x - sn.x) < 1;
        const goRight = tn.x >= sn.x;
        const offset = (index % 2) * 8;
        exitX = goRight ? 1 : 0;
        entryX = goRight ? 0 : 1;
        if (sameColumn) {
          const rightMost = Math.max(sn.x + sn.w, tn.x + tn.w);
          lane = rightMost + 20 + offset;
          exitX = 1;
          entryX = 1;
        } else {
          const sourceEdgeX = goRight ? sn.x + sn.w : sn.x;
          const targetEdgeX = goRight ? tn.x : tn.x + tn.w;
          const bandNodes = diagram.nodes.filter(
            (n) =>
              n.id !== source &&
              n.id !== target &&
              n.x >= Math.min(sn.x, tn.x) &&
              n.x <= Math.max(sn.x, tn.x)
          );
          if (goRight) {
            const maxRight = Math.max(sourceEdgeX, ...bandNodes.map((n) => n.x + n.w));
            lane = Math.min(maxRight + 15 + offset, targetEdgeX - 20);
          } else {
            const minLeft = Math.min(sourceEdgeX, ...bandNodes.map((n) => n.x));
            lane = Math.max(minLeft - 15 - offset, targetEdgeX + 20);
          }
        }
      }
      const points = [[lane, sy], [lane, ty]];
      edgeStyle += `exitX=${exitX};exitY=0.5;entryX=${entryX};entryY=0.5;`;
      geometry =
        `<mxGeometry x="${Math.round(labelX)}" y="${Math.round(labelY)}" relative="1" as="geometry"><Array as="points">` +
        points.map(([x, y]) => `<mxPoint x="${Math.round(x)}" y="${Math.round(y)}" />`).join("") +
        `</Array></mxGeometry>`;
    }
    cells.push(
      `<mxCell id="e${index}" value="${esc(label || "")}" style="${edgeStyle}" edge="1" parent="1" source="${source}" target="${target}">` +
        geometry +
        `</mxCell>`
    );
  });
  return `<diagram id="${path.basename(diagram.file, ".drawio")}" name="${esc(diagram.name)}">` +
    `<mxGraphModel dx="1422" dy="762" grid="1" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="1169" pageHeight="1400" math="0" shadow="0">` +
    `<root>${cells.join("")}</root></mxGraphModel></diagram>`;
}

const header = (modified) =>
  `<mxfile host="app.diagrams.net" modified="${modified}" agent="Papibros UML generator" version="24.7.17" type="device">`;
const modified = new Date().toISOString();

for (const diagram of diagrams) {
  fs.writeFileSync(
    path.join(outDir, diagram.file),
    `${header(modified)}${buildDiagram(diagram)}</mxfile>\n`
  );
}

fs.writeFileSync(
  path.join(outDir, "Papibros-UML-Lengkap.drawio"),
  `${header(modified)}${diagrams.map(buildDiagram).join("")}</mxfile>\n`
);

console.log(`Generated ${diagrams.length + 1} draw.io files in ${outDir}`);
