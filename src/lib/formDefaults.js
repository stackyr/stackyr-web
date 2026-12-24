export const INPUT_TYPES = [
  { value: 'cards', label: 'Selectable Cards', desc: 'Visual grid cards with icons & pricing' },
  { value: 'multi_chips', label: 'Multi-Select Chips', desc: 'Feature toggles with additive cost' },
  { value: 'radio', label: 'Radio Choice List', desc: 'Single-choice vertical radio list' },
  { value: 'select', label: 'Dropdown Select', desc: 'Compact dropdown option list' },
  { value: 'budget_timeline', label: 'Budget Slider & Timeline', desc: 'Custom min/max range & timeline pills' },
  { value: 'file_upload', label: 'File Upload & URL', desc: 'Drag-and-drop files + reference URL' },
  { value: 'contact_group', label: 'Contact Details Block', desc: 'Customizable Name, Email, WhatsApp, Notes + extra fields' },
  { value: 'text', label: 'Short Text Input', desc: 'Single-line answer field' },
  { value: 'textarea', label: 'Long Textarea', desc: 'Multi-line description field' },
  { value: 'email', label: 'Email Input', desc: 'Validated email address field' },
  { value: 'phone', label: 'Phone / WhatsApp Input', desc: 'Validated phone number field' },
  { value: 'number', label: 'Number Input', desc: 'Numeric input with optional min/max' },
  { value: 'url', label: 'Website / URL Input', desc: 'Validated link input field' },
  { value: 'date', label: 'Date Picker', desc: 'Calendar date selection field' },
  { value: 'checkbox', label: 'Agreement Checkbox', desc: 'Single checkbox (e.g. Terms / NDA)' },
];

export const DEFAULT_CONTACT_FIELDS = [
  {
    key: 'contact_name',
    label: 'Full Name',
    type: 'text',
    placeholder: 'Alex Morgan',
    enabled: true,
    required: true,
    locked: false,
  },
  {
    key: 'contact_email',
    label: 'Verified Account Email',
    type: 'email',
    placeholder: 'you@company.com',
    enabled: true,
    required: true,
    locked: true, // Keeps order ownership securely bound to authenticated user email
  },
  {
    key: 'contact_phone',
    label: 'WhatsApp / Phone Number',
    type: 'phone',
    placeholder: '+91 98765 43210',
    enabled: true,
    required: false,
    locked: false,
  },
  {
    key: 'project_notes',
    label: 'Additional Project Notes',
    type: 'textarea',
    placeholder: 'Share any key goals, integrations, or launch details...',
    enabled: true,
    required: false,
    locked: false,
  },
];

export const DEFAULT_BUDGET_OPTS = {
  show_budget: true,
  budget_label: 'Target Budget Range',
  minBudget: 1500,
  maxBudget: 15000,
  stepBudget: 500,
  defaultBudget: 3500,
  show_timeline: true,
  timeline_label: 'Preferred Timeline',
  timeline_required: false,
  timelines: ['ASAP (1–2 Weeks)', '2–4 Weeks', '1–2 Months', 'Flexible'],
};

export const DEFAULT_UPLOAD_OPTS = {
  upload_enabled: true,
  upload_required: false,
  upload_label: 'Drop logos, briefs, or screenshots here',
  accepted: 'PDF, PNG, JPG, FIG, or DOCX',
  maxSizeMB: 10,
  url_enabled: true,
  url_required: false,
  url_label: 'Inspiration or current website URL',
  placeholder: 'https://your-reference.com',
};

export const LIST_OPTION_TYPES = ['cards', 'multi_chips', 'select', 'radio'];

export function getNormalizedContactFields(options) {
  const fields = options && !Array.isArray(options) && Array.isArray(options.fields)
    ? options.fields
    : null;
  if (fields && fields.length > 0) return fields;
  return DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f }));
}

export function defaultOptionsForType(type) {
  if (type === 'cards') {
    return [
      { value: 'option_1', label: 'Option 1', desc: 'Describe this choice...', icon: 'Globe', price: 1500, fullWidth: false },
      { value: 'option_2', label: 'Option 2', desc: 'Describe this choice...', icon: 'Sparkles', price: 2500, fullWidth: false },
    ];
  }
  if (type === 'multi_chips') {
    return [
      { value: 'Feature A', label: 'Feature A', icon: 'Zap', cost: 300 },
      { value: 'Feature B', label: 'Feature B', icon: 'ShieldCheck', cost: 500 },
    ];
  }
  if (type === 'radio' || type === 'select') {
    return [
      { value: 'choice_1', label: 'Choice 1', desc: '' },
      { value: 'choice_2', label: 'Choice 2', desc: '' },
    ];
  }
  if (type === 'budget_timeline') return { ...DEFAULT_BUDGET_OPTS, timelines: [...DEFAULT_BUDGET_OPTS.timelines] };
  if (type === 'file_upload') return { ...DEFAULT_UPLOAD_OPTS };
  if (type === 'contact_group') return { fields: DEFAULT_CONTACT_FIELDS.map((f) => ({ ...f })) };
  if (type === 'checkbox') return { checkbox_label: 'I confirm the details above are accurate.' };
  if (type === 'number') return { placeholder: 'Enter a number', min: '', max: '' };
  if (type === 'email') return { placeholder: 'you@company.com' };
  if (type === 'phone') return { placeholder: '+91 98765 43210' };
  if (type === 'url') return { placeholder: 'https://example.com' };
  if (type === 'date') return { placeholder: '' };
  if (type === 'text' || type === 'textarea') return { placeholder: 'Type your answer...' };
  return {};
}
