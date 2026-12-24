// Где живёт игра: сюда она отдаёт сохранения и отсюда узнаёт о паузе.
// На своём сайте всё хранит браузер. В сборке для Playgama этот файл заменяет tools/playgama/host.js.
export const host = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
  tell() {},          // события хода: 'started', 'built', 'left' и имя вещи
  watch() {},         // { pause(да), sound(да) } — площадка просит замереть или замолчать
};
