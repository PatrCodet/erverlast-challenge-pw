'use client';

import { useState, useRef, useEffect } from 'react';
import {
  ChevronDown,
  Layers,
  Briefcase,
  Share2,
  User,
  Sparkles,
  Search,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Template, TemplateCategory } from '@/types';
import { BUILT_IN_TEMPLATES } from '@/lib/templates';
import * as Icons from 'lucide-react';

interface TemplateSelectorProps {
  selectedTemplateId?: string;
  customTemplates: Template[];
  onSelect: (template: Template | null) => void;
  disabled?: boolean;
}

const CATEGORY_CONFIG: Record<TemplateCategory, { icon: typeof Briefcase; label: string }> = {
  work: { icon: Briefcase, label: 'Work' },
  social: { icon: Share2, label: 'Social' },
  personal: { icon: User, label: 'Personal' },
  custom: { icon: Sparkles, label: 'Custom' },
};

export function TemplateSelector({
  selectedTemplateId,
  customTemplates,
  onSelect,
  disabled,
}: TemplateSelectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  const allTemplates = [...BUILT_IN_TEMPLATES, ...customTemplates];
  const selectedTemplate = allTemplates.find((t) => t.id === selectedTemplateId);

  // Filter templates based on search
  const filteredTemplates = allTemplates.filter(
    (t) =>
      t.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      t.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Group by category
  const groupedTemplates = filteredTemplates.reduce(
    (acc, template) => {
      const category = template.category;
      if (!acc[category]) {
        acc[category] = [];
      }
      acc[category].push(template);
      return acc;
    },
    {} as Record<TemplateCategory, Template[]>
  );

  // Close on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Focus search when opened
  useEffect(() => {
    if (isOpen && searchRef.current) {
      searchRef.current.focus();
    }
  }, [isOpen]);

  const getIconComponent = (iconName: string) => {
    const IconComponent = (Icons as unknown as Record<string, React.ElementType>)[iconName];
    return IconComponent || Icons.FileText;
  };

  const handleSelect = (template: Template | null) => {
    onSelect(template);
    setIsOpen(false);
    setSearchQuery('');
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        disabled={disabled}
        className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm transition-all ${
          selectedTemplate
            ? 'bg-accent-500/10 border-accent-500/50 text-accent-400'
            : 'bg-dark-800 border-dark-600 text-dark-300 hover:border-dark-500'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}`}
      >
        <Layers size={16} />
        <span className="max-w-24 truncate">
          {selectedTemplate?.name || 'Templates'}
        </span>
        <ChevronDown
          size={14}
          className={`transition-transform ${isOpen ? 'rotate-180' : ''}`}
        />
      </button>

      <AnimatePresence>
        {isOpen && !disabled && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="absolute top-full left-0 mt-2 w-72 bg-dark-800 border border-dark-600 rounded-lg shadow-xl z-50 overflow-hidden"
          >
            {/* Search */}
            <div className="p-2 border-b border-dark-700">
              <div className="relative">
                <Search
                  size={14}
                  className="absolute left-2.5 top-1/2 -translate-y-1/2 text-dark-500"
                />
                <input
                  ref={searchRef}
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search templates..."
                  className="w-full pl-8 pr-3 py-1.5 bg-dark-900 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500"
                />
              </div>
            </div>

            {/* Clear selection option */}
            {selectedTemplate && (
              <button
                onClick={() => handleSelect(null)}
                className="w-full px-3 py-2 text-left text-sm text-dark-400 hover:bg-dark-700 border-b border-dark-700"
              >
                Clear template selection
              </button>
            )}

            {/* Template list */}
            <div className="max-h-64 overflow-y-auto">
              {Object.entries(groupedTemplates).map(([category, templates]) => {
                const config = CATEGORY_CONFIG[category as TemplateCategory];
                const CategoryIcon = config.icon;

                return (
                  <div key={category}>
                    <div className="px-3 py-1.5 text-xs font-medium text-dark-500 bg-dark-900/50 flex items-center gap-1.5">
                      <CategoryIcon size={12} />
                      {config.label}
                    </div>
                    {templates.map((template) => {
                      const TemplateIcon = getIconComponent(template.icon);
                      const isSelected = template.id === selectedTemplateId;

                      return (
                        <button
                          key={template.id}
                          onClick={() => handleSelect(template)}
                          className={`w-full px-3 py-2 text-left hover:bg-dark-700 transition-colors ${
                            isSelected ? 'bg-accent-500/10' : ''
                          }`}
                        >
                          <div className="flex items-start gap-2">
                            <TemplateIcon
                              size={16}
                              className={`mt-0.5 ${
                                isSelected ? 'text-accent-400' : 'text-dark-400'
                              }`}
                            />
                            <div className="flex-1 min-w-0">
                              <p
                                className={`text-sm font-medium ${
                                  isSelected ? 'text-accent-400' : 'text-dark-200'
                                }`}
                              >
                                {template.name}
                              </p>
                              <p className="text-xs text-dark-500 line-clamp-1">
                                {template.description}
                              </p>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                );
              })}

              {filteredTemplates.length === 0 && (
                <div className="px-3 py-6 text-center text-sm text-dark-500">
                  No templates found
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
