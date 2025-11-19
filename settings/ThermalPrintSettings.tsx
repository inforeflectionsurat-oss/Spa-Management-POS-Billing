import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Printer, UploadCloud, QrCode } from 'lucide-react';
import type { ThermalPrintSettings as ThermalSettingsType } from '../types';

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

const ThermalPrintSettings: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localThermalPrintSettings, setLocalThermalPrintSettings] = useState<ThermalSettingsType>(settings.thermalPrint);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value, type } = e.target;
    const isNumber = type === 'number';

    setLocalThermalPrintSettings(prev => ({
        ...prev,
        [name]: isNumber ? parseFloat(value) || 0 : value
    }));
  };

  // Fix: Create a specific handler for ToggleSwitch to avoid manual ChangeEvent construction
  const handleToggleChange = (name: keyof ThermalSettingsType, checked: boolean) => {
    setLocalThermalPrintSettings(prev => ({
        ...prev,
        [name]: checked
    }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalThermalPrintSettings(prev => ({ ...prev, companyLogo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, thermalPrint: localThermalPrintSettings }));
    alert('Thermal Print Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Thermal Print Settings</h2>
      
      <Card title="Receipt Elements" icon={<Printer size={20} />}>
        <div className="space-y-1 p-2 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
          {/* Fix: Use handleToggleChange for ToggleSwitch components */}
          <ToggleSwitch label="Terms & Conditions" name="printTerms" checked={localThermalPrintSettings.printTerms} onChange={(checked) => handleToggleChange('printTerms', checked)} description="Print terms and conditions on your receipt."/>
          <ToggleSwitch label="Company Details" name="printCompanyDetails" checked={localThermalPrintSettings.printCompanyDetails} onChange={(checked) => handleToggleChange('printCompanyDetails', checked)} description="Include your company’s details on the receipt."/>
          <ToggleSwitch label="Item Description" name="printItemDescription" checked={localThermalPrintSettings.printItemDescription} onChange={(checked) => handleToggleChange('printItemDescription', checked)} description="Print detailed product descriptions." />
          <ToggleSwitch label="Taxable Amount" name="printTaxableAmount" checked={localThermalPrintSettings.printTaxableAmount} onChange={(checked) => handleToggleChange('printTaxableAmount', checked)} description="Display the taxable amount."/>
          <ToggleSwitch label="Show Item HSN/SAC" name="showHSN" checked={localThermalPrintSettings.showHSN} onChange={(checked) => handleToggleChange('showHSN', checked)} description="Show the HSN code on the receipt."/>
          <ToggleSwitch label="Show Cash Received" name="showCashReceived" checked={localThermalPrintSettings.showCashReceived} onChange={(checked) => handleToggleChange('showCashReceived', checked)} description="Display amount received for transparency."/>
        </div>
      </Card>

      <Card title="Branding & Printer Setup" icon={<Printer size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Text & Layout</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-medium mb-1 text-sm">Org. Name Font Size</label>
                <input type="number" name="orgNameFontSize" value={localThermalPrintSettings.orgNameFontSize} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block font-medium mb-1 text-sm">Co. Name Font Size</label>
                <input type="number" name="companyNameFontSize" value={localThermalPrintSettings.companyNameFontSize} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
            </div>
            <div>
              <label className="block font-medium mb-1">Select Printer</label>
              <select name="selectedPrinter" value={localThermalPrintSettings.selectedPrinter} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
                <option>Epson TM-T20II</option>
                <option>Star TSP100</option>
                <option>Generic Thermal Printer</option>
              </select>
            </div>
            <div>
              <label className="block font-medium mb-1">Receipt Notes (Footer Text)</label>
              <textarea name="notes" value={localThermalPrintSettings.notes} onChange={handleInputChange} rows={3} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600"></textarea>
            </div>
          </div>
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Logo & QR Codes</h4>
            <div>
              <label className="block font-medium mb-1">Company Logo</label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                  {localThermalPrintSettings.companyLogo ? (
                      <img src={localThermalPrintSettings.companyLogo} alt="Logo Preview" className="h-full object-contain p-2"/>
                  ) : (
                      <div className="flex flex-col items-center justify-center pt-5 pb-6">
                          <UploadCloud className="w-8 h-8 mb-2 text-gray-500 dark:text-gray-400"/>
                          <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Logo (B&W recommended)</p>
                      </div>
                  )}
                  <input type="file" accept="image/*" onChange={handleLogoUpload} className="hidden" />
              </label>
            </div>
            <div>
              <label className="block font-medium mb-1">QR Codes on Receipt</label>
              <div className="space-y-1 p-2 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
                {/* Fix: Use handleToggleChange for ToggleSwitch components */}
                <ToggleSwitch label="Google Reviews QR" name="showGoogleReviewsQR" checked={localThermalPrintSettings.showGoogleReviewsQR} onChange={(checked) => handleToggleChange('showGoogleReviewsQR', checked)} />
                <ToggleSwitch label="Payment QR" name="showPaymentQR" checked={localThermalPrintSettings.showPaymentQR} onChange={(checked) => handleToggleChange('showPaymentQR', checked)} />
              </div>
            </div>
          </div>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Thermal Print Settings
        </button>
      </div>
    </div>
  );
};

export default ThermalPrintSettings;