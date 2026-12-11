import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  FiArrowLeft,
  FiArrowRight,
  FiCheckCircle,
  FiFileText,
  FiImage,
  FiPlus,
} from "react-icons/fi";

import { completeSalesVendorRegistration } from "../../services/api";

import {
  clearVendorRegistrationDraft,
  defaultServices,
  experienceOptions,
  readDraft,
  saveDraft,
  STEP1_KEY,
  STEP2_KEY,
  STEP3_KEY,
} from "./vendorRegistrationUtils";

import "./VendorRegistration.css";

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const EMPTY_STEP3 = {
  aboutBusiness: "",
  experience: "",
  services: [],
  minPrice: "",
  maxPrice: "",
  openingTime: "",
  closingTime: "",
  privacyAccepted: false,
  termsAccepted: false,
};

const BUSINESS_TIME_OPTIONS = [
  "24:00",
  ...Array.from(
    { length: 48 },
    (_, index) => {
      const totalMinutes = index * 30;

      const hours = Math.floor(
        totalMinutes / 60
      );

      const minutes =
        totalMinutes % 60;

      return `${String(hours).padStart(
        2,
        "0"
      )}:${String(minutes).padStart(
        2,
        "0"
      )}`;
    }
  ),
];

export default function VendorRegistrationStep3() {
  const navigate = useNavigate();

  const step1 = readDraft(STEP1_KEY);
  const step2 = readDraft(STEP2_KEY);

  const [form, setForm] = useState(() => {
    const savedDraft = readDraft(STEP3_KEY, EMPTY_STEP3);

    return {
      ...EMPTY_STEP3,
      ...(savedDraft || {}),
      services: Array.isArray(savedDraft?.services)
        ? savedDraft.services
        : [],
    };
  });

  const [logo, setLogo] = useState(null);
  const [preview, setPreview] = useState("");
  const [custom, setCustom] = useState("");
  const [documents, setDocuments] = useState({});
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const submissionStarted = useRef(false);
  const previewRef = useRef("");

  useEffect(() => {
    if (!step1) {
      navigate("/vendor-registration", { replace: true });
      return;
    }

    if (!step2) {
      navigate("/vendor-registration/contact", {
        replace: true,
      });
    }
  }, [navigate, step1, step2]);

  useEffect(() => {
    previewRef.current = preview;
  }, [preview]);

  useEffect(() => {
    return () => {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }
    };
  }, []);

  const selectedServices = useMemo(() => {
    return new Set(
      Array.isArray(form.services) ? form.services : []
    );
  }, [form.services]);

  if (!step1 || !step2) {
    return null;
  }

  const updateForm = (name, value) => {
    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }
  };

  const handleFile = (name, selectedFile) => {
    if (!selectedFile) {
      return;
    }

    const supportedTypes = [
      "application/pdf",
      "image/jpeg",
      "image/png",
    ];

    if (selectedFile.size > MAX_FILE_SIZE) {
      setError(`${selectedFile.name} exceeds the 5 MB limit.`);
      return;
    }

    if (
      name === "logo" &&
      !["image/jpeg", "image/png"].includes(selectedFile.type)
    ) {
      setError("Logo must be a JPG or PNG image.");
      return;
    }

    if (
      name !== "logo" &&
      !supportedTypes.includes(selectedFile.type)
    ) {
      setError(
        `${selectedFile.name} must be a PDF, JPG or PNG file.`
      );
      return;
    }

    setError("");

    if (name === "logo") {
      if (previewRef.current) {
        URL.revokeObjectURL(previewRef.current);
      }

      const objectUrl = URL.createObjectURL(selectedFile);

      setLogo(selectedFile);
      setPreview(objectUrl);
      previewRef.current = objectUrl;

      return;
    }

    setDocuments((previous) => ({
      ...previous,
      [name]: selectedFile,
    }));
  };

  const toggleService = (service) => {
    setForm((previous) => {
      const currentServices = Array.isArray(previous.services)
        ? previous.services
        : [];

      const serviceAlreadySelected =
        currentServices.includes(service);

      return {
        ...previous,
        services: serviceAlreadySelected
          ? currentServices.filter(
            (currentService) =>
              currentService !== service
          )
          : [...currentServices, service],
      };
    });

    if (error) {
      setError("");
    }
  };

  const addCustomService = () => {
    const service = custom.trim();

    if (!service) {
      return;
    }

    if (!selectedServices.has(service)) {
      setForm((previous) => ({
        ...previous,
        services: [
          ...(Array.isArray(previous.services)
            ? previous.services
            : []),
          service,
        ],
      }));
    }

    setCustom("");
    setError("");
  };

  const saveProgress = () => {
    saveDraft(STEP3_KEY, form);

    setError(
      "Progress saved on this device. Files must be selected again after leaving this page."
    );
  };

  const validateForm = () => {
    const minimumPrice = Number(form.minPrice);
    const maximumPrice = Number(form.maxPrice);

    if (form.aboutBusiness.trim().length < 20) {
      return {
        message:
          "Describe the business in at least 20 characters.",
      };
    }

    if (!form.experience) {
      return {
        message: "Select years of experience.",
      };
    }

    if (
      !Array.isArray(form.services) ||
      form.services.length === 0
    ) {
      return {
        message: "Select at least one service.",
      };
    }

    if (
      form.minPrice === "" ||
      form.maxPrice === "" ||
      !Number.isFinite(minimumPrice) ||
      minimumPrice < 0 ||
      !Number.isFinite(maximumPrice) ||
      maximumPrice < minimumPrice
    ) {
      return {
        message: "Enter a valid pricing range.",
      };
    }

    if (!form.openingTime) {
      return {
        message: "Select opening time.",
      };
    }

    if (
      form.openingTime !== "24:00" &&
      !form.closingTime
    ) {
      return {
        message:
          "Select closing time.",
      };
    }

    if (
      form.openingTime !== "24:00" &&
      form.openingTime === form.closingTime
    ) {
      return {
        message:
          "Opening and closing time cannot be the same.",
      };
    }
    const uploadedDocuments = Object.values(documents).filter(Boolean);

    if (uploadedDocuments.length === 0) {
      return {
        message:
          "Please upload at least one business verification document.",
      };
    }

    if (!form.privacyAccepted || !form.termsAccepted) {
      return {
        message:
          "Accept the Privacy Policy and Terms & Conditions.",
      };
    }

    return {
      message: "",
      minimumPrice,
      maximumPrice,
    };
  };

  const submit = async (event) => {
    event.preventDefault();

    if (submissionStarted.current || submitting) {
      return;
    }

    setError("");

    const validation = validateForm();

    if (validation.message) {
      setError(validation.message);
      return;
    }

    submissionStarted.current = true;
    setSubmitting(true);

    try {
      const registrationData = {
        step1,
        step2,
        step3: {
          ...form,
          aboutBusiness: form.aboutBusiness.trim(),
          minPrice: validation.minimumPrice,
          maxPrice: validation.maximumPrice,
        },
      };

      const body = new FormData();
      body.append(
        "registration",
        JSON.stringify(registrationData)
      );

      if (logo) {
        body.append("logo", logo);
      }

      Object.entries(documents).forEach(
        ([documentName, documentFile]) => {
          if (documentFile) {
            body.append(documentName, documentFile);
          }
        }
      );

      const response =
        await completeSalesVendorRegistration(body);

      clearVendorRegistrationDraft();

      navigate("/vendor-registration/success", {
        replace: true,
        state: {
          registered: true,
          vendorId:
            response?.data?.vendorId ||
            response?.data?.id ||
            response?.vendorId ||
            "",
          vendorName:
            step1.businessName ||
            step1.name ||
            "Vendor",
          message:
            response?.message ||
            "Vendor registration completed successfully.",
        },
      });
    } catch (requestError) {
      console.error(
        "Vendor registration error:",
        requestError
      );

      setError(
        requestError?.response?.data?.message ||
        requestError?.message ||
        "Registration could not be completed. Please try again."
      );

      submissionStarted.current = false;
      setSubmitting(false);
    }
  };

  const documentRow = (name, label) => (
    <label className="vr-doc-row">
      <FiFileText />

      <span>{documents[name]?.name || label}</span>

      <em>
        {documents[name] ? "Change" : "Browse"}
      </em>

      <input
        type="file"
        disabled={submitting}
        accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
        onChange={(event) =>
          handleFile(
            name,
            event.target.files?.[0]
          )
        }
      />
    </label>
  );

  const customServices = Array.isArray(form.services)
    ? form.services.filter(
      (service) =>
        !defaultServices.includes(service)
    )
    : [];

  const displayedServices = [
    ...new Set([
      ...defaultServices,
      ...customServices,
    ]),
  ];

  return (
    <main className="vr-page">
      <section className="vr-frame">
        <header className="vr-header">
          <button
            type="button"
            className="vr-back"
            disabled={submitting}
            onClick={() =>
              navigate("/vendor-registration/contact")
            }
            aria-label="Go back to contact information"
          >
            <FiArrowLeft />
          </button>

          <h1>Vendor Registration</h1>

          <span className="vr-step-small">
            Step 3 of
            <br />
            3
          </span>
        </header>

        <div className="vr-content">
          <div className="vr-progress-label">
            <span>Step 3 of 3</span>
            <span>Business Details</span>
          </div>

          <div className="vr-progress">
            <span style={{ width: "100%" }} />
          </div>

          <form
            className="vr-card"
            onSubmit={submit}
            aria-busy={submitting}
          >
            <h2 className="vr-section-title">
              Business Details &amp; Services
            </h2>

            <p className="vr-section-copy">
              Tell us more about what you offer to
              complete the vendor profile.
            </p>

            <label className="vr-field">
              Profile Photo / Logo

              <div className="vr-upload">
                {preview ? (
                  <img
                    className="vr-preview"
                    src={preview}
                    alt="Logo preview"
                  />
                ) : (
                  <>
                    <span className="vr-upload-icon">
                      <FiImage />
                    </span>

                    <strong>
                      Drag and drop your logo here, or
                      click to browse.
                    </strong>

                    <small>
                      JPG, PNG up to 5 MB
                    </small>
                  </>
                )}

                <input
                  type="file"
                  disabled={submitting}
                  accept="image/jpeg,image/png"
                  onChange={(event) =>
                    handleFile(
                      "logo",
                      event.target.files?.[0]
                    )
                  }
                />
              </div>
            </label>

            <label className="vr-field">
              About the Business

              <textarea
                value={form.aboutBusiness}
                disabled={submitting}
                onChange={(event) =>
                  updateForm(
                    "aboutBusiness",
                    event.target.value
                  )
                }
                placeholder="Describe your expertise, mission, and what makes your service unique..."
                maxLength={1000}
              />
            </label>

            <label className="vr-field">
              Years of Experience

              <select
                value={form.experience}
                disabled={submitting}
                onChange={(event) =>
                  updateForm(
                    "experience",
                    event.target.value
                  )
                }
              >
                <option value="">
                  Select years in business
                </option>

                {experienceOptions.map(
                  (option) => (
                    <option
                      key={option.value}
                      value={option.value}
                    >
                      {option.label}
                    </option>
                  )
                )}
              </select>
            </label>

            <div className="vr-field">
              <span>Services Offered</span>

              <div className="vr-chips">
                {displayedServices.map(
                  (service) => (
                    <button
                      type="button"
                      key={service}
                      disabled={submitting}
                      className={`vr-chip ${selectedServices.has(
                        service
                      )
                        ? "active"
                        : ""
                        }`}
                      onClick={() =>
                        toggleService(service)
                      }
                    >
                      {service}
                    </button>
                  )
                )}
              </div>

              <div className="vr-custom">
                <input
                  value={custom}
                  disabled={submitting}
                  onChange={(event) =>
                    setCustom(event.target.value)
                  }
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addCustomService();
                    }
                  }}
                  placeholder="Custom service"
                />

                <button
                  type="button"
                  disabled={submitting}
                  onClick={addCustomService}
                >
                  <FiPlus />
                  Add Custom
                </button>
              </div>
            </div>

            <h3 className="vr-subtitle">
              Pricing Details
            </h3>

            <p className="vr-section-copy">
              Set a general price range for your
              services.
            </p>

            <div className="vr-grid">
              <label className="vr-field">
                Min Price (₹)

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.minPrice}
                  disabled={submitting}
                  onChange={(event) =>
                    updateForm(
                      "minPrice",
                      event.target.value
                    )
                  }
                  placeholder="0"
                />
              </label>

              <label className="vr-field">
                Max Price (₹)

                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.maxPrice}
                  disabled={submitting}
                  onChange={(event) =>
                    updateForm(
                      "maxPrice",
                      event.target.value
                    )
                  }
                  placeholder="0"
                />
              </label>
            </div>

            <h3 className="vr-subtitle">
              Business Hours
            </h3>

            <div className="vr-grid">
              <label className="vr-field">
                Opening Time

                <select
                  value={form.openingTime}
                  disabled={submitting}
                  onChange={(event) => {
                    const selectedTime =
                      event.target.value;

                    updateForm(
                      "openingTime",
                      selectedTime
                    );

                    if (selectedTime === "24:00") {
                      updateForm(
                        "closingTime",
                        "24:00"
                      );
                    } else if (
                      form.closingTime === "24:00"
                    ) {
                      updateForm(
                        "closingTime",
                        ""
                      );
                    }
                  }}
                >
                  <option value="">
                    Select opening time
                  </option>

                  {BUSINESS_TIME_OPTIONS.map((time) => (
                    <option key={`opening-${time}`} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </label>

              <label className="vr-field">
                Closing Time

                <select
                  value={form.closingTime}
                  disabled={
                    submitting ||
                    form.openingTime === "24:00"
                  }
                  onChange={(event) =>
                    updateForm(
                      "closingTime",
                      event.target.value
                    )
                  }
                >
                  <option value="">
                    Select closing time
                  </option>

                  {BUSINESS_TIME_OPTIONS.map((time) => (
                    <option key={`closing-${time}`} value={time}>
                      {time}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <h3 className="vr-subtitle">
              Business Verification Documents
            </h3>

            <p className="vr-section-copy">
              Upload at least one business verification
              document (GST, MSME, Trade License or
              any relevant proof). PDF, JPG or PNG,
              up to 5 MB each.
            </p>

            {documentRow(
              "gstCertificate",
              "GST Certificate"
            )}

            {documentRow(
              "msmeCertificate",
              "MSME Certificate"
            )}

            {documentRow(
              "identityProof",
              "Other / Misc Document"
            )}

            <div className="vr-consents">
              <label className="vr-consent">
                <input
                  type="checkbox"
                  checked={form.privacyAccepted}
                  disabled={submitting}
                  onChange={(event) =>
                    updateForm(
                      "privacyAccepted",
                      event.target.checked
                    )
                  }
                />

                I agree to the Privacy Policy
              </label>

              <label className="vr-consent">
                <input
                  type="checkbox"
                  checked={form.termsAccepted}
                  disabled={submitting}
                  onChange={(event) =>
                    updateForm(
                      "termsAccepted",
                      event.target.checked
                    )
                  }
                />

                I agree to the Terms &amp; Conditions
              </label>
            </div>

            {error && (
              <div
                className="vr-message"
                role="alert"
              >
                {error}
              </div>
            )}

            <div className="vr-actions">
              <button
                type="button"
                className="vr-secondary"
                disabled={submitting}
                onClick={saveProgress}
              >
                Save for later
              </button>

              <button
                type="submit"
                className="vr-primary"
                disabled={submitting}
              >
                {submitting
                  ? "Completing..."
                  : "Complete Registration"}

                {!submitting && (
                  <FiArrowRight />
                )}
              </button>
            </div>
          </form>
        </div>

        {submitting && (
          <div
            className="vr-submitting-overlay"
            role="status"
            aria-live="polite"
          >
            <div className="vr-submitting-card">
              <span className="vr-submitting-icon">
                <FiCheckCircle />
              </span>

              <span
                className="vr-submitting-spinner"
                aria-hidden="true"
              />

              <h2>Completing registration</h2>

              <p>
                The vendor information and selected
                documents are being submitted. Please
                do not close or refresh this page.
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  );
}