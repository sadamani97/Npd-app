import React, { useState, useEffect, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import API from "../services/api";
import Layout from "../components/Layout";
import "../styles/ResidentsList.css";
import { useResidents } from "../hooks/useResidents";
import { Alert, TableSkeleton } from "../components/ui";
import ResidentFormSections, { DEFAULT_RESIDENT_FORM } from "../components/ResidentFormSections";

export default function ResidentsListPage() {
  const [residents, setResidents] = useState([]);
  const [filteredResidents, setFilteredResidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [filterBlock, setFilterBlock] = useState("all");

  const [showForm, setShowForm] = useState(false);
  const [formData, setFormData] = useState(DEFAULT_RESIDENT_FORM);
  const [imagePreviews, setImagePreviews] = useState({});

  const navigate = useNavigate();
  const location = useLocation();
  const { addResident, loading: addingResident, error: addError } = useResidents();

  const fetchResidents = async () => {
    try {
      setLoading(true);
      setError("");
      const res = await API.get("/users");
      if (res.data.success) {
        setResidents(res.data.data);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load residents");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const filterResidents = useCallback(() => {
    let filtered = residents;
    const normalizedSearch = (searchTerm || "").trim().toLowerCase();

    // Filter by search term
    if (normalizedSearch) {
      filtered = filtered.filter(
        (resident) =>
          [
            resident?.name,
            resident?.application_number,
            resident?.aadhar_number,
            resident?.bike_number,
            resident?.phone,
            resident?.number,
            resident?.mobile,
            resident?.email,
            resident?.block_number,
            resident?.room_number
          ].some((value) =>
            String(value ?? "").toLowerCase().includes(normalizedSearch)
          )
      );
    }

    // Filter by block
    if (filterBlock !== "all") {
      filtered = filtered.filter((resident) => resident.block_number === filterBlock);
    }

    setFilteredResidents(filtered);
  }, [residents, searchTerm, filterBlock]);

  useEffect(() => {
    fetchResidents();
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(location.search);
    if (params.get("add") === "true") {
      setShowForm(true);
      navigate("/residents-list", { replace: true });
    }
  }, [location, navigate]);

  useEffect(() => {
    filterResidents();
  }, [residents, searchTerm, filterBlock, filterResidents]);

  const handleVacate = async (e, id) => {
    e.stopPropagation();
    if (!window.confirm("Are you sure you want to vacate this resident?")) return;

    try {
      const res = await API.put(`/users/vacate/${id}`);
      if (res.data.success) {
        alert(res.data.message);
        fetchResidents();
      }
    } catch (err) {
      alert(err.response?.data?.message || "Failed to vacate resident");
    }
  };

  const handleFormChange = (e) => {
    const { name, value, type, files } = e.target;
    if (type === "file") {
      const file = files[0];
      if (file) {
        setFormData((prev) => ({ ...prev, [name]: file }));
        const reader = new FileReader();
        reader.onloadend = () => {
          setImagePreviews((prev) => ({ ...prev, [name]: reader.result }));
        };
        reader.readAsDataURL(file);
      }
    } else {
      setFormData((prev) => ({ ...prev, [name]: value }));
    }
  };

  const resetForm = () => {
    setFormData(DEFAULT_RESIDENT_FORM);
    setImagePreviews({});
  };

  const handleAddSubmit = async (e) => {
    e.preventDefault();
    const res = await addResident(formData);
    if (res.success) {
      alert("Resident added successfully!");
      setShowForm(false);
      resetForm();
      fetchResidents();
    }
  };

  const uniqueBlocks = [...new Set(residents.map((r) => r.block_number ? String(r.block_number).trim() : null).filter(Boolean))].sort();

  if (loading) {
    return (
      <Layout>
        <div className="page-header">
          <h1 className="page-title">Resident Directory</h1>
          <p className="page-subtitle">Loading resident profiles and room assignments from database...</p>
        </div>
        <TableSkeleton rows={6} columns={6} />
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="residents-list-container">
        <div className="residents-list-header">
          <div className="header-left">
            <button onClick={() => navigate("/dashboard")} className="back-btn">
              ← Back to Dashboard
            </button>
            <h2>👥 Resident Details</h2>
            <p>Total Residents: {filteredResidents.length}</p>
          </div>
          <div className="header-right">
            <button
              type="button"
              className="btn btn-primary toggle-form-btn"
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
            >
              ➕ Add Resident
            </button>
          </div>
        </div>

        {error && <div className="error-message">{error}</div>}

        {/* Filters */}
        <div className="residents-filters">
          <div className="filter-group">
            <input
              type="text"
              placeholder="Search by name, phone, or email..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>

          <div className="filter-group">
            <label>Block:</label>
            <select value={filterBlock} onChange={(e) => setFilterBlock(e.target.value)}>
              <option value="all">All Blocks</option>
              {uniqueBlocks.map((block) => (
                <option key={block} value={block}>
                  Block {block}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Residents List */}
        {filteredResidents.length === 0 ? (
          <div className="empty-state">
            <p>No residents found matching your filters.</p>
          </div>
        ) : (
          <div className="residents-table-wrapper">
            <table className="residents-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Block</th>
                  <th>Room</th>
                  <th>Phone</th>
                  <th>Email</th>
                  <th>Join Date</th>
                  <th>Rent</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredResidents.map((resident) => (
                  <tr
                    key={resident.id}
                    onClick={() =>
                      navigate(
                        `/room/${resident.block_number}/${resident.room_number}`
                      )
                    }
                    style={{ cursor: "pointer" }}
                  >
                    <td className="name-cell">
                      <strong>{resident.name}</strong>
                    </td>
                    <td className="block-cell">
                      <span className="block-badge">
                        Block {resident.block_number || "N/A"}
                      </span>
                    </td>
                    <td>Room {resident.room_number || "-"}</td>
                    <td>{resident.phone}</td>
                    <td>{resident.email}</td>
                    <td>
                      {resident.join_date
                        ? new Date(resident.join_date).toLocaleDateString()
                        : "N/A"}
                    </td>
                    <td className="rent-cell">
                      ₹{resident.rent_amount || 0}
                    </td>
                    <td>
                      <span className={`status-badge status-${resident.status?.toLowerCase()}`}>
                        {resident.status}
                      </span>
                    </td>
                    <td>
                      <div className="action-buttons">
                        <button
                          className="btn btn-sm btn-info"
                          title="View Details"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(
                              `/payment-tracking/${resident.id}`
                            );
                          }}
                        >
                          💳
                        </button>
                        <button
                          type="button"
                          className="btn btn-sm btn-secondary"
                          title="Edit resident"
                          onClick={(e) => {
                            e.stopPropagation();
                            navigate(`/edit-resident/${resident.id}`, {
                              state: { resident },
                            });
                          }}
                        >
                          ✏️
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          onClick={(e) => handleVacate(e, resident.id)}
                          title="Vacate Resident"
                        >
                          🔒
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Modal Backdrop for Add Resident */}
        {showForm && (
          <div className="resident-modal-backdrop" onClick={() => { resetForm(); setShowForm(false); }}>
            <div className="resident-modal-content" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                className="resident-modal-close"
                onClick={() => {
                  resetForm();
                  setShowForm(false);
                }}
                title="Close"
              >
                ✕
              </button>
              <h3>➕ Add New Resident</h3>
              
              {addError && <Alert>{addError}</Alert>}

              <form className="resident-modal-form" onSubmit={handleAddSubmit}>
                <ResidentFormSections
                  formData={formData}
                  onChange={handleFormChange}
                  previews={imagePreviews}
                  isEdit={false}
                  gridClassName="form-grid-2col"
                />

                <div className="resident-actions">
                  <button type="submit" className="resident-action-btn primary" disabled={addingResident}>
                    {addingResident ? "Adding..." : "Add Resident"}
                  </button>
                  <button
                    type="button"
                    className="resident-action-btn secondary"
                    onClick={() => {
                      resetForm();
                      setShowForm(false);
                    }}
                    style={{
                      background: "#edf2f7",
                      color: "#4a5568",
                      border: "1px solid #cbd5e0"
                    }}
                    disabled={addingResident}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </Layout>
  );
}
