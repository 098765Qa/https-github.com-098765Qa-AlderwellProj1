const Customer = require("../../../models/Customer");
const CrmSale = require("../../../models/CrmSale");
const CrmVisit = require("../../../models/CrmVisit");
const CrmFollowUp = require("../../../models/CrmFollowUp");
const Staff = require("../../../models/Staff");
const Campaign = require("../../../models/Campaign");
const GlobalAudit = require("../../../models/GlobalAudit");
const RoleAudit = require("../../../models/RoleAudit");

exports.getDashboardStats = async (userId) => {
  const now = new Date();
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const weekStart = new Date(now);
  weekStart.setDate(weekStart.getDate() - 7);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  // -----------------------------
  // CRM METRICS
  // -----------------------------
  const [
    newCustomersThisWeek,
    interactionsToday,
    followupsToday,
    overdueFollowups
  ] = await Promise.all([
    Customer.countDocuments({ createdAt: { $gte: weekStart } }),
    CrmVisit.countDocuments({ visitDate: { $gte: todayStart } }),
    CrmFollowUp.countDocuments({
      dueDate: { $gte: todayStart },
      status: "Pending"
    }),
    CrmFollowUp.countDocuments({
      dueDate: { $lt: todayStart },
      status: "Pending"
    })
  ]);

  // -----------------------------
  // CAMPAIGN METRICS
  // -----------------------------
  const oneWeekAhead = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const [
    activeCampaigns,
    endingSoon,
    leadsThisWeek
  ] = await Promise.all([
    Campaign.countDocuments({ status: "active" }),
    Campaign.countDocuments({
      endDate: { $lte: oneWeekAhead },
      status: "active"
    }),
    CrmVisit.countDocuments({ createdAt: { $gte: weekStart } }) // visits as leads
  ]);

  // For now, treat completed sales as conversions
  const [totalLeads, totalConversions] = await Promise.all([
    CrmVisit.countDocuments(),
    CrmSale.countDocuments({ status: "Completed" })
  ]);

  const conversionRate =
    totalLeads > 0
      ? Math.round((totalConversions / totalLeads) * 100)
      : 0;

  // -----------------------------
  // SALES METRICS
  // -----------------------------
  const [salesThisWeek, salesThisMonth] = await Promise.all([
    CrmSale.countDocuments({
      status: "Completed",
      createdAt: { $gte: weekStart }
    }),
    CrmSale.countDocuments({
      status: "Completed",
      createdAt: { $gte: monthStart }
    })
  ]);

  // Top performer (by total completed sales amount this month)
  const topPerformerAgg = await CrmSale.aggregate([
    { $match: { status: "Completed", createdAt: { $gte: monthStart } } },
    {
      $group: {
        _id: "$salesRep",
        totalAmount: { $sum: "$amount" },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalAmount: -1 } },
    { $limit: 1 }
  ]);

  const topPerformer =
    topPerformerAgg.length > 0
      ? `${topPerformerAgg[0]._id} (£${topPerformerAgg[0].totalAmount.toFixed(
          2
        )}, ${topPerformerAgg[0].count} sales)`
      : "N/A";

  // Top customer (by total spend)
  const topCustomerAgg = await CrmSale.aggregate([
    { $match: { status: "Completed" } },
    {
      $group: {
        _id: "$customerName",
        totalAmount: { $sum: "$amount" },
        count: { $sum: 1 }
      }
    },
    { $sort: { totalAmount: -1 } },
    { $limit: 1 }
  ]);

  const topCustomer =
    topCustomerAgg.length > 0
      ? `${topCustomerAgg[0]._id} (£${topCustomerAgg[0].totalAmount.toFixed(
          2
        )}, ${topCustomerAgg[0].count} orders)`
      : "N/A";

  // -----------------------------
  // COMPLIANCE / AUDIT SUMMARY
  // -----------------------------
  const [accessChangesThisWeek, auditEventsToday] = await Promise.all([
    RoleAudit.countDocuments({ createdAt: { $gte: weekStart } }),
    GlobalAudit.countDocuments({ createdAt: { $gte: todayStart } })
  ]);

  const compliance = {
    accessChangesThisWeek,
    auditEventsToday
  };

  // -----------------------------
  // SYSTEM HEALTH (STATIC)
  // -----------------------------
  const system = {
    dbStatus: "OK",
    apiUptime: "99.9%",
    errorRate: "0%",
    storageUsage: "Normal"
  };

  return {
    crm: {
      newCustomersThisWeek,
      interactionsToday,
      followupsToday,
      overdueFollowups
    },
    campaigns: {
      active: activeCampaigns,
      endingSoon,
      leadsThisWeek,
      conversionRate
    },
    sales: {
      thisWeek: salesThisWeek,
      thisMonth: salesThisMonth,
      topPerformer,
      topCustomer
    },
    compliance,
    system
  };
};
