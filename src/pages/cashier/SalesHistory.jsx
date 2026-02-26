import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Spinner,
  Badge,
  ListGroup,
  Form,
  Modal,
  Table,
} from "react-bootstrap";
import dayjs from "dayjs";
import { getCashierSales, getSaleById, deleteSale } from "../../api/saleApi";
import { useReactToPrint } from "react-to-print";
import "bootstrap-icons/font/bootstrap-icons.css";

const SalesHistory = () => {
  const today = dayjs().format("YYYY-MM-DD");

  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState(today);
  const [endDate, setEndDate] = useState(today);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const printRef = useRef(null);

  // ================= FETCH SALES =================
  const fetchSales = async () => {
    setLoading(true);
    try {
      const res = await getCashierSales();
      setSales(res.data.data || res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // ================= DELETE =================
  const handleDelete = async (id, status) => {
    if (status !== "pending") return;

    if (window.confirm("Delete this sale?")) {
      try {
        await deleteSale(id);
        fetchSales();
      } catch (err) {
        alert("Failed to delete");
      }
    }
  };

  // ================= VIEW =================
  const handleView = async (sale) => {
    try {
      setLoading(true);
      const res = await getSaleById(sale.sale_id);
      setSelectedSale(res.data);
      setShowModal(true);
    } catch (err) {
      alert("Failed to fetch detail");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setSelectedSale(null);
  };

  // ================= PRINT =================
  const handlePrint = useReactToPrint({
    contentRef: printRef,
    documentTitle: "Invoice",
  });

  // ================= FILTER =================
  const filteredSales = useMemo(() => {
    return sales.filter((s) => {
      const saleDate = dayjs(s.created_at).format("YYYY-MM-DD");

      const matchesSearch =
        s.sale_id.toString().includes(search.trim()) ||
        (s.user?.username?.toLowerCase() || "").includes(
          search.trim().toLowerCase()
        );

      const inDateRange =
        (!startDate || saleDate >= startDate) &&
        (!endDate || saleDate <= endDate);

      return matchesSearch && inDateRange;
    });
  }, [sales, search, startDate, endDate]);

  // ================= GROUP BY DATE =================
  const groupedSales = useMemo(() => {
    return filteredSales.reduce((acc, sale) => {
      const date = dayjs(sale.created_at).format("YYYY-MM-DD");
      if (!acc[date]) acc[date] = [];
      acc[date].push(sale);
      return acc;
    }, {});
  }, [filteredSales]);

  const totalAmount = filteredSales.reduce(
    (sum, s) => sum + parseFloat(s.total_amount),
    0
  );

  return (
    <Container fluid className="mt-3">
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

      {/* Header */}
      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">Sales History (1 Day Grouped)</h3>
        </Col>
      </Row>

      {/* Filters */}
      <Row className="mb-3">
        <Col md={3}>
          <Form.Control
            placeholder="Search by ID or User"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </Col>
        <Col md="auto">
          <Button
            onClick={() => {
              setSearch("");
              setStartDate(today);
              setEndDate(today);
            }}
          >
            Today
          </Button>
        </Col>
      </Row>

      <Row>
        <Col md={8}>
          {Object.keys(groupedSales).length === 0 && (
            <p className="text-center text-muted">No sales found</p>
          )}

          {Object.keys(groupedSales)
            .sort((a, b) => dayjs(b).unix() - dayjs(a).unix())
            .map((date) => (
              <Card key={date} className="mb-4 shadow-sm">
                <Card.Header className="bg-primary text-white fw-bold">
                  📅 {dayjs(date).format("DD MMMM YYYY")}
                </Card.Header>

                <Card.Body>
                  {groupedSales[date].map((sale) => (
                    <Card
                      key={sale.sale_id}
                      className="mb-3 border-0 shadow-sm"
                    >
                      <Card.Body>
                        <div className="d-flex justify-content-between">
                          <div>
                            <h6>Invoice #{sale.sale_id}</h6>
                            <small className="text-muted">
                              {dayjs(sale.created_at).format("HH:mm")}
                            </small>
                            <br />
                            <Badge
                              bg={
                                sale.status === "paid"
                                  ? "success"
                                  : "warning"
                              }
                            >
                              {sale.status.toUpperCase()}
                            </Badge>
                          </div>

                          <div className="text-end">
                            <h5>
                              $
                              {parseFloat(sale.total_amount).toFixed(2)}
                            </h5>
                            <div className="mt-2 d-flex gap-2">
                              <Button
                                size="sm"
                                variant="primary"
                                onClick={() => handleView(sale)}
                              >
                                <i className="bi bi-eye"></i>
                              </Button>
                              <Button
                                size="sm"
                                variant="danger"
                                disabled={sale.status !== "pending"}
                                onClick={() =>
                                  handleDelete(
                                    sale.sale_id,
                                    sale.status
                                  )
                                }
                              >
                                <i className="bi bi-trash"></i>
                              </Button>
                            </div>
                          </div>
                        </div>
                      </Card.Body>
                    </Card>
                  ))}
                </Card.Body>
              </Card>
            ))}
        </Col>

        {/* Summary */}
        <Col md={4}>
          <Card className="shadow-sm p-3">
            <h5>Summary</h5>
            <ListGroup variant="flush">
              <ListGroup.Item>
                Total Sales: {filteredSales.length}
              </ListGroup.Item>
              <ListGroup.Item>
                Revenue: ${totalAmount.toFixed(2)}
              </ListGroup.Item>
              <ListGroup.Item>
                Paid:{" "}
                {filteredSales.filter((s) => s.status === "paid").length}
              </ListGroup.Item>
              <ListGroup.Item>
                Pending:{" "}
                {filteredSales.filter((s) => s.status === "pending").length}
              </ListGroup.Item>
            </ListGroup>
          </Card>
        </Col>
      </Row>

            {/* Modal */}
            <Modal show={showModal} onHide={handleClose} size="lg">
              <Modal.Header closeButton>
                <Modal.Title>Sale Invoice</Modal.Title>
              </Modal.Header>
      
              <Modal.Body>
                {selectedSale && (
                  <div ref={printRef} className="invoice-container">
                    {/* Header */}
                    <div className="invoice-header">
                      <h2 className="store-name">My POS Coffee Shop</h2>
                      <p className="store-address">Phnom Penh, Cambodia</p>
                    </div>
      
                    {/* Sale Info */}
                    <div className="invoice-info d-flex justify-content-between">
                      <div>
                        <p>
                          <strong>Invoice No:</strong> {selectedSale.sale_id}
                        </p>
                        <p>
                          <strong>Date:</strong>{" "}
                          {dayjs(selectedSale.sale_date).format("DD/MM/YYYY HH:mm")}
                        </p>
                      </div>
                      <div>
                        <p>
                          <strong>Customer:</strong>{" "}
                          {selectedSale.user?.username || "Walk-in"}
                        </p>
                        <p>
                          <strong>Status:</strong> {selectedSale.status}
                        </p>
                      </div>
                    </div>
      
                    {/* Products Table */}
                    <Table hover responsive className="invoice-table">
                      <thead>
                        <tr>
                          <th>#</th>
                          <th>Product</th>
                          <th>Size</th>
                          <th>Qty</th>
                          <th>Price</th>
                          <th>Subtotal</th>
                        </tr>
                      </thead>
                      <tbody>
                        {selectedSale.details?.map((item, idx) => (
                          <tr key={idx}>
                            <td>{idx + 1}</td>
                            <td>{item.product?.product_name}</td>
                            <td>{item.size?.name || "-"}</td>
                            <td>{item.quantity}</td>
                            <td>${parseFloat(item.price).toFixed(2)}</td>
                            <td>${parseFloat(item.subtotal).toFixed(2)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
      
                    {/* Total & Payment */}
                    <div className="invoice-total text-end">
                      <h4>Total: ${parseFloat(selectedSale.total_amount).toFixed(2)}</h4>
                    </div>
      
                    {selectedSale.payment && (
                      <div className="invoice-payment mt-3">
                        <p>
                          <strong>Payment Method:</strong>{" "}
                          {selectedSale.payment.method}
                        </p>
                        <p>
                          <strong>Paid Amount:</strong>{" "}
                          ${parseFloat(selectedSale.payment.paid_amount).toFixed(2)}
                        </p>
                        <p>
                          <strong>Change:</strong>{" "}
                          ${parseFloat(selectedSale.payment.change_amount).toFixed(2)}
                        </p>
                        <p>
                          <strong>Currency:</strong> {selectedSale.payment.currency}
                        </p>
                      </div>
                    )}
      
                    {/* Footer */}
                    <div className="invoice-footer mt-3 text-center">
                      <p>Thank you for your purchase ❤️</p>
                    </div>
                  </div>
                )}
              </Modal.Body>
      
              <Modal.Footer>
                <Button
                  variant="success"
                  onClick={handlePrint}
                  disabled={!selectedSale}
                >
                  Print Invoice
                </Button>
                <Button variant="secondary" onClick={handleClose}>
                  Close
                </Button>
              </Modal.Footer>
            </Modal>
    </Container>
  );
};

export default SalesHistory;