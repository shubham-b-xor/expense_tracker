const vendors = [
  // -----------------------------
  // PRODUCT 1 – Industrial Pump A1
  // -----------------------------
  {
    vendorId: 101,
    productId: 1,
    vendorName: "Alpha Industrial Supplies",
    unitPrice: 122000,
    deliveryDays: 5,
    rating: 4.6,
    warrantyMonths: 24,
    stock: 18,
  },
  {
    vendorId: 102,
    productId: 1,
    vendorName: "Prime Mechanical Co.",
    unitPrice: 118500,
    deliveryDays: 7,
    rating: 4.4,
    warrantyMonths: 18,
    stock: 12,
  },
  {
    vendorId: 103,
    productId: 1,
    vendorName: "Delta Engineering",
    unitPrice: 127000,
    deliveryDays: 4,
    rating: 4.8,
    warrantyMonths: 36,
    stock: 10,
  },

  // -----------------------------
  // PRODUCT 2 – Control Valve X2
  // -----------------------------
  {
    vendorId: 201,
    productId: 2,
    vendorName: "ValveTech Industries",
    unitPrice: 76000,
    deliveryDays: 6,
    rating: 4.5,
    warrantyMonths: 24,
    stock: 25,
  },
  {
    vendorId: 202,
    productId: 2,
    vendorName: "HydroFlow Systems",
    unitPrice: 79000,
    deliveryDays: 3,
    rating: 4.3,
    warrantyMonths: 12,
    stock: 15,
  },
  {
    vendorId: 203,
    productId: 2,
    vendorName: "Precision Valves Ltd.",
    unitPrice: 77500,
    deliveryDays: 5,
    rating: 4.7,
    warrantyMonths: 30,
    stock: 20,
  },

  // -----------------------------
  // PRODUCT 3 – Flow Sensor Pro
  // -----------------------------
  {
    vendorId: 301,
    productId: 3,
    vendorName: "SensorTech Global",
    unitPrice: 44000,
    deliveryDays: 4,
    rating: 4.6,
    warrantyMonths: 24,
    stock: 30,
  },
  {
    vendorId: 302,
    productId: 3,
    vendorName: "IoT Instruments",
    unitPrice: 45500,
    deliveryDays: 6,
    rating: 4.4,
    warrantyMonths: 18,
    stock: 22,
  },
  {
    vendorId: 303,
    productId: 3,
    vendorName: "Digital Flow Corp.",
    unitPrice: 47000,
    deliveryDays: 5,
    rating: 4.7,
    warrantyMonths: 36,
    stock: 16,
  },

  // -----------------------------
  // PRODUCT 4 – Hydraulic Actuator H5
  // -----------------------------
  {
    vendorId: 401,
    productId: 4,
    vendorName: "HydroMotion Ltd.",
    unitPrice: 96000,
    deliveryDays: 6,
    rating: 4.5,
    warrantyMonths: 24,
    stock: 14,
  },
  {
    vendorId: 402,
    productId: 4,
    vendorName: "Actuator Systems Inc.",
    unitPrice: 99000,
    deliveryDays: 5,
    rating: 4.6,
    warrantyMonths: 36,
    stock: 9,
  },
  {
    vendorId: 403,
    productId: 4,
    vendorName: "Industrial Drives Corp.",
    unitPrice: 101000,
    deliveryDays: 7,
    rating: 4.3,
    warrantyMonths: 18,
    stock: 20,
  },

  // -----------------------------
  // PRODUCT 5 – Industrial Filter FX
  // -----------------------------
  {
    vendorId: 501,
    productId: 5,
    vendorName: "PureFlow Filtration",
    unitPrice: 21000,
    deliveryDays: 3,
    rating: 4.7,
    warrantyMonths: 12,
    stock: 40,
  },
  {
    vendorId: 502,
    productId: 5,
    vendorName: "CleanAir Systems",
    unitPrice: 22500,
    deliveryDays: 4,
    rating: 4.5,
    warrantyMonths: 18,
    stock: 35,
  },
  {
    vendorId: 503,
    productId: 5,
    vendorName: "Industrial Filters Co.",
    unitPrice: 23000,
    deliveryDays: 5,
    rating: 4.4,
    warrantyMonths: 24,
    stock: 28,
  },

  // -----------------------------
  // PRODUCT 6 – Digital Pressure Gauge
  // -----------------------------
  {
    vendorId: 601,
    productId: 6,
    vendorName: "Precision Gauges Ltd.",
    unitPrice: 14500,
    deliveryDays: 4,
    rating: 4.6,
    warrantyMonths: 24,
    stock: 50,
  },
  {
    vendorId: 602,
    productId: 6,
    vendorName: "MechSense Technologies",
    unitPrice: 15500,
    deliveryDays: 3,
    rating: 4.5,
    warrantyMonths: 12,
    stock: 45,
  },
  {
    vendorId: 603,
    productId: 6,
    vendorName: "Industrial Instruments Inc.",
    unitPrice: 16000,
    deliveryDays: 6,
    rating: 4.3,
    warrantyMonths: 18,
    stock: 38,
  },

  // -----------------------------
  // PRODUCT 7 – Motor Drive Unit MDX
  // -----------------------------
  {
    vendorId: 701,
    productId: 7,
    vendorName: "DriveTech Solutions",
    unitPrice: 62000,
    deliveryDays: 5,
    rating: 4.6,
    warrantyMonths: 36,
    stock: 17,
  },
  {
    vendorId: 702,
    productId: 7,
    vendorName: "MotionControl Systems",
    unitPrice: 65000,
    deliveryDays: 4,
    rating: 4.7,
    warrantyMonths: 24,
    stock: 22,
  },
  {
    vendorId: 703,
    productId: 7,
    vendorName: "Industrial Power Drives",
    unitPrice: 67000,
    deliveryDays: 6,
    rating: 4.4,
    warrantyMonths: 18,
    stock: 19,
  },

  // -----------------------------
  // PRODUCT 8 – Cooling System CS-9
  // -----------------------------
  {
    vendorId: 801,
    productId: 8,
    vendorName: "CoolTech Engineering",
    unitPrice: 109000,
    deliveryDays: 6,
    rating: 4.5,
    warrantyMonths: 24,
    stock: 11,
  },
  {
    vendorId: 802,
    productId: 8,
    vendorName: "Thermal Systems Ltd.",
    unitPrice: 115000,
    deliveryDays: 5,
    rating: 4.6,
    warrantyMonths: 36,
    stock: 8,
  },
  {
    vendorId: 803,
    productId: 8,
    vendorName: "Industrial Cooling Corp.",
    unitPrice: 118000,
    deliveryDays: 7,
    rating: 4.3,
    warrantyMonths: 18,
    stock: 14,
  },

  // -----------------------------
  // PRODUCT 9 – Pipe Assembly Kit
  // -----------------------------
  {
    vendorId: 901,
    productId: 9,
    vendorName: "SteelFlow Components",
    unitPrice: 31000,
    deliveryDays: 4,
    rating: 4.6,
    warrantyMonths: 24,
    stock: 33,
  },
  {
    vendorId: 902,
    productId: 9,
    vendorName: "PipeWorks Industries",
    unitPrice: 32500,
    deliveryDays: 3,
    rating: 4.5,
    warrantyMonths: 12,
    stock: 27,
  },
  {
    vendorId: 903,
    productId: 9,
    vendorName: "Industrial Tubing Ltd.",
    unitPrice: 34000,
    deliveryDays: 5,
    rating: 4.4,
    warrantyMonths: 18,
    stock: 21,
  },
];

export default vendors;