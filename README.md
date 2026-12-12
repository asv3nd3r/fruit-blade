# Fruit Blade

[**Play in your browser →**](https://asv3nd3r.github.io/fruit-blade/?lang=en) · [Weekly leaderboard](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=weekly) · [Controls](#controls) · [How it works](#how-it-works) · [Development](#development)

I started with a rainy night on a mountain road in Gunma, Japan. Then I wondered what would happen if a watermelon jumped out of the bushes.

**Fruit Blade** is an endless first-person arcade game I built with **GPT-6.3 Astra** and **Three.js**. Run through the torii gates, listen for rustling leaves and slice the fruit before it reaches you.

[![A watermelon and an apple split in midair beneath the torii gates on Route 217.](preview.jpg)](https://asv3nd3r.github.io/fruit-blade/?lang=en)

## Your first run

Choose **Start run**. The first watermelon comes in alone. Farther up the pass, fruit arrives in groups of up to five, sometimes from both sides of a bend. You have five health points. Each hit costs one and breaks your combo.

Each press gives you **one swing**. Wait for the gold ring in the center, then tap. One swing can slice a whole group of fruit. If you miss, wait for the red arc to disappear before swinging again.

A perfectly timed slice earns **3×** the base score. Chain ten slices together for a **10×** combo multiplier. At that point, a single perfect cut is worth **3,000 points**.

Watch the cherry blossom in the corner. Each successful swing adds **5%** charge, or **10%** for a perfect cut, even if you slice several fruit at once. A petal lights up every 20%. Misses and damage leave your charge intact.

When the fifth petal lights up and you hear the bell, press **R** or tap the flower for **Sakura Burst**. The rain freezes and every fruit in the air splits at once. Save it for a crowded bend or use it to recover from a miss. If the road is empty, you keep your charge.

Each fruit caught in the burst earns 100 points times your current combo multiplier. The burst refreshes the combo timer without increasing the combo or charging the next burst.

For a quieter trip, choose **Free roam**. You can explore the pass without incoming fruit. Turn down the music and effects in **Sound** to hear just the rain and the forest.

## Leaderboard

Open the gold trophy to see the top ten for [today](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=daily), [this week](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=weekly) or [all time](https://asv3nd3r.github.io/fruit-blade/?lang=en&board=all). Your own place appears even if you finish outside the top ten. Days start at midnight UTC and weeks start on Monday.

Finish a run with at least 100 points, enter a nickname and choose **Post score**. Each board keeps your highest score for that period. Distance breaks ties. You can skip posting and play again. Pausing, leaving a run and playing Free roam never publish scores.

The game uses [Unbase](https://www.unbase.dev/docs/leaderboards) for rankings. It sends a random browser ID when you start a run or open the leaderboard. Posting shares your nickname, points and distance publicly. The server also checks your elapsed time and fruit count. Your browser remembers your ID and last submitted nickname. Clearing site data or switching browsers gives you a new identity.

## Controls

| Action | Keyboard and mouse | Touch |
| --- | --- | --- |
| Move and sprint | WASD, hold Shift to sprint | Push the left stick to the edge to sprint |
| Look around | Mouse or arrow keys | Drag across the scene |
| Slice | Left-click or press E | Tap the sword once per swing |
| Sakura Burst | Press R | Tap the flower |
| Slow motion | Hold right click or toggle Q | Tap the hourglass |
| Jump and crouch | Space and C | Up and down arrows |
| Flashlight | F | Light icon |
| Pause | Esc or P | Pause icon |

Press **M** to mute or **H** to hide the interface. In **Settings**, adjust the field of view from 50° to 105°, change camera sensitivity, or turn off head bob, lightning flashes and automatic turns.

The game runs in a browser with WebGL 2. Switch between English and Russian from the main menu. Your browser saves your settings and personal bests locally.

## How it works

- **Road.** [course.js](course.js) bends six 24-meter sections along a continuous path. As you move, the game reuses sections behind you to build the road ahead. The bends repeat after 4.8 km, while your distance and difficulty keep climbing.
- **Fruit.** [combat.js](combat.js) schedules each wave and calculates its flight paths. [fruits.js](fruits.js) builds the whole fruit and both halves. Each cut sends the pieces spinning and scatters droplets in the direction of the swing.
- **Sound.** [audio.js](audio.js) places the rustling leaves on the side the next fruit comes from. Each fruit has two cut sounds. A sequence of koto notes follows your combo.
- **Music.** [score.js](score.js) starts a run with *Crossing* and brings in *Storm* as the combo or distance grows. Changes land on the next bar. *Lanterns* plays in Free roam. The Sound menu lets you preview and loop any track.

## Development

With Node.js and npm installed, run the following commands from the repository root.

```sh
npm ci
npm test
npm start
```

Open [the development server](http://127.0.0.1:4217/). Set `PORT` to use a different port. Reloading the page rebuilds the JavaScript bundle.

- `npm test` checks movement over five kilometers, road continuity, field of view, input, swing timing, Sakura Burst, audio and leaderboard behavior without posting live scores.
- `npm run build` rebuilds the static site in `docs/`. GitHub Pages serves this directory from `main`. Commit the rebuilt files alongside source changes.

The local build and offline export work without any service credentials. Only the published site contacts the shared leaderboard. To run a separate competition, apply [leaderboard.json](leaderboard.json) to your own Unbase project with your site's origin, use its **publishable** key in [ranking.js](ranking.js), and update the site check in [leaderboard.js](leaderboard.js). Keep the owner key out of the browser and the repository.

## Credits

Created by [@asv3nd3r](https://github.com/asv3nd3r).

- [Three.js](https://threejs.org/) r180 powers the renderer. Its [MIT license](licenses/three.txt) is included in the build.
- ImageGen produced the panorama and foliage textures. The [original prompts](images.json) are included.
- [ElevenLabs Music v2](https://fal.ai/models/elevenlabs/music/v2) and [Sound Effects v3](https://fal.ai/models/elevenlabs/sound-effects/v3) via fal.ai provided the music, forest ambience and 33 sound cues. The rain comes from [rain.py](rain.py).
- [Poly Haven](https://polyhaven.com/license) provided the CC0 textures for [asphalt](https://polyhaven.com/a/worn_asphalt), [stone](https://polyhaven.com/a/mossy_stone_wall), [rock](https://polyhaven.com/a/mossy_rock), [cedar bark](https://polyhaven.com/a/japanese_cedar_bark) and the [forest floor](https://polyhaven.com/a/leaves_forest_ground).
