// Общая полка: все модели на одной странице, от простой сборки к сложной.
// Порядок посчитан: время полной сборки (tools/play.mjs), число действий руками и число деталей, поровну.
// open: сколько первых открыто сразу; каждая следующая открывается, когда собрана предыдущая.
import { enigma } from './engines/enigma.js';
import { cassette } from './engines/cassette.js';
import { red } from './engines/red.js';
import { stirling } from './engines/stirling.js';
import { lock } from './engines/lock.js';
import { antikythera } from './engines/antikythera.js';
import { musicbox } from './engines/musicbox.js';
import { radial } from './engines/radial.js';
import { watch } from './engines/watch.js';
import { curta } from './engines/curta.js';
import { v8 } from './engines/v8.js';
window.CFG = { engines: [enigma, cassette, red, stirling, lock, antikythera, musicbox, radial, watch, curta, v8], key: 'pocket-workshop', open: 2 };
await import('./game.js');
