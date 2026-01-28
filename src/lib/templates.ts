import type { Template, TemplateVariable } from '@/types';

// Template variables that can be used in prompts
export const TEMPLATE_VARIABLES: TemplateVariable[] = [
  { name: 'date', description: 'Current date (e.g., January 26, 2026)' },
  { name: 'time', description: 'Current time (e.g., 14:30)' },
  { name: 'day', description: 'Day of the week (e.g., Monday)' },
  { name: 'recipient', description: 'Optional recipient name' },
  { name: 'language', description: 'Target language for translation' },
];

// Built-in templates
export const BUILT_IN_TEMPLATES: Template[] = [
  {
    id: 'linkedin-post',
    name: 'LinkedIn Post',
    description: 'Transform into a professional LinkedIn post with engagement hooks',
    prompt: `Transform the following spoken content into a professional LinkedIn post.

Guidelines:
- Start with a compelling hook or question to grab attention
- Use short paragraphs (1-2 sentences each) for readability
- Include relevant emojis sparingly for visual appeal
- Add 3-5 relevant hashtags at the end
- Keep it between 150-300 words
- End with a call-to-action or thought-provoking question
- Maintain a professional but personable tone

Content to transform:
{{content}}`,
    icon: 'Linkedin',
    category: 'social',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'twitter-thread',
    name: 'Twitter/X Thread',
    description: 'Convert into an engaging Twitter thread',
    prompt: `Transform the following content into a Twitter/X thread.

Guidelines:
- Start with a hook tweet that makes people want to read more
- Each tweet should be under 280 characters
- Number tweets as 1/, 2/, etc.
- Use line breaks between tweets
- Include 2-3 relevant hashtags only in the last tweet
- End with a summary or call-to-action
- Aim for 5-10 tweets total

Content to transform:
{{content}}`,
    icon: 'Twitter',
    category: 'social',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'jira-ticket',
    name: 'Jira Ticket',
    description: 'Structure as a Jira ticket with description, acceptance criteria, and story points',
    prompt: `Convert the following into a well-structured Jira ticket format.

Use this structure:
## Title
[Concise, action-oriented title]

## Type
[Bug / Story / Task / Epic]

## Description
[Clear description of what needs to be done]

## Acceptance Criteria
- [ ] Criterion 1
- [ ] Criterion 2
- [ ] Criterion 3

## Technical Notes
[Any technical considerations or implementation hints]

## Story Points
[Estimate: 1, 2, 3, 5, 8, or 13]

Content to convert:
{{content}}`,
    icon: 'Bug',
    category: 'work',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'slack-message',
    name: 'Slack Message',
    description: 'Format as a clear, concise Slack message',
    prompt: `Transform the following into a well-formatted Slack message.

Guidelines:
- Use clear formatting with bullet points where appropriate
- Keep it concise but complete
- Use Slack formatting (*bold*, _italic_, \`code\`)
- Add relevant emoji reactions suggestion at the end
- If it's a question, make it clear what response is needed
- If it's an update, use a brief TL;DR at the top

Content to transform:
{{content}}`,
    icon: 'MessageSquare',
    category: 'work',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'meeting-notes',
    name: 'Meeting Notes',
    description: 'Structure as organized meeting notes with action items',
    prompt: `Transform the following into structured meeting notes.

Use this format:
## Meeting Notes - {{date}}

### Attendees
[List participants if mentioned]

### Agenda
1. Topic 1
2. Topic 2

### Discussion Points
- Key point 1
- Key point 2

### Decisions Made
- Decision 1
- Decision 2

### Action Items
- [ ] Action 1 - @Owner - Due: [date]
- [ ] Action 2 - @Owner - Due: [date]

### Next Steps
[What happens next]

Content to transform:
{{content}}`,
    icon: 'Users',
    category: 'work',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'standup-update',
    name: 'Standup Update',
    description: 'Format as a daily standup update',
    prompt: `Transform the following into a daily standup update format.

Use this structure:
**Yesterday:**
- Completed task 1
- Completed task 2

**Today:**
- Plan to work on X
- Plan to work on Y

**Blockers:**
- Any blockers or dependencies (or "None")

Keep each item brief and actionable. Focus on outcomes, not activities.

Content to transform:
{{content}}`,
    icon: 'Coffee',
    category: 'work',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'pr-description',
    name: 'PR Description',
    description: 'Create a pull request description',
    prompt: `Create a pull request description from the following content.

Use this format:
## Summary
[Brief description of what this PR does]

## Changes
- Change 1
- Change 2
- Change 3

## Type of Change
- [ ] Bug fix
- [ ] New feature
- [ ] Breaking change
- [ ] Documentation update

## Testing
[How was this tested?]

## Screenshots
[If applicable]

## Checklist
- [ ] Code follows project style guidelines
- [ ] Tests added/updated
- [ ] Documentation updated

Content to transform:
{{content}}`,
    icon: 'GitPullRequest',
    category: 'work',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'blog-post',
    name: 'Blog Post Draft',
    description: 'Outline a blog post with introduction, sections, and conclusion',
    prompt: `Transform the following into a blog post draft.

Structure:
## [Catchy Title]

### Introduction
[Hook the reader, introduce the topic]

### [Section 1 Title]
[Content]

### [Section 2 Title]
[Content]

### [Section 3 Title]
[Content]

### Conclusion
[Summarize key points, call-to-action]

Guidelines:
- Use engaging, conversational tone
- Include subheadings for easy scanning
- Aim for 800-1200 words
- Add placeholder suggestions for images [IMAGE: description]

Content to transform:
{{content}}`,
    icon: 'FileText',
    category: 'personal',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'cover-letter',
    name: 'Cover Letter',
    description: 'Draft a professional cover letter',
    prompt: `Transform the following into a professional cover letter.

Structure:
[Your Name]
[Date: {{date}}]

Dear Hiring Manager,

[Opening paragraph - Express enthusiasm and mention the position]

[Body paragraph 1 - Highlight relevant experience]

[Body paragraph 2 - Connect skills to job requirements]

[Closing paragraph - Call to action, express interest in interview]

Sincerely,
[Your Name]

Guidelines:
- Keep it to one page
- Be specific about achievements
- Show enthusiasm without being over-the-top
- Customize based on the content provided

Content to transform:
{{content}}`,
    icon: 'Briefcase',
    category: 'personal',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
  {
    id: 'product-review',
    name: 'Product Review',
    description: 'Structure as a balanced product review',
    prompt: `Transform the following into a well-structured product review.

Format:
## [Product Name] Review

### Overall Rating: ⭐⭐⭐⭐☆ (X/5)

### Summary
[One-paragraph overview]

### Pros
- Pro 1
- Pro 2
- Pro 3

### Cons
- Con 1
- Con 2

### Who Is This For?
[Target audience description]

### Final Verdict
[Conclusion and recommendation]

Content to transform:
{{content}}`,
    icon: 'Star',
    category: 'personal',
    createdAt: Date.now(),
    isBuiltIn: true,
  },
];

// Helper function to replace template variables
export function processTemplateVariables(
  prompt: string,
  customVariables?: Record<string, string>
): string {
  const now = new Date();

  const defaultVariables: Record<string, string> = {
    date: now.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }),
    time: now.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    }),
    day: now.toLocaleDateString('en-US', { weekday: 'long' }),
    recipient: '',
    language: 'English',
  };

  const variables = { ...defaultVariables, ...customVariables };

  let processed = prompt;
  for (const [key, value] of Object.entries(variables)) {
    processed = processed.replace(new RegExp(`{{${key}}}`, 'g'), value);
  }

  return processed;
}

// Generate prompt from template with content
export function generatePromptFromTemplate(
  template: Template,
  content: string,
  customVariables?: Record<string, string>
): string {
  let prompt = processTemplateVariables(template.prompt, customVariables);
  prompt = prompt.replace(/{{content}}/g, content);
  return prompt;
}
