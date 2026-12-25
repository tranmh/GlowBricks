# GlowBricks

<!-- user-gallery:top -->
<p align="center"><a href="docs/user-gallery.md#story-korallenriff-bei-australien"><img src="docs/screenshots/user/korallenriff-bei-australien/08.jpg" width="820" alt="Korallenriff bei Australien: Die Riesen"></a><br><b>Korallenriff bei Australien</b>, 1,000,000 bricks</p>

<table>
  <tr>
    <td width="50%" valign="top"><a href="docs/user-gallery.md#story-gorch-fock"><img src="docs/screenshots/user/gorch-fock/01.jpg" width="400" alt="Gorch Fock: Die Gorch Fock"></a><br><b>Gorch Fock</b>, 984,811 bricks</td>
    <td width="50%" valign="top"><a href="docs/user-gallery.md#story-oper-von-sydney"><img src="docs/screenshots/user/oper-von-sydney/07.jpg" width="400" alt="Oper von Sydney: Die Harbour Bridge"></a><br><b>Oper von Sydney</b>, 1,000,000 bricks</td>
  </tr>
</table>

<p align="center"><b><a href="docs/user-gallery.md">User gallery: all 24 stories with more than 900,000 bricks</a></b></p>
<!-- /user-gallery:top -->

A virtual box of glowing building bricks in the browser, made for children. Design single bricks, put them together to
models, use the models again in bigger ones, follow the building steps, and watch stories that are read aloud. It comes
with 21 special bricks, 20 ready-made builds and 3 stories. Its bricks have the proportions and colours of real ones,
and models can be exchanged with other brick programs as [LDraw files](#ldraw). An MCP server lets Claude do everything
that the page can do ("build a pirate ship with glowing windows", "tell a story about my robot").

GlowBricks is not affiliated with, sponsored or endorsed by the LEGO Group.

It is the sibling of GlowTiles, a software wall of light panels, and GlowGrid, a software LED cube. All three can run at
the same time.

<p align="center"><img src="docs/screenshots/lights-out.jpg" width="800" alt="The dragon castle with the lights out: windows, lanterns and the fire of the dragon glow"></p>

**Contents:** [Quick start](#quick-start) · [The four tabs](#the-four-tabs) · [The 20 builds](#the-20-builds) ·
[The 21 special bricks](#the-21-special-bricks) · [Proportions and colours](#proportions-and-colours) ·
[The three stories](#the-three-stories) ·
[User gallery](#user-gallery) · [Reading aloud](#reading-aloud) · [Using it with Claude (MCP)](#using-it-with-claude-mcp) ·
[Reusing builds](#reusing-builds) · [Your own things as files](#your-own-things-as-files) · [LDraw](#ldraw) ·
[Settings](#settings) ·
[Access from other devices](#access-from-other-devices) · [Security](#security) · [Limits](#limits) ·
[Development](#development)

## Quick start

Requires Node.js 22.12 or newer. (`package.json` allows 22.8 and newer, which is meant for the built server alone.)

```sh
npm install
npm run build
npm start
```

This opens the page at <http://127.0.0.1:3841/>. Press a build or a story there, or
[connect Claude](#using-it-with-claude-mcp) and ask for something. All open pages and all MCP clients share one
workbench: a change that one of them makes is seen by all at once.

## The four tabs

In every picture, drag to look from another side, and scroll or pinch to zoom. The right mouse button or two fingers
move the view. **Lights out** makes the room dark, where glowing bricks look best. The page works with mouse, touch and
keyboard.

### Play

<p align="center"><img src="docs/screenshots/gallery.jpg" width="800" alt="The gallery of the Play tab"></p>

The gallery shows everything there is: what is on the workbench and not saved yet, your own things, stories, builds and
bricks. All open pages show the same here, so that a tablet can follow what is started on the computer.

*My things* begins with your stories, those with the most bricks first; the bricks of a story are those of its largest
scene. The bar above them shows builds, bricks or everything instead, finds things by name or description, filters by
size and sorts by bricks, scenes, date or name. Builds that are only parts of other builds are left out until *Parts of
other builds* is switched on. A page that is opened again starts with these settings anew.

- **Builds** can be looked at from all sides. *Show me how to build it* goes through the building steps: new bricks fly
  in, earlier ones are dimmed, and a list shows which bricks are needed. A build inside another build is built first,
  once. *By itself* goes on without pressing *Next*.
- **Stories** play scene by scene, with a caption and speech bubbles. The small pictures at the bottom lead to each
  scene.
- **Change it** opens what is shown in its editor, *Build it yourself* starts with an empty plate.
- The menu with the three dots has the room light, *Again and again*, *Save picture* (PNG) and *Open on another device*.
- Keys: the left and right arrows change the step or scene, the space bar starts and pauses.

<p align="center"><img src="docs/screenshots/steps.jpg" width="800" alt="Step 10 of the castle: the front wall between the four towers, with the bricks that are needed"></p>

### Build

<p align="center"><img src="docs/screenshots/build.jpg" width="800" alt="The Build tab with the race car, whose cockpit is chosen"></p>

- **Place**: press a brick in the box on the left and then the place where it goes, or drag it there. It falls onto what
  is below. Where it does not fit, it is red. The box has basic and special bricks, your own ones (*Mine*) and all
  builds.
- **Change**: press a brick to choose it, then pull it, turn it, copy it, delete it, or give it another colour. The last
  field of the colours shows [all that there are](#proportions-and-colours).
  *Several*, *In a box* and `Shift`+click choose more than one.
- **Glow**: every brick can glow, in its own or another colour (*Light*), and steadily, pulsing, blinking, flickering or
  in rainbow colours.
- **Make reusable** turns the chosen bricks into a [build of their own](#reusing-builds), *Take apart* does the
  opposite.
- **Many copies**, **Mirror**, **Swap**, **Fill a box** and **Paint a layer** (squares seen from above become bricks)
  save work.
- **Steps** shows the building steps. They are made automatically from the bottom to the top until you change them.
- The button with the layers looks inside, one layer after the other.
- *Import LDraw* and *Export LDraw*, behind the three dots, exchange models with [other brick programs](#ldraw).
- Bricks that nothing holds are allowed, but have orange stripes and are reported.

Keys: `R` and `Shift+R` turn, the arrows and `Page up`/`Page down` move, `Del` deletes, `Ctrl+D` copies, `Ctrl+A`
chooses all, `Ctrl+Z` and `Ctrl+Shift+Z` undo and redo, `Ctrl+S` saves, `Esc` ends what is going on. `Tab` in the
picture chooses one brick after the other.

### Brick

<p align="center"><img src="docs/screenshots/brick.jpg" width="800" alt="The Brick tab with the lantern, whose roof is chosen"></p>

A brick is made of up to 32 shapes: box, ramp, corner, round, cone, dome, ring and arch. Pull a shape to move it, and
its coloured balls to change its size. Each shape has a colour, a glow, and studs or a smooth top. With the colours
*Main* and *Second* a shape can be painted later in a build; any other colour stays as it is. Studs and the places where
the brick holds on to others follow from the shapes; the button below the moon shows the brick from below. *Use it in a
build* saves the brick and takes it to the Build tab.

### Story

<p align="center"><img src="docs/screenshots/story-tab.jpg" width="800" alt="The Story tab with a scene in space: rocket and UFO, and the timeline of the rocket"></p>

A story is a list of scenes. Each has one of 8 places (night, space, day, sunset, sea, cave, snow, meadow), a light, a
caption and a camera, which can move or go along with an actor. Actors are builds and bricks. They can say something,
move, hop, turn, spin, wobble, grow or shrink, glow, appear, vanish and get built. The timeline below the picture shows
when; *Try it* plays the scene on this page only, *Watch from here* in the Play tab of all pages. *Go on from here* adds
a scene that starts where the one before has ended.

### Undo and saving

Brick, build and story each have one working copy on the server, with one history that is shared by all pages and
Claude. Undo takes back the last change, whoever made it, also opening something else. The working copies survive a
restart of the server, the history does not. Ready-made things are never changed: if you change one, it is saved as a
new one of your own.

## The 20 builds

<table>
  <tr>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/rocket.jpg" width="200" alt="Rocket"><br><b>Rocket</b><br>Three, two, one, lift-off! A red and white rocket with three fiery engines.<br><i>34 bricks, 6 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/ufo.jpg" width="200" alt="UFO"><br><b>UFO</b><br>A flying saucer from far away. It hovers on a green beam of light.<br><i>48 bricks, 5 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/space-station.jpg" width="200" alt="Space station"><br><b>Space station</b><br>Rockets and flying saucers park here. Big solar panels make the power.<br><i>157 bricks, 22 steps, with the builds Rocket and UFO inside</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/robot.jpg" width="200" alt="Robot"><br><b>Robot</b><br>A friendly robot on four wheels. Its heart glows when it is happy.<br><i>76 bricks, 10 steps</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/dragon.jpg" width="200" alt="Dragon"><br><b>Dragon</b><br>A red dragon with big wings. It breathes fire, but only to toast bread.<br><i>123 bricks, 14 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/tower.jpg" width="200" alt="Tower"><br><b>Tower</b><br>A castle tower with warm windows. Build four of them for a castle.<br><i>40 bricks, 5 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/castle.jpg" width="200" alt="Castle"><br><b>Castle</b><br>Four towers, a big gate and a golden crown on the roof. Who lives here?<br><i>286 bricks, 22 steps, with the build Tower inside</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/dragon-castle.jpg" width="200" alt="Dragon castle"><br><b>Dragon castle</b><br>The dragon has landed on the roof. It only wants to look after the crown.<br><i>440 bricks, 41 steps, with the builds Castle and Dragon inside</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/dinosaur.jpg" width="200" alt="Dinosaur"><br><b>Dinosaur</b><br>It has a very long neck, spikes and glowing spots. It eats only leaves, but from the highest trees.<br><i>120 bricks, 15 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/unicorn.jpg" width="200" alt="Unicorn"><br><b>Unicorn</b><br>Its mane has all the colours of the rainbow, and its horn lights up the night.<br><i>100 bricks, 12 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/owl.jpg" width="200" alt="Owl"><br><b>Owl</b><br>It sleeps all day. At night its big eyes shine, and it sees everything.<br><i>139 bricks, 16 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/butterfly.jpg" width="200" alt="Butterfly"><br><b>Butterfly</b><br>It drinks from the flowers. The yellow spots on its wings shine in the dark.<br><i>95 bricks, 12 steps</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/snail.jpg" width="200" alt="Snail"><br><b>Snail</b><br>It is slow, but it is always at home. The spiral on its shell glows at night.<br><i>151 bricks, 18 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/race-car.jpg" width="200" alt="Race car"><br><b>Race car</b><br>Low, light and very fast. The lamps are on, because the race goes on at night.<br><i>44 bricks, 9 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/train.jpg" width="200" alt="Train"><br><b>Train</b><br>Choo-choo! The little steam engine brings a wagon full of glowing gems.<br><i>103 bricks, 18 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/submarine.jpg" width="200" alt="Submarine"><br><b>Submarine</b><br>It dives down to the fish and the corals. The lamps light up the deep sea.<br><i>170 bricks, 20 steps</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/sailing-ship.jpg" width="200" alt="Sailing ship"><br><b>Sailing ship</b><br>The wind fills its big sails, and the sun on them shows the way. Ahoy!<br><i>149 bricks, 16 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/lighthouse.jpg" width="200" alt="Lighthouse"><br><b>Lighthouse</b><br>Its strong lamp shows all ships the way home, even in the darkest night.<br><i>67 bricks, 11 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/windmill.jpg" width="200" alt="Windmill"><br><b>Windmill</b><br>The wind turns the big sails, and the mill makes flour for bread and cake.<br><i>106 bricks, 14 steps</i></td>
    <td width="25%" valign="top"><img src="docs/screenshots/presets/winter-tree.jpg" width="200" alt="Winter tree"><br><b>Winter tree</b><br>It stands in the snow with coloured lights and a star. What is in the presents?<br><i>95 bricks, 12 steps</i></td>
  </tr>
</table>

## The 21 special bricks

<table>
  <tr>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/glow-gem.jpg" width="150" alt="Glow gem"><br><b>Glow gem</b><br>A shining jewel in a golden holder</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/flame.jpg" width="150" alt="Flame"><br><b>Flame</b><br>A little fire that always glows</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/star.jpg" width="150" alt="Star"><br><b>Star</b><br>A glowing star for the top of things</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/heart.jpg" width="150" alt="Heart"><br><b>Heart</b><br>A warm glowing heart</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/eye.jpg" width="150" alt="Eye"><br><b>Eye</b><br>It looks to the front. The stud is on the back half</td>
  </tr>
  <tr>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/lantern.jpg" width="150" alt="Lantern"><br><b>Lantern</b><br>A lamp with a roof</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/beacon.jpg" width="150" alt="Beacon"><br><b>Beacon</b><br>A big signal light</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/wheel-small.jpg" width="150" alt="Small wheel"><br><b>Small wheel</b><br>It rolls to the front. The axle with its stud points to the car</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/wheel-big.jpg" width="150" alt="Big wheel"><br><b>Big wheel</b><br>For tractors and monster trucks. The axle with its stud points to the car</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/propeller.jpg" width="150" alt="Propeller"><br><b>Propeller</b><br>Four blades that turn. The stud is on the back half, in the middle</td>
  </tr>
  <tr>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/thruster.jpg" width="150" alt="Thruster"><br><b>Thruster</b><br>A rocket engine with fire below. It hangs from its studs</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/fin.jpg" width="150" alt="Fin"><br><b>Fin</b><br>A thin fin for rockets, fish and planes. It leans to the back</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/horn.jpg" width="150" alt="Horn"><br><b>Horn</b><br>A horn that grows out of the block and bends up</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/spike-ridge.jpg" width="150" alt="Spike ridge"><br><b>Spike ridge</b><br>Spikes for the back of a dragon</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/crown.jpg" width="150" alt="Crown"><br><b>Crown</b><br>For a king, a queen or a frog</td>
  </tr>
  <tr>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/window.jpg" width="150" alt="Window"><br><b>Window</b><br>Somebody is at home: the light is on</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/door.jpg" width="150" alt="Door"><br><b>Door</b><br>A wooden door with a golden knob</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/cockpit.jpg" width="150" alt="Cockpit"><br><b>Cockpit</b><br>The front of a plane or a fast car. The pilot sits behind the glass</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/flower.jpg" width="150" alt="Flower"><br><b>Flower</b><br>It always blooms</td>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/tree-top.jpg" width="150" alt="Tree top"><br><b>Tree top</b><br>A fir tree. Put it on a round brick</td>
  </tr>
  <tr>
    <td width="20%" valign="top"><img src="docs/screenshots/presets/antenna.jpg" width="150" alt="Antenna"><br><b>Antenna</b><br>It listens to the stars. The foot is in the middle</td>
  </tr>
</table>

Most of these glow. There are also 66 basic bricks: bricks, plates and smooth tiles in many sizes, slopes, round bricks,
cones, domes, arches and wedges. Each of them has the size of a real one, and its number in the LDraw parts library.

## Proportions and colours

**Proportions** are those of real bricks. A plate is one *layer* high, which is 0.4 of the width of a brick with one
stud (a *cell*), and a brick is 3 layers high. So 5 layers are as high as 2 cells are wide.

Until now a layer was half a cell high, and a block 2 layers. Models from that time still open, and all their bricks are
where they were, but they look 20 % lower than before. Their blocks, slopes and round bricks, which have the height of
no real brick, stay as *classic* bricks for these models only: the box of bricks does not offer them.

**Colours** are those of [LDraw](https://www.ldraw.org), with a code and a name: 4 is Red, 14 Yellow, 272 Dark Blue. The
page offers the most usual ones, and all of them behind the last field. Clear, shiny and rubber colours can be chosen as
well, but are drawn like plain ones.

- A hex value such as `#2f6bff` in a change becomes the nearest common colour.
- Files from before keep the exact colours that they have. LDraw calls such a colour, which has no code, a *direct* one;
  as a number it is `0x2000000` plus the RGB value. The page shows it as a field of its own.
- The colour of the *light* is not that of a brick: it can be any colour.

## The three stories

<p align="center"><img src="docs/screenshots/story.jpg" width="800" alt="A scene: the owl offers to show the dragon the lights of the night"></p>

| Story | Scenes | |
|---|---|---|
| **The rocket's first flight** | 8 | A brand-new rocket has the hiccups, and somebody in space needs help. |
| **The dragon who was afraid of the dark** | 8 | Dragon is big and strong. But at night it needs a friend, and then a friend needs Dragon. |
| **The lighthouse and the lost ship** | 7 | A storm, a dark night and a little ship far from home. Will it see the light? |

Each lasts between 75 and 90 seconds, longer if a slow voice reads it. To change one, open it in the Story tab and save
it under a name of your own.

## User gallery

Stories and builds that were made with GlowBricks, up to 10,000,000 bricks each. They do not come with it, these are only
pictures. Press one to see all its scenes in the [user gallery](docs/user-gallery.md).

<!-- user-gallery:all -->
<table>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-frankfurt-skyline"><img src="docs/screenshots/user/frankfurt-skyline/01.jpg" width="200" alt="Frankfurt Skyline: Die Skyline von Frankfurt"></a><br><b>Frankfurt Skyline</b><br><i>10,000,000 bricks, 16 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-hanoi"><img src="docs/screenshots/user/hanoi/01.jpg" width="200" alt="Hanoi: Xin chào, Hanoi!"></a><br><b>Hanoi</b><br><i>1,923,602 bricks, 18 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-das-alte-rom"><img src="docs/screenshots/user/das-alte-rom/01.jpg" width="200" alt="Das alte Rom: Das alte Rom"></a><br><b>Das alte Rom</b><br><i>1,909,469 bricks, 14 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-glowropa"><img src="docs/screenshots/user/glowropa/01.jpg" width="200" alt="Glowropa: Willkommen in Glowropa"></a><br><b>Glowropa</b><br><i>1,808,556 bricks, 15 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-aida"><img src="docs/screenshots/user/aida/01.jpg" width="200" alt="AIDA: Leinen los!"></a><br><b>AIDA</b><br><i>1,000,000 bricks, 11 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-berlin"><img src="docs/screenshots/user/berlin/01.jpg" width="200" alt="Berlin: Berlin"></a><br><b>Berlin</b><br><i>1,000,000 bricks, 8 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-chinesische-mauer"><img src="docs/screenshots/user/chinesische-mauer/01.jpg" width="200" alt="Chinesische Mauer: Die Chinesische Mauer"></a><br><b>Chinesische Mauer</b><br><i>1,000,000 bricks, 10 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-das-alte-peking"><img src="docs/screenshots/user/das-alte-peking/01.jpg" width="200" alt="Das alte Peking: Das alte Peking"></a><br><b>Das alte Peking</b><br><i>1,000,000 bricks, 13 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-goeppingen"><img src="docs/screenshots/user/goeppingen/01.jpg" width="200" alt="Göppingen: Göppingen"></a><br><b>Göppingen</b><br><i>1,000,000 bricks, 8 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-korallenriff-bei-australien"><img src="docs/screenshots/user/korallenriff-bei-australien/08.jpg" width="200" alt="Korallenriff bei Australien: Die Riesen"></a><br><b>Korallenriff bei Australien</b><br><i>1,000,000 bricks, 11 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-olympiastadion-muenchen"><img src="docs/screenshots/user/olympiastadion-muenchen/01.jpg" width="200" alt="Olympiastadion München: Das Olympiastadion"></a><br><b>Olympiastadion München</b><br><i>1,000,000 bricks, 9 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-oper-von-sydney"><img src="docs/screenshots/user/oper-von-sydney/07.jpg" width="200" alt="Oper von Sydney: Die Harbour Bridge"></a><br><b>Oper von Sydney</b><br><i>1,000,000 bricks, 8 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-t-rex"><img src="docs/screenshots/user/t-rex/01.jpg" width="200" alt="T-Rex: Der T-Rex"></a><br><b>T-Rex</b><br><i>1,000,000 bricks, 9 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-the-biggest-house-in-the-world"><img src="docs/screenshots/user/the-biggest-house-in-the-world/01.jpg" width="200" alt="The biggest house in the world: The biggest house in the world"></a><br><b>The biggest house in the world</b><br><i>1,000,000 bricks, 10 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-troja"><img src="docs/screenshots/user/troja/01.jpg" width="200" alt="Troja: Troja"></a><br><b>Troja</b><br><i>1,000,000 bricks, 10 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-washington-dc"><img src="docs/screenshots/user/washington-dc/01.jpg" width="200" alt="Washington DC: Washington DC"></a><br><b>Washington DC</b><br><i>1,000,000 bricks, 9 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-freiheitsstatue"><img src="docs/screenshots/user/freiheitsstatue/01.jpg" width="200" alt="Freiheitsstatue: Die Freiheitsstatue"></a><br><b>Freiheitsstatue</b><br><i>991,020 bricks, 9 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-sagrada-familia"><img src="docs/screenshots/user/sagrada-familia/01.jpg" width="200" alt="Sagrada Família: Sagrada Família"></a><br><b>Sagrada Família</b><br><i>988,296 bricks, 8 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-gorch-fock"><img src="docs/screenshots/user/gorch-fock/01.jpg" width="200" alt="Gorch Fock: Die Gorch Fock"></a><br><b>Gorch Fock</b><br><i>984,811 bricks, 9 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-niagarafaelle"><img src="docs/screenshots/user/niagarafaelle/01.jpg" width="200" alt="Niagarafälle: Die Niagarafälle"></a><br><b>Niagarafälle</b><br><i>983,612 bricks, 9 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-titanic"><img src="docs/screenshots/user/titanic/01.jpg" width="200" alt="Titanic: RMS Titanic"></a><br><b>Titanic</b><br><i>981,419 bricks, 10 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-golden-gate-bridge"><img src="docs/screenshots/user/golden-gate-bridge/03.jpg" width="200" alt="Golden Gate Bridge: The tower"></a><br><b>Golden Gate Bridge</b><br><i>981,016 bricks, 7 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-mct-supercar"><img src="docs/screenshots/user/mct-supercar/01.jpg" width="200" alt="MCT Supercar: The MCT supercar"></a><br><b>MCT Supercar</b><br><i>973,412 bricks, 7 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-burj-khalifa"><img src="docs/screenshots/user/burj-khalifa/01.jpg" width="200" alt="Burj Khalifa: Burj Khalifa"></a><br><b>Burj Khalifa</b><br><i>969,292 bricks, 7 scenes</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-new-york"><img src="docs/screenshots/user/new-york/01.jpg" width="200" alt="New York: New York"></a><br><b>New York</b><br><i>24,000 bricks, 7 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-akademie-sternenfels"><img src="docs/screenshots/user/akademie-sternenfels/01.jpg" width="200" alt="Die Akademie Sternenfels: Akademie Sternenfels"></a><br><b>Die Akademie Sternenfels</b><br><i>20,000 bricks, 5 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#story-schuler-pressenstrasse"><img src="docs/screenshots/user/schuler-pressenstrasse/01.jpg" width="200" alt="Die Schuler-Pressenstraße: Die Pressenstraße"></a><br><b>Die Schuler-Pressenstraße</b><br><i>20,000 bricks, 8 scenes</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-weihnachtsbaum"><img src="docs/screenshots/user/builds/weihnachtsbaum.jpg" width="200" alt="Weihnachtsbaum"></a><br><b>Weihnachtsbaum</b><br><i>5,000 bricks</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-erdbeertorte"><img src="docs/screenshots/user/builds/erdbeertorte.jpg" width="200" alt="Erdbeertorte"></a><br><b>Erdbeertorte</b><br><i>496 bricks</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-burger"><img src="docs/screenshots/user/builds/burger.jpg" width="200" alt="Burger"></a><br><b>Burger</b><br><i>495 bricks</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-pizza"><img src="docs/screenshots/user/builds/pizza.jpg" width="200" alt="Pizza"></a><br><b>Pizza</b><br><i>350 bricks</i></td>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-ny-haus-10"><img src="docs/screenshots/user/builds/ny-haus-10.jpg" width="200" alt="New York: Haus 10"></a><br><b>New York: Haus 10</b><br><i>323 bricks</i></td>
  </tr>
  <tr>
    <td width="25%" valign="top"><a href="docs/user-gallery.md#build-schokolade"><img src="docs/screenshots/user/builds/schokolade.jpg" width="200" alt="Schokolade"></a><br><b>Schokolade</b><br><i>300 bricks</i></td>
  </tr>
</table>
<!-- /user-gallery:all -->

## Reading aloud

*Read aloud* in the Play tab reads the captions and what the actors say, with the voice of the browser. It is off until
you press it, because browsers let a page speak only after a click, and it applies to this page only: with several
devices, switch it on where you want to hear it.

- A scene waits for a slow voice, for at most 8 seconds longer than planned.
- The voice is an English one if the browser has one. Which voices there are depends on the browser and the operating
  system. If there is none, the page says so.

## Using it with Claude (MCP)

### stdio (Claude Code starts the server)

The repository contains a `.mcp.json`, so after `npm install && npm run build` it is enough to start `claude` in the
project folder and approve the `glowbricks` server. It runs the built server (`dist/server/index.js --stdio`), so
rebuild after changing the code. To use it from any folder:

```sh
claude mcp add --scope user glowbricks -- node /path/to/GlowBricks/dist/server/index.js --stdio
```

The stdio process also serves the page and the HTTP endpoint. If a GlowBricks server is already running on the port, it
forwards its tool calls there instead, so there is always one workbench. If that server stops, the stdio process takes
over at the next tool call; the working copies and everything saved are kept, the undo history and what was playing are
lost.

### HTTP

With `npm start` running, any client that supports MCP over Streamable HTTP can connect:

```sh
claude mcp add --transport http glowbricks http://127.0.0.1:3841/mcp
```

### HTTPS

```sh
npm run cert      # self-signed certificate for localhost in certs/, needs openssl
export GLOWBRICKS_TLS_CERT=certs/localhost-cert.pem GLOWBRICKS_TLS_KEY=certs/localhost-key.pem
npm start         # now https://localhost:3841/, and wss for the page
```

Clients must trust the certificate. For Claude Code:

```sh
claude mcp add --transport http glowbricks https://localhost:3841/mcp
NODE_EXTRA_CA_CERTS=/path/to/GlowBricks/certs/localhost-cert.pem claude
```

The browser shows a warning that you have to accept once, unless you add the certificate to its trust store.

A stdio process that forwards to a server with other settings than the defaults needs the same `GLOWBRICKS_*` variables
as that server. With HTTPS it accepts exactly that certificate.

### Tools

The page and MCP use the same 28 commands, so that Claude can do whatever the page can do, and the other way round.

| Tool | Purpose |
|---|---|
| `list_bricks` | All bricks, built-in and saved, with size and number of studs |
| `get_brick` | A brick as JSON, without an id the working copy; also the export |
| `open_brick` | Put a brick on the workbench: by `id`, given as JSON (the import), or a new empty one |
| `edit_brick` | Add, change, copy and remove shapes; name, size and colours |
| `save_brick` | Save the brick, so that builds and stories can use it |
| `delete_brick` | Delete a saved brick, unless something uses it |
| `list_builds` | All builds, with size, number of bricks, and which builds contain which |
| `get_build` | A build as JSON, like `get_brick` |
| `open_build` | Put a build on the workbench, like `open_brick` |
| `edit_build` | Add bricks and builds, draw layers with letters, fill, move, turn, mirror, repeat, paint, replace, remove and take apart; set the steps |
| `save_build` | Save the build. Builds that contain it show the new version |
| `delete_build` | Delete a saved build, unless something uses it |
| `extract_build` | Make some pieces of the open build a build of their own |
| `export_ldraw` | A build as an [LDraw file](#ldraw): the address to download it, what is in it, and the text if that has at most 64 KB; with `link` only the address |
| `import_ldraw` | Put a model from an LDraw file on the workbench, given as text or as an upload, and say what is left out |
| `list_stories` | All stories with their number of scenes |
| `get_story` | A story as JSON, like `get_brick` |
| `open_story` | Put a story on the workbench, like `open_brick` |
| `edit_story` | Add, change, move and remove scenes, actors and what they do |
| `save_story` | Save the story |
| `delete_story` | Delete a saved story |
| `undo`, `redo` | For the brick, the build or the story (`kind`), whoever made the change |
| `play` | Show a brick, a build, its steps or a story on all pages |
| `control_player` | Play, pause, next, back, go to a step or scene, start again, stop |
| `set_options` | Room light, repetition, seconds per automatic step |
| `get_snapshot` | What something looks like, as text and as a picture, so that Claude can check its work |
| `get_viewer_url` | Address of the page, including the token if there is one, and how many pages are open |

The `edit_` tools take a list of changes and apply all of them or, if one is impossible, none. Pictures in
`get_snapshot` are drawn by an open page; without one Claude gets only the text views. The complete reference is in
[`src/engine/api-doc.ts`](src/engine/api-doc.ts); MCP clients receive it automatically.

### Example

This makes a glowing brick and uses it. First `open_brick` without arguments, then `edit_brick` with

```json
{ "ops": [
  { "op": "set", "size": [1, 1, 2], "color": "Dark Blue", "accent": 14 },
  { "op": "add_part", "part": { "id": "foot", "kind": "box", "pos": [0, 0, 0], "size": [2, 2, 1], "color": "main" } },
  { "op": "add_part", "part": { "id": "lamp", "kind": "dome", "pos": [0, 0, 1], "size": [2, 2, 1], "color": "accent", "glow": 1 } }
] }
```

and `save_brick` with `{ "name": "Night light" }`. After `open_build`, this is a wall with three of them for
`edit_build`:

```json
{ "ops": [
  { "op": "layer", "z": 0, "rows": ["RRRRRRR"], "legend": { "R": { "family": "brick", "color": 4 } } },
  { "op": "layer", "z": 3, "rows": ["RRRRRRR"], "legend": { "R": { "family": "brick", "color": 4 } } },
  { "op": "add", "brick": "night-light", "at": [0, 0], "id": "light" },
  { "op": "repeat", "pieces": ["light"], "count": 2, "by": [3, 0, 0] }
] }
```

x runs to the right, y to the back and z up. Positions are whole cells, and whole layers in z; a brick is 3 layers high
and a plate 1. A colour is an LDraw code or name. With two numbers in `at` a brick falls from above onto what is there.
The sizes of shapes in a brick are in half cells.

## Reusing builds

A saved build can be put into other builds, like a brick. The castle consists of four times the tower, and the dragon
castle of the castle and the dragon.

- It is a reference, not a copy. If you change one of your builds and save it, all builds that contain it show the new
  version.
- If the new version no longer fits into one of these builds, it is not saved, and the message names the build. Save it
  under a new name then.
- What is still used cannot be deleted.
- A build in a build keeps its colours, but can be made to glow. To paint its bricks, take it apart; that affects only
  the open build.
- A build cannot contain itself.

The same goes for your own bricks in builds, and for bricks and builds in stories.

## Your own things as files

Everything you save is a JSON file in the data folder: `data/bricks/`, `data/builds/` and `data/stories/`.
`data/workbench.json` holds the three working copies. To back everything up, copy the folder.
With 200 builds or more there is also `data/builds-index.json`, which makes the start faster. It can be deleted at any time.

**Exchange**: *Keep as a file* and *Open a file* are behind the three dots in the Build and Brick tabs; in the Story tab
they are called *Save to a file* and *Open a file*. The file contains only references to your own bricks and builds in
it, so open and save those first on the other computer, under the same names.

**By hand**: you can also put a file into the data folder. The file name must be the id (lower-case letters, digits and
hyphens, not the id of a built-in), and the server reads it when it starts. Files with mistakes are ignored and named in
the log. This is `data/bricks/night-light.json`:

```json
{
  "id": "night-light",
  "name": "Night light",
  "size": [1, 1, 2],
  "color": 272,
  "accent": 14,
  "parts": [
    { "id": "foot", "kind": "box", "pos": [0, 0, 0], "size": [2, 2, 1], "color": "main" },
    { "id": "lamp", "kind": "dome", "pos": [0, 0, 1], "size": [2, 2, 1], "color": "accent", "glow": 1 }
  ]
}
```

The formats are described in [`src/engine/types.ts`](src/engine/types.ts).

## LDraw

[LDraw](https://www.ldraw.org) is a file format that many brick programs read and write, among them LeoCAD, a free one for
Windows, macOS and Linux. *Import LDraw* and *Export LDraw* are behind the three dots in the Build tab; Claude has
`import_ldraw` and `export_ldraw`.

**Export** writes the build on the workbench as one file (`.mpd`).

- Basic bricks become the parts of the LDraw library, with their colours. Builds inside become models in the file, and
  building steps become steps.
- Special, classic and own bricks are no LDraw parts. Their shapes are drawn in the file, so that other programs can
  show them as well.
- Other programs have no glow. It is kept in lines that begin with `0 !GLOWBRICKS`, which they take for comments.

To look at the file in LeoCAD, choose *File > Open* there. It takes the bricks from its own copy of the LDraw parts
library.

**Import** reads `.ldr` and `.mpd` files of up to 32 MB from any program.

- The model lands on the workbench and is not saved yet; *Undo* brings back what was there before. Models inside it are
  saved as builds of your own. Nothing that you have is replaced: if a name is taken, the new one gets a number. *Undo*
  does not delete these again. If you import the same file once more, the builds from the first time are used.
- If a file is the same as a build that you have saved, that build is opened.
- What does not fit is left out, never changed, and the page shows a list: parts that GlowBricks does not have, parts
  that are tilted, between the places of the grid, or inside others, and lines and faces that are drawn in a model.
- A file that GlowBricks wrote comes back as it was, with glow, steps and own bricks, if it is within the
  [limits](#limits) of an import. Files of very large builds are not: 1,000,000 different bricks need about 50 MB. The page
  and `export_ldraw` say so when they make such a file. It is for other programs only; what you save in GlowBricks itself
  does not depend on it. If another program has saved the file in the meantime, the `0 !GLOWBRICKS` lines may be missing,
  and with them the glow.
- A model with more than 2,000 parts is divided into builds inside it.

**With MCP** a large file need not go through the conversation. Send and fetch it with any program;
with a token, add `-H "Authorization: Bearer <token>"`:

```sh
curl --data-binary @model.mpd http://127.0.0.1:3841/api/ldraw    # answers {"file":"..."}, the file for import_ldraw
curl -OJ http://127.0.0.1:3841/api/ldraw/castle.mpd              # a build by its id; unsaved.mpd is the workbench
```

An upload is kept in `data/ldraw/` until it is imported. One that is older than an hour goes with the next upload.

LDraw is a trademark of the Estate of James Jessiman. The table of colours comes from `LDConfig.ldr` of LDraw.org, which
is licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The parts library itself is neither
included nor needed.

## Settings

| Environment variable | Default | |
|---|---|---|
| `GLOWBRICKS_PORT` | `3841` | Port for page, WebSocket and MCP |
| `GLOWBRICKS_HOST` | `127.0.0.1` | Address to listen on; anything but loopback requires a token |
| `GLOWBRICKS_TOKEN` | none | Token that pages and clients must send |
| `GLOWBRICKS_TLS_CERT`, `GLOWBRICKS_TLS_KEY` | none | PEM files; set both for HTTPS |
| `GLOWBRICKS_ALLOWED_HOSTS` | none | Further host names, separated by commas, under which the server is reached |
| `GLOWBRICKS_DATA_DIR` | `data` in the project folder | Where everything saved and the working copies are kept |
| `GLOWBRICKS_NO_OPEN` | none | `1` stops the browser from being opened at start |

## Access from other devices

By default only the computer on which GlowBricks runs can open the page. To use a tablet or a phone in the home network,
start it with the address of this computer in that network, for example `192.168.1.20`, and with a token:

```sh
export GLOWBRICKS_HOST=192.168.1.20 GLOWBRICKS_TOKEN=$(openssl rand -hex 32)
npm start
```

- *Open on another device*, in the menu of the Play tab, then shows the complete address,
  `http://192.168.1.20:3841/?token=<token>`. Open it on the tablet. A firewall on the computer must allow the port.
- The page removes the token from the address bar and remembers it for this browser tab, so reloading works, but a
  bookmark or a new tab needs the complete address again. Without a valid token the page says that it has no access.
- The token is a new one each time you run the first line. To keep the address, write down the token and set the same
  one again.
- `127.0.0.1` does not work any more then, on this computer either. With `GLOWBRICKS_HOST=0.0.0.0` the server listens on
  all addresses, and *Open on another device* and `get_viewer_url` show those for the network as well.
- MCP clients send the token as a header:
  `claude mcp add --transport http glowbricks http://<address>:3841/mcp --header "Authorization: Bearer <token>"`
- **Without HTTPS, the token and everything else travel unencrypted**, and whoever reads the token can change and delete
  everything. In a home network that you trust this may be acceptable; do not do it in a public one, and do not make the
  port reachable from the internet. The server logs a warning at startup. Set `GLOWBRICKS_TLS_CERT` and
  `GLOWBRICKS_TLS_KEY`, or put a reverse proxy with HTTPS in front. The certificate from `npm run cert` is only valid
  for localhost, so use one for the real address.
- Requests are accepted for localhost, `GLOWBRICKS_HOST`, and, if that is not loopback, the machine's own name and
  addresses. Add other names, for example of a reverse proxy, to `GLOWBRICKS_ALLOWED_HOSTS`. Browser requests must come
  from GlowBricks's own page.

## Security

Unlike in GlowTiles and GlowGrid, no code of users or of Claude is run here. Bricks, builds and stories are data, and
everything that comes in is checked against fixed formats and [limits](#limits). There are no user accounts. Whoever has
access, which means every program on this computer, or everybody with the token,

- can see, change and delete all bricks, builds and stories, also for good: undo does not bring back what was deleted
  from the data folder,
- can control what all open pages show, and what they read aloud,
- can fill the data folder, because the number of saved things is not limited,
- cannot run programs, and cannot read or write files outside of the data folder.

The page loads nothing from other servers.

## Limits

| | |
|---|---|
| Brick | 8 x 8 cells, 24 layers, 32 shapes |
| Build | 2,000 pieces of its own, 10,000,000 bricks with all builds inside; 6 builds inside each other, the outermost included; 128 x 128 cells, 256 layers, which is room for 4,194,304 of the smallest bricks |
| Story | 40 scenes; per scene 64 actors, 400 actions and 10,000,000 bricks. Above 1,000,000 visible bricks, those far away are drawn merged |
| Changes in one call | 500 |
| Undo | 100 changes each for brick, build and story |
| Names | 60 characters; descriptions, captions and spoken lines 300 |
| MCP request over HTTP | 2 MiB |
| LDraw file to import | 32 MiB, 500,000 lines that place a part, 5,000 models and parts in the file, 5,000 models counted once for each colour, 1,000 bricks that are new; at most 8 uploads that wait for their import |
| LDraw file to export | 200 million characters, which is more than can be imported |

The largest LDraw files need much memory on the server for a few seconds: about 1.2 GB for an import with 500,000 bricks,
and as much for an export with 200 million characters. An export with 1,000,000 bricks needs about 600 MB.

The page needs WebGL. If drawing is slow, it lowers the quality by itself. Add `?fps` to the address to see the frame
rate, and `?stress=5000&fps` for a test with 5,000 bricks.

## Development

`make` lists shortcuts for all of this, among them `make start`, `make stop`, `make restart`, `make status` and
`make backup`. They act on the server on `GLOWBRICKS_PORT`.

```sh
npm run dev         # server from source, restarts on changes
npm run dev:web     # page with hot reload on Vite's own port, connected to the server above
npm test
npm run typecheck
npm run build       # page and server into dist/
npm run e2e         # after a build: the page in a real browser, and MCP over stdio, HTTP and HTTPS
node scripts/gallery.mjs    # draws the pictures of all bricks, builds and stories again
node scripts/user-gallery.mjs    # the same for your own stories and builds on the running server, and writes their pages
```

`npm run e2e` and the gallery need a Chromium; set `GLOWBRICKS_CHROMIUM` to its path. The e2e test uses free ports and
temporary data folders. To test another build than the one in `dist/`, set `GLOWBRICKS_DIST`; `scripts/e2e.mjs` says
how.

`scripts/ldraw-colors.mjs` writes the table of colours, and `scripts/ldraw-check.mjs` compares every brick with its LDraw
part. Both need the LDraw library in the folder `LDRAWDIR`; nothing else does. After a change of the rules,
`node scripts/check-data.mjs` reads your own bricks, builds and stories and reports what would no longer be valid. It
changes nothing.

`src/engine` holds the bricks, the rules for putting them together, the changes, steps, stories, LDraw files and
everything ready-made, without any browser or Node dependency. `src/server` keeps the workbench and has the table of
commands that pages and MCP share, `src/web` is the page with one file per tab.
