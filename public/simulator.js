// WhatsApp Simulator Client
const chatMessagesEl = document.getElementById('chat-messages');
const chatInputEl = document.getElementById('chat-input');
const sendBtnEl = document.getElementById('send-btn');
const userNameInputEl = document.getElementById('user-name-input');
const userIdInputEl = document.getElementById('user-id-input');
const sessionBadgeEl = document.getElementById('session-state-badge');
const jsonInspectorEl = document.getElementById('json-inspector');
const themeToggleBtn = document.getElementById('theme-toggle');

// Modal Elements
const listModalEl = document.getElementById('list-modal');
const listModalTitleEl = document.getElementById('list-modal-title');
const listModalItemsEl = document.getElementById('list-modal-items');

let currentListSections = [];

// Initialize Theme
themeToggleBtn.addEventListener('click', () => {
  if (document.body.classList.contains('dark-theme')) {
    document.body.classList.remove('dark-theme');
    document.body.classList.add('light-theme');
  } else {
    document.body.classList.remove('light-theme');
    document.body.classList.add('dark-theme');
  }
});

// Format time
function getCurrentTime() {
  const now = new Date();
  return now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

// Append user outgoing message
function appendOutgoingMessage(text) {
  const row = document.createElement('div');
  row.className = 'message-row outgoing';
  row.innerHTML = `
    <div class="message-bubble">
      <div class="message-text">${escapeHtml(text)}</div>
      <div class="message-meta">
        <span>${getCurrentTime()}</span>
        <span>✓✓</span>
      </div>
    </div>
  `;
  chatMessagesEl.appendChild(row);
  scrollToBottom();
}

// Append bot incoming message
function appendIncomingMessage(payload) {
  const row = document.createElement('div');
  row.className = 'message-row incoming';

  let contentHtml = '';

  if (payload.type === 'text' && payload.text) {
    contentHtml = `<div class="message-text">${formatWhatsAppMarkdown(payload.text.body)}</div>`;
  } else if (payload.type === 'interactive' && payload.interactive) {
    const inter = payload.interactive;
    const header = inter.header?.text ? `<div class="message-header">${escapeHtml(inter.header.text)}</div>` : '';
    const body = `<div class="message-text">${formatWhatsAppMarkdown(inter.body.text)}</div>`;
    const footer = inter.footer?.text ? `<div class="message-footer">${escapeHtml(inter.footer.text)}</div>` : '';

    let interactiveControls = '';

    if (inter.type === 'button' && inter.action.buttons) {
      const buttonsHtml = inter.action.buttons
        .map(
          (btn) => `
          <button class="wa-interactive-btn" onclick="handleButtonClick('${escapeHtml(btn.reply.id)}', '${escapeHtml(btn.reply.title)}')">
            ${escapeHtml(btn.reply.title)}
          </button>
        `
        )
        .join('');
      interactiveControls = `<div class="interactive-buttons-card">${buttonsHtml}</div>`;
    } else if (inter.type === 'list' && inter.action.sections) {
      const buttonTitle = inter.action.button || 'View Options';
      const sectionsJson = encodeURIComponent(JSON.stringify(inter.action.sections));
      interactiveControls = `
        <button class="wa-list-trigger-btn" onclick="openListModal('${buttonTitle}', '${sectionsJson}')">
          📋 ${escapeHtml(buttonTitle)}
        </button>
      `;
    }

    contentHtml = `${header}${body}${footer}${interactiveControls}`;
  } else if (payload.type === 'image' && payload.image) {
    contentHtml = `
      <div class="message-image">
        <img src="${escapeHtml(payload.image.link)}" alt="Image" style="max-width: 100%; border-radius: 6px;">
      </div>
      ${payload.image.caption ? `<div class="message-text" style="margin-top: 6px;">${formatWhatsAppMarkdown(payload.image.caption)}</div>` : ''}
    `;
  }

  row.innerHTML = `
    <div class="message-bubble">
      ${contentHtml}
      <div class="message-meta">
        <span>${getCurrentTime()}</span>
      </div>
    </div>
  `;

  chatMessagesEl.appendChild(row);
  scrollToBottom();
}

// Convert WhatsApp Markdown formatting (*bold*, _italic_, ~strike~, `code`) to HTML
function formatWhatsAppMarkdown(text) {
  if (!text) return '';
  return escapeHtml(text)
    .replace(/\*([^*]+)\*/g, '<strong>$1</strong>')
    .replace(/_([^_]+)_/g, '<em>$1</em>')
    .replace(/~([^~]+)~/g, '<del>$1</del>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\n/g, '<br>');
}

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function scrollToBottom() {
  chatMessagesEl.scrollTop = chatMessagesEl.scrollHeight;
}

// Send user message to server
async function sendUserMessage(text, actionId = null, actionType = null) {
  const userId = userIdInputEl.value.trim() || 'simulator_user_1';
  const userName = userNameInputEl.value.trim() || 'Alex Rivera';

  appendOutgoingMessage(text);

  try {
    const response = await fetch('/api/simulator/send', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        userId,
        userName,
        text,
        actionId,
        actionType
      })
    });

    const data = await response.json();

    if (data.sessionState) {
      sessionBadgeEl.textContent = data.sessionState;
    }

    if (data.responses && data.responses.length > 0) {
      jsonInspectorEl.innerHTML = `<pre><code>${escapeHtml(JSON.stringify(data.responses, null, 2))}</code></pre>`;

      for (const resPayload of data.responses) {
        appendIncomingMessage(resPayload);
      }
    }
  } catch (error) {
    console.error('Failed to send simulator message:', error);
    appendIncomingMessage({
      type: 'text',
      text: { body: '⚠️ Error communicating with server. Please check server logs.' }
    });
  }
}

// Action Handlers
function handleButtonClick(actionId, title) {
  sendUserMessage(title, actionId, 'button_reply');
}

function handleListItemClick(actionId, title) {
  closeListModal();
  sendUserMessage(title, actionId, 'list_reply');
}

function sendQuickText(text) {
  chatInputEl.value = text;
  handleSend();
}

function openListModal(title, encodedSections) {
  const sections = JSON.parse(decodeURIComponent(encodedSections));
  listModalTitleEl.textContent = title;
  listModalItemsEl.innerHTML = '';

  for (const section of sections) {
    const sectionTitle = document.createElement('div');
    sectionTitle.className = 'modal-section-title';
    sectionTitle.textContent = section.title;
    listModalItemsEl.appendChild(sectionTitle);

    for (const row of section.rows) {
      const rowItem = document.createElement('div');
      rowItem.className = 'modal-row-item';
      rowItem.innerHTML = `
        <strong>${escapeHtml(row.title)}</strong>
        ${row.description ? `<span>${escapeHtml(row.description)}</span>` : ''}
      `;
      rowItem.addEventListener('click', () => handleListItemClick(row.id, row.title));
      listModalItemsEl.appendChild(rowItem);
    }
  }

  listModalEl.classList.remove('hidden');
}

function closeListModal() {
  listModalEl.classList.add('hidden');
}

async function resetCurrentSession() {
  const userId = userIdInputEl.value.trim() || 'simulator_user_1';
  try {
    await fetch('/api/simulator/reset', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId })
    });
    sessionBadgeEl.textContent = 'IDLE';
    appendIncomingMessage({
      type: 'text',
      text: { body: '🔄 Session reset successfully. Type *hi* or *menu* to start.' }
    });
  } catch (err) {
    console.error(err);
  }
}

function clearChat() {
  chatMessagesEl.innerHTML = `
    <div class="system-date-divider">
      <span>TODAY • SIMULATED ENVIRONMENT</span>
    </div>
    <div class="system-notice">
      🔒 Chat history cleared locally.
    </div>
  `;
}

function handleSend() {
  const text = chatInputEl.value.trim();
  if (!text) return;
  chatInputEl.value = '';
  sendUserMessage(text);
}

sendBtnEl.addEventListener('click', handleSend);
chatInputEl.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    handleSend();
  }
});

// Initial Welcome Trigger on first load
window.addEventListener('DOMContentLoaded', () => {
  setTimeout(() => {
    sendUserMessage('hi');
  }, 400);
});
