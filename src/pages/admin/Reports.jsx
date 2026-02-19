import React, { useEffect, useState } from "react";
import { Table, Button, Row, Col, Form, Spinner, Pagination, Card, Modal } from "react-bootstrap";
import dayjs from "dayjs";
import { getSales } from "../../api/saleApi";

const Reports = () => {
  const [sales, setSales] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedSale, setSelectedSale] = useState(null);
  const [showModal, setShowModal] = useState(false);

  const itemsPerPage = 5;

  const fetchSales = async () => {
    setIsLoading(true);
    try {
      const { data } = await getSales();
      setSales(data);
    } catch (error) {
      console.error(error.response?.data || error.message);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchSales();
  }, []);

  // Filter sales by search & date
  const filteredSales = sales.filter((sale) => {
    const saleDate = dayjs(sale.sale_date).format("YYYY-MM-DD");
    const matchesSearch =
      sale.sale_id.toString().includes(search) ||
      sale.user?.username?.toLowerCase().includes(search.toLowerCase());
    const inDateRange =
      (!startDate || saleDate >= startDate) &&
      (!endDate || saleDate <= endDate);
    return matchesSearch && inDateRange;
  });

  // Pagination
  const indexOfLast = currentPage * itemsPerPage;
  const indexOfFirst = indexOfLast - itemsPerPage;
  const currentSales = filteredSales.slice(indexOfFirst, indexOfLast);
  const totalPages = Math.ceil(filteredSales.length / itemsPerPage);

  // Total amount
  const totalAmount = filteredSales.reduce(
    (sum, sale) => sum + parseFloat(sale.total_amount),
    0
  );

  const handleView = (sale) => {
    setSelectedSale(sale);
    setShowModal(true);
  };
  const handleClose = () => setShowModal(false);

  return (
    <div className="container mt-2">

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

      <Row className="mb-4 align-items-center">
        <Col>
          <h3 className="fw-bold">Sales Reports</h3>
        </Col>
      </Row>

      {/* Filters */}
      <Row className="mb-3">
        <Col md={3}>
          <Form.Control
            placeholder="Search by ID or User..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            disabled={isLoading}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            placeholder="Start Date"
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
            disabled={isLoading}
          />
        </Col>
        <Col md={3}>
          <Form.Control
            type="date"
            placeholder="End Date"
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
            disabled={isLoading}
          />
        </Col>
        <Col md="auto">
          <Button onClick={fetchSales} disabled={isLoading}>
            Reset
          </Button>
        </Col>
      </Row>

      <Card className="shadow-sm border-0">
        <Card.Body>
          {!isLoading && (
            <>
              <Table hover responsive>
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Sale ID</th>
                    <th>Customer</th>
                    <th>Total Items</th>
                    <th>Total Amount</th>
                    <th>Status</th>
                    <th>Date</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentSales.map((s, idx) => (
                    <tr key={s.sale_id}>
                      <td>{indexOfFirst + idx + 1}</td>
                      <td>{s.sale_id}</td>
                      <td>{s.user?.username || "-"}</td>
                      <td>{s.details?.reduce((sum, d) => sum + d.quantity, 0)}</td>
                      <td>${parseFloat(s.total_amount).toFixed(2)}</td>
                      <td>{s.status}</td>
                      <td>{dayjs(s.sale_date).format("DD/MM/YYYY HH:mm")}</td>
                      <td>
                        <Button
                          size="sm"
                          variant="primary"
                          className="me-2"
                          onClick={() => handleView(s)}
                        >
                          View
                        </Button>
                      </td>
                    </tr>
                  ))}
                  {currentSales.length === 0 && (
                    <tr>
                      <td colSpan={8} className="text-center">
                        No sales found
                      </td>
                    </tr>
                  )}
                </tbody>
              </Table>

              {/* Pagination */}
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

              <div className="mt-3 fw-bold text-end">
                Total Amount: ${totalAmount.toFixed(2)}
              </div>
            </>
          )}
        </Card.Body>
      </Card>

      {/* Sale Details Modal */}
      <Modal show={showModal} onHide={handleClose} size="lg">
        <Modal.Header closeButton>
          <Modal.Title>Sale Details</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {selectedSale ? (
            <>
              <p><strong>Sale ID:</strong> {selectedSale.sale_id}</p>
              <p><strong>Customer:</strong> {selectedSale.user?.username}</p>
              <p><strong>Status:</strong> {selectedSale.status}</p>
              <p><strong>Date:</strong> {dayjs(selectedSale.sale_date).format("DD/MM/YYYY HH:mm")}</p>

              {/* Sale items */}
              <Table hover responsive>
                <thead className="table-light">
                  <tr>
                    <th>#</th>
                    <th>Product</th>
                    <th>Image</th>
                    <th>Size</th>
                    <th>Qty</th>
                    <th>Price</th>
                    <th>Subtotal</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedSale.details?.map((d, i) => (
                    <tr key={i}>
                      <td>{i + 1}</td>
                      <td>{d.product?.product_name}</td>
                      <td>
                        {d.product?.image && (
                          <img
                            src={d.product.image}
                            alt={d.product.product_name}
                            width={50}
                          />
                        )}
                      </td>
                      <td>{d.size?.name || "-"}</td>
                      <td>{d.quantity}</td>
                      <td>${parseFloat(d.price).toFixed(2)}</td>
                      <td>${parseFloat(d.subtotal).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>

              {/* Payment info */}
              {selectedSale.payment && (
                <>
                  <h5>Payment</h5>
                  <p><strong>Method:</strong> {selectedSale.payment.method}</p>
                  <p><strong>Status:</strong> {selectedSale.payment.status}</p>
                  <p><strong>Paid:</strong> ${parseFloat(selectedSale.payment.paid_amount).toFixed(2)}</p>
                  <p><strong>Change:</strong> ${parseFloat(selectedSale.payment.change_amount).toFixed(2)}</p>
                </>
              )}

              <p className="text-end fw-bold">
                Total: ${parseFloat(selectedSale.total_amount).toFixed(2)}
              </p>
            </>
          ) : (
            <p>No data</p>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={handleClose}>
            Close
          </Button>
        </Modal.Footer>
      </Modal>
    </div>
  );
};

export default Reports;
