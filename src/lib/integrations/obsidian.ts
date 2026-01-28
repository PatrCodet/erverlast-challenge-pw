import type { ObsidianIntegration } from '@/types';
import { logError } from '../errorHandler';
import { IntegrationError } from './errors';

interface ObsidianNote {
  path: string;
  filename: string;
}

/**
 * Generate a filename-safe string
 */
function sanitizeFilename(name: string): string {
  return name
    .replace(/[<>:"/\\|?*]/g, '-')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .substring(0, 100);
}

/**
 * Generate a timestamp-based filename
 */
function generateFilename(title?: string): string {
  const now = new Date();
  const timestamp = now.toISOString().slice(0, 10);
  const time = now.toTimeString().slice(0, 5).replace(':', '-');

  if (title) {
    return `${timestamp}-${sanitizeFilename(title)}.md`;
  }

  return `${timestamp}-${time}-note.md`;
}

/**
 * Format content as markdown
 */
function formatAsMarkdown(
  title: string,
  content: string,
  tags?: string[]
): string {
  const frontmatter = [
    '---',
    `title: "${title}"`,
    `created: ${new Date().toISOString()}`,
    `source: vision-of-language`,
  ];

  if (tags && tags.length > 0) {
    frontmatter.push(`tags: [${tags.join(', ')}]`);
  }

  frontmatter.push('---', '');

  return `${frontmatter.join('\n')}\n# ${title}\n\n${content}\n`;
}

/**
 * Check if Obsidian vault exists
 */
export async function validateVaultPath(vaultPath: string): Promise<boolean> {
  try {
    // Use Tauri's fs plugin to check if path exists
    const { exists } = await import('@tauri-apps/plugin-fs');
    return await exists(vaultPath);
  } catch (error) {
    logError('validateVaultPath', error, { vaultPath });
    return false;
  }
}

/**
 * Create a note in Obsidian vault
 */
export async function createObsidianNote(
  config: ObsidianIntegration,
  title: string,
  content: string,
  tags?: string[]
): Promise<ObsidianNote> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Obsidian integration is disabled',
      'DISABLED',
      'obsidian'
    );
  }

  if (!config.vaultPath) {
    throw new IntegrationError(
      'Obsidian vault path is not configured',
      'INVALID_CONFIG',
      'obsidian'
    );
  }

  try {
    const { writeTextFile } = await import('@tauri-apps/plugin-fs');
    const { join } = await import('@tauri-apps/api/path');

    const filename = generateFilename(title);
    const markdown = formatAsMarkdown(title, content, tags);

    // Build the full path
    let notePath: string;
    if (config.defaultFolder) {
      notePath = await join(config.vaultPath, config.defaultFolder, filename);
    } else {
      notePath = await join(config.vaultPath, filename);
    }

    // Write the file
    await writeTextFile(notePath, markdown);

    return {
      path: notePath,
      filename,
    };
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('createObsidianNote', error, { integration: 'obsidian' });
      throw error;
    }

    logError('createObsidianNote', error, { integration: 'obsidian', title });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to create Obsidian note',
      'API_ERROR',
      'obsidian'
    );
  }
}

/**
 * Append content to an existing note
 */
export async function appendToObsidianNote(
  config: ObsidianIntegration,
  notePath: string,
  content: string
): Promise<void> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Obsidian integration is disabled',
      'DISABLED',
      'obsidian'
    );
  }

  if (!config.vaultPath) {
    throw new IntegrationError(
      'Obsidian vault path is not configured',
      'INVALID_CONFIG',
      'obsidian'
    );
  }

  try {
    const { readTextFile, writeTextFile } = await import('@tauri-apps/plugin-fs');

    const existingContent = await readTextFile(notePath);
    const newContent = `${existingContent}\n\n---\n\n${content}`;

    await writeTextFile(notePath, newContent);
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('appendToObsidianNote', error, { integration: 'obsidian' });
      throw error;
    }

    logError('appendToObsidianNote', error, { integration: 'obsidian', notePath });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to append to Obsidian note',
      'API_ERROR',
      'obsidian'
    );
  }
}

/**
 * List notes in the vault folder
 */
export async function listObsidianNotes(
  config: ObsidianIntegration
): Promise<string[]> {
  if (!config.enabled) {
    throw new IntegrationError(
      'Obsidian integration is disabled',
      'DISABLED',
      'obsidian'
    );
  }

  if (!config.vaultPath) {
    throw new IntegrationError(
      'Obsidian vault path is not configured',
      'INVALID_CONFIG',
      'obsidian'
    );
  }

  try {
    const { readDir } = await import('@tauri-apps/plugin-fs');
    const { join } = await import('@tauri-apps/api/path');

    const folder = config.defaultFolder
      ? await join(config.vaultPath, config.defaultFolder)
      : config.vaultPath;

    const entries = await readDir(folder);

    return entries
      .filter((entry) => entry.name?.endsWith('.md'))
      .map((entry) => entry.name || '')
      .filter(Boolean);
  } catch (error) {
    if (error instanceof IntegrationError) {
      logError('listObsidianNotes', error, { integration: 'obsidian' });
      throw error;
    }

    logError('listObsidianNotes', error, { integration: 'obsidian' });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to list Obsidian notes',
      'API_ERROR',
      'obsidian'
    );
  }
}

/**
 * Open note in Obsidian app via URI scheme
 */
export async function openInObsidian(
  vaultName: string,
  notePath: string
): Promise<void> {
  try {
    const { open } = await import('@tauri-apps/plugin-shell');

    // Obsidian URI format: obsidian://open?vault=VAULT&file=PATH
    const encodedVault = encodeURIComponent(vaultName);
    const encodedPath = encodeURIComponent(notePath);
    const uri = `obsidian://open?vault=${encodedVault}&file=${encodedPath}`;

    await open(uri);
  } catch (error) {
    logError('openInObsidian', error, { vaultName, notePath });
    throw new IntegrationError(
      error instanceof Error ? error.message : 'Failed to open note in Obsidian',
      'API_ERROR',
      'obsidian'
    );
  }
}

/**
 * Send text to Obsidian
 */
export async function sendToObsidian(
  config: ObsidianIntegration,
  title: string,
  content: string,
  tags?: string[]
): Promise<ObsidianNote> {
  return createObsidianNote(config, title, content, tags);
}
