import React, { useEffect, useState } from "react";
import { Container, Row, Col, Card, ListGroup, Spinner, Button } from "react-bootstrap";
import dayjs from "dayjs";
import { getCashierSales } from "../../api/saleApi";

const CashierDashboard = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);

  const today = dayjs().format("YYYY-MM-DD");

  // ================= FETCH SALES =================
  const fetchSales = async () => {
    setLoading(true);
    try {
      const res = await getCashierSales();
      setSales(res?.data?.data || res?.data || []);
    } catch (err) {
      console.error("Fetch Error:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // ================= TODAY SALES =================
  const todaySales = sales.filter(
    (s) => dayjs(s.created_at).format("YYYY-MM-DD") === today
  );

  const totalOrders = todaySales.length;
  const totalRevenue = todaySales.reduce((sum, s) => sum + Number(s.total_amount || 0), 0);
  const paidCount = todaySales.filter((s) => s.status === "paid").length;
  const pendingCount = todaySales.filter((s) => s.status === "pending").length;

  const cashTotal = todaySales
    .filter((s) => s.payment?.method === "cash")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);
  const bakongTotal = todaySales
    .filter((s) => s.payment?.method === "bakong")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);
  const cardTotal = todaySales
    .filter((s) => s.payment?.method === "card")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);

  return (
    <Container className="mt-4">
      <h3 className="mb-4">☕ Cashier Dashboard - Coffee Shop</h3>

      {loading ? (
        <div className="text-center">
          <Spinner animation="border" />
        </div>
      ) : (
        <Row className="g-4">
          {/* TOTAL ORDERS */}
          <Col md={3}>
            <Card className="shadow-sm text-center p-3">
              <h5>Total Orders</h5>
              <h3>{totalOrders}</h3>
            </Card>
          </Col>

          {/* TOTAL REVENUE */}
          <Col md={3}>
            <Card className="shadow-sm text-center p-3">
              <h5>Total Revenue</h5>
              <h3>${totalRevenue.toFixed(2)}</h3>
            </Card>
          </Col>

          {/* PAID */}
          <Col md={3}>
            <Card className="shadow-sm text-center p-3">
              <h5>Paid Orders</h5>
              <h3>{paidCount}</h3>
            </Card>
          </Col>

          {/* PENDING */}
          <Col md={3}>
            <Card className="shadow-sm text-center p-3">
              <h5>Pending Orders</h5>
              <h3>{pendingCount}</h3>
            </Card>
          </Col>

          {/* PAYMENT BREAKDOWN */}
          <Col md={12}>
            <Card className="shadow-sm p-3">
              <h5 className="mb-3">Payment Breakdown</h5>
              <ListGroup horizontal>
                <ListGroup.Item>Cash: ${cashTotal.toFixed(2)}</ListGroup.Item>
                <ListGroup.Item>Bakong: ${bakongTotal.toFixed(2)}</ListGroup.Item>
                <ListGroup.Item>Card: ${cardTotal.toFixed(2)}</ListGroup.Item>
              </ListGroup>
            </Card>
          </Col>

          {/* QUICK ACTIONS */}
          <Col md={12}>
            <Card className="shadow-sm p-3">
              <h5 className="mb-3">Quick Actions</h5>
              <div className="d-flex gap-2">
                <Button variant="primary">New Sale</Button>
                <Button variant="success">Print Daily Report</Button>
                <Button variant="info">View Sales History</Button>
              </div>
            </Card>
          </Col>
        </Row>
      )}
    </Container>
  );
};

export default CashierDashboard;