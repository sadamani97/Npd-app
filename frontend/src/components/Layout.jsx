import React from "react";
import Sidebar from "./Sidebar";
import Header from "./Header";

export default function Layout({ children }) {
  return (
    <div className="dashboard-container">
      <Sidebar />
      <Header />
      <main className="main-content">
        <div className="layout-content-wrapper">
          {children}
        </div>
      </main>
    </div>
  );
}
