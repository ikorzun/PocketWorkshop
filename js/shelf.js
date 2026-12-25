// Общая полка: все модели на одной странице, от простой сборки к сложной.
// Порядок посчитан: время полной сборки (tools/play.mjs), число действий руками и число деталей, поровну.
// open: сколько первых открыто сразу; каждая следующая открывается, когда собрана предыдущая.
import { lighter } from './engines/lighter.js';
import { nixie } from './engines/nixie.js';
import { enigma } from './engines/enigma.js';
import { casio } from './engines/casio.js';
import { cassette } from './engines/cassette.js';
import { keyboard } from './engines/keyboard.js';
import { red } from './engines/red.js';
import { stirling } from './engines/stirling.js';
import { gamepad } from './engines/gamepad.js';
import { fish } from './engines/fish.js';
import { scope } from './engines/scope.js';
import { lock } from './engines/lock.js';
import { camera } from './engines/camera.js';
import { bird } from './engines/bird.js';
import { antikythera } from './engines/antikythera.js';
import { musicbox } from './engines/musicbox.js';
import { wankel } from './engines/wankel.js';
import { radial } from './engines/radial.js';
import { watch } from './engines/watch.js';
import { curta } from './engines/curta.js';
import { v8 } from './engines/v8.js';
window.CFG = { engines: [lighter, nixie, enigma, casio, cassette, keyboard, red, stirling, gamepad, fish, scope, lock, camera, bird, antikythera, musicbox, wankel, radial, watch, curta, v8], key: 'pocket-workshop', open: 2 };
