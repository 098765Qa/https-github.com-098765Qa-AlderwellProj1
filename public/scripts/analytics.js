// public/scripts/analytics.js
document.addEventListener("DOMContentLoaded", async () => {
  const salesEl = document.getElementById("sales-chart");
  const campaignEl = document.getElementById("campaign-chart");
  const trendEl = document.getElementById("trend-chart");
  const activityEl = document.getElementById("activity-list");

  // Init charts
  const salesChart = echarts.init(salesEl);
  const campaignChart = echarts.init(campaignEl);
  const trendChart = echarts.init(trendEl);

  // 1) Sales summary
  const salesRes = await fetch("/api/analytics/sales/summary");
  const salesData = await salesRes.json();

  if (salesData.success) {
    const reps = [];
    const visits = [];
    const conversions = [];

    for (const item of salesData.byRep) {
      reps.push(item._id || "Unknown");
      visits.push(item.totalVisits);
      conversions.push(item.converted);
    }

    salesChart.setOption({
      tooltip: {},
      legend: { data: ["Visits", "Conversions"] },
      xAxis: { type: "category", data: reps },
      yAxis: { type: "value" },
      series: [
        { name: "Visits", type: "bar", data: visits },
        { name: "Conversions", type: "bar", data: conversions }
      ]
    });
  }

  // 2) Campaign summary
  const campRes = await fetch("/api/analytics/campaigns/summary");
  const campData = await campRes.json();

  if (campData.success) {
    const names = campData.campaigns.map((c) => c.name);
    const convRates = campData.campaigns.map((c) => c.conversionRate);

    campaignChart.setOption({
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: names },
      yAxis: { type: "value", name: "Conversion %" },
      series: [
        {
          name: "Conversion Rate",
          type: "line",
          data: convRates
        }
      ]
    });
  }

  // 3) Visit trends
  const trendRes = await fetch("/api/analytics/trends/visits");
  const trendData = await trendRes.json();

  if (trendData.success) {
    trendChart.setOption({
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: trendData.labels },
      yAxis: { type: "value", name: "Visits" },
      series: [
        {
          name: "Visits",
          type: "line",
          areaStyle: {},
          data: trendData.counts
        }
      ]
    });
  }

  // 4) Recent activity (audit trail)
  const actRes = await fetch("/api/analytics/activity/recent");
  const actData = await actRes.json();

  if (actData.success) {
    activityEl.innerHTML = actData.items
      .map(
        (a) => `
        <li>
          <strong>${a.type}</strong> — ${a.message}
          <span class="activity-meta">
            ${new Date(a.createdAt).toLocaleString()}
          </span>
        </li>
      `
      )
      .join("");
  }
});