export interface ChatApiRequest {
  message: string;
  session_id: string;
}

export interface ChatApiResponse {
  reply: string;
  session_id: string;
}

const SESSION_STORAGE_KEY = 'miri-session-id';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

export function isMockChatMode(): boolean {
  return API_BASE_URL.length === 0;
}

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const generated =
      typeof crypto !== 'undefined' && crypto.randomUUID
        ? crypto.randomUUID()
        : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
    sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return `visitor-${Date.now()}`;
  }
}

export function resetSessionId(): string {
  const fresh =
    typeof crypto !== 'undefined' && crypto.randomUUID
      ? crypto.randomUUID()
      : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, fresh);
  } catch {
    // Ignore storage access errors.
  }
  return fresh;
}

function buildMockReply(question: string): string {
  const q = question.toLowerCase();

  if (
    q.includes('uob') &&
    !q.includes('kyc') &&
    !q.includes('aml') &&
    !q.includes('rag') &&
    !q.includes('genai') &&
    !q.includes('credit') &&
    !q.includes('fraud')
  ) {
    return [
      'At **UOB** (*Senior Data Scientist, VP — Apr 2022 – Present*), Nicholas’s documented work spans three areas:',
      '- **Workflow Automation (KYC / AML):** Backend data integration pre-filling a majority of form fields at high monthly volume, a preparer Copilot progressing beyond POC, and a pilot-stage Copilot-based checker led by a small dev team.',
      '- **GenAI Engineering & Evaluation:** Reusable LangChain-based tools including LLM-as-a-Judge for RAG evaluation, NER and relation extraction for document enrichment, and agentic RAG workflows using Agent Skills.',
      '- **Credit Risk & Fraud:** Deployed credit-risk models recognised with an AI award in credit decisioning, plus fraud analytics to identify high-risk customer profiles.',
    ].join('\n');
  }

  if (
    q.includes('kyc') ||
    q.includes('aml') ||
    q.includes('copilot') ||
    q.includes('workflow') ||
    q.includes('automation')
  ) {
    return [
      'At **UOB** (*Senior Data Scientist, VP — Apr 2022 – Present*), Nicholas led end-to-end KYC / AML customer review workflow automation:',
      '- Built and deployed backend data integration that pre-fills a majority of form fields at high monthly volume, substantially reducing preparer form-filling time.',
      '- Developed a Copilot solution to support preparers with assessments and drafting write-ups, progressing beyond POC following successful business testing.',
      '- Led a small development team to take a Copilot-based checker from POC to pilot, with out-of-sample validation showing improved quality-check pass rates.',
    ].join('\n');
  }

  if (
    q.includes('rag') ||
    q.includes('genai') ||
    q.includes('llm') ||
    q.includes('agent') ||
    q.includes('langchain') ||
    q.includes('langgraph') ||
    q.includes('deepagent') ||
    q.includes('mcp') ||
    q.includes('eval')
  ) {
    return [
      'Nicholas has hands-on experience building reusable **GenAI and RAG** tooling at UOB:',
      '- Built reusable LangChain-based tools for enterprise GenAI applications.',
      '- Implemented **LLM-as-a-Judge** for RAG evaluation.',
      '- Applied **NER and relation extraction** for document enrichment.',
      '- Developed **agentic RAG workflows** that use Agent Skills to guide tool selection and iterative retrieval.',
      '',
      'Listed GenAI skills also include LangGraph, DeepAgents, MCP, and Agentic Workflows.',
    ].join('\n');
  }

  if (
    q.includes('credit') ||
    q.includes('fraud') ||
    q.includes('risk') ||
    q.includes('award')
  ) {
    return 'At **UOB**, Nicholas developed and deployed credit-risk models that delivered a significant improvement in early risk detection, recognised with an AI award in credit decisioning. He also led fraud analytics to identify high-risk customer profiles.';
  }

  if (
    q.includes('skill') ||
    q.includes('stack') ||
    q.includes('tech') ||
    q.includes('python') ||
    q.includes('tool') ||
    q.includes('gliner') ||
    q.includes('kedro') ||
    q.includes('prefect')
  ) {
    return [
      'Here are the technical skills listed in Nicholas’s CV:',
      '- **Programming & Data:** Python, SQL, Spark, Git, R',
      '- **GenAI Engineering:** RAG, LangChain, LangGraph, DeepAgents, MCP, LLM Evaluation (LLM-as-a-Judge), Agentic Workflows',
      '- **Machine Learning & NLP:** Gradient Boosting, Random Forest, Linear / Logistic Models, Transformers, GLiNER / GLiNER-RELEX, NER, Relation Extraction, Explainable AI (SHAP)',
      '- **Engineering & Applications:** Kedro, Prefect, Streamlit',
    ].join('\n');
  }

  if (
    q.includes('health') ||
    q.includes('nuhs') ||
    q.includes('ihis') ||
    q.includes('covid') ||
    q.includes('clinical') ||
    q.includes('medal')
  ) {
    return [
      'Nicholas worked across two Singapore healthcare organisations:',
      '- **National University Health System (NUHS)** (*Aug 2020 – Apr 2022*, Senior Data Scientist): Developed attention-based NLP models for disease risk prediction with custom attention layers to visualize weights, and managed end-to-end analytics lifecycles using Agile.',
      '- **Integrated Health Information Systems (IHiS)** (*Dec 2019 – Aug 2020*, Senior Specialist): Built Tableau dashboards and local linear regression models for COVID-19 resource allocation and patient waiting-time forecasting, and automated contact tracing with Python scripts (received the COVID-19 Resilience Medal).',
    ].join('\n');
  }

  if (
    q.includes('ncs') ||
    q.includes('nielsen') ||
    q.includes('moe') ||
    q.includes('ministry') ||
    q.includes('earlier') ||
    q.includes('career') ||
    q.includes('background')
  ) {
    return [
      'Earlier documented roles include:',
      '- **NCS** (*Sep 2017 – Nov 2019*, Data Scientist): Team leadership, GAM time-series forecasting, Isolation Forest anomaly detection, compliance segmentation (R Shiny), Random Forest OCR filtering, and IBM Watson entity/relation extraction.',
      '- **The Nielsen Company** (*Mar 2015 – Sep 2017*, Data Scientist): Adapted US Digital Ad Ratings methodologies for South East Asia and optimised production scripts.',
      '- **Ministry of Education** (*Jun 2013 – Jan 2015*, Education Officer): Integrated data modeling simulations and financial mathematics into the curriculum.',
    ].join('\n');
  }

  if (
    q.includes('education') ||
    q.includes('degree') ||
    q.includes('university') ||
    q.includes('nus') ||
    q.includes('nie') ||
    q.includes('study')
  ) {
    return [
      'Nicholas’s documented education:',
      '- **National University of Singapore** (*Jun 2018 – Dec 2020*): Master of Science in Statistics',
      '- **National Institute of Education** (*Jun 2012 – Jul 2013*): Postgraduate Diploma in Education (PGDE) with Credit',
      '- **National University of Singapore** (*Jun 2008 – Jul 2012*): BSc (2nd Class Honours, Upper) in Statistics, specialization in Finance and Business Statistics, second major in Mathematics',
    ].join('\n');
  }

  if (q.includes('cert') || q.includes('course') || q.includes('azure') || q.includes('scrum')) {
    return [
      'Documented certifications and courses include:',
      '- Microsoft Certified: Azure Fundamentals (*Dec 2026*)',
      '- Professional Scrum Master I (PSM I) (*Dec 2022*)',
      '- PyTorch for Deep Learning with Python Bootcamp (*Apr 2021*)',
      '- EPIC Certifications (Cogito, Clarity, Caboodle, Clinical Data Model) (*Mar 2021*)',
      '- Deep Learning Specialization (*Jan 2020*) & Deployment of Machine Learning Models (*Dec 2019*)',
    ].join('\n');
  }

  if (q.includes('contact') || q.includes('email') || q.includes('linkedin') || q.includes('github') || q.includes('phone')) {
    return 'Nicholas’s public contact details are listed at the top of the CV: email (`wenann.howe@gmail.com`), phone (`+65 83831078`), LinkedIn (`www.linkedin.com/in/wenannhowe`), GitHub (`github.com/howewenann`), and Medium (`medium.com/@wenann.howe`).';
  }

  return 'I can only answer questions about Nicholas’s documented experience, technical skills, education, and certifications from his CV. Try asking about his **GenAI and RAG work**, **KYC / AML automation at UOB**, **credit risk and fraud models**, or his **core ML and engineering stack**.';
}

async function sendMockMessage(payload: ChatApiRequest): Promise<ChatApiResponse> {
  await new Promise((resolve) => setTimeout(resolve, 650));

  if (payload.message.trim().toLowerCase() === '[test error]') {
    throw new Error('Simulated connection failure.');
  }

  return {
    reply: buildMockReply(payload.message),
    session_id: payload.session_id,
  };
}

/**
 * Decoupled chat API adapter.
 *
 * Provisional backend contract:
 *   POST {VITE_API_BASE_URL}/api/chat
 *   Request:  { message: string, session_id: string }
 *   Response: { reply: string, session_id: string }
 *
 * When `VITE_API_BASE_URL` is unset, falls back cleanly to a local CV-grounded mock adapter.
 */
export async function sendChatMessage(
  message: string,
  sessionId: string
): Promise<ChatApiResponse> {
  const payload: ChatApiRequest = {
    message: message.trim(),
    session_id: sessionId,
  };

  if (isMockChatMode()) {
    return sendMockMessage(payload);
  }

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    throw new Error(`Request failed with status ${response.status}.`);
  }

  const data = (await response.json()) as Partial<ChatApiResponse>;
  if (typeof data.reply !== 'string') {
    throw new Error('Unexpected response format from chat server.');
  }

  return {
    reply: data.reply,
    session_id:
      typeof data.session_id === 'string' ? data.session_id : sessionId,
  };
}
