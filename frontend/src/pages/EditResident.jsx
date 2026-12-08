import React, { useState, useEffect } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import API from "../services/api";
import Layout from "../components/Layout";
import "../styles/Form.css";
import { Button } from "../components/ui";
import ResidentFormSections, {
  DEFAULT_RESIDENT_FORM,
  mapResidentToForm
} from "../components/ResidentFormSections";

const IMAGE_KEYS = new Set([
  "photo",
  "aadhar_front_image",
  "aadhar_back_image",
  "work_college_id_image",
  "bike_image"
]);

export default function EditResident() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [formData, setFormData] = useState(DEFAULT_RESIDENT_FORM);
  const [imagePreviews, setImagePreviews] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    fetchResidentData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const fetchResidentData = async () => {
    try {
      setLoading(true);

      let resident = null;
      if (location.state && location.state.resident) {
        resident = location.state.resident;
      } else {
        const res = await API.get(`/users/${id}`);
        if (res.data.success) {
          resident = res.data.data;
        }
      }

      if (resident) {
        let initialReading = "";
        try {
          if (resident.block_number) {
            const meterRes = await API.get(`/electricity-meters/block/${resident.block_number}`);
            if (meterRes.data.success) {
              const meter = meterRes.data.data.find(
                (m) => String(m.room_number) === String(resident.room_number)
              );
              if (meter) {
                initialReading = String(meter.current_reading || 0);
              }
            }
          }
        } catch (e) {
          console.error("Failed to fetch meter reading:", e);
        }

        setFormData(mapResidentToForm(resident, initialReading));
        setImagePreviews({
          photo: resident.photo || null,
          aadhar_front_image: resident.aadhar_front_image || null,
          aadhar_back_image: resident.aadhar_back_image || null,
          work_college_id_image: resident.work_college_id_image || null,
          bike_image: resident.bike_image || null
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load resident details");
      console.error("Error:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");

    try {
      const submitData = new FormData();

      Object.keys(formData).forEach((key) => {
        if (key === "password") return;
        const val = formData[key];
        if (IMAGE_KEYS.has(key)) {
          if (val) submitData.append(key, val);
        } else if (val !== null && val !== undefined) {
          submitData.append(key, val);
        }
      });

      const res = await API.put(`/users/${id}`, submitData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });

      if (res.data.success) {
        alert("Resident updated successfully!");
        navigate("/dashboard", {
          state: {
            activeView: "residents",
            dashboardRefresh: Date.now()
          }
        });
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update resident");
      console.error("Error:", err);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <Layout>
        <div className="loading-spinner">
          <div className="spinner"></div>
          <p>Loading Resident Details...</p>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="form-card">
        <h2>View / Edit Resident Details</h2>

        {error && <div className="error-message">{error}</div>}

        <form onSubmit={handleSubmit}>
          <ResidentFormSections
            formData={formData}
            onChange={handleChange}
            previews={imagePreviews}
            isEdit={true}
            gridClassName="form-row"
          />

          <div className="form-actions">
            <Button type="submit" className="btn btn-primary" variant="primary" disabled={submitting}>
              {submitting ? "Updating..." : "Update Resident"}
            </Button>
            <Button
              type="button"
              className="btn btn-secondary"
              variant="secondary"
              onClick={() => navigate(-1)}
            >
              Cancel
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
