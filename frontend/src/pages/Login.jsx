import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useFormik } from "formik";
import * as Yup from "yup";
import { useAuth } from "../hooks/useAuth";
import "../styles/Auth.css";
import { Button, Input, Alert, Card } from "../components/ui";

const LoginSchema = Yup.object().shape({
  email: Yup.string()
    .required("Email or Phone Number is required")
    .test(
      "email-or-phone",
      "Must be a valid email or a 10-digit phone number",
      (value) => {
        if (!value) return false;
        const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
        const isPhone = /^\d{10}$/.test(value.replace(/\D/g, ""));
        return isEmail || isPhone;
      }
    ),
  password: Yup.string()
    .min(6, "Password must be at least 6 characters")
    .required("Password is required"),
});

export default function Login({ setIsAuthenticated }) {
  const [apiError, setApiError] = useState("");
  const [showLaunch, setShowLaunch] = useState(true);
  const [tiltStyle, setTiltStyle] = useState({});
  const cardRef = useRef(null);
  const navigate = useNavigate();

  const { login, getRedirectPath, loading } = useAuth();

  useEffect(() => {
    const timer = setTimeout(() => setShowLaunch(false), 1400);
    return () => clearTimeout(timer);
  }, []);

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
      email: "",
      password: "",
    },
    validationSchema: LoginSchema,
    onSubmit: async (values) => {
      setApiError("");
      const res = await login(values.email, values.password);
      if (res?.success) {
        if (typeof setIsAuthenticated === "function") {
          setIsAuthenticated(true);
        }
        navigate(getRedirectPath(res.role), { replace: true });
      } else {
        setApiError(res?.message || "Invalid credentials. Please verify your email and password.");
      }
    },
  });

  return (
    <div className="auth-container">
      {showLaunch && (
        <div className="auth-launch-overlay" aria-hidden="true">
          <div className="launch-cube-wrap">
            <div className="launch-cube">
              <div className="launch-cube-face front" />
              <div className="launch-cube-face back" />
              <div className="launch-cube-face right" />
              <div className="launch-cube-face left" />
              <div className="launch-cube-face top" />
              <div className="launch-cube-face bottom" />
            </div>
          </div>
          <div className="launch-title">Hostel Management</div>
          <div className="launch-subtitle">Launching Portal</div>
          <div className="launch-progress-track">
            <div className="launch-progress-bar" />
          </div>
        </div>
      )}

      {/* 3D Perspective Background Elements */}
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
              <h2>Sign in to your account</h2>
            </div>

            {apiError && (
              <Alert variant="danger" className="auth-alert">
                {apiError}
              </Alert>
            )}

            <form onSubmit={formik.handleSubmit}>
              <Input
                label="Email or Phone Number"
                type="text"
                id="email"
                name="email"
                value={formik.values.email}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter email or 10-digit phone"
              />
              {formik.touched.email && formik.errors.email ? (
                <div className="error-feedback">
                  {formik.errors.email}
                </div>
              ) : null}

              <Input
                label="Password"
                type="password"
                id="password"
                name="password"
                value={formik.values.password}
                onChange={formik.handleChange}
                onBlur={formik.handleBlur}
                placeholder="Enter password"
              />
              {formik.touched.password && formik.errors.password ? (
                <div className="error-feedback">
                  {formik.errors.password}
                </div>
              ) : null}

              <Button
                type="submit"
                variant="primary"
                disabled={loading || formik.isSubmitting}
                className="auth-submit-btn"
              >
                {loading || formik.isSubmitting ? "Signing in..." : "Sign In"}
              </Button>
            </form>

            <div className="auth-footer-help">
              <p className="signup-link-text">
                Don't have an account?{" "}
                <span
                  onClick={() => navigate("/signup")}
                  className="auth-link"
                >
                  Sign Up
                </span>
              </p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
