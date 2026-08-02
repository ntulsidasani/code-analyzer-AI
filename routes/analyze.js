const express = require('express');
const { analyzeJS } = require('../analyzers/jsAnalyzer');
const { analyzePython } = require('../analyzers/pyAnalyzerBridge');

const router = express.Router();

// POST /analyze  { code: string, language: "javascript" | "python" }
router.post('/', async (req, res) => {
  const { code, language } = req.body;

  if (typeof code !== 'string' || !code.trim()) {
    return res.status(400).json({ error: 'code is required' });
  }
  if (!['javascript', 'python'].includes(language)) {
    return res.status(400).json({ error: 'language must be "javascript" or "python"' });
  }

  try {
    const issues =
      language === 'javascript' ? await analyzeJS(code) : await analyzePython(code);

    res.json({
      language,
      issueCount: issues.length,
      issues,
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
