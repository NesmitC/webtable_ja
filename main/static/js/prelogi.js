// prelogi.js — тренировочные листы «Правописание предлогов» (задания 7–8).
// Смайлики с выбором буквы; проверка на сервере (/api/check-predlogi/):
// ключи и летопись ошибок/история — как у задания 9 (общий Task9Report).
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

        // === Проверка на сервере: подсветка, счёт, летопись и история ===
        var btn = container.querySelector('.prelogi-check');
        btn.addEventListener('click', function () {
            var answers = {};
            var chosen = 0;
            Array.prototype.forEach.call(lines, function (line) {
                var icon = line.querySelector('.smiley-icon');
                if (!icon) return;
                var letter = icon.textContent.trim();
                icon.classList.remove('correct', 'incorrect');
                if (letter === '😊') return;
                chosen += 1;
                answers[line.dataset.n] = letter;
            });
            result.hidden = false;
            if (!chosen) {
                result.classList.add('is-error');
                result.textContent = 'Сначала выбери хотя бы одну букву!';
                return;
            }
            btn.disabled = true;
            btn.textContent = 'Проверяем...';
            fetch('/api/check-predlogi/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRFToken': getCookie('csrftoken')
                },
                body: JSON.stringify({
                    exercise: parseInt(container.dataset.exercise, 10),
                    answers: answers
                })
            })
                .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
                .then(function (res) {
                    if (!res.ok || res.d.error) {
                        result.classList.add('is-error');
                        result.textContent = res.d.error || 'Не удалось проверить';
                        return;
                    }
                    var d = res.d;
                    Array.prototype.forEach.call(lines, function (line) {
                        var icon = line.querySelector('.smiley-icon');
                        if (!icon) return;
                        var v = d.results[line.dataset.n];
                        if (v === true) icon.classList.add('correct');
                        else if (v === false) icon.classList.add('incorrect');
                    });
                    result.classList.remove('is-error');
                    if (d.correct_count === d.total_count) {
                        result.textContent = '✅ Всё верно: ' + d.correct_count + ' из ' + d.total_count + '. Отличная работа!';
                    } else {
                        result.textContent = 'Верно ' + d.correct_count + ' из ' + d.total_count
                            + (chosen < d.total_count ? ' (отвечено ' + chosen + ')' : '')
                            + '. Красные буквы — ошибки: исправь и проверь ещё раз.';
                    }
                    if (window.Task9Report && d.report) {
                        window.Task9Report.renderInto(container, d.report, d.resolved || []);
                    }
                })
                .catch(function () {
                    result.classList.add('is-error');
                    result.textContent = 'Ошибка проверки. Попробуйте ещё раз.';
                })
                .finally(function () {
                    btn.disabled = false;
                    btn.textContent = 'Проверить';
                });
        });

        // === Отчёт при загрузке: летопись ошибок и история из БД ===
        var node = document.getElementById('predlogi-report-' + container.dataset.exercise);
        if (node && window.Task9Report) {
            try {
                var rep = JSON.parse(node.textContent);
                if (rep && typeof rep.attempts !== 'undefined') {
                    window.Task9Report.renderInto(container, rep, []);
                }
            } catch (e) { /* отчёт не критичен для упражнения */ }
        }
    }

    function getCookie(name) {
        var matches = document.cookie.match(
            new RegExp('(?:^|; )' + name.replace(/([\.$?*|{}\(\)\[\]\\\/\+^])/g, '\\$1') + '=([^;]*)'));
        return matches ? decodeURIComponent(matches[1]) : null;
    }

    document.querySelectorAll('.prelogi-block').forEach(initBlock);

    // клик вне любого блока закрывает все открытые списки
    document.addEventListener('click', function (e) {
        if (!e.target.closest('.prelogi-block')) closeAllOptions();
    });
})();