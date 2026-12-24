/**
 * Editable non-CV interface text.
 * Edit your actual CV content in `/cv_public.md` at the repository root.
 */
export const siteCopy = {
  brandName: 'Nicholas Howe',
  // To add your photo: save it as `public/photo.jpg` and set this to `'./photo.jpg'`.
  profilePhotoUrl: './photo.jpg',
  profilePhotoAlt: 'Portrait of Nicholas Timothy Howe Wen Ann',
  profileInitials: 'NH',
  footer: {
    copyrightName: 'Nicholas Timothy Howe Wen Ann',
  },
  ui: {
    copyEmailLabel: 'Copy email',
    copiedEmailLabel: 'Copied',
  },
  miri: {
    name: 'MIRI',
    roleSubtitle: 'AI Portfolio Assistant',
    launcherLabel: 'Ask MIRI',
    greeting:
      "Hi! I'm MIRI, Nicholas's AI portfolio assistant. I can help you explore his professional experience, technical skills and projects.",
    disclosure:
      'AI-generated from Nicholas’s documented CV — does not speak on his behalf.',
    inputPlaceholder: 'Ask about experience or skills…',
    sendLabel: 'Send',
    clearLabel: 'Reset chat',
    expandLabel: 'Expand chat',
    collapseLabel: 'Shrink chat',
    closeLabel: 'Close chat',
    retryLabel: 'Retry',
    loadingText: 'MIRI is drafting a response…',
    statusMessages: {
      reasoning: 'MIRI is thinking...',
      tool_call_start: 'MIRI is gathering information...',
      text: 'MIRI is composing a response...',
    },
    errorPrefix: 'Could not reach MIRI.',
    suggestedQuestions: [
      "Tell me about Nicholas's GenAI and RAG work",
      'What did he build for KYC / AML automation at UOB?',
      'Summarise his core ML and engineering stack',
    ],
    mockNotice: 'Preview mode — using local CV-grounded sample responses.',
  },
} as const;
