// SkillLink WebApp - Main Application Logic

// Global state
const state = {
  currentTab: 'home',
  user: null,
  initData: '',
  skills: [],
  sessions: {
    incoming: { pending: [], negotiations: [], scheduled: [], confirmed: [], active: [], waiting_complete: [], completed: [], cancelled: [] },
    outgoing: { pending: [], negotiations: [], scheduled: [], confirmed: [], active: [], waiting_complete: [], completed: [], cancelled: [] }
  },
  showOnboarding: true,
  searchResults: []
};

// API Base URL
const API_BASE = window.location.origin;

// Initialize Telegram WebApp
const tg = window.Telegram?.WebApp;
if (tg) {
  try {
    tg.ready();
    tg.expand();
    state.initData = tg.initData || '';
    console.log('✅ Telegram WebApp initialized');
  } catch (error) {
    console.warn('⚠️ Telegram WebApp error:', error);
    state.initData = '';
  }
} else {
  console.warn('⚠️ Telegram WebApp not available, running in development mode');
  state.initData = '';
}

// Utility: API Call
async function apiCall(endpoint, options = {}) {
  try {
    console.log(`🔄 API call: ${endpoint}`);
    const response = await fetch(`${API_BASE}${endpoint}`, {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    });
    
    if (!response.ok) {
      const errorText = await response.text();
      console.error(`❌ API error ${response.status}:`, errorText);
      throw new Error(`HTTP ${response.status}: ${errorText}`);
    }
    
    const data = await response.json();
    console.log(`✅ API success: ${endpoint}`);
    return data;
  } catch (error) {
    console.error('❌ API call failed:', error);
    // Показываем пользователю понятную ошибку
    showError(`Ошибка соединения: ${error.message}`);
    throw error;
  }
}

// Show error message to user
function showError(message) {
  const errorDiv = document.createElement('div');
  errorDiv.className = 'error-message';
  errorDiv.innerHTML = `
    <div style="
      position: fixed;
      top: 20px;
      left: 50%;
      transform: translateX(-50%);
      background: #ff4444;
      color: white;
      padding: 15px 20px;
      border-radius: 8px;
      z-index: 10000;
      max-width: 90%;
      text-align: center;
      box-shadow: 0 4px 12px rgba(0,0,0,0.3);
    ">
      ⚠️ ${message}
    </div>
  `;
  document.body.appendChild(errorDiv);
  
  // Убираем через 5 секунд
  setTimeout(() => {
    if (errorDiv.parentNode) {
      errorDiv.parentNode.removeChild(errorDiv);
    }
  }, 5000);
}

// Check if running in Telegram
function checkTelegramEnvironment() {
  if (!state.initData) {
    console.warn('⚠️ Telegram initData не найден, работаем в режиме разработки');
    // В режиме разработки используем 'demo' для API
    state.initData = 'demo';
    return true;
  }
  return true;
}

// Show onboarding for new users
function showOnboarding() {
  if (!state.showOnboarding) return;
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3 class="modal-title">🎉 Добро пожаловать в SkillLink!</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="text-center mb-6">
          <div class="empty-icon">🤝</div>
          <h4 class="empty-title">Обменивайтесь навыками</h4>
          <p class="empty-description">
            Находите людей для взаимного обучения и обмена знаниями
          </p>
        </div>
        
        <div class="space-y-4">
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">1</div>
            <div>
              <h5 class="font-semibold">Найдите навык</h5>
              <p class="text-sm text-secondary">Просматривайте навыки других пользователей</p>
            </div>
          </div>
          
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">2</div>
            <div>
              <h5 class="font-semibold">Оставьте заявку</h5>
              <p class="text-sm text-secondary">Отправьте запрос на обучение</p>
            </div>
          </div>
          
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">3</div>
            <div>
              <h5 class="font-semibold">Обсудите детали</h5>
              <p class="text-sm text-secondary">Договоритесь о встрече через чат</p>
            </div>
          </div>
          
          <div class="flex items-center gap-3">
            <div class="w-8 h-8 bg-primary rounded-full flex items-center justify-center text-white font-bold">4</div>
            <div>
              <h5 class="font-semibold">Проведите встречу</h5>
              <p class="text-sm text-secondary">Встретьтесь и обменяйтесь знаниями</p>
            </div>
          </div>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-primary btn-full" onclick="startUsingApp()">
          Начать использовать
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

function startUsingApp() {
  state.showOnboarding = false;
  localStorage.setItem('skilllink_onboarding_completed', 'true');
  closeModal();
}

// Force apply modern styles
function forceModernStyles() {
  // Force body styles
  document.body.style.cssText = `
    background: #F8FAFC !important;
    font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif !important;
    margin: 0 !important;
    padding: 0 !important;
    color: #1F2937 !important;
    line-height: 1.6 !important;
  `;
  
  // Force app container styles
  const app = document.getElementById('app');
  if (app) {
    app.style.cssText = `
      min-height: 100vh !important;
      display: flex !important;
      flex-direction: column !important;
    `;
  }
  
  // Force header styles
  const header = document.querySelector('.header');
  if (header) {
    header.style.cssText = `
      background: #FFFFFF !important;
      border-bottom: 1px solid #E5E7EB !important;
      padding: 1rem 1rem 1.5rem !important;
      box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1) !important;
      position: sticky !important;
      top: 0 !important;
      z-index: 100 !important;
    `;
  }
  
  // Force content styles
  const content = document.querySelector('.content');
  if (content) {
    content.style.cssText = `
      flex: 1 !important;
      padding: 1rem !important;
      padding-bottom: 5rem !important;
    `;
  }
  
  // Force tabs styles
  const tabs = document.querySelector('.tabs');
  if (tabs) {
    tabs.style.cssText = `
      position: fixed !important;
      bottom: 0 !important;
      left: 0 !important;
      right: 0 !important;
      background: #FFFFFF !important;
      border-top: 1px solid #E5E7EB !important;
      display: flex !important;
      padding: 0.5rem 0 !important;
      box-shadow: 0 -4px 6px -1px rgba(0, 0, 0, 0.1) !important;
      z-index: 1000 !important;
    `;
  }
  
  // Apply styles to all skill cards
  setTimeout(() => {
    const skillCards = document.querySelectorAll('.skill-card');
    skillCards.forEach(card => {
      card.style.cssText = `
        background: #FFFFFF !important;
        border-radius: 1rem !important;
        padding: 1.5rem !important;
        box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1) !important;
        border: 1px solid #E5E7EB !important;
        margin-bottom: 1rem !important;
        position: relative !important;
        transition: all 0.25s ease-in-out !important;
        width: 100% !important;
      `;
      
      // Add gradient border
      card.style.borderTop = '4px solid';
      card.style.borderImage = 'linear-gradient(90deg, #6366F1, #8B5CF6) 1';
    });
    
    // Apply styles to all buttons
    const buttons = document.querySelectorAll('.btn');
    buttons.forEach(btn => {
      if (btn.classList.contains('btn-primary')) {
        btn.style.cssText = `
          background: linear-gradient(135deg, #6366F1, #8B5CF6) !important;
          color: white !important;
          border-radius: 0.75rem !important;
          padding: 0.75rem 1.5rem !important;
          border: none !important;
          cursor: pointer !important;
          transition: all 0.15s ease-in-out !important;
          display: inline-flex !important;
          align-items: center !important;
          justify-content: center !important;
          gap: 0.5rem !important;
          font-weight: 500 !important;
          text-decoration: none !important;
        `;
      }
    });
  }, 100);
}

// Initialize App
async function initApp() {
  // Устанавливаем initData в начале
  if (!state.initData) {
    state.initData = 'demo';
  }
  
  if (!checkTelegramEnvironment()) return;

  // Force apply modern styles immediately
  forceModernStyles();

  // Check if user has completed onboarding
  const onboardingCompleted = localStorage.getItem('skilllink_onboarding_completed');
  if (!onboardingCompleted) {
    state.showOnboarding = true;
  }

  try {
    // Authenticate user
    if (state.initData) {
      const authData = await apiCall('/api/auth/telegram', {
        method: 'POST',
        body: JSON.stringify({ initData: state.initData })
      });
      state.user = authData.user;
    } else {
      // Demo mode without auth
      console.log('🔧 Режим разработки: работаем без авторизации');
      state.user = {
        id: 0,
        username: 'demo_user',
        name: 'Демо пользователь',
        city: 'Москва'
      };
    }
    
    // Setup tab navigation
    setupTabs();
    
    // Show onboarding for new users
    if (state.showOnboarding) {
      setTimeout(() => showOnboarding(), 500);
    }
    
    // Show home tab by default
    showTab('home');
    
  } catch (error) {
    document.getElementById('content').innerHTML = `
      <div class="error">
        <h3>⚠️ Ошибка авторизации</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
}

// Setup tabs
function setupTabs() {
  const tabButtons = document.querySelectorAll('.tab-btn');
  
  tabButtons.forEach(btn => {
    btn.addEventListener('click', () => {
      const tab = btn.dataset.tab;
      
      // Update active state
      tabButtons.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      
      // Show tab content
      showTab(tab);
    });
  });
}

// Show tab content
async function showTab(tab) {
  state.currentTab = tab;
  const content = document.getElementById('content');
  
  content.innerHTML = `
    <div class="loading">
      <div class="loading-spinner"></div>
      <div class="loading-text">Загрузка...</div>
    </div>
  `;
  
  try {
    switch (tab) {
      case 'home':
        await renderHomeTab(content);
        break;
      case 'activities':
        await renderActivitiesTab(content);
        break;
      case 'profile':
        await renderProfileTab(content);
        break;
    }
    
    // Force apply styles after rendering
    setTimeout(() => forceModernStyles(), 50);
  } catch (error) {
    content.innerHTML = `
      <div class="error">
        <h3>⚠️ Ошибка</h3>
        <p>${error.message}</p>
      </div>
    `;
  }
}

// HOME TAB: Search and feed
async function renderHomeTab(container) {
  // Load all skills
  const data = await apiCall('/api/search?limit=50');
  state.searchResults = data.skills || [];
  
  container.innerHTML = `
    <div class="search-container">
      <input 
        type="text" 
        class="search-input" 
        placeholder="🔍 Поиск навыков..."
        id="search-input"
        oninput="handleSearchInput(event)"
      >
    </div>
    
    <div class="filter-tabs">
      <button class="filter-tab active" data-filter="all" onclick="handleFilterChange('all')">
        Все навыки
      </button>
      <button class="filter-tab" data-filter="GIVE" onclick="handleFilterChange('GIVE')">
        📤 Предлагаю
      </button>
      <button class="filter-tab" data-filter="WANT" onclick="handleFilterChange('WANT')">
        📥 Ищу
      </button>
    </div>
    
    <div id="skills-container"></div>
  `;
  
  renderSkillsList(state.searchResults);
}

function renderSkillsList(skills) {
  const container = document.getElementById('skills-container');
  
  if (skills.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-icon">🔍</div>
        <div class="empty-title">Навыки не найдены</div>
        <div class="empty-description">Попробуйте изменить поисковый запрос или добавьте свой первый навык в профиле</div>
        <button class="btn btn-primary mt-4" onclick="handleFilterChange('all')">
          Показать все навыки
        </button>
      </div>
    `;
    return;
  }
  
  container.innerHTML = skills.map(skill => {
    const userName = skill.user.username || skill.user.name || 'Аноним';
    const userInitial = userName.charAt(0).toUpperCase();
    const modeClass = skill.mode === 'GIVE' ? 'give' : 'want';
    const modeText = skill.mode === 'GIVE' ? 'Предлагаю' : 'Ищу';
    
    return `
      <div class="skill-card">
        <div class="skill-card-header">
          <div class="skill-card-avatar">${userInitial}</div>
          <div class="skill-card-user-info">
            <div class="skill-card-user-name">${escapeHtml(userName)}</div>
            ${skill.user.city ? `
              <div class="skill-card-user-location">${escapeHtml(skill.user.city)}</div>
            ` : ''}
          </div>
          <div class="skill-card-mode ${modeClass}">${modeText}</div>
        </div>
        
        <div class="skill-card-content">
          <div class="skill-card-title">${escapeHtml(skill.title)}</div>
          ${skill.description ? `
            <div class="skill-card-description">${escapeHtml(skill.description)}</div>
          ` : ''}
          ${skill.tags && skill.tags.length > 0 ? `
            <div class="skill-card-tags">
              ${skill.tags.map(tag => `<span class="skill-card-tag">${escapeHtml(tag)}</span>`).join('')}
            </div>
          ` : ''}
        </div>
        
        <div class="skill-card-actions">
          <button class="btn btn-primary btn-full" onclick="requestSession(${skill.user.id}, ${skill.id})">
            📨 Оставить заявку
          </button>
        </div>
      </div>
    `;
  }).join('');
}

// Handle search input with debouncing
let searchTimeout;
function handleSearchInput(event) {
  const query = event.target.value;
  
  clearTimeout(searchTimeout);
  searchTimeout = setTimeout(async () => {
    try {
      const data = await apiCall(`/api/search?query=${encodeURIComponent(query)}&limit=50`);
      state.searchResults = data.skills || [];
      renderSkillsList(state.searchResults);
    } catch (error) {
      console.error('Search error:', error);
      // Show error in UI instead of alert
      const container = document.getElementById('skills-container');
      container.innerHTML = `
        <div class="error">
          <h3>⚠️ Ошибка поиска</h3>
          <p>${error.message}</p>
        </div>
      `;
    }
  }, 300); // 300ms debounce
}

// Handle filter change
function handleFilterChange(filter) {
  // Update active filter button
  document.querySelectorAll('.filter-tab').forEach(btn => {
    btn.classList.remove('active');
  });
  document.querySelector(`[data-filter="${filter}"]`).classList.add('active');
  
  // Filter skills based on selected filter
  let filteredSkills = state.searchResults;
  if (filter !== 'all') {
    filteredSkills = state.searchResults.filter(skill => skill.mode === filter);
  }
  
  renderSkillsList(filteredSkills);
}

async function handleSearch(event) {
  event.preventDefault();
  const query = document.getElementById('search-input').value;
  
  try {
    const data = await apiCall(`/api/search?query=${encodeURIComponent(query)}&limit=50`);
    state.searchResults = data.skills || [];
    renderSkillsList(state.searchResults);
  } catch (error) {
    alert('Ошибка поиска: ' + error.message);
  }
}

async function requestSession(toUserId, skillId) {
  // Find skill info for modal
  const skill = state.searchResults.find(s => s.id === skillId);
  const user = skill?.user;
  
  if (!user) {
    alert('Ошибка: информация о пользователе не найдена');
    return;
  }
  
  // Show modal
  showRequestModal(user, skill, toUserId, skillId);
}

// Show request modal
function showRequestModal(user, skill, toUserId, skillId) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>📨 Оставить заявку</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="modal-user-info">
          <div class="modal-user-name">${escapeHtml(user.username || user.name || 'Пользователь')}</div>
          ${skill ? `
            <div class="modal-skill-title">Навык: ${escapeHtml(skill.title)}</div>
          ` : ''}
        </div>
        
        <div class="form-group">
          <label for="request-message">Сообщение (опционально):</label>
          <textarea 
            id="request-message" 
            class="form-input" 
            placeholder="Расскажите о себе и ваших целях..."
            rows="3"
          ></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Отмена</button>
        <button class="btn btn-primary" onclick="submitRequest(${toUserId}, ${skillId})">
          Отправить заявку
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Focus on textarea
  setTimeout(() => {
    document.getElementById('request-message').focus();
  }, 100);
}

// Close modal
function closeModal() {
  const modal = document.querySelector('.modal-overlay');
  if (modal) {
    modal.remove();
  }
}

// Submit request
async function submitRequest(toUserId, skillId) {
  const message = document.getElementById('request-message').value;
  
  try {
    await apiCall('/api/sessions/request', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        toUserId,
        skillId,
        message: message || undefined
      })
    });
    
    closeModal();
    
    // Show success message
    showNotification('✅ Заявка отправлена!', 'success');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Show notification
function showNotification(message, type = 'info') {
  const notification = document.createElement('div');
  notification.className = `notification notification-${type}`;
  notification.innerHTML = `
    <div class="notification-content">
      <span class="notification-message">${escapeHtml(message)}</span>
      <button class="notification-close" onclick="this.parentElement.parentElement.remove()">&times;</button>
    </div>
  `;
  
  document.body.appendChild(notification);
  
  // Auto remove after 5 seconds
  setTimeout(() => {
    if (notification.parentElement) {
      notification.remove();
    }
  }, 5000);
}

// ACTIVITIES TAB: Session requests
async function renderActivitiesTab(container) {
  const data = await apiCall(`/api/sessions/my?initData=${encodeURIComponent(state.initData)}`);
  state.sessions = data;
  
  // Count sessions by status
  const incomingCount = (state.sessions.incoming?.pending?.length || 0) + 
                       (state.sessions.incoming?.negotiations?.length || 0) + 
                       (state.sessions.incoming?.scheduled?.length || 0) + 
                       (state.sessions.incoming?.confirmed?.length || 0) + 
                       (state.sessions.incoming?.active?.length || 0) + 
                       (state.sessions.incoming?.waiting_complete?.length || 0) + 
                       (state.sessions.incoming?.completed?.length || 0);
  
  const outgoingCount = (state.sessions.outgoing?.pending?.length || 0) + 
                       (state.sessions.outgoing?.negotiations?.length || 0) + 
                       (state.sessions.outgoing?.scheduled?.length || 0) + 
                       (state.sessions.outgoing?.confirmed?.length || 0) + 
                       (state.sessions.outgoing?.active?.length || 0) + 
                       (state.sessions.outgoing?.waiting_complete?.length || 0) + 
                       (state.sessions.outgoing?.completed?.length || 0);
  
  const pendingCount = state.sessions.incoming?.pending?.length || 0;
  
  container.innerHTML = `
    <div class="activities-header">
      <h2>📋 Активности</h2>
      ${pendingCount > 0 ? `
        <div class="pending-badge">
          ${pendingCount} ожидает
        </div>
      ` : ''}
    </div>
    
    <div class="activities-tabs">
      <button class="activity-tab active" data-type="incoming" onclick="switchActivityTab('incoming')">
        📥 Входящие (${incomingCount})
      </button>
      <button class="activity-tab" data-type="outgoing" onclick="switchActivityTab('outgoing')">
        📤 Исходящие (${outgoingCount})
      </button>
    </div>
    
    <div id="activities-container"></div>
  `;
  
  renderActivities();
}

// Global variable for current activity tab
let currentActivityTab = 'incoming';

function switchActivityTab(type) {
  currentActivityTab = type;
  
  // Update tab buttons
  document.querySelectorAll('.activity-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  document.querySelector(`[data-type="${type}"]`).classList.add('active');
  
  // Re-render activities
  renderActivities();
}

function renderActivities() {
  const container = document.getElementById('activities-container');
  const sessionsData = currentActivityTab === 'incoming' ? 
    state.sessions.incoming || {} : 
    state.sessions.outgoing || {};
  
  // Flatten all sessions from different status groups
  const sessions = [
    ...(sessionsData.pending || []),
    ...(sessionsData.negotiations || []),
    ...(sessionsData.scheduled || []),
    ...(sessionsData.confirmed || []),
    ...(sessionsData.active || []),
    ...(sessionsData.waiting_complete || []),
    ...(sessionsData.completed || []),
    ...(sessionsData.cancelled || [])
  ];
  
  if (sessions.length === 0) {
    const typeText = currentActivityTab === 'incoming' ? 'входящих' : 'исходящих';
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${currentActivityTab === 'incoming' ? '📥' : '📤'}</div>
        <div class="empty-state-title">Нет ${typeText} заявок</div>
        <div class="empty-state-description">
          ${currentActivityTab === 'incoming' ? 
            'Заявки от других пользователей будут появляться здесь' : 
            'Ваши отправленные заявки будут отображаться здесь'
          }
        </div>
      </div>
    `;
    return;
  }
  
  container.innerHTML = sessions.map(session => {
    const event = session.events[0];
    const message = event?.payload?.text || 'Без сообщения';
    const isIncoming = currentActivityTab === 'incoming';
    const otherUser = isIncoming ? session.from : session.to;
    const userName = otherUser.username || otherUser.name || 'Аноним';
    const userInitial = userName.charAt(0).toUpperCase();
    
    return `
      <div class="session-card">
        <div class="session-card-header">
          <div class="session-card-avatar">${userInitial}</div>
          <div class="session-card-user-info">
            <div class="session-card-user-name">
              ${isIncoming ? 'От:' : 'Кому:'} ${escapeHtml(userName)}
            </div>
            <div class="session-card-time">
              ${formatDate(session.createdAt)}
            </div>
          </div>
          <div class="session-status status-${session.status.toLowerCase()}">
            ${getStatusText(session.status)}
          </div>
        </div>
        
        <div class="session-card-content">
          <div class="session-message">${escapeHtml(message)}</div>
        </div>
        
        ${getActionButtons(session, isIncoming)}
      </div>
    `;
  }).join('');
}

// Get action buttons based on session status and direction
function getActionButtons(session, isIncoming) {
  // PENDING - User2 должен принять/отклонить
  if (session.status === 'PENDING' && isIncoming) {
    return `
      <div class="session-actions">
        <button class="btn btn-success" onclick="respondToSession(${session.id}, 'accept')">
          ✅ Продолжить
        </button>
        <button class="btn btn-danger" onclick="respondToSession(${session.id}, 'decline')">
          ❌ Отклонить
        </button>
      </div>
    `;
  }
  
  // PENDING - User1 ждет ответа
  if (session.status === 'PENDING' && !isIncoming) {
    return `
      <div class="session-actions">
        <button class="btn btn-secondary" onclick="cancelSession(${session.id})">
          ❌ Отменить заявку
        </button>
      </div>
    `;
  }
  
  // NEGOTIATIONS - Чат активен, можно назначить встречу
  if (session.status === 'NEGOTIATIONS') {
    return `
      ${session.chatActive ? '<div class="chat-indicator">💬 Чат активен - общайтесь в боте</div>' : ''}
      <div class="session-actions">
        <button class="btn btn-primary" onclick="showScheduleModal(${session.id})">
          📅 Назначить встречу
        </button>
        <button class="btn btn-secondary" onclick="cancelSession(${session.id})">
          ❌ Отказаться
        </button>
      </div>
    `;
  }
  
  // SCHEDULED - Ждем подтверждения
  if (session.status === 'SCHEDULED') {
    const isProposer = session.proposedBy === (isIncoming ? session.toUserId : session.fromUserId);
    const hasConfirmed = isIncoming ? session.confirmedByTo : session.confirmedByFrom;
    
    if (hasConfirmed) {
      return `
        <div class="session-schedule">
          <div class="session-schedule-time">📅 ${session.scheduledDate} в ${session.scheduledTime}</div>
          <div class="session-schedule-format">📍 ${session.format === 'ONLINE' ? 'Онлайн' : session.location || 'Офлайн'}</div>
        </div>
        <div class="session-actions">
          <span style="color: #F59E0B;">⏳ Ждем подтверждения другого участника...</span>
        </div>
      `;
    }
    
    return `
      <div class="session-schedule">
        <div class="session-schedule-time">📅 ${session.scheduledDate} в ${session.scheduledTime}</div>
        <div class="session-schedule-format">📍 ${session.format === 'ONLINE' ? 'Онлайн' : session.location || 'Офлайн'}</div>
      </div>
      <div class="session-actions">
        <button class="btn btn-success" onclick="confirmDate(${session.id}, true)">
          ✅ Подтвердить
        </button>
        <button class="btn btn-warning" onclick="confirmDate(${session.id}, false)">
          📅 Предложить другую дату
        </button>
        <button class="btn btn-danger" onclick="cancelSession(${session.id})">
          ❌ Отказаться
        </button>
      </div>
    `;
  }
  
  // CONFIRMED - Встреча подтверждена, ждем время
  if (session.status === 'CONFIRMED') {
    return `
      <div class="session-schedule">
        <div class="session-schedule-time">📅 ${session.scheduledDate} в ${session.scheduledTime}</div>
        <div class="session-schedule-format">📍 ${session.format === 'ONLINE' ? 'Онлайн' : session.location || 'Офлайн'}</div>
      </div>
      <div class="session-actions">
        <button class="btn btn-success" onclick="startEventEarly(${session.id})">
          🚀 Начать досрочно
        </button>
        <button class="btn btn-warning" onclick="showScheduleModal(${session.id})">
          📅 Перенести
        </button>
        <button class="btn btn-danger" onclick="cancelSession(${session.id})">
          ❌ Отменить
        </button>
      </div>
    `;
  }
  
  // ACTIVE - Встреча идет
  if (session.status === 'ACTIVE') {
    return `
      <div class="session-actions">
        <button class="btn btn-success btn-full" onclick="markComplete(${session.id})">
          ✅ Завершить встречу
        </button>
      </div>
    `;
  }
  
  // WAITING_COMPLETE - Ждем другого участника
  if (session.status === 'WAITING_COMPLETE') {
    const hasCompleted = isIncoming ? session.completedByTo : session.completedByFrom;
    
    if (hasCompleted) {
      return `
        <div class="session-actions">
          <span style="color: #F59E0B;">⏳ Ждем завершения от другого участника...</span>
        </div>
      `;
    }
    
    return `
      <div class="session-actions">
        <button class="btn btn-success btn-full" onclick="markComplete(${session.id})">
          ✅ Завершить встречу
        </button>
      </div>
    `;
  }
  
  // COMPLETED - Оставить отзыв
  if (session.status === 'COMPLETED') {
    return `
      <div class="session-actions">
        <button class="btn btn-primary btn-full" onclick="showReviewModal(${session.id})">
          ⭐ Оставить отзыв
        </button>
      </div>
    `;
  }
  
  return '';
}

// Show schedule modal
function showScheduleModal(requestId) {
  const now = new Date();
  const minDate = now.toISOString().split('T')[0];
  const maxDate = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
  
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>📅 Назначить встречу</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label for="schedule-date">Дата (максимум 7 дней):</label>
          <input 
            type="date" 
            id="schedule-date" 
            class="form-input"
            min="${minDate}"
            max="${maxDate}"
            required
          >
        </div>
        
        <div class="form-group">
          <label for="schedule-time">Время:</label>
          <input 
            type="time" 
            id="schedule-time" 
            class="form-input"
            required
          >
        </div>
        
        <div class="form-group">
          <label for="schedule-format">Формат:</label>
          <select id="schedule-format" class="form-input" onchange="toggleLocation()">
            <option value="ONLINE">🌐 Онлайн</option>
            <option value="OFFLINE">🏢 Офлайн</option>
          </select>
        </div>
        
        <div class="form-group" id="location-group" style="display: none;">
          <label for="schedule-location">Место встречи:</label>
          <input 
            type="text" 
            id="schedule-location" 
            class="form-input"
            placeholder="Адрес или место"
          >
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Отмена</button>
        <button class="btn btn-primary" onclick="submitSchedule(${requestId})">
          Предложить
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  setTimeout(() => {
    document.getElementById('schedule-date').focus();
  }, 100);
}

function toggleLocation() {
  const format = document.getElementById('schedule-format').value;
  const locationGroup = document.getElementById('location-group');
  locationGroup.style.display = format === 'OFFLINE' ? 'block' : 'none';
}

// Submit schedule
async function submitSchedule(requestId) {
  const scheduledDate = document.getElementById('schedule-date').value;
  const scheduledTime = document.getElementById('schedule-time').value;
  const format = document.getElementById('schedule-format').value;
  const location = document.getElementById('schedule-location')?.value || '';
  
  if (!scheduledDate || !scheduledTime) {
    showNotification('Заполните дату и время', 'error');
    return;
  }
  
  try {
    await apiCall('/api/sessions/propose-date', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId,
        scheduledDate,
        scheduledTime,
        format,
        location: format === 'OFFLINE' ? location : null
      })
    });
    
    closeModal();
    showNotification('✅ Встреча предложена! Ждем подтверждения.', 'success');
    
    // Refresh activities
    showTab('activities');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Confirm date
async function confirmDate(requestId, confirm) {
  try {
    await apiCall('/api/sessions/confirm-date', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId,
        confirm
      })
    });
    
    if (confirm) {
      showNotification('✅ Встреча подтверждена!', 'success');
    } else {
      showNotification('📅 Предложите другую дату', 'info');
    }
    
    showTab('activities');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Start event early
async function startEventEarly(requestId) {
  if (!confirm('Начать встречу досрочно?')) return;
  
  try {
    await apiCall('/api/sessions/start-early', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId
      })
    });
    
    showNotification('🚀 Встреча началась!', 'success');
    showTab('activities');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Mark complete
async function markComplete(requestId) {
  if (!confirm('Отметить встречу как завершенную?')) return;
  
  try {
    await apiCall('/api/sessions/mark-complete', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId
      })
    });
    
    showNotification('✅ Встреча завершена!', 'success');
    showTab('activities');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Cancel session
async function cancelSession(requestId) {
  if (!confirm('Отменить заявку/встречу?')) return;
  
  try {
    await apiCall('/api/sessions/cancel', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId
      })
    });
    
    showNotification('❌ Отменено', 'info');
    showTab('activities');
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

// Utility function to format dates
function formatDate(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diff = now - date;
  
  // Less than 1 minute
  if (diff < 60000) {
    return 'только что';
  }
  
  // Less than 1 hour
  if (diff < 3600000) {
    const minutes = Math.floor(diff / 60000);
    return `${minutes} мин назад`;
  }
  
  // Less than 24 hours
  if (diff < 86400000) {
    const hours = Math.floor(diff / 3600000);
    return `${hours} ч назад`;
  }
  
  // Less than 7 days
  if (diff < 604800000) {
    const days = Math.floor(diff / 86400000);
    return `${days} дн назад`;
  }
  
  // More than 7 days - show date
  return date.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'short',
    year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
  });
}

async function respondToSession(requestId, action) {
  try {
    await apiCall('/api/sessions/respond', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        requestId,
        action
      })
    });
    
    // Refresh activities
    await showTab('activities');
  } catch (error) {
    alert('Ошибка: ' + error.message);
  }
}

function getStatusText(status) {
  const statusMap = {
    'PENDING': '⏳ Ожидает ответа',
    'NEGOTIATIONS': '💬 Переговоры',
    'SCHEDULED': '📅 Ждет подтверждения',
    'CONFIRMED': '✅ Подтверждено',
    'ACTIVE': '🚀 Встреча идет',
    'WAITING_COMPLETE': '⏳ Ждет завершения',
    'COMPLETED': '✅ Завершено',
    'CANCELLED': '❌ Отменено',
    // Legacy
    'CHAT': '💬 Обсуждение',
    'ASSIGNED': '📅 Назначено',
    'DECLINED': '❌ Отклонено',
    'AGREED': '✅ Принята',
    'REJECTED': '❌ Отклонена'
  };
  return statusMap[status] || status;
}

// PROFILE TAB
async function renderProfileTab(container) {
  // Get current user profile
  const userData = await apiCall('/api/me', {
    method: 'POST',
    body: JSON.stringify({ initData: state.initData })
  });
  
  state.user = userData.user;
  
  // Get user's skills
  const skillsData = await apiCall(`/api/skills/my?initData=${encodeURIComponent(state.initData)}`);
  state.skills = skillsData.skills || [];
  
  const userName = state.user.name || state.user.username || 'Без имени';
  const userInitial = userName.charAt(0).toUpperCase();
  const giveSkills = state.skills.filter(skill => skill.mode === 'GIVE');
  const wantSkills = state.skills.filter(skill => skill.mode === 'WANT');
  
  container.innerHTML = `
    <div class="profile-card">
      <div class="profile-header">
        <div class="profile-avatar-large">
          ${state.user.avatarUrl ? 
            `<img src="${state.user.avatarUrl}" alt="Avatar">` : 
            `<div class="profile-avatar-initial">${userInitial}</div>`
          }
        </div>
        <div class="profile-info">
          <h1 class="profile-name">${escapeHtml(userName)}</h1>
          <p class="profile-username">@${escapeHtml(state.user.username || 'anonymous')}</p>
          ${state.user.city ? `<p class="profile-location">📍 ${escapeHtml(state.user.city)}</p>` : ''}
          <div class="profile-stats">
            <div class="profile-stat">
              <span class="profile-stat-number">${giveSkills.length}</span>
              <span class="profile-stat-label">Предлагаю</span>
            </div>
            <div class="profile-stat">
              <span class="profile-stat-number">${wantSkills.length}</span>
              <span class="profile-stat-label">Ищу</span>
            </div>
          </div>
        </div>
      </div>
      
      <button class="btn btn-secondary btn-full" onclick="editProfile()">
        ✏️ Редактировать профиль
      </button>
    </div>
    
    <div class="skills-section">
      <div class="skills-header">
        <h2>Мои навыки</h2>
        <button class="btn btn-primary" onclick="addSkill()">
          ➕ Добавить навык
        </button>
      </div>
      
      <div class="skills-tabs">
        <button class="skill-tab active" data-mode="give" onclick="switchSkillTab('give')">
          🎁 Предлагаю (${giveSkills.length})
        </button>
        <button class="skill-tab" data-mode="want" onclick="switchSkillTab('want')">
          🔍 Ищу (${wantSkills.length})
        </button>
      </div>
      
      <div id="my-skills-container"></div>
    </div>
  `;
  
  renderMySkills();
}

// Global variable for current skill tab
let currentSkillTab = 'give';

function renderMySkills() {
  const container = document.getElementById('my-skills-container');
  
  // Filter skills by current tab
  const filteredSkills = state.skills.filter(skill => 
    currentSkillTab === 'give' ? skill.mode === 'GIVE' : skill.mode === 'WANT'
  );
  
  if (filteredSkills.length === 0) {
    const modeText = currentSkillTab === 'give' ? 'предлагаете' : 'ищете';
    container.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">${currentSkillTab === 'give' ? '🎁' : '🔍'}</div>
        <div class="empty-state-title">Нет навыков</div>
        <div class="empty-state-description">Вы пока не добавили навыки, которые ${modeText}</div>
        <button class="btn btn-primary" onclick="addSkill()" style="margin-top: 1rem;">
          ➕ Добавить первый навык
        </button>
      </div>
    `;
    return;
  }
  
  container.innerHTML = filteredSkills.map(skill => `
    <div class="skill-item">
      <div class="skill-item-content">
        <div class="skill-item-header">
          <h4 class="skill-item-title">${escapeHtml(skill.title)}</h4>
          <span class="skill-item-mode ${skill.mode.toLowerCase()}">
            ${skill.mode === 'GIVE' ? '🎁 Предлагаю' : '🔍 Ищу'}
          </span>
        </div>
        ${skill.description ? `<p class="skill-item-description">${escapeHtml(skill.description)}</p>` : ''}
        ${skill.tags && skill.tags.length > 0 ? `
          <div class="skill-item-tags">
            ${skill.tags.map(tag => `<span class="skill-item-tag">${escapeHtml(tag)}</span>`).join('')}
          </div>
        ` : ''}
      </div>
      <div class="skill-item-actions">
        <button class="btn btn-small btn-secondary" onclick="editSkill(${skill.id})" title="Редактировать">
          ✏️
        </button>
        <button class="btn btn-small btn-danger" onclick="deleteSkill(${skill.id})" title="Удалить">
          🗑️
        </button>
      </div>
    </div>
  `).join('');
}

function switchSkillTab(mode) {
  currentSkillTab = mode;
  
  // Update tab buttons
  document.querySelectorAll('.skill-tab').forEach(tab => {
    tab.classList.remove('active');
  });
  document.querySelector(`[data-mode="${mode}"]`).classList.add('active');
  
  // Re-render skills
  renderMySkills();
}

async function editProfile() {
  const name = prompt('Имя:', state.user.name || '');
  if (name === null) return;
  
  const city = prompt('Город:', state.user.city || '');
  if (city === null) return;
  
  try {
    await apiCall('/api/profile', {
      method: 'PUT',
      body: JSON.stringify({
        initData: state.initData,
        name,
        city
      })
    });
    
    await showTab('profile');
  } catch (error) {
    alert('Ошибка: ' + error.message);
  }
}

async function addSkill() {
  // Show modal for adding skill
  showAddSkillModal();
}

// Show add skill modal
function showAddSkillModal() {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>➕ Добавить навык</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label for="skill-title">Название навыка:</label>
          <input 
            type="text" 
            id="skill-title" 
            class="form-input"
            placeholder="Например: Английский язык"
            required
          >
        </div>
        
        <div class="form-group">
          <label for="skill-description">Описание (опционально):</label>
          <textarea 
            id="skill-description" 
            class="form-input"
            placeholder="Подробное описание навыка..."
            rows="3"
          ></textarea>
        </div>
        
        <div class="form-group">
          <label for="skill-mode">Тип:</label>
          <select id="skill-mode" class="form-input" required>
            <option value="">Выберите тип</option>
            <option value="GIVE">🎁 Предлагаю</option>
            <option value="WANT">🔍 Ищу</option>
          </select>
        </div>
        
        <div class="form-group">
          <label for="skill-city">Город (опционально):</label>
          <input 
            type="text" 
            id="skill-city" 
            class="form-input"
            placeholder="Москва"
          >
        </div>
        
        <div class="form-group">
          <label for="skill-tags">Теги через запятую (опционально):</label>
          <input 
            type="text" 
            id="skill-tags" 
            class="form-input"
            placeholder="английский, разговорный, B2"
          >
        </div>
        
        <div class="form-group">
          <label class="checkbox-label">
            <input type="checkbox" id="skill-online" checked>
            <span class="checkbox-text">🌐 Доступно онлайн</span>
          </label>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Отмена</button>
        <button class="btn btn-primary" onclick="submitAddSkill()">
          Добавить навык
        </button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
  
  // Focus on title input
  setTimeout(() => {
    document.getElementById('skill-title').focus();
  }, 100);
}

// Submit add skill
async function submitAddSkill() {
  const title = document.getElementById('skill-title').value.trim();
  const description = document.getElementById('skill-description').value.trim();
  const mode = document.getElementById('skill-mode').value;
  const city = document.getElementById('skill-city').value.trim();
  const tags = document.getElementById('skill-tags').value.trim();
  const online = document.getElementById('skill-online').checked;
  
  if (!title || !mode) {
    showNotification('Заполните обязательные поля', 'error');
    return;
  }
  
  try {
    await apiCall('/api/skills', {
      method: 'POST',
      body: JSON.stringify({
        initData: state.initData,
        title,
        description: description || undefined,
        mode,
        city: city || undefined,
        tags: tags || undefined,
        online
      })
    });
    
    closeModal();
    showNotification('✅ Навык добавлен!', 'success');
    
    // Fresh render profile
    const container = document.getElementById('content');
    await renderProfileTab(container);
  } catch (error) {
    showNotification('Ошибка: ' + error.message, 'error');
  }
}

async function editSkill(skillId) {
  const skill = state.skills.find(s => s.id === skillId);
  if (!skill) return;
  
  const title = prompt('Название навыка:', skill.title);
  if (title === null) return;
  
  const description = prompt('Описание:', skill.description || '');
  if (description === null) return;
  
  try {
    await apiCall(`/api/skills/${skillId}`, {
      method: 'PUT',
      body: JSON.stringify({
        initData: state.initData,
        title,
        description
      })
    });
    
    await showTab('profile');
  } catch (error) {
    alert('Ошибка: ' + error.message);
  }
}

async function deleteSkill(skillId) {
  if (!confirm('Удалить навык?')) return;
  
  try {
    await apiCall(`/api/skills/${skillId}`, {
      method: 'DELETE',
      body: JSON.stringify({ initData: state.initData })
    });
    
    await showTab('profile');
  } catch (error) {
    alert('Ошибка: ' + error.message);
  }
}

// Utility: Escape HTML
function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

// Chat management functions
async function startChat(requestId) {
  try {
    const response = await apiCall('/api/sessions/chat/start', {
      requestId: requestId
    });
    
    if (response.ok) {
      showNotification('Чат активирован! Теперь вы можете общаться через Telegram бота.', 'success');
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка активации чата: ' + error.message, 'error');
  }
}

async function endChat(requestId) {
  try {
    const response = await apiCall('/api/sessions/chat/end', {
      requestId: requestId
    });
    
    if (response.ok) {
      showNotification('Чат завершен', 'info');
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка завершения чата: ' + error.message, 'error');
  }
}

// Event management functions
async function startEvent(requestId) {
  try {
    const response = await apiCall('/api/sessions/event/start', {
      requestId: requestId
    });
    
    if (response.ok) {
      showNotification('Мероприятие началось!', 'success');
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка запуска мероприятия: ' + error.message, 'error');
  }
}

async function completeEvent(requestId) {
  try {
    const response = await apiCall('/api/sessions/event/complete', {
      requestId: requestId
    });
    
    if (response.ok) {
      showNotification('Мероприятие завершено! Теперь вы можете оставить отзыв.', 'success');
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка завершения мероприятия: ' + error.message, 'error');
  }
}

async function cancelEvent(requestId) {
  if (!confirm('Вы уверены, что хотите отменить мероприятие?')) {
    return;
  }
  
  try {
    const response = await apiCall('/api/sessions/respond', {
      requestId: requestId,
      action: 'decline'
    });
    
    if (response.ok) {
      showNotification('Мероприятие отменено', 'info');
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка отмены мероприятия: ' + error.message, 'error');
  }
}

// Review modal
function showReviewModal(requestId) {
  const modal = document.createElement('div');
  modal.className = 'modal-overlay';
  modal.innerHTML = `
    <div class="modal">
      <div class="modal-header">
        <h3>Оставить отзыв</h3>
        <button class="modal-close" onclick="closeModal()">&times;</button>
      </div>
      <div class="modal-body">
        <div class="form-group">
          <label>Оценка:</label>
          <select id="reviewRating" class="form-input">
            <option value="5">⭐⭐⭐⭐⭐ Отлично</option>
            <option value="4">⭐⭐⭐⭐ Хорошо</option>
            <option value="3">⭐⭐⭐ Удовлетворительно</option>
            <option value="2">⭐⭐ Плохо</option>
            <option value="1">⭐ Очень плохо</option>
          </select>
        </div>
        <div class="form-group">
          <label>Комментарий:</label>
          <textarea id="reviewComment" class="form-input" rows="4" placeholder="Поделитесь впечатлениями..."></textarea>
        </div>
      </div>
      <div class="modal-footer">
        <button class="btn btn-secondary" onclick="closeModal()">Отмена</button>
        <button class="btn btn-primary" onclick="submitReview(${requestId})">Отправить</button>
      </div>
    </div>
  `;
  
  document.body.appendChild(modal);
}

async function submitReview(requestId) {
  try {
    const rating = document.getElementById('reviewRating').value;
    const comment = document.getElementById('reviewComment').value;
    
    const response = await apiCall('/api/reviews', {
      requestId: requestId,
      rating: parseInt(rating),
      comment: comment
    });
    
    if (response.ok) {
      showNotification('Отзыв отправлен!', 'success');
      closeModal();
      await loadSessions();
    }
  } catch (error) {
    showNotification('Ошибка отправки отзыва: ' + error.message, 'error');
  }
}

// Start app when DOM is ready
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initApp);
} else {
  initApp();
}

/* Version: 1760832663 */
