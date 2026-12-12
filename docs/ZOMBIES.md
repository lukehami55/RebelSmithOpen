# Zombies

Choose **Zombies** on the OpenWorld launch screen. **Solo** starts a one-player run at any selected place. To play together, use two devices or separate browser sessions.

1. Choose **Host room** and pick a place. Share the six-character code with one friend. The friend can see the address, so only choose a location you want to share.
2. The other player selects **Zombies → Join room**, enters the code and clicks **Join**.
3. Both players load the host’s location. The host sends the same starting point and facing direction to both players. The round countdown waits for both worlds to load. Move apart to see each other.

## Survive the wave

You start on foot in first person with Spark. Click the world to capture the mouse. Use WASD to move, Shift to sprint, left and right mouse buttons to fire and aim, R to reload and V to switch views.

Hits and kills earn points. Open the supply shop with **B** and use **1–6** to buy or equip. On a standard Xbox controller, open it with View, move with the left stick and choose with Y. The shop stays live during a wave.

| Key | Item | Effect |
| --- | --- | --- |
| 1 | Spark | Rapid pulses |
| 2 | Arc | Chains to two nearby zombies |
| 3 | Nova | Bursts across a group |
| 4 | Overcharge | Raises the equipped gun’s damage, up to level four |
| 5 | Second heart | Raises maximum health from 100 to 150 |
| 6 | Resupply | Restores reserve ammo for all guns |

Health regenerates after five seconds without damage. Hold **E** or **Y** for 2.5 seconds within three metres of a downed teammate to revive them. Each cleared wave restores health, refills reserves and brings downed players back. When everyone falls, the host can press **E** or **Y** for a fresh run. Pause to leave.

## Connection and limits

The static site uses PeerJS for room discovery and WebRTC for gameplay. Each pair uses one player's browser as the host. It owns the enemies, round, scores and purchases. Each player reports movement and hits. This is designed for friends and trusts the players.

There is no game server to provision. The public signaling service and available network routes determine whether two devices can connect. Service availability and capacity are not guaranteed. If the connection fails, check the code, create a fresh room or try a different network. Solo play does not use the room service.

Pausing either game pauses the encounter. Leaving closes the room for both players. Guns, upgrades and scores last for the run. There is no host migration or mid-run reconnect.
