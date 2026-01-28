'use client';

import { useState } from 'react';
import { X, Save, Info, Wand2 } from 'lucide-react';
import { motion } from 'framer-motion';
import type { Template, TemplateCategory } from '@/types';
import { TEMPLATE_VARIABLES } from '@/lib/templates';
import * as Icons from 'lucide-react';

interface TemplateEditorProps {
  template: Template;
  onSave: (template: Template) => void;
  onClose: () => void;
}

const AVAILABLE_ICONS = [
  'FileText',
  'Mail',
  'MessageSquare',
  'Users',
  'Bug',
  'Code',
  'Star',
  'Heart',
  'Briefcase',
  'Book',
  'Bookmark',
  'Calendar',
  'Camera',
  'Coffee',
  'Database',
  'Edit',
  'File',
  'Folder',
  'Gift',
  'Globe',
  'Home',
  'Image',
  'Link',
  'List',
  'Lock',
  'Map',
  'Music',
  'Package',
  'PenTool',
  'Phone',
  'Printer',
  'Search',
  'Settings',
  'Share2',
  'Shield',
  'ShoppingCart',
  'Tag',
  'Target',
  'Terminal',
  'ThumbsUp',
  'Trash',
  'TrendingUp',
  'Truck',
  'Video',
  'Zap',
];

const CATEGORIES: { id: TemplateCategory; label: string }[] = [
  { id: 'work', label: 'Work' },
  { id: 'social', label: 'Social' },
  { id: 'personal', label: 'Personal' },
  { id: 'custom', label: 'Custom' },
];

export function TemplateEditor({ template, onSave, onClose }: TemplateEditorProps) {
  const [localTemplate, setLocalTemplate] = useState<Template>({ ...template });
  const [showIconPicker, setShowIconPicker] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const updateField = <K extends keyof Template>(key: K, value: Template[K]) => {
    setLocalTemplate((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const insertVariable = (variable: string) => {
    const textarea = document.getElementById('prompt-textarea') as HTMLTextAreaElement;
    if (textarea) {
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const text = localTemplate.prompt;
      const newText = text.substring(0, start) + `{{${variable}}}` + text.substring(end);
      updateField('prompt', newText);

      // Restore cursor position after variable
      setTimeout(() => {
        textarea.focus();
        textarea.selectionStart = start + variable.length + 4;
        textarea.selectionEnd = start + variable.length + 4;
      }, 0);
    }
  };

  const validate = (): boolean => {
    const newErrors: Record<string, string> = {};

    if (!localTemplate.name.trim()) {
      newErrors.name = 'Name is required';
    }
    if (!localTemplate.description.trim()) {
      newErrors.description = 'Description is required';
    }
    if (!localTemplate.prompt.trim()) {
      newErrors.prompt = 'Prompt is required';
    }
    if (!localTemplate.prompt.includes('{{content}}')) {
      newErrors.prompt = 'Prompt must include {{content}} variable';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = () => {
    if (validate()) {
      onSave(localTemplate);
    }
  };

  const getIconComponent = (iconName: string) => {
    const IconComponent = (Icons as unknown as Record<string, React.ElementType>)[iconName];
    return IconComponent || Icons.FileText;
  };

  const SelectedIcon = getIconComponent(localTemplate.icon);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/70 z-[60] flex items-center justify-center p-4"
    >
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        className="w-full max-w-2xl bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
          <h2 className="text-lg font-semibold text-dark-100">
            {template.id.startsWith('custom-') && !template.name
              ? 'New Template'
              : 'Edit Template'}
          </h2>
          <button
            onClick={onClose}
            className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {/* Name & Icon */}
          <div className="flex gap-3">
            {/* Icon Picker */}
            <div className="relative">
              <button
                onClick={() => setShowIconPicker(!showIconPicker)}
                className="w-12 h-12 flex items-center justify-center bg-dark-700 border border-dark-600 rounded-lg hover:border-dark-500 transition-colors"
              >
                <SelectedIcon size={24} className="text-dark-300" />
              </button>

              {showIconPicker && (
                <div className="absolute top-full left-0 mt-2 w-64 p-2 bg-dark-900 border border-dark-600 rounded-lg shadow-xl z-10 grid grid-cols-8 gap-1 max-h-48 overflow-y-auto">
                  {AVAILABLE_ICONS.map((iconName) => {
                    const Icon = getIconComponent(iconName);
                    return (
                      <button
                        key={iconName}
                        onClick={() => {
                          updateField('icon', iconName);
                          setShowIconPicker(false);
                        }}
                        className={`p-1.5 rounded hover:bg-dark-700 ${
                          localTemplate.icon === iconName
                            ? 'bg-accent-500/20 text-accent-400'
                            : 'text-dark-400'
                        }`}
                      >
                        <Icon size={16} />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Name Input */}
            <div className="flex-1">
              <input
                type="text"
                value={localTemplate.name}
                onChange={(e) => updateField('name', e.target.value)}
                placeholder="Template Name"
                className={`w-full px-3 py-2 bg-dark-900 border rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 ${
                  errors.name ? 'border-red-500' : 'border-dark-600'
                }`}
              />
              {errors.name && (
                <p className="text-xs text-red-400 mt-1">{errors.name}</p>
              )}
            </div>
          </div>

          {/* Description */}
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">
              Description
            </label>
            <input
              type="text"
              value={localTemplate.description}
              onChange={(e) => updateField('description', e.target.value)}
              placeholder="Brief description of what this template does"
              className={`w-full px-3 py-2 bg-dark-900 border rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 ${
                errors.description ? 'border-red-500' : 'border-dark-600'
              }`}
            />
            {errors.description && (
              <p className="text-xs text-red-400 mt-1">{errors.description}</p>
            )}
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">
              Category
            </label>
            <div className="flex gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => updateField('category', cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    localTemplate.category === cat.id
                      ? 'bg-accent-500/20 border border-accent-500 text-accent-400'
                      : 'bg-dark-900 border border-dark-600 text-dark-300 hover:border-dark-500'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Prompt */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-sm font-medium text-dark-300">
                Prompt Template
              </label>
              <div className="flex items-center gap-1 text-xs text-dark-500">
                <Info size={12} />
                Use {'{{content}}'} for the transcribed text
              </div>
            </div>
            <textarea
              id="prompt-textarea"
              value={localTemplate.prompt}
              onChange={(e) => updateField('prompt', e.target.value)}
              placeholder="Enter your prompt template..."
              rows={8}
              className={`w-full px-3 py-2 bg-dark-900 border rounded-lg text-dark-100 placeholder-dark-500 focus:outline-none focus:border-accent-500 font-mono text-sm resize-none ${
                errors.prompt ? 'border-red-500' : 'border-dark-600'
              }`}
            />
            {errors.prompt && (
              <p className="text-xs text-red-400 mt-1">{errors.prompt}</p>
            )}
          </div>

          {/* Variables */}
          <div>
            <label className="block text-sm font-medium text-dark-300 mb-1.5">
              Available Variables
            </label>
            <div className="flex flex-wrap gap-1.5">
              {TEMPLATE_VARIABLES.map((variable) => (
                <button
                  key={variable.name}
                  onClick={() => insertVariable(variable.name)}
                  className="group flex items-center gap-1 px-2 py-1 bg-dark-900 border border-dark-600 rounded text-xs text-dark-300 hover:border-accent-500 hover:text-accent-400 transition-colors"
                  title={variable.description}
                >
                  <Wand2 size={10} className="opacity-50 group-hover:opacity-100" />
                  {`{{${variable.name}}}`}
                </button>
              ))}
              <button
                onClick={() => insertVariable('content')}
                className="group flex items-center gap-1 px-2 py-1 bg-accent-500/10 border border-accent-500/50 rounded text-xs text-accent-400 hover:bg-accent-500/20 transition-colors"
                title="The transcribed content"
              >
                <Wand2 size={10} />
                {'{{content}}'} (required)
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-4 py-3 border-t border-dark-700">
          <button
            onClick={onClose}
            className="px-4 py-2 text-sm text-dark-300 hover:text-dark-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            className="flex items-center gap-2 px-4 py-2 bg-accent-500 hover:bg-accent-600 rounded-lg text-sm text-white font-medium transition-colors"
          >
            <Save size={14} />
            Save Template
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
