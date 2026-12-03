---
name: haven-rent-history
description: Owner track record, tenant portal history and seed all start in February (11 months Feb–Dec 2026); live demo totals and how the agent commission window relates
metadata:
  type: project
---

**Fact (2026-12-03):** Every rent track record starts in **February** of the lease year — owner "Your track record" + `/app/history`, tenant `/portal` history + track-record card, and the seed. The agent commission window (`commission.ts`) was already February and stays so. (The user first asked for January, then reversed to February for owner, agent and tenant.)

Implementation:
- `history.ts`: `monthCount = (year - seasonStartYear) * 12 + (month - 1) + 1`, buckets start at index `1` (February).
- `portal.ts`: tenant `since = max(leaseStart, Feb 1 of lease year)`, `monthsActive` from that date, `monthly` generated from `since` to now (so 11 buckets Feb–Dec 2026).
- `seed.ts`: `leaseStartMonth = 2026-02-01`; one charge per month February→current, arrears = last month unpaid for Amaka/Tunde Balogun/Ifeoma, early payers = `leaseCount % 3 === 0` in the current month.

**Live Haven demo dataset (January rows removed 2026-12-03):** 319 charges (29 leases × 11 months), 296 payments, lifetime **₦52.75M**, avg/month **₦4.80M**, **99%** settled, outstanding **₦590k** (3 unpaid November charges). Monthly charged is a clean ₦5.17M; collected Feb ₦5.00M / Mar ₦5.34M (one late payer), Nov ₦4.58M, Dec ₦1.64M. Rent board: **Paid 9 · Due soon 17 · Overdue 3**. Tenant Emeka: **11 payments since 01 Feb 2026**, 91% on-time, "11 mos".

**Agent commission (fixed 2026-12-03):** The Haven seed marks Palm View (rented, ₦150k fee, 2026-10-17) and Ocean Crest (sold, ₦450k fee, 2026-11-03) closed but originally filed no `activity` deal row, so agent commission read ₦0 / 0 deals while the sidebar listed both. `seed.ts` now inserts a `kind: "deal"` activity per pre-closed property (`createdAt` = `closedAt`), and the live DB was backfilled with those 2 rows. Loretta now shows **₦600K commission · 2 deals (1 sold, 1 rented)**, bars in Oct/Nov — consistent with property history. QA also relabeled the tenant chart "Rent trend" (it is 11 buckets, not "Last 12 months") and stopped the owner track-record card stretching beside the taller portfolio list.

**Why:** The user settled on a February start across landlord, agent and tenant views after trying January.

**How to apply:** Trust `/api/history` arithmetic — sum(monthly collected) = lifetime, avg = lifetime / `monthsActive`, settled% = settled due charges / due charges; it reconciles over 11 buckets. Don't re-add January rows or window-into January. Owner demo login `ngozi@haven.ng`; see [[haven-tenant-onboarding]].
