require('dotenv').config();
const { sequelize, User, Sale, Lead, Target, Customer, Attendance } = require('../models');
const logger = require('./logger');

const regions = ['North', 'South', 'East', 'West', 'Central'];
const teams = ['Alpha', 'Beta', 'Gamma', 'Delta'];
const categories = ['Software', 'Hardware', 'Services', 'Consulting', 'Support'];
const products = ['Enterprise Suite', 'Pro Plan', 'Starter Pack', 'Custom Integration', 'Annual Support', 'Cloud Migration'];
const sources = ['website', 'referral', 'cold_call', 'social_media', 'email_campaign', 'trade_show'];
const leadStatuses = ['new', 'contacted', 'qualified', 'meeting_scheduled', 'proposal_sent', 'negotiation', 'won', 'lost'];

function rnd(min, max) { return Math.random() * (max - min) + min; }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return d; }

async function seed() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ force: true });
    logger.info('Database reset and synced');

    // Create admin
    const admin = await User.create({
      name: 'System Admin', email: 'admin@salesplatform.com', password: 'Admin@12345',
      role: 'admin', region: 'Central', team: 'Alpha',
    });

    // Create regional managers
    const managers = await Promise.all(regions.map((region, i) =>
      User.create({
        name: `Manager ${region}`, email: `manager.${region.toLowerCase()}@salesplatform.com`,
        password: 'Manager@123', role: 'regional_manager', region, team: pick(teams),
      })
    ));

    // Create salespersons
    const names = ['Ahmed Khan', 'Sara Ali', 'John Smith', 'Priya Patel', 'Carlos Rivera',
      'Emma Wilson', 'Raj Sharma', 'Fatima Hassan', 'Li Wei', 'Maria Garcia',
      'David Brown', 'Aisha Mohammed', 'Tom Johnson', 'Nadia Ivanova', 'Omar Farooq'];

    const salespersons = await Promise.all(names.map((name, i) =>
      User.create({
        name, email: `${name.toLowerCase().replace(' ', '.')}@salesplatform.com`,
        password: 'Sales@123', role: 'salesperson',
        region: pick(regions), team: pick(teams),
      })
    ));

    logger.info(`Created ${salespersons.length} salespersons`);

    // Create customers
    const customerNames = Array.from({ length: 50 }, (_, i) => ({
      name: `Customer ${i + 1}`, company: `Company ${pick(['Inc', 'Ltd', 'Corp', 'LLC'])} ${i + 1}`,
      email: `customer${i + 1}@company.com`, region: pick(regions),
      segment: pick(['enterprise', 'mid_market', 'smb', 'individual']),
    }));
    const customers = await Customer.bulkCreate(customerNames);
    logger.info(`Created ${customers.length} customers`);

    // Create 12 months of sales
    const sales = [];
    for (const sp of salespersons) {
      const numSales = Math.floor(rnd(20, 60));
      for (let i = 0; i < numSales; i++) {
        const daysBack = Math.floor(rnd(0, 365));
        sales.push({
          salespersonId: sp.id,
          customerId: pick(customers).id,
          amount: parseFloat(rnd(500, 50000).toFixed(2)),
          product: pick(products),
          category: pick(categories),
          region: sp.region,
          saleDate: daysAgo(daysBack).toISOString().split('T')[0],
          status: Math.random() > 0.05 ? 'completed' : 'cancelled',
          dealSize: pick(['small', 'medium', 'large', 'enterprise']),
        });
      }
    }
    await Sale.bulkCreate(sales);
    logger.info(`Created ${sales.length} sales records`);

    // Create leads
    const leads = [];
    let leadCounter = 1;
    for (const sp of salespersons) {
      for (let i = 0; i < Math.floor(rnd(10, 30)); i++) {
        leads.push({
          leadId: `LEAD-${String(leadCounter++).padStart(5, '0')}`,
          name: `Lead ${leadCounter} - ${sp.name}`,
          email: `lead${leadCounter}@prospect.com`,
          company: `Prospect Corp ${leadCounter}`,
          source: pick(sources),
          status: pick(leadStatuses),
          assignedTo: sp.id,
          estimatedValue: parseFloat(rnd(1000, 100000).toFixed(2)),
          region: sp.region,
          priority: pick(['low', 'medium', 'high']),
          expectedCloseDate: daysAgo(-Math.floor(rnd(10, 90))).toISOString().split('T')[0],
        });
      }
    }
    await Lead.bulkCreate(leads);
    logger.info(`Created ${leads.length} leads`);

    // Create monthly targets
    const now = new Date();
    const targetRecords = [];
    for (const sp of salespersons) {
      for (let m = 0; m < 6; m++) {
        const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
        targetRecords.push({
          salespersonId: sp.id,
          targetRevenue: parseFloat(rnd(30000, 120000).toFixed(2)),
          period: 'monthly',
          month: d.getMonth() + 1,
          year: d.getFullYear(),
          status: 'active',
        });
      }
    }
    await Target.bulkCreate(targetRecords);
    logger.info(`Created ${targetRecords.length} targets`);

    // Create attendance for last 30 days
    const attendanceRecords = [];
    for (const sp of salespersons) {
      for (let d = 0; d < 30; d++) {
        const date = daysAgo(d);
        const dayOfWeek = date.getDay();
        if (dayOfWeek === 0 || dayOfWeek === 6) continue;
        const roll = Math.random();
        if (roll < 0.85) {
          const checkIn = new Date(date); checkIn.setHours(8 + Math.floor(rnd(0, 2)), Math.floor(rnd(0, 60)));
          const checkOut = new Date(checkIn); checkOut.setHours(checkIn.getHours() + Math.floor(rnd(7, 10)));
          const hours = (checkOut - checkIn) / (1000 * 60 * 60);
          attendanceRecords.push({
            userId: sp.id, date: date.toISOString().split('T')[0],
            checkIn, checkOut, workingHours: parseFloat(hours.toFixed(2)),
            status: 'present', isLate: checkIn.getHours() >= 9,
            overtime: Math.max(0, parseFloat((hours - 8).toFixed(2))),
          });
        } else if (roll < 0.95) {
          attendanceRecords.push({ userId: sp.id, date: date.toISOString().split('T')[0], status: 'leave', leaveType: pick(['sick', 'casual', 'annual']) });
        } else {
          attendanceRecords.push({ userId: sp.id, date: date.toISOString().split('T')[0], status: 'absent' });
        }
      }
    }
    await Attendance.bulkCreate(attendanceRecords, { ignoreDuplicates: true });
    logger.info(`Created ${attendanceRecords.length} attendance records`);

    // Update customer stats
    for (const c of customers) {
      const cSales = sales.filter(s => s.customerId === c.id && s.status === 'completed');
      if (cSales.length > 0) {
        const total = cSales.reduce((sum, s) => sum + s.amount, 0);
        await c.update({
          lifetimeValue: total,
          totalPurchases: cSales.length,
          avgPurchaseValue: total / cSales.length,
          status: cSales.length > 1 ? 'returning' : 'active',
          firstPurchaseDate: cSales.sort((a, b) => new Date(a.saleDate) - new Date(b.saleDate))[0]?.saleDate,
          lastPurchaseDate: cSales.sort((a, b) => new Date(b.saleDate) - new Date(a.saleDate))[0]?.saleDate,
        });
      }
    }

    logger.info('✅ Database seeded successfully!');
    logger.info('Admin credentials: admin@salesplatform.com / Admin@12345');
    logger.info('Salesperson example: ahmed.khan@salesplatform.com / Sales@123');
    process.exit(0);
  } catch (err) {
    logger.error('Seeding failed:', err);
    process.exit(1);
  }
}

seed();
