import React, { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { Building, User, Users, Settings as SettingsIcon, Printer, QrCode, ClipboardEdit, BellRing, Banknote, Puzzle, Share2, Info, Timer, CalendarDays, Key, DollarSign, FileText, Globe } from 'lucide-react';

const settingsNavItems = [
  {
    category: 'Profile',
    icon: Info,
    items: [
      { to: 'company-profile', label: 'Company Profile', icon: Building },
      { to: 'user-profile', label: 'User Profile', icon: User },
    ],
  },
  {
    category: 'Access',
    icon: Key,
    items: [
      { to: 'user-role-management', label: 'User & Role Management', icon: Users },
    ],
  },
  {
    category: 'General',
    icon: SettingsIcon,
    items: [
      { to: 'general-app-settings', label: 'General Settings', icon: Globe },
    ],
  },
  {
    category: 'Hardware & Print',
    icon: Printer,
    items: [
      { to: 'thermal-print-settings', label: 'Thermal Print Settings', icon: Printer },
      { to: 'barcode-settings', label: 'Barcode Settings', icon: QrCode },
    ],
  },
  {
    category: 'Legal & Notes',
    icon: ClipboardEdit,
    items: [
      { to: 'signatures-notes-legal', label: 'Signatures, Notes & Legal', icon: FileText },
    ],
  },
  {
    category: 'Automation',
    icon: BellRing,
    items: [
      { to: 'automation-settings', label: 'Auto Reminders', icon: Timer },
    ],
  },
  {
    category: 'Payments',
    icon: Banknote,
    items: [
      { to: 'banks-payment-settings', label: 'Banks & Payment Settings', icon: DollarSign },
    ],
  },
  {
    category: 'Connectivity',
    icon: Puzzle,
    items: [
      { to: 'integrations-settings', label: 'Integrations', icon: Puzzle },
      { to: 'social-links-settings', label: 'Social Links', icon: Share2 },
    ],
  },
];

const Settings: React.FC = () => {
  const location = useLocation();

  const baseLinkClasses = "flex items-center px-4 py-2 rounded-lg transition-colors duration-200 text-gray-700 dark:text-gray-300 hover:bg-teal-100 dark:hover:bg-gray-700";
  const activeLinkClasses = "bg-teal-600 text-white dark:bg-teal-700 dark:text-white hover:bg-teal-600 dark:hover:bg-teal-700";

  return (
    <div className="flex h-full bg-gray-100 dark:bg-gray-900">
      {/* Settings Sidebar */}
      <aside className="w-64 bg-white dark:bg-gray-800 border-r border-gray-200 dark:border-gray-700 flex-shrink-0 flex flex-col p-4 overflow-y-auto">
        <h2 className="text-2xl font-bold mb-6 text-gray-800 dark:text-gray-100">Settings</h2>
        <nav className="space-y-4">
          {settingsNavItems.map((group, index) => (
            <div key={index} className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2 px-4">{group.category}</h3>
              {group.items.map(item => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `${baseLinkClasses} ${isActive ? activeLinkClasses : ''}`
                  }
                >
                  <item.icon className="w-5 h-5 mr-3" />
                  <span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
      </aside>

      {/* Settings Content */}
      <div className="flex-1 overflow-x-hidden overflow-y-auto p-6">
        <Outlet /> {/* Renders the matched sub-route component */}
      </div>
    </div>
  );
};

export default Settings;