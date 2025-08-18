import React from "react";
import { useNavigate } from "react-router-dom";
import "../styles/Navbar.css";

const Navbar = () => {
  const navigate = useNavigate();

  const handleLogout = () => {
    navigate("/");
  };

  return (
    <nav className="navbar">
      <div
        className="navbar-title"
        onClick={() => navigate("/dashboard")}
      >
        PharmaBotAI
      </div>
      <div className="button-container">
        {["Profile"].map((item, index) => (
          <button
            key={index}
            className="navbar-button"
            onClick={() => navigate(`/${item.toLowerCase()}`)}
          >
            {item}
          </button>
        ))}
        <button
          className="navbar-button logout-button"
          onClick={handleLogout}
        >
          LOGOUT
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
