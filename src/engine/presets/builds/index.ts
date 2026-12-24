import type { Library } from '../../resolve.js';
import type { BuildDef } from '../../types.js';
import { butterfly } from './butterfly.js';
import { castle } from './castle.js';
import { dinosaur } from './dinosaur.js';
import { dragonCastle } from './dragon-castle.js';
import { dragon } from './dragon.js';
import { lighthouse } from './lighthouse.js';
import { owl } from './owl.js';
import { raceCar } from './race-car.js';
import { robot } from './robot.js';
import { rocket } from './rocket.js';
import { sailingShip } from './sailing-ship.js';
import { snail } from './snail.js';
import { spaceStation } from './space-station.js';
import { submarine } from './submarine.js';
import { tower } from './tower.js';
import { train } from './train.js';
import { ufo } from './ufo.js';
import { unicorn } from './unicorn.js';
import { windmill } from './windmill.js';
import { winterTree } from './winter-tree.js';

/** A ready-made build. It is made when it is first needed; the library holds all built-in bricks and builds. */
export interface BuildPreset {
  /** Also the id of the build that make() returns. */
  id: string;
  make(lib: Library): BuildDef;
}

/** The ready-made builds in gallery order. */
export const BUILD_PRESETS: readonly BuildPreset[] = [
  rocket,
  ufo,
  spaceStation,
  robot,
  dragon,
  tower,
  castle,
  dragonCastle,
  dinosaur,
  unicorn,
  owl,
  butterfly,
  snail,
  raceCar,
  train,
  submarine,
  sailingShip,
  lighthouse,
  windmill,
  winterTree,
];
