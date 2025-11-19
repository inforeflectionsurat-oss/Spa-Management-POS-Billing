import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { generateSmsContent } from '../services/geminiService';
import { BellRing, CalendarCheck, Clock, MessageSquare, Gift, Sparkles, Copy } from 'lucide-react';
import type { AutomationSettings as AutomationSettingsType, ReminderConfig } from '../types';

const ToggleSwitch: React.FC<{ label: string; description?: string; checked: boolean; onChange: (checked: boolean) => void; name: string; }> = ({ label, description, checked, onChange, name }) => (
    <label htmlFor={name} className="flex items-center justify-between cursor-pointer p-3 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-md">
        <div>
            <span className="font-medium text-gray-800 dark:text-gray-200">{label}</span>
            {description && <p className="text-xs text-gray-500">{description}</p>}
        </div>
        <div className="relative">
            <input id={name} name={name} type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
            <div className={`block w-14 h-8 rounded-full transition-colors ${checked ? 'bg-teal-600' : 'bg-gray-300 dark:bg-gray-600'}`}></div>
            <div className={`dot absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${checked ? 'transform translate-x-6' : ''}`}></div>
        </div>
    </label>
);

const ReminderSection: React.FC<{
  title: string;
  config: ReminderConfig;
  onConfigChange: (newConfig: ReminderConfig) => void;
  namePrefix: string;
}> = ({ title, config, onConfigChange, namePrefix }) => {
  const handleToggle = (checked: boolean) => {
    onConfigChange({ ...config, enabled: checked });
  };

  const handleChannelChange = (channel: 'sms' | 'email' | 'whatsapp', checked: boolean) => {
    onConfigChange({ ...config, deliveryChannels: { ...config.deliveryChannels, [channel]: checked } });
  };

  const handleTimingChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    onConfigChange({ ...config, timing: e.target.value });
  };

  const handleMessageChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    onConfigChange({ ...config, messageTemplate: e.target.value });
  };

  return (
    <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg space-y-4">
      <ToggleSwitch
        label={title}
        name={`${namePrefix}-enabled`}
        checked={config.enabled}
        onChange={handleToggle}
      />
      {config.enabled && (
        <div className="space-y-3 pt-2 border-t dark:border-gray-700">
          <div>
            <label className="block text-sm font-medium mb-1">Delivery Channels</label>
            <div className="flex flex-wrap gap-4">
              <label className="flex items-center">
                <input type="checkbox" checked={config.deliveryChannels.sms} onChange={(e) => handleChannelChange('sms', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
                <span className="ml-2 text-gray-700 dark:text-gray-300">SMS</span>
              </label>
              <label className="flex items-center">
                <input type="checkbox" checked={config.deliveryChannels.email} onChange={(e) => handleChannelChange('email', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
                <span className="ml-2 text-gray-700 dark:text-gray-300">Email</span>
              </label>
              <label className="flex items-center">
                <input type="checkbox" checked={config.deliveryChannels.whatsapp} onChange={(e) => handleChannelChange('whatsapp', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
                <span className="ml-2 text-gray-700 dark:text-gray-300">WhatsApp</span>
              </label>
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Timing & Frequency (e.g., "24 hours before", "1 day after")</label>
            <input type="text" value={config.timing} onChange={handleTimingChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Message Template (use {`{customerName}, {serviceName}, {date}, {time}`} for dynamic values)</label>
            <textarea value={config.messageTemplate} onChange={handleMessageChange} rows={4} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
          </div>
        </div>
      )}
    </div>
  );
};


const AutoReminders: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localAutomationSettings, setLocalAutomationSettings] = useState<AutomationSettingsType>(settings.automation);
  const [smsPrompt, setSmsPrompt] = useState(settings.automation.aiMarketingSmsPrompt);
  const [generatedSms, setGeneratedSms] = useState('');
  const [isSmsLoading, setIsSmsLoading] = useState(false);

  const handleReminderConfigChange = (type: keyof AutomationSettingsType, newConfig: ReminderConfig) => {
    setLocalAutomationSettings(prev => ({ ...prev, [type]: newConfig }));
  };

  const handleGenerateSms = async () => {
    if (!smsPrompt) return;
    setIsSmsLoading(true);
    setGeneratedSms('');
    const fullPrompt = `Generate a short, friendly, and professional SMS message for a spa promotion. The message should be under 160 characters. Topic: "${smsPrompt}"`;
    const content = await generateSmsContent(fullPrompt);
    setGeneratedSms(content);
    setIsSmsLoading(false);
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ 
      ...prev, 
      automation: { ...localAutomationSettings, aiMarketingSmsPrompt: smsPrompt } 
    }));
    alert('Automation Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Automation Settings</h2>

      <Card title="Auto Reminders" icon={<BellRing size={20} />}>
        <div className="space-y-6">
          <ReminderSection
            title="Appointment Confirmation Reminder"
            namePrefix="appt-confirm"
            config={localAutomationSettings.appointmentConfirmation}
            onConfigChange={(newConfig) => handleReminderConfigChange('appointmentConfirmation', newConfig)}
          />
          <ReminderSection
            title="Pre-arrival Reminder"
            namePrefix="pre-arrival"
            config={localAutomationSettings.preArrivalReminder}
            onConfigChange={(newConfig) => handleReminderConfigChange('preArrivalReminder', newConfig)}
          />
          <ReminderSection
            title="Follow-up Message"
            namePrefix="follow-up"
            config={localAutomationSettings.followUpMessage}
            onConfigChange={(newConfig) => handleReminderConfigChange('followUpMessage', newConfig)}
          />
          <ReminderSection
            title="Payment Due Notification"
            namePrefix="payment-due"
            config={localAutomationSettings.paymentDueNotification}
            onConfigChange={(newConfig) => handleReminderConfigChange('paymentDueNotification', newConfig)}
          />
          <ReminderSection
            title="Birthday Wishes"
            namePrefix="birthday"
            config={localAutomationSettings.birthdayWishes}
            onConfigChange={(newConfig) => handleReminderConfigChange('birthdayWishes', newConfig)}
          />
          <ReminderSection
            title="Anniversary Wishes"
            namePrefix="anniversary"
            config={localAutomationSettings.anniversaryWishes}
            onConfigChange={(newConfig) => handleReminderConfigChange('anniversaryWishes', newConfig)}
          />
        </div>
      </Card>

      <Card title="AI Marketing Assistant (SMS)" icon={<Sparkles size={20} />}>
        <p className="mb-4 text-gray-700 dark:text-gray-300">Use AI to generate promotional SMS for your customers based on a topic you provide. Messages are designed to be under 160 characters.</p>
        <div className="space-y-4">
          <div>
            <label className="block font-medium mb-1">Promotion Topic</label>
            <input type="text" value={smsPrompt} onChange={(e) => setSmsPrompt(e.target.value)} placeholder="e.g., 20% off on weekend massages" className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"/>
          </div>
          <button onClick={handleGenerateSms} disabled={isSmsLoading || !smsPrompt} className="bg-indigo-600 text-white px-4 py-2 rounded-lg hover:bg-indigo-700 disabled:bg-gray-400 flex items-center justify-center space-x-2">
            {isSmsLoading ? (
              <span>Generating...</span>
            ) : (
              <>
                <Sparkles size={18} />
                <span>Generate SMS</span>
              </>
            )}
          </button>
          {generatedSms && (
            <div className="mt-4 p-4 bg-gray-100 dark:bg-gray-700 rounded-md">
              <h4 className="font-semibold mb-2">Generated Message:</h4>
              <p className="italic mb-2">{generatedSms}</p>
              <button onClick={() => navigator.clipboard.writeText(generatedSms)} className="text-teal-600 hover:text-teal-800 dark:hover:text-teal-400 flex items-center space-x-1 text-sm">
                <Copy size={16} /><span>Copy Message</span>
              </button>
            </div>
          )}
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Automation Settings
        </button>
      </div>
    </div>
  );
};

export default AutoReminders;