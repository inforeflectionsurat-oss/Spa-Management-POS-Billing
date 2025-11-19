import React from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import Header from './components/Header';
import Dashboard from './pages/Dashboard';
import Billing from './pages/Billing';
import Appointments from './pages/Appointments';
import Customers from './pages/Customers';
import Services from './pages/Services';
import Employees from './pages/Employees';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import EmployeeSelfService from './pages/EmployeeSelfService'; // Import the new component

// Import new settings components
import CompanyProfileSettings from './settings/CompanyProfileSettings';
import UserProfileSettings from './settings/UserProfileSettings';
import UserRoleManagement from './settings/UserRoleManagement';
import GeneralAppSettings from './settings/GeneralAppSettings';
import ThermalPrintSettings from './settings/ThermalPrintSettings';
import BarcodeSettings from './settings/BarcodeSettings';
import SignaturesNotesLegal from './settings/SignaturesNotesLegal';
import AutoReminders from './settings/AutoReminders';
import BanksPaymentSettings from './settings/BanksPaymentSettings';
import IntegrationsSettings from './settings/IntegrationsSettings';
import SocialLinksSettings from './settings/SocialLinksSettings';


import Expenses from './pages/Expenses';
import Memberships from './pages/Memberships';
import MembershipActivity from './pages/MembershipActivity';

const App: React.FC = () => {
  return (
    <HashRouter>
      <div className="flex h-screen bg-gray-100 dark:bg-gray-900 text-gray-800 dark:text-gray-200">
        <Sidebar />
        <div className="flex-1 flex flex-col overflow-hidden">
          <Header />
          <main className="flex-1 overflow-x-hidden overflow-y-auto bg-gray-100 dark:bg-gray-900 p-4 sm:p-6">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/billing" element={<Billing />} />
              <Route path="/appointments" element={<Appointments />} />
              <Route path="/customers" element={<Customers />} />
              <Route path="/services" element={<Services />} />
              <Route path="/employees" element={<Employees />} />
              <Route path="/memberships" element={<Memberships />} />
              <Route path="/membership-activity" element={<MembershipActivity />} />
              <Route path="/expenses" element={<Expenses />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/employee-self-service" element={<EmployeeSelfService />} /> {/* New ESS Route */}
              
              {/* Nested routes for Settings */}
              <Route path="/settings" element={<Settings />}>
                <Route index element={<Navigate to="company-profile" replace />} /> {/* Default sub-route */}
                <Route path="company-profile" element={<CompanyProfileSettings />} />
                <Route path="user-profile" element={<UserProfileSettings />} />
                <Route path="user-role-management" element={<UserRoleManagement />} />
                <Route path="general-app-settings" element={<GeneralAppSettings />} />
                <Route path="thermal-print-settings" element={<ThermalPrintSettings />} />
                <Route path="barcode-settings" element={<BarcodeSettings />} />
                <Route path="signatures-notes-legal" element={<SignaturesNotesLegal />} />
                <Route path="automation-settings" element={<AutoReminders />} />
                <Route path="banks-payment-settings" element={<BanksPaymentSettings />} />
                <Route path="integrations-settings" element={<IntegrationsSettings />} />
                <Route path="social-links-settings" element={<SocialLinksSettings />} />
              </Route>
            </Routes>
          </main>
        </div>
      </div>
    </HashRouter>
  );
};

export default App;