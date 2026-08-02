const state = {
  language: 'javascript',
  issues: [],
  history: [], // {role, content}
};

const codeInput = document.getElementById('codeInput');
const analyzeBtn = document.getElementById('analyzeBtn');
const issuesList = document.getElementById('issuesList');
const issueCount = document.getElementById('issueCount');
const chatLog = document.getElementById('chatLog');
const chatForm = document.getElementById('chatForm');
const chatInput = document.getElementById('chatInput');
const langBtns = document.querySelectorAll('.lang-btn');

langBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    langBtns.forEach((b) => b.classList.remove('active'));
    btn.classList.add('active');
    state.language = btn.dataset.lang;
  });
});

function renderIssues(issues) {
  state.issues = issues;
  issueCount.textContent = issues.length;

  if (!issues.length) {
    issuesList.innerHTML = '<p class="empty-state">No issues found. Nice.</p>';
    return;
  }

  issuesList.innerHTML = issues
    .map(
      (issue) => `
      <div class="issue-card ${issue.severity === 'error' ? 'error' : ''}">
        <span class="issue-line">L${issue.line}</span>
        <div class="issue-msg">
          <span class="issue-type">${issue.type}</span>
          ${escapeHtml(issue.message)}
        </div>
      </div>`
    )
    .join('');
}

function addChatMessage(role, text) {
  const div = document.createElement('div');
  div.className = `chat-msg chat-msg--${role === 'user' ? 'user' : 'ai'}`;
  div.innerHTML = `<span class="chat-tag">${role === 'user' ? 'you' : 'reviewer'}</span><p></p>`;
  div.querySelector('p').textContent = text;
  chatLog.appendChild(div);
  chatLog.scrollTop = chatLog.scrollHeight;
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// Shared logic for sending a message to /chat and rendering the reply.
// `visibleUserText` is what gets shown in the chat log as the "you" bubble.
// `messageForApi` is what actually gets sent to the AI (can be more detailed/
// structured than what's shown to the user). If visibleUserText is null,
// no user bubble is rendered (used for the automatic post-analysis explain).
async function sendChatMessage(messageForApi, visibleUserText) {
  const code = codeInput.value;
  if (!messageForApi || !code.trim()) return;

  if (visibleUserText) {
    addChatMessage('user', visibleUserText);
  }
  state.history.push({ role: 'user', content: messageForApi });

  const thinkingEl = document.createElement('div');
  thinkingEl.className = 'chat-msg chat-msg--ai';
  thinkingEl.innerHTML = '<span class="chat-tag">reviewer</span><p>Thinking...</p>';
  chatLog.appendChild(thinkingEl);
  chatLog.scrollTop = chatLog.scrollHeight;

  try {
    const res = await fetch('/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        code,
        language: state.language,
        issues: state.issues,
        history: state.history.slice(0, -1),
        message: messageForApi,
      }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Chat failed');

    thinkingEl.querySelector('p').textContent = data.reply;
    state.history.push({ role: 'assistant', content: data.reply });
  } catch (err) {
    thinkingEl.querySelector('p').textContent = `Error: ${err.message}`;
  }
}

// Builds a message describing the static-analysis issues and sends it to the
// AI automatically, so the user gets an explanation without having to ask.
function autoExplainIssues(issues) {
  const issueList = issues
    .map((issue) => `- Line ${issue.line}: [${issue.type}] ${issue.message}`)
    .join('\n');

  const messageForApi = `Here are the static analysis findings for this code:\n${issueList}\n\nExplain what's wrong and how to fix it.`;
  sendChatMessage(messageForApi, null);
}

analyzeBtn.addEventListener('click', async () => {
  const code = codeInput.value;
  if (!code.trim()) return;

  analyzeBtn.disabled = true;
  analyzeBtn.textContent = 'Analyzing...';
  try {
    const res = await fetch('/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, language: state.language }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Analysis failed');
    renderIssues(data.issues);

    if (data.issues.length) {
      addChatMessage(
        'ai',
        `Found ${data.issues.length} static issue(s). Let me take a look...`
      );
      autoExplainIssues(data.issues);
    } else {
      addChatMessage(
        'ai',
        `No static issues found. Ask me for tips or a deeper review whenever you're ready.`
      );
    }
  } catch (err) {
    addChatMessage('ai', `Error: ${err.message}`);
  } finally {
    analyzeBtn.disabled = false;
    analyzeBtn.textContent = 'Analyze';
  }
});

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const message = chatInput.value.trim();
  if (!message) return;
  chatInput.value = '';
  await sendChatMessage(message, message);
});