document.addEventListener("DOMContentLoaded", function () {

  // ------------------------------------------------------
  // ACTIVITY LOG TOGGLE
  // ------------------------------------------------------
  const header = document.getElementById("activity-header");
  const content = document.getElementById("activity-log-content");
  const arrow = document.getElementById("activity-arrow");

  if (header && content && arrow) {
    header.addEventListener("click", function () {
      const isHidden =
        content.style.display === "none" || content.style.display === "";
      content.style.display = isHidden ? "block" : "none";
      arrow.textContent = isHidden ? "▲" : "▼";
    });
  }

  // ------------------------------------------------------
  // EXISTING SALES TREND CHART
  // ------------------------------------------------------
  const salesCanvas = document.getElementById("salesChart");
  const crmCanvas = document.getElementById("crmChart");

  if (salesCanvas && window.Chart) {
    const trendData = JSON.parse(salesCanvas.dataset.trend || "[]");

    new Chart(salesCanvas, {
      type: "line",
      data: {
        labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
        datasets: [
          {
            label: "Sales",
            data: trendData,
            borderColor: "#f4f7fa",
            tension: 0.4
          }
        ]
      }
    });
  }

  // ------------------------------------------------------
  // EXISTING CRM DOUGHNUT CHART
  // ------------------------------------------------------
  if (crmCanvas && window.Chart) {
    const completed = Number(crmCanvas.dataset.completed || 0);
    const pending = Number(crmCanvas.dataset.pending || 0);
    const overdue = Number(crmCanvas.dataset.overdue || 0);

    new Chart(crmCanvas, {
      type: "doughnut",
      data: {
        labels: ["Completed", "Pending", "Overdue"],
        datasets: [
          {
            data: [completed, pending, overdue],
            backgroundColor: ["#d8e641", "#1a55a7", "#ab1707"]
          }
        ]
      }
    });
  }

  // ------------------------------------------------------
  // ANALYTICS DASHBOARD CHARTS
  // ------------------------------------------------------
  const charts = window.analyticsCharts || {};

  const monthlyCanvas = document.getElementById("monthlyChart");
  const typeCanvas = document.getElementById("typeChart");
  const topCanvas = document.getElementById("topCustomersChart");

  let monthlyChart, typeChart, topCustomersChart;

  // ----- Monthly Trends -----
  if (monthlyCanvas && window.Chart) {
    monthlyChart = new Chart(monthlyCanvas, {
      type: "line",
      data: {
        labels: charts?.monthly?.labels || [],
        datasets: [
          {
            label: "Interactions",
            data: charts?.monthly?.data || [],
            borderColor: "#eaf0f6",
            backgroundColor: "rgba(233, 233, 243, 0.2)",
            tension: 0.3
          }
        ]
      }
    });
  }

  // ----- Type Distribution -----
  if (typeCanvas && window.Chart) {
    typeChart = new Chart(typeCanvas, {
      type: "pie",
      data: {
        labels: charts?.types?.labels || [],
        datasets: [
          {
            data: charts?.types?.data || [],
            backgroundColor: ["#d1cfd1", "#f4f2e5", "#dbe0e8"]
          }
        ]
      }
    });
  }

  // ----- Top Customers -----
  if (topCanvas && window.Chart) {
    topCustomersChart = new Chart(topCanvas, {
      type: "bar",
      data: {
        labels: charts?.topCustomers?.labels || [],
        datasets: [
          {
            label: "Interactions",
            data: charts?.topCustomers?.data || [],
            backgroundColor: "#ce0094"
          }
        ]
      }
    });
  }

  
  // ------------------------------------------------------
  // PDF EXPORT — EMBED CHART IMAGES
  // ------------------------------------------------------
  const pdfForm = document.getElementById("pdfForm");

  pdfForm?.addEventListener("submit", function () {
    pdfForm.monthlyChartImg.value = monthlyChart?.toBase64Image() || "";
    pdfForm.typeChartImg.value = typeChart?.toBase64Image() || "";
    pdfForm.topCustomersChartImg.value = topCustomersChart?.toBase64Image() || "";
  });

});
