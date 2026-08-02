const express = require('express');
const { getCodeReview } = require('../services/geminiService');

const router = express.Router();

// POST /chat
// { code: string, language: string, issues: Issue[], history: {role, content}[], message?: string }
router.post('/', async (req, res) => {
  const { code, language, issues = [], history = [], message } = req.body;

  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'code is required' });
  }
  if (!['javascript', 'python'].includes(language)) {
    return res.status(400).json({ error: 'language must be "javascript" or "python"' });
  }

  try {
    const reply = await getCodeReview({
      code,
      language,
      issues,
      history,
      userMessage: message,
    });
    res.json({ reply });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
