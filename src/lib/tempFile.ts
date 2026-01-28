import { isTauri } from './tauri';

/**
 * Save a blob to a temporary audio file (Tauri only)
 */
export async function saveTempAudioFile(blob: Blob): Promise<string> {
  if (!isTauri()) {
    throw new Error('Temp files only available in Tauri');
  }

  const { writeFile } = await import('@tauri-apps/plugin-fs');
  const { tempDir, join } = await import('@tauri-apps/api/path');

  const temp = await tempDir();
  const filePath = await join(temp, `vol-${Date.now()}.wav`);
  const buffer = await blob.arrayBuffer();
  await writeFile(filePath, new Uint8Array(buffer));

  return filePath;
}

/**
 * Delete a temporary file
 */
export async function deleteTempFile(path: string): Promise<void> {
  if (!isTauri()) return;

  try {
    const { remove } = await import('@tauri-apps/plugin-fs');
    await remove(path);
  } catch {
    // Ignore errors when deleting temp files
  }
}
