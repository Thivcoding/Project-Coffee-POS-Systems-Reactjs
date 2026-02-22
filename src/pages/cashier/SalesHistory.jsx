import React, { useState, useEffect, useRef } from "react";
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
  Pagination,
  Modal,
  Table,
} from "react-bootstrap";
import dayjs from "dayjs";
import { getCashierSales, getSaleById, deleteSale } from "../../api/saleApi";
import { useReactToPrint } from "react-to-print";
import "bootstrap-icons/font/bootstrap-icons.css";

const SalesHistory = () => {
  const [sales, setSales] = useState([]);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [canPrint, setCanPrint] = useState(false);

  const itemsPerPage = 5;
  const printRef = useRef(null);

  // Fetch all sales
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

  // Delete sale (only pending)
  const handleDelete = async (id, status) => {
    if (status !== "pending") return;
    if (window.confirm("Are you sure you want to delete this sale?")) {
      try {
        await deleteSale(id);
        fetchSales();
      } catch (err) {
        alert("Failed to delete sale");
      }
    }
  };

  // View full sale
  const handleView = async (sale) => {
    try {
      setLoading(true);
      const res = await getSaleById(sale.sale_id);
      setSelectedSale(res.data);
      setShowModal(true);
    } catch (err) {
      console.error(err);
      alert("Failed to fetch sale detail");
    } finally {
      setLoading(false);
    }
  };

  // Close modal
  const handleClose = () => {
    setShowModal(false);
    setSelectedSale(null);
    setCanPrint(false);
  };

  // Print
   const handlePrint = useReactToPrint({
      contentRef: printRef,
      documentTitle: "Invoice",
    });

  // Filter & pagination
  const filteredSales = sales.filter((s) => {
    const saleDate = dayjs(s.created_at).format("YYYY-MM-DD");
    const matchesSearch =
      s.sale_id.toString().includes(search.trim()) ||
      (s.user?.username?.toLowerCase() || "").includes(search.trim().toLowerCase());
    const inDateRange =
      (!startDate || saleDate >= startDate) && (!endDate || saleDate <= endDate);
    return matchesSearch && inDateRange;
  });

  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSales = filteredSales.slice(indexOfFirst, indexOfLast);

  const totalAmount = filteredSales.reduce(
    (sum, s) => sum + parseFloat(s.total_amount),
    0
  );

  return (
    <Container fluid className="mt-3">
      {/* Loading overlay */}
      {loading && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0,0,0,0.3)",
            backdropFilter: "blur(4px)",
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
          }}
        >
          <Spinner animation="border" role="status" />
        </div>
      )}

      {/* Header */}
      <Row className="mb-3">
        <Col>
          <h3 className="fw-bold">Sales History</h3>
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
              setStartDate("");
              setEndDate("");
              fetchSales();
            }}
          >
            Reset
          </Button>
        </Col>
      </Row>

      {/* Sales List */}
      <Row>
        <Col md={8}>
          <Card className="shadow-sm p-3">
            <h5 className="mb-3">All Sales</h5>
            {currentSales.map((sale) => (
              <Card key={sale.sale_id} className="mb-3 shadow-sm border-0">
                <Card.Body className="d-flex flex-column">
                  <div className="d-flex justify-content-between">
                    <div>
                      <h6>Invoice #{sale.sale_id}</h6>
                      <p className="text-muted mb-1">
                        {dayjs(sale.created_at).format("DD-MM-YYYY HH:mm")}
                      </p>
                      <Badge bg={sale.status === "paid" ? "success" : "warning"}>
                        {sale.status.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-end">
                      <h5>${parseFloat(sale.total_amount).toFixed(2)}</h5>
                    </div>
                  </div>
                  <div className="mt-2 d-flex gap-2">
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => handleView(sale)}
                    >
                      <i className="bi bi-eye me-1"></i> View
                    </Button>
                    <Button
                      size="sm"
                      variant="danger"
                      onClick={() => handleDelete(sale.sale_id, sale.status)}
                      disabled={sale.status !== "pending"}
                    >
                      <i className="bi bi-trash me-1"></i> Delete
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            ))}

            {currentSales.length === 0 && (
              <p className="text-center text-muted">No sales found</p>
            )}

            <Pagination className="justify-content-center">
              {[...Array(totalPages)].map((_, i) => (
                <Pagination.Item
                  key={i}
                  active={i + 1 === currentPage}
                  onClick={() => setCurrentPage(i + 1)}
                >
                  {i + 1}
                </Pagination.Item>
              ))}
            </Pagination>
          </Card>
        </Col>

        {/* Summary */}
        <Col md={4}>
          <Card className="shadow-sm p-3">
            <h5>Summary</h5>
            <ListGroup variant="flush">
              <ListGroup.Item>Total Sales: {filteredSales.length}</ListGroup.Item>
              <ListGroup.Item>
                Total Revenue: ${totalAmount.toFixed(2)}
              </ListGroup.Item>
              <ListGroup.Item>
                Paid: {filteredSales.filter((s) => s.status === "paid").length}
              </ListGroup.Item>
              <ListGroup.Item>
                Pending: {filteredSales.filter((s) => s.status === "pending").length}
              </ListGroup.Item>
            </ListGroup>
          </Card>
        </Col>
      </Row>

      {/* Modal */}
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