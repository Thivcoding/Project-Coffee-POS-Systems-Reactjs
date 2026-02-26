import React, { useEffect, useState, useMemo, useRef } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Spinner,
  Button,
  Table,
} from "react-bootstrap";
import dayjs from "dayjs";
import { getCashierSales } from "../../api/saleApi";
import { useReactToPrint } from "react-to-print";

// ── Print-only styles injected once ──────────────────────────────────────────
const printStyles = `
  @media print {
    body * { visibility: hidden !important; }
    #print-area, #print-area * { visibility: visible !important; }
    #print-area {
      position: fixed !important;
      inset: 0 !important;
      padding: 24px !important;
      background: #fff !important;
    }
    .no-print { display: none !important; }
  }
`;

const DailyReport = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const today = dayjs().format("YYYY-MM-DD");

  // The ref must be attached to a plain DOM element (div), NOT a React component
  const printRef = useRef(null);

  // ── Fetch ──────────────────────────────────────────────────────────────────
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

  // ── Today filter ───────────────────────────────────────────────────────────
  const todaySales = useMemo(
    () =>
      sales.filter(
        (s) => dayjs(s.created_at).format("YYYY-MM-DD") === today
      ),
    [sales, today]
  );

  // ── Summary ────────────────────────────────────────────────────────────────
  const totalOrders = todaySales.length;
  const totalRevenue = todaySales.reduce(
    (sum, s) => sum + Number(s.total_amount || 0),
    0
  );
  const paidCount = todaySales.filter((s) => s.status === "paid").length;
  const pendingCount = todaySales.filter((s) => s.status === "pending").length;

  // ── Payment breakdown ──────────────────────────────────────────────────────
  const cashTotal = todaySales
    .filter((s) => s.payment?.method === "cash")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);

  const bakongTotal = todaySales
    .filter((s) => s.payment?.method === "bakong")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);

  const cardTotal = todaySales
    .filter((s) => s.payment?.method === "card")
    .reduce((sum, s) => sum + Number(s.payment?.paid_amount || 0), 0);

  // ── Print handler ──────────────────────────────────────────────────────────
  // react-to-print v2 uses `content`, v3 uses `contentRef`
  // The safest approach that works for both:
  const handlePrint = useReactToPrint({
    // v3 API
    contentRef: printRef,
    documentTitle: `Daily_Report_${today}`,
    // Fallback for v2 API (one of these will be used depending on version)
    content: () => printRef.current,
  });

  return (
    <>
      {/* Inject print CSS */}
      <style>{printStyles}</style>

      <Container className="py-4">
        {loading && (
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
                              <p className="text-secondary mb-0" style={{ fontSize: "14px" }}>
                                Please wait a moment...
                              </p>
                            </div>
                          </div>
                        </div>
        )}

        {/* ══ PRINT AREA ══════════════════════════════════════════════════════ */}
        {/* id="print-area" is used by the CSS above; ref is used by react-to-print */}
        <div id="print-area" ref={printRef} style={{ background: "#fff" }}>
          {/* Header */}
          <div className="text-center mb-4">
            <h4 className="fw-bold">Daily Cashier Report</h4>
            <p className="text-muted mb-0">
              Date: {dayjs(today).format("DD MMMM YYYY")}
            </p>
          </div>

          {/* Summary cards */}
          <Row className="g-3 mb-4">
            {[
              { label: "Total Orders", value: totalOrders },
              { label: "Total Revenue", value: `$${totalRevenue.toFixed(2)}` },
              { label: "Paid", value: paidCount },
              { label: "Pending", value: pendingCount },
              { label: "Cash", value: `$${cashTotal.toFixed(2)}` },
              { label: "Bakong", value: `$${bakongTotal.toFixed(2)}` },
              { label: "Card", value: `$${cardTotal.toFixed(2)}` },
            ].map(({ label, value }) => (
              <Col xs={6} md={3} key={label}>
                <Card className="text-center h-100 shadow-sm">
                  <Card.Body>
                    <div className="text-muted small">{label}</div>
                    <div className="fw-bold fs-5">{value}</div>
                  </Card.Body>
                </Card>
              </Col>
            ))}
          </Row>

          {/* Sales table */}
          <Table bordered hover responsive size="sm">
            <thead className="table-primary">
              <tr>
                <th>#</th>
                <th>Invoice</th>
                <th>Time</th>
                <th>Total</th>
                <th>Payment</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {todaySales.length > 0 ? (
                todaySales.map((sale, index) => (
                  <tr key={sale.sale_id ?? index}>
                    <td>{index + 1}</td>
                    <td>{sale.sale_id}</td>
                    <td>{dayjs(sale.created_at).format("HH:mm")}</td>
                    <td>${Number(sale.total_amount).toFixed(2)}</td>
                    <td>{sale.payment?.method?.toUpperCase() ?? "—"}</td>
                    <td>
                      <span
                        className={`badge ${
                          sale.status === "paid"
                            ? "bg-success"
                            : "bg-warning text-dark"
                        }`}
                      >
                        {sale.status.toUpperCase()}
                      </span>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="text-center text-muted py-3">
                    No sales today
                  </td>
                </tr>
              )}
            </tbody>
          </Table>

          {/* Footer (visible only on print) */}
          <div className="text-center mt-4 small text-muted">
            Printed on {dayjs().format("DD/MM/YYYY HH:mm")}
          </div>
        </div>
        {/* ══ END PRINT AREA ══════════════════════════════════════════════════ */}

        {/* Print button — hidden when printing */}
        <div className="text-end mt-3 no-print">
          <Button variant="primary" onClick={handlePrint}>
            🖨️ Print Daily Report
          </Button>
        </div>
      </Container>
    </>
  );
};

export default DailyReport;