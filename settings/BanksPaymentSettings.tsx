import React, { useState } from 'react';
import Card from '../components/Card';
import { useAppContext } from '../contexts/AppContext';
import { Banknote, CreditCard, Plus, Trash2, Wallet } from 'lucide-react';
import type { BanksPaymentSettings as BanksPaymentSettingsType, BankAccount } from '../types';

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

const BanksPaymentSettings: React.FC = () => {
  const { settings, setSettings } = useAppContext();
  const [localBanksPaymentSettings, setLocalBanksPaymentSettings] = useState<BanksPaymentSettingsType>(settings.banksPayment);
  
  const [showAddBankModal, setShowAddBankModal] = useState(false);
  const [newBankAccount, setNewBankAccount] = useState<Omit<BankAccount, 'id'>>({
    bankName: '', accountName: '', accountNumber: '', ifscCode: '', branchName: '', swiftBic: ''
  });
  const [editingBankId, setEditingBankId] = useState<string | null>(null);

  const { defaultCurrencySymbol } = settings.generalApp;

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setNewBankAccount(prev => ({ ...prev, [name]: value }));
  };

  const handleAddOrUpdateBank = () => {
    if (!newBankAccount.bankName || !newBankAccount.accountNumber || !newBankAccount.ifscCode) {
      alert('Please fill in all required bank details.');
      return;
    }

    if (editingBankId) {
      setLocalBanksPaymentSettings(prev => ({
        ...prev,
        bankAccounts: prev.bankAccounts.map(ba =>
          ba.id === editingBankId ? { ...newBankAccount, id: editingBankId } : ba
        ),
      }));
    } else {
      setLocalBanksPaymentSettings(prev => ({
        ...prev,
        bankAccounts: [...prev.bankAccounts, { ...newBankAccount, id: `BA-${Date.now()}` }],
      }));
    }
    resetBankForm();
    setShowAddBankModal(false);
  };

  const handleEditBank = (bank: BankAccount) => {
    setNewBankAccount(bank);
    setEditingBankId(bank.id);
    setShowAddBankModal(true);
  };

  const handleRemoveBank = (id: string) => {
    if (confirm('Are you sure you want to remove this bank account?')) {
      setLocalBanksPaymentSettings(prev => ({
        ...prev,
        bankAccounts: prev.bankAccounts.filter(ba => ba.id !== id),
      }));
    }
  };

  const resetBankForm = () => {
    setNewBankAccount({ bankName: '', accountName: '', accountNumber: '', ifscCode: '', branchName: '', swiftBic: '' });
    setEditingBankId(null);
  };

  const handleSaveSettings = () => {
    setSettings(prev => ({ ...prev, banksPayment: localBanksPaymentSettings }));
    alert('Banks & Payment Settings saved successfully!');
  };

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold mb-4">Banks & Payment Settings</h2>

      <Card title="Bank Accounts" icon={<Banknote size={20} />}>
        <div className="mb-4 text-right">
          <button onClick={() => setShowAddBankModal(true)} className="bg-teal-600 text-white px-4 py-2 rounded-lg hover:bg-teal-700 flex items-center space-x-2 ml-auto">
            <Plus size={20} /><span>Add Bank Account</span>
          </button>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full text-left text-sm">
            <thead className="border-b dark:border-gray-600">
              <tr>
                <th className="p-2">Bank Name</th>
                <th className="p-2">Account Name</th>
                <th className="p-2">Account Number</th>
                <th className="p-2">IFSC Code</th>
                <th className="p-2">Actions</th>
              </tr>
            </thead>
            <tbody>
              {localBanksPaymentSettings.bankAccounts.length > 0 ? (
                localBanksPaymentSettings.bankAccounts.map(bank => (
                  <tr key={bank.id} className="border-b dark:border-gray-700">
                    <td className="p-2 font-medium">{bank.bankName}</td>
                    <td className="p-2">{bank.accountName || 'N/A'}</td>
                    <td className="p-2">{bank.accountNumber}</td>
                    <td className="p-2">{bank.ifscCode}</td>
                    <td className="p-2">
                      <button onClick={() => handleEditBank(bank)} className="text-blue-500 hover:text-blue-700 mr-2">Edit</button>
                      <button onClick={() => handleRemoveBank(bank.id)} className="text-red-500 hover:text-red-700">Remove</button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="p-4 text-center text-gray-500">No bank accounts added.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="mt-6">
          <ToggleSwitch
            label="Enable Auto Bank Selection for Invoices"
            description="Automatically select a bank account when generating invoices (e.g., based on payment type)."
            name="autoBankSelectionEnabled"
            checked={localBanksPaymentSettings.autoBankSelectionEnabled}
            onChange={(checked) => setLocalBanksPaymentSettings(prev => ({ ...prev, autoBankSelectionEnabled: checked }))}
          />
        </div>
      </Card>

      <Card title="Swipe Wallet" icon={<Wallet size={20} />}>
        <div className="space-y-4">
          <div className="flex justify-between items-center p-3 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            <span className="font-medium text-gray-800 dark:text-gray-200">Current Balance:</span>
            <span className="text-2xl font-bold text-teal-600 dark:text-teal-400">{defaultCurrencySymbol}{localBanksPaymentSettings.swipeWalletBalance.toFixed(2)}</span>
          </div>
          <div className="flex justify-between space-x-4">
            <button className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50">
              Recharge Wallet (Conceptual)
            </button>
            <button className="flex-1 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50">
              Redeem Balance (Conceptual)
            </button>
          </div>
          <h4 className="font-semibold text-gray-700 dark:text-gray-300 mt-4">Transaction History</h4>
          <div className="overflow-x-auto max-h-40 bg-gray-50 dark:bg-gray-900/50 rounded-lg">
            <table className="min-w-full text-left text-xs">
              <thead className="border-b dark:border-gray-600 sticky top-0 bg-gray-50 dark:bg-gray-900/50">
                <tr>
                  <th className="p-2">Date</th>
                  <th className="p-2">Type</th>
                  <th className="p-2 text-right">Amount</th>
                </tr>
              </thead>
              <tbody>
                {localBanksPaymentSettings.swipeWalletTransactions.length > 0 ? (
                  localBanksPaymentSettings.swipeWalletTransactions.map(tx => (
                    <tr key={tx.id} className="border-b dark:border-gray-700">
                      <td className="p-2">{new Date(tx.date).toLocaleDateString()}</td>
                      <td className="p-2 capitalize">{tx.type}</td>
                      <td className={`p-2 text-right ${tx.type === 'recharge' ? 'text-green-600' : 'text-red-600'}`}>{defaultCurrencySymbol}{tx.amount.toFixed(2)}</td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={3} className="p-4 text-center text-gray-500">No transactions recorded.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </Card>

      <div className="mt-6 text-right">
        <button onClick={handleSaveSettings} className="bg-teal-600 text-white px-6 py-2 rounded-lg font-semibold hover:bg-teal-700 transition-colors">
          Save Bank & Payment Settings
        </button>
      </div>

      {/* Add/Edit Bank Account Modal */}
      {showAddBankModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex justify-center items-center z-50">
          <div className="bg-white dark:bg-gray-800 p-6 rounded-lg w-full max-w-md shadow-xl">
            <h3 className="text-xl font-bold mb-4">{editingBankId ? 'Edit Bank Account' : 'Add New Bank Account'}</h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-1">Bank Name</label>
                <input type="text" name="bankName" value={newBankAccount.bankName} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Account Name (Optional)</label>
                <input type="text" name="accountName" value={newBankAccount.accountName || ''} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Account Number</label>
                <input type="text" name="accountNumber" value={newBankAccount.accountNumber} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">IFSC Code</label>
                <input type="text" name="ifscCode" value={newBankAccount.ifscCode} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">Branch Name</label>
                <input type="text" name="branchName" value={newBankAccount.branchName} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
              <div>
                <label className="block text-sm font-medium mb-1">SWIFT/BIC Code (Optional)</label>
                <input type="text" name="swiftBic" value={newBankAccount.swiftBic || ''} onChange={handleInputChange} className="w-full p-2 border rounded dark:bg-gray-700 dark:border-gray-600" />
              </div>
            </div>
            <div className="mt-6 flex justify-end space-x-4">
              <button onClick={() => { setShowAddBankModal(false); resetBankForm(); }} className="px-4 py-2 bg-gray-200 dark:bg-gray-600 rounded-lg">Cancel</button>
              <button onClick={handleAddOrUpdateBank} className="px-4 py-2 bg-teal-600 text-white rounded-lg">{editingBankId ? 'Update Bank' : 'Add Bank'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BanksPaymentSettings;