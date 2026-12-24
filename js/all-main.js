// Общая полка: все модели на одной странице, всё открыто сразу.
import { antikythera } from './engines/antikythera.js';
import { enigma } from './engines/enigma.js';
import { cassette } from './engines/cassette.js';
import { v8 } from './engines/v8.js';
import { musicbox } from './engines/musicbox.js';
import { lock } from './engines/lock.js';
import { curta } from './engines/curta.js';
import { watch } from './engines/watch.js';
import { radial } from './engines/radial.js';
import { stirling } from './engines/stirling.js';
import { red } from './engines/red.js';
window.CFG = { engines: [antikythera, enigma, cassette, v8, musicbox, lock, curta, watch, radial, stirling, red], key: 'pocket-workshop', open: true };
await import('./game.js');
