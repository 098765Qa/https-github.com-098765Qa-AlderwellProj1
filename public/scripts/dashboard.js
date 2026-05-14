// /public/scripts/dashboard.js
document.addEventListener("DOMContentLoaded", () => {
  // -----------------------------------------------------
  // SECURE FETCH WRAPPER
  // -----------------------------------------------------
  async function apiGet(url) {
    try {
      const res = await fetch(url, {
        method: "GET",
        credentials: "include",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          "Content-Type": "application/json"
        }
      });

      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.error("API error:", err);
      return null;
    }
  }

  // -----------------------------------------------------
  // UTILITY: CREATE SAFE DOM ELEMENT
  // -----------------------------------------------------
  function createEl(tag, className, text) {
    const el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  // -----------------------------------------------------
  // SALES ACTIVITY (Last 30 Days)
  // -----------------------------------------------------
  async function loadSalesChart() {
    const payload = await apiGet("/api/analytics/sales/summary");
    if (!payload || !payload.success) return;

    const chart = echarts.init(document.getElementById("salesChart"));

    chart.setOption({
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: payload.byRep.map(r => r._id || "Unknown")
      },
      yAxis: { type: "value" },
      series: [
        {
          name: "Total Visits",
          type: "bar",
          data: payload.byRep.map(r => r.totalVisits),
          itemStyle: { color: "#4e73df" }
        }
      ]
    });
  }

  // -----------------------------------------------------
  // CAMPAIGN PERFORMANCE
  // -----------------------------------------------------
  async function loadCampaignChart() {
    const payload = await apiGet("/api/analytics/campaigns/summary");
    if (!payload || !payload.success) return;

    const chart = echarts.init(document.getElementById("campaignChart"));

    chart.setOption({
      tooltip: { trigger: "axis" },
      xAxis: {
        type: "category",
        data: payload.campaigns.map(c => c.name)
      },
      yAxis: { type: "value" },
      series: [
        {
          name: "Conversions",
          type: "bar",
          data: payload.campaigns.map(c => c.conversions),
          itemStyle: { color: "#1cc88a" }
        }
      ]
    });
  }

  // -----------------------------------------------------
  // CONVERSION RATES (Pie Chart)
  // -----------------------------------------------------
  async function loadConversionChart() {
    const payload = await apiGet("/api/analytics/campaigns/summary");
    if (!payload || !payload.success) return;

    const chart = echarts.init(document.getElementById("conversionChart"));

    chart.setOption({
      tooltip: { trigger: "item" },
      series: [
        {
          name: "Conversion Rate",
          type: "pie",
          radius: "60%",
          data: payload.campaigns.map(c => ({
            name: c.name,
            value: c.conversionRate
          })),
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowColor: "rgba(0,0,0,0.3)"
            }
          }
        }
      ]
    });
  }

  // -----------------------------------------------------
  // TREND ANALYSIS (Visits per Month)
  // -----------------------------------------------------
  async function loadTrendChart() {
    const payload = await apiGet("/api/analytics/trends/visits");
    if (!payload || !payload.success) return;

    const chart = echarts.init(document.getElementById("trendChart"));

    chart.setOption({
      tooltip: { trigger: "axis" },
      xAxis: { type: "category", data: payload.labels },
      yAxis: { type: "value" },
      series: [
        {
          name: "Visits",
          type: "line",
          smooth: true,
          data: payload.counts,
          lineStyle: { width: 3, color: "#f6c23e" },
          areaStyle: { opacity: 0.25 }
        }
      ]
    });
  }

  // -----------------------------------------------------
  // SYSTEM ACTIVITY FEED
  // -----------------------------------------------------
  async function loadActivityFeed() {
    const payload = await apiGet("/api/analytics/activity/recent");
    const list = document.getElementById("activity-list");

    if (!payload || !payload.success) {
      list.textContent = "Unable to load activity.";
      return;
    }

    list.innerHTML = ""; // clear safely

    if (payload.items.length === 0) {
      list.textContent = "No recent activity.";
      return;
    }

    payload.items.forEach(item => {
      const li = createEl("li", "activity-item");

      const title = createEl("strong", null, item.message);
      const date = createEl(
        "span",
        "muted",
        new Date(item.createdAt).toLocaleString()
      );

      li.appendChild(title);
      li.appendChild(createEl("br"));
      li.appendChild(date);

      list.appendChild(li);
    });
  }

  // -----------------------------------------------------
  // INIT
  // -----------------------------------------------------
  loadSalesChart();
  loadCampaignChart();
  loadConversionChart();
  loadTrendChart();
  loadActivityFeed();
});