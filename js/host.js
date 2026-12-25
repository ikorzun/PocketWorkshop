// Где живёт игра: сюда она отдаёт сохранения и отсюда узнаёт о паузе.
// На своём сайте всё хранит браузер. В сборке для Playgama этот файл заменяет tools/playgama/host.js.
export const host = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  tell() {},          // события хода: 'started', 'step', 'stuck', 'learned', 'quit', 'built', 'left', имя вещи и подробности (where() в js/game.js)
  watch() {},         // { pause(да), sound(да) } — площадка просит замереть или замолчать
};
