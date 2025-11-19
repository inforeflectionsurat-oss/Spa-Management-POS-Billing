export interface ServiceCategory {
  id: string;
  name: string;
  color?: string; // Hex color for badge
  icon?: string; // Lucide icon name or base64
  order?: number; // For drag and drop reordering
}

export interface ServiceSubCategory {
  id: string;
  categoryId: string;
  name: string;
  order?: number;
}

export interface ProductCategory { // New for products
  id: string;
  name: string;
}

export interface ConsumableItem {
  productId: string;
  quantity: number; // Quantity of this product consumed by the service
}

export interface Service {
  id: string;
  name: string;
  price: number; // This will be sellingPrice for products
  type: 'service' | 'product' | 'package';
  // Service specific fields
  categoryId?: string; // For services
  subCategoryId?: string; // For services
  defaultDurationMinutes?: number; // New field for service-specific duration
  commissionType?: 'percentage' | 'fixed'; // New field
  commissionValue?: number; // 0.0-1.0 for percentage, absolute value for fixed // New field
  roomRequired?: boolean; // New field
  description?: string; // New field
  imageUrl?: string | null; // For services & products // New field
  taxRate?: number; // Individual tax rate for service/product, overrides global VAT // New field
  isActive: boolean; // For soft delete // New field
  consumables?: ConsumableItem[]; // For services that consume products // New field

  // Product specific fields
  productCategoryId?: string; // Use separate category for products // New field
  supplier?: string; // New field
  purchasePrice?: number; // New field
  stock?: number;
  reorderLevel?: number; // New field for inventory
  barcodeValue?: string; // New field
  unit?: string; // e.g., 'ml', 'gm', 'pcs' // New field
  expiryDate?: string | null; // YYYY-MM-DD // New field

  packageItems?: string[]; // Array of service/product IDs for packages
}

export interface EmployeeAttendance {
  date: string; // YYYY-MM-DD
  status: 'Present' | 'Absent' | 'Late' | 'Leave';
  checkInTime?: string; // HH:MM (24-hour format)
  checkOutTime?: string; // HH:MM (24-hour format)
}

export interface EmployeeLeaveApplication {
  id: string;
  type: 'Casual' | 'Sick' | 'Annual';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  reason: string;
  status: 'Pending' | 'Approved' | 'Rejected';
}

export interface Employee {
  id: string;
  name: string;
  phone: string;
  email: string; // New field
  gender: 'Male' | 'Female' | 'Other' | ''; // New field
  address: string; // New field
  designation: string; // New field
  profilePhoto: string | null; // New field (base64 or URL)
  employmentType: 'commission' | 'salaried';
  commissionRate?: number; // 0.0 - 1.0 for commission-based
  salary?: number; // Monthly salary for salaried
  attendanceRecords: EmployeeAttendance[];
  leaveBalance: {
    sick: number;
    casual: number;
    annual: number;
    [key: string]: number; // Allow for other leave types
  };
  leaveApplications: EmployeeLeaveApplication[];
}

export interface Customer {
  id: string;
  name: string;
  phone: string;
  email: string; // New field
  dob: string | null; // YYYY-MM-DD, New field
  gender: 'Male' | 'Female' | 'Other' | ''; // New field
  notes: string; // New field
  medicalHistory: string; // New field
  photos: string[]; // Array of base64/URLs for customer photos, New field
  referralSource: string; // New field
  loyaltyPoints: number;
  isMember: boolean;
  membershipId?: string;
  membershipExpiry?: string; // ISO string
  membershipNumber?: string;
}

export interface InvoiceItem {
  serviceId: string;
  employeeId: string; // Employee who performed the service
  price: number;
}

export interface Invoice {
  id: string;
  customerId: string | null; // Null for guest customers
  customerName: string;
  items: InvoiceItem[];
  subtotal: number;
  discount: number;
  taxAmount: number;
  total: number;
  date: string; // ISO string
  paymentMode: 'cash' | 'card' | 'upi' | 'credit';
}

export interface Appointment {
  id: string;
  customerId: string;
  serviceId: string;
  employeeId: string;
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  recurrenceId?: string; // To group recurring appointments
  status: 'Scheduled' | 'Confirmed' | 'Completed' | 'Cancelled' | 'No-Show' | 'Blocked'; // New field
  room: string | null; // New field
  therapistNotes: string | null; // New field
  aftercareInstructions: string | null; // New field
}

export interface Expense {
  id: string;
  description: string;
  payee: string;
  amount: number;
  date: string; // ISO string
  category: 'Supplies' | 'Rent' | 'Utilities' | 'Marketing' | 'Salaries' | 'Other';
}

export interface Membership {
  id: string;
  name: string;
  price: number;
  durationMonths: number;
  benefits: string[];
}

export interface MembershipUsage {
  id: string;
  customerId: string;
  date: string; // ISO string
  serviceDescription: string;
  therapistId: string;
  room: string;
  durationHours: number;
}

export interface User {
  id: string;
  name: string;
  email: string;
  role: string; // Name of the role
  isActive: boolean;
}

export type PermissionLevel = 'none' | 'read' | 'write';

export interface Role {
  id: string;
  name: string;
  permissions: {
    dashboard: PermissionLevel;
    billing: PermissionLevel;
    appointments: PermissionLevel;
    customers: PermissionLevel;
    services: PermissionLevel;
    employees: PermissionLevel;
    memberships: PermissionLevel;
    expenses: PermissionLevel;
    reports: PermissionLevel;
    settings: PermissionLevel;
    [key: string]: PermissionLevel; // Allow for future modules
  };
}

export interface BusinessHour {
  day: string;
  isOpen: boolean;
  openTime?: string;
  closeTime?: string;
}

export interface Holiday {
  id: string;
  date: string; // YYYY-MM-DD
  name: string;
}

export interface CompanyDetailsSettings {
  spaName: string;
  logo: string | null;
  addressLine1: string;
  addressLine2: string;
  city: string;
  state: string;
  zipCode: string;
  phone: string;
  email: string;
  businessHours: BusinessHour[];
  holidays: Holiday[];
  gstin: string;
  taxRegistrationNumber: string;
  businessLicenseNumber: string;
  digitalSignatureImage: string | null;
  primaryBrandColor: string;
}

export interface UserProfileSettings {
  userName: string;
  userEmail: string;
  userPhone: string;
  userRoles: string[];
  loginHistory: { date: string; ipAddress: string; }[];
}

export interface UserRoleManagementSettings {
  users: User[];
  roles: Role[];
  passwordResetEnabled: boolean;
  twoFactorAuthEnabled: boolean;
}

export interface Room { // New interface for rooms
  id: string;
  name: string;
  capacity: number; // e.g., number of people or beds
  isBookable: boolean;
}

export interface GeneralAppSettings {
  defaultCurrencySymbol: string;
  timeZone: string;
  language: string;
  appointmentDefaultDurationMinutes: number;
  invoicePrefix: string;
  nextInvoiceNumber: number;
  enableGlobalNotifications: boolean;
  rooms: Room[]; // New field for room management
  isTaxInclusive: boolean; // New field for tax calculation preference
}

export interface ThermalPrintSettings {
  printTerms: boolean;
  printCompanyDetails: boolean;
  printItemDescription: boolean;
  printTaxableAmount: boolean;
  showHSN: boolean;
  showCashReceived: boolean;
  companyLogo: string | null;
  showGoogleReviewsQR: boolean;
  showPaymentQR: boolean;
  orgNameFontSize: number;
  companyNameFontSize: number;
  selectedPrinter: string;
  notes: string;
}

export interface BarcodeProductLink {
  productId: string;
  barcodeValue: string;
}

export interface BarcodeSettings {
  barcodeFormat: 'CODE128' | 'CODE39' | 'EAN13';
  defaultLabelSize: 'small' | 'medium' | 'large';
  productBarcodes: BarcodeProductLink[];
}

export interface SignatureSettings {
  defaultInvoiceSignature: string | null;
  enableMandatoryServiceNotes: boolean;
  defaultServiceNotes: string;
  defaultTherapistNotes: string;
  defaultTermsAndConditions: string;
  defaultConsentFormTemplate: string | null; // PDF or image base64
  requireDigitalSignatureOnConsent: boolean;
}

export interface ReminderConfig {
  enabled: boolean;
  deliveryChannels: { sms: boolean; email: boolean; whatsapp: boolean; };
  timing: string; // e.g., "24 hours before", "1 day after"
  messageTemplate: string;
}

export interface AutomationSettings {
  appointmentConfirmation: ReminderConfig;
  preArrivalReminder: ReminderConfig;
  followUpMessage: ReminderConfig;
  paymentDueNotification: ReminderConfig;
  birthdayWishes: ReminderConfig;
  anniversaryWishes: ReminderConfig;
  aiMarketingSmsPrompt: string;
  onlineBookingEnabled: boolean;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountName?: string;
  accountNumber: string;
  ifscCode: string;
  branchName?: string;
  swiftBic?: string;
}

export interface SwipeWalletTransaction {
  id: string;
  date: string;
  type: 'recharge' | 'redemption' | 'payment';
  amount: number;
}

export interface BanksPaymentSettings {
  bankAccounts: BankAccount[];
  autoBankSelectionEnabled: boolean;
  swipeWalletBalance: number;
  swipeWalletTransactions: SwipeWalletTransaction[];
}

// Base interface for all integrations
export interface Integration {
  id: string;
  name: string;
  enabled: boolean;
}

// Extend Integration for specific types
export interface TallyIntegration extends Integration {
  autoExportFinancialData: boolean;
  lastSyncDate?: string; // ISO string
}

export interface NEExtensions {
  description: string;
  marketplaceLink: string;
}

export interface ShopifyIntegration extends Integration {
  storeUrl: string;
  productSyncEnabled: boolean;
  orderTrackingEnabled: boolean;
}

// Fix: Make APIAndWebhooks extend Integration
export interface APIAndWebhooks extends Integration {
  apiKey: string;
  webhooks: { id: string; url: string; event: string; }[];
}

export interface WhatsAppIntegration extends Integration {
  defaultTemplates: string;
}

export interface PaymentGatewayConfig extends Integration {
  id: string; // Added id for consistency
  apiKey?: string;
  secretKey?: string;
}

export interface PaymentGatewayIntegration {
  razorpay: PaymentGatewayConfig;
  stripe: PaymentGatewayConfig;
  cashfree: PaymentGatewayConfig;
  paytm: PaymentGatewayConfig;
  phonepe: PaymentGatewayConfig;
  onlineDepositsEnabled: boolean;
  autoPaymentMatchingEnabled: boolean;
}

export interface GoogleCalendarIntegration extends Integration {}
export interface GoogleAnalyticsIntegration extends Integration {
  trackingId?: string;
}
export interface EmailSmtpIntegration extends Integration {
  server?: string;
  port?: number;
  username?: string;
  // Note: Password would be handled securely, not stored directly in frontend settings
}

export interface IntegrationsSettings {
  tallyIntegration: TallyIntegration;
  neExtensions: NEExtensions; // This is not an Integration, it's just info
  shopifyIntegration: ShopifyIntegration;
  apiAndWebhooks: APIAndWebhooks;
  whatsappIntegration: WhatsAppIntegration;
  paymentGatewayIntegration: PaymentGatewayIntegration;
  googleCalendarIntegration: GoogleCalendarIntegration;
  googleAnalyticsIntegration: GoogleAnalyticsIntegration;
  emailSmtpIntegration: EmailSmtpIntegration;
}

export interface SocialLinksSettings {
  instagramUrl: string;
  facebookUrl: string;
  whatsappLink: string;
  websiteUrl: string;
  autoAttachOnInvoiceFooter: boolean;
  autoAttachOnSmsWhatsapp: boolean;
}

export interface AppSettings {
  vatRate: number;
  companyDetails: CompanyDetailsSettings;
  userProfile: UserProfileSettings;
  userRoleManagement: UserRoleManagementSettings;
  generalApp: GeneralAppSettings;
  thermalPrint: ThermalPrintSettings;
  barcode: BarcodeSettings;
  signaturesNotesLegal: SignatureSettings;
  automation: AutomationSettings;
  banksPayment: BanksPaymentSettings;
  integrations: IntegrationsSettings;
  socialLinks: SocialLinksSettings;
}