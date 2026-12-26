# Sparescrew

Build thirty-eight real machines on your phone with one finger, then use them.

**Play: https://ikorzun.github.io/PocketWorkshop/**

| Machine | Parts | When it's built |
| --- | --- | --- |
| Petrol lighter | 15 | Flick the lid, strike the wheel, blow it out |
| Tally counter | 16 | Count sheep until everyone is asleep |
| Harmonica | 16 | Play it with several fingers, or let a song wait for you |
| Pocket pet | 15 | Hatch it, feed it, play with it |
| Ratchet wrench | 17 | Work the pit stop: five nuts off, five nuts on |
| Foil shaver | 18 | Give a very hairy cactus a shave |
| Nixie clock | 18 | Shows the real time in glowing digits |
| Enigma | 18 | Type a message, it encrypts and decrypts it |
| Pull-back car | 19 | Six courses: cups, dominoes, a loop, a sleeping cat |
| Digital watch | 19 | Time, alarm, stopwatch and light, all four buttons work |
| Tape player | 22 | Wind the tape with a pencil, press play |
| Mechanical keyboard | 18 | 43 keys, each one types and clicks |
| Gasoline engine | 19 | One cylinder, two flywheels |
| Candle engine | 22 | Runs on the heat of a candle |
| Crank sharpener | 17 | Pick a pencil, turn the crank until the point is right |
| Chrome toaster | 19 | Two slices, seven shades, and it pops |
| Game controller | 20 | Two sticks, two motors and an old secret code |
| Singing fish | 20 | Press the red button, it turns its head and sings |
| Rifle scope | 20 | Zero it on a paper target, then ring the steel plate |
| Safe | 25 | Three-wheel combination lock with a secret code |
| Instant camera | 21 | Takes photos of your other machines |
| Brass microscope | 23 | Focus on what lives in a drop of water |
| Walking bird | 22 | Wind the spring, it walks on two legs |
| Bionic hand | 23 | It waves, counts, and holds an egg without breaking it |
| Antikythera mechanism | 26 | Turn the crank, it predicts eclipses |
| Jeweled egg | 25 | Wind it up, a bird comes out and sings |
| Music box | 25 | Three tunes on one cylinder |
| Handheld console | 22 | Comes with a cartridge you can play |
| Twin carburetor | 25 | Start a cold engine and tune it by ear |
| Spinning reel | 27 | Cast into a pond and see what bites |
| Rotary engine | 24 | A Wankel with a window, watch the four strokes |
| Rotary phone | 26 | Dial a number and see who picks up |
| Sampler | 23 | Sixteen pads, record your own beat |
| Differential | 26 | Drive through turns and watch the wheels share the speed |
| Radial engine | 40 | Five cylinders |
| Dive watch | 40 | Caliber 3135, automatic |
| Curta | 43 | A pocket calculator from 1948, it adds and subtracts |
| V8 engine | 43 | Rev it |

The shelf runs from the easiest build to the hardest. The first two machines are open, each next one opens when you finish the one before it. Add `?all` to the address to open everything for a look.

Parts go together in the order and direction the real ones do. You drag them in, tap them down, wiggle gears until the teeth meet and drive every screw.

Anything that turns also turns by itself while you press and hold it. If a step doesn't move for a while, a wand button appears at the bottom and does it for you.

## Run it locally

No build step. Any static server works:

```
node tools/serve.mjs . 8123
```

Then open http://localhost:8123.

## How it is put together

- `index.html`, `css`, `js`, `img`, `sfx`, `fonts`, `vendor`: the site itself. Nothing loads from other hosts.
- `js/engines`: one file per machine with its geometry, assembly order and simulation.
- `js/game.js`: dragging, screws, mallet, gears, camera.
- `vendor/three.js`: only the parts of three.js the game uses. After using a new `T.Something`, run `npm run vendor`.
- `tools`: tests and helpers. They need `npm install` and a Playwright Chromium.

```
tools/run.sh node tools/play.mjs /tmp/v8 v8 393 852 none      # build a machine by touch, start to finish
MOUSE=1 tools/run.sh node tools/play.mjs /tmp/v8 v8 1440 780 none   # the same with a mouse in a desktop window
tools/run.sh node tools/resume.mjs /tmp v8                     # continue after closing the game
tools/run.sh node tools/tests/start.mjs                       # the loading screen: the menu stays shut, every module is on the early-load list
tools/run.sh node tools/tests/chain.mjs /tmp/chain 402 654    # which machines are open and when the next one opens
tools/run.sh node tools/tests/enig.mjs /tmp/enig 393 852       # check that Enigma really encrypts
tools/run.sh node tools/tests/side.mjs /tmp/side 844 390      # phone on its side: text, machine and choice never overlap
tools/run.sh node tools/tests/help.mjs                         # press and hold, the wand button, keyboard
tools/run.sh node tools/tests/own.mjs /tmp/own lighter 402 763  # turn the machine by hand before every step: the camera keeps your side
tools/run.sh node tools/tests/still.mjs /tmp/still.png          # a pause or a picked-up part never turns it back, a double tap does
tools/run.sh node tools/tests/ground.mjs                       # the shadow lies under every machine, the shaver comes apart from its own place
tools/run.sh node tools/tests/outline.mjs                      # the place of the next part is lit, the finger shows the move
tools/run.sh node tools/tests/auto.mjs /tmp/auto hold v8 393 852   # build by pressing and holding only (or help: by the wand only)
node tools/edge/make.mjs                                          # rebuild the Safari top edge test (open /tools/edge/ on an iPhone)
node tools/playgama/build.mjs && node tools/playgama/test.mjs     # the Playgama build: saves, ads and start order through the Bridge
node tools/playgama/events.mjs                                    # which step players reach, get stuck on or leave at, and how smoothly it runs
tools/run.sh node tools/audit/run.mjs enigma                   # look for parts and tools passing through parts
tools/run.sh node tools/audit/holes.mjs lighter               # pins and screws that go into a blind wall (add `pits` for the js/pits.js line)
```

## Credits

- [three.js](https://threejs.org), MIT. [Inter](https://rsms.me/inter/), SIL OFL 1.1.
- Curta dimensions: [curta-drawings](https://github.com/cshurt64/curta-drawings) by Chris Hurt, CC BY 4.0, simplified for the game. Also [ReCurta](https://github.com/daeken/ReCurta).
- Antikythera gearing: [Decoding an Ancient Computer](https://www.cs.virginia.edu/~robins/Decoding_an_Ancient_Computer.pdf) and [ylfeid/antikythera](https://github.com/ylfeid/antikythera), MIT.
- Enigma: [Crypto Museum](https://cryptomuseum.com/crypto/enigma/i) and [rotor details](https://en.wikipedia.org/wiki/Enigma_rotor_details).
- Radial engine: [Edwards Radial 5 build log](https://www.hobby-machinist.com/threads/edwards-radial-5-build-thread-photos.84362/page-6).
- Lock and music box: patents US 4905490 and US 461633.
- Crank sharpener: patents US 2591756, 1872476, 756287, 640846.
- Differential: patents US 2016343, 3052137, 1682386.
- Spinning reel: patents US 4676450, 4279387, 4005832.
- Pull-back car: patents US 5103936, 6196894, 4786269, 5638922.
- Ratchet wrench: patents US 6109140, 3208318, 4520697.
- Tally counter: patents US 2572784, 2692730.
- Rotary phone: patents US 4144413, 1588517, 2217074, 597062.
- Sounds and songs were made with ElevenLabs.

An unofficial fan project. Rolex, Curta, Casio, Tamagotchi, Braun, Game Boy, Akai, MPC, Lada and Fabergé are trademarks of their owners, who are not affiliated with it.
