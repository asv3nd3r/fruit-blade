# Fruit Blade 2.1

[**Play in your browser →**](https://asv3nd3r.github.io/fruit-blade/?lang=en) · [Controls](#controls) · [Guardians and gifts](#guardians-and-gifts) · [Leaderboard](#leaderboard) · [Development](#development)

I started with a rainy night on a mountain road in Gunma, Japan. Then I wondered what would happen if a watermelon jumped out of the bushes.

Now it guards the pass at **217 meters**.

I built this endless first-person arcade game with **GPT-6.3 Astra** and **Three.js**. Play in English or Russian on a phone or computer with WebGL 2.

[![A watermelon and an apple split in midair beneath the torii gates on Route 217.](preview.jpg)](https://asv3nd3r.github.io/fruit-blade/?lang=en)

## Your first run

Choose **Start run**. Listen for rustling leaves, then tap once when the ring turns gold. One swing can catch several fruit. If you miss, wait for the red arc to fade.

- **Let the purple X pass.** Slicing a cursed fruit costs one of your five health points and breaks your combo.
- **Watch the road.** Jump over logs, duck under branches and dodge rocks and floods. Jump over the middle of a log for a golden yuzu worth 20% Sakura charge.
- **Follow the fox.** Cross to its side to regain one health point, then collect the lights for bonus points.

For a quieter trip through rain, cherry blossoms, autumn leaves and snow, choose **Free roam**.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move and sprint | WASD, hold Shift to sprint | Push the left stick to the edge to sprint |
| Look around | Mouse or arrow keys | Drag across the scene |
| Slice | Left-click or E | Tap the sword |
| Jump / duck | Space / hold C | Tap ↑ / toggle ↓ |
| Slow motion | Hold right mouse button or toggle Q | Tap the hourglass |
| Sakura Burst | R | Tap the flower |
| Choose a gift | 1, 2 or 3 | Tap a gift |
| Flashlight | F | Tap the light |
| Pause | Esc or P | Tap pause |

**M** mutes audio. **H** hides the interface. In **Settings**, adjust the field of view (50°–105°), sensitivity, head bob, lightning flashes and automatic turns.

## Music and sound

The title theme plays over rain and distant thunder. If your browser holds back audio, choose **Enable sound** or interact with the menu. Use **Sound** to balance music, effects and ambience.

**Auto** switches from the regular score to Daruma’s taiko, the Pitaya Dragon’s lantern rhythm and the Blood Moon theme. Pick one of the three regular tracks to keep it playing throughout a run instead. The shrine has its own music and each gift has a distinct sound.

At two health points, listen for a heartbeat. It quickens at one. A rising chime confirms that you’ve recovered health.

## Guardians and gifts

Every **217 m**, break a guardian’s three seals to pass and regain one health point. The first two victories unlock gifts for this run. Each new run starts with just the Rain Katana.

| First encounter | How to win | Gift |
| --- | --- | --- |
| **217 m · Daruma** | Jump over the water ring, then slice when the gold ring appears. | **2 · Wind Fan** sends a second gust after a successful cut. |
| **434 m · Pitaya Dragon** | Watch the lanterns, then tap once for each gold ring. | **3 · Thunder Mallet** breaks two seals in one hit. |

The mallet starts charged. After a hit, land five perfect cuts with the **Rain Katana (1)** to recharge it. Taking two hits with the fan or mallet equipped puts that gift to sleep. Three perfect katana cuts in a row wake it up.

Each successful katana swing charges the flower by **5%**, or **10%** for a perfect cut. At five petals, use **Sakura Burst** to freeze the rain and slice every ordinary fruit in the air, or break one guardian seal.

## Leaderboard

The daily board opens by default. All players share the day's obstacle positions and safe lanes. Fruit waves follow the same seed and adapt to your pace. A new course starts at midnight UTC.

A perfect cut triples the base score. Chain ten slices for a **10×** combo. A **Blood Moon** brings double waves and **3×** fruit points for 15 seconds. Your score can average up to 3,000 points per fruit sliced or seal broken.

Finish a run with at least 100 points, enter a nickname and choose **Post score** to share your result. The [daily](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=daily), [weekly](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=weekly) and [all-time](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=all) boards keep your best score. Distance breaks ties. Weeks start on Monday UTC.

<details>
<summary>What the leaderboard shares</summary>

Starting a run or opening the leaderboard sends a random browser ID to [Unbase](https://www.unbase.dev/docs/leaderboards). Posting is optional. Your nickname, points and distance are public. The server also checks elapsed time and slice count. Your browser remembers your ID and last submitted nickname. Clearing site data or switching browsers gives you a new identity.

</details>

## Development

With Node.js and npm installed, run these commands from the repository root.

```sh
npm ci
npm test
npm start
```

Open [the development server](http://127.0.0.1:4217/). Reload to rebuild the JavaScript bundle. Set `PORT` to change the port.

`npm run build` rebuilds the static site in `docs/`. GitHub Pages serves that directory from `main`. Commit the rebuilt files alongside source changes.

Local builds work without credentials. Only the published game contacts the shared leaderboard. For a separate leaderboard, configure [leaderboard.json](leaderboard.json) with your own Unbase project and site origin, set its **publishable** key in [ranking.js](ranking.js) and update the site check in [leaderboard.js](leaderboard.js). Keep the owner key out of the browser and the repository.

## Credits

Created by [@asv3nd3r](https://github.com/asv3nd3r).

- [Three.js](https://threejs.org/) r180 powers the renderer. Its [MIT license](licenses/three.txt) is included in the build.
- ImageGen produced the panorama and foliage textures. The [original prompts](images.json) are included.
- [ElevenLabs Music v2](https://fal.ai/models/elevenlabs/music/v2) and [Sound Effects v3](https://fal.ai/models/elevenlabs/sound-effects/v3) via fal.ai provided the original soundtrack, ambience and sound effects. Version 2.1 adds five original themes and 20 effects, bringing the total to eight themes and 53 recorded cues. [Web Audio](audio.js) handles the transitions and mix. The rain comes from [rain.py](rain.py).
- [Poly Haven](https://polyhaven.com/license) provided the CC0 textures for [asphalt](https://polyhaven.com/a/worn_asphalt), [stone](https://polyhaven.com/a/mossy_stone_wall), [rock](https://polyhaven.com/a/mossy_rock), [cedar bark](https://polyhaven.com/a/japanese_cedar_bark) and the [forest floor](https://polyhaven.com/a/leaves_forest_ground).
