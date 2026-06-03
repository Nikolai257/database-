import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import "./Landing.css";

const products = [
  { name: "Shirt",    img: "/image1.jpeg" },
  { name: "Jeans",    img: "/image2.jpeg" },
  { name: "Sneakers", img: "/image3.jpeg" },
  { name: "Cap",      img: "/image4.jpeg" },
];

/* ─── Product Card ─────────────────────────────────── */
const ProductCard = ({ name, img, index }) => {
  const [hovered, setHovered] = useState(false);

  return (
    <div
      className="product-card"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      style={{ animationDelay: `${0.45 + index * 0.1}s` }}
    >
      <div className="card-img-wrap">
        <img
          src={img}
          alt={name}
          loading="lazy"
          className={`card-img ${hovered ? "zoomed" : ""}`}
        />
        <div className={`card-hover-overlay ${hovered ? "visible" : ""}`}>
          <span className="hover-pill">View Piece</span>
        </div>
        <span className="card-badge">0{index + 1}</span>
      </div>

      <div className="card-footer">
        <span className="card-name">{name}</span>
        <span className={`card-arrow ${hovered ? "arrow-active" : ""}`}>→</span>
      </div>
    </div>
  );
};

/* ─── Sign In Modal ─────────────────────────────────── */
const SignInModal = ({ onSignIn, onDismiss }) => (
  <div className="modal-backdrop">
    <div className="modal-box">
      <p className="modal-eyebrow">Welcome to</p>
      <h2 className="modal-brand">UNIKO</h2>
      <p className="modal-sub">Sign in to explore the full collection and shop exclusive drops.</p>
      <div className="modal-actions">
        <button className="modal-btn-primary" onClick={onSignIn}>
          Sign In
        </button>
        <button className="modal-btn-dismiss" onClick={onDismiss}>
          No thanks, just browsing
        </button>
      </div>
    </div>
  </div>
);

/* ─── Landing ──────────────────────────────────────── */
const Landing = () => {
  const navigate = useNavigate();
  const [scrolled,    setScrolled]    = useState(false);
  const [showModal,   setShowModal]   = useState(true);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="landing">

      {/* ── Sign In Modal ── */}
      {showModal && (
        <SignInModal
          onSignIn={() => navigate("/login")}
          onDismiss={() => setShowModal(false)}
        />
      )}

      {/* ── Navbar ── */}
      <header className={`navbar ${scrolled ? "stuck" : ""}`}>
        <div className="brand">
          <img src="/UNIKO.png" alt="UNIKO Logo" />
          <span className="brand-text">UNIKO</span>
        </div>
        <button className="btn-nav" onClick={() => navigate("/login")}>
          Shop Now
        </button>
      </header>

      {/* ── Hero ── */}
      <section className="hero">
        <div className="hero-lines" />

        <p className="hero-tag">Filipino Streetwear · Est. 2025</p>

        <h2 className="hero-title">
          Elevate
          <span className="italic-word">your style with</span>
          UNIKO
        </h2>

        <p className="hero-sub">
          Unique. Never seen before.<br />Incredible. Klassy. Outstanding.
        </p>

        <div className="hero-cta-row">
          <button className="btn-primary" onClick={() => navigate("/login")}>
            Explore Collection
          </button>
          <button
            className="btn-ghost"
            onClick={() =>
              document.getElementById("collections").scrollIntoView({ behavior: "smooth" })
            }
          >
            See Pieces ↓
          </button>
        </div>

        <div className="scroll-hint">
          <div className="scroll-line" />
          <span>Scroll</span>
        </div>
      </section>

      {/* ── Marquee Strip ── */}
      <div className="strip">
        <div className="strip-inner">
          {[...Array(2)].map((_, r) => (
            <span key={r}>
              {["Unique", "Klassy", "Outstanding", "Locally Made", "Quality First", "UNIKO PH"].map((w, i) => (
                <span key={i} className="strip-item">
                  {w} <span className="strip-dot">·</span>
                </span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* ── Featured Collections ── */}
      <section id="collections" className="collection">
        <div className="section-header">
          <div>
            <p className="section-label">Curated Pieces</p>
            <h3 className="section-title">Featured Products</h3>
          </div>
          <span className="section-meta">{products.length} Items</span>
        </div>

        <div className="products-grid">
          {products.map((item, idx) => (
            <ProductCard
              key={idx}
              name={item.name}
              img={item.img}
              index={idx}
            />
          ))}
        </div>
      </section>

      {/* ── Footer ── */}
      <footer className="footer">
        <span className="footer-brand">UNIKO</span>
        <span className="footer-copy">© 2025 UNIKO. All rights reserved.</span>
        <button className="footer-admin" onClick={() => navigate("/adminlogin")}>
          Admin
        </button>
      </footer>

    </div>
  );
};

export default Landing;