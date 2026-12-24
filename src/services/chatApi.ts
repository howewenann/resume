export interface ChatApiRequest {
  message: string;
  session_id: string;
}

export type ChatStreamEvent =
  | { type: 'status'; text: string }
  | { type: 'text'; text: string }
  | { type: 'guard_rejection'; text: string }
  | { type: 'error'; message: string }
  | { type: 'done' };

export interface StreamChatOptions {
  signal?: AbortSignal;
  onEvent: (event: ChatStreamEvent) => void;
}

const SESSION_STORAGE_KEY = 'miri-session-id';
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL ?? '')
  .trim()
  .replace(/\/+$/, '');

const MAX_ERROR_BODY_LENGTH = 300;
const FALLBACK_REJECTION_TEXT =
  'I can only answer questions about Nicholas’s documented experience, skills, education, and certifications.';
const FALLBACK_STREAM_ERROR_TEXT = 'Something went wrong while generating a response.';

function isValidApiBaseUrl(url: string): boolean {
  if (!url) return false;
  if (url.startsWith('/')) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isMockChatMode(): boolean {
  return API_BASE_URL.length === 0;
}

function generateSessionId(): string {
  return typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID()
    : `visitor-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export function getOrCreateSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_STORAGE_KEY);
    if (existing) return existing;
    const generated = generateSessionId();
    sessionStorage.setItem(SESSION_STORAGE_KEY, generated);
    return generated;
  } catch {
    return generateSessionId();
  }
}

export function resetSessionId(): string {
  const fresh = generateSessionId();
  try {
    sessionStorage.setItem(SESSION_STORAGE_KEY, fresh);
  } catch {
    // Ignore storage access errors.
  }
  return fresh;
}

function extractMessageField(
  data: Record<string, unknown>,
  keys: string[]
): string | null {
  for (const key of keys) {
    const value = data[key];
    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }
  return null;
}

async function readHttpErrorMessage(response: Response): Promise<string> {
  const fallback = `Request failed with status ${response.status}.`;
  try {
    const contentType = response.headers.get('content-type') ?? '';
    const raw = (await response.text()).slice(0, MAX_ERROR_BODY_LENGTH).trim();
    if (!raw) return fallback;

    if (contentType.includes('application/json')) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        const extracted = extractMessageField(parsed as Record<string, unknown>, [
          'detail',
          'message',
          'error',
        ]);
        if (extracted) return extracted;
      }
      return fallback;
    }

    return raw;
  } catch {
    return fallback;
  }
}

function parseSseDataBlock(block: string): string | null {
  const dataLines: string[] = [];
  const lines = block.split('\n');

  for (const line of lines) {
    // Ignore SSE comments/keep-alives and non-data fields.
    if (!line || line.startsWith(':') || !line.startsWith('data:')) {
      continue;
    }
    // Per the SSE spec, remove only a single optional space after "data:".
    const afterColon = line.startsWith('data: ') ? line.slice(6) : line.slice(5);
    dataLines.push(afterColon);
  }

  if (dataLines.length === 0) return null;
  return dataLines.join('\n');
}

function parseChatStreamEvent(rawData: string): ChatStreamEvent {
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawData);
  } catch {
    throw new Error('Received malformed data from chat server.');
  }

  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('Unexpected event format from chat server.');
  }

  const record = parsed as Record<string, unknown>;
  const eventType = record.type;

  if (eventType === 'text') {
    if (typeof record.text !== 'string') {
      throw new Error('Malformed text event from chat server.');
    }
    // Preserve exact whitespace (leading/trailing spaces, tabs, newlines).
    return { type: 'text', text: record.text };
  }

  if (eventType === 'guard_rejection') {
    const text =
      extractMessageField(record, ['text', 'message', 'detail', 'reason']) ??
      FALLBACK_REJECTION_TEXT;
    return { type: 'guard_rejection', text };
  }

  if (eventType === 'error') {
    const message =
      extractMessageField(record, ['text', 'message', 'error', 'detail']) ??
      FALLBACK_STREAM_ERROR_TEXT;
    return { type: 'error', message };
  }

  if (eventType === 'status') {
    const text = typeof record.text === 'string' ? record.text : '';
    return { type: 'status', text };
  }

  if (eventType === 'done') {
    return { type: 'done' };
  }

  throw new Error('Unsupported event received from chat server.');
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

  if (
    q.includes('cert') ||
    q.includes('course') ||
    q.includes('azure') ||
    q.includes('scrum')
  ) {
    return [
      'Documented certifications and courses include:',
      '- Microsoft Certified: Azure Fundamentals (*Dec 2026*)',
      '- Professional Scrum Master I (PSM I) (*Dec 2022*)',
      '- PyTorch for Deep Learning with Python Bootcamp (*Apr 2021*)',
      '- EPIC Certifications (Cogito, Clarity, Caboodle, Clinical Data Model) (*Mar 2021*)',
      '- Deep Learning Specialization (*Jan 2020*) & Deployment of Machine Learning Models (*Dec 2019*)',
    ].join('\n');
  }

  if (
    q.includes('contact') ||
    q.includes('email') ||
    q.includes('linkedin') ||
    q.includes('github') ||
    q.includes('phone')
  ) {
    return 'Nicholas’s public contact details are listed at the top of the CV: email (`wenann.howe@gmail.com`), phone (`+65 83831078`), LinkedIn (`www.linkedin.com/in/wenannhowe`), GitHub (`github.com/howewenann`), and Medium (`medium.com/@wenann.howe`).';
  }

  return 'I can only answer questions about Nicholas’s documented experience, technical skills, education, and certifications from his CV. Try asking about his **GenAI and RAG work**, **KYC / AML automation at UOB**, **credit risk and fraud models**, or his **core ML and engineering stack**.';
}

function wait(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('The operation was aborted.', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('The operation was aborted.', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function streamMockMessage(
  payload: ChatApiRequest,
  { signal, onEvent }: StreamChatOptions
): Promise<void> {
  await wait(350, signal);

  if (payload.message.trim().toLowerCase() === '[test error]') {
    onEvent({ type: 'error', message: 'Simulated connection failure.' });
    return;
  }

  const reply = buildMockReply(payload.message);
  // Split while preserving all whitespace tokens verbatim.
  const chunks = reply.match(/\S+\s*|\s+/g) ?? [reply];

  for (let i = 0; i < chunks.length; i += 3) {
    const chunk = chunks.slice(i, i + 3).join('');
    onEvent({ type: 'text', text: chunk });
    await wait(28, signal);
  }

  onEvent({ type: 'done' });
}

/**
 * Streams a chat response from the MIRI FastAPI backend using POST + fetch().
 *
 * Backend contract:
 *   POST {VITE_API_BASE_URL}/api/chat
 *   Request:  { message: string, session_id: string }
 *   Response: text/event-stream containing JSON `data:` payloads with
 *             type: "text" | "guard_rejection" | "error" | "done"
 *
 * When `VITE_API_BASE_URL` is unset, falls back to the local CV-grounded mock stream.
 */
export async function streamChatMessage(
  message: string,
  sessionId: string,
  options: StreamChatOptions
): Promise<void> {
  const payload: ChatApiRequest = {
    message: message.trim(),
    session_id: sessionId,
  };

  if (isMockChatMode()) {
    await streamMockMessage(payload, options);
    return;
  }

  if (!isValidApiBaseUrl(API_BASE_URL)) {
    throw new Error('Chat backend URL is misconfigured.');
  }

  const response = await fetch(`${API_BASE_URL}/api/chat`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
    },
    body: JSON.stringify(payload),
    signal: options.signal,
  });

  if (!response.ok) {
    const detail = await readHttpErrorMessage(response);
    throw new Error(detail);
  }

  const contentType = response.headers.get('content-type') ?? '';
  if (!contentType.toLowerCase().includes('text/event-stream')) {
    throw new Error('Unexpected response type from chat server.');
  }

  if (!response.body) {
    throw new Error('Chat server returned an empty stream.');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buffer = '';
  let receivedTerminalEvent = false;
  let shouldCancelStream = false;

  const processCompleteBlocks = (): boolean => {
    // Hold back a single trailing '\r' in case '\r\n' is split across chunks.
    const endsWithBareCr = buffer.endsWith('\r');
    const working = endsWithBareCr ? buffer.slice(0, -1) : buffer;
    const normalized = working.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

    const blocks = normalized.split('\n\n');
    const remainder = blocks.pop() ?? '';
    buffer = endsWithBareCr ? `${remainder}\r` : remainder;

    for (const block of blocks) {
      const rawData = parseSseDataBlock(block);
      if (rawData === null) continue;

      const event = parseChatStreamEvent(rawData);
      options.onEvent(event);

      if (event.type === 'done' || event.type === 'error') {
        receivedTerminalEvent = true;
        shouldCancelStream = true;
        return true;
      }

      if (event.type === 'guard_rejection') {
        receivedTerminalEvent = true;
      }
    }

    return false;
  };

  try {
    while (true) {
      const { value, done } = await reader.read();

      if (done) {
        buffer += decoder.decode();
        const finished = processCompleteBlocks();

        if (!finished) {
          // Process a final event block even if the stream ended without a trailing blank line.
          const trailing = buffer.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
          const rawData = parseSseDataBlock(trailing);
          if (rawData !== null) {
            const event = parseChatStreamEvent(rawData);
            options.onEvent(event);
            if (
              event.type === 'done' ||
              event.type === 'error' ||
              event.type === 'guard_rejection'
            ) {
              receivedTerminalEvent = true;
            }
          }
        }
        break;
      }

      if (value) {
        buffer += decoder.decode(value, { stream: true });
        if (processCompleteBlocks()) {
          break;
        }
      }
    }

    if (shouldCancelStream) {
      await reader.cancel().catch(() => {});
    }

    if (!receivedTerminalEvent) {
      throw new Error('The response stream ended unexpectedly.');
    }
  } finally {
    reader.releaseLock();
  }
}
