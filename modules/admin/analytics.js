const express = require('express');
const router = express.Router();

const Interaction = require('../../models/Interaction');
const Customer = require('../../models/Customer');
const Campaign = require('../../models/Campaign');
const PDFDocument = require('pdfkit');

// ------------------------------------------------------
// Helper: Build Mongo Filter From Query/Body
// ------------------------------------------------------
function buildInteractionFilter(source) {
  const { dateRange, interactionType } = source || {};
  const filter = {};

  if (interactionType && interactionType !== 'all') {
    filter.type = interactionType.toLowerCase();
  }

  if (dateRange) {
    const now = new Date();
    let from;

    if (dateRange === 'last7') {
      from = new Date(now);
      from.setDate(from.getDate() - 7);
    } else if (dateRange === 'last30') {
      from = new Date(now);
      from.setDate(from.getDate() - 30);
    } else if (dateRange === 'quarter') {
      from = new Date(now);
      from.setMonth(from.getMonth() - 3);
    } else if (dateRange === 'year') {
      from = new Date(now);
      from.setFullYear(from.getFullYear() - 1);
    }

    if (from) {
      filter.createdAt = { $gte: from };
    }
  }

  return filter;
}

// ------------------------------------------------------
// MAIN ANALYTICS PAGE
// ------------------------------------------------------
router.get('/', async (req, res, next) => {
  try {
    const filter = buildInteractionFilter(req.query);

    const [
      totalInteractions,
      salesCount,
      visitsCount,
      followupsCount,
      overdueFollowups,
      activeCustomers,
      totalCampaigns
    ] = await Promise.all([
      Interaction.countDocuments(filter),
      Interaction.countDocuments({ ...filter, type: 'sale' }),
      Interaction.countDocuments({ ...filter, type: 'visit' }),
      Interaction.countDocuments({ ...filter, type: 'followup' }),
      Interaction.countDocuments({
        ...filter,
        type: 'followup',
        status: 'pending',
        dueDate: { $lt: new Date() }
      }),
      Customer.countDocuments({}),
      Campaign.countDocuments({})
    ]);

    const conversionRate =
      totalInteractions > 0
        ? ((salesCount / totalInteractions) * 100).toFixed(1)
        : 0;

    // MONTHLY INTERACTIONS
    const baseDate = new Date();
    const sixMonthsAgo = new Date(baseDate.setMonth(baseDate.getMonth() - 5));

    const monthlyMatch = {
      ...filter,
      createdAt: {
        ...(filter.createdAt || {}),
        $gte: sixMonthsAgo
      }
    };

    const monthlyAgg = await Interaction.aggregate([
      { $match: monthlyMatch },
      {
        $group: {
          _id: {
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          total: { $sum: 1 }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    const monthlyLabels = [];
    const monthlyData = [];

    monthlyAgg.forEach(row => {
      monthlyLabels.push(`${row._id.month}/${row._id.year}`);
      monthlyData.push(row.total);
    });

    // TYPE DISTRIBUTION
    const typeAgg = await Interaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$type',
          count: { $sum: 1 }
        }
      }
    ]);

    const typeLabels = typeAgg.map(t => (t._id || '').toUpperCase());
    const typeCounts = typeAgg.map(t => t.count);

    // TOP CUSTOMERS
    const topCustomersAgg = await Interaction.aggregate([
      { $match: filter },
      {
        $group: {
          _id: '$customer',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 }
    ]);

    const topCustomerNames = [];
    const topCustomerCounts = [];

    for (const row of topCustomersAgg) {
      let customerName = 'Unknown';

      if (row._id && row._id.toString().match(/^[0-9a-fA-F]{24}$/)) {
        const customer = await Customer.findById(row._id).lean();
        if (customer) customerName = customer.name;
      }

      topCustomerNames.push(customerName);
      topCustomerCounts.push(row.count);
    }

    // RECENT INTERACTIONS
    const recentInteractions = await Interaction.find(filter)
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    res.render('admin/analytics', {
      title: 'CRM Analytics Dashboard',
      active: 'analytics',

      // ⭐ REQUIRED FOR HEADER + NAV
      user: req.session.user,

      notifications: [],
      flash: {},

      metrics: {
        totalInteractions,
        sales: salesCount,
        visits: visitsCount,
        followups: followupsCount,
        overdue: overdueFollowups,
        activeCustomers,
        campaigns: totalCampaigns,
        conversionRate
      },

      charts: {
        monthly: { labels: monthlyLabels, data: monthlyData },
        types: { labels: typeLabels, data: typeCounts },
        topCustomers: { labels: topCustomerNames, data: topCustomerCounts }
      },

      recentInteractions,

      filters: {
        dateRange: req.query.dateRange || 'last7',
        interactionType: req.query.interactionType || 'all'
      },

      csrfToken: req.csrfToken()
    });
  } catch (err) {
    next(err);
  }
});

// ------------------------------------------------------
// CSV EXPORT
// ------------------------------------------------------
router.get('/export/csv', async (req, res, next) => {
  try {
    const filter = buildInteractionFilter(req.query);

    const interactions = await Interaction.find(filter)
      .sort({ createdAt: -1 })
      .lean();

    let csv = 'Date,Type,Status,Notes\n';

    interactions.forEach(i => {
      const date = i.createdAt ? i.createdAt.toISOString() : '';
      const type = i.type || '';
      const status = i.status || '';
      const notes = (i.notes || '').replace(/"/g, '""');
      csv += `"${date}","${type}","${status}","${notes}"\n`;
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename="analytics.csv"');
    res.send(csv);
  } catch (err) {
    next(err);
  }
});

// ------------------------------------------------------
// PDF EXPORT
// ------------------------------------------------------
router.post('/export/pdf', async (req, res, next) => {
  try {
    const filter = buildInteractionFilter(req.body);

    const [
      totalInteractions,
      salesCount,
      visitsCount,
      followupsCount,
      overdueFollowups,
      activeCustomers,
      totalCampaigns,
      recentInteractions
    ] = await Promise.all([
      Interaction.countDocuments(filter),
      Interaction.countDocuments({ ...filter, type: 'sale' }),
      Interaction.countDocuments({ ...filter, type: 'visit' }),
      Interaction.countDocuments({ ...filter, type: 'followup' }),
      Interaction.countDocuments({
        ...filter,
        type: 'followup',
        status: 'pending',
        dueDate: { $lt: new Date() }
      }),
      Customer.countDocuments({}),
      Campaign.countDocuments({}),
      Interaction.find(filter).sort({ createdAt: -1 }).limit(10).lean()
    ]);

    const conversionRate =
      totalInteractions > 0
        ? ((salesCount / totalInteractions) * 100).toFixed(1)
        : 0;

    const doc = new PDFDocument({ margin: 40 });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="analytics-report.pdf"'
    );

    doc.pipe(res);

    const dateRangeLabel = req.body.dateRange || 'Not specified';
    const interactionTypeLabel = req.body.interactionType || 'All';

    const addWatermark = () => {
      doc.save();
      doc.fontSize(60)
        .fillColor('#eeeeee')
        .opacity(0.2)
        .rotate(-45, { origin: [300, 400] })
        .text('CONFIDENTIAL', 50, 250, { align: 'center' });
      doc.restore();
      doc.opacity(1);
    };

    // COVER PAGE
    addWatermark();
    doc.image('public/img/logo.png', 40, 40, { width: 90 });
    doc.y = 140;

    doc.fontSize(26).fillColor('#021220')
      .text('Alderwell Pharmaceutical', 40);

    doc.moveDown(0.2);
    doc.fontSize(20).fillColor('#003087')
      .text('CRM Analytics Report', 40);

    doc.moveDown(0.6);
    doc.fontSize(12).fillColor('#000')
      .text(`Generated on: ${new Date().toLocaleString()}`, 40)
      .moveDown(0.1)
      .text(`Date Range: ${dateRangeLabel}`, 40)
      .text(`Interaction Type: ${interactionTypeLabel}`, 40);

    doc.moveDown(0.8);
    doc.fontSize(12).fillColor('#090909')
      .text(
        'This report provides an overview of CRM interactions, performance metrics, and key trends based on the selected filters.',
        40,
        doc.y,
        { width: 500 }
      );

    doc.moveDown(10);
    doc.fontSize(10).fillColor('#050404')
      .text('Generated by Alderwell CRM Analytics System', { align: 'center' })
      .text('© 2026 Alderwell Pharmaceuticals — All Rights Reserved', { align: 'center' });

    // MAIN PAGE
    doc.addPage();
    addWatermark();

    doc.image('public/img/logo.png', 40, 40, { width: 70 });

    doc.fontSize(18).fillColor('#0c2237')
      .text('CRM Analytics Summary', 130, 45);

    doc.moveDown(3);

    doc.fontSize(14).fillColor('#003087')
      .text('Key Metrics', { underline: true });

    doc.moveDown(0.5);

    doc.fontSize(12).fillColor('#000')
      .text(`Total Interactions: ${totalInteractions}`)
      .text(`Sales: ${salesCount}`)
      .text(`Visits: ${visitsCount}`)
      .text(`Follow-ups: ${followupsCount}`)
      .text(`Overdue Follow-ups: ${overdueFollowups}`)
      .text(`Active Customers: ${activeCustomers}`)
      .text(`Campaigns: ${totalCampaigns}`)
      .text(`Conversion Rate: ${conversionRate}%`);

    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#003087')
      .text('Filters Applied', { underline: true });

    doc.moveDown(0.5);

    doc.fontSize(12).fillColor('#000')
      .text(`Date Range: ${dateRangeLabel}`)
      .text(`Interaction Type: ${interactionTypeLabel}`);

    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#003087')
      .text('Visual Analytics', { underline: true });

    doc.moveDown(0.5);

    const embedChart = (dataUrl, x, y, width) => {
      if (!dataUrl) return;
      const parts = dataUrl.split(',');
      if (parts.length !== 2) return;
      const imgBuffer = Buffer.from(parts[1], 'base64');
      doc.image(imgBuffer, x, y, { width });
    };

    const startY = doc.y;

    embedChart(req.body.monthlyChartImg, 40, startY, 240);
    embedChart(req.body.typeChartImg, 310, startY, 240);

    doc.moveDown(10);

    embedChart(req.body.topCustomersChartImg, 40, doc.y, 510);

    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#003087')
      .text('Recent Interactions', { underline: true });

    doc.moveDown(0.5);

    doc.fontSize(11).fillColor('#000');

    const tableTop = doc.y;
    const colX = {
      date: 40,
      type: 140,
      status: 230,
      notes: 320
    };

    doc.text('Date', colX.date, tableTop);
    doc.text('Type', colX.type, tableTop);
    doc.text('Status', colX.status, tableTop);
    doc.text('Notes', colX.notes, tableTop);

    doc.moveTo(40, tableTop + 12)
      .lineTo(550, tableTop + 12)
      .strokeColor('#d8dde0')
      .stroke();

    let rowY = tableTop + 18;

    recentInteractions.forEach(item => {
      const dateStr = item.createdAt
        ? new Date(item.createdAt).toLocaleDateString()
        : '';

      doc.text(dateStr, colX.date, rowY);
      doc.text((item.type || '').toUpperCase(), colX.type, rowY);
      doc.text(item.status || '', colX.status, rowY);
      doc.text(item.notes || 'No notes', colX.notes, rowY, {
        width: 220,
        ellipsis: true
      });

      rowY += 16;
      if (rowY > 750) {
        doc.addPage();
        addWatermark();
        rowY = 60;
      }
    });

    doc.moveDown(4);
    doc.fontSize(9).fillColor('#0c0c0c')
      .text('Generated by Alderwell CRM Analytics System', { align: 'center' })
      .text('© 2026 Alderwell Pharmaceuticals — All Rights Reserved', { align: 'center' });

    doc.end();
  } catch (err) {
    next(err);
  }
});

module.exports = router;
