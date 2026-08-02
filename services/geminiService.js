// Uses the Gemini REST API directly via Node's built-in fetch (Node 18+),
// so no extra SDK/ESM-interop headaches in a CommonJS project.

const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = 'gemini-3.5-flash-lite';
const ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

function buildSystemPrompt(language, issues) {
  const issuesSummary = issues.length
    ? issues
        .map((i) => `- line ${i.line}: [${i.severity}/${i.type}] ${i.message}`)
        .join('\n')
    : 'No issues were found by the static analyzer.';

  return `You are a senior ${language} code reviewer helping a developer improve a snippet.
A static analyzer has already checked the code and found the following:

${issuesSummary}

Do NOT just repeat these findings. Instead:
- Point out design/readability/naming issues the static analyzer can't catch.
- Flag likely logic bugs or edge cases it might miss.
- Suggest concrete improvements (better patterns, simpler structure, performance).
- If asked a follow-up question, answer specifically about their code.
Keep responses focused and actionable, not a generic lecture.`;
}

/**
 * Sends the code + static analysis context + conversation history to Gemini
 * and returns the assistant's reply text.
 *
 * @param {string} code - the user's code snippet
 * @param {string} language - "javascript" | "python"
 * @param {Array<{line:number,severity:string,type:string,message:string}>} issues
 * @param {Array<{role: 'user'|'assistant', content: string}>} history - prior turns
 * @param {string} userMessage - the new user message (defaults to a generic ask)
 */
async function getCodeReview({ code, language, issues, history = [], userMessage }) {
  if (!API_KEY) {
    throw new Error('GEMINI_API_KEY is not set in your .env file');
  }

  const system = buildSystemPrompt(language, issues);

  const latestMessage = userMessage
    ? `${userMessage}\n\nHere is the code:\n\`\`\`${language}\n${code}\n\`\`\``
    : `Please review this code and give me improvement tips:\n\`\`\`${language}\n${code}\n\`\`\``;

  // Gemini's REST format uses "contents" with role "user"/"model" (not "assistant")
  const contents = [
    ...history.map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    { role: 'user', parts: [{ text: latestMessage }] },
  ];

  const response = await fetch(`${ENDPOINT}?key=${API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: system }] },
      contents,
    }),
  });

  const data = await response.json();

  if (!response.ok) {
    const message = data?.error?.message || `Gemini API error (${response.status})`;
    throw new Error(message);
  }

  const text = data?.candidates?.[0]?.content?.parts?.map((p) => p.text).join('') || '';
  return text;
}

module.exports = { getCodeReview };
