import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Building, UploadCloud, Plus, Trash2, Clock, CalendarDays, Megaphone, FileText } from 'lucide-react';
import type { CompanyDetailsSettings, BusinessHour, Holiday } from '../types';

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

const CompanyProfileSettings: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localCompanyDetails, setLocalCompanyDetails] = useState<CompanyDetailsSettings>(settings.companyDetails);
  const [newHoliday, setNewHoliday] = useState<Omit<Holiday, 'id'>>({ date: '', name: '' });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setLocalCompanyDetails(prev => ({ ...prev, [name]: value }));
  };

  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalCompanyDetails(prev => ({ ...prev, logo: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSignatureUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setLocalCompanyDetails(prev => ({ ...prev, digitalSignatureImage: reader.result as string }));
      };
      reader.readAsDataURL(file);
    }
  };

  const handleBusinessHourChange = (day: string, field: 'isOpen' | 'openTime' | 'closeTime', value: boolean | string) => {
    setLocalCompanyDetails(prev => ({
      ...prev,
      businessHours: prev.businessHours.map(bh =>
        bh.day === day ? { ...bh, [field]: value } : bh
      ),
    }));
  };

  const handleAddHoliday = () => {
    if (newHoliday.name && newHoliday.date) {
      setLocalCompanyDetails(prev => ({
        ...prev,
        holidays: [...prev.holidays, { ...newHoliday, id: `HOL-${Date.now()}` }],
      }));
      setNewHoliday({ date: '', name: '' });
    } else {
      alert('Please enter both holiday name and date.');
    }
  };

  const handleRemoveHoliday = (id: string) => {
    setLocalCompanyDetails(prev => ({
      ...prev,
      holidays: prev.holidays.filter(h => h.id !== id),
    }));
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, companyDetails: localCompanyDetails }));
    alert('Company Profile Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Company Profile</h2>
      <Card title="Spa Details" icon={<Building size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Spa Name</label>
              <input type="text" name="spaName" value={localCompanyDetails.spaName} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Address Line 1</label>
              <input type="text" name="addressLine1" value={localCompanyDetails.addressLine1} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Address Line 2</label>
              <input type="text" name="addressLine2" value={localCompanyDetails.addressLine2} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium mb-1">City</label>
                <input type="text" name="city" value={localCompanyDetails.city} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">State</label>
                <input type="text" name="state" value={localCompanyDetails.state} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Zip Code</label>
              <input type="text" name="zipCode" value={localCompanyDetails.zipCode} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-1">Phone Number</label>
              <input type="tel" name="phone" value={localCompanyDetails.phone} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Email Address</label>
              <input type="email" name="email" value={localCompanyDetails.email} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
            <div>
              <label className="block text-sm font-medium mb-1">Spa Logo</label>
              <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                  {localCompanyDetails.logo ? (
                      <img src={localCompanyDetails.logo} alt="Logo Preview" className="h-full object-contain p-2"/>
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
                <label className="block text-sm font-medium mb-1">Primary Brand Color (Hex)</label>
                <input type="color" name="primaryBrandColor" value={localCompanyDetails.primaryBrandColor} onChange={handleInputChange} className="w-full h-10 p-1 border rounded dark:bg-gray-700 dark:border-gray-600" />
            </div>
          </div>
        </div>
      </Card>

      <Card title="Business Hours & Holidays" icon={<Clock size={20} />}>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-8 gap-y-6">
          {/* Business Hours */}
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Business Hours</h4>
            {localCompanyDetails.businessHours.map(bh => (
              <div key={bh.day} className="flex items-center space-x-4 p-2 bg-gray-50 dark:bg-gray-900/50 rounded-md">
                <span className="w-24 font-medium">{bh.day}</span>
                <ToggleSwitch
                  name={`isOpen-${bh.day}`}
                  label=""
                  checked={bh.isOpen}
                  onChange={(checked) => handleBusinessHourChange(bh.day, 'isOpen', checked)}
                />
                {bh.isOpen && (
                  <>
                    <input type="time" value={bh.openTime} onChange={(e) => handleBusinessHourChange(bh.day, 'openTime', e.target.value)} className="w-24 p-1 border rounded dark:bg-gray-600 dark:border-gray-500" />
                    <span>-</span>
                    <input type="time" value={bh.closeTime} onChange={(e) => handleBusinessHourChange(bh.day, 'closeTime', e.target.value)} className="w-24 p-1 border rounded dark:bg-gray-600 dark:border-gray-500" />
                  </>
                )}
              </div>
            ))}
          </div>

          {/* Holidays */}
          <div className="space-y-4">
            <h4 className="font-semibold text-gray-700 dark:text-gray-300">Holidays</h4>
            <div className="space-y-2">
              {localCompanyDetails.holidays.length === 0 && <p className="text-sm text-gray-500">No holidays added.</p>}
              {localCompanyDetails.holidays.map(holiday => (
                <div key={holiday.id} className="flex justify-between items-center p-2 bg-gray-50 dark:bg-gray-900/50 rounded-md">
                  <span>{holiday.name} ({new Date(holiday.date).toLocaleDateString()})</span>
                  <button onClick={() => handleRemoveHoliday(holiday.id)} className="text-red-500 hover:text-red-700">
                    <Trash2 size={18} />
                  </button>
                </div>
              ))}
            </div>
            <div className="flex space-x-2 mt-4">
              <input type="date" value={newHoliday.date} onChange={(e) => setNewHoliday(prev => ({ ...prev, date: e.target.value }))} className="p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              <input type="text" placeholder="Holiday Name" value={newHoliday.name} onChange={(e) => setNewHoliday(prev => ({ ...prev, name: e.target.value }))} className="flex-1 p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              <button onClick={handleAddHoliday} className="bg-teal-600 text-white p-2 rounded-lg hover:bg-teal-700"><Plus size={20} /></button>
            </div>
          </div>
        </div>
      </Card>

      <Card title="GST, Tax & Registration Details" icon={<FileText size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div>
            <label className="block text-sm font-medium mb-1">GSTIN</label>
            <input type="text" name="gstin" value={localCompanyDetails.gstin} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Tax Registration Number</label>
            <input type="text" name="taxRegistrationNumber" value={localCompanyDetails.taxRegistrationNumber} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Business License Number</label>
            <input type="text" name="businessLicenseNumber" value={localCompanyDetails.businessLicenseNumber} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Digital Signature Image</label>
            <label className="flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer hover:bg-gray-100 dark:border-gray-600 dark:hover:bg-gray-800">
                {localCompanyDetails.digitalSignatureImage ? (
                    <img src={localCompanyDetails.digitalSignatureImage} alt="Signature Preview" className="h-full object-contain p-2"/>
                ) : (
                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                        <UploadCloud className="w-8 h-8 mb-2 text-gray-500 dark:text-gray-400"/>
                        <p className="text-xs text-center text-gray-500 dark:text-gray-400">Upload Signature (transparent BG recommended)</p>
                    </div>
                )}
                <input type="file" accept="image/*" onChange={handleSignatureUpload} className="hidden" />
            </label>
          </div>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Company Profile
        </button>
      </div>
    </div>
  );
};

export default CompanyProfileSettings;