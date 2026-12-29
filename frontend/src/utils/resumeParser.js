import { QUESTION_BANK } from '../data/questions';

const SKILL_PATTERNS = [
  { name: 'Python', re: /\bpython\b/i, track: 'backend' },
  { name: 'FastAPI', re: /\bfastapi\b/i, track: 'backend' },
  { name: 'SQLAlchemy', re: /\bsqlalchemy\b/i, track: 'backend' },
  { name: 'PostgreSQL', re: /\b(postgres|postgresql)\b/i, track: 'backend' },
  { name: 'SQL', re: /\bsql\b/i, track: 'backend' },
  { name: 'MongoDB', re: /\bmongodb\b/i, track: 'backend' },
  { name: 'Redis', re: /\bredis\b/i, track: 'system_design' },
  { name: 'JWT / RBAC', re: /\b(jwt|rbac|oauth)\b/i, track: 'backend' },
  { name: 'REST APIs', re: /\b(rest api|restful|endpoints?)\b/i, track: 'backend' },
  { name: 'React', re: /\breact\b/i, track: 'fullstack' },
  { name: 'JavaScript', re: /\bjavascript\b/i, track: 'fullstack' },
  { name: 'TypeScript', re: /\btypescript\b/i, track: 'fullstack' },
  { name: 'Tailwind CSS', re: /\btailwind\b/i, track: 'fullstack' },
  { name: 'Vite', re: /\bvite\b/i, track: 'fullstack' },
  { name: 'Node.js', re: /\bnode\.?js\b/i, track: 'fullstack' },
  { name: 'Docker', re: /\bdocker\b/i, track: 'system_design' },
  { name: 'GitHub Actions', re: /\b(github actions|ci\/cd)\b/i, track: 'system_design' },
  { name: 'Webhooks / Queues', re: /\b(webhook|task queue|dlq|celery|worker)\b/i, track: 'system_design' },
  { name: 'Gemini / LLMs', re: /\b(gemini|llm|openai|rag|generative ai)\b/i, track: 'ai_ml' },
  { name: 'XGBoost / ML', re: /\b(xgboost|scikit|sklearn|machine learning|classification)\b/i, track: 'ai_ml' },
  { name: 'Pandas / NumPy', re: /\b(pandas|numpy|matplotlib|seaborn|eda)\b/i, track: 'ai_ml' },
  { name: 'OpenCV', re: /\bopencv\b/i, track: 'ai_ml' },
  { name: 'Azure / OCI Cloud', re: /\b(azure|ai-900|az-900|oci|oracle cloud)\b/i, track: 'system_design' },
  { name: 'DSA / Problem Solving', re: /\b(leetcode|codechef|geeksforgeeks|dsa|algorithms|data structures)\b/i, track: 'dsa_coding' },
];

export async function extractTextFromResumeFile(file) {
  if (!file) throw new Error('No file selected.');
  const ext = (file.name.split('.').pop() || '').toLowerCase();

  if (ext === 'txt' || ext === 'md') {
    const text = await file.text();
    if (!text.trim()) throw new Error('Uploaded file appears empty.');
    return text.trim();
  }

  if (ext === 'pdf') {
    const pdfjsLib = await import('pdfjs-dist');
    const workerModule = await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjsLib.GlobalWorkerOptions.workerSrc = workerModule.default;

    const buffer = await file.arrayBuffer();
    const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
    const pages = [];
    const maxPages = Math.min(pdf.numPages, 6);
    for (let i = 1; i <= maxPages; i++) {
      const page = await pdf.getPage(i);
      const content = await page.getTextContent();
      let pageLines = '';
      let lastY = null;
      for (const item of content.items) {
        const y = item.transform ? Math.round(item.transform[5]) : null;
        if (lastY !== null && y !== null && Math.abs(y - lastY) > 3) {
          pageLines += '\n';
        } else if (pageLines && !pageLines.endsWith('\n') && !pageLines.endsWith(' ')) {
          pageLines += ' ';
        }
        pageLines += item.str || '';
        if (item.hasEOL) pageLines += '\n';
        if (y !== null && (item.str || '').trim()) lastY = y;
      }
      pages.push(pageLines);
    }
    const combined = pages
      .join('\n')
      .replace(/[ \t]{2,}/g, ' ')
      .replace(/\n{3,}/g, '\n\n')
      .trim();
    if (!combined) {
      throw new Error('Could not extract selectable text from this PDF (scanned image PDFs need OCR). Paste your resume highlights below instead.');
    }
    return combined;
  }

  throw new Error('Unsupported format. Upload a .pdf, .txt, or .md resume file.');
}

function extractCandidateName(rawText) {
  const lines = (rawText || '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  for (const line of lines.slice(0, 6)) {
    if (/^(resume|curriculum)/i.test(line)) continue;
    const clean = line.split(/[|•·@,]/)[0].trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (
      words.length >= 2 &&
      words.length <= 4 &&
      clean.length >= 5 &&
      clean.length <= 42 &&
      /^[a-zA-Z\s.]+$/.test(clean)
    ) {
      return clean;
    }
  }
  return '';
}

function extractProjectsAndExperience(rawText) {
  const normalized = (rawText || '')
    .replace(/\r/g, '\n')
    .replace(/[•▪◦]/g, '\n');

  const lines = normalized
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length >= 6 && l.length <= 180);

  const projectHints = /(built|developed|designed|created|engineered|intern|platform|portal|suite|dashboard|engine|tracker|analysis|chatbot|assistant|alarm|cognisuite|megan)/i;
  const noiseHints = /^(@|http|email|phone|mobile|b\.tech|m\.tech|cgpa|university|college|declaration|hobbies|languages known|familiar with|seeking|passionate|summary|objective|technical skills|certifications|programming|solved \d+)/i;
  const summaryPhrases = /(through internships and projects|problem-solving|entry-level|hands-on experience)/i;

  const pickedSection = [];
  const pickedFallback = [];
  const seen = new Set();
  let sectionMode = 'other';

  for (const line of lines) {
    if (line.length <= 40 && /\b(projects?|experience|internships?)\b/i.test(line)) {
      sectionMode = 'target';
      continue;
    }
    if (
      line.length <= 40 &&
      /\b(summary|profile|objective|education|certifications?|skills|achievements?|languages)\b/i.test(
        line
      )
    ) {
      sectionMode = 'skip';
      continue;
    }

    if (sectionMode === 'skip') continue;
    if (noiseHints.test(line) || summaryPhrases.test(line)) continue;

    const concise = line.replace(/\s+/g, ' ').replace(/^[-–—*:\d.)\s]+/, '').trim();
    if (/^[a-z]/.test(concise) || concise.length < 10) continue;

    const isProjectLine = projectHints.test(concise) || (sectionMode === 'target' && /[A-Z][a-z]+/.test(concise));
    if (!isProjectLine) continue;

    const key = concise.slice(0, 35).toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      const formatted = concise.length > 95 ? `${concise.slice(0, 92).trim()}...` : concise;
      if (sectionMode === 'target') pickedSection.push(formatted);
      else pickedFallback.push(formatted);
    }
  }

  return [...pickedSection, ...pickedFallback].slice(0, 4);
}

export function parseResumeProfile(rawText) {
  const text = (rawText || '').trim();
  if (!text) {
    return {
      candidate_name: '',
      skills: [],
      projects: [],
      inferred_track: 'backend',
      inferred_role: 'Software Engineer',
    };
  }

  const skills = [];
  const trackVotes = { backend: 0, fullstack: 0, system_design: 0, ai_ml: 0, dsa_coding: 0 };

  for (const entry of SKILL_PATTERNS) {
    if (entry.re.test(text)) {
      skills.push(entry.name);
      trackVotes[entry.track] = (trackVotes[entry.track] || 0) + 1;
    }
  }

  const inferred_track =
    Object.entries(trackVotes).sort((a, b) => b[1] - a[1])[0]?.[1] > 0
      ? Object.entries(trackVotes).sort((a, b) => b[1] - a[1])[0][0]
      : 'backend';

  const topSkills = skills.slice(0, 3).join(' · ');
  const inferred_role = topSkills
    ? `Software Engineer (${topSkills})`
    : 'Software Engineer';

  return {
    candidate_name: extractCandidateName(text),
    skills,
    projects: extractProjectsAndExperience(text),
    inferred_track,
    inferred_role,
  };
}

export function generateResumeQuestions(rawResumeText, parsedProfile, options = {}) {
  const text = (rawResumeText || '').trim();
  if (text.length < 25) return [];

  const profile = parsedProfile || parseResumeProfile(text);
  const project1 = profile.projects[0] || 'your flagship engineering project';
  const project2 = profile.projects[1] || profile.projects[0] || 'your recent technical work';
  const primarySkills = profile.skills.slice(0, 4);
  const skillSummary = primarySkills.length ? primarySkills.join(', ') : 'your core tech stack';
  const lower = text.toLowerCase();

  const generated = [];

  // 1. Authentic Opening Walkthrough on Candidate's #1 Resume Project
  generated.push({
    id: 'res-walkthrough-1',
    track: profile.inferred_track || 'backend',
    difficulty: 'entry',
    prompt: `Thank you for joining today. To begin, could you kindly walk me through "${project1}" from your resume? What problem were you addressing, which parts did you own end-to-end (${skillSummary}), and what initial technical challenge or defect did you resolve?`,
    prompt_ja: `本日はお時間をいただきありがとうございます。まず、ご履歴書の「${project1}」についてご説明いただけますでしょうか。どのような課題を解決し、ご自身でどこまで実装されたか（${skillSummary}）、また開発・テスト時に直面した課題と解決策をお聞かせください。`,
    hint: `Start with a 2-sentence problem overview, explain your exact data/API flow using ${skillSummary}, and highlight 1 real bug or bottleneck you fixed.`,
    code_snippet: `Resume Focus: ${project1}\nDetected Stack: ${skillSummary}`,
    concepts: [
      'architecture',
      'ownership',
      'latency',
      'error',
      'database',
      'testing',
      ...primarySkills.slice(0, 2).map((s) => s.split(' ')[0].toLowerCase()),
    ],
    sample_answer: `In ${project1}, I owned the end-to-end design using ${skillSummary}. I structured clear module boundaries, validated inputs cleanly at the API boundary, persisted state reliably, and resolved key edge-case bugs such as error handling, slow queries, or environment mismatches before shipping automated CI tests.`,
    follow_up: `If a new engineer joined "${project1}" tomorrow, which architectural shortcut or single point of failure would you fix first?`,
  });

  // 2. Stack-Specific Real Production Scenario based on actual Resume skills
  if (/(gemini|llm|rag|openai|chatbot|ai)/i.test(lower)) {
    generated.push({
      id: 'res-ai-prod',
      track: 'ai_ml',
      difficulty: 'mid',
      prompt: `On your resume I see AI/LLM experience (${skillSummary}). In real production use, external LLM keys get rate-limited (HTTP 429), leak in query strings if misused, or return broken JSON. How did you protect keys, handle 429s, and keep the app usable on a $0 budget?`,
      prompt_ja: `履歴書にあるAI/LLM実装について、APIキーの保護、429レート制限時のフォールバック、JSON出力の安定化をどのように設計しましたか？`,
      hint: 'Cover header-based auth (x-goog-api-key), strict schema/fallback rules, zero-cost local modes, and transparent UI errors.',
      code_snippet: `# Security & reliability check in your AI project:\n# Keys in headers only (never ?key=...) + local deterministic fallback`,
      concepts: ['fallback', '429', 'schema', 'validation', 'timeout', 'deterministic', 'security'],
      sample_answer:
        'I pass API keys strictly in HTTP headers rather than query URLs, enforce structured JSON responses with schema validation, catch 401/403/429 explicitly with clear UI guidance, and provide a deterministic zero-cost offline fallback engine so users never hit crashes.',
      follow_up: 'How do you verify your fallback mode still gives accurate results without sending sensitive user data out of the browser?',
    });
  }

  if (/(postgres|sql|sqlalchemy|fastapi|django|flask|backend|jwt|rbac|redis)/i.test(lower)) {
    generated.push({
      id: 'res-backend-prod',
      track: 'backend',
      difficulty: 'mid',
      prompt: `In "${project2}", suppose a core database-backed endpoint slows down under load or users report unauthorized/500 errors after deployment. How would you trace the root cause, secure role permissions, and keep the API fast?`,
      prompt_ja: `履歴書の「${project2}」において、負荷時のDBクエリ遅延やデプロイ後の認証/500エラーが発生した場合、どのように原因特定・権限制御・高速化を行いますか？`,
      hint: 'Explain EXPLAIN ANALYZE / composite indexes, FastAPI/ORM N+1 fixes, JWT 401 vs 403 checks, and transactional safety.',
      code_snippet: `Candidate Stack: ${skillSummary}\nScenario: 100k rows slow query + strict role access check`,
      concepts: ['index', 'explain analyze', 'jwt', 'rbac', '401', '403', 'transaction', 'cache'],
      sample_answer:
        'I inspect slow queries using EXPLAIN ANALYZE to eliminate sequential scans and N+1 loops via composite indexes, enforce explicit dependency-injected RBAC returning 401 vs 403 cleanly, wrap multi-step writes in atomic transactions, and surface structured errors with CORS intact.',
      follow_up: 'What happens in Chrome when an unhandled 500 error bypasses CORS middleware, and how do you prevent that?',
    });
  }

  if (/(xgboost|pandas|numpy|matplotlib|opencv|scikit|cardiovascular|data)/i.test(lower)) {
    generated.push({
      id: 'res-ml-data',
      track: 'ai_ml',
      difficulty: 'mid',
      prompt: `Regarding "${project2}" on your resume—how did you clean noisy/missing values without data leakage, handle feature scaling or class imbalance, and evaluate whether your model actually generalized beyond training accuracy?`,
      prompt_ja: `履歴書にあるデータ分析・MLプロジェクト（${project2}）について、データリーク防止、欠損・不均衡データの処理、汎化性能の評価指標をどう設計しましたか？`,
      hint: 'Mention train/test split before fitting scalers/imputers, precision/recall/ROC-AUC over raw accuracy, and cross-validation.',
      code_snippet: `# Data Integrity Check:\n# Fit imputer/scaler strictly on X_train -> never leak X_test statistics`,
      concepts: ['validation', 'leakage', 'imbalance', 'precision', 'recall', 'cross-validation', 'pipeline', 'outlier'],
      sample_answer:
        'Always split train and test sets before fitting imputers, encoders, or scalers inside an sklearn Pipeline to prevent target/data leakage. For skewed outcomes, rely on precision, recall, F1, and ROC-AUC with stratified k-fold cross-validation rather than misleading raw accuracy.',
      follow_up: 'How would you monitor data drift once that model is serving live predictions every day?',
    });
  }

  if (/(react|vite|javascript|typescript|tailwind|frontend|portal)/i.test(lower)) {
    generated.push({
      id: 'res-frontend-ux',
      track: 'fullstack',
      difficulty: 'mid',
      prompt: `On your frontend work in "${project1}", how did you manage API loading/error states, avoid race conditions or stale state across rapid user clicks, and handle cross-origin requests cleanly between Vercel and your backend?`,
      prompt_ja: `「${project1}」のフロントエンド実装において、ローディング／エラー状態管理、連続操作時の競合防止、およびCORS設定をどのように工夫しましたか？`,
      hint: 'Mention AbortController / request cancellation, explicit loading & error boundaries, explicit CORS origins, and local fallback resilience.',
      code_snippet: `// React Frontend Resilience Check\n// Abort stale requests + explicit 401/429 UI state + CORS safety`,
      concepts: ['cors', 'abortcontroller', 'race condition', 'state', 'error', 'debounce', 'fallback'],
      sample_answer:
        'I isolate API calls inside clean service modules with timeouts and AbortController cleanup so stale responses never overwrite newer UI state, configure explicit backend CORS allow_origins, and degrade cleanly to local state or informative error banners if upstream fails.',
      follow_up: 'Why is keeping sensitive tokens out of localStorage or URL query strings important in browser apps?',
    });
  }

  // 3. Real Engineering Judgment / Scaling & Ownership Question
  generated.push({
    id: 'res-ownership-tradeoff',
    track: profile.inferred_track || 'system_design',
    difficulty: 'senior',
    prompt: `Final resume deep-dive: If a senior engineer pushed back on a design decision you made in "${project1}"—for instance, asking why you chose ${primarySkills[0] || 'that database or architecture'}—how would you justify the trade-offs (simplicity, latency, cost, and team maintenance)?`,
    prompt_ja: `最後の質問です。「${project1}」の技術選定やアーキテクチャについてシニアエンジニアから代替案を提示された場合、コスト・遅延・保守性の観点からどのようにトレードオフを説明しますか？`,
    hint: 'Show balanced engineering maturity: state clear constraints, benchmark or concrete trade-offs, security/cost bounds, and what you would change at 100x scale.',
    code_snippet: `Real Interview Signal: Engineering Trade-Offs & Accountability`,
    concepts: ['tradeoff', 'latency', 'cost', 'scale', 'simplicity', 'maintenance', 'security', 'benchmark'],
    sample_answer:
      'I frame the decision around concrete project constraints: free-tier cost bounds, team velocity, latency budgets, and reliability trade-offs. I compare alternatives honestly, explain where our design starts hitting limits at higher scale, and share the exact migration path we would take when metrics justify it.',
    follow_up: 'What concrete metric or failure signal would convince you that your current design has outlived its simplicity?',
  });

  // Top up cleanly with the closest matching questions from QUESTION_BANK if user asked for 5 or 8 prompts
  const targetCount = Math.max(1, Math.min(Number(options.question_count) || 5, 8));
  if (generated.length < targetCount) {
    const jdLower = `${text} ${options.job_description || ''}`.toLowerCase();
    const pool = Object.values(QUESTION_BANK)
      .flat()
      .sort((a, b) => {
        const hits = (q) => q.concepts.filter((c) => jdLower.includes(c.toLowerCase())).length;
        return hits(b) - hits(a);
      });
    const usedIds = new Set(generated.map((q) => q.id));
    for (const q of pool) {
      if (generated.length >= targetCount) break;
      if (!usedIds.has(q.id)) {
        generated.push(q);
        usedIds.add(q.id);
      }
    }
  }

  return generated.slice(0, targetCount);
}
