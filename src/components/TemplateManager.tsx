'use client';

import { useState } from 'react';
import {
  X,
  Plus,
  Edit2,
  Trash2,
  Copy,
  Layers,
  Briefcase,
  Share2,
  User,
  Sparkles,
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import type { Template, TemplateCategory } from '@/types';
import { BUILT_IN_TEMPLATES } from '@/lib/templates';
import { TemplateEditor } from './TemplateEditor';
import * as Icons from 'lucide-react';

interface TemplateManagerProps {
  isOpen: boolean;
  onClose: () => void;
  templates: Template[];
  onSave: (templates: Template[]) => void;
}

const CATEGORY_CONFIG: Record<TemplateCategory, { icon: typeof Briefcase; label: string }> = {
  work: { icon: Briefcase, label: 'Work' },
  social: { icon: Share2, label: 'Social' },
  personal: { icon: User, label: 'Personal' },
  custom: { icon: Sparkles, label: 'Custom' },
};

export function TemplateManager({
  isOpen,
  onClose,
  templates,
  onSave,
}: TemplateManagerProps) {
  const [localTemplates, setLocalTemplates] = useState(templates);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [isCreating, setIsCreating] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState<TemplateCategory | 'all'>(
    'all'
  );

  const allTemplates = [...BUILT_IN_TEMPLATES, ...localTemplates];
  const customTemplates = localTemplates.filter((t) => !t.isBuiltIn);

  const filteredTemplates =
    selectedCategory === 'all'
      ? allTemplates
      : allTemplates.filter((t) => t.category === selectedCategory);

  const getIconComponent = (iconName: string) => {
    const IconComponent = (Icons as unknown as Record<string, React.ElementType>)[iconName];
    return IconComponent || Icons.FileText;
  };

  const handleCreateTemplate = () => {
    const newTemplate: Template = {
      id: `custom-${Date.now()}`,
      name: 'New Template',
      description: 'Describe what this template does',
      prompt: 'Transform the following content:\n\n{{content}}',
      icon: 'FileText',
      category: 'custom',
      createdAt: Date.now(),
      isBuiltIn: false,
    };
    setEditingTemplate(newTemplate);
    setIsCreating(true);
  };

  const handleSaveTemplate = (template: Template) => {
    let newTemplates: Template[];

    if (isCreating) {
      newTemplates = [...localTemplates, template];
    } else {
      newTemplates = localTemplates.map((t) =>
        t.id === template.id ? template : t
      );
    }

    setLocalTemplates(newTemplates);
    setEditingTemplate(null);
    setIsCreating(false);
    toast.success(isCreating ? 'Template created' : 'Template updated');
  };

  const handleDeleteTemplate = (id: string) => {
    const newTemplates = localTemplates.filter((t) => t.id !== id);
    setLocalTemplates(newTemplates);
    toast.success('Template deleted');
  };

  const handleDuplicateTemplate = (template: Template) => {
    const duplicated: Template = {
      ...template,
      id: `custom-${Date.now()}`,
      name: `${template.name} (Copy)`,
      isBuiltIn: false,
      createdAt: Date.now(),
    };
    setLocalTemplates([...localTemplates, duplicated]);
    toast.success('Template duplicated');
  };

  const handleSaveAll = () => {
    onSave(localTemplates);
    onClose();
    toast.success('Templates saved');
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/50 z-40"
          />

          {/* Dialog */}
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="fixed inset-4 bg-dark-800 rounded-2xl border border-dark-600 shadow-2xl z-50 overflow-hidden flex flex-col"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-dark-700">
              <div className="flex items-center gap-2">
                <Layers size={18} className="text-accent-400" />
                <h2 className="text-lg font-semibold text-dark-100">
                  Template Manager
                </h2>
              </div>
              <button
                onClick={onClose}
                className="p-1.5 rounded-md hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 flex overflow-hidden">
              {/* Sidebar - Categories */}
              <div className="w-48 border-r border-dark-700 p-2 space-y-1">
                <button
                  onClick={() => setSelectedCategory('all')}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                    selectedCategory === 'all'
                      ? 'bg-accent-500/10 text-accent-400'
                      : 'text-dark-300 hover:bg-dark-700'
                  }`}
                >
                  <Layers size={16} />
                  All Templates
                </button>
                {Object.entries(CATEGORY_CONFIG).map(([category, config]) => {
                  const CategoryIcon = config.icon;
                  return (
                    <button
                      key={category}
                      onClick={() => setSelectedCategory(category as TemplateCategory)}
                      className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                        selectedCategory === category
                          ? 'bg-accent-500/10 text-accent-400'
                          : 'text-dark-300 hover:bg-dark-700'
                      }`}
                    >
                      <CategoryIcon size={16} />
                      {config.label}
                    </button>
                  );
                })}
              </div>

              {/* Template List */}
              <div className="flex-1 overflow-y-auto p-4">
                <div className="flex items-center justify-between mb-4">
                  <p className="text-sm text-dark-400">
                    {filteredTemplates.length} templates
                    {customTemplates.length > 0 &&
                      ` (${customTemplates.length} custom)`}
                  </p>
                  <button
                    onClick={handleCreateTemplate}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-accent-500 hover:bg-accent-600 rounded-lg text-sm text-white font-medium transition-colors"
                  >
                    <Plus size={14} />
                    New Template
                  </button>
                </div>

                <div className="grid gap-3">
                  {filteredTemplates.map((template) => {
                    const TemplateIcon = getIconComponent(template.icon);
                    const categoryConfig = CATEGORY_CONFIG[template.category];
                    const CategoryIcon = categoryConfig.icon;

                    return (
                      <div
                        key={template.id}
                        className={`p-3 rounded-lg border transition-colors ${
                          template.isBuiltIn
                            ? 'bg-dark-900/50 border-dark-700'
                            : 'bg-dark-800 border-dark-600 hover:border-dark-500'
                        }`}
                      >
                        <div className="flex items-start gap-3">
                          <div className="p-2 bg-dark-700 rounded-lg">
                            <TemplateIcon size={20} className="text-dark-300" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium text-dark-100">
                                {template.name}
                              </h3>
                              <span className="flex items-center gap-1 text-xs text-dark-500">
                                <CategoryIcon size={10} />
                                {categoryConfig.label}
                              </span>
                              {template.isBuiltIn && (
                                <span className="px-1.5 py-0.5 text-xs bg-dark-700 text-dark-400 rounded">
                                  Built-in
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-dark-400 line-clamp-2">
                              {template.description}
                            </p>
                          </div>
                          <div className="flex items-center gap-1">
                            <button
                              onClick={() => handleDuplicateTemplate(template)}
                              className="p-1.5 rounded hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                              title="Duplicate"
                            >
                              <Copy size={14} />
                            </button>
                            {!template.isBuiltIn && (
                              <>
                                <button
                                  onClick={() => {
                                    setEditingTemplate(template);
                                    setIsCreating(false);
                                  }}
                                  className="p-1.5 rounded hover:bg-dark-700 text-dark-400 hover:text-dark-200 transition-colors"
                                  title="Edit"
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  onClick={() => handleDeleteTemplate(template.id)}
                                  className="p-1.5 rounded hover:bg-dark-700 text-dark-400 hover:text-red-400 transition-colors"
                                  title="Delete"
                                >
                                  <Trash2 size={14} />
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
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
                onClick={handleSaveAll}
                className="px-4 py-2 bg-accent-500 hover:bg-accent-600 rounded-lg text-sm text-white font-medium transition-colors"
              >
                Save Changes
              </button>
            </div>
          </motion.div>

          {/* Template Editor */}
          {editingTemplate && (
            <TemplateEditor
              template={editingTemplate}
              onSave={handleSaveTemplate}
              onClose={() => {
                setEditingTemplate(null);
                setIsCreating(false);
              }}
            />
          )}
        </>
      )}
    </AnimatePresence>
  );
}
