import React, { useState, useEffect } from "react";
import { Modal, Button, Form, Alert, Spinner } from "react-bootstrap";
import axios from "axios";

const CheckoutModal = ({ show, onClose, cart, onPaid }) => {
  const [method, setMethod] = useState("cash");
  const [paidAmount, setPaidAmount] = useState(cart?.total || 0);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [qr, setQr] = useState(null);

  const handleCheckout = async () => {
    setError(null);
    setLoading(true);

    try {
      const res = await axios.post("/api/payments", {
        sale_id: cart.sale_id,
        method,
        paid_amount: method === "cash" ? paidAmount : undefined
      });

      if (method === "bakong") {
        setQr(res.data.qr);
      } else {
        onPaid(res.data.payment);
        onClose();
      }
    } catch (err) {
      setError(err.response?.data?.message || "Checkout failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal show={show} onHide={onClose} centered>
      <Modal.Header closeButton>
        <Modal.Title>Checkout</Modal.Title>
      </Modal.Header>
      <Modal.Body>
        {error && <Alert variant="danger">{error}</Alert>}

        <Form.Group className="mb-3">
          <Form.Label>Payment Method</Form.Label>
          <Form.Select value={method} onChange={e => setMethod(e.target.value)}>
            <option value="cash">Cash</option>
            <option value="bakong">Bakong QR</option>
          </Form.Select>
        </Form.Group>

        {method === "cash" && (
          <Form.Group className="mb-3">
            <Form.Label>Paid Amount</Form.Label>
            <Form.Control
              type="number"
              value={paidAmount}
              min={cart?.total}
              onChange={e => setPaidAmount(parseFloat(e.target.value))}
            />
          </Form.Group>
        )}

        {method === "bakong" && qr && (
          <div className="text-center">
            <p>Scan this QR to pay:</p>
            <img src={qr} alt="Bakong QR" />
          </div>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onClose}>Cancel</Button>
        <Button variant="success" onClick={handleCheckout} disabled={loading}>
          {loading ? "Processing..." : "Pay"}
        </Button>
      </Modal.Footer>
    </Modal>
  );
};

export default CheckoutModal;