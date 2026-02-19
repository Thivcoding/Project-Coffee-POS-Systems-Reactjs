import React, { useEffect, useState } from "react";
import { Row, Col, Card, Table, Spinner } from "react-bootstrap";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";
import { getSales } from "../../api/saleApi";
import { getProducts } from "../../api/productApi";
import { getUsers } from "../../api/userApi";
import dayjs from "dayjs";

const AdminDashboard = () => {
  const [sales, setSales] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = async () => {
    setIsLoading(true);
    try {
      const salesRes = await getSales();
      const productsRes = await getProducts();
      const usersRes = await getUsers();

      setSales(salesRes.data);
      setProducts(productsRes.data);
      setUsers(usersRes.data);
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Calculate totals
  const totalSalesAmount = sales.reduce(
    (sum, s) => sum + parseFloat(s.total_amount),
    0
  );

  const totalOrders = sales.length;
  const totalProducts = products.length;
  const totalUsers = users.length;

  // Prepare sales chart data (weekly)
  const salesData = [];
  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

  for (let i = 0; i < 7; i++) {
    const date = dayjs().subtract(6 - i, "day").format("YYYY-MM-DD");
    const daySales = sales
      .filter((s) => dayjs(s.sale_date).format("YYYY-MM-DD") === date)
      .reduce((sum, s) => sum + parseFloat(s.total_amount), 0);
    salesData.push({ name: weekDays[dayjs(date).day()], sales: daySales });
  }

  // Recent orders: latest 5
  const recentOrders = [...sales]
    .sort((a, b) => new Date(b.sale_date) - new Date(a.sale_date))
    .slice(0, 5);

  return (
    <div className="container mt-2 position-relative">
      {/* Fullscreen Loading Overlay */}
      {isLoading && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.34)",
            backdropFilter: "blur(4px)",
            zIndex: 9999,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
          }}
        >
          <div
            className="d-flex align-items-center p-4 rounded shadow"
            style={{ backgroundColor: "white", minWidth: 220 }}
          >
            <Spinner
              animation="border"
              role="status"
              style={{ width: 60, height: 60, color: "#0d6efd" }}
            />
            <div className="ms-3">
                <h6 className="fw-bold mb-2 text-dark">Loading...</h6>
                <p className="text-secondary mb-0" style={{fontSize:"14px"}} >Please wait a moment...</p>
            </div>
          </div>
        </div>
      )}

      <h3 className="mb-4 fw-bold">Admin Dashboard</h3>

      {/* Stats Cards */}
      <Row className="g-4 mb-4">
        <Col md={3}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <h6 className="text-muted">Total Sales</h6>
              <h4 className="fw-bold text-primary">${totalSalesAmount.toFixed(2)}</h4>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <h6 className="text-muted">Total Orders</h6>
              <h4 className="fw-bold text-success">{totalOrders}</h4>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <h6 className="text-muted">Products</h6>
              <h4 className="fw-bold text-warning">{totalProducts}</h4>
            </Card.Body>
          </Card>
        </Col>

        <Col md={3}>
          <Card className="shadow-sm border-0">
            <Card.Body>
              <h6 className="text-muted">Users</h6>
              <h4 className="fw-bold text-danger">{totalUsers}</h4>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* Sales Chart */}
      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <h5 className="mb-4">Weekly Sales Overview</h5>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={salesData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="sales" stroke="#0d6efd" strokeWidth={3} />
            </LineChart>
          </ResponsiveContainer>
        </Card.Body>
      </Card>

      {/* Recent Orders */}
      <Card className="shadow-sm border-0">
        <Card.Body>
          <h5 className="mb-3">Recent Orders</h5>
          <Table striped hover responsive>
            <thead>
              <tr>
                <th>#</th>
                <th>Customer</th>
                <th>Total</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((order, idx) => (
                <tr key={order.sale_id}>
                  <td>{idx + 1}</td>
                  <td>{order.user?.username || "-"}</td>
                  <td>${parseFloat(order.total_amount).toFixed(2)}</td>
                  <td>
                    <span
                      className={`badge ${
                        order.status === "paid" ? "bg-success" : "bg-warning text-dark"
                      }`}
                    >
                      {order.status}
                    </span>
                  </td>
                  <td>{dayjs(order.sale_date).format("YYYY-MM-DD")}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </Card.Body>
      </Card>
    </div>
  );
};

export default AdminDashboard;
