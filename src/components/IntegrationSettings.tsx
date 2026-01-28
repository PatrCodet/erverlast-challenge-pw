'use client';

import { useState } from 'react';
import {
  FileText,
  BookOpen,
  MessageSquare,
  Users,
  Calendar,
  Check,
  X,
  Loader2,
  FolderOpen,
  ExternalLink,
  ChevronDown,
  ChevronUp,
  Shield,
} from 'lucide-react';
import { toast } from 'sonner';
import type { IntegrationSettings as IntegrationSettingsType, GoogleOAuthConfig } from '@/types';
import { NotionClient } from '@/lib/integrations/notion';
import { validateVaultPath } from '@/lib/integrations/obsidian';
import { testSlackConnection, validateSlackWebhook } from '@/lib/integrations/slack';
import { testTeamsConnection, validateTeamsWebhook } from '@/lib/integrations/teams';
import { getAuthUrl, exchangeCodeForTokens, isGoogleConnected } from '@/lib/googleAuth';

interface IntegrationSettingsProps {
  integrations: IntegrationSettingsType;
  onChange: (integrations: IntegrationSettingsType) => void;
  googleOAuth: GoogleOAuthConfig;
  onGoogleOAuthChange: (config: GoogleOAuthConfig) => void;
}

type TestStatus = 'idle' | 'testing' | 'success' | 'error';

export function IntegrationSettings({
  integrations,
  onChange,
  googleOAuth,
  onGoogleOAuthChange,
}: IntegrationSettingsProps) {
  const [testStatus, setTestStatus] = useState<Record<string, TestStatus>>({});
  const [authCode, setAuthCode] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [showSetupGuide, setShowSetupGuide] = useState(false);

  const updateNotion = (
    updates: Partial<IntegrationSettingsType['notion']>
  ) => {
    onChange({
      ...integrations,
      notion: { ...integrations.notion, ...updates },
    });
  };

  const updateObsidian = (
    updates: Partial<IntegrationSettingsType['obsidian']>
  ) => {
    onChange({
      ...integrations,
      obsidian: { ...integrations.obsidian, ...updates },
    });
  };

  const updateSlack = (
    updates: Partial<IntegrationSettingsType['slack']>
  ) => {
    onChange({
      ...integrations,
      slack: { ...integrations.slack, ...updates },
    });
  };

  const updateTeams = (
    updates: Partial<IntegrationSettingsType['teams']>
  ) => {
    onChange({
      ...integrations,
      teams: { ...integrations.teams, ...updates },
    });
  };

  const updateCalendar = (
    updates: Partial<IntegrationSettingsType['calendar']>
  ) => {
    onChange({
      ...integrations,
      calendar: { ...integrations.calendar, ...updates },
    });
  };

  const testConnection = async (integration: string) => {
    setTestStatus((prev) => ({ ...prev, [integration]: 'testing' }));

    try {
      let success = false;

      switch (integration) {
        case 'notion':
          if (integrations.notion.apiKey) {
            const client = new NotionClient(integrations.notion);
            success = await client.validateConnection();
          }
          break;

        case 'obsidian':
          if (integrations.obsidian.vaultPath) {
            success = await validateVaultPath(integrations.obsidian.vaultPath);
          }
          break;

        case 'slack':
          if (integrations.slack.webhookUrl) {
            success = await testSlackConnection(integrations.slack);
          }
          break;

        case 'teams':
          if (integrations.teams.webhookUrl) {
            success = await testTeamsConnection(integrations.teams);
          }
          break;
      }

      setTestStatus((prev) => ({
        ...prev,
        [integration]: success ? 'success' : 'error',
      }));

      if (success) {
        toast.success(`${integration} connection successful`);
      } else {
        toast.error(`${integration} connection failed`);
      }
    } catch {
      setTestStatus((prev) => ({ ...prev, [integration]: 'error' }));
      toast.error(`Failed to test ${integration}`);
    }
  };

  const selectFolder = async () => {
    try {
      const { open } = await import('@tauri-apps/plugin-dialog');
      const selected = await open({
        directory: true,
        multiple: false,
        title: 'Select Obsidian Vault',
      });

      if (selected) {
        updateObsidian({ vaultPath: selected as string });
      }
    } catch {
      toast.error('Failed to select folder');
    }
  };

  const renderTestButton = (integration: string) => {
    const status = testStatus[integration] || 'idle';

    return (
      <button
        onClick={() => testConnection(integration)}
        disabled={status === 'testing'}
        className="flex items-center gap-1 px-2 py-1 text-xs bg-dark-700 hover:bg-dark-600 rounded transition-colors disabled:opacity-50"
      >
        {status === 'testing' ? (
          <Loader2 size={12} className="animate-spin" />
        ) : status === 'success' ? (
          <Check size={12} className="text-green-400" />
        ) : status === 'error' ? (
          <X size={12} className="text-red-400" />
        ) : null}
        Test
      </button>
    );
  };

  return (
    <div className="space-y-6">
      {/* Notion */}
      <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <FileText size={18} className="text-dark-400" />
            <h3 className="font-medium text-dark-100">Notion</h3>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.notion.enabled}
              onChange={(e) => updateNotion({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
          </label>
        </div>

        {integrations.notion.enabled && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Integration Token
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={integrations.notion.apiKey}
                  onChange={(e) => updateNotion({ apiKey: e.target.value })}
                  placeholder="secret_..."
                  className="flex-1 px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                />
                {renderTestButton('notion')}
              </div>
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Default Database ID (optional)
              </label>
              <input
                type="text"
                value={integrations.notion.defaultDatabaseId || ''}
                onChange={(e) =>
                  updateNotion({ defaultDatabaseId: e.target.value })
                }
                placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
              />
            </div>
            <a
              href="https://www.notion.so/my-integrations"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300"
            >
              <ExternalLink size={12} />
              Create Notion Integration
            </a>
          </div>
        )}
      </div>

      {/* Obsidian */}
      <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <BookOpen size={18} className="text-dark-400" />
            <h3 className="font-medium text-dark-100">Obsidian</h3>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.obsidian.enabled}
              onChange={(e) => updateObsidian({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
          </label>
        </div>

        {integrations.obsidian.enabled && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Vault Path
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={integrations.obsidian.vaultPath}
                  onChange={(e) =>
                    updateObsidian({ vaultPath: e.target.value })
                  }
                  placeholder="/path/to/vault"
                  className="flex-1 px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                />
                <button
                  onClick={selectFolder}
                  className="flex items-center gap-1 px-2 py-1 text-xs bg-dark-700 hover:bg-dark-600 rounded transition-colors"
                >
                  <FolderOpen size={12} />
                  Browse
                </button>
                {renderTestButton('obsidian')}
              </div>
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Default Folder (optional)
              </label>
              <input
                type="text"
                value={integrations.obsidian.defaultFolder || ''}
                onChange={(e) =>
                  updateObsidian({ defaultFolder: e.target.value })
                }
                placeholder="Notes/VisionOfLanguage"
                className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Slack */}
      <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <MessageSquare size={18} className="text-dark-400" />
            <h3 className="font-medium text-dark-100">Slack</h3>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.slack.enabled}
              onChange={(e) => updateSlack({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
          </label>
        </div>

        {integrations.slack.enabled && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Webhook URL
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={integrations.slack.webhookUrl}
                  onChange={(e) => updateSlack({ webhookUrl: e.target.value })}
                  placeholder="https://hooks.slack.com/services/..."
                  className="flex-1 px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                />
                {renderTestButton('slack')}
              </div>
              {integrations.slack.webhookUrl &&
                !validateSlackWebhook(integrations.slack.webhookUrl) && (
                  <p className="text-xs text-red-400 mt-1">
                    Invalid webhook URL format
                  </p>
                )}
            </div>
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Default Channel (optional)
              </label>
              <input
                type="text"
                value={integrations.slack.defaultChannel || ''}
                onChange={(e) =>
                  updateSlack({ defaultChannel: e.target.value })
                }
                placeholder="#general"
                className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
              />
            </div>
            <a
              href="https://api.slack.com/messaging/webhooks"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300"
            >
              <ExternalLink size={12} />
              Create Slack Webhook
            </a>
          </div>
        )}
      </div>

      {/* Teams */}
      <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <Users size={18} className="text-dark-400" />
            <h3 className="font-medium text-dark-100">Microsoft Teams</h3>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.teams.enabled}
              onChange={(e) => updateTeams({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
          </label>
        </div>

        {integrations.teams.enabled && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Webhook URL
              </label>
              <div className="flex gap-2">
                <input
                  type="password"
                  value={integrations.teams.webhookUrl}
                  onChange={(e) => updateTeams({ webhookUrl: e.target.value })}
                  placeholder="https://....webhook.office.com/webhookb2/..."
                  className="flex-1 px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                />
                {renderTestButton('teams')}
              </div>
              {integrations.teams.webhookUrl &&
                !validateTeamsWebhook(integrations.teams.webhookUrl) && (
                  <p className="text-xs text-red-400 mt-1">
                    Invalid webhook URL format
                  </p>
                )}
            </div>
            <a
              href="https://learn.microsoft.com/en-us/microsoftteams/platform/webhooks-and-connectors/how-to/add-incoming-webhook"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300"
            >
              <ExternalLink size={12} />
              Create Teams Webhook
            </a>
          </div>
        )}
      </div>

      {/* Calendar & Gmail */}
      <div className="bg-dark-900 rounded-lg p-4 border border-dark-700">
        <div className="flex items-center justify-between mb-3">
          <div>
            <div className="flex items-center gap-2">
              <Calendar size={18} className="text-dark-400" />
              <h3 className="font-medium text-dark-100">Google Calendar & Gmail</h3>
            </div>
            <p className="text-xs text-dark-500 mt-0.5 ml-6">Kalender-Events erstellen & E-Mails senden</p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={integrations.calendar.enabled}
              onChange={(e) => updateCalendar({ enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
          </label>
        </div>

        {integrations.calendar.enabled && (
          <div className="space-y-3">
            <div>
              <label className="block text-xs text-dark-400 mb-1">
                Calendar Provider
              </label>
              <select
                value={integrations.calendar.provider}
                onChange={(e) =>
                  updateCalendar({
                    provider: e.target.value as 'google' | 'outlook' | 'apple' | 'none',
                  })
                }
                className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100"
              >
                <option value="none">System Default (ICS)</option>
                <option value="google">Google Calendar</option>
                <option value="outlook">Outlook.com</option>
                <option value="apple">Apple Calendar (ICS)</option>
              </select>
            </div>

            {/* Google Calendar API Toggle */}
            <div className="flex items-center justify-between pt-2 border-t border-dark-700">
              <div className="flex items-center gap-2">
                <Shield size={14} className="text-dark-400" />
                <span className="text-xs text-dark-300">Google Calendar API nutzen</span>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={integrations.calendar.useGoogleApi || false}
                  onChange={(e) => updateCalendar({ useGoogleApi: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-9 h-5 bg-dark-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-dark-400 after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-accent-500 peer-checked:after:bg-white"></div>
              </label>
            </div>

            {integrations.calendar.useGoogleApi && (
              <div className="space-y-3 pt-2">
                {/* Status Badge */}
                <div className="flex items-center gap-2">
                  <div className={`w-2 h-2 rounded-full ${isGoogleConnected(googleOAuth) ? 'bg-green-400' : 'bg-dark-500'}`} />
                  <span className={`text-xs ${isGoogleConnected(googleOAuth) ? 'text-green-400' : 'text-dark-500'}`}>
                    {isGoogleConnected(googleOAuth) ? 'Verbunden' : 'Nicht verbunden'}
                  </span>
                </div>

                {/* Setup Guide Toggle */}
                <button
                  onClick={() => setShowSetupGuide(!showSetupGuide)}
                  className="flex items-center gap-1 text-xs text-accent-400 hover:text-accent-300 transition-colors"
                >
                  {showSetupGuide ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  Setup-Anleitung
                </button>

                {showSetupGuide && (
                  <div className="bg-dark-800 rounded-lg p-3 text-xs text-dark-400 space-y-2">
                    <p className="font-medium text-dark-300">Google OAuth einrichten:</p>
                    <ol className="list-decimal list-inside space-y-1.5">
                      <li>Öffne <span className="text-accent-400">console.cloud.google.com</span> und erstelle ein neues Projekt</li>
                      <li>APIs & Services → Library → <strong className="text-dark-300">Google Calendar API</strong> + <strong className="text-dark-300">Gmail API</strong> aktivieren</li>
                      <li>APIs & Services → Credentials → Create Credentials → OAuth client ID</li>
                      <li>Application type: <strong className="text-dark-300">Desktop App</strong> → Create</li>
                      <li>Client-ID und Client-Secret unten einfügen</li>
                    </ol>
                  </div>
                )}

                {/* Client ID */}
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Client-ID</label>
                  <input
                    type="text"
                    value={googleOAuth.clientId}
                    onChange={(e) => onGoogleOAuthChange({ ...googleOAuth, clientId: e.target.value })}
                    placeholder="xxxx.apps.googleusercontent.com"
                    className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                  />
                </div>

                {/* Client Secret */}
                <div>
                  <label className="block text-xs text-dark-400 mb-1">Client-Secret</label>
                  <input
                    type="password"
                    value={googleOAuth.clientSecret}
                    onChange={(e) => onGoogleOAuthChange({ ...googleOAuth, clientSecret: e.target.value })}
                    placeholder="GOCSPX-..."
                    className="w-full px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                  />
                </div>

                {/* Connect / Auth Code */}
                {googleOAuth.clientId && googleOAuth.clientSecret && !isGoogleConnected(googleOAuth) && (
                  <div className="space-y-2">
                    <button
                      onClick={async () => {
                        const url = getAuthUrl(googleOAuth.clientId);
                        try {
                          const { open } = await import('@tauri-apps/plugin-shell');
                          await open(url);
                        } catch {
                          window.open(url, '_blank');
                        }
                        toast.info('Autorisiere im Browser und kopiere den Code hierher');
                      }}
                      className="w-full px-3 py-2 text-sm bg-accent-500 hover:bg-accent-600 text-white rounded-lg transition-colors"
                    >
                      Google-Konto verbinden
                    </button>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={authCode}
                        onChange={(e) => setAuthCode(e.target.value)}
                        placeholder="Auth-Code einfügen..."
                        className="flex-1 px-2 py-1.5 bg-dark-800 border border-dark-600 rounded text-sm text-dark-100 placeholder-dark-500"
                      />
                      <button
                        onClick={async () => {
                          if (!authCode.trim()) return;
                          setAuthLoading(true);
                          try {
                            const tokens = await exchangeCodeForTokens(
                              googleOAuth.clientId,
                              googleOAuth.clientSecret,
                              authCode.trim()
                            );
                            onGoogleOAuthChange({
                              ...googleOAuth,
                              accessToken: tokens.accessToken,
                              refreshToken: tokens.refreshToken,
                              tokenExpiry: Date.now() + tokens.expiresIn * 1000,
                            });
                            // Automatically enable Google API when connected
                            updateCalendar({ useGoogleApi: true });
                            setAuthCode('');
                            toast.success('Google-Konto erfolgreich verbunden!');
                          } catch (error) {
                            toast.error(error instanceof Error ? error.message : 'Autorisierung fehlgeschlagen');
                          } finally {
                            setAuthLoading(false);
                          }
                        }}
                        disabled={authLoading || !authCode.trim()}
                        className="flex items-center gap-1 px-3 py-1.5 text-sm bg-dark-700 hover:bg-dark-600 rounded transition-colors disabled:opacity-50"
                      >
                        {authLoading && <Loader2 size={12} className="animate-spin" />}
                        Autorisieren
                      </button>
                    </div>
                  </div>
                )}

                {/* Disconnect */}
                {isGoogleConnected(googleOAuth) && (
                  <button
                    onClick={() => {
                      onGoogleOAuthChange({
                        ...googleOAuth,
                        accessToken: undefined,
                        refreshToken: undefined,
                        tokenExpiry: undefined,
                      });
                      toast.success('Google-Konto getrennt');
                    }}
                    className="text-xs text-red-400 hover:text-red-300 transition-colors"
                  >
                    Google-Konto trennen
                  </button>
                )}
              </div>
            )}

            <p className="text-xs text-dark-500">
              Events will be created using your selected calendar provider.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
