import React, { useMemo, useState } from 'react';
import { useAppContext } from '../contexts/AppContext';
import Card from '../components/Card';
import type { Invoice, Customer, Appointment, Service } from '../types';
import { TrendingUp, Users, UserCheck, Package, FileText, Banknote, Calendar, AlertTriangle, FlaskConical, History } from 'lucide-react';

type Period = 'today' | 'week' | 'month' | 'all';

const getFilteredDataByDate = <T extends { date: string }>(data: T[], period: Period, customStart: string, customEnd: string): T[] => {
    if (period === 'all' && !customStart) return data;
    
    let start: Date, end: Date;

    if (customStart) {
        start = new Date(customStart);
        start.setHours(0, 0, 0, 0);
        end = customEnd ? new Date(customEnd) : new Date();
        end.setHours(23, 59, 59, 999);
    } else {
        const now = new Date();
        end = now;
        const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        
        switch (period) {
            case 'today':
                start = todayStart;
                break;
            case 'week':
                start = new Date(todayStart);
                start.setDate(todayStart.getDate() - todayStart.getDay());
                break;
            case 'month':
                start = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
                break;
            default: // 'all' with no custom date
                return data;
        }
    }
   
    return data.filter(item => {
        const itemDate = new Date(item.date);
        return itemDate >= start && itemDate <= end;
    });
};


const Reports: React.FC = () => {
    const { invoices, employees, expenses, customers, services, appointments, settings } = useAppContext();
    const [period, setPeriod] = useState<Period>('all');
    const [customStartDate, setCustomStartDate] = useState('');
    const [customEndDate, setCustomEndDate] = useState('');

    const { defaultCurrencySymbol } = settings.generalApp;

    const filteredInvoices = useMemo(() => {
        return getFilteredDataByDate(invoices, period, customStartDate, customEndDate);
    }, [invoices, period, customStartDate, customEndDate]);
    
    const filteredAppointments = useMemo(() => {
        return getFilteredDataByDate(appointments, period, customStartDate, customEndDate);
    }, [appointments, period, customStartDate, customEndDate]);

    const handlePeriodChange = (p: Period) => {
        setPeriod(p);
        setCustomStartDate('');
        setCustomEndDate('');
    }

    const { profitAndLoss, salesOverview } = useMemo(() => {
        const totalRevenue = filteredInvoices.reduce((sum, inv) => sum + inv.total, 0);
        const totalTax = filteredInvoices.reduce((sum, inv) => sum + inv.taxAmount, 0);
        const totalDiscounts = filteredInvoices.reduce((sum, inv) => sum + inv.discount, 0);
        
        let totalCommission = 0;
        filteredInvoices.forEach(inv => {
            inv.items.forEach(item => {
                const service = services.find(s => s.id === item.serviceId);
                const employee = employees.find(e => e.id === item.employeeId);

                if (employee && employee.employmentType === 'commission' && service) {
                    // Use commission details from service if available, otherwise fallback to employee's general rate
                    const commissionRate = service.commissionType === 'percentage' 
                        ? (service.commissionValue ?? 0) 
                        : (service.commissionType === 'fixed' ? (service.commissionValue ?? 0) / service.price : (employee.commissionRate ?? 0));
                    
                    totalCommission += item.price * commissionRate;
                }
            });
        });

        const totalExpenses = expenses.reduce((sum, p) => sum + p.amount, 0);
        
        const netProfit = totalRevenue - totalCommission - totalExpenses - totalDiscounts; // Tax is part of revenue calculation for net profit

        const totalItemsSold = filteredInvoices.reduce((sum, inv) => sum + inv.items.length, 0);
        const averageInvoiceValue = filteredInvoices.length > 0 ? totalRevenue / filteredInvoices.length : 0;

        return {
            profitAndLoss: { totalRevenue, totalTax, totalDiscounts, totalCommission, totalExpenses, netProfit },
            salesOverview: { totalInvoices: filteredInvoices.length, totalItemsSold, averageInvoiceValue }
        };
    }, [filteredInvoices, employees, expenses, services]);
    
    const topSpendingCustomers = useMemo(() => {
        const customerTotals: Record<string, { customer: Customer | {id: string, name: string}; total: number }> = {};

        filteredInvoices.forEach(inv => {
            const id = inv.customerId || 'guest';
            if (!customerTotals[id]) {
                const customer = customers.find(c => c.id === inv.customerId) || { id: 'guest', name: inv.customerName };
                customerTotals[id] = { customer, total: 0 };
            }
            customerTotals[id].total += inv.total;
        });

        return Object.values(customerTotals)
            .sort((a, b) => b.total - a.total)
            .slice(0, 5);
    }, [filteredInvoices, customers]);
    
    const staffPerformance = useMemo(() => {
        const performance: { [key: string]: { name: string; commission: number; services: number; revenue: number } } = {};
        employees.forEach(emp => {
            performance[emp.id] = { name: emp.name, commission: 0, services: 0, revenue: 0 };
        });

        filteredInvoices.forEach(inv => {
            inv.items.forEach(item => {
                if(item.employeeId && performance[item.employeeId]) {
                    const employee = employees.find(e => e.id === item.employeeId);
                    const service = services.find(s => s.id === item.serviceId);
                    if (employee && service) {
                        if (employee.employmentType === 'commission') {
                            const commissionRate = service.commissionType === 'percentage' 
                                ? (service.commissionValue ?? 0) 
                                : (service.commissionType === 'fixed' ? (service.commissionValue ?? 0) / service.price : (employee.commissionRate ?? 0));
                            
                            performance[item.employeeId].commission += item.price * commissionRate;
                        }
                        performance[item.employeeId].services += 1;
                        performance[item.employeeId].revenue += item.price;
                    }
                }
            });
        });
        return Object.values(performance).sort((a, b) => b.revenue - a.revenue);
    }, [filteredInvoices, employees, services]);
    
    const productSalesReport = useMemo(() => {
        const productSales: Record<string, { name: string; quantity: number; revenue: number; purchaseCost: number }> = {};
        
        const productList = services.filter(s => s.type === 'product');
        productList.forEach(p => {
            productSales[p.id] = { name: p.name, quantity: 0, revenue: 0, purchaseCost: 0 };
        });

        filteredInvoices.forEach(inv => {
            inv.items.forEach(item => {
                const service = services.find(s => s.id === item.serviceId);
                if (service && service.type === 'product' && productSales[service.id]) {
                    productSales[service.id].quantity += 1;
                    productSales[service.id].revenue += item.price;
                    productSales[service.id].purchaseCost += (service.purchasePrice || 0);
                }
            });
        });
        return Object.values(productSales).filter(p => p.quantity > 0).sort((a,b) => b.quantity - a.quantity);
    }, [filteredInvoices, services]);

    const appointmentAnalytics = useMemo(() => {
        const totalAppointments = filteredAppointments.length;
    
        const serviceCounts = filteredAppointments.reduce((acc, apt) => {
            const service = services.find(s => s.id === apt.serviceId);
            if (service) {
                acc[service.name] = (acc[service.name] || 0) + 1;
            }
            return acc;
        }, {} as Record<string, number>);
    
        const topServices = Object.entries(serviceCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3);
            
        return { totalAppointments, topServices };
    }, [filteredAppointments, services]);
    
    const inventoryReport = useMemo(() => {
        // Use reorderLevel from each product
        const lowStockItems = services.filter(s => s.type === 'product' && typeof s.stock === 'number' && typeof s.reorderLevel === 'number' && s.stock <= s.reorderLevel && s.isActive);
        return { lowStockItems };
    }, [services]);

    const expiringProducts = useMemo(() => {
        const today = new Date();
        const next90Days = new Date();
        next90Days.setDate(today.getDate() + 90);

        return services.filter(s => 
            s.type === 'product' && 
            s.expiryDate && 
            s.isActive &&
            new Date(s.expiryDate) > today && 
            new Date(s.expiryDate) <= next90Days
        ).sort((a, b) => new Date(a.expiryDate!).getTime() - new Date(b.expiryDate!).getTime());
    }, [services]);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <h2 className="text-2xl font-bold">Analytics & Reports</h2>
                <div className="bg-white dark:bg-gray-800 p-2 rounded-lg shadow-md flex flex-wrap gap-2">
                    <div className="flex space-x-1">
                        {(['today', 'week', 'month', 'all'] as Period[]).map(p => (
                            <button key={p} onClick={() => handlePeriodChange(p)} className={`px-3 py-1 text-sm rounded-md capitalize transition-colors ${period === p && !customStartDate ? 'bg-teal-600 text-white' : 'bg-gray-200 dark:bg-gray-700 hover:bg-gray-300 dark:hover:bg-gray-600'}`}>
                                {p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : p}
                            </button>
                        ))}
                    </div>
                     <div className="flex items-center space-x-2 text-sm">
                        <input type="date" value={customStartDate} onChange={e => {setCustomStartDate(e.target.value); setPeriod('all');}} className="p-1 rounded bg-gray-200 dark:bg-gray-700" />
                        <span>to</span>
                        <input type="date" value={customEndDate} onChange={e => {setCustomEndDate(e.target.value); setPeriod('all');}} className="p-1 rounded bg-gray-200 dark:bg-gray-700" />
                    </div>
                </div>
            </div>

             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card title="Sales Overview" icon={<TrendingUp />}>
                    <div className="space-y-3">
                        <div className="flex justify-between items-baseline">
                            <span className="text-gray-500">Total Revenue</span>
                            <span className="text-2xl font-bold text-green-500">{defaultCurrencySymbol}{profitAndLoss.totalRevenue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <span className="text-gray-500">Total Invoices</span>
                            <span className="text-2xl font-bold">{salesOverview.totalInvoices}</span>
                        </div>
                         <div className="flex justify-between items-baseline">
                            <span className="text-gray-500">Items Sold</span>
                            <span className="text-2xl font-bold">{salesOverview.totalItemsSold}</span>
                        </div>
                        <div className="flex justify-between items-baseline">
                            <span className="text-gray-500">Avg. Invoice Value</span>
                            <span className="text-2xl font-bold">{defaultCurrencySymbol}{salesOverview.averageInvoiceValue.toFixed(2)}</span>
                        </div>
                    </div>
                </Card>
                <Card title="Profit & Loss Statement" icon={<FileText />}>
                    <div className="space-y-2">
                        <div className="flex justify-between"><span>Total Revenue:</span> <span className="font-semibold text-green-500">{defaultCurrencySymbol}{profitAndLoss.totalRevenue.toFixed(2)}</span></div>
                        <div className="font-medium mt-2 text-gray-500 dark:text-gray-400">Expenses:</div>
                        <div className="flex justify-between pl-2"><span>Discounts:</span> <span className="font-semibold text-yellow-500">-{defaultCurrencySymbol}{profitAndLoss.totalDiscounts.toFixed(2)}</span></div>
                        <div className="flex justify-between pl-2"><span>Commissions:</span> <span className="font-semibold text-red-500">-{defaultCurrencySymbol}{profitAndLoss.totalCommission.toFixed(2)}</span></div>
                        <div className="flex justify-between pl-2"><span>Business Expenses:</span> <span className="font-semibold text-red-500">-{defaultCurrencySymbol}{profitAndLoss.totalExpenses.toFixed(2)}</span></div>
                        <div className="flex justify-between text-lg pt-2 border-t mt-2"><strong>Net Profit:</strong> <strong className="text-blue-500">{defaultCurrencySymbol}{profitAndLoss.netProfit.toFixed(2)}</strong></div>
                    </div>
                </Card>
                <Card title="Top Spending Customers" icon={<Users />}>
                    <ul className="space-y-2">
                        {topSpendingCustomers.map(({customer, total}) => (
                            <li key={customer.id} className="flex justify-between items-center text-sm p-2 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                                <span>{customer.name}</span>
                                <span className="font-bold text-teal-500">{defaultCurrencySymbol}{total.toFixed(2)}</span>
                            </li>
                        ))}
                         {topSpendingCustomers.length === 0 && <p className="text-sm text-gray-500">No customer data for this period.</p>}
                    </ul>
                </Card>
                 <Card title="Revenue by Payment" icon={<Banknote />}>
                    <div className="space-y-2">
                         {Object.entries(invoices.reduce((acc, inv) => {
                            acc[inv.paymentMode] = (acc[inv.paymentMode] || 0) + inv.total;
                            return acc;
                        }, {} as Record<Invoice['paymentMode'], number>)).map(([method, total]) => (
                            <div key={method} className="flex justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded-md text-sm">
                                <span className="capitalize">{method}</span>
                                <span className="font-semibold">{defaultCurrencySymbol}{(total as number).toFixed(2)}</span>
                            </div>
                        ))}
                    </div>
                </Card>
            </div>
            
             <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card title="Appointment Analytics" icon={<Calendar />}>
                    <div className="flex justify-between items-baseline mb-4">
                        <span className="text-gray-500 dark:text-gray-400">Total Appointments</span>
                        <span className="text-2xl font-bold text-blue-500">{appointmentAnalytics.totalAppointments}</span>
                    </div>
                    <h4 className="font-semibold mb-2 text-gray-700 dark:text-gray-300">Top Booked Services</h4>
                    {appointmentAnalytics.topServices.length > 0 ? (
                        <ul className="space-y-2 text-sm">
                            {appointmentAnalytics.topServices.map(([name, count]) => (
                                <li key={name} className="flex justify-between p-2 bg-gray-50 dark:bg-gray-700/50 rounded-md">
                                    <span>{name}</span>
                                    <span className="font-semibold">{count} bookings</span>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">No appointment data for this period.</p>
                    )}
                </Card>
                <Card title="Low Stock Alerts" icon={<AlertTriangle className="text-yellow-500" />}>
                     {inventoryReport.lowStockItems.length > 0 ? (
                        <div className="overflow-x-auto max-h-60">
                            <table className="w-full text-left text-sm">
                                <thead className="border-b dark:border-gray-600">
                                    <tr><th className="p-2">Product</th><th className="p-2 text-right">Stock Left</th><th className="p-2 text-right">Reorder Level</th></tr>
                                </thead>
                                <tbody>
                                {inventoryReport.lowStockItems.map(item => (
                                    <tr key={item.id} className="border-b dark:border-gray-700">
                                        <td className="p-2">{item.name}</td>
                                        <td className="p-2 text-right font-bold text-red-500">{item.stock}</td>
                                        <td className="p-2 text-right">{item.reorderLevel}</td>
                                    </tr>
                                ))}
                                </tbody>
                            </table>
                        </div>
                    ) : (
                        <p className="text-sm text-gray-500 dark:text-gray-400">All products are well-stocked.</p>
                    )}
                </Card>
            </div>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                 <Card title="Staff Performance" icon={<UserCheck />}>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b dark:border-gray-600">
                                <tr>
                                    <th className="p-2">Employee</th>
                                    <th className="p-2 text-right">Revenue Gen.</th>
                                    <th className="p-2 text-right">Services</th>
                                    <th className="p-2 text-right">Commission</th>
                                </tr>
                            </thead>
                            <tbody>
                                {staffPerformance.map(emp => (
                                    <tr key={emp.name} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-2 font-medium">{emp.name}</td>
                                        <td className="p-2 text-right font-semibold text-green-600 dark:text-green-400">{defaultCurrencySymbol}{emp.revenue.toFixed(2)}</td>
                                        <td className="p-2 text-right">{emp.services}</td>
                                        <td className="p-2 text-right">{defaultCurrencySymbol}{emp.commission.toFixed(2)}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </Card>
                <Card title="Product Sales (Inventory)" icon={<Package />}>
                     <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b dark:border-gray-600 sticky top-0 bg-white dark:bg-gray-800">
                                <tr>
                                    <th className="p-2">Product</th>
                                    <th className="p-2 text-right">Qty Sold</th>
                                    <th className="p-2 text-right">Revenue</th>
                                    <th className="p-2 text-right">Purchase Cost</th>
                                    <th className="p-2 text-right">Profit</th>
                                </tr>
                            </thead>
                            <tbody>
                                {productSalesReport.map(prod => (
                                    <tr key={prod.name} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-2 font-medium">{prod.name}</td>
                                        <td className="p-2 text-right">{prod.quantity}</td>
                                        <td className="p-2 text-right font-semibold text-green-600 dark:text-green-400">{defaultCurrencySymbol}{prod.revenue.toFixed(2)}</td>
                                        <td className="p-2 text-right">{defaultCurrencySymbol}{prod.purchaseCost.toFixed(2)}</td>
                                        <td className="p-2 text-right font-semibold text-blue-600 dark:text-blue-400">{defaultCurrencySymbol}{(prod.revenue - prod.purchaseCost).toFixed(2)}</td>
                                    </tr>
                                ))}
                                {productSalesReport.length === 0 && (
                                    <tr>
                                        <td colSpan={5} className="text-center p-4 text-gray-500">No products sold in this period.</td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </Card>
            </div>
            
            <Card title="Expiring Products" icon={<FlaskConical className="text-orange-500" />}>
                {expiringProducts.length > 0 ? (
                    <div className="overflow-x-auto max-h-60">
                        <table className="w-full text-left text-sm">
                            <thead className="border-b dark:border-gray-600">
                                <tr><th className="p-2">Product</th><th className="p-2 text-right">Expiry Date</th><th className="p-2 text-right">Stock</th></tr>
                            </thead>
                            <tbody>
                                {expiringProducts.map(item => (
                                    <tr key={item.id} className="border-b dark:border-gray-700">
                                        <td className="p-2">{item.name}</td>
                                        <td className="p-2 text-right font-bold text-orange-500">{item.expiryDate ? new Date(item.expiryDate).toLocaleDateString() : 'N/A'}</td>
                                        <td className="p-2 text-right">{item.stock}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                ) : (
                    <p className="text-sm text-gray-500 dark:text-gray-400">No products expiring in the next 90 days.</p>
                )}
            </Card>

            <Card title="Attendance History (Summary)" icon={<History />}>
                <p className="text-gray-600 dark:text-gray-400 mb-4">Summary of employee attendance for the selected period.</p>
                <div className="overflow-x-auto max-h-80">
                    <table className="w-full text-left text-sm">
                        <thead className="border-b dark:border-gray-600 sticky top-0 bg-white dark:bg-gray-800">
                            <tr>
                                <th className="p-2">Employee</th>
                                <th className="p-2 text-center">Present</th>
                                <th className="p-2 text-center">Late</th>
                                <th className="p-2 text-center">Absent</th>
                                <th className="p-2 text-center">Leave</th>
                            </tr>
                        </thead>
                        <tbody>
                            {employees.map(employee => {
                                const employeeAttendance = getFilteredDataByDate(employee.attendanceRecords, period, customStartDate, customEndDate);
                                const presentCount = employeeAttendance.filter(a => a.status === 'Present').length;
                                const lateCount = employeeAttendance.filter(a => a.status === 'Late').length;
                                const absentCount = employeeAttendance.filter(a => a.status === 'Absent').length;
                                const leaveCount = employeeAttendance.filter(a => a.status === 'Leave').length;

                                return (
                                    <tr key={employee.id} className="border-b dark:border-gray-700 hover:bg-gray-50 dark:hover:bg-gray-700/50">
                                        <td className="p-2 font-medium">{employee.name}</td>
                                        <td className="p-2 text-center">{presentCount}</td>
                                        <td className="p-2 text-center">{lateCount}</td>
                                        <td className="p-2 text-center">{absentCount}</td>
                                        <td className="p-2 text-center">{leaveCount}</td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
};

export default Reports;