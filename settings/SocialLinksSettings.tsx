import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Share2, Instagram, Facebook, MessageCircle, Globe } from 'lucide-react';
import type { SocialLinksSettings as SocialLinksSettingsType } from '../types';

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

const SocialLinksSettings: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localSocialLinks, setLocalSocialLinks] = useState<SocialLinksSettingsType>(settings.socialLinks);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLocalSocialLinks(prev => ({
        ...prev,
        [name]: value
    }));
  };

  // Fix: Create a specific handler for ToggleSwitch to avoid manual ChangeEvent construction
  const handleToggleChange = (name: keyof SocialLinksSettingsType, checked: boolean) => {
    setLocalSocialLinks(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, socialLinks: localSocialLinks }));
    alert('Social Links Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Social Links</h2>

      <Card title="Your Social & Web Presence" icon={<Share2 size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div>
            <label className="block text-sm font-medium mb-1 flex items-center"><Instagram size={16} className="mr-2"/> Instagram URL</label>
            <input type="url" name="instagramUrl" value={localSocialLinks.instagramUrl} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="https://instagram.com/zenithspa" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 flex items-center"><Facebook size={16} className="mr-2"/> Facebook URL</label>
            <input type="url" name="facebookUrl" value={localSocialLinks.facebookUrl} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="https://facebook.com/zenithspa" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 flex items-center"><MessageCircle size={16} className="mr-2"/> WhatsApp Business Link</label>
            <input type="url" name="whatsappLink" value={localSocialLinks.whatsappLink} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="https://wa.me/1234567890" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1 flex items-center"><Globe size={16} className="mr-2"/> Official Website URL</label>
            <input type="url" name="websiteUrl" value={localSocialLinks.websiteUrl} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" placeholder="https://www.zenithspa.com" />
          </div>
        </div>
      </Card>

      <Card title="Automation" icon={<Share2 size={20} />}>
        <p className="mb-4 text-gray-700 dark:text-gray-300">Control where your social and website links are automatically shared.</p>
        <div className="space-y-4">
          {/* Fix: Use handleToggleChange for ToggleSwitch components */}
          <ToggleSwitch
            label="Auto-attach links on Invoice Footer"
            description="Include your social media and website links at the bottom of printed invoices."
            name="autoAttachOnInvoiceFooter"
            checked={localSocialLinks.autoAttachOnInvoiceFooter}
            onChange={(checked) => handleToggleChange('autoAttachOnInvoiceFooter', checked)}
          />
          <ToggleSwitch
            label="Auto-attach links on SMS/WhatsApp Messages"
            description="Add your social media and website links to automated messages sent to customers."
            name="autoAttachOnSmsWhatsapp"
            checked={localSocialLinks.autoAttachOnSmsWhatsapp}
            onChange={(checked) => handleToggleChange('autoAttachOnSmsWhatsapp', checked)}
          />
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Social Links
        </button>
      </div>
    </div>
  );
};

export default SocialLinksSettings;