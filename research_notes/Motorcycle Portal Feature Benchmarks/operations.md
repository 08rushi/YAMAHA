# Workshop and dealership operations

Research checked publicly visible product pages and documentation on 6 December 2026. No forms were submitted. Provider documentation describes supported features, while dealership and OEM pages show visible customer journeys.

## How should workshop booking and ownership improve?

### Takeaway

Move from static availability to an advisor-confirmed booking with a customer-visible timeline. Let the workshop configure limits before offering automatic confirmation.

### Cited Findings

- Royal Enfield India’s visible booking interface includes a service cost calculator, an OTP entry step, registered motorcycle selection or registration/chassis entry, scheduled maintenance versus running repair, service mode, date, and callback fallback. Modes shown include self-drop, pickup and drop, and service on wheels. The logged-in completion and slot inventory were outside the public page check. [Royal Enfield India service booking](https://www.royalenfield.com/in/en/app/service-booking/)
- Royal Enfield’s app FAQ documents service history and cancel/reschedule options under service tracking. Honda’s own Google Play listing documents MyHonda-India service booking, live tracking and history. The app listing is a description by the publisher. [Royal Enfield app](https://www.royalenfield.com/in/en/re-app/) · [MyHonda-India listing](https://play.google.com/store/apps/details?id=com.hmsi.myhondaindia)
- VFM Honda BigWing Bengaluru publicly solicits a service request with contact details and offers a callback. This is an example of a dealer request and callback journey. Public page content does not support claims about live capacity. [VFM Honda BigWing MyService](https://www.bigwingblr.com/myservice)
- Adjacent automotive example Shopmonkey documents configurable service duration, shop hours, maximum appointments per day and time block, minimum booking notice, future cutoff, and whether vehicle identification is required. North American powersports vendor Lightspeed documents a calendar combining open repair orders, workload, technician availability and duration. [Shopmonkey scheduler documentation](https://support.shopmonkey.io/hc/en-us/articles/38744277883284-CRM-Essentials-Appointment-Scheduler) · [Lightspeed service](https://www.lightspeeddms.com/solutions/service/)

### Inferences

- First record vehicle model, variant where known, service reason, preferred date/time and reference. Distinguish requested and confirmed throughout the UI. Offer an advisor queue with days closed, confirmed capacity, remaining slots and exception handling. Keep walk-ins on the same calendar. Start with owner-set block capacity and leave bay or mechanic assignment optional until staff maintain it reliably. Match date handling to Asia/Kolkata.
- After database verification, have the customer see their own requested, confirmed, checked-in, in-service, awaiting approval or parts, ready and handed-over milestones. Keep internal workshop notes separate and show when ETA was last updated. Add rescheduling or cancellation as a request subject to the already documented pre/post-work policy. A customer garage with verified vehicle ownership can then retain service history, invoices and next-service reminders. Pilot reminders on a confirmed channel and measure opt-outs.
- Preserve the existing customer service-request action. The repository deployment guide lists customer live appointment status and mechanic workflows as pending migration. Approve staging credentials/accounts and reconcile migration history before shipping customer-visible data or auto-confirmation. [Deployment guide](../../docs/DEPLOYMENT.md) · [Staging runtime plan](../../docs/STAGING_RUNTIME_TEST_PLAN.md) · [Backend/cancellation audit](../../docs/BACKEND_ARCHITECTURE_AUDIT_2026-11-05.md)

### Gaps

- The showroom's actual hours by job type, capacity, bay/technician availability, pickup economics and cancellation/reschedule policy implementation were not independently validated. Confirm business rules before promising slots or dispatch.

## Which staff workflows offer the clearest value?

### Takeaway

A lead queue with clear ownership and a workshop queue with clear reasons for delay can build on existing dashboards. A versioned estimate approval flow is the strongest later customer-facing differentiator.

### Cited Findings

- Lightspeed CRM says its system tracks leads, appointments, past interactions and follow-ups in one record and reports lead-source effectiveness and close rates. Harley-Davidson’s enterprise programme page independently documents delivering OEM leads to participating dealers’ existing CRM and offers a response tool with calendar/task management, illustrating centralised staff triage. The Harley programme implies participating dealers and provides no evidence of Yamaha integration. [Lightspeed CRM](https://www.lightspeeddms.com/solutions/crm/) · [Harley-Davidson lead management](https://www.harley-davidsondigital.com/Home/ElmsCrm)
- Lightspeed’s powersports service page documents stage filters such as parts received, job templates with model/labour/parts, images/videos attached to repair lines, and customer update triggers. Its parts guidance describes linking special-order parts to the repair order and giving advisors a parts ETA. [Lightspeed service](https://www.lightspeeddms.com/solutions/service/) · [Lightspeed parts and repair cycle guidance](https://www.lightspeeddms.com/rect-best-practices-part-ii-control-what-you-can-control/)
- Tekmetric’s help centre documents sending estimates and inspection results by email or text, reviewing and approving/declining individual jobs, and keeping approval and signature history. Its inspection documentation also shows technicians can create inspection templates and add visual evidence. [Tekmetric authorisation guide](https://support.tekmetric.com/hc/en-us/articles/4421125978391-Digital-Signature-Authorization-Process) · [Tekmetric digital inspections](https://www.tekmetric.com/feature/digital-vehicle-inspection)

### Inferences

- **First release.** Reuse `sales_leads` and existing staff lead claim/update actions. Add assignment by enquiry type, duplicate hints, first-contact timestamp, due date, overdue filter, contact preference and recorded outcomes. Leave notification as an opt-in confirmation and simple manual callback until provider and delivery handling are set up. Have the owner review median business-hours first response, open overdue count and enquiry-to-test-ride attendance by source. Start with site and walk-in channels the showroom actually operates. [Current lead write](../../app/request/actions.ts) · [Current staff actions](../../app/dashboard/staff/actions.ts)
- **Second release.** Link appointment, work order, customer and vehicle after staging tests. Let the advisor triage, assign, mark waiting for quote/parts, update expected pickup and record actual handover. Use a staff queue showing parts ETA, owner of next action, and age in current state. Track confirmation rate, no-shows and check-in-to-ready time by job type. Walk-ins should use the same task queue.
- **Third release.** Add reusable service checklists, photos captured on existing phones and an itemized quote with parts, labour, taxes and optional work. Authorise each item on an authenticated customer view against the quote version. Require reapproval on changed items or amounts, record actor/time/method, separate customer-facing photos from internal notes and keep files private. Start with photos before video. Observe approval turnaround, additions after approval and parts-related delays. There is no source evidence for specific outcome improvements at this showroom.
- **Parts readiness.** Starters include reserved, on order, received, fitted and returned against a job card, with stock reservation/consumption/return in consistent transactions and duplicate prevention. Begin with staff-maintained local SKU and fitment records and a simple reorder list. OEM stock/recall feeds need confirmed institutional access. Owner BI and supplier automation follow clean invoice/payment/cost source data and tested financial rules. [Operational actions](../../app/dashboard/staff/operational-actions.ts) · [Owner BI specification](../../docs/architecture/OWNER_BUSINESS_INTELLIGENCE_SPEC.md)

### Gaps

- Documentation establishes what each peer describes or exposes. It does not confirm private deployment configuration, real dealer service performance, exact remote approval obligations, supplier integration rights, or competitive uplift.
