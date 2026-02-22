import React, { useEffect, useState } from "react";
import {
  Container,
  Row,
  Col,
  Card,
  Button,
  Form,
  Spinner,
  Badge,
  ListGroup,
  Modal,
  Alert,
} from "react-bootstrap";
import { getProductsByCashier } from "../../api/productApi";
import {
  createCart,
  addCartItem,
  getCart,
  updateCartItem,
  removeCartItem,
  checkoutCart,
} from "../../api/cartApi";
import { createPayment, checkBakongPayment } from "../../api/paymentApi";
import "../../style/product.css";

import { QRCodeSVG } from "qrcode.react";

const Product = () => {
  const [products, setProducts] = useState([]);
  const [filteredProducts, setFilteredProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [cartId, setCartId] = useState(null);
  const [cart, setCart] = useState(null);

  const [loadingProducts, setLoadingProducts] = useState(false);
  const [loadingCart, setLoadingCart] = useState(false);
  const [addingLoading, setAddingLoading] = useState(false);

  const [showSizeModal, setShowSizeModal] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [selectedSize, setSelectedSize] = useState(null);

  const [showCheckoutModal, setShowCheckoutModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [paidAmount, setPaidAmount] = useState(0);
  const [qr, setQr] = useState(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [checkoutError, setCheckoutError] = useState(null);

  // ================= INIT =================
  useEffect(() => {
    fetchProducts();
    initCart();
  }, []);

  const fetchProducts = async () => {
    try {
      setLoadingProducts(true);
      const res = await getProductsByCashier();
      const data = res.data;
      setProducts(data);
      setFilteredProducts(data);
      const uniqueCategories = ["All", ...new Set(data.map((p) => p.category?.category_name))];
      setCategories(uniqueCategories);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const initCart = async () => {
    try {
      const res = await createCart();
      setCartId(res.data.cart_id);
      await refreshCart(res.data.cart_id);
    } catch (err) {
      console.log("Create cart error:", err);
    }
  };

  const refreshCart = async (id = cartId) => {
    if (!id) return;
    try {
      setLoadingCart(true);
      const res = await getCart(id);
      setCart(res.data);
    } catch (err) {
      console.log("Refresh cart error:", err);
    } finally {
      setLoadingCart(false);
    }
  };

  // ================= FILTER =================
  useEffect(() => {
    let data = [...products];
    if (activeCategory !== "All") data = data.filter((p) => p.category?.category_name === activeCategory);
    if (search) data = data.filter((p) => p.product_name.toLowerCase().includes(search.toLowerCase()));
    setFilteredProducts(data);
  }, [search, activeCategory, products]);

  // ================= MODAL =================
  const openSizeModal = (product) => {
    setSelectedProduct(product);
    setSelectedSize(null);
    setShowSizeModal(true);
  };

  const handleAddWithSize = async () => {
    if (!cartId || !selectedSize) return;
    try {
      setAddingLoading(true);
      await addCartItem({
        cart_id: cartId,
        product_id: selectedProduct.product_id,
        size_id: selectedSize.id || selectedSize.size_id,
        quantity: 1,
      });
      await refreshCart();
      setShowSizeModal(false);
    } catch (err) {
      console.log("Add error:", err.response?.data || err);
      alert("Add failed!");
    } finally {
      setAddingLoading(false);
    }
  };

  const handleUpdateQuantity = async (itemId, newQty) => {
    if (newQty < 1) return;
    try {
      await updateCartItem(itemId, { quantity: newQty });
      await refreshCart();
    } catch (err) {
      console.log("Update quantity error:", err);
    }
  };

  const handleRemoveItem = async (itemId) => {
    try {
      await removeCartItem(itemId);
      await refreshCart();
    } catch (err) {
      console.log("Remove item error:", err);
    }
  };

  // ================= CHECKOUT =================
  const openCheckoutModal = () => {
    setPaymentMethod("cash");
    setPaidAmount(cart.total || 0);
    setQr(null);
    setCheckoutError(null);
    setShowCheckoutModal(true);
  };

const handleCheckout = async () => {
  if (!cartId || !cart?.items?.length) {
    setCheckoutError("Cart is empty!");
    return;
  }

  setCheckoutError(null);
  setCheckoutLoading(true);

  try {
    // ================== STEP 1: Checkout cart ==================
    const checkoutRes = await checkoutCart(cartId);
    const sale = checkoutRes.data; // your cart object with sale_id
    if (!sale?.sale_id) {
      throw new Error("Sale not created. Please try again.");
    }

    // ================== STEP 2: Create payment ==================
    const paymentRes = await createPayment({
      sale_id: sale.sale_id, // <-- MUST send sale_id here
      method: paymentMethod,
      paid_amount: paymentMethod === "cash" ? paidAmount : undefined,
    });

    const payment = paymentRes.data.payment;
    if (!payment) throw new Error("Payment not created. Try again.");

    // ================== STEP 3: Handle Bakong ==================
    if (paymentMethod === "bakong") {
      console.log(paymentRes.data);
      
      setQr(paymentRes.data.qr); // show QR code

      const interval = setInterval(async () => {
        try {
          const statusRes = await checkBakongPayment(payment.payment_id);
          if (statusRes.data.payment.status === "paid") {
            clearInterval(interval);
            alert("Bakong payment completed!");
            setShowCheckoutModal(false);
            initCart(); // reset cart
          }
        } catch (err) {
          console.log("Bakong polling error:", err);
        }
      }, 5000);
    } else {
      // ================== CASH PAYMENT ==================
      alert("Cash payment success!");
      setShowCheckoutModal(false);
      initCart(); // reset cart
    }
  } catch (err) {
    console.log("Checkout error:", err);
    setCheckoutError(err.response?.data?.message || err.message || "Checkout failed");
  } finally {
    setCheckoutLoading(false);
  }
};
  // ================= RENDER =================
  return (
    <Container fluid className="mt-3">
      <Row>
        {/* LEFT SIDE */}
        <Col md={8}>
          <Card className="shadow-sm p-3">
            <h4 className="mb-3">☕ Coffee POS</h4>
            <Form.Control
              type="text"
              placeholder="Search product..."
              className="mb-3"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <div className="mb-3">
              {categories.map((cat, index) => (
                <Button
                  key={index}
                  size="sm"
                  className="me-2 mb-2"
                  variant={activeCategory === cat ? "dark" : "outline-dark"}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </Button>
              ))}
            </div>
            {loadingProducts ? (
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
                    ) : (
              <Row>
                {filteredProducts.map((product) => (
                  <Col md={4} key={product.product_id} className="mb-4">
                    <Card className="h-100 shadow-sm border-0">
                      <div style={{ height: "200px" }}>
                        <Card.Img
                          src={product.image}
                          style={{ height: "100%", objectFit: "cover" }}
                        />
                      </div>
                      <Card.Body className="d-flex flex-column">
                        <Card.Title>{product.product_name}</Card.Title>
                        <Badge bg="secondary" className="mb-2">
                          {product.category?.category_name}
                        </Badge>
                        <Button
                          variant="dark"
                          className="w-100 mt-auto"
                          onClick={() => openSizeModal(product)}
                        >
                          Select Size
                        </Button>
                      </Card.Body>
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </Card>
        </Col>

        {/* RIGHT SIDE CART */}
        <Col md={4}>
          <Card className="shadow-sm p-3">
            <h5>🛒 Cart</h5>
            {loadingCart ? (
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
                    ) : cart?.items?.length > 0 ? (
              <>
                <ListGroup className="mb-3">
                  {cart.items.map((item) => (
                    <ListGroup.Item
                      key={item.cart_item_id}
                      className="d-flex flex-column"
                    >
                      <div className="d-flex justify-content-between">
                        <div>
                          <strong>{item.product.product_name}</strong>
                          <br />
                          <small className="text-muted">
                            Size: {item.size?.name || item.size_id}
                          </small>
                        </div>
                        <div>${item.subtotal}</div>
                      </div>
                      <div className="d-flex align-items-center gap-2 mt-2">
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            handleUpdateQuantity(item.cart_item_id, item.quantity - 1)
                          }
                          disabled={item.quantity <= 1}
                        >
                          -
                        </Button>
                        <span>{item.quantity}</span>
                        <Button
                          size="sm"
                          variant="success"
                          onClick={() =>
                            handleUpdateQuantity(item.cart_item_id, item.quantity + 1)
                          }
                        >
                          +
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() => handleRemoveItem(item.cart_item_id)}
                        >
                          <i className="bi bi-trash"></i>
                        </Button>
                      </div>
                    </ListGroup.Item>
                  ))}
                </ListGroup>

                <h5 className="text-end">Total: ${cart.total.toFixed(2)}</h5>
                <Button
                  variant="success"
                  className="w-100"
                  onClick={openCheckoutModal}
                >
                  Checkout
                </Button>
              </>
            ) : (
              <p className="text-muted">Cart is empty</p>
            )}
          </Card>
        </Col>
      </Row>

      {/* SIZE MODAL */}
      <Modal show={showSizeModal} onHide={() => setShowSizeModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>{selectedProduct?.product_name}</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          <img
            src={selectedProduct?.image}
            style={{ width: "100%", height: "200px", objectFit: "cover", borderRadius: "10px" }}
          />
          <h6 className="mt-3">Select Size</h6>
          <div className="d-flex gap-2 flex-wrap">
            {selectedProduct?.sizes?.map((size) => (
              <Button
                key={size.id || size.size_id}
                variant={
                  selectedSize?.id === size.id || selectedSize?.size_id === size.size_id
                    ? "dark"
                    : "outline-dark"
                }
                onClick={() => setSelectedSize(size)}
              >
                {size.name}
              </Button>
            ))}
          </div>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowSizeModal(false)}>
            Cancel
          </Button>
          <Button
            variant="success"
            disabled={!selectedSize || addingLoading}
            onClick={handleAddWithSize}
          >
            {addingLoading ? "Adding..." : "Add to Cart"}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* CHECKOUT MODAL */}
      <Modal show={showCheckoutModal} onHide={() => setShowCheckoutModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>Checkout Payment</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {checkoutError && <Alert variant="danger">{checkoutError}</Alert>}
          <Form.Group className="mb-3">
            <Form.Label>Payment Method</Form.Label>
            <Form.Select
              value={paymentMethod}
              onChange={(e) => setPaymentMethod(e.target.value)}
            >
              <option value="cash">Cash</option>
              <option value="bakong">Bakong QR</option>
            </Form.Select>
          </Form.Group>

          {paymentMethod === "cash" && (
            <Form.Group className="mb-3">
              <Form.Label>Paid Amount</Form.Label>
              <Form.Control
                type="number"
                value={paidAmount}
                min={cart?.total || 0}
                onChange={(e) => setPaidAmount(parseFloat(e.target.value))}
              />
            </Form.Group>
          )}

          {paymentMethod === "bakong" && qr && (
            <div className="text-center">
              <p>Scan this QR to pay:</p>
              <QRCodeSVG
                value={qr}
                size={200}            // width & height in px
                level="H"             // high error correction
                includeMargin={true}  // optional padding
              />
            </div>
          )}
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setShowCheckoutModal(false)}>
            Cancel
          </Button>
          <Button
            variant="success"
            onClick={handleCheckout}
            disabled={checkoutLoading}
          >
            {checkoutLoading ? "Processing..." : "Pay"}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default Product;