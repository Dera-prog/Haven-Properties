import "./env.js";
import { eq } from "drizzle-orm";
import { db, pool } from "./db/index.js";
import {
  activity,
  announcements,
  charges,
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
import { monthLabel, receiptReference } from "./lib/money.js";

const DEMO_PASSWORD = "haven2026";

type UnitSeed = {
  label: string;
  rentKobo: number;
  tenant?: string;
  phone?: string;
  email?: string;
  vacant?: boolean;
  dueDay?: number;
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
];

const minutesAgo = (n: number) => new Date(Date.now() - n * 60_000);

function dueDateThisMonth(offset: number, day: number): string {
  const now = new Date();
  const target = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return target.toISOString().slice(0, 10);
}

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
        name: "Tunde Adeyemi",
        email: "tunde@haven.ng",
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

  const specialDueDates = new Map<string, { dueDate: string; paid: boolean }>([
    ["amaka@haven.ng", { dueDate: isoPlusDays(new Date().toISOString().slice(0, 10), -12), paid: false }],
    ["tunde.balogun@haven.ng", { dueDate: isoPlusDays(new Date().toISOString().slice(0, 10), -5), paid: false }],
    ["ifeoma.nwosu@haven.ng", { dueDate: isoPlusDays(new Date().toISOString().slice(0, 10), -2), paid: false }],
    ["chisom.eze@haven.ng", { dueDate: isoPlusDays(new Date().toISOString().slice(0, 10), 4), paid: false }],
  ]);

  let accountSeed = 3021450000;
  let leaseCount = 0;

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

    for (const seed of spec.units) {
      const [unit] = await db
        .insert(units)
        .values({
          propertyId: property.id,
          label: seed.label,
          rentKobo: seed.rentKobo,
          frequency: "monthly",
          status: seed.vacant ? "vacant" : "occupied",
          bedrooms: seed.label.startsWith("Flat 4") ? 3 : seed.label.startsWith("Flat 3") ? 2 : 1,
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

      const special = specialDueDates.get(seed.email);
      const chargeRows: { id: string; dueDate: string; paid: boolean }[] = [];

      for (const offset of [-2, -1, 0, 1]) {
        let dueDate =
          offset === 0 && special
            ? special.dueDate
            : dueDateThisMonth(offset, seed.dueDay ?? 15);
        if (offset === 0 && special && !special.paid) {
          dueDate = special.dueDate;
        }
        const [charge] = await db
          .insert(charges)
          .values({
            leaseId: lease.id,
            dueDate,
            amountKobo: seed.rentKobo,
            label: `${monthLabel(dueDate)} rent`,
          })
          .returning();
        chargeRows.push({
          id: charge.id,
          dueDate,
          paid: offset < 0 || (offset === 0 && !special),
        });
      }

      for (const charge of chargeRows) {
        if (!charge.paid) continue;
        const paidAt = new Date(Math.min(new Date(charge.dueDate + "T09:15:00Z").getTime(), Date.now() - 3_600_000));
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
    }
  }

  const findUser = async (email: string) => {
    const [row] = await db.select().from(users).where(eq(users.email, email)).limit(1);
    return row;
  };
  const amaka = await findUser("amaka@haven.ng");
  const ifeoma = await findUser("ifeoma.nwosu@haven.ng");
  const tundeTenant = await findUser("tunde.balogun@haven.ng");

  const unitLookup = async (propertyName: string, label: string) => {
    const rows = await db
      .select({ id: units.id, label: units.label })
      .from(units)
      .innerJoin(properties, eq(units.propertyId, properties.id))
      .where(eq(properties.name, propertyName));
    return rows.find((u) => u.label === label)?.id ?? null;
  };

  const tapUnit = await unitLookup("Sunrise Court", "Flat 4B");
  const lightUnit = await unitLookup("Ocean Crest", "Flat 3A");
  const gateUnit = await unitLookup("Palm View Estate", "Flat 2A");

  const [tapRepair] = await db
    .insert(maintenanceRequests)
    .values({
      workspaceId: workspace.id,
      unitId: tapUnit,
      title: "Leaking kitchen tap",
      category: "plumbing",
      description:
        "The kitchen tap has been dripping for three days. Water is pooling inside the cabinet and the wood is starting to swell.",
      urgency: "urgent",
      status: "new",
      reportedBy: amaka?.id ?? null,
      createdAt: minutesAgo(18),
    })
    .returning();

  const [lightRepair] = await db
    .insert(maintenanceRequests)
    .values({
      workspaceId: workspace.id,
      unitId: lightUnit,
      title: "Bedroom light fault",
      category: "electrical",
      description: "The main bedroom light stopped working yesterday evening. The socket by the wardrobe also sparks.",
      urgency: "normal",
      status: "in_progress",
      reportedBy: ifeoma?.id ?? null,
      assigneeId: keeper.id,
      createdAt: minutesAgo(60 * 26),
    })
    .returning();

  const [gateRepair] = await db
    .insert(maintenanceRequests)
    .values({
      workspaceId: workspace.id,
      unitId: gateUnit,
      title: "Main gate lock",
      category: "security",
      description: "The estate gate padlock is jammed. Residents are leaving the gate open at night.",
      urgency: "normal",
      status: "resolved",
      reportedBy: tundeTenant?.id ?? null,
      assigneeId: keeper.id,
      createdAt: minutesAgo(60 * 52),
      resolvedAt: minutesAgo(60 * 20),
    })
    .returning();

  await db.insert(maintenanceMessages).values([
    {
      requestId: tapRepair.id,
      authorId: amaka?.id ?? null,
      body: "The tap is leaking badly now. There is water under the sink and I have put a bucket there.",
      createdAt: minutesAgo(14),
    },
    {
      requestId: lightRepair.id,
      authorId: ifeoma?.id ?? null,
      body: "The bedroom light stopped working yesterday. I changed the bulb but it still does not come on.",
      createdAt: minutesAgo(60 * 25),
    },
    {
      requestId: lightRepair.id,
      authorId: keeper.id,
      body: "I will come tomorrow morning with a replacement socket and test the wiring.",
      createdAt: minutesAgo(60 * 21),
    },
    {
      requestId: gateRepair.id,
      authorId: tundeTenant?.id ?? null,
      body: "The padlock will not turn. We need a new one before dark.",
      createdAt: minutesAgo(60 * 50),
    },
    {
      requestId: gateRepair.id,
      authorId: keeper.id,
      body: "Fitted a new padlock and tested it with two keys. Gate closes properly now.",
      createdAt: minutesAgo(60 * 22),
    },
  ]);

  await db.insert(activity).values([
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
  console.log("Demo logins (password: haven2026): ngozi@haven.ng, tunde@haven.ng, amaka@haven.ng, musa@haven.ng");
  await pool.end();
}

main().catch(async (error) => {
  console.error(error);
  await pool.end();
  process.exit(1);
});
