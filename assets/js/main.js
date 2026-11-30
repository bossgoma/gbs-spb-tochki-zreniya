/* ==========================================================================
   СПб ГБУК ГСЦБС «Точки зрения» — Интерактивные модули и режим ГОСТ Р 52872
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'gscbs_a11y_v1';
  var DEFAULT_A11Y = {
    on: false,
    size: 'md',
    scheme: 'bw',
    img: 'on',
    spacing: 'normal',
    font: 'sans'
  };

  function loadA11y() {
    try {
      var raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return Object.assign({}, DEFAULT_A11Y);
      return Object.assign({}, DEFAULT_A11Y, JSON.parse(raw));
    } catch (e) {
      return Object.assign({}, DEFAULT_A11Y);
    }
  }

  function saveA11y(state) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (e) {
      /* ignore storage errors */
    }
  }

  function applyA11y(state) {
    var root = document.documentElement;
    if (state.on) {
      root.setAttribute('data-a11y', 'on');
      root.setAttribute('data-a11y-size', state.size);
      root.setAttribute('data-a11y-scheme', state.scheme);
      root.setAttribute('data-a11y-img', state.img);
      root.setAttribute('data-a11y-spacing', state.spacing);
      root.setAttribute('data-a11y-font', state.font);
    } else {
      root.removeAttribute('data-a11y');
      root.removeAttribute('data-a11y-size');
      root.removeAttribute('data-a11y-scheme');
      root.removeAttribute('data-a11y-img');
      root.removeAttribute('data-a11y-spacing');
      root.removeAttribute('data-a11y-font');
    }
    syncA11yControls(state);
  }

  function syncA11yControls(state) {
    var toggles = document.querySelectorAll('[data-a11y-toggle]');
    toggles.forEach(function (btn) {
      btn.setAttribute('aria-pressed', state.on ? 'true' : 'false');
      var textEl = btn.querySelector('[data-a11y-toggle-label]');
      if (textEl) {
        textEl.textContent = state.on ? 'Обычная версия' : 'Версия для слабовидящих';
      }
    });

    document.querySelectorAll('[data-a11y-set]').forEach(function (btn) {
      var key = btn.getAttribute('data-a11y-key');
      var val = btn.getAttribute('data-a11y-set');
      btn.setAttribute('aria-pressed', state[key] === val ? 'true' : 'false');
    });
  }

  function injectAltFallbacks() {
    document.querySelectorAll('main img[alt]').forEach(function (img) {
      if (img.dataset.altInjected) return;
      var alt = (img.getAttribute('alt') || '').trim();
      if (!alt) return;
      var box = document.createElement('div');
      box.className = 'a11y-alt-box';
      box.textContent = 'Изображение: ' + alt;
      img.insertAdjacentElement('afterend', box);
      img.dataset.altInjected = '1';
    });
  }

  function initA11y() {
    var state = loadA11y();
    applyA11y(state);
    injectAltFallbacks();

    document.querySelectorAll('[data-a11y-toggle]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.on = !state.on;
        saveA11y(state);
        applyA11y(state);
      });
    });

    document.querySelectorAll('[data-a11y-set]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        var key = btn.getAttribute('data-a11y-key');
        var val = btn.getAttribute('data-a11y-set');
        state.on = true;
        state[key] = val;
        saveA11y(state);
        applyA11y(state);
      });
    });

    document.querySelectorAll('[data-a11y-reset]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state = Object.assign({}, DEFAULT_A11Y);
        saveA11y(state);
        applyA11y(state);
      });
    });
  }

  /* ==========================================================================
     Актуальный статус работы библиотеки на сегодня (по времени СПб / МСК)
     ========================================================================== */
  function initTodaySchedule() {
    var target = document.getElementById('today-hours');
    if (!target) return;

    var now = new Date();
    var day = now.getDay(); // 0=Вс, 1=Пн..5=Пт, 6=Сб
    var date = now.getDate();
    var nextWeek = new Date(now.getFullYear(), now.getMonth(), date + 7);
    var isLastThursday = day === 4 && nextWeek.getMonth() !== now.getMonth();

    var text = 'Пн–Пт 11:00–20:00, Сб 11:00–19:00';
    if (isLastThursday) {
      text = 'Сегодня санитарный день (последний четверг месяца)';
    } else if (day === 0) {
      text = 'Сегодня выходной · завтра с 11:00 до 20:00';
    } else if (day === 6) {
      text = 'Сегодня открыто: 11:00–19:00';
    } else {
      text = 'Сегодня открыто: 11:00–20:00';
    }
    target.textContent = text;
  }

  /* ==========================================================================
     Мобильное меню
     ========================================================================== */
  function initMobileNav() {
    var toggle = document.getElementById('nav-toggle');
    var drawer = document.getElementById('mobile-drawer');
    if (!toggle || !drawer) return;

    function closeDrawer() {
      drawer.classList.remove('is-open');
      toggle.setAttribute('aria-expanded', 'false');
    }

    toggle.addEventListener('click', function () {
      var open = drawer.classList.toggle('is-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && drawer.classList.contains('is-open')) {
        closeDrawer();
        toggle.focus();
      }
    });
  }

  /* ==========================================================================
     Контакты: переключение адресов на карте + поиск по отделам + форма
     ========================================================================== */
  function initContactsPage() {
    var branchBtns = document.querySelectorAll('[data-branch-btn]');
    var mapIframe = document.getElementById('branch-map-frame');
    var mapCaption = document.getElementById('branch-map-caption');
    var mapLink = document.getElementById('branch-map-link');

    if (branchBtns.length && mapIframe) {
      branchBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          branchBtns.forEach(function (b) {
            b.setAttribute('aria-pressed', 'false');
          });
          btn.setAttribute('aria-pressed', 'true');
          var embedUrl = btn.getAttribute('data-map-embed');
          var externalUrl = btn.getAttribute('data-map-url');
          var label = btn.getAttribute('data-map-label');
          if (embedUrl) mapIframe.src = embedUrl;
          if (mapCaption && label) mapCaption.textContent = label;
          if (mapLink && externalUrl) mapLink.href = externalUrl;
        });
      });
    }

    // Фильтр справочника отделов
    var deptSearch = document.getElementById('dept-search');
    var deptTable = document.getElementById('dept-table');
    var deptCount = document.getElementById('dept-count');
    if (deptSearch && deptTable) {
      var rows = Array.prototype.slice.call(deptTable.querySelectorAll('tbody tr'));
      deptSearch.addEventListener('input', function () {
        var q = deptSearch.value.trim().toLowerCase();
        var visible = 0;
        rows.forEach(function (row) {
          var match = !q || row.textContent.toLowerCase().indexOf(q) !== -1;
          row.hidden = !match;
          if (match) visible++;
        });
        if (deptCount) {
          deptCount.textContent = q
            ? 'Найдено отделов: ' + visible + ' из ' + rows.length
            : 'Всего в справочнике: ' + rows.length + ' отделов';
        }
      });
    }

    // Копирование реквизитов
    var copyBtn = document.getElementById('copy-requisites-btn');
    var copyStatus = document.getElementById('copy-requisites-status');
    if (copyBtn) {
      copyBtn.addEventListener('click', function () {
        var text = [
          'СПб ГБУК ГСЦБС (Государственная специальная центральная библиотека для слепых и слабовидящих)',
          'Юридический адрес: 197198, г. Санкт-Петербург, ул. Стрельнинская, д. 11, лит. А',
          'ИНН: 7813098027 | КПП: 781301001 | ОГРН: 1037828004323',
          'Получатель: Комитет финансов Санкт-Петербурга (СПб ГБУК ГСЦБС л/с 0171006)',
          'Казначейский счёт: 03224643400000007200',
          'ЕКС: 40102810945370000005 | БИК: 014030106',
          'Банк: СЕВЕРО-ЗАПАДНОЕ ГУ БАНКА РОССИИ//УФК по г. Санкт-Петербургу',
          'Директор: Устинова Ольга Юрьевна | Тел.: (812) 417-52-11'
        ].join('\n');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () {
            if (copyStatus) copyStatus.textContent = 'Реквизиты скопированы в буфер обмена.';
          });
        } else if (copyStatus) {
          copyStatus.textContent = 'Выделите нужные строки в таблице выше для копирования.';
        }
      });
    }

    // Форма «Спроси библиотекаря»
    var askForm = document.getElementById('ask-librarian-form');
    var feedback = document.getElementById('ask-feedback');
    if (askForm && feedback) {
      askForm.addEventListener('submit', function (e) {
        e.preventDefault();
        if (!askForm.checkValidity()) {
          askForm.reportValidity();
          return;
        }
        var nameInput = askForm.querySelector('#ask-name');
        var name = nameInput ? nameInput.value.trim() : '';
        feedback.textContent =
          (name ? name + ', ваше ' : 'Ваше ') +
          'обращение принято. Дежурный библиограф ответит на указанный e-mail в рабочие часы библиотеки (Пн–Пт 11:00–20:00, Сб 11:00–19:00). Для срочной справки звоните по телефону (812) 417-52-28.';
        feedback.classList.add('is-visible');
        askForm.reset();
        feedback.focus();
      });
    }
  }

  /* ==========================================================================
     Афиша: фильтрация по направлениям, поиск и нативное окно <dialog>
     ========================================================================== */
  function initEventsPage() {
    var grid = document.getElementById('events-grid');
    var catBtns = document.querySelectorAll('[data-event-filter]');
    var searchInput = document.getElementById('event-search');
    var statusEl = document.getElementById('events-status');

    if (grid) {
      var cards = Array.prototype.slice.call(grid.querySelectorAll('[data-event-card]'));
      var activeCat = 'all';

      function updateEvents() {
        var q = searchInput ? searchInput.value.trim().toLowerCase() : '';
        var shown = 0;
        cards.forEach(function (card) {
          var cat = card.getAttribute('data-category') || '';
          var matchCat = activeCat === 'all' || cat === activeCat;
          var matchText = !q || card.textContent.toLowerCase().indexOf(q) !== -1;
          var visible = matchCat && matchText;
          card.hidden = !visible;
          if (visible) shown++;
        });
        if (statusEl) {
          statusEl.textContent = shown
            ? 'Показано мероприятий: ' + shown
            : 'По выбранному фильтру мероприятий не найдено. Попробуйте сбросить поиск или выбрать «Все направления».';
        }
      }

      catBtns.forEach(function (btn) {
        btn.addEventListener('click', function () {
          activeCat = btn.getAttribute('data-event-filter') || 'all';
          catBtns.forEach(function (b) {
            b.setAttribute('aria-pressed', b === btn ? 'true' : 'false');
          });
          updateEvents();
        });
      });

      if (searchInput) {
        searchInput.addEventListener('input', updateEvents);
      }
      updateEvents();
    }

    // Нативное <dialog> окно подробностей события (работает и на главной, и в афише)
    var dialog = document.getElementById('event-dialog');
    if (dialog && typeof dialog.showModal === 'function') {
      var dTitle = document.getElementById('dialog-title');
      var dDate = document.getElementById('dialog-date');
      var dCat = document.getElementById('dialog-cat');
      var dAge = document.getElementById('dialog-age');
      var dPlace = document.getElementById('dialog-place');
      var dDesc = document.getElementById('dialog-desc');
      var closeBtn = dialog.querySelector('[data-dialog-close]');

      document.querySelectorAll('[data-open-event]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var card = btn.closest('[data-event-card]');
          if (!card) return;
          if (dTitle) dTitle.textContent = card.getAttribute('data-title') || '';
          if (dDate) dDate.textContent = card.getAttribute('data-date') || '';
          if (dCat) dCat.textContent = card.getAttribute('data-cat-label') || '';
          if (dAge) dAge.textContent = card.getAttribute('data-age') || '12+';
          if (dPlace) dPlace.textContent = card.getAttribute('data-place') || 'ул. Стрельнинская, д. 11 (Конференц-зал / Выставочный зал)';
          if (dDesc) dDesc.textContent = card.getAttribute('data-full-desc') || '';
          dialog.showModal();
        });
      });

      if (closeBtn) {
        closeBtn.addEventListener('click', function () {
          dialog.close();
        });
      }

      // Закрытие по клику на затемнённый фон (light dismiss fallback)
      dialog.addEventListener('click', function (e) {
        var rect = dialog.getBoundingClientRect();
        var inside =
          rect.top <= e.clientY &&
          e.clientY <= rect.top + rect.height &&
          rect.left <= e.clientX &&
          e.clientX <= rect.left + rect.width;
        if (!inside) {
          dialog.close();
        }
      });
    }
  }

  document.addEventListener('DOMContentLoaded', function () {
    initA11y();
    initTodaySchedule();
    initMobileNav();
    initContactsPage();
    initEventsPage();
  });
})();
