/**
 * Масштаб всей вёрстки под размер экрана. Эталон — MacBook 1280×800: там 1rem = 16px.
 * На экране крупнее корневой кегль растёт во столько же раз (по меньшей из сторон,
 * чтобы на ультрашироком мониторе страница не стала выше окна), меньше 16px не бывает.
 *
 * Считаем от `screen`, а не от окна: увеличение браузера (Ctrl/Cmd +) размер экрана
 * не меняет, поэтому кегль в px тот же и браузер честно увеличивает страницу. Firefox
 * отдаёт `screen` в CSS-пикселях, там увеличение срабатывает только сверх нашего
 * масштаба. Узкое окно и сильное увеличение перестраивают раскладку брейкпоинтами
 * `@container page` (они в rem, см. globals.css).
 *
 * Строка уходит инлайн-скриптом в <head> (layout.tsx), чтобы кегль встал до первой
 * отрисовки и страница не прыгала. Атрибут style у <html> поэтому расходится с
 * серверным, отсюда `suppressHydrationWarning` у тега.
 */
export const UI_SCALE_SCRIPT = `(function () {
  var root = document.documentElement;
  function apply() {
    var k = Math.max(1, Math.min(screen.width / 1280, screen.height / 800));
    root.style.setProperty('--ui-root', (16 * k).toFixed(2) + 'px');
  }
  apply();
  addEventListener('resize', apply);
})();`;
