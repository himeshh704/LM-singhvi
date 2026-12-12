/**
 * Institutional Content Database
 * Mirrors data/content.json so the application operates cleanly both over HTTP
 * (fetching data/content.json) and over direct file:// viewing without CORS errors.
 */
window.SINGHVI_CONTENT_DB = {
  institution: {
    name: "Dr. L.M. Singhvi Hospital",
    registryName: "Dr. L.M. Singhvi Manav Sewa Kendra",
    trust: "Chakshu Chikitsa Sewa Samiti",
    city: "Jodhpur, Rajasthan, India",
    tagline: "Healthcare with Humanity."
  },
  legacy: {
    personName: "Dr. Laxmi Mall Singhvi",
    years: "1931 — 2007",
    foundedBySinghviVerified: false
  },
  impact: {
    verified: false,
    metrics: [
      {
        id: "patientsTreated",
        label: "Total Patients Treated",
        value: null,
        suffix: "+",
        prefix: "",
        verified: false
      },
      {
        id: "dialysisSessions",
        label: "Dialysis Sessions Completed",
        value: null,
        suffix: "+",
        prefix: "",
        verified: false
      },
      {
        id: "charitableSessions",
        label: "Free & Subsidized Sessions",
        value: null,
        suffix: "+",
        prefix: "",
        verified: false
      },
      {
        id: "sessionCost",
        label: "Cost Per Dialysis Session",
        value: null,
        suffix: "",
        prefix: "₹",
        verified: false
      }
    ]
  },
  contact: {
    address: "Near RSEB (Discom) Colony, Sector-H, Shastri Nagar Circle, Jodhpur, Rajasthan – 342003",
    phones: [
      { display: "+91 291 262 1356", href: "tel:+912912621356" },
      { display: "+91 291 262 5438", href: "tel:+912912625438" }
    ],
    email: "ccssjod@gmail.com",
    whatsappNumber: null,
    charitableEnquiryChannel: null,
    enquiryEndpoint: null
  }
};
