import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import "./Login.css";

const Login = () => {
  const navigate = useNavigate();
  const { login } = useAuth();

  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      await login(username, password);
      navigate("/dashboard");
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Invalid username or password"
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="garage-login">
      <section className="garage-login-visual">
        <div className="login-visual-content">
          <div className="login-brand">
            <div className="login-brand-mark">
              <span>SSD</span>
            </div>
            <div>
              <h1>SSD</h1>
              <h2>Garage OS</h2>
            </div>
          </div>

          <div className="login-hero">
            <span className="login-eyebrow">SMART WORKSHOP MANAGEMENT</span>
            <h2>Your Garage.<br />Our Technology.</h2>
            <p>
              Manage your complete garage operations from one
              simple and powerful platform.
            </p>
          </div>

          <div className="login-vehicle-visual">
            <div className="vehicle-glow" />
            <div className="vehicle-symbols">
              <span>🏍️</span>
              <span>🚗</span>
            </div>
            <div className="vehicle-caption">
              <span>2-WHEELERS</span>
              <span className="vehicle-divider" />
              <span>4-WHEELERS</span>
            </div>
          </div>

          <div className="login-features">
            <div><span>01</span> Manage Customers</div>
            <div><span>02</span> Track Vehicles</div>
            <div><span>03</span> Handle Job Cards</div>
            <div><span>04</span> Generate Billing</div>
          </div>

          <div className="login-visual-footer">
            <span>Your Garage. Your Business. One Platform.</span>
            <span className="login-footer-line" />
          </div>
        </div>
      </section>

      <section className="garage-login-form-section">
        <div className="login-form-wrapper">
          <div className="login-mobile-brand">
            <strong>SSD Garage OS</strong>
          </div>

          <div className="login-form-heading">
            <span className="login-welcome-label">WELCOME BACK</span>
            <h2>Sign in to your account</h2>
            <p>Enter your credentials to access your workshop.</p>
          </div>

          <form onSubmit={handleSubmit} className="garage-login-form">
            <label htmlFor="username">Username</label>
            <div className="login-input-wrap">
              <span className="login-input-icon">👤</span>
              <input
                id="username"
                type="text"
                placeholder="Enter your username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            <label htmlFor="password">Password</label>
            <div className="login-input-wrap">
              <span className="login-input-icon">🔒</span>
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="Enter your password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                autoComplete="current-password"
                required
              />
              <button
                type="button"
                className="password-toggle"
                onClick={() => setShowPassword(!showPassword)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? "Hide" : "Show"}
              </button>
            </div>

            {error && (
              <div className="login-error" role="alert">
                {error}
              </div>
            )}

            <button
              type="submit"
              className="login-submit-button"
              disabled={loading}
            >
              {loading ? "Signing in..." : "Sign In"}
            </button>
          </form>

          <div className="login-security-note">
            <span>🔐</span>
            Secure access to your workshop
          </div>

          <div className="login-form-footer">
            <span>SSD Garage OS</span>
            <span>Powered by RJ Technologies</span>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Login;
