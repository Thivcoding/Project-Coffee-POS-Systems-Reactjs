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
import { ToastContainer, toast } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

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
console.log(selectedProduct);

  const fetchProducts = async () => {
    setLoadingProducts(true);
    try {
      const res = await getProductsByCashier();
      const data = res.data;
      // console.log(data);
      
      setProducts(data);
      setFilteredProducts(data);
      setCategories(["All", ...new Set(data.map((p) => p.category?.category_name))]);
    } catch (err) {
      console.log(err);
    } finally {
      setLoadingProducts(false);
    }
  };

  const initCart = async () => {
    const res = await createCart();
    setCartId(res.data.cart_id);
    refreshCart(res.data.cart_id);
  };

  const refreshCart = async (id = cartId) => {
    if (!id) return;
    setLoadingCart(true);
    const res = await getCart(id);
    console.log(res.data);
    
    setCart(res.data);
    setLoadingCart(false);
  };

  // ================= FILTER =================
  useEffect(() => {
    let data = [...products];
    if (activeCategory !== "All")
      data = data.filter((p) => p.category?.category_name === activeCategory);
    if (search)
      data = data.filter((p) =>
        p.product_name.toLowerCase().includes(search.toLowerCase())
      );
    setFilteredProducts(data);
  }, [search, activeCategory, products]);

  // ================= CART ACTIONS =================
  const openSizeModal = (product) => {
    setSelectedProduct(product);
    setSelectedSize(null);
    setShowSizeModal(true);
  };

  const handleAddWithSize = async () => {
    if (!selectedSize) return;  
    setAddingLoading(true);
    try {
      await addCartItem({
        cart_id: cartId,
        product_id: selectedProduct.product_id,
        size_id: selectedSize.id || selectedSize.size_id,
        quantity: 1,
      });
      refreshCart();
      setShowSizeModal(false);

      toast.success(`${selectedProduct.product_name} added to cart 🛒`, {
        theme: "colored",
      });
    } catch (err) {
      alert("Add to cart failed!");
    } finally {
      setAddingLoading(false);
    }
  };

  const handleUpdateQuantity = async (id, qty) => {
    if (qty < 1) return;
    await updateCartItem(id, { quantity: qty });
    refreshCart();
    toast.success(`${selectedProduct.product_name} update qty to cart 🛒`, {
        theme: "colored",
    });
  };

  const handleRemoveItem = async (id) => {
    await removeCartItem(id);
    refreshCart();
    toast.success("Product removed 🗑️", {
      className: "toast-red",
    });
  };

  const openCheckoutModal = () => {
    setPaidAmount(cart?.total || 0);
    setShowCheckoutModal(true);
    setQr(null);
    setCheckoutError(null);
  };

  // ================= CHECKOUT =================
 const handleCheckout = async () => {
  if (!cart?.items?.length) {
    toast.error("Cart is empty 🛒");
    return;
  }

  setCheckoutLoading(true);
  setCheckoutError(null);

  try {
    const checkoutRes = await checkoutCart(cartId);
    const sale = checkoutRes.data;

    const paymentRes = await createPayment({
      sale_id: sale.sale_id,
      method: paymentMethod,
      paid_amount: paymentMethod === "cash" ? paidAmount : undefined,
    });

    const payment = paymentRes.data.payment;

    if (paymentMethod === "bakong") {
      setQr(paymentRes.data.qr);

      toast.info("Waiting for Bakong payment... 📱");

      const interval = setInterval(async () => {
        try {
          const statusRes = await checkBakongPayment(payment.payment_id);

          if (statusRes.data.payment.status === "paid") {
            clearInterval(interval);

            toast.success("Bakong payment completed 🎉", {
              autoClose: 2000,
            });

            setShowCheckoutModal(false);
            initCart();
          }
        } catch (err) {
          toast.error("Bakong payment failed ❌");
        }
      }, 3000);

    } else {
      toast.success("Cash payment success 💵", {
        autoClose: 2000,
      });

      setShowCheckoutModal(false);
      initCart();
    }

  } catch (err) {
    toast.error("Checkout failed ❌");
  } finally {
    setCheckoutLoading(false);
  }
};

  
  // ================= UI =================
  return (
    <Container fluid className="mt-4">
      <Row>
        {/* LEFT PRODUCTS */}
        <Col md={8}>
          <Card className="shadow-sm rounded-4 p-4">
            <div className="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
              <h4 className="fw-bold m-0">☕ Coffee POS</h4>

              <Form.Control
                placeholder="Search product..."
                className="rounded-pill shadow-none"
                style={{ maxWidth: "250px" }}
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <div className="mb-3">
              {categories.map((cat, i) => (
                <Button
                  key={i}
                  size="md"
                  className="me-2 mb-2 rounded-pill"
                  variant={activeCategory === cat ? "success" : "outline-success"}
                  onClick={() => setActiveCategory(cat)}
                >
                  {cat}
                </Button>
              ))}
            </div>

            {loadingProducts ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="success" />
                  <p className="mt-3 text-muted">Loading products...</p>
                </div>
            ) : (
              <Row xs={1} sm={2} md={3} className="g-4">
                {filteredProducts.map((p) => (
                  <Col md={4} key={p.product_id} className="mb-4">
                    <Card className="shadow-sm rounded-4 product-card">
                      <div className="product-img-container">
                        <Card.Img src={p.image} className="product-img" />
                        <Badge bg="success" className=" position-absolute" style={{left:"15px",top:"15px"}}>
                          {p.category?.category_name}
                        </Badge>
                      </div>
                      <Card.Body>
                        <h6 className="fw-bold mb-3">{p.product_name}</h6>
                        <Button
                          className="w-100 rounded-pill"
                          variant="success"
                          onClick={() => openSizeModal(p)}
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

        {/* RIGHT CART */}
        <Col md={4}>
          <Card className="shadow-sm rounded-4 p-4 sticky-top " style={{height:"80vh"}}>
            <h5 className="fw-bold mb-3">🛒 Cart</h5>

            {loadingCart ? (
                <div className="text-center py-5">
                  <Spinner animation="border" variant="success" />
                  <p className="mt-3 text-muted">Loading products...</p>
                </div>
            ) : cart?.items?.length ? (
              <>
                <ListGroup   className="mb-3"
                style={{ maxHeight: "50vh", overflowY: "auto" }}>
                  {cart.items.map((item) => {
                    const price = Number(item.price || item.product?.price || 0);
                    const quantity = Number(item.quantity || 0);
                    const subtotal = price * quantity;

                    return (
                      <ListGroup.Item key={item.cart_item_id}>
                        <div className="d-flex align-items-center mb-2">

                          {/* PRODUCT IMAGE */}
                          <img
                            src={
                              item.product?.image
                                ? item.product.image
                                : "https://via.placeholder.com/60x60?text=No+Image"
                            }
                            alt={item.product?.product_name}
                            style={{
                              width: 60,
                              height: 60,
                              objectFit: "cover",
                              borderRadius: 10,
                              marginRight: 12,
                            }}
                          />

                          {/* PRODUCT INFO */}
                          <div className="flex-grow-1">
                            <strong>{item.product?.product_name}</strong>

                            {item.size?.name && (
                              <div className="text-muted small">
                                Size: {item.size.name}
                              </div>
                            )}

                            <div className="small text-muted">
                              ${price.toFixed(2)} x {quantity}
                            </div>
                          </div>

                          {/* SUBTOTAL */}
                          <div className="fw-bold">
                            ${subtotal.toFixed(2)}
                          </div>
                        </div>

                        {/* QUANTITY CONTROLS */}
                        <div className="d-flex gap-2">
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() =>
                              handleUpdateQuantity(
                                item.cart_item_id,
                                quantity - 1
                              )
                            }
                            disabled={quantity <= 1}
                          >
                            -
                          </Button>

                          <span className="fw-bold">{quantity}</span>

                          <Button
                            size="sm"
                            variant="outline-success"
                            onClick={() =>
                              handleUpdateQuantity(
                                item.cart_item_id,
                                quantity + 1
                              )
                            }
                          >
                            +
                          </Button>

                          <Button
                            size="sm"
                            variant="danger"
                            className="ms-auto"
                            onClick={() =>
                              handleRemoveItem(item.cart_item_id)
                            }
                          >
                            <i className="bi bi-trash"></i>
                          </Button>
                        </div>
                      </ListGroup.Item>
                    );
                  })}
                </ListGroup>

                {/* TOTAL */}
                <h5 className="text-end fw-bold">
                  Total: $
                  {Number(cart.total || 0).toFixed(2)}
                </h5>

                <Button
                  className="w-100 rounded-pill mt-3"
                  variant="success"
                  onClick={openCheckoutModal}
                >
                  Checkout
                </Button>
              </>
            ) : (
              <p className="text-muted border-top border-2 py-3">Cart is empty</p>
            )}
          </Card>
        </Col>
      </Row>

     {/* SIZE MODAL */}
      <Modal
        show={showSizeModal}
        onHide={() => setShowSizeModal(false)}
        centered
      >
        <Modal.Header closeButton>
          <Modal.Title>
            {selectedProduct?.product_name}
          </Modal.Title>
        </Modal.Header>

        <Modal.Body>

          {/* PRODUCT IMAGE */}
          <img
            src={
              selectedProduct?.image
                ? selectedProduct.image
                : "https://via.placeholder.com/400x300?text=No+Image"
            }
            alt={selectedProduct?.product_name}
            className="w-100 mb-3"
            style={{
              height: 220,
              objectFit: "cover",
              borderRadius: 12,
            }}
          />

          {/* SIZE OPTIONS */}
          <div className="d-flex gap-2 flex-wrap">
            {selectedProduct?.sizes?.map((size) => {
              const sizeId = size.id || size.size_id;
              const price = Number(size.pivot.price || 0);

              return (
                <Button
                  key={sizeId}
                  variant={
                    selectedSize?.id === sizeId ||
                    selectedSize?.size_id === sizeId
                      ? "primary"
                      : "outline-primary"
                  }
                  className="d-flex gap-2 align-items-center fw-bolder px-3  py-2"
                  onClick={() => setSelectedSize(size)}
                >
                  <span>{size.name}</span>
                  <small >${price.toFixed(2)}</small>
                </Button>
              );
            })}
          </div>

          {/* SHOW SELECTED PRICE */}
          {selectedSize && (
            <div className="mt-3 text-end fw-bold">
              Selected Price:
              <span className="text-danger fw-bold"> ${Number(selectedSize.pivot.price || 0).toFixed(2)}</span>
            </div>
          )}
        </Modal.Body>

        <Modal.Footer>
          <Button
            variant="secondary"
            onClick={() => setShowSizeModal(false)}
          >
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
      <Modal
          show={showCheckoutModal}
          onHide={() => setShowCheckoutModal(false)}
          centered
          size="md"
        >
          <Modal.Body className="p-4">

            {/* TITLE */}
            <div className="text-center mb-4">
              <h4 className="fw-bold">💳 Payment</h4>
              <p className="text-muted mb-0">Complete your transaction</p>
            </div>

            {/* TOTAL CARD */}
            <div className="payment-total-card text-center mb-4">
              <h6 className="text-muted">Total Amount</h6>
              <h2 className="fw-bold text-success">
                ${Number(cart?.total || 0).toFixed(2)}
              </h2>
            </div>

            {/* PAYMENT METHOD */}
            <div className="d-flex gap-3 mb-4">
              <div
                className={`payment-method-card ${
                  paymentMethod === "cash" ? "active" : ""
                }`}
                onClick={() => setPaymentMethod("cash")}
              >
                💵 Cash
              </div>

              <div
                className={`payment-method-card ${
                  paymentMethod === "bakong" ? "active" : ""
                }`}
                onClick={() => setPaymentMethod("bakong")}
              >
                📱 Bakong
              </div>
            </div>

            {/* CASH INPUT */}
            {paymentMethod === "cash" && (
              <Form.Group className="mb-3">
                <Form.Label>Enter Paid Amount</Form.Label>
                <Form.Control
                  type="number"
                  className="rounded-3 shadow-none"
                  value={paidAmount}
                  min={cart?.total || 0}
                  onChange={(e) => setPaidAmount(e.target.value)}
                />
              </Form.Group>
            )}

            {/* QR SECTION */}
            {paymentMethod === "bakong" && qr && (
              <div className="text-center mt-3">
                <div className="qr-box mb-3">
                  <QRCodeSVG value={qr} size={180} />
                </div>
                <small className="text-muted">Scan QR to complete payment</small>
              </div>
            )}

            {/* BUTTONS */}
            <div className="d-grid gap-2 mt-4">
              <Button
                variant="success"
                size="lg"
                className="rounded-pill payment-btn"
                onClick={handleCheckout}
                disabled={checkoutLoading}
              >
                {checkoutLoading ? "Processing..." : "Confirm Payment"}
              </Button>

              <Button
                variant="outline-secondary"
                className="rounded-pill"
                onClick={() => setShowCheckoutModal(false)}
              >
                Cancel
              </Button>
            </div>
          </Modal.Body>
        </Modal>
      <ToastContainer
        position="top-right"
        autoClose={2000}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
      />
    </Container>
    
  );
};

export default Product;