# 4. Class Diagram

Hubungan antar scene Phaser, entity, sistem room, API, dan data level.

```mermaid
classDiagram
  direction LR

  class PhaserScene {
    <<Phaser 3 external>>
    +update(time, delta)
    +scene.start(key, data)
  }

  class BootScene {
    +preload()
    +create()
    +makeAnims()
  }

  class MenuScene {
    -RoomConnection onlineRoom
    -object pendingInvite
    +create()
    +startOnline(isCreate)
    +joinInvite(code)
    +enterGame(room, stage)
    +checkInvite()
  }

  class GameScene {
    -int stage
    -int cycle
    -int bossKind
    -int revivesLeft
    -bool isLocalHost
    -Player[] players
    -Enemy[] enemies
    -Boss boss
    -HUD hud
    -RoomConnection room
    -object quest
    +create(data)
    +buildLevel()
    +setupPhysics()
    +updateNetwork(time)
    +applyNetworkState(state)
    +enemySnapshot()
    +applyEnemyState(blob)
    +applyEnemyHits(state)
    +sendEnemyHit(e, amount, source)
    +downPlayer(p, reason)
    +revivePlayer()
    +reviveSpot()
    +onEnemyHazard(e)
    +recoverBoss(boss)
    +checkQuest()
    +completeLevel()
    +finish(gameOver)
  }

  class ResultScene {
    -object result
    -string roomCode
    -bool victory
    +create()
    +playAgain()
    +loadLeaderboard()
  }

  class Player {
    -int lives
    -int maxLives
    -bool isDead
    -int invulnUntil
    +hurt()
    +respawn(x, y)
    +revive(x, y)
    +attack()
    +dodge(dir)
    +parry()
    +gainXp(amount)
  }

  class Enemy {
    -int kind
    -float speedScale
    -bool netControlled
    -bool alive
    +update(time)
    +stomp() bool
    +alert()
    +playAction(action)
  }

  class Boss {
    -int kind
    -float hp
    -float maxHp
    -int phase
    -float skillScale
    -bool netControlled
    +update(time)
    +hurt(amount, source) bool
    +die()
    +stagger(ms)
    +syncBar()
    +weakPoint()
  }

  class HUD {
    +setStage(label)
    +update(data)
    +flash(message, duration)
    +hideDialogue()
  }

  class TouchControls {
    -float axisX
    -float axisY
    -bool enabled
    +read()
    +press(action)
    +updateStick(pointer)
    +resetStick()
  }

  class RoomConnection {
    -string code
    -string username
    -string host
    -int stage
    -string status
    -PlayerState[] players
    -EnemyState[] enemies
    -Hit[] hits
    +send(state)
    +start(stage)
    +setStage(stage)
    +getState()
    +close()
  }

  class LeaderboardAPI {
    +submitScore(payload)
    +leaderboard(levelCode)
    +isLoggedIn()
  }

  class Levels {
    +levelByStage(stage)
    +nextStage(stage)
    +cycleForStage(stage)
    +layoutForStage(stage)
    +themeForStage(stage)
  }

  class MQTTBroker {
    <<external>>
    +publish(topic, payload)
    +subscribe(topics)
  }

  class VercelFunction {
    <<external>>
    +POST /api/leaderboard
    +GET /api/leaderboard
  }

  class Storage {
    <<external>>
    +Supabase DATABASE_URL
    +GitHub JSON GITHUB_TOKEN
  }

  PhaserScene <|-- BootScene
  PhaserScene <|-- MenuScene
  PhaserScene <|-- GameScene
  PhaserScene <|-- ResultScene

  Enemy <|-- Boss

  GameScene "1" *-- "1..2" Player : players
  GameScene "1" *-- "0..*" Enemy : enemies
  GameScene "1" --> "1" HUD : hud (tanpa tombol kanan bawah)
  GameScene "1" --> "0..1" TouchControls : input sentuh
  GameScene "1" --> "0..1" RoomConnection : room
  GameScene "1" --> "1" Levels : stage config
  MenuScene "1" --> "0..1" RoomConnection : room
  ResultScene "1" --> "1" LeaderboardAPI : skor

  RoomConnection ..> MQTTBroker : WSS / MQTT QoS
  LeaderboardAPI ..> VercelFunction : HTTPS REST
  VercelFunction ..> Storage : env vars
```

Catatan:

- `GameScene` adalah pusat kontrol: mengelola entity, quest, revive, sinkronisasi room, dan peralihan stage/TAMAT.
- `Boss` adalah turunan `Enemy`, tetapi menambahkan fase mengamuk (`phase`, `skillScale`) dan titik lemah naga.
- `RoomConnection` menyimpan snapshot `enemies[]` dan antrean `hits[]` dari guest untuk diterapkan host.
