// prelogi.js — тренировочные листы «Правописание предлогов» (задания 7–8).
// Самодостаточен: смайлики с выбором буквы и проверка на клиенте, без API.
// На странице несколько упражнений (.prelogi-block) — у каждого своя кнопка.
// Стиль смайликов — общие классы из planning_style.css / task9.css.
(function () {
    'use strict';

    function escapeHtml(s) {
        return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    }

    function smileyHtml(options) {
        var items = options.map(function (l) {
            return '<span class="smiley-option" data-letter="' + l + '">' + l + '</span>';
        }).join('');
        return '<span class="smiley-button">'
            + '<span class="smiley-icon">😊</span>'
            + '<span class="smiley-options" style="display:none">' + items + '</span>'
            + '</span>';
    }

    function closeAllOptions() {
        document.querySelectorAll('.prelogi-block .smiley-options').forEach(function (o) {
            o.style.display = 'none';
        });
    }

    function initBlock(container) {
        var lines = container.querySelectorAll('.prelogi-line');
        var result = container.querySelector('.prelogi-result');

        // 😊 -> смайлик с выпадающим списком букв; слово целиком в nowrap-обёртку,
        // чтобы браузер не разрывал строку внутри слова (как в task9.js).
        Array.prototype.forEach.call(lines, function (line) {
            var options = (line.dataset.options || 'е,и').split(',');
            var tokens = (line.textContent || '').split(' ');
            var html = tokens.map(function (tok) {
                if (tok.indexOf('😊') === -1) return escapeHtml(tok);
                var inner = tok.replace('😊', smileyHtml(options));
                return '<span class="task9-word">' + inner + '</span>';
            }).join(' ');
            line.innerHTML = html;
        });

        // === Открыть список / выбрать букву / закрыть по клику вне ===
        container.addEventListener('click', function (e) {
            if (!e.target.closest('.smiley-button')) {
                closeAllOptions();
                return;
            }
            if (e.target.classList.contains('smiley-icon')) {
                e.preventDefault();
                e.stopPropagation();
                var opts = e.target.closest('.smiley-button').querySelector('.smiley-options');
                var wasOpen = opts.style.display === 'block';
                closeAllOptions();
                opts.style.display = wasOpen ? 'none' : 'block';
                return;
            }
            if (e.target.classList.contains('smiley-option')) {
                e.preventDefault();
                e.stopPropagation();
                var icon = e.target.closest('.smiley-button').querySelector('.smiley-icon');
                icon.textContent = e.target.dataset.letter;
                icon.classList.add('selected');
                icon.classList.remove('correct', 'incorrect');
                e.target.closest('.smiley-options').style.display = 'none';
                result.hidden = true;
            }
        });

        // === Проверка: подсветка и счёт, без летописи ===
        container.querySelector('.prelogi-check').addEventListener('click', function () {
            var total = 0, correct = 0, chosen = 0;
            Array.prototype.forEach.call(lines, function (line) {
                var icon = line.querySelector('.smiley-icon');
                if (!icon) return;
                total += 1;
                var letter = icon.textContent.trim();
                icon.classList.remove('correct', 'incorrect');
                if (letter === '😊') return;
                chosen += 1;
                if (letter === line.dataset.key) {
                    correct += 1;
                    icon.classList.add('correct');
                } else {
                    icon.classList.add('incorrect');
                }
            });
            result.hidden = false;
            if (!chosen) {
                result.classList.add('is-error');
                result.textContent = 'Сначала выбери хотя бы одну букву!';
                return;
            }
            result.classList.remove('is-error');
            if (correct === total) {
                result.textContent = '✅ Всё верно: ' + correct + ' из ' + total + '. Отличная работа!';
            } else {
                result.textContent = 'Верно ' + correct + ' из ' + total
                    + (chosen < total ? ' (отвечено ' + chosen + ')' : '')
                    + '. Красные буквы — ошибки: исправь и проверь ещё раз.';
            }
        });
    }

    document.querySelectorAll('.prelogi-block').forEach(initBlock);

    // клик вне любого блока закрывает все открытые списки
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.prelogi-block')) closeAllOptions();
    });
})();