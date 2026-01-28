import { describe, it, expect, beforeEach, vi } from 'vitest';
import { useClipboardStore } from '../clipboardStore';

describe('clipboardStore', () => {
  beforeEach(() => {
    // Reset store state
    useClipboardStore.setState({
      items: [],
      isOpen: false,
    });
    // Clear localStorage
    localStorage.clear();
    vi.clearAllMocks();
  });

  describe('addItem', () => {
    it('should add a new clipboard item', () => {
      useClipboardStore.getState().addItem('Test text', 'note');

      const items = useClipboardStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0]?.text).toBe('Test text');
      expect(items[0]?.mode).toBe('note');
      expect(items[0]?.pinned).toBe(false);
      expect(items[0]?.id).toMatch(/^clip-/);
      expect(items[0]?.timestamp).toBeDefined();
    });

    it('should add item with template id', () => {
      useClipboardStore.getState().addItem('Test', 'template', 'tpl-123');

      const items = useClipboardStore.getState().items;
      expect(items[0]?.templateId).toBe('tpl-123');
    });

    it('should prepend new items', () => {
      const { addItem } = useClipboardStore.getState();

      addItem('First', 'note');
      addItem('Second', 'email');

      const items = useClipboardStore.getState().items;
      expect(items[0]?.text).toBe('Second');
      expect(items[1]?.text).toBe('First');
    });

    it('should move duplicate text to top and update timestamp', async () => {
      const { addItem } = useClipboardStore.getState();

      addItem('Same text', 'note');

      // Wait a bit to ensure different timestamp
      await new Promise((r) => setTimeout(r, 10));

      addItem('Different', 'email');
      addItem('Same text', 'email');

      const items = useClipboardStore.getState().items;
      expect(items).toHaveLength(2);
      expect(items[0]?.text).toBe('Same text');
      expect(items[0]?.mode).toBe('email'); // Mode should be updated
    });

    it('should limit to MAX_ITEMS (50)', () => {
      const { addItem } = useClipboardStore.getState();

      // Add 55 items
      for (let i = 0; i < 55; i++) {
        addItem(`Item ${i}`, 'note');
      }

      const items = useClipboardStore.getState().items;
      expect(items.length).toBeLessThanOrEqual(50);
    });

    it('should keep pinned items when trimming', () => {
      const { addItem, togglePin } = useClipboardStore.getState();

      // Add and pin an item
      addItem('Pinned item', 'note');
      const pinnedId = useClipboardStore.getState().items[0]?.id;
      if (pinnedId) togglePin(pinnedId);

      // Add many more items
      for (let i = 0; i < 55; i++) {
        addItem(`Item ${i}`, 'note');
      }

      const items = useClipboardStore.getState().items;
      const pinnedItem = items.find((item) => item.id === pinnedId);
      expect(pinnedItem).toBeDefined();
      expect(pinnedItem?.pinned).toBe(true);
    });

    it('should persist to localStorage', () => {
      useClipboardStore.getState().addItem('Test', 'note');

      expect(localStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('removeItem', () => {
    it('should remove item by id', () => {
      useClipboardStore.getState().addItem('Test', 'note');
      const id = useClipboardStore.getState().items[0]?.id;

      if (id) useClipboardStore.getState().removeItem(id);

      expect(useClipboardStore.getState().items).toHaveLength(0);
    });

    it('should only remove matching item', () => {
      const { addItem, removeItem } = useClipboardStore.getState();

      addItem('First', 'note');
      addItem('Second', 'email');

      const firstId = useClipboardStore.getState().items.find((i) => i.text === 'First')?.id;
      if (firstId) removeItem(firstId);

      const items = useClipboardStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0]?.text).toBe('Second');
    });

    it('should persist to localStorage', () => {
      useClipboardStore.getState().addItem('Test', 'note');
      const id = useClipboardStore.getState().items[0]?.id;

      vi.clearAllMocks();
      if (id) useClipboardStore.getState().removeItem(id);

      expect(localStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('togglePin', () => {
    it('should toggle pinned state', () => {
      useClipboardStore.getState().addItem('Test', 'note');
      const id = useClipboardStore.getState().items[0]?.id;

      expect(useClipboardStore.getState().items[0]?.pinned).toBe(false);

      if (id) useClipboardStore.getState().togglePin(id);
      expect(useClipboardStore.getState().items[0]?.pinned).toBe(true);

      if (id) useClipboardStore.getState().togglePin(id);
      expect(useClipboardStore.getState().items[0]?.pinned).toBe(false);
    });

    it('should persist to localStorage', () => {
      useClipboardStore.getState().addItem('Test', 'note');
      const id = useClipboardStore.getState().items[0]?.id;

      vi.clearAllMocks();
      if (id) useClipboardStore.getState().togglePin(id);

      expect(localStorage.setItem).toHaveBeenCalled();
    });
  });

  describe('clearAll', () => {
    it('should remove all items', () => {
      const { addItem, clearAll } = useClipboardStore.getState();

      addItem('First', 'note');
      addItem('Second', 'email');

      clearAll();

      expect(useClipboardStore.getState().items).toHaveLength(0);
    });

    it('should persist empty array to localStorage', () => {
      useClipboardStore.getState().addItem('Test', 'note');

      vi.clearAllMocks();
      useClipboardStore.getState().clearAll();

      expect(localStorage.setItem).toHaveBeenCalledWith(
        'vol-clipboard-history',
        '[]'
      );
    });
  });

  describe('clearUnpinned', () => {
    it('should remove only unpinned items', () => {
      const { addItem, togglePin, clearUnpinned } = useClipboardStore.getState();

      addItem('Unpinned 1', 'note');
      addItem('Pinned', 'note');
      addItem('Unpinned 2', 'email');

      const pinnedId = useClipboardStore.getState().items.find((i) => i.text === 'Pinned')?.id;
      if (pinnedId) togglePin(pinnedId);

      clearUnpinned();

      const items = useClipboardStore.getState().items;
      expect(items).toHaveLength(1);
      expect(items[0]?.text).toBe('Pinned');
      expect(items[0]?.pinned).toBe(true);
    });

    it('should clear all if none pinned', () => {
      const { addItem, clearUnpinned } = useClipboardStore.getState();

      addItem('First', 'note');
      addItem('Second', 'email');

      clearUnpinned();

      expect(useClipboardStore.getState().items).toHaveLength(0);
    });
  });

  describe('setIsOpen', () => {
    it('should set isOpen state', () => {
      expect(useClipboardStore.getState().isOpen).toBe(false);

      useClipboardStore.getState().setIsOpen(true);
      expect(useClipboardStore.getState().isOpen).toBe(true);

      useClipboardStore.getState().setIsOpen(false);
      expect(useClipboardStore.getState().isOpen).toBe(false);
    });
  });

  describe('loadFromStorage', () => {
    it('should load items from localStorage', () => {
      const mockItems = [
        { id: 'clip-1', text: 'Text 1', mode: 'note', timestamp: Date.now(), pinned: false },
        { id: 'clip-2', text: 'Text 2', mode: 'email', timestamp: Date.now(), pinned: true },
      ];

      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(
        JSON.stringify(mockItems)
      );

      useClipboardStore.getState().loadFromStorage();

      const items = useClipboardStore.getState().items;
      expect(items).toHaveLength(2);
      expect(items[0]?.text).toBe('Text 1');
      expect(items[1]?.pinned).toBe(true);
    });

    it('should return empty array if nothing stored', () => {
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue(null);

      useClipboardStore.getState().loadFromStorage();

      expect(useClipboardStore.getState().items).toEqual([]);
    });

    it('should handle invalid JSON gracefully', () => {
      const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
      (localStorage.getItem as ReturnType<typeof vi.fn>).mockReturnValue('invalid json');

      useClipboardStore.getState().loadFromStorage();

      expect(useClipboardStore.getState().items).toEqual([]);
      consoleErrorSpy.mockRestore();
    });
  });

  describe('getItemByIndex', () => {
    it('should return item at specified index', () => {
      const { addItem } = useClipboardStore.getState();

      addItem('First', 'note');
      addItem('Second', 'email');
      addItem('Third', 'tasks');

      // Items are sorted by timestamp descending
      const item = useClipboardStore.getState().getItemByIndex(0);
      expect(item?.text).toBe('Third');

      const secondItem = useClipboardStore.getState().getItemByIndex(1);
      expect(secondItem?.text).toBe('Second');
    });

    it('should return pinned items first', () => {
      const { addItem, togglePin } = useClipboardStore.getState();

      addItem('Unpinned', 'note');
      addItem('Will be pinned', 'email');
      addItem('Latest unpinned', 'tasks');

      const pinnedId = useClipboardStore.getState().items.find((i) => i.text === 'Will be pinned')?.id;
      if (pinnedId) togglePin(pinnedId);

      const firstItem = useClipboardStore.getState().getItemByIndex(0);
      expect(firstItem?.text).toBe('Will be pinned');
      expect(firstItem?.pinned).toBe(true);
    });

    it('should return undefined for out of bounds index', () => {
      useClipboardStore.getState().addItem('Test', 'note');

      const item = useClipboardStore.getState().getItemByIndex(5);
      expect(item).toBeUndefined();
    });

    it('should sort by timestamp within pinned/unpinned groups', () => {
      // Set up items with specific timestamps
      useClipboardStore.setState({
        items: [
          { id: 'clip-1', text: 'Old unpinned', mode: 'note', timestamp: 1000, pinned: false },
          { id: 'clip-2', text: 'New unpinned', mode: 'note', timestamp: 3000, pinned: false },
          { id: 'clip-3', text: 'Old pinned', mode: 'note', timestamp: 2000, pinned: true },
          { id: 'clip-4', text: 'New pinned', mode: 'note', timestamp: 4000, pinned: true },
        ],
      });

      // Pinned items first, sorted by timestamp descending
      expect(useClipboardStore.getState().getItemByIndex(0)?.text).toBe('New pinned');
      expect(useClipboardStore.getState().getItemByIndex(1)?.text).toBe('Old pinned');
      // Then unpinned, sorted by timestamp descending
      expect(useClipboardStore.getState().getItemByIndex(2)?.text).toBe('New unpinned');
      expect(useClipboardStore.getState().getItemByIndex(3)?.text).toBe('Old unpinned');
    });
  });

  describe('deduplication behavior', () => {
    it('should not create duplicate entries for same text', () => {
      const { addItem } = useClipboardStore.getState();

      addItem('Same text', 'note');
      addItem('Same text', 'email');
      addItem('Same text', 'tasks');

      expect(useClipboardStore.getState().items).toHaveLength(1);
    });

    it('should use latest mode when text is duplicated', () => {
      const { addItem } = useClipboardStore.getState();

      addItem('Same text', 'note');
      addItem('Same text', 'email');

      const items = useClipboardStore.getState().items;
      expect(items[0]?.mode).toBe('email');
    });
  });
});
