import React, { useState, useEffect } from "react";
import { ShoppingCart, Minus, Plus, Trash2, Package, X } from "lucide-react";
import { useNavigate } from "react-router-dom";
import "./App.css";

const BASE_URL = "http://localhost/database/infosec-master/infosec-master/infosec-master/infosec-master/public/react-api";

const App = () => {
  const navigate = useNavigate();

  useEffect(() => {
    const loggedIn = localStorage.getItem("loggedIn") === "true";
    const role = localStorage.getItem("userRole");
    if (!loggedIn) { navigate("/"); return; }
    if (role === "employee") { navigate("/employee"); }
  }, [navigate]);

  const username = localStorage.getItem("username") || "Guest";

  const [cart, setCart]               = useState([]);
  const [showCart, setShowCart]       = useState(false);
  const [showOrders, setShowOrders]   = useState(false);
  const [orders, setOrders]           = useState([]);
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [scrolled, setScrolled]       = useState(false);

  const [products, setProducts] = useState([]);

  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const res  = await fetch(`${BASE_URL}/products.php`);
        const data = await res.json();
        if (data.success) {
          setProducts(data.products);
          localStorage.setItem("products", JSON.stringify(data.products));
        }
      } catch (err) {
        const stored = localStorage.getItem("products");
        if (stored) setProducts(JSON.parse(stored));
      }
    };
    fetchProducts();
  }, []);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const fetchOrders = async () => {
    const userId = localStorage.getItem("userId");
    setLoadingOrders(true);
    try {
      const response = await fetch(`${BASE_URL}/orders.php?userId=${userId}`);
      const data = await response.json();
      if (data.success) { setOrders(data.orders); }
      else { alert("Failed to load orders"); }
    } catch (error) {
      console.error("Error fetching orders:", error);
      alert("Failed to load orders");
    } finally {
      setLoadingOrders(false);
    }
  };

  useEffect(() => { if (showOrders) fetchOrders(); }, [showOrders]);

  const addToCart = (product) => {
    if (product.stock !== undefined && product.stock <= 0) return;
    const existing = cart.find(i => i.id === product.id);
    if (existing) {
      setCart(cart.map(i => i.id === product.id ? { ...i, quantity: i.quantity + 1 } : i));
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
  };

  const updateQuantity = (id, delta) => {
    setCart(cart.map(i => i.id === id ? { ...i, quantity: Math.max(1, i.quantity + delta) } : i));
  };

  const removeFromCart = (id) => setCart(cart.filter(i => i.id !== id));

  // ── Helpers ──
  const getDiscountedPrice = (product) => {
    const price    = parseFloat(product.price) || 0;
    const discount = parseFloat(product.discount) || 0;
    if (discount > 0) {
      return price - (price * discount / 100);
    }
    return price;
  };

  const getStockInfo = (stock) => {
    if (stock === undefined || stock === null) return null;
    if (stock <= 0)  return { label: "Out of Stock",  className: "stock-out" };
    if (stock <= 5)  return { label: `Low on Stock — ${stock} left`, className: "stock-low" };
    return { label: `${stock} in stock`, className: "stock-ok" };
  };

  const total = cart.reduce((sum, i) => {
    const discountedPrice = getDiscountedPrice(i);
    return sum + discountedPrice * i.quantity;
  }, 0);

  const handleCheckout = async () => {
    if (cart.length === 0) { alert("Your cart is empty!"); return; }
    const userId   = localStorage.getItem("userId");
    const username = localStorage.getItem("username");
    if (!userId || !username) { alert("Please login to place an order!"); return; }

    const orderData = { userId: parseInt(userId), username, cart, total };

    try {
      const response = await fetch(`${BASE_URL}/orders.php`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(orderData),
      });
      const responseText = await response.text();
      let data;
      try { data = JSON.parse(responseText); }
      catch { alert("Server returned invalid response."); return; }

      if (data.success) {
        const existingOrders = JSON.parse(localStorage.getItem("orders") || "[]");
        const newOrder = {
          id: data.orderId,
          client: username,
          items: cart.map(i => `${i.name} x${i.quantity}`).join(", "),
          total: parseFloat(total.toFixed(2)),
          status: "pending",
          date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }),
          employee: "Unassigned",
        };
        localStorage.setItem("orders", JSON.stringify([...existingOrders, newOrder]));
        alert(`Order placed! Total: ₱${total.toFixed(2)}\nOrder ID: ${data.orderId}\nThank you for shopping with UNIKO!`);
        setCart([]);
        setShowCart(false);
        // Re-fetch products so stock badges update immediately
        try {
          const res  = await fetch(`${BASE_URL}/products.php`);
          const prod = await res.json();
          if (prod.success) { setProducts(prod.products); localStorage.setItem("products", JSON.stringify(prod.products)); }
        } catch (_) {}
      } else {
        alert("Failed to place order: " + data.message);
      }
    } catch (error) {
      alert("Connection error. Please try again.");
      console.error("Order error:", error);
    }
  };

  const statusClass = (status) => {
    if (status === "to_pay")     return "status-pending";
    if (status === "to_ship")    return "status-processing";
    if (status === "to_receive") return "status-processing";
    if (status === "completed")  return "status-completed";
    if (status === "cancelled")  return "status-default";
    return "status-pending";
  };

  const statusLabel = (status) => {
    if (status === "to_pay")     return "To Pay";
    if (status === "to_ship")    return "To Ship";
    if (status === "to_receive") return "To Receive";
    if (status === "completed")  return "Completed";
    if (status === "cancelled")  return "Cancelled";
    return "To Pay";
  };

  const STATUS_STEPS = ["to_pay", "to_ship", "to_receive", "completed"];

  const handleLogout = () => {
    localStorage.removeItem("loggedIn");
    localStorage.removeItem("userRole");
    localStorage.removeItem("username");
    localStorage.removeItem("userId");
    window.location.href = "/";
  };

  return (
    <div className="app-page">

      {/* ── Navbar ── */}
      <header className={`app-navbar ${scrolled ? "app-navbar--stuck" : ""}`}>
        <div className="app-navbar-inner">
          <div className="app-brand">
            <img src="/UNIKO.png" alt="UNIKO Logo" className="app-brand-logo" />
            <span className="app-brand-name">UNIKO</span>
          </div>

          <div className="app-nav-actions">
            <span className="app-welcome">Welcome, {username}</span>

            <button className="app-icon-btn" onClick={() => { setShowOrders(!showOrders); setShowCart(false); }}>
              <Package size={18} />
              <span>Orders</span>
            </button>

            <button className="app-icon-btn app-cart-btn" onClick={() => { setShowCart(!showCart); setShowOrders(false); }}>
              <ShoppingCart size={18} />
              {cart.length > 0 && <span className="app-cart-badge">{cart.length}</span>}
            </button>

            <button className="app-btn-logout" onClick={handleLogout}>Logout</button>
          </div>
        </div>
      </header>

      {/* ── Overlay ── */}
      {(showCart || showOrders) && (
        <div className="app-overlay" onClick={() => { setShowCart(false); setShowOrders(false); }} />
      )}

      {/* ── Orders Drawer ── */}
      <div className={`app-drawer ${showOrders ? "app-drawer--open" : ""}`} style={{ width: "480px" }}>
        <div className="app-drawer-header">
          <span className="app-drawer-title">My Orders</span>
          <button className="app-drawer-close" onClick={() => setShowOrders(false)}><X size={18} /></button>
        </div>
        <div className="app-drawer-body">
          {loadingOrders ? (
            <p className="app-drawer-empty">Loading orders...</p>
          ) : orders.length === 0 ? (
            <p className="app-drawer-empty">No orders yet</p>
          ) : (
            orders.map(order => (
              <div key={order.id} className="order-card">
                <div className="order-card-top">
                  <span className="order-id">Order #{order.id}</span>
                  <span className={`order-status ${statusClass(order.status)}`}>{order.status}</span>
                </div>
                <p className="order-date">{order.created_at}</p>
                <p className="order-items">{order.items}</p>
                <div className="order-total-row">
                  <span>Total</span>
                  <span className="order-total-amount">₱{parseFloat(order.total).toFixed(2)}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* ── Cart Drawer ── */}
      <div className={`app-drawer ${showCart ? "app-drawer--open" : ""}`} style={{ width: "400px" }}>
        <div className="app-drawer-header">
          <span className="app-drawer-title">Cart</span>
          <button className="app-drawer-close" onClick={() => setShowCart(false)}><X size={18} /></button>
        </div>
        <div className="app-drawer-body">
          {cart.length === 0 ? (
            <p className="app-drawer-empty">Your cart is empty</p>
          ) : (
            <>
              <div className="cart-items">
                {cart.map(item => {
                  const discountedPrice = getDiscountedPrice(item);
                  return (
                    <div key={item.id} className="cart-item">
                      <img src={item.img} alt={item.name} className="cart-item-img" />
                      <div className="cart-item-info">
                        <p className="cart-item-name">{item.name}</p>
                        <div className="cart-item-price-row">
                          {item.discount > 0 && (
                            <span className="cart-item-original-price">₱{item.price}</span>
                          )}
                          <span className="cart-item-price">₱{discountedPrice.toFixed(2)}</span>
                          {item.discount > 0 && (
                            <span className="cart-item-discount-badge">-{item.discount}%</span>
                          )}
                        </div>
                        <div className="cart-item-qty">
                          <button className="qty-btn" onClick={() => updateQuantity(item.id, -1)}><Minus size={12} /></button>
                          <span className="qty-num">{item.quantity}</span>
                          <button className="qty-btn" onClick={() => updateQuantity(item.id, 1)}><Plus size={12} /></button>
                          <button className="qty-remove" onClick={() => removeFromCart(item.id)}><Trash2 size={12} /></button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="cart-footer">
                <div className="cart-total-row">
                  <span>Total</span>
                  <span className="cart-total-amount">₱{total.toFixed(2)}</span>
                </div>
                <button className="app-btn-checkout" onClick={handleCheckout}>Place Order</button>
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Products ── */}
      <main className="app-main">
        <div className="app-section-header">
          <p className="app-section-label">Curated Pieces</p>
          <h2 className="app-section-title">Shop Collection</h2>
        </div>

        <div className="app-products-grid">
          {products.map((item) => {
            const discountedPrice = getDiscountedPrice(item);
            const stockInfo = getStockInfo(item.stock);
            const isOutOfStock = item.stock !== undefined && item.stock <= 0;

            return (
              <div key={item.id} className={`app-product-card ${isOutOfStock ? "app-product-card--oos" : ""}`}>
                <div className="app-product-img-wrap">
                  <img src={item.img} alt={item.name} className="app-product-img" loading="lazy" />
                  {/* Discount badge on image */}
                  {item.discount > 0 && (
                    <span className="product-discount-badge">-{item.discount}%</span>
                  )}
                  {/* Out of stock overlay */}
                  {isOutOfStock && (
                    <div className="product-oos-overlay">
                      <span>Out of Stock</span>
                    </div>
                  )}
                </div>
                <div className="app-product-body">
                  <h5 className="app-product-name">{item.name}</h5>

                  {/* Price + Stock row */}
                  <div className="product-price-stock-row">
                    <div className="product-price-group">
                      {item.discount > 0 && (
                        <span className="product-original-price">₱{item.price}</span>
                      )}
                      <span className="app-product-price">₱{discountedPrice.toFixed(2)}</span>
                    </div>
                    {stockInfo && (
                      <span className={`product-stock-badge ${stockInfo.className}`}>
                        {stockInfo.label}
                      </span>
                    )}
                  </div>

                  <button
                    className="app-btn-add"
                    onClick={() => addToCart(item)}
                    disabled={isOutOfStock}
                  >
                    {isOutOfStock ? "Unavailable" : "Add to Cart"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* ── Footer ── */}
      <footer className="app-footer">
        <span className="app-footer-brand">UNIKO</span>
        <span className="app-footer-copy">© 2025 UNIKO. All rights reserved.</span>
      </footer>

    </div>
  );
};

export default App;