import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { FileText, Signature, BookCopy, Handshake, ShieldCheck, UploadCloud } from 'lucide-react';
import type { SignatureSettings as SignatureSettingsType } from '../types';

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

const SignaturesNotesLegal: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localSignatureSettings, setLocalSignatureSettings] = useState<SignatureSettingsType>(settings.signaturesNotesLegal);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setLocalSignatureSettings(prev => ({
        ...prev,
        [name]: value
    }));
  };

  // Fix: Create a specific handler for ToggleSwitch to avoid manual ChangeEvent construction
  const handleToggleChange = (name: keyof SignatureSettingsType, checked: boolean) => {
    setLocalSignatureSettings(prev => ({
      ...prev,
      [name]: checked
    }));
  };

  const handleSignatureUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalSignatureSettings(prev => ({ ...prev, defaultInvoiceSignature: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleConsentFormUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalSignatureSettings(prev => ({ ...prev, defaultConsentFormTemplate: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, signaturesNotesLegal: localSignatureSettings }));
    alert('Signatures, Notes & Legal Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Signatures, Notes & Legal</h2>

      <Card title="Digital Signatures" icon={<Signature size={20} />}>
        <div>
          <label className="block text-sm font-medium mb-1">Default Digital Signature for Invoices</label>
          <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
              {localSignatureSettings.defaultInvoiceSignature ? (
                  <img src={localSignatureSettings.defaultInvoiceSignature} alt="Signature Preview" className="h-full object-contain p-2"/>
              ) : (
                  <div className="flex flex-col items-center justify-center pt-5 pb-6">
                      <UploadCloud className="w-8 h-8 mb-2 text-gray-500 dark:text-gray-400"/>
                      <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Signature (transparent BG recommended)</p>
                  </div>
              )}
              <input type="file" accept="image/*" onChange={handleSignatureUpload} className="hidden" />
          </label>
        </div>
      </Card>

      <Card title="Service & Therapist Notes" icon={<BookCopy size={20} />}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Default Service Notes</label>
            <textarea name="defaultServiceNotes" value={localSignatureSettings.defaultServiceNotes} onChange={handleInputChange} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Default Therapist Notes</label>
            <textarea name="defaultTherapistNotes" value={localSignatureSettings.defaultTherapistNotes} onChange={handleInputChange} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
          </div>
          <ToggleSwitch
            label="Enable Mandatory Notes for Services"
            description="Require therapists to add notes after each service."
            name="enableMandatoryServiceNotes"
            checked={localSignatureSettings.enableMandatoryServiceNotes}
            onChange={(checked) => handleToggleChange('enableMandatoryServiceNotes', checked)}
          />
        </div>
      </Card>

      <Card title="Terms & Conditions for Bills" icon={<Handshake size={20} />}>
        <div>
          <label className="block text-sm font-medium mb-1">Default Terms & Conditions Text</label>
          <textarea name="defaultTermsAndConditions" value={localSignatureSettings.defaultTermsAndConditions} onChange={handleInputChange} rows={5} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
        </div>
      </Card>

      <Card title="Consent Form Settings" icon={<ShieldCheck size={20} />}>
        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Default Consent Form Template</label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                {localSignatureSettings.defaultConsentFormTemplate ? (
                    <span className="text-teal-600 dark:text-teal-400">Template Uploaded (Click to replace)</span>
                ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <UploadCloud className="w-8 h-8 mb-2 text-gray-500 dark:text-gray-400"/>
                        <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload PDF/Image Template</p>
                    </div>
                )}
                <input type="file" accept="application/pdf,image/*" onChange={handleConsentFormUpload} className="hidden" />
            </label>
            {localSignatureSettings.defaultConsentFormTemplate && <p className="text-xs text-gray-500 mt-1">File uploaded successfully. (Preview not available)</p>}
          </div>
          <ToggleSwitch
            label="Require Digital Signature on Consent Forms"
            description="Mandate a digital signature from clients on all consent forms."
            name="requireDigitalSignatureOnConsent"
            checked={localSignatureSettings.requireDigitalSignatureOnConsent}
            onChange={(checked) => handleToggleChange('requireDigitalSignatureOnConsent', checked)}
          />
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Legal & Notes Settings
        </button>
      </div>
    </div>
  );
};

export default SignaturesNotesLegal;