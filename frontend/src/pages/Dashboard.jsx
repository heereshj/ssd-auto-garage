
import { useEffect, useState } from "react";
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Tooltip,
} from "recharts";

import { useAuth } from "../context/AuthContext";
import { getCustomers } from "../api/customerApi";
import { getVehicles } from "../api/vehicleApi";
import { getInvoices } from "../api/invoiceApi";
import { getJobCards } from "../api/jobCardApi";
import { useNavigate } from "react-router-dom";

const GARAGE_ID = 1;

const COLORS = ["#ef4444", "#f59e0b", "#3b82f6", "#94a3b8"];

const getList = (response) => {
  if (Array.isArray(response)) return response;
  if (Array.isArray(response?.data)) return response.data;
  if (Array.isArray(response?.data?.data)) return response.data.data;
  return [];
};

const getToday = () => {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const formatDate = (date) => {
  if (!date) return "Not scheduled";

  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatCurrency = (amount) =>
  Number(amount || 0).toLocaleString("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
  });

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [customers, setCustomers] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [jobCards, setJobCards] = useState([]);
  const [jobCardError, setJobCardError] = useState("");

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [invoiceError, setInvoiceError] = useState("");

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        setError("");
        setInvoiceError("");
        setJobCardError("");

        const results = await Promise.allSettled([
          getCustomers(),
          getVehicles(),
          getInvoices(GARAGE_ID),
          getJobCards(),
        ]);

        if (results[0].status === "fulfilled") {
          setCustomers(getList(results[0].value));
        } else {
          console.error("Customer API error:", results[0].reason);
        }

        if (results[1].status === "fulfilled") {
          setVehicles(getList(results[1].value));
        } else {
          console.error("Vehicle API error:", results[1].reason);
        }

        if (results[2].status === "fulfilled") {
          setInvoices(getList(results[2].value));
        } else {
          console.error("Invoice API error:", results[2].reason);
          setInvoiceError("Unable to load invoice revenue data.");
        }

        if (results[3].status === "fulfilled") {
          setJobCards(getList(results[3].value));
        } else {
          console.error("Job Card API error:", results[3].reason);
          setJobCardError("Unable to load job card status data.");
        }

        if (
          results[0].status === "rejected" &&
          results[1].status === "rejected"
        ) {
          setError("Unable to load dashboard data. Please check the backend.");
        }
      } catch (err) {
        console.error("Dashboard error:", err);
        setError("Unable to load dashboard data.");
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  const totalBilled = invoices.reduce(
    (total, invoice) => total + Number(invoice.totalAmount || 0),
    0
  );

  const totalCollected = invoices.reduce(
    (total, invoice) => total + Number(invoice.amountPaid || 0),
    0
  );

  const totalOutstanding = invoices.reduce(
    (total, invoice) => total + Number(invoice.balanceAmount || 0),
    0
  );

  // Job Card status summary
  const pendingServiceCount = jobCards.filter((jobCard) =>
    ["OPEN", "IN_PROGRESS"].includes(
      String(jobCard.status || "").toUpperCase()
    )
  ).length;

  const completedServiceCount = jobCards.filter(
    (jobCard) =>
      String(jobCard.status || "").toUpperCase() === "COMPLETED"
  ).length;

  const deliveredCount = jobCards.filter(
    (jobCard) =>
      String(jobCard.status || "").toUpperCase() === "DELIVERED"
  ).length;

  const cancelledCount = jobCards.filter(
    (jobCard) =>
      String(jobCard.status || "").toUpperCase() === "CANCELLED"
  ).length;

  const today = getToday();

  const nextSevenDays = new Date();
  nextSevenDays.setDate(nextSevenDays.getDate() + 7);

  const nextSevenDaysString = [
    nextSevenDays.getFullYear(),
    String(nextSevenDays.getMonth() + 1).padStart(2, "0"),
    String(nextSevenDays.getDate()).padStart(2, "0"),
  ].join("-");

  // Check whether the vehicle's due service has already been completed.
  const isServiceAlreadyCompleted = (vehicle) => {
    if (!vehicle.nextServiceDate) return false;

    const relevantJobCards = jobCards
      .filter((jobCard) => {
        const jobCardVehicleId =
          jobCard.vehicle?.id ?? jobCard.vehicleId;

        const status = String(jobCard.status || "").toUpperCase();

        return (
          String(jobCardVehicleId) === String(vehicle.id) &&
          jobCard.serviceDate &&
          jobCard.serviceDate >= vehicle.nextServiceDate &&
          status !== "CANCELLED"
        );
      })
      .sort((a, b) => {
        const dateComparison = String(b.serviceDate).localeCompare(
          String(a.serviceDate)
        );

        return dateComparison || Number(b.id || 0) - Number(a.id || 0);
      });

    const latestJobCard = relevantJobCards[0];

    return (
      latestJobCard &&
      ["COMPLETED", "DELIVERED"].includes(
        String(latestJobCard.status || "").toUpperCase()
      )
    );
  };

  const overdueVehicles = vehicles.filter(
    (vehicle) =>
      vehicle.nextServiceDate &&
      vehicle.nextServiceDate < today &&
      !isServiceAlreadyCompleted(vehicle)
  );

  const dueSoonVehicles = vehicles.filter(
    (vehicle) =>
      vehicle.nextServiceDate &&
      vehicle.nextServiceDate >= today &&
      vehicle.nextServiceDate <= nextSevenDaysString &&
      !isServiceAlreadyCompleted(vehicle)
  );

  const scheduledVehicles = vehicles.filter(
    (vehicle) =>
      vehicle.nextServiceDate &&
      vehicle.nextServiceDate > nextSevenDaysString &&
      !isServiceAlreadyCompleted(vehicle)
  );

  const unscheduledVehicles = vehicles.filter(
    (vehicle) => !vehicle.nextServiceDate
  );

  const serviceChartData = [
    { name: "Overdue", value: overdueVehicles.length },
    { name: "Due soon", value: dueSoonVehicles.length },
    { name: "Scheduled", value: scheduledVehicles.length },
    { name: "Not scheduled", value: unscheduledVehicles.length },
  ].filter((item) => item.value > 0);

  const reminders = vehicles
    .filter(
      (vehicle) =>
        vehicle.nextServiceDate &&
        !isServiceAlreadyCompleted(vehicle)
    )
    .sort((a, b) =>
      a.nextServiceDate.localeCompare(b.nextServiceDate)
    )
    .slice(0, 5);

  const firstName = user?.username || "User";

  return (
    <div className="dashboard-page">

      <div className="dashboard-heading">
        <div>
          <p className="eyebrow">OVERVIEW</p>
          <h1>Dashboard</h1>
          <p className="welcome-text">
            Welcome back, {firstName}. Here's your garage overview.
          </p>
        </div>

        <div style={{
          display: "flex",
          alignItems: "center",
          gap: "16px",
          flexWrap: "wrap"
        }}>
          <button
            onClick={() => navigate("/service-history")}
            style={{
              background: "#2563eb",
              color: "#ffffff",
              border: "none",
              borderRadius: "8px",
              padding: "12px 20px",
              fontSize: "14px",
              fontWeight: 600,
              cursor: "pointer"
            }}
          >
            📋 Service History
          </button>

          <div style={{
            display: "flex",
            alignItems: "center",
            gap: "16px",
            flexWrap: "wrap"
          }}>
            <button
              onClick={() => navigate("/service-history")}
              style={{
                background: "#2563eb",
                color: "#ffffff",
                border: "none",
                borderRadius: "8px",
                padding: "12px 20px",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer"
              }}
            >
              📋 Service History
            </button>

            <div style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              flexWrap: "wrap"
            }}>
              <button
                onClick={() => navigate("/service-history")}
                style={{
                  background: "#2563eb",
                  color: "#ffffff",
                  border: "none",
                  borderRadius: "8px",
                  padding: "12px 20px",
                  fontSize: "14px",
                  fontWeight: 600,
                  cursor: "pointer"
                }}
              >
                📋 Service History
              </button>

              <div className="dashboard-date">
                <span>Today</span>
                <strong>
                  {new Date().toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric",
                  })}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </div>

      {error && <div className="dashboard-error">{error}</div>}

      <div className="dashboard-stats">

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-icon blue">♙</span>
            <span className="stat-label">CUSTOMERS</span>
          </div>
          <h2>{loading ? "..." : customers.length}</h2>
          <p>Total registered customers</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-icon purple">🚗</span>
            <span className="stat-label">VEHICLES</span>
          </div>
          <h2>{loading ? "..." : vehicles.length}</h2>
          <p>Total registered vehicles</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-icon red">!</span>
            <span className="stat-label">OVERDUE SERVICES</span>
          </div>
          <h2>{loading ? "..." : overdueVehicles.length}</h2>
          <p>Vehicles past service date</p>
        </div>

        <div className="stat-card">
          <div className="stat-top">
            <span className="stat-icon orange">◷</span>
            <span className="stat-label">DUE THIS WEEK</span>
          </div>
          <h2>{loading ? "..." : dueSoonVehicles.length}</h2>
          <p>Services due in next 7 days</p>
        </div>

      </div>

      <section className="panel" style={{ marginBottom: "24px" }}>
        <div className="panel-heading">
          <div>
            <h3>Job Card Status Overview</h3>
            <p>Live servicing progress across all job cards</p>
          </div>
          <span className="panel-tag">
            {loading ? "Loading..." : `${jobCards.length} job cards`}
          </span>
        </div>

        {jobCardError ? (
          <div className="chart-message">{jobCardError}</div>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
              gap: "16px",
              marginTop: "18px",
            }}
          >
            {[
              {
                label: "Pending Service",
                value: pendingServiceCount,
                description: "Open or work in progress",
                color: "#d97706",
                background: "#fff7ed",
              },
              {
                label: "Service Completed",
                value: completedServiceCount,
                description: "Awaiting vehicle delivery",
                color: "#16a34a",
                background: "#f0fdf4",
              },
              {
                label: "Delivered",
                value: deliveredCount,
                description: "Vehicles handed to customers",
                color: "#2563eb",
                background: "#eff6ff",
              },
              {
                label: "Cancelled",
                value: cancelledCount,
                description: "Cancelled job cards",
                color: "#dc2626",
                background: "#fef2f2",
              },
            ].map((item) => (
              <div
                key={item.label}
                style={{
                  padding: "18px",
                  borderRadius: "12px",
                  background: item.background,
                  border: "1px solid #e2e8f0",
                }}
              >
                <p style={{
                  margin: "0 0 10px",
                  color: "#475569",
                  fontSize: "13px",
                  fontWeight: 600,
                }}>
                  {item.label}
                </p>
                <h2 style={{
                  margin: "0 0 8px",
                  color: item.color,
                  fontSize: "28px",
                }}>
                  {loading ? "..." : item.value}
                </h2>
                <p style={{
                  margin: 0,
                  color: "#64748b",
                  fontSize: "12px",
                }}>
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      <div className="dashboard-charts">

        <section className="panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h3>Revenue Overview</h3>
              <p>Invoice and payment summary</p>
            </div>
            <span className="panel-tag">
              {loading ? "Loading..." : `${invoices.length} invoices`}
            </span>
          </div>

          {invoiceError ? (
            <div className="chart-message">{invoiceError}</div>
          ) : loading ? (
            <div className="chart-message">Loading revenue data...</div>
          ) : (
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
                gap: "16px",
                padding: "20px 0",
              }}
            >
              <div>
                <p style={{ color: "#64748b", margin: "0 0 8px" }}>
                  Total Invoices
                </p>
                <h2 style={{ margin: 0 }}>{invoices.length}</h2>
              </div>

              <div>
                <p style={{ color: "#64748b", margin: "0 0 8px" }}>
                  Total Billed
                </p>
                <h2 style={{ margin: 0 }}>{formatCurrency(totalBilled)}</h2>
              </div>

              <div>
                <p style={{ color: "#64748b", margin: "0 0 8px" }}>
                  Amount Collected
                </p>
                <h2 style={{ margin: 0, color: "#16a34a" }}>
                  {formatCurrency(totalCollected)}
                </h2>
              </div>

              <div>
                <p style={{ color: "#64748b", margin: "0 0 8px" }}>
                  Outstanding
                </p>
                <h2 style={{ margin: 0, color: "#dc2626" }}>
                  {formatCurrency(totalOutstanding)}
                </h2>
              </div>
            </div>
          )}
        </section>

        <section className="panel service-panel">
          <div className="panel-heading">
            <div>
              <h3>Vehicle Service Status</h3>
              <p>Based on registered vehicle service dates</p>
            </div>
          </div>

          {loading ? (
            <div className="chart-message">Loading service data...</div>
          ) : serviceChartData.length > 0 ? (
            <>
              <div className="donut-chart">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={serviceChartData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius="58%"
                      outerRadius="82%"
                      paddingAngle={3}
                    >
                      {serviceChartData.map((entry, index) => (
                        <Cell
                          key={entry.name}
                          fill={COLORS[index]}
                        />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </div>

              <div className="chart-legend">
                {serviceChartData.map((item, index) => (
                  <div
                    className="legend-item"
                    key={item.name}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                    }}
                  >
                    <span
                      className="legend-dot"
                      style={{
                        background: COLORS[index],
                        flexShrink: 0,
                      }}
                    />
                    <span style={{ flex: 1 }}>{item.name}</span>
                    <strong>{item.value}</strong>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="chart-message">
              No vehicle service data available yet.
            </div>
          )}
        </section>

      </div>

      <section className="panel reminders-panel">
        <div className="panel-heading">
          <div>
            <h3>Upcoming Service Reminders</h3>
            <p>Vehicle service schedule from your records</p>
          </div>
          <span className="reminder-count">
            {loading ? "..." : `${reminders.length} records`}
          </span>
        </div>

        {loading ? (
          <div className="chart-message">Loading reminders...</div>
        ) : reminders.length > 0 ? (
          <div className="table-wrapper">
            <table className="dashboard-table">
              <thead>
                <tr>
                  <th>Vehicle</th>
                  <th>Model</th>
                  <th>Customer</th>
                  <th>Next Service</th>
                  <th>Status</th>
                </tr>
              </thead>

              <tbody>
                {reminders.map((vehicle) => {
                  const overdue = vehicle.nextServiceDate < today;

                  return (
                    <tr key={vehicle.id}>
                      <td>
                        <strong>{vehicle.vehicleNumber}</strong>
                      </td>
                      <td>{vehicle.model}</td>
                      <td>{vehicle.customerName || "—"}</td>
                      <td>{formatDate(vehicle.nextServiceDate)}</td>
                      <td>
                        <span
                          className={
                            overdue
                              ? "service-status overdue"
                              : vehicle.nextServiceDate <= nextSevenDaysString
                              ? "service-status due"
                              : "service-status scheduled"
                          }
                        >
                          {overdue
                            ? "Overdue"
                            : vehicle.nextServiceDate <= nextSevenDaysString
                            ? "Due soon"
                            : "Scheduled"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="chart-message">
            No upcoming service reminders found.
          </div>
        )}
      </section>

    </div>
  );
};

export default Dashboard;
