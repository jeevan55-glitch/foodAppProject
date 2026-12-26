import React from "react";
import { useSelector } from "react-redux";
import { Link, useLocation } from "react-router-dom";
import Search from "./Search";
import "../../App.css";

const Header = () => {
  const { cartItems = [] } = useSelector((state) => state.cart);
  const { isAuthenticated } = useSelector((state) => state.user);
  const location = useLocation();

  const showSearch =
    location.pathname === "/" ||
    location.pathname.startsWith("/eats/stores/search/");

  return (
    <nav className="navbar row sticky-top">
      {/* Logo */}
      <div className="col-12 col-md-3">
        <Link to="/">
          <img src="/images/logo.webp" alt="logo" className="logo" />
        </Link>
      </div>

      {/* Search bar */}
      <div className="col-12 col-md-6 mt-2 mt-md-0">
        {showSearch && <Search />}
      </div>

      {/* Navigation */}
      <div className="col-12 col-md-3 mt-4 mt-md-0 text-center">
        <Link to="/cart" style={{ textDecoration: "none" }}>
          <span className="ml-3" id="cart">Cart</span>
          <span className="ml-1" id="cart_count">
            {cartItems.length}
          </span>
        </Link>

        <Link
          to="/orders"
          style={{
            textDecoration: "none",
            marginLeft: "15px",
            marginRight: "15px",
          }}
        >
          <span
            style={{
              color: "#dafc19",
              fontWeight: "bold",
              fontSize: 22,
            }}
          >
            Orders
          </span>
        </Link>

        <Link
          to={isAuthenticated ? "/me" : "/login"}
          className="material-symbols-outlined web_logo"
        >
          account_circle
        </Link>
      </div>
    </nav>
  );
};

export default Header;