import { useEffect } from "react";
import {
  useLocation,
  useNavigate,
} from "react-router-dom";
import {
  FiArrowRight,
  FiCheck,
  FiCheckCircle,
  FiHome,
} from "react-icons/fi";

import "./VendorRegistration.css";

export default function VendorRegistrationSuccess() {
  const navigate = useNavigate();
  const location = useLocation();

  const registrationState = location.state;

  /*
   * Prevent direct access to the success page when no
   * successful registration has taken place.
   */
  useEffect(() => {
    if (!registrationState?.registered) {
      navigate("/vendor-registration", {
        replace: true,
      });
    }
  }, [navigate, registrationState]);

  if (!registrationState?.registered) {
    return null;
  }

  const vendorName =
    registrationState.vendorName || "the vendor";

  return (
    <main className="vr-page">
      <section className="vr-frame vr-success-frame">
        <div className="vr-success-content">
          <div className="vr-success-animation">
            <span className="vr-success-circle">
              <FiCheck />
            </span>
          </div>

          <span className="vr-success-label">
            <FiCheckCircle />
            REGISTRATION SUBMITTED
          </span>

          <h1>Thank you!</h1>

          <h2>
            {vendorName} has been registered successfully.
          </h2>

          <p>
            The vendor information has been submitted for
            review. The vendor can be viewed from the Vendors
            page.
          </p>

          {registrationState.vendorId && (
            <div className="vr-success-reference">
              <span>Vendor reference</span>
              <strong>
                #{registrationState.vendorId}
              </strong>
            </div>
          )}

          <div className="vr-success-actions">
            {registrationState.vendorId && (
              <button
                type="button"
                className="vr-primary vr-full"
                onClick={() =>
                  navigate(
                    `/vendors/${registrationState.vendorId}`,
                    { replace: true }
                  )
                }
              >
                View Vendor
                <FiArrowRight />
              </button>
            )}

            <button
              type="button"
              className="vr-secondary vr-full"
              onClick={() =>
                navigate("/vendors", {
                  replace: true,
                })
              }
            >
              View All Vendors
            </button>

            <button
              type="button"
              className="vr-success-dashboard"
              onClick={() =>
                navigate("/dashboard", {
                  replace: true,
                })
              }
            >
              <FiHome />
              Return to Dashboard
            </button>
          </div>
        </div>
      </section>
    </main>
  );
}