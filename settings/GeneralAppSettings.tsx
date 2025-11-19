import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Settings as SettingsIcon, CalendarClock, ReceiptText, BellRing, Database, UploadCloud, DoorOpen, Plus, Trash2, Edit } from 'lucide-react';
import type { GeneralAppSettings as GeneralSettingsType, Room } from '../types';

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

const GeneralAppSettings: React.FC = () => {
  const { settings, setSettings, customers, services, employees, invoices, appointments, expenses, memberships } = useAppContext();
  const [localGeneralSettings, setLocalGeneralSettings] = useState<GeneralSettingsType>(settings.generalApp);
  const [localVatRate, setLocalVatRate] = useState(settings.vatRate);

  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [newRoom, setNewRoom] = useState<Omit<Room, 'id'>>({ name: '', capacity: 1, isBookable: true });
  const [editingRoomId, setEditingRoomId] = useState<string | null>(null);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setLocalGeneralSettings(prev => ({ ...prev, [name]: value }));
  };

  const handleNumberInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setLocalGeneralSettings(prev => ({ ...prev, [name]: parseFloat(value) || 0 }));
  };

  const handleVatRateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setLocalVatRate(parseFloat(e.target.value) || 0);
  };

  // Room management handlers
  const handleRoomInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value, type, checked } = e.target;
    setNewRoom(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : (type === 'number' ? parseInt(value, 10) || 0 : value)
    }));
  };

  const handleAddOrUpdateRoom = () => {
    if (!newRoom.name || newRoom.capacity <= 0) {
      alert('Room name and a positive capacity are required.');
      return;
    }

    if (editingRoomId) {
      setLocalGeneralSettings(prev => ({
        ...prev,
        rooms: prev.rooms.map(room =>
          room.id === editingRoomId ? { ...newRoom, id: editingRoomId } : room
        ),
      }));
    } else {
      setLocalGeneralSettings(prev => ({
        ...prev,
        rooms: [...prev.rooms, { ...newRoom, id: `ROOM-${Date.now()}` }],
      }));
    }
    resetRoomForm();
    setShowAddRoomModal(false);
  };

  const handleEditRoom = (room: Room) => {
    setNewRoom(room);
    setEditingRoomId(room.id);
    setShowAddRoomModal(true);
  };

  const handleRemoveRoom = (id: string) => {
    if (confirm('Are you sure you want to remove this room? This action cannot be undone.')) {
      setLocalGeneralSettings(prev => ({
        ...prev,
        rooms: prev.rooms.filter(room => room.id !== id),
      }));
    }
  };

  const handleToggleRoomBookable = (id: string, isBookable: boolean) => {
    setLocalGeneralSettings(prev => ({
      ...prev,
      rooms: prev.rooms.map(room =>
        room.id === id ? { ...room, isBookable: isBookable } : room
      ),
    }));
  };

  const resetRoomForm = () => {
    setNewRoom({ name: '', capacity: 1, isBookable: true });
    setEditingRoomId(null);
  };


  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, generalApp: localGeneralSettings, vatRate: localVatRate }));
    alert('General Application Settings saved successfully!');
  };

  const handleBackup = () => {
    const data = { 
        customers, services, employees, invoices, appointments, expenses, 
        settings: { ...settings, generalApp: localGeneralSettings, vatRate: localVatRate }, 
        memberships 
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `zenith-spa-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleRestore = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = JSON.parse(e.target?.result as string);
          if (data.customers && data.settings) {
            alert("Restoring data is a premium feature. For now, we've just loaded it to console.");
            console.log("Restored data:", data);
            // In a real app, you would dispatch actions to update all contexts here
            // setCustomers(data.customers);
            // setServices(data.services);
            // etc.
          } else { throw new Error("Invalid backup file format"); }
        } catch (error) {
          alert("Failed to restore data. The file might be corrupted or in the wrong format.");
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">General Settings</h2>

      <Card title="System Preferences" icon={<SettingsIcon size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div>
            <label className="block text-sm font-medium mb-1">VAT / Tax Rate (%)</label>
            <input type="number" name="vatRate" value={localVatRate} onChange={handleVatRateChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Default Currency Symbol</label>
            <input type="text" name="defaultCurrencySymbol" value={localGeneralSettings.defaultCurrencySymbol} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Time Zone</label>
            <select name="timeZone" value={localGeneralSettings.timeZone} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
              <option value="America/Los_Angeles">America/Los_Angeles (GMT-7)</option>
              <option value="America/New_York">America/New_York (GMT-4)</option>
              <option value="Europe/London">Europe/London (GMT+1)</option>
              <option value="Asia/Kolkata">Asia/Kolkata (GMT+5:30)</option>
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Language</label>
            <select name="language" value={localGeneralSettings.language} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600">
              <option value="English">English</option>
              <option value="Spanish">Spanish</option>
              <option value="Hindi">Hindi</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <ToggleSwitch
              label="Prices are Tax Inclusive"
              description="If enabled, prices entered for services/products already include VAT/Tax. If disabled, VAT/Tax will be added on top of the prices."
              name="isTaxInclusive"
              checked={localGeneralSettings.isTaxInclusive}
              onChange={(checked) => setLocalGeneralSettings(prev => ({ ...prev, isTaxInclusive: checked }))}
            />
          </div>
        </div>
      </Card>

      <Card title="Appointment Defaults" icon={<CalendarClock size={20} />}>
        <div>
          <label className="block text-sm font-medium mb-1">Default Appointment Duration (minutes)</label>
          <input type="number" name="appointmentDefaultDurationMinutes" value={localGeneralSettings.appointmentDefaultDurationMinutes} onChange={handleNumberInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
        </div>
      </Card>

      <Card title="Invoice Customization" icon={<ReceiptText size={20} />}>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          <div>
            <label className="block text-sm font-medium mb-1">Invoice Prefix</label>
            <input type="text" name="invoicePrefix" value={localGeneralSettings.invoicePrefix} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Next Invoice Number</label>
            <input type="number" name="nextInvoiceNumber" value={localGeneralSettings.nextInvoiceNumber} onChange={handleNumberInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
          </div>
        </div>
      </Card>

      <Card title="Room Management" icon={<DoorOpen size={20} />}>
        <div className="mb-4 text-right">
          <button onClick={() => setShowAddRoomModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2 ml-auto">
            <Plus size={20} /><span>Add Room</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Name</th>
                <th className="p-2">Capacity</th>
                <th className="p-2">Bookable</th>
                <th className="p-2 text-center">Actions</th>
              </tr>
            </thead>
            <tbody>
              {localGeneralSettings.rooms.length > 0 ? (
                localGeneralSettings.rooms.map(room => (
                  <tr key={room.id} className="border-b dark:border-gray-700">
                    <td className="p-2 font-medium">{room.name}</td>
                    <td className="p-2">{room.capacity}</td>
                    <td className="p-2">
                        <ToggleSwitch
                            label=""
                            name={`room-bookable-${room.id}`}
                            checked={room.isBookable}
                            onChange={(checked) => handleToggleRoomBookable(room.id, checked)}
                        />
                    </td>
                    <td className="p-2 text-center">
                      <button onClick={() => handleEditRoom(room)} className="text-blue-500 hover:text-blue-700 mr-2" title="Edit Room">
                        <Edit size={20} />
                      </button>
                      <button onClick={() => handleRemoveRoom(room.id)} className="text-red-500 hover:text-red-700" title="Remove Room">
                        <Trash2 size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={4} className="p-4 text-center text-gray-500">No rooms configured yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Card>

      <Card title="Global Notification Preferences" icon={<BellRing size={20} />}>
        <ToggleSwitch
          label="Enable All Global Notifications"
          description="Controls all automated SMS, Email, and WhatsApp notifications configured in Automation Settings."
          name="enableGlobalNotifications"
          checked={localGeneralSettings.enableGlobalNotifications}
          onChange={(checked) => setLocalGeneralSettings(prev => ({ ...prev, enableGlobalNotifications: checked }))}
        />
      </Card>

      <Card title="Database Management" icon={<Database size={20} />}>
        <p className="mb-4 text-gray-700 dark:text-gray-300">Backup or restore your application data. Backups include all customers, services, employees, invoices, appointments, expenses, and settings.</p>
        <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4">
          <button onClick={handleBackup} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 flex items-center justify-center space-x-2">
            <Database size={20} /><span>Backup Data</span>
          </button>
          <label className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 cursor-pointer flex items-center justify-center space-x-2">
            <UploadCloud size={20} /><span>Restore Data</span>
            <input type="file" accept=".json" onChange={handleRestore} className="hidden" />
          </label>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save General Settings
        </button>
      </div>

      {/* Add/Edit Room Modal */}
      {showAddRoomModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
            <h3 className="text-xl font-bold mb-4">{editingRoomId ? 'Edit Room' : 'Add New Room'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Room Name</label>
                <input type="text" name="name" value={newRoom.name} onChange={handleRoomInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Capacity (e.g., number of beds/people)</label>
                <input type="number" name="capacity" value={newRoom.capacity} onChange={handleRoomInputChange} min="1" className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <label className="flex items-center space-x-2">
                <input type="checkbox" name="isBookable" checked={newRoom.isBookable} onChange={handleRoomInputChange} className="form-checkbox h-5 w-5 text-teal-600" />
                <span className="ml-2 text-gray-700 dark:text-gray-300">Is Bookable?</span>
              </label>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button onClick={() => { setShowAddRoomModal(false); resetRoomForm(); }} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
              <button onClick={handleAddOrUpdateRoom} className="px-4 py-2 bg-teal-600 text-white rounded-lg">{editingRoomId ? 'Update Room' : 'Add Room'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GeneralAppSettings;