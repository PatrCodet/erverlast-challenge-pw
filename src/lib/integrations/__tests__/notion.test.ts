import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { NotionClient, sendToNotion } from '../notion';
import { IntegrationError } from '../errors';
import type { NotionIntegration } from '@/types';

// Mock errorHandler
vi.mock('../../errorHandler', () => ({
  logError: vi.fn(),
}));

describe('NotionClient', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  const config: NotionIntegration = {
    enabled: true,
    apiKey: 'secret_test_api_key_123',
    defaultDatabaseId: 'db-123',
  };

  describe('validateConnection', () => {
    it('should return true for valid connection', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({ id: 'user-123' }),
      });

      const client = new NotionClient(config);
      const result = await client.validateConnection();

      expect(result).toBe(true);
      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.notion.com/v1/users/me',
        expect.objectContaining({
          method: 'GET',
          headers: expect.objectContaining({
            Authorization: `Bearer ${config.apiKey}`,
            'Notion-Version': '2022-06-28',
          }),
        })
      );
    });

    it('should return false for invalid connection', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: () => Promise.resolve({ message: 'Invalid API key' }),
      });

      const client = new NotionClient(config);
      const result = await client.validateConnection();

      expect(result).toBe(false);
    });

    it('should return false for network error', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed'));

      const client = new NotionClient(config);
      const result = await client.validateConnection();

      expect(result).toBe(false);
    });
  });

  describe('listDatabases', () => {
    it('should return list of databases', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            results: [
              { id: 'db-1', title: [{ plain_text: 'Database 1' }] },
              { id: 'db-2', title: [{ plain_text: 'Database 2' }] },
            ],
          }),
      });

      const client = new NotionClient(config);
      const databases = await client.listDatabases();

      expect(databases).toHaveLength(2);
      expect(databases[0]).toEqual({ id: 'db-1', title: 'Database 1' });
      expect(databases[1]).toEqual({ id: 'db-2', title: 'Database 2' });
    });

    it('should handle database with no title', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            results: [{ id: 'db-1', title: [] }],
          }),
      });

      const client = new NotionClient(config);
      const databases = await client.listDatabases();

      expect(databases[0]?.title).toBe('Untitled');
    });

    it('should throw IntegrationError on failure', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: () => Promise.resolve({ message: 'Server error' }),
      });

      const client = new NotionClient(config);

      await expect(client.listDatabases()).rejects.toThrow(IntegrationError);
    });
  });

  describe('createPage', () => {
    it('should create page successfully', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 'page-123',
            url: 'https://notion.so/page-123',
          }),
      });

      const client = new NotionClient(config);
      const page = await client.createPage('db-123', 'Test Page', 'Page content');

      expect(page).toEqual({
        id: 'page-123',
        title: 'Test Page',
        url: 'https://notion.so/page-123',
      });

      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.notion.com/v1/pages',
        expect.objectContaining({
          method: 'POST',
          body: expect.any(String),
        })
      );
    });

    it('should sanitize title by truncating to 2000 chars', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 'page-123',
            url: 'https://notion.so/page-123',
          }),
      });

      const longTitle = 'x'.repeat(2500);
      const client = new NotionClient(config);
      const page = await client.createPage('db-123', longTitle, 'Content');

      expect(page.title.length).toBe(2000);
    });

    it('should sanitize text by removing null bytes', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 'page-123',
            url: 'https://notion.so/page-123',
          }),
      });

      const client = new NotionClient(config);
      await client.createPage('db-123', 'Title\0with\0nulls', 'Content\0here');

      const callBody = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body);
      expect(callBody.properties.title.title[0].text.content).not.toContain('\0');
    });
  });

  describe('createSubPage', () => {
    it('should create sub-page under parent page', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 'subpage-123',
            url: 'https://notion.so/subpage-123',
          }),
      });

      const client = new NotionClient(config);
      const page = await client.createSubPage('parent-page-id', 'Sub Page', 'Content');

      expect(page).toEqual({
        id: 'subpage-123',
        title: 'Sub Page',
        url: 'https://notion.so/subpage-123',
      });

      const callBody = JSON.parse(fetchMock.mock.calls[0]?.[1]?.body);
      expect(callBody.parent).toEqual({ page_id: 'parent-page-id' });
    });
  });

  describe('appendToPage', () => {
    it('should append content to existing page', async () => {
      fetchMock.mockResolvedValue({
        ok: true,
        json: () => Promise.resolve({}),
      });

      const client = new NotionClient(config);
      await client.appendToPage('page-123', 'New content');

      expect(fetchMock).toHaveBeenCalledWith(
        'https://api.notion.com/v1/blocks/page-123/children',
        expect.objectContaining({
          method: 'PATCH',
        })
      );
    });
  });

  describe('error handling', () => {
    it('should throw IntegrationError with NO_API_KEY for 401', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 401,
        statusText: 'Unauthorized',
        json: () => Promise.resolve({}),
      });

      const client = new NotionClient(config);

      // listDatabases should throw for 401
      await expect(client.listDatabases()).rejects.toMatchObject({
        code: 'NO_API_KEY',
      });
    });

    it('should throw IntegrationError with NETWORK_ERROR for fetch failures', async () => {
      fetchMock.mockRejectedValue(new TypeError('fetch failed to connect'));

      const client = new NotionClient(config);

      await expect(client.listDatabases()).rejects.toMatchObject({
        code: 'NETWORK_ERROR',
      });
    });

    it('should handle JSON parse errors gracefully', async () => {
      fetchMock.mockResolvedValue({
        ok: false,
        status: 500,
        statusText: 'Internal Server Error',
        json: () => Promise.reject(new Error('Invalid JSON')),
      });

      const client = new NotionClient(config);

      await expect(client.listDatabases()).rejects.toThrow(IntegrationError);
    });
  });
});

describe('sendToNotion', () => {
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as typeof fetch;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should throw when integration is disabled', async () => {
    const config: NotionIntegration = {
      enabled: false,
      apiKey: 'secret_key',
    };

    await expect(sendToNotion(config, 'Title', 'Content')).rejects.toMatchObject({
      code: 'DISABLED',
      integration: 'notion',
    });
  });

  it('should throw when API key is not configured', async () => {
    const config: NotionIntegration = {
      enabled: true,
      apiKey: '',
    };

    await expect(sendToNotion(config, 'Title', 'Content')).rejects.toMatchObject({
      code: 'NO_API_KEY',
      integration: 'notion',
    });
  });

  it('should create page in default database', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          id: 'page-123',
          url: 'https://notion.so/page-123',
        }),
    });

    const config: NotionIntegration = {
      enabled: true,
      apiKey: 'secret_key',
      defaultDatabaseId: 'db-123',
    };

    const result = await sendToNotion(config, 'Test', 'Content');

    expect(result).toEqual({
      id: 'page-123',
      title: 'Test',
      url: 'https://notion.so/page-123',
    });
  });

  it('should find database when no default is set', async () => {
    // First call - search for databases
    // Second call - create page
    fetchMock
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            results: [{ id: 'found-db', title: [{ plain_text: 'Found DB' }] }],
          }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: () =>
          Promise.resolve({
            id: 'page-123',
            url: 'https://notion.so/page-123',
          }),
      });

    const config: NotionIntegration = {
      enabled: true,
      apiKey: 'secret_key',
    };

    const result = await sendToNotion(config, 'Test', 'Content');

    expect(result.id).toBe('page-123');
  });

  it('should throw when no databases found', async () => {
    fetchMock.mockResolvedValue({
      ok: true,
      json: () =>
        Promise.resolve({
          results: [],
        }),
    });

    const config: NotionIntegration = {
      enabled: true,
      apiKey: 'secret_key',
    };

    await expect(sendToNotion(config, 'Test', 'Content')).rejects.toMatchObject({
      code: 'INVALID_CONFIG',
    });
  });

  it('should rethrow IntegrationError', async () => {
    fetchMock.mockResolvedValue({
      ok: false,
      status: 401,
      statusText: 'Unauthorized',
      json: () => Promise.resolve({}),
    });

    const config: NotionIntegration = {
      enabled: true,
      apiKey: 'secret_key',
      defaultDatabaseId: 'db-123',
    };

    await expect(sendToNotion(config, 'Test', 'Content')).rejects.toThrow(IntegrationError);
  });

  it('should wrap generic errors in IntegrationError', async () => {
    fetchMock.mockRejectedValue(new Error('Unexpected error'));

    const config: NotionIntegration = {
      enabled: true,
      apiKey: 'secret_key',
      defaultDatabaseId: 'db-123',
    };

    await expect(sendToNotion(config, 'Test', 'Content')).rejects.toMatchObject({
      code: 'API_ERROR',
      integration: 'notion',
    });
  });
});
