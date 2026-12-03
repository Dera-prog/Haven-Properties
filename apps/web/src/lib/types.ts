export type Role = "owner" | "agent" | "caretaker" | "tenant";

export type SessionUser = {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: Role;
  workspaceId: string | null;
  isAdmin?: boolean;
  workspaceName?: string | null;
  moveInDate?: string | null;
  preferredUnit?: string | null;
  settings?: NotificationSettings;
};

export type NotificationSettings = {
  whatsapp: boolean;
  sms: boolean;
  email: boolean;
  reminderDays: number;
};

export type AccessRequest = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  createdAt: string;
  moveInDate: string | null;
  preferredUnit: string | null;
  workspaceName: string | null;
};

export type AccessAccount = {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  role: Role;
  status: "active" | "denied";
  isAdmin: boolean;
  createdAt: string;
  workspaceName: string | null;
};

export type ProfileData = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    role: Role;
    workspaceId: string | null;
    moveInDate?: string | null;
    preferredUnit?: string | null;
    createdAt: string;
  };
  workspace: { id: string; name: string } | null;
  settings: NotificationSettings;
  counts: { properties: number; tenants: number; team: number; sold: number; rented: number };
};

export type ChargeStatus = "paid" | "partial" | "due" | "overdue";

export type BoardEntry = {
  leaseId: string;
  chargeId: string;
  tenantId: string;
  tenantName: string;
  tenantInitials: string;
  tenantPhone: string;
  propertyId: string;
  propertyName: string;
  unitId: string;
  unitLabel: string;
  rentKobo: number;
  frequency: string;
  virtualAccountNumber: string;
  virtualBank: string;
  dueDate: string;
  amountKobo: number;
  paidKobo: number;
  balanceKobo: number;
  status: ChargeStatus;
  daysLate: number;
  dueInDays: number;
};

export type ReminderResult = {
  reminderId: string;
  mode: "auto" | "manual";
  status: "queued" | "sent" | "delivered" | "read" | "failed" | "manual";
  body: string;
  waLink: string;
  tenantPhone: string;
  providerMessageId?: string | null;
  error?: string;
};

export type ReminderStatus = {
  id: string;
  mode: string;
  status: string;
  sentAt: string | null;
  error: string | null;
};

export type DashboardData = {
  monthLabel: string;
  month: string;
  greetingName: string;
  stats: {
    expectedKobo: number;
    collectedKobo: number;
    outstandingKobo: number;
    collectedPct: number;
    trendPct: number | null;
    occupied: number;
    totalUnits: number;
    occupancyPct: number;
    openRepairs: number;
    urgentRepairs: number;
    overdueCount: number;
  };
  board: { paid: BoardEntry[]; dueSoon: BoardEntry[]; overdue: BoardEntry[] };
  activity: {
    id: string;
    type: string;
    title: string;
    subtitle: string | null;
    meta: {
      kind?: string;
      listingStatus?: "rented" | "sold";
      propertyId?: string;
      propertyName?: string;
      city?: string;
      state?: string;
      partyName?: string | null;
      amountKobo?: number;
      feeKobo?: number;
    } | null;
    createdAt: string;
  }[];
  propertyCount: number;
  deals: DealSummary[];
  commission: CommissionData;
};

export type CommissionData = {
  totalKobo: number;
  dealCount: number;
  soldCount: number;
  rentedCount: number;
  since: string;
  monthly: { month: string; label: string; feeKobo: number; dealCount: number }[];
  deals: {
    id: string;
    propertyName: string;
    city: string | null;
    state: string | null;
    partyName: string | null;
    listingStatus: "sold" | "rented";
    amountKobo: number;
    feeKobo: number;
    closedAt: string;
  }[];
};

export type DealSummary = {
  propertyId: string;
  propertyName: string;
  photo: string | null;
  tone: string;
  listingStatus: "available" | "rented" | "sold";
  partyName: string | null;
  landlordName: string | null;
  agentFeeKobo: number;
  dealAmountKobo: number;
  closedAt: string | null;
};

export type ListingStatus = "available" | "rented" | "sold";

export type PropertySummary = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  tone: string;
  photo: string | null;
  landlordName: string | null;
  landlordPhone: string | null;
  listingStatus: ListingStatus;
  partyName: string | null;
  agentFeeKobo: number;
  dealAmountKobo: number;
  closedAt: string | null;
  unitCount: number;
  occupied: number;
  vacant: number;
  monthlyIncomeKobo: number;
  arrearsKobo: number;
  overdueCount: number;
  preview: { id: string; label: string; status: string; rentKobo: number }[];
};

export type HouseComplaint = {
  id: string;
  title: string;
  category: string;
  description: string;
  urgency: "normal" | "urgent";
  status: "new" | "assigned" | "in_progress" | "resolved";
  createdAt: string;
  resolvedAt: string | null;
};

export type HouseTenant = {
  id: string;
  name: string;
  initials: string;
  phone: string;
  email: string | null;
  unitId: string;
  unitLabel: string;
  complaints: HouseComplaint[];
  openCount: number;
};

export type HouseUnit = {
  id: string;
  label: string;
  status: string;
  rentKobo: number;
  bedrooms: number;
  tenant: Omit<HouseTenant, "unitId" | "unitLabel"> | null;
};

export type HouseSummary = {
  id: string;
  name: string;
  address: string;
  city: string;
  state: string;
  tone: string;
  photo: string | null;
  listingStatus: ListingStatus;
  landlordName: string | null;
  landlordPhone: string | null;
  unitCount: number;
  tenantCount: number;
  vacantCount: number;
  complaintsCount: number;
  openComplaints: number;
  units: HouseUnit[];
  tenants: HouseTenant[];
};

export type HousesData = {
  houses: HouseSummary[];
  totals: { houses: number; units: number; tenants: number; openComplaints: number };
};

export type PropertyDetail = {
  property: {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    tone: string;
    photo: string | null;
    landlordName: string | null;
    landlordPhone: string | null;
    listingStatus: ListingStatus;
    partyName: string | null;
    agentFeeKobo: number;
    dealAmountKobo: number;
    closedAt: string | null;
  };
  units: {
    id: string;
    label: string;
    rentKobo: number;
    frequency: string;
    bedrooms: number;
    tenant: { id: string; name: string; phone: string; initials: string } | null;
    leaseId: string | null;
    complaints: HouseComplaint[];
    openComplaints: number;
    dueDate: string | null;
    amountKobo: number;
    paidKobo: number;
    balanceKobo: number;
    status: ChargeStatus | "vacant";
  }[];
  totals: { occupied: number; vacant: number; tenantCount: number; openComplaints: number; monthlyIncomeKobo: number; arrearsKobo: number };
  dealId: string | null;
};

export type DealRecord = {
  deal: {
    id: string;
    propertyName: string;
    city: string | null;
    state: string | null;
    partyName: string | null;
    listingStatus: "sold" | "rented";
    amountKobo: number;
    feeKobo: number;
    closedAt: string;
  };
  property: {
    id: string;
    name: string;
    address: string;
    city: string;
    state: string;
    landlordName: string | null;
    landlordPhone: string | null;
  } | null;
  issuerName: string;
};

export type UnitDetail = {
  unit: { id: string; label: string; rentKobo: number; frequency: string; status: string; bedrooms: number };
  property: { id: string; name: string; address: string; city: string; state: string };
  lease: {
    id: string;
    startDate: string;
    endDate: string;
    rentKobo: number;
    frequency: string;
    installments: number;
    virtualAccountNumber: string;
    virtualBank: string;
    tenant: { id: string; name: string; phone: string; email: string | null };
  } | null;
  charges: { id: string; dueDate: string; amountKobo: number; label: string }[];
  payments: { id: string; chargeId: string | null; amountKobo: number; method: string; paidAt: string; reference: string }[];
};

export type Receipt = {
  id: string;
  amountKobo: number;
  method: string;
  paidAt: string;
  reference: string;
  note: string | null;
  chargeLabel: string | null;
  chargeDueDate: string | null;
  tenantName: string;
  tenantPhone: string;
  unitLabel: string;
  propertyName: string;
  propertyAddress: string;
  propertyCity: string;
  propertyState: string;
  virtualAccountNumber: string;
  virtualBank: string;
  rentKobo: number | null;
  frequency: string | null;
};

export type RepairsData = {
  repairs: {
    id: string;
    title: string;
    category: string;
    description: string;
    urgency: "normal" | "urgent";
    status: "new" | "assigned" | "in_progress" | "resolved";
    photos: string[];
    createdAt: string;
    resolvedAt: string | null;
    unitId: string | null;
    unitLabel: string | null;
    propertyName: string | null;
    reporterName: string | null;
    reporterId: string | null;
    reporterInitials: string;
    assigneeId: string | null;
    assigneeName: string | null;
    assigneeInitials: string | null;
  }[];
  counts: { all: number; new: number; in_progress: number; resolved: number };
};

export type RepairDetailData = {
  repair: RepairsData["repairs"][number] & { assigneePhone: string | null };
  messages: {
    id: string;
    body: string;
    createdAt: string;
    authorId: string | null;
    authorName: string | null;
    authorRole: string | null;
  }[];
  team: { id: string; name: string; role: string }[];
};

export type HistoryData = {
  today: string;
  since: string | null;
  monthsActive: number;
  lifetime: {
    collectedKobo: number;
    paymentCount: number;
    expectedKobo: number;
    arrearsKobo: number;
    rentSettledPct: number;
    thisYearKobo: number;
    propertyCount: number;
    unitCount: number;
    occupied: number;
    tenantCount: number;
    repairs: number;
    resolvedRepairs: number;
    openRepairs: number;
    urgentRepairs: number;
    avgResolutionDays: number | null;
  };
  monthly: {
    month: string;
    label: string;
    collectedKobo: number;
    chargedKobo: number;
    paymentCount: number;
  }[];
  methods: { method: string; amountKobo: number; count: number }[];
  properties: {
    id: string;
    name: string;
    city: string;
    state: string;
    tone: string;
    photo: string | null;
    landlordName: string | null;
    listingStatus: ListingStatus;
    partyName: string | null;
    agentFeeKobo: number;
    dealAmountKobo: number;
    closedAt: string | null;
    unitCount: number;
    occupied: number;
    monthlyIncomeKobo: number;
    collectedKobo: number;
    paymentCount: number;
    lastPaymentAt: string | null;
    arrearsKobo: number;
  }[];
  records: {
    firstPaymentAt: string | null;
    latestPaymentAt: string | null;
    biggestMonth: { month: string; label: string; collectedKobo: number } | null;
    biggestPayment: {
      amountKobo: number;
      tenantName: string;
      propertyName: string;
      paidAt: string;
      reference: string;
    } | null;
  };
  commission: CommissionData;
};

export type ReportsData = {
  mode?: "owner" | "agent";
  month: string;
  monthLabel: string;
  periodLabel?: string;
  statementTotal?: number;
  statementShown?: number;
  agentFeeRate: number;
  statements: {
    statementId?: string;
    month?: string;
    monthLabel?: string;
    propertyId: string;
    propertyName: string;
    propertyAddress: string;
    propertyCity: string;
    propertyState: string;
    collectedKobo: number;
    expensesKobo: number;
    agentFeeKobo: number;
    netToOwnerKobo: number;
    payments: {
      id: string;
      amountKobo: number;
      paidAt: string;
      reference: string;
      method: string;
      unitLabel: string;
      tenantName: string;
    }[];
  }[];
  totals: { collectedKobo: number; agentFeeKobo: number; netToOwnerKobo: number };
};

export type SettlementPayout = {
  id: string;
  amountKobo: number;
  method: string;
  reference: string | null;
  note: string | null;
  paidAt: string;
};

export type LandlordSettlement = {
  key: string;
  name: string;
  phone: string | null;
  collectedKobo: number;
  feeKobo: number;
  netKobo: number;
  paidKobo: number;
  balanceKobo: number;
  carryoverKobo: number;
  totalOwedKobo: number;
  properties: { id: string; name: string; city: string; collectedKobo: number }[];
  payout: SettlementPayout | null;
};

export type SettlementsData = {
  month: string;
  monthLabel: string;
  agentFeeRate: number;
  totals: {
    collectedKobo: number;
    feeKobo: number;
    netKobo: number;
    paidKobo: number;
    pendingKobo: number;
    carryoverKobo: number;
  };
  landlords: LandlordSettlement[];
};

export type TenantLease = {
  tenant: { id: string; name: string; initials: string; phone: string; email: string | null };
  lease: {
    id: string;
    startDate: string;
    endDate: string;
    rentKobo: number;
    frequency: string;
    installments: number;
    virtualAccountNumber: string;
    virtualBank: string;
  } | null;
  unit: { id: string; label: string; rentKobo: number } | null;
  property: { id: string; name: string; address: string; city: string; state: string } | null;
  manager: { name: string; phone: string | null; email: string | null; workspaceName: string | null } | null;
  tenancy: {
    since: string;
    monthsActive: number;
    leaseCount: number;
    progressPct: number | null;
    daysLeft: number | null;
  };
  currentCharge:
    | {
        id: string;
        dueDate: string;
        amountKobo: number;
        paidKobo: number;
        balanceKobo: number;
        status: string;
        label: string;
      }
    | null;
  ledger: {
    id: string;
    dueDate: string;
    amountKobo: number;
    paidKobo: number;
    balanceKobo: number;
    status: string;
    label: string;
  }[];
  receipts: {
    id: string;
    amountKobo: number;
    method: string;
    paidAt: string;
    reference: string;
    propertyName: string | null;
    unitLabel: string | null;
    chargeLabel: string | null;
  }[];
  repairs: { id: string; title: string; status: string; urgency: string; createdAt: string }[];
  pendingPayment: { reference: string; amountKobo: number; createdAt: string } | null;
  history: {
    since: string;
    monthsActive: number;
    lifetimePaidKobo: number;
    paymentCount: number;
    chargedKobo: number;
    settledPct: number;
    onTimePct: number | null;
    biggestPayment: { amountKobo: number; paidAt: string; reference: string } | null;
    monthly: {
      month: string;
      label: string;
      collectedKobo: number;
      chargedKobo: number;
      paymentCount: number;
    }[];
  };
};

export type BillingPayment = {
  plan: string;
  planLabel: string;
  reference: string;
  amountKobo: number;
  status: string;
  channel: string | null;
  periodStart: string | null;
  periodEnd: string | null;
  paidAt: string | null;
  createdAt: string;
};

export type BillingSummary = {
  workspaceName: string | null;
  paystack: boolean;
  activePlan: string;
  activePlanKey: string;
  periodStart: string | null;
  periodEnd: string | null;
  periodDays: number;
  prices: { growth: number; portfolio: number };
  payments: BillingPayment[];
};
