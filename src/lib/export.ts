import { save } from '@tauri-apps/plugin-dialog';
import { writeTextFile } from '@tauri-apps/plugin-fs';
import { isTauri } from './tauri';

export type ExportFormat = 'md' | 'txt';

export async function exportToFile(
  content: string,
  format: ExportFormat,
  suggestedName?: string
): Promise<boolean> {
  const extension = format;
  const defaultName = suggestedName || `vol-${Date.now()}`;
  const fileName = `${defaultName}.${extension}`;

  if (isTauri()) {
    // Use Tauri's native save dialog
    const filePath = await save({
      defaultPath: fileName,
      filters: [
        {
          name: format === 'md' ? 'Markdown' : 'Text',
          extensions: [extension],
        },
      ],
    });

    if (filePath) {
      await writeTextFile(filePath, content);
      return true;
    }
    return false;
  } else {
    // Web fallback - use download
    const blob = new Blob([content], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    a.style.display = 'none'; // Hide the element

    try {
      document.body.appendChild(a);
      a.click();
      return true;
    } catch (error) {
      console.error('Export click failed:', error);
      return false;
    } finally {
      // Always clean up, even if click fails
      if (a.parentNode) {
        document.body.removeChild(a);
      }
      URL.revokeObjectURL(url);
    }
  }
}

export function formatForExport(
  content: string,
  format: ExportFormat,
  mode: string
): string {
  if (format === 'txt') {
    // Strip markdown formatting for plain text
    return content
      .replace(/#{1,6}\s/g, '') // Remove headers
      .replace(/\*\*(.*?)\*\*/g, '$1') // Remove bold
      .replace(/\*(.*?)\*/g, '$1') // Remove italic
      .replace(/`(.*?)`/g, '$1') // Remove inline code
      .replace(/```[\s\S]*?```/g, (match) => {
        // Keep code block content
        return match.replace(/```\w*\n?/g, '').trim();
      })
      .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Convert links to text
      .replace(/^[-*+]\s/gm, '- ') // Normalize list markers
      .replace(/^\d+\.\s/gm, '• '); // Convert numbered lists
  }

  // For markdown, add metadata header
  const timestamp = new Date().toISOString();
  const header = `---
created: ${timestamp}
mode: ${mode}
---

`;
  return header + content;
}

export function generateFileName(mode: string): string {
  const date = new Date();
  const dateStr = date.toISOString().split('T')[0];
  const timeStr = date.toTimeString().slice(0, 5).replace(':', '-');
  return `vol-${mode}-${dateStr}-${timeStr}`;
}
