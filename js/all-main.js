// Запуск. Модули грузятся по очереди, одной цепочкой: Safari сбивается, когда несколько import() ждут один файл с await на верхнем уровне.
try {
  await import('./shelf.js'); await import('./game.js');
} catch (e) {      // что-то не загрузилось: сказать об этом и дать повторить
  const $ = id => document.getElementById(id), b = $('play').cloneNode(); console.error(e);
  $('sub').textContent = 'Some parts did not load. Check your connection'; b.textContent = 'Try Again'; b.addEventListener('click', () => location.reload()); $('play').replaceWith(b); $('begin').hidden = false;
}
