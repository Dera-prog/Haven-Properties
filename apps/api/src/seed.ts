import "./env.js";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.js";
import {
  activity,
  announcements,
  charges,
  landlordPayouts,
  leases,
  maintenanceMessages,
  maintenanceRequests,
  payments,
  properties,
  tenants,
  units,
  userSettings,
  users,
  workspaces,
} from "./db/schema.js";
import { hashPassword } from "./lib/auth.js";
import { AGENT_FEE_RATE, monthLabel, receiptReference } from "./lib/money.js";

const DEMO_PASSWORD = "haven2026";

type UnitSeed = {
  label: string;
  rentKobo: number;
  tenant?: string;
  phone?: string;
  email?: string;
  vacant?: boolean;
  dueDay?: number;
  bedrooms?: number;
};

const portfolio: {
  name: string;
  address: string;
  city: string;
  state: string;
  tone: string;
  landlordName: string;
  landlordPhone: string;
  listingStatus?: "rented" | "sold";
  partyName?: string;
  agentFeeKobo?: number;
  dealAmountKobo?: number;
  closedDaysAgo?: number;
  units: UnitSeed[];
}[] = [
  {
    name: "Sunrise Court",
    address: "12 Bodija Road",
    city: "Ibadan",
    state: "Oyo",
    tone: "forest",
    landlordName: "Chief Adebayo Okonkwo",
    landlordPhone: "0803 111 2233",
    units: [
      { label: "Flat 1A", rentKobo: 13_000_000, vacant: true },
      { label: "Flat 1B", rentKobo: 15_000_000, tenant: "Emeka Obi", phone: "0803 441 0921", email: "emeka.obi@haven.ng", dueDay: 5 },
      { label: "Flat 2A", rentKobo: 17_000_000, tenant: "Funke Adebayo", phone: "0806 220 7714", email: "funke.adebayo@haven.ng", dueDay: 10 },
      { label: "Flat 2B", rentKobo: 15_000_000, tenant: "Chisom Eze", phone: "0812 556 3310", email: "chisom.eze@haven.ng", dueDay: 15 },
      { label: "Flat 3A", rentKobo: 16_000_000, tenant: "Kelechi Nnamdi", phone: "0701 889 2244", email: "kelechi.nnamdi@haven.ng", dueDay: 20 },
      { label: "Flat 3B", rentKobo: 15_000_000, tenant: "Bola Ajayi", phone: "0809 117 6650", email: "bola.ajayi@haven.ng", dueDay: 25 },
      { label: "Flat 4A", rentKobo: 17_000_000, tenant: "Yemi Alade", phone: "0814 332 9081", email: "yemi.alade@haven.ng", dueDay: 28 },
      { label: "Flat 4B", rentKobo: 15_000_000, tenant: "Amaka Okafor", phone: "0805 902 4471", email: "amaka@haven.ng", dueDay: 15 },
    ],
  },
  {
    name: "Palm View Estate",
    address: "7 Admiralty Way, Lekki Phase 1",
    city: "Lagos",
    state: "Lagos",
    tone: "navy",
    landlordName: "Mrs. Ngozi Eze",
    landlordPhone: "0805 444 7788",
    listingStatus: "rented",
    partyName: "Bola Adewale",
    agentFeeKobo: 15_000_000,
    dealAmountKobo: 180_000_000,
    closedDaysAgo: 43,
    units: [
      { label: "Flat 1A", rentKobo: 16_000_000, tenant: "Grace Uche", phone: "0811 450 2231", email: "grace.uche@haven.ng", dueDay: 5 },
      { label: "Flat 1B", rentKobo: 16_000_000, tenant: "Segun Adeleke", phone: "0803 778 1120", email: "segun.adeleke@haven.ng", dueDay: 8 },
      { label: "Flat 2A", rentKobo: 20_000_000, tenant: "Tunde Balogun", phone: "0807 665 0091", email: "tunde.balogun@haven.ng", dueDay: 10 },
      { label: "Flat 2B", rentKobo: 14_000_000, tenant: "Halima Sani", phone: "0708 220 3345", email: "halima.sani@haven.ng", dueDay: 12 },
      { label: "Flat 3A", rentKobo: 16_000_000, tenant: "Peter Okonkwo", phone: "0815 998 7761", email: "peter.okonkwo@haven.ng", dueDay: 18 },
      { label: "Flat 3B", rentKobo: 14_000_000, tenant: "Ada Nwankwo", phone: "0810 445 6690", email: "ada.nwankwo@haven.ng", dueDay: 22 },
    ],
  },
  {
    name: "Ocean Crest",
    address: "4 Gwarinpa Avenue",
    city: "Abuja",
    state: "FCT",
    tone: "amber",
    landlordName: "Mr. Ifeanyi Nwosu",
    landlordPhone: "0806 222 3344",
    listingStatus: "sold",
    partyName: "Chiamaka Obi",
    agentFeeKobo: 45_000_000,
    dealAmountKobo: 4_500_000_000,
    closedDaysAgo: 26,
    units: [
      { label: "Flat 3A", rentKobo: 24_000_000, tenant: "Ifeoma Nwosu", phone: "0802 334 5510", email: "ifeoma.nwosu@haven.ng", dueDay: 6 },
      { label: "Flat 3B", rentKobo: 24_000_000, tenant: "Ibrahim Sule", phone: "0806 771 2233", email: "ibrahim.sule@haven.ng", dueDay: 14 },
      { label: "Flat 4A", rentKobo: 24_000_000, tenant: "Zainab Bello", phone: "0813 229 4478", email: "zainab.bello@haven.ng", dueDay: 19 },
      { label: "Flat 4B", rentKobo: 24_000_000, vacant: true },
    ],
  },
  {
    name: "Silverline Apartments",
    address: "14 Adeola Odeku Street, Victoria Island",
    city: "Lagos",
    state: "Lagos",
    tone: "navy",
    landlordName: "Mrs. Folake Ajayi",
    landlordPhone: "0802 556 7788",
    units: [
      { label: "Apartment 1", rentKobo: 22_000_000, tenant: "Tolu Adewumi", phone: "0816 221 4400", email: "tolu.adewumi@haven.ng", dueDay: 7, bedrooms: 2 },
      { label: "Apartment 2", rentKobo: 25_000_000, tenant: "Nnamdi Obi", phone: "0809 330 5521", email: "nnamdi.obi@haven.ng", dueDay: 11, bedrooms: 2 },
      { label: "Apartment 3", rentKobo: 20_000_000, tenant: "Sade Williams", phone: "0705 771 2200", email: "sade.williams@haven.ng", dueDay: 16, bedrooms: 1 },
      { label: "Apartment 4", rentKobo: 24_000_000, tenant: "Gbenga Ojo", phone: "0813 448 7722", email: "gbenga.ojo@haven.ng", dueDay: 23, bedrooms: 3 },
    ],
  },
  {
    name: "Emerald Court",
    address: "21 Aba Road, GRA Phase 3",
    city: "Port Harcourt",
    state: "Rivers",
    tone: "forest",
    landlordName: "Chief Emeka Nwosu",
    landlordPhone: "0803 778 2233",
    units: [
      { label: "Apartment 1", rentKobo: 18_000_000, tenant: "Blessing Ekanem", phone: "0803 445 9911", email: "blessing.ekanem@haven.ng", dueDay: 8, bedrooms: 1 },
      { label: "Apartment 2", rentKobo: 21_000_000, tenant: "Uche Nwachukwu", phone: "0806 881 3322", email: "uche.nwachukwu@haven.ng", dueDay: 12, bedrooms: 2 },
      { label: "Apartment 3", rentKobo: 19_000_000, tenant: "Fatima Bello", phone: "0812 700 4433", email: "fatima.bello@haven.ng", dueDay: 18, bedrooms: 2 },
    ],
  },
  {
    name: "Cedar Gardens",
    address: "9 Ahmadu Bello Way",
    city: "Kaduna",
    state: "Kaduna",
    tone: "amber",
    landlordName: "Alhaji Musa Danjuma",
    landlordPhone: "0806 334 5566",
    units: [
      { label: "Apartment 1", rentKobo: 15_000_000, tenant: "Daniel Joshua", phone: "0708 112 9933", email: "daniel.joshua@haven.ng", dueDay: 5, bedrooms: 1 },
      { label: "Apartment 2", rentKobo: 16_000_000, tenant: "Peace Okafor", phone: "0814 556 7712", email: "peace.okafor@haven.ng", dueDay: 9, bedrooms: 2 },
      { label: "Apartment 3", rentKobo: 14_000_000, tenant: "Abdulrahman Bello", phone: "0805 330 2288", email: "abdulrahman.bello@haven.ng", dueDay: 14, bedrooms: 2 },
      { label: "Apartment 4", rentKobo: 17_000_000, tenant: "Chioma Nnaji", phone: "0811 990 3344", email: "chioma.nnaji@haven.ng", dueDay: 21, bedrooms: 3 },
    ],
  },
  {
    name: "Golden Court",
    address: "3 Zik Avenue, Uwani",
    city: "Enugu",
    state: "Enugu",
    tone: "forest",
    landlordName: "Barr. Chinedu Eze",
    landlordPhone: "0807 665 4433",
    units: [
      { label: "Apartment 1", rentKobo: 13_000_000, tenant: "Rita Onuoha", phone: "0803 776 1122", email: "rita.onuoha@haven.ng", dueDay: 10, bedrooms: 1 },
      { label: "Apartment 2", rentKobo: 15_000_000, tenant: "Samuel Adeyemi", phone: "0706 445 9900", email: "samuel.adeyemi@haven.ng", dueDay: 17, bedrooms: 2 },
      { label: "Apartment 3", rentKobo: 14_000_000, vacant: true, bedrooms: 2 },
    ],
  },
];

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);

function isoPlusDays(iso: string, days: number): string {
  const d = new Date(iso + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

async function main() {
  const existing = await db.select().from(workspaces).where(eq(workspaces.name, "Haven"));
  for (const workspace of existing) {
    await db.delete(workspaces).where(eq(workspaces.id, workspace.id));
  }

  const [workspace] = await db.insert(workspaces).values({ name: "Haven" }).returning();
  const passwordHash = hashPassword(DEMO_PASSWORD);

  const staff = await db
    .insert(users)
    .values([
      {
        workspaceId: workspace.id,
        name: "Ngozi Okafor",
        email: "ngozi@haven.ng",
        phone: "0803 123 4567",
        passwordHash,
        role: "owner",
        avatarTone: "amber",
      },
      {
        workspaceId: workspace.id,
        name: "Loretta Ogbodo",
        email: "loretta@haven.ng",
        phone: "0805 555 1200",
        passwordHash,
        role: "agent",
        avatarTone: "navy",
      },
      {
        workspaceId: workspace.id,
        name: "Musa Ibrahim",
        email: "musa@haven.ng",
        phone: "0807 909 2211",
        passwordHash,
        role: "caretaker",
        avatarTone: "forest",
      },
    ])
    .returning();
  const owner = staff.find((u) => u.role === "owner")!;
  const keeper = staff.find((u) => u.role === "caretaker")!;

  await db.insert(userSettings).values(staff.map((u) => ({ userId: u.id })));

  const nowUtc = new Date();
  const currentMonthKey = `${nowUtc.getUTCFullYear()}-${String(nowUtc.getUTCMonth() + 1).padStart(2, "0")}`;
  const previousMonth = new Date(Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth() - 1, 1));
  const previousMonthKey = `${previousMonth.getUTCFullYear()}-${String(previousMonth.getUTCMonth() + 1).padStart(2, "0")}`;
  // Last month still unpaid for these tenants (shown as arrears) and one tenant with rent due soon.
  const arrearsEmails = new Set(["amaka@haven.ng", "tunde.balogun@haven.ng", "ifeoma.nwosu@haven.ng"]);
  const dueSoonEmail = "chisom.eze@haven.ng";

  let accountSeed = 3021450000;
  let leaseCount = 0;
  const dealActivity: (typeof activity.$inferInsert)[] = [];

  for (const spec of portfolio) {
    const [property] = await db
      .insert(properties)
      .values({
        workspaceId: workspace.id,
        name: spec.name,
        address: spec.address,
        city: spec.city,
        state: spec.state,
        tone: spec.tone,
        landlordName: spec.landlordName,
        landlordPhone: spec.landlordPhone,
        listingStatus: spec.listingStatus ?? "available",
        partyName: spec.partyName ?? null,
        agentFeeKobo: spec.agentFeeKobo ?? 0,
        dealAmountKobo: spec.dealAmountKobo ?? 0,
        closedAt: spec.closedDaysAgo ? new Date(`${isoPlusDays(new Date().toISOString().slice(0, 10), -spec.closedDaysAgo)}T00:00:00Z`) : null,
      })
      .returning();

    // A closed listing must also file a deal activity — that is what the agent's
    // commission summary reads, so a sale without it shows ₦0 on the dashboard.
    if (property.listingStatus !== "available" && property.closedAt) {
      dealActivity.push({
        workspaceId: workspace.id,
        type: "sale",
        title: property.listingStatus === "sold" ? "Property sold" : "Property rented out",
        subtitle: `${property.name} · ${property.partyName} · fee ₦${(
          Number(property.agentFeeKobo) / 100
        ).toLocaleString("en-NG")}`,
        meta: {
          kind: "deal",
          listingStatus: property.listingStatus,
          propertyId: property.id,
          propertyName: property.name,
          city: property.city,
          state: property.state,
          partyName: property.partyName,
          amountKobo: Number(property.dealAmountKobo),
          feeKobo: Number(property.agentFeeKobo),
        },
        createdAt: property.closedAt,
      });
    }

    for (const seed of spec.units) {
      const [unit] = await db
        .insert(units)
        .values({
          propertyId: property.id,
          label: seed.label,
          rentKobo: seed.rentKobo,
          frequency: "monthly",
          status: seed.vacant ? "vacant" : "occupied",
          bedrooms:
            seed.bedrooms ??
            (seed.label.startsWith("Flat 4") ? 3 : seed.label.startsWith("Flat 3") ? 2 : 1),
        })
        .returning();

      if (!seed.tenant || !seed.email) continue;

      accountSeed += 7;
      const [tenantUser] = await db
        .insert(users)
        .values({
          workspaceId: workspace.id,
          name: seed.tenant,
          email: seed.email,
          phone: seed.phone,
          passwordHash,
          role: "tenant",
          avatarTone: ["navy", "forest", "amber"][leaseCount % 3],
        })
        .returning();
      await db.insert(userSettings).values({ userId: tenantUser.id });

      const [tenant] = await db
        .insert(tenants)
        .values({
          workspaceId: workspace.id,
          userId: tenantUser.id,
          name: seed.tenant,
          phone: seed.phone ?? "0800 000 0000",
          email: seed.email,
        })
        .returning();

      const [lease] = await db
        .insert(leases)
        .values({
          unitId: unit.id,
          tenantId: tenant.id,
          startDate: "2026-01-01",
          endDate: "2026-12-31",
          rentKobo: seed.rentKobo,
          frequency: "monthly",
          installments: 1,
          virtualAccountNumber: String(accountSeed),
          virtualBank: "Wema Bank",
          status: "active",
        })
        .returning();
      leaseCount += 1;

      // One charge per month from February through the current month, paid unless it is
      // the tenant's arrears month or the current month's rent has not been collected yet.
      const leaseStartMonth = new Date(Date.UTC(2026, 1, 1));
      const leaseEndMonth = new Date(Date.UTC(2026, 11, 1));
      const currentMonth = new Date(Date.UTC(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), 1));
      const lastMonth = currentMonth < leaseEndMonth ? currentMonth : leaseEndMonth;
      let monthIndex = 0;

      for (
        let cursor = new Date(leaseStartMonth);
        cursor <= lastMonth;
        cursor.setUTCMonth(cursor.getUTCMonth() + 1)
      ) {
        const year = cursor.getUTCFullYear();
        const month = cursor.getUTCMonth();
        const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
        const lastDay = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
        const day = Math.min(seed.dueDay ?? 15, lastDay);
        const dueDate = `${monthKey}-${String(day).padStart(2, "0")}`;

        const isCurrentMonth = monthKey === currentMonthKey;
        const isArrears = monthKey === previousMonthKey && arrearsEmails.has(seed.email ?? "");
        const paid = isCurrentMonth
          ? leaseCount % 3 === 0 && seed.email !== dueSoonEmail && !arrearsEmails.has(seed.email ?? "")
          : !isArrears;

        const [charge] = await db
          .insert(charges)
          .values({
            leaseId: lease.id,
            dueDate,
            amountKobo: seed.rentKobo,
            label: `${monthLabel(dueDate)} rent`,
          })
          .returning();

        if (paid) {
          // A few payments land late so the collection trend has natural variation.
          const lateDays = (leaseCount + monthIndex) % 7 === 0 ? (monthIndex % 4) + 1 : 0;
          const paidAt = new Date(new Date(`${dueDate}T09:15:00Z`).getTime() + lateDays * 86_400_000);
          await db.insert(payments).values({
            chargeId: charge.id,
            leaseId: lease.id,
            amountKobo: seed.rentKobo,
            method: leaseCount % 4 === 0 ? "cash" : "transfer",
            paidAt,
            reference: receiptReference(),
            recordedBy: owner.id,
          });
        }
        monthIndex += 1;
      }
    }
  }

  // Every month before the current one is settled with landlords, except Mrs. Folake
  // Ajayi's most recent month, so the demo shows a real carry-over balance.
  const settlementPayments = await db
    .select({
      amountKobo: payments.amountKobo,
      paidAt: payments.paidAt,
      landlordName: properties.landlordName,
    })
    .from(payments)
    .innerJoin(leases, eq(payments.leaseId, leases.id))
    .innerJoin(units, eq(leases.unitId, units.id))
    .innerJoin(properties, eq(units.propertyId, properties.id));

  const settled = new Map<string, { landlordName: string; month: string; collectedKobo: number }>();
  for (const row of settlementPayments) {
    const month = new Date(row.paidAt).toISOString().slice(0, 7);
    if (month >= currentMonthKey) continue;
    const landlordName = row.landlordName?.trim() || "Unassigned landlord";
    const landlordKey = landlordName.replace(/\s+/g, " ").toLowerCase();
    if (landlordKey === "mrs. folake ajayi" && month === previousMonthKey) continue;
    const key = `${landlordKey}::${month}`;
    const bucket = settled.get(key);
    if (bucket) {
      bucket.collectedKobo += Number(row.amountKobo);
    } else {
      settled.set(key, { landlordName, month, collectedKobo: Number(row.amountKobo) });
    }
  }

  const payoutRows = [...settled.entries()].map(([key, bucket], index) => {
    const fee = Math.round(bucket.collectedKobo * AGENT_FEE_RATE);
    const [year, monthNumber] = bucket.month.split("-").map(Number);
    return {
      workspaceId: workspace.id,
      landlordKey: key.slice(0, key.indexOf("::")),
      landlordName: bucket.landlordName,
      month: bucket.month,
      amountKobo: bucket.collectedKobo - fee,
      method: "transfer",
      reference: `HVN-PAYOUT-${bucket.month}-${String(index + 1).padStart(3, "0")}`,
      recordedBy: owner.id,
      paidAt: new Date(Date.UTC(year, monthNumber, 5)),
    };
  });
  if (payoutRows.length > 0) await db.insert(landlordPayouts).values(payoutRows);

  const unitLookup = async (propertyName: string, label: string) => {
    const rows = await db
      .select({ id: units.id, label: units.label })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(eq(properties.name, propertyName));
    return rows.find((u) => u.label === label)?.id ?? null;
  };

  const authorId = async (from: string) => {
    if (from === "caretaker") return keeper.id;
    if (from === "owner") return owner.id;
    const [row] = await db.select({ id: users.id }).from(users).where(eq(users.email, from)).limit(1);
    return row?.id ?? null;
  };

  const complaints: {
    property: string;
    unit: string;
    email: string;
    title: string;
    category: "plumbing" | "electrical" | "security" | "other";
    description: string;
    urgency: "normal" | "urgent";
    status: "new" | "assigned" | "in_progress" | "resolved";
    minutesAgo: number;
    resolvedMinutesAgo?: number;
    assignee?: "caretaker";
    messages?: { from: string; body: string; minutesAgo: number }[];
  }[] = [
    {
      property: "Sunrise Court",
      unit: "Flat 4B",
      email: "amaka@haven.ng",
      title: "Leaking kitchen tap",
      category: "plumbing",
      description:
        "The kitchen tap has been dripping for three days. Water is pooling inside the cabinet and the wood is starting to swell.",
      urgency: "urgent",
      status: "new",
      minutesAgo: 18,
      messages: [
        {
          from: "amaka@haven.ng",
          body: "The tap is leaking badly now. There is water under the sink and I have put a bucket there.",
          minutesAgo: 14,
        },
      ],
    },
    {
      property: "Ocean Crest",
      unit: "Flat 3A",
      email: "ifeoma.nwosu@haven.ng",
      title: "Bedroom light fault",
      category: "electrical",
      description: "The main bedroom light stopped working yesterday evening. The socket by the wardrobe also sparks.",
      urgency: "normal",
      status: "in_progress",
      minutesAgo: 60 * 26,
      assignee: "caretaker",
      messages: [
        {
          from: "ifeoma.nwosu@haven.ng",
          body: "The bedroom light stopped working yesterday. I changed the bulb but it still does not come on.",
          minutesAgo: 60 * 25,
        },
        {
          from: "caretaker",
          body: "I will come tomorrow morning with a replacement socket and test the wiring.",
          minutesAgo: 60 * 21,
        },
      ],
    },
    {
      property: "Palm View Estate",
      unit: "Flat 2A",
      email: "tunde.balogun@haven.ng",
      title: "Main gate lock",
      category: "security",
      description: "The estate gate padlock is jammed. Residents are leaving the gate open at night.",
      urgency: "normal",
      status: "resolved",
      minutesAgo: 60 * 52,
      resolvedMinutesAgo: 60 * 20,
      assignee: "caretaker",
      messages: [
        {
          from: "tunde.balogun@haven.ng",
          body: "The padlock will not turn. We need a new one before dark.",
          minutesAgo: 60 * 50,
        },
        {
          from: "caretaker",
          body: "Fitted a new padlock and tested it with two keys. Gate closes properly now.",
          minutesAgo: 60 * 22,
        },
      ],
    },
    {
      property: "Silverline Apartments",
      unit: "Apartment 2",
      email: "nnamdi.obi@haven.ng",
      title: "Water heater not working",
      category: "electrical",
      description:
        "The bathroom water heater trips the switch every time it is turned on. We have been bathing with cold water since Monday.",
      urgency: "urgent",
      status: "new",
      minutesAgo: 60 * 5,
      messages: [
        {
          from: "nnamdi.obi@haven.ng",
          body: "It tripped again this morning and the whole bathroom socket went off. Please send someone today.",
          minutesAgo: 60 * 4,
        },
      ],
    },
    {
      property: "Silverline Apartments",
      unit: "Apartment 3",
      email: "sade.williams@haven.ng",
      title: "Kitchen cabinet door hanging",
      category: "other",
      description:
        "The top kitchen cabinet door came off its hinge and is hanging by one screw. It is risky with a toddler in the house.",
      urgency: "normal",
      status: "assigned",
      minutesAgo: 60 * 26,
      assignee: "caretaker",
      messages: [
        {
          from: "caretaker",
          body: "I have the hinge and will fix it before the weekend.",
          minutesAgo: 60 * 20,
        },
      ],
    },
    {
      property: "Emerald Court",
      unit: "Apartment 1",
      email: "blessing.ekanem@haven.ng",
      title: "Bedroom window leaking in the rain",
      category: "other",
      description:
        "Rain water comes through the top corner of the bedroom window and soaks the curtain. It started after last week's storm.",
      urgency: "normal",
      status: "in_progress",
      minutesAgo: 60 * 30,
      assignee: "caretaker",
      messages: [
        {
          from: "blessing.ekanem@haven.ng",
          body: "It rained again last night and the floor was wet this morning.",
          minutesAgo: 60 * 29,
        },
        {
          from: "caretaker",
          body: "I have sealed the outside frame and will check it after the next rain.",
          minutesAgo: 60 * 22,
        },
      ],
    },
    {
      property: "Cedar Gardens",
      unit: "Apartment 2",
      email: "peace.okafor@haven.ng",
      title: "Bathroom drain blocked",
      category: "plumbing",
      description: "The bathroom drain is backing up. Water stands in the shower for hours after every bath.",
      urgency: "urgent",
      status: "assigned",
      minutesAgo: 60 * 9,
      assignee: "caretaker",
      messages: [
        {
          from: "peace.okafor@haven.ng",
          body: "It is smelling now and the water is not going at all.",
          minutesAgo: 60 * 8,
        },
      ],
    },
    {
      property: "Cedar Gardens",
      unit: "Apartment 4",
      email: "chioma.nnaji@haven.ng",
      title: "Generator too loud at night",
      category: "other",
      description:
        "The shared generator runs directly under my bedroom window and the noise keeps the children awake past midnight.",
      urgency: "normal",
      status: "new",
      minutesAgo: 60 * 7,
    },
    {
      property: "Golden Court",
      unit: "Apartment 1",
      email: "rita.onuoha@haven.ng",
      title: "Main door lock faulty",
      category: "security",
      description:
        "The front door lock only turns when the key is jiggled for a long time. I am worried someone will get locked out at night.",
      urgency: "urgent",
      status: "new",
      minutesAgo: 60 * 3,
    },
  ];

  for (const item of complaints) {
    const [repair] = await db
      .insert(maintenanceRequests)
      .values({
        workspaceId: workspace.id,
        unitId: await unitLookup(item.property, item.unit),
        title: item.title,
        category: item.category,
        description: item.description,
        urgency: item.urgency,
        status: item.status,
        reportedBy: await authorId(item.email),
        assigneeId: item.assignee ? keeper.id : null,
        createdAt: minutesAgo(item.minutesAgo),
        resolvedAt: item.resolvedMinutesAgo ? minutesAgo(item.resolvedMinutesAgo) : null,
      })
      .returning();

    if (item.messages?.length) {
      const rows: (typeof maintenanceMessages.$inferInsert)[] = [];
      for (const message of item.messages) {
        rows.push({
          requestId: repair.id,
          authorId: await authorId(message.from),
          body: message.body,
          createdAt: minutesAgo(message.minutesAgo),
        });
      }
      await db.insert(maintenanceMessages).values(rows);
    }
  }

  await db.insert(activity).values([
    ...dealActivity,
    {
      workspaceId: workspace.id,
      type: "payment",
      title: "Payment received",
      subtitle: "₦170,000 from Funke Adebayo · Sunrise Court",
      createdAt: minutesAgo(20),
    },
    {
      workspaceId: workspace.id,
      type: "repair",
      title: "New repair request",
      subtitle: "Leaking kitchen tap · Sunrise Court",
      createdAt: minutesAgo(18),
    },
    {
      workspaceId: workspace.id,
      type: "reminder",
      title: "Reminder delivered",
      subtitle: "Sent to Tunde Balogun · Palm View Estate",
      createdAt: minutesAgo(60 * 3),
    },
    {
      workspaceId: workspace.id,
      type: "tenant",
      title: "New tenant added",
      subtitle: "Chisom Eze joined Flat 2B · Sunrise Court",
      createdAt: minutesAgo(60 * 26),
    },
  ]);

  await db.insert(announcements).values([
    {
      workspaceId: workspace.id,
      title: "Water borehole maintenance",
      body: "The borehole pump will be serviced on Saturday between 9am and 1pm. Tanker water will be available at the gate if the supply stops.",
      authorId: owner.id,
      createdAt: minutesAgo(60 * 30),
    },
    {
      workspaceId: workspace.id,
      title: "Rent receipts are now online",
      body: "Every confirmed payment gets a Haven receipt with a verification link. Open Payments to view or share any receipt.",
      authorId: owner.id,
      createdAt: minutesAgo(60 * 24 * 3),
    },
  ]);

  const counts = await db.select().from(leases);
  console.log(`Seeded ${counts.length} leases across ${portfolio.length} properties.`);
  console.log("Demo logins (password: haven2026): ngozi@haven.ng, loretta@haven.ng, amaka@haven.ng, musa@haven.ng");
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
