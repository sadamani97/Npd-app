import React, { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useAuth } from "../hooks/useAuth";
import "../styles/Auth.css";
import { Button, Input, Alert, Card } from "../components/ui";

const SignupSchema = Yup.object().shape({
  identifier: Yup.string()
    .required("Registered Email or Phone Number is required")
    .test(
      "email-or-phone",
      "Must be a valid email or a 10-digit phone number",
      (value) => {
        if (!value) return false;
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
        const isPhone = /^\d{10}$/.test(value.replace(/\D/g, ""));
        return isEmail || isPhone;
      }
    ),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
  confirmPassword: Yup.string()
    .oneOf([Yup.ref("password"), null], "Passwords must match")
    .required("Please confirm your password"),
});

export default function Signup() {
  const [apiError, setApiError] = useState("");
  const [successMsg, setSuccessMsg] = useState("");
  const [tiltStyle, setTiltStyle] = useState({});
  const cardRef = useRef(null);
  const navigate = useNavigate();
  const { signup, loading } = useAuth();

  const handleMouseMove = (e) => {
    const el = cardRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    const rotateY = ((x / rect.width) - 0.5) * 10;
    const rotateX = ((y / rect.height) - 0.5) * -10;
    setTiltStyle({
      transform: `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`,
      "--glare-x": `${((x / rect.width) * 100).toFixed(1)}%`,
      "--glare-y": `${((y / rect.height) * 100).toFixed(1)}%`,
    });
  };

  const handleMouseLeave = () => {
    setTiltStyle({
      transform: "rotateX(0deg) rotateY(0deg)",
      "--glare-x": "50%",
      "--glare-y": "20%",
    });
  };

  const formik = useFormik({
    initialValues: {
      identifier: "",
      password: "",
      confirmPassword: "",
    },
    validationSchema: SignupSchema,
    onSubmit: async (values, { resetForm }) => {
      setApiError("");
      setSuccessMsg("");

      const raw = values.identifier.trim();
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(raw);
      const email = isEmail ? raw : "";
      const phone = isEmail ? "" : raw.replace(/\D/g, "");

      const res = await signup("", email, values.password, phone);
      if (res.success) {
        setSuccessMsg(res.message || "Account activated! Redirecting to login...");
        resetForm();
        setTimeout(() => {
          navigate("/login");
        }, 1800);
      } else {
        setApiError(res.message);
      }
    },
  });

  return (
    <div className="auth-container">
      <div className="auth-3d-grid" aria-hidden="true" />
      <div className="auth-orb auth-orb-1" aria-hidden="true" />
      <div className="auth-orb auth-orb-2" aria-hidden="true" />
      <div className="auth-orb auth-orb-3" aria-hidden="true" />
      <div className="auth-3d-shard auth-3d-shard-1" aria-hidden="true" />
      <div className="auth-3d-shard auth-3d-shard-2" aria-hidden="true" />

      <div
        className="auth-stage"
        ref={cardRef}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
      >
        <Card className="auth-card" style={tiltStyle}>
          <div className="auth-card-glare" aria-hidden="true" />
          <div className="auth-card-inner">
            <div className="auth-header">
              <h1>Hostel Management</h1>
              <h2>Activate Resident Account</h2>
            </div>

            {apiError && <Alert variant="danger" className="auth-alert">{apiError}</Alert>}
            {successMsg && <Alert variant="success" className="auth-alert">{successMsg}</Alert>}

            <form onSubmit={formik.handleSubmit}>
              <Input
                label="Registered Email or Phone Number"
                type="text"
                id="identifier"
                name="identifier"
                value={formik.values.identifier}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter your registered email or 10-digit phone"
              />
              {formik.touched.identifier && formik.errors.identifier ? (
                <div className="error-feedback">{formik.errors.identifier}</div>
              ) : null}

              <Input
                label="Create Password"
                type="password"
                id="password"
                name="password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Create a password"
              />
              {formik.touched.password && formik.errors.password ? (
                <div className="error-feedback">{formik.errors.password}</div>
              ) : null}

              <Input
                label="Confirm Password"
                type="password"
                id="confirmPassword"
                name="confirmPassword"
                value={formik.values.confirmPassword}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Confirm your password"
              />
              {formik.touched.confirmPassword && formik.errors.confirmPassword ? (
                <div className="error-feedback">{formik.errors.confirmPassword}</div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                disabled={loading || formik.isSubmitting}
                className="auth-submit-btn"
              >
                {loading || formik.isSubmitting ? "Activating..." : "Activate Account"}
              </Button>
            </form>

            <div className="auth-footer-help">
              <p className="signup-link-text">
                Already activated your account?{" "}
                <span onClick={() => navigate("/login")} className="auth-link">
                  Sign In
                </span>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
