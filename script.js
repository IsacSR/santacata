document.addEventListener('DOMContentLoaded', () => {
  const STATUS_KEY = 'roteiro_sc_status_v4';
  const MEMO_KEY = 'roteiro_sc_memos_v4';
  const THEME_KEY = 'roteiro_sc_theme_v4';
  const CUSTOM_STOPS_KEY = 'roteiro_sc_custom_stops_v4';
  const DELETED_STOPS_KEY = 'roteiro_sc_deleted_stops_v4';

  const savedStatus = JSON.parse(localStorage.getItem(STATUS_KEY) || '{}');
  const savedMemos = JSON.parse(localStorage.getItem(MEMO_KEY) || '{}');
  const customStops = JSON.parse(localStorage.getItem(CUSTOM_STOPS_KEY) || '[]');
  const deletedStops = JSON.parse(localStorage.getItem(DELETED_STOPS_KEY) || '[]');

  // 1. Modo Claro / Escuro
  const themeBtn = document.getElementById('theme-toggle');
  if (localStorage.getItem(THEME_KEY) === 'dark') {
    document.body.classList.add('dark-mode');
    themeBtn.textContent = '☀️ Modo Claro';
  }

  themeBtn.addEventListener('click', () => {
    const isDark = document.body.classList.toggle('dark-mode');
    themeBtn.textContent = isDark ? '☀️ Modo Claro' : '🌙 Modo Escuro';
    localStorage.setItem(THEME_KEY, isDark ? 'dark' : 'light');
  });

  // 2. Navegação entre Abas (Dia 1 / Dia 2)
  const tabButtons = document.querySelectorAll('.tab-btn');
  const tabContents = document.querySelectorAll('.tab-content');

  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const target = btn.dataset.target;
      tabButtons.forEach(b => b.classList.remove('active'));
      tabContents.forEach(c => c.classList.remove('active'));

      btn.classList.add('active');
      document.getElementById(`tab-${target}`).classList.add('active');
    });
  });

  // 3. Criar HTML de uma Parada Personalizada
  function renderCustomStop(stop) {
    const timeline = document.getElementById(`timeline-${stop.day}`);
    if (!timeline) return;

    const encodedQuery = encodeURIComponent(stop.address);
    const article = document.createElement('article');
    article.className = 'stop-card';
    article.dataset.day = stop.day;
    article.dataset.stop = stop.id;

    article.innerHTML = `
      <div class="stop-marker">+</div>
      <div class="stop-header">
        <div>
          <span class="stop-tag">${stop.tag || 'Parada Extra'}</span>
          <h2 class="stop-title">${stop.name}</h2>
        </div>
        <div class="card-controls">
          <button class="check-btn" type="button">✓ Concluir</button>
          <button class="delete-btn" type="button" title="Remover parada">🗑️</button>
        </div>
      </div>
      <p class="stop-address">📍 ${stop.address}</p>
      <p class="stop-desc">${stop.desc || 'Parada personalizada adicionada ao roteiro.'}</p>
      <textarea class="stop-memo" placeholder="✏️ Anotação rápida..."></textarea>
      <div class="actions">
        <a class="btn btn-gmaps" href="https://www.google.com/maps/search/?api=1&query=${encodedQuery}" target="_blank" rel="noopener">🗺️ Google Maps</a>
        <a class="btn btn-waze" href="https://waze.com/ul?q=${encodedQuery}&navigate=yes" target="_blank" rel="noopener">🚙 Ir com Waze</a>
      </div>
    `;

    timeline.appendChild(article);
    bindCardEvents(article);
  }

  // 4. Vincular Eventos aos Cartões
  function bindCardEvents(card) {
    const stopId = card.dataset.stop;

    if (deletedStops.includes(stopId)) {
      card.remove();
      return;
    }

    const checkBtn = card.querySelector('.check-btn');
    const deleteBtn = card.querySelector('.delete-btn');
    const memoInput = card.querySelector('.stop-memo');

    if (savedStatus[stopId]) {
      card.classList.add('completed');
      checkBtn.textContent = '✓ Concluído';
    }

    if (savedMemos[stopId]) {
      memoInput.value = savedMemos[stopId];
    }

    checkBtn.addEventListener('click', () => {
      const isDone = card.classList.toggle('completed');
      checkBtn.textContent = isDone ? '✓ Concluído' : '✓ Concluir';
      savedStatus[stopId] = isDone;
      localStorage.setItem(STATUS_KEY, JSON.stringify(savedStatus));
      updateAllProgress();
    });

    deleteBtn.addEventListener('click', () => {
      if (confirm('Deseja remover esta parada do roteiro?')) {
        deletedStops.push(stopId);
        localStorage.setItem(DELETED_STOPS_KEY, JSON.stringify(deletedStops));
        card.remove();
        updateAllProgress();
      }
    });

    memoInput.addEventListener('input', () => {
      savedMemos[stopId] = memoInput.value;
      localStorage.setItem(MEMO_KEY, JSON.stringify(savedMemos));
    });
  }

  // Inicializar paradas existentes e personalizadas
  document.querySelectorAll('.stop-card').forEach(bindCardEvents);
  customStops.forEach(renderCustomStop);

  // 5. Modal para Adicionar Postos / Paradas
  const modal = document.getElementById('add-modal');
  const form = document.getElementById('add-stop-form');

  document.querySelectorAll('.btn-add-stop').forEach(btn => {
    btn.addEventListener('click', () => {
      document.getElementById('modal-day').value = btn.dataset.day;
      modal.classList.remove('hidden');
    });
  });

  document.getElementById('cancel-modal').addEventListener('click', () => {
    modal.classList.add('hidden');
    form.reset();
  });

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const newStop = {
      id: 'custom_' + Date.now(),
      day: document.getElementById('modal-day').value,
      name: document.getElementById('stop-name').value.trim(),
      tag: document.getElementById('stop-tag').value.trim(),
      address: document.getElementById('stop-address').value.trim(),
      desc: document.getElementById('stop-desc').value.trim()
    };

    customStops.push(newStop);
    localStorage.setItem(CUSTOM_STOPS_KEY, JSON.stringify(customStops));

    renderCustomStop(newStop);
    updateAllProgress();

    modal.classList.add('hidden');
    form.reset();
  });

  // 6. Atualizar Barras de Progresso
  function updateProgress(day) {
    const cards = document.querySelectorAll(`.stop-card[data-day="${day}"]`);
    const total = cards.length;
    const done = Array.from(cards).filter(c => c.classList.contains('completed')).length;
    const percent = total > 0 ? Math.round((done / total) * 100) : 0;

    document.getElementById(`progress-fill-${day}`).style.width = `${percent}%`;
    document.getElementById(`progress-text-${day}`).textContent = `${done} de ${total} paradas (${percent}%)`;
  }

  function updateAllProgress() {
    updateProgress('dia1');
    updateProgress('dia2');
  }

  updateAllProgress();
});