import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Puzzle, RefreshCw, ShoppingBag, Code, MessageSquare, CreditCard, CalendarDays, BarChart2, Mail, Link, Copy } from 'lucide-react';
import type { IntegrationsSettings as IntegrationsSettingsType, Integration, TallyIntegration, ShopifyIntegration, APIAndWebhooks, WhatsAppIntegration, GoogleCalendarIntegration, GoogleAnalyticsIntegration, EmailSmtpIntegration, PaymentGatewayConfig } from '../types';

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

const IntegrationCard: React.FC<{
  title: string;
  icon: React.ElementType;
  integration: Integration;
  onToggle: (checked: boolean) => void;
  children?: React.ReactNode;
}> = ({ title, icon: Icon, integration, onToggle, children }) => (
  <div className="p-4 bg-gray-50 dark:bg-gray-900/50 rounded-lg space-y-4">
    <div className="flex items-center justify-between">
      <div className="flex items-center space-x-3">
        <Icon size={24} className="text-teal-600 dark:text-teal-400" />
        <h4 className="font-semibold text-gray-800 dark:text-gray-100">{title}</h4>
      </div>
      <ToggleSwitch 
        label="" 
        name={`${integration.id}-enabled`} 
        checked={integration.enabled} 
        onChange={onToggle} 
      />
    </div>
    {integration.enabled && children}
  </div>
);


const IntegrationsSettings: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localIntegrationsSettings, setLocalIntegrationsSettings] = useState<IntegrationsSettingsType>(settings.integrations);
  const [onlineBookingEnabled, setOnlineBookingEnabled] = useState(settings.automation.onlineBookingEnabled);
  const bookingUrl = 'https://zenithspa.book.online/xyz123';
  const embedCode = `<iframe src="${bookingUrl}" width="100%" height="600" style="border:none;"></iframe>`;

  // Fix: Refactor handleIntegrationToggle to use generics for better type inference and safety.
  const handleIntegrationToggle = <
    K extends Exclude<keyof IntegrationsSettingsType, 'neExtensions' | 'paymentGatewayIntegration'>
  >(
    integrationKey: K,
    checked: boolean
  ) => {
    setLocalIntegrationsSettings(prev => {
      const currentIntegration = prev[integrationKey];
      // Fix: Removed unnecessary type assertion in spread, as currentIntegration is already an object type.
      const updatedIntegration = {
        ...currentIntegration,
        enabled: checked,
      };
      return {
        ...prev,
        [integrationKey]: updatedIntegration as IntegrationsSettingsType[K],
      };
    });
  };

  // Fix: Refactor handleInputChange to use generics for better type inference and safety, removing 'as any'.
  const handleInputChange = <
    K extends Exclude<keyof IntegrationsSettingsType, 'neExtensions' | 'paymentGatewayIntegration'>, // Exclude these as they are not toggled or have different structures
    F extends keyof IntegrationsSettingsType[K]
  >(
    integrationKey: K,
    field: F,
    value: IntegrationsSettingsType[K][F] // Ensure value type matches field type if possible
  ) => {
    setLocalIntegrationsSettings(prev => ({
      ...prev,
      [integrationKey]: {
        ...prev[integrationKey], // This is safe, prev[integrationKey] is always an object
        [field]: value,
      } as IntegrationsSettingsType[K], // Cast to the specific integration type for the key
    }));
  };

  const handleNestedPaymentGatewayInputChange = (gatewayName: keyof IntegrationsSettingsType['paymentGatewayIntegration'], field: 'apiKey' | 'secretKey', value: string) => {
    setLocalIntegrationsSettings(prev => ({
        ...prev,
        paymentGatewayIntegration: {
            ...prev.paymentGatewayIntegration,
            [gatewayName]: {
                ...prev.paymentGatewayIntegration[gatewayName],
                [field]: value,
            } as PaymentGatewayConfig, // Explicitly cast to PaymentGatewayConfig
        },
    }));
  };

  const handlePaymentGatewayToggle = (gatewayKey: keyof IntegrationsSettingsType['paymentGatewayIntegration'], checked: boolean) => {
    setLocalIntegrationsSettings(prev => ({
      ...prev,
      paymentGatewayIntegration: {
        ...prev.paymentGatewayIntegration,
        [gatewayKey]: { ...(prev.paymentGatewayIntegration[gatewayKey] as PaymentGatewayConfig), enabled: checked },
      },
    }));
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ 
      ...prev, 
      integrations: localIntegrationsSettings,
      automation: { ...prev.automation, onlineBookingEnabled: onlineBookingEnabled }
    }));
    alert('Integration Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Integrations</h2>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Fix: Explicitly pass the rendered Lucide icon element to `icon` prop */}
        <Card title="Online Booking & Appointments" icon={<Link size={20} />}>
            <p className="mb-4 text-gray-700 dark:text-gray-300">Allow customers to book appointments directly from your website.</p>
            <div className="space-y-4">
                <ToggleSwitch
                label="Enable Online Booking Page"
                name="onlineBooking"
                checked={onlineBookingEnabled}
                onChange={(checked) => setOnlineBookingEnabled(checked)}
                description="Activates your public booking page."
                />
                {onlineBookingEnabled && (
                <div className="space-y-4 pt-4 border-t dark:border-gray-700">
                    <div>
                    <label className="block font-medium mb-1">Your Booking Link</label>
                    <div className="flex items-center space-x-2">
                        <input type="text" readOnly value={bookingUrl} className="w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md" />
                        <button onClick={() => navigator.clipboard.writeText(bookingUrl)} className="bg-gray-200 dark:bg-gray-600 px-3 py-2 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">
                            <Copy size={16} />
                        </button>
                    </div>
                    </div>
                    <div>
                    <label className="block font-medium mb-1">Embed on Your Website</label>
                    <textarea readOnly value={embedCode} rows={3} className="w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md font-mono text-sm"></textarea>
                    </div>
                </div>
                )}
            </div>
        </Card>

        <IntegrationCard
          title="Tally Integration"
          icon={RefreshCw}
          integration={localIntegrationsSettings.tallyIntegration}
          onToggle={(checked) => handleIntegrationToggle('tallyIntegration', checked)}
        >
          {localIntegrationsSettings.tallyIntegration.enabled && (
            <div className="space-y-2">
              <p className="text-sm text-gray-600 dark:text-gray-400">Sync invoices and export financial data to Tally.</p>
              <label className="flex items-center justify-between p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                <span>Auto Export Financial Data</span>
                <input type="checkbox" checked={localIntegrationsSettings.tallyIntegration.autoExportFinancialData} onChange={(e) => handleInputChange('tallyIntegration', 'autoExportFinancialData', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
              </label>
              <p className="text-xs text-gray-500">Last Sync: {localIntegrationsSettings.tallyIntegration.lastSyncDate ? new Date(localIntegrationsSettings.tallyIntegration.lastSyncDate).toLocaleString() : 'Never'}</p>
              <button className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700">Sync Now</button>
            </div>
          )}
        </IntegrationCard>

        {/* Fix: Explicitly pass the rendered Lucide icon element to `icon` prop */}
        <Card title="NE (New Extensions)" icon={<Puzzle size={20} />}>
          <p className="text-gray-700 dark:text-gray-300 mb-2">{localIntegrationsSettings.neExtensions.description}</p>
          <a href={localIntegrationsSettings.neExtensions.marketplaceLink} target="_blank" rel="noopener noreferrer" className="text-teal-600 hover:underline flex items-center text-sm">
            Explore NE Marketplace <Link size={16} className="ml-1" />
          </a>
        </Card>
        
        <IntegrationCard
          title="Shopify Integration"
          icon={ShoppingBag}
          integration={localIntegrationsSettings.shopifyIntegration}
          onToggle={(checked) => handleIntegrationToggle('shopifyIntegration', checked)}
        >
          {localIntegrationsSettings.shopifyIntegration.enabled && (
            <div className="space-y-3">
              <div>
                <label className="block text-sm font-medium mb-1">Shopify Store URL</label>
                <input type="url" value={localIntegrationsSettings.shopifyIntegration.storeUrl} onChange={(e) => handleInputChange('shopifyIntegration', 'storeUrl', e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="https://yourstore.myshopify.com" />
              </div>
              <label className="flex items-center justify-between p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                <span>Product Sync Enabled</span>
                <input type="checkbox" checked={localIntegrationsSettings.shopifyIntegration.productSyncEnabled} onChange={(e) => handleInputChange('shopifyIntegration', 'productSyncEnabled', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
              </label>
              <label className="flex items-center justify-between p-2 bg-gray-100 dark:bg-gray-700 rounded-md">
                <span>Order Tracking Enabled</span>
                <input type="checkbox" checked={localIntegrationsSettings.shopifyIntegration.orderTrackingEnabled} onChange={(e) => handleInputChange('shopifyIntegration', 'orderTrackingEnabled', e.target.checked)} className="form-checkbox h-4 w-4 text-teal-600" />
              </label>
            </div>
          )}
        </IntegrationCard>

        <IntegrationCard
          title="API & Webhooks"
          icon={Code}
          integration={localIntegrationsSettings.apiAndWebhooks}
          onToggle={(checked) => handleIntegrationToggle('apiAndWebhooks', checked)} // Re-added toggle for consistency, though it's always enabled in initial state
        >
          <div className="space-y-3">
            <div>
              <label className="block text-sm font-medium mb-1">Your API Key</label>
              <div className="flex items-center space-x-2">
                <input type="text" readOnly value={localIntegrationsSettings.apiAndWebhooks.apiKey} className="w-full p-2 bg-gray-100 dark:bg-gray-700 border dark:border-gray-600 rounded-md font-mono" />
                <button onClick={() => navigator.clipboard.writeText(localIntegrationsSettings.apiAndWebhooks.apiKey)} className="bg-gray-200 dark:bg-gray-600 px-3 py-2 rounded-md hover:bg-gray-300 dark:hover:bg-gray-500">
                  <Copy size={16} />
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Use this key to connect third-party apps.</p>
            </div>
            {/* Webhooks table placeholder */}
            <h4 className="font-semibold text-gray-700 dark:text-gray-300 mt-4">Webhooks (Conceptual)</h4>
            <p className="text-sm text-gray-500">Configure real-time data flow to external services.</p>
            <button className="bg-blue-600 text-white px-3 py-1 rounded-lg text-sm hover:bg-blue-700">Add Webhook</button>
          </div>
        </IntegrationCard>

        <IntegrationCard
          title="WhatsApp Integration"
          icon={MessageSquare}
          integration={localIntegrationsSettings.whatsappIntegration}
          onToggle={(checked) => handleIntegrationToggle('whatsappIntegration', checked)}
        >
          {localIntegrationsSettings.whatsappIntegration.enabled && (
            <div className="space-y-3">
              <p className="text-sm text-gray-600 dark:text-gray-400">Automate WhatsApp messages for appointments and promotions.</p>
              <div>
                <label className="block text-sm font-medium mb-1">Default Message Templates</label>
                <textarea value={localIntegrationsSettings.whatsappIntegration.defaultTemplates} onChange={(e) => handleInputChange('whatsappIntegration', 'defaultTemplates', e.target.value)} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
                <p className="text-xs text-gray-500">Separate multiple templates with a '|' character.</p>
              </div>
            </div>
          )}
        </IntegrationCard>

        <Card title="Payment Gateway Integration" icon={<CreditCard size={20} />}>
            <p className="mb-4 text-gray-700 dark:text-gray-300">Integrate with various payment gateways for online transactions.</p>
            <div className="space-y-4">
                {Object.entries(localIntegrationsSettings.paymentGatewayIntegration).filter(([key]) => !['onlineDepositsEnabled', 'autoPaymentMatchingEnabled'].includes(key)).map(([key, gateway]) => (
                    <div key={key} className="p-3 bg-gray-100 dark:bg-gray-700 rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                            <span className="font-medium capitalize">{gateway.name}</span>
                            <ToggleSwitch 
                                label="" 
                                name={`${key}-enabled`} 
                                checked={gateway.enabled} 
                                onChange={(checked) => handlePaymentGatewayToggle(key as keyof IntegrationsSettingsType['paymentGatewayIntegration'], checked)} 
                            />
                        </div>
                        {gateway.enabled && (
                            <div className="space-y-2 pt-2 border-t dark:border-gray-600">
                                <div>
                                    <label className="block text-xs font-medium mb-1">API Key</label>
                                    <input type="text" value={gateway.apiKey || ''} onChange={(e) => handleNestedPaymentGatewayInputChange(key as keyof IntegrationsSettingsType['paymentGatewayIntegration'], 'apiKey', e.target.value)} className="w-full p-1 border rounded dark:bg-gray-600 dark:border-gray-500" />
                                </div>
                                <div>
                                    <label className="block text-xs font-medium mb-1">Secret Key</label>
                                    <input type="password" value={gateway.secretKey || ''} onChange={(e) => handleNestedPaymentGatewayInputChange(key as keyof IntegrationsSettingsType['paymentGatewayIntegration'], 'secretKey', e.target.value)} className="w-full p-1 border rounded dark:bg-gray-600 dark:border-gray-500" />
                                </div>
                            </div>
                        )}
                    </div>
                ))}
                <div className="space-y-2 mt-4 pt-4 border-t dark:border-gray-700">
                    <ToggleSwitch 
                        label="Enable Online Deposits & Advance Payment" 
                        name="onlineDepositsEnabled" 
                        checked={localIntegrationsSettings.paymentGatewayIntegration.onlineDepositsEnabled} 
                        onChange={(checked) => handleInputChange('paymentGatewayIntegration', 'onlineDepositsEnabled', checked)} 
                    />
                    <ToggleSwitch 
                        label="Enable Auto-Payment Matching" 
                        name="autoPaymentMatchingEnabled" 
                        checked={localIntegrationsSettings.paymentGatewayIntegration.autoPaymentMatchingEnabled} 
                        onChange={(checked) => handleInputChange('paymentGatewayIntegration', 'autoPaymentMatchingEnabled', checked)} 
                    />
                </div>
            </div>
        </Card>

        {/* Fix: Explicitly pass the rendered Lucide icon element to `icon` prop */}
        <Card title="Other Integrations" icon={<Puzzle size={20} />}>
          <div className="space-y-4">
            <IntegrationCard
              title="Google Calendar"
              icon={CalendarDays}
              integration={localIntegrationsSettings.googleCalendarIntegration}
              onToggle={(checked) => handleIntegrationToggle('googleCalendarIntegration', checked)}
            />
            <IntegrationCard
              title="Google Analytics"
              icon={BarChart2}
              integration={localIntegrationsSettings.googleAnalyticsIntegration}
              onToggle={(checked) => handleIntegrationToggle('googleAnalyticsIntegration', checked)}
            >
              {localIntegrationsSettings.googleAnalyticsIntegration.enabled && (
                <div>
                  <label className="block text-sm font-medium mb-1">Tracking ID</label>
                  <input type="text" value={localIntegrationsSettings.googleAnalyticsIntegration.trackingId || ''} onChange={(e) => handleInputChange('googleAnalyticsIntegration', 'trackingId', e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="UA-XXXXX-Y" />
                </div>
              )}
            </IntegrationCard>
            <IntegrationCard
              title="Email SMTP"
              icon={Mail}
              integration={localIntegrationsSettings.emailSmtpIntegration}
              onToggle={(checked) => handleIntegrationToggle('emailSmtpIntegration', checked)}
            >
              {localIntegrationsSettings.emailSmtpIntegration.enabled && (
                <div className="space-y-2">
                  <div>
                    <label className="block text-sm font-medium mb-1">SMTP Server</label>
                    <input type="text" value={localIntegrationsSettings.emailSmtpIntegration.server || ''} onChange={(e) => handleInputChange('emailSmtpIntegration', 'server', e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Port</label>
                    <input type="number" value={localIntegrationsSettings.emailSmtpIntegration.port || ''} onChange={(e) => handleInputChange('emailSmtpIntegration', 'port', parseInt(e.target.value) || 0)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Username</label>
                    <input type="text" value={localIntegrationsSettings.emailSmtpIntegration.username || ''} onChange={(e) => handleInputChange('emailSmtpIntegration', 'username', e.target.value)} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-1">Password</label>
                    <input type="password" value="********" readOnly className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
                    <p className="text-xs text-gray-500 mt-1">For security, password is not displayed. You'll need to re-enter it if changed.</p>
                  </div>
                </div>
              )}
            </IntegrationCard>
          </div>
        </Card>
      </div>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Integration Settings
        </button>
      </div>
    </div>
  );
};

export default IntegrationsSettings;