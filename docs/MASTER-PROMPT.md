> **Changed 2026-12-24 by Dre:** nothing on this site may name, link to or connect with Canvas Training. Skip Part III and Phase 4 below. See `CLAUDE.md` for what replaced them.


# A.S. ATHLETICS
## Digital Flagship Experience, Intelligent Booking Infrastructure & Athletic Performance Ecosystem

### 01 — Role & Mission

Operate as an elite multidisciplinary product development studio consisting of a senior creative director, Awwwards-caliber web designer, motion designer, 3D artist, UX architect, full-stack engineer, database architect, security engineer and conversion strategist.

Your assignment is to conceptualize, design and engineer an entirely new digital flagship experience for **A.S. Athletics**, an independent personal training and athletic performance business operated by Dre.

This is not a conventional personal trainer website.

It must feel like an intersection between a premium athletic performance brand, an immersive digital showroom, a sophisticated fitness technology platform and a frictionless personal training concierge.

The experience should communicate discipline, physical transformation, exclusivity, credibility, precision and measurable athletic development.

The website must simultaneously function as:

- A premium brand destination.
- A client acquisition and conversion funnel.
- An interactive training discovery platform.
- A credit-based appointment booking system.
- A personalized client performance portal.
- An administrative command center for Dre.
- An authorized integration gateway into Canvas Training's existing business infrastructure.

Do not sacrifice functionality for visual spectacle. Equally, do not sacrifice creative ambition for implementation convenience.

---

### 02 — Existing Website & Reference Asset Instructions

The supplied screenshots of the existing A.S. Athletics website are provided strictly as brand and informational reference material.

**THIS IS A COMPLETE OVERHAUL, NOT A REDESIGN THAT PRESERVES THE EXISTING WEBSITE'S STRUCTURE.**

Do not:

- Recreate the existing website layout.
- Retain its visual hierarchy.
- Repurpose its existing photography.
- Reproduce its existing cards, sections or navigation.
- Treat its existing design system as a development foundation.
- Restrict the new experience to its current technical implementation.

Extract and preserve only relevant, verified brand information:

- Official A.S. Athletics logo and monogram.
- Correct brand spelling and identity.
- Dre's verified professional information.
- Existing brand quote, mission statement or signature philosophy.
- Verified training services.
- Relevant business and contact information.

Reconstruct the logo into a clean, scalable SVG or transparent high-resolution asset where feasible, maintaining its original identity and proportions. Do not arbitrarily redesign the logo.

Incorporate the existing brand quote into a cinematic editorial section within the new experience. Preserve its exact wording.

If any brand information is illegible or unavailable, identify it as requiring owner confirmation rather than inventing it.

All other visual assets, photography, environmental compositions, interface components, typography systems and interactions must be newly developed or appropriately licensed.

---

### 03 — Creative Direction & Reference Synthesis

Study the four supplied video references frame by frame.

Analyze their visual hierarchy, scroll choreography, camera movement, lighting, typography, spatial composition, interaction patterns, conversion architecture and use of negative space.

Extract their strongest qualities without producing a direct clone of any reference.

Combine the following design influences:

**Reference 01 — IronPulse**

- Cinematic gym equipment hero compositions.
- Immersive program discovery.
- Interactive weekly scheduling.
- High-converting service presentation.
- Strong social proof architecture.

**Reference 02 — Personal Training Transformation**

- Scroll-driven athletic physique storytelling.
- Progressive visual transformation.
- Large condensed editorial typography.
- Interactive transformation comparisons.
- Structured coaching methodology.

**Reference 03 — Forge**

- Anatomical and muscle-fiber visualization.
- Premium performance telemetry.
- Interactive progress dashboards.
- Contextual coach information drawers.
- Sophisticated data visualization.

**Reference 04 — 3D Equipment Showcase**

- Physically convincing equipment renders.
- Controlled 3D object rotation.
- Technical product-style presentation.
- Cinematic rim lighting.
- Minimal Swiss-inspired composition.

Additional creative inspiration may be drawn from the visual sophistication of Nike Training, WHOOP, Technogym, Apple Fitness, Equinox and high-end automotive product experiences.

These are creative benchmarks, not templates to copy.

---

### 04 — Visual Identity & Design System

Establish a distinctive, premium athletic design language.

The website should feel engineered rather than decorated.

**Core color system:**

- Primary obsidian: #09090B
- Secondary carbon: #101012
- Elevated graphite: #18181B
- Primary text: #F5F5F4
- Secondary text: #A1A1AA
- Electric performance lime: #A3E635
- Selective crimson: #EF4444
- Subtle border: rgba(255,255,255,0.08)

Use electric lime as the dominant interaction and performance accent, subject to compatibility with the official A.S. Athletics brand identity.

Reserve crimson for selected anatomical visuals, performance intensity, warnings and intentional cinematic moments.

Avoid excessive gradients, generic neon glows and oversaturated gaming aesthetics.

**Typography:**

Use powerful condensed display typography for major headlines, paired with a refined geometric sans-serif for interface text and editorial content.

Consider:

- Barlow Condensed
- Oswald
- Archivo
- Space Grotesk
- Inter
- Licensed premium alternatives where available

Use tabular numerals for performance metrics, credits, timers and scheduling.

**Surface treatments:**

- Matte graphite.
- Brushed metal.
- Rubberized gym equipment textures.
- Controlled glass surfaces.
- Subtle film grain.
- Directional lighting.
- Restrained environmental reflections.
- Fine architectural grid lines.

The website must not resemble a generic AI-generated SaaS dashboard, Bootstrap template, WordPress fitness theme or stock gym website.

Avoid repetitive rounded cards, gratuitous glassmorphism, unnecessary pill-shaped components and excessive decorative animations.

Create intentional contrast between editorial compositions, full-bleed visuals, structured interface grids and functional application screens.

---

### 05 — Technical Architecture

Inspect the development environment and available dependencies before choosing implementation details.

Preferred architecture:

- Next.js with React and TypeScript.
- Tailwind CSS with a custom design token system.
- GSAP and ScrollTrigger for advanced scroll choreography.
- Motion for React for interface transitions.
- Three.js, React Three Fiber and Drei for optimized 3D experiences.
- Lucide icons for functional interface elements.
- Supabase or an equivalent approved backend for authentication, database and storage.
- PostgreSQL for relational booking and credit infrastructure.
- Recharts or custom SVG for performance visualization.
- Zod for schema validation.
- Server-side API routes and secure integration adapters.
- Vercel-compatible deployment architecture.

Use current stable, mutually compatible dependencies.

Do not introduce redundant libraries or unnecessary architectural complexity.

Keep the public marketing website, authenticated client portal, administrative dashboard and external integration services logically separated while maintaining a unified brand experience.

Build reusable, strongly typed components and maintainable feature modules.

Do not expose API secrets, administrative privileges or financial logic to the browser.

---

# PART I — THE PUBLIC FLAGSHIP EXPERIENCE

### 06 — Navigation & Global Experience

Create a refined, sticky navigation system featuring the official A.S. Athletics logo.

Navigation:

- Training
- The Method
- Results
- Schedule
- About Dre
- Client Login
- Book Training

Include a persistent but unobtrusive GrokBot concierge entry point.

The navigation should adapt intelligently as users move between immersive editorial sections and functional booking screens.

Use subtle frosted transparency when appropriate.

On mobile, implement an elegant full-screen navigation experience and an accessible booking shortcut.

Never allow sticky controls to obstruct content or essential interactions.

---

### 07 — Cinematic Hero Experience

Build a full-viewport opening sequence that immediately establishes A.S. Athletics as a premium athletic performance brand.

The hero should combine:

- Dramatic, newly sourced or created athletic imagery.
- Physically convincing 3D gym equipment.
- Controlled cinematic lighting.
- Strong editorial typography.
- Layered depth.
- Subtle camera movement.
- Restrained atmospheric motion.
- A clear conversion hierarchy.

Potential headline direction:

**BUILT WITH PURPOSE.  
TRAINED WITH PRECISION.**

Alternative headline direction:

**THE WORK.  
THE DISCIPLINE.  
THE RESULTS.**

Use the official brand philosophy where it is stronger than proposed copy.

Primary CTA: **Book Your Training**

Secondary CTA: **Explore the Experience**

The hero must establish what A.S. Athletics offers within seconds.

Do not bury the business proposition underneath decorative animation.

Use authentic, verified social proof only. Never invent client counts, transformation statistics, retention rates, testimonials or coaching credentials.

If real metrics have not been supplied, omit them or identify them as demonstration content in development mode.

---

### 08 — Scroll-Driven Athletic Storytelling

Create a signature immersive scroll sequence illustrating the progression of athletic development.

Suggested narrative stages:

01 — FOUNDATION  
02 — DISCIPLINE  
03 — STRENGTH  
04 — PERFORMANCE  
05 — EVOLUTION

As users scroll, coordinate:

- Background typography.
- Athletic imagery or optimized 3D anatomy.
- Lighting transitions.
- Muscle-group highlights.
- Camera framing.
- Equipment movement.
- Contextual training information.

The sequence should feel like a cinematic product launch rather than a slideshow.

If an appropriate licensed or original anatomical model is available, implement subtle muscle activation visualization.

Do not fabricate medically accurate anatomical representations without appropriate assets and validation.

Do not imply guaranteed physical transformations.

Provide a lightweight fallback for mobile devices, reduced-motion users and devices without sufficient graphics capabilities.

---

### 09 — Interactive Training Discovery

Create an immersive training discipline explorer.

Potential categories, subject to Dre's actual offerings:

- Strength & Hypertrophy
- Athletic Performance
- Functional Conditioning
- Body Recomposition
- Mobility & Recovery
- Personalized Coaching

Use an interactive carousel or spatial presentation featuring rotating 3D equipment, contextual photography and dynamic typography.

Selecting a discipline updates:

- Training description.
- Target goals.
- Typical session structure.
- Available session durations.
- Experience requirements.
- Relevant booking options.
- Coach recommendations.

Each program should lead directly into the booking experience with the selected discipline preserved.

Do not force users to restart the booking process.

---

### 10 — The A.S. Method

Create a distinctive editorial section explaining Dre's coaching philosophy.

Suggested framework:

01 — ASSESS  
Understand the client's goals, experience and starting point.

02 — DESIGN  
Develop an intentional training approach.

03 — EXECUTE  
Deliver structured, personalized training sessions.

04 — EVOLVE  
Measure performance, adapt and continue progressing.

Integrate the verified quote extracted from the existing website into this section.

Present it as a signature brand statement, using oversized typography, cinematic negative space and an understated logo treatment.

Do not replace Dre's actual philosophy with generic motivational filler.

---

### 11 — Client Transformations & Results

Create a premium results showcase featuring:

- Interactive before-and-after image comparisons.
- Draggable comparison handles.
- Verified transformation timelines.
- Relevant strength and conditioning improvements.
- Client testimonials.
- Training milestones.
- Optional client success stories.

All real client imagery must be approved for public display.

Never expose private client information, identifiable progress data or sensitive body metrics without explicit authorization.

If approved assets are unavailable, build the component architecture with clearly labeled demonstration content and disable unverified public claims before launch.

---

### 12 — Performance Telemetry Preview

Develop a sophisticated public-facing preview of the A.S. Athletics client performance experience.

Visual inspiration: professional athletic telemetry, WHOOP-style performance tracking and premium fitness analytics.

Interactive metric tabs:

- Bodyweight
- Bench Press
- Squat
- Deadlift
- Training Volume
- Personal Records
- Session Consistency

Include:

- Animated area-line charts.
- Interactive chart tooltips.
- Starting versus current values.
- Percentage improvements.
- Milestone markers.
- Training streaks.
- Weekly and monthly views.

This public preview must use approved anonymized data or explicitly labeled demonstration data.

Never expose the live private dashboard of an actual client.

The authenticated client portal should contain the user's own real performance information.

---

### 13 — Meet Dre

Create a cinematic coach profile that establishes authority and human connection.

Include:

- Newly approved portrait or video content.
- Verified biography.
- Verified credentials.
- Coaching philosophy.
- Training specialties.
- Professional background.
- Relationship to Canvas Training, using approved wording.
- Direct booking CTA.

The section should feel like an editorial athlete profile, not a generic biography card.

Optionally incorporate an interactive coach drawer that allows visitors to learn more without leaving their current position on the website.

---

# PART II — THE SIGNATURE BOOKING EXPERIENCE

### 14 — Immersive Interactive Calendar

The booking system is a central product feature, not an external link placed in the navigation.

Design a signature calendar experience that feels like an advanced athletic scheduling interface.

Create a visually immersive calendar using:

- Subtle spatial depth.
- Layered calendar surfaces.
- Smooth date transitions.
- Animated time-slot selection.
- Clear visual availability indicators.
- Refined lighting and shadows.
- Contextual session details.
- Responsive weekly and monthly views.

A restrained 3D or perspective treatment may be used for presentation, but actual booking controls must remain legible, accessible and efficient.

Calendar functionality must include:

- Current date and time.
- Previous and next date navigation.
- Weekly availability.
- Monthly overview.
- Available time slots.
- Unavailable time slots.
- Fully booked dates.
- Selected dates and times.
- Session duration filters.
- Existing client reservations.
- Credit requirements.
- Time-zone awareness.
- Loading and error states.

Support two initial appointment durations:

**30-minute personal training session.**

**60-minute personal training session.**

Allow Dre to configure additional session types or durations in the future.

Changing the session duration must dynamically update availability based on the entire required appointment window.

A 60-minute session must not be offered when only 30 minutes are available.

Calendar availability must ultimately be sourced from the authoritative scheduling system and validated server-side before confirmation.

Never present simulated availability as real availability.

---

### 15 — Training Credit Infrastructure

Implement a secure, auditable credit-based training system.

**Clients must possess sufficient eligible training credits before a reservation can be confirmed.**

Credits represent training entitlements, not a general-purpose financial wallet or transferable currency.

Do not assume that one credit automatically equals one session.

Dre must be able to configure credit requirements based on:

- Session duration.
- Training type.
- Client package.
- Purchased training entitlement.
- Promotional or complimentary allocation.
- Approved facility policies.

Example configuration for development purposes only:

- 30-minute session: 1 credit.
- 60-minute session: 2 credits.

These values must remain configurable and require business approval before production.

The client-facing experience must display:

- Available credits.
- Reserved credits.
- Used credits.
- Expiring credits, if applicable.
- Required credits for the selected appointment.
- Remaining balance after booking.
- Credit transaction history.

Dre must be able to:

- Issue credits to individual clients.
- Adjust existing credit balances.
- Associate credits with verified packages or payments.
- Issue approved complimentary credits.
- Establish expiration rules where applicable.
- Review credit usage.
- Reverse transactions when authorized.
- Record the reason for administrative adjustments.

Every credit adjustment must generate an immutable audit record containing the amount, reason, actor, timestamp and associated transaction.

Do not implement credits as a simple editable balance field without a transaction ledger.

Credit deduction and booking confirmation must be coordinated transactionally to prevent duplicate bookings, double spending or negative balances.

When external confirmation is required, reserve credits temporarily and finalize their consumption only when the booking is authoritatively confirmed.

Release reserved credits if the booking fails or expires.

---

### 16 — Complete Booking Journey

The primary booking journey should be available directly through the A.S. Athletics website.

**Step 01 — Identify the client**

Allow users to sign in, create an account or securely identify their existing client profile.

Public visitors may explore availability before authentication where permitted.

**Step 02 — Choose training**

Select training type and either a 30-minute or 60-minute session.

**Step 03 — Choose availability**

Display eligible appointment dates and times.

Preserve the selected training type and duration throughout the process.

**Step 04 — Verify credits**

Display the current balance, required credits and remaining balance.

If the client has insufficient credits, present an authorized pathway to obtain the necessary training entitlement through Canvas Training or contact Dre.

Do not permit confirmation with insufficient credits.

**Step 05 — Review reservation**

Display:

- Coach.
- Training type.
- Facility.
- Date.
- Start and end time.
- Session duration.
- Credit requirement.
- Cancellation policy.
- Relevant payment or entitlement status.

**Step 06 — Confirm**

Validate availability, credit eligibility and facility authorization on the server.

Create the booking through the authorized integration pathway.

Display a pending state if external confirmation has not yet been received.

**Step 07 — Success**

After authoritative confirmation, display:

- Booking confirmation.
- Unique reservation reference.
- Remaining credit balance.
- Facility location.
- Add-to-calendar option.
- Reminder preferences.
- Manage booking option.
- Return to client dashboard.

The experience should feel continuous and premium even when an authorized external service must complete part of the transaction.

---

# PART III — CANVAS TRAINING BUSINESS INTEGRATION

### 17 — Non-Negotiable Business Relationship

A.S. Athletics operates as an independent client acquisition, branding and coaching business that utilizes Canvas Training's facility and authorized operational infrastructure.

The objective is to expand Dre's clientele and establish a strong independent digital presence.

The objective is NOT to circumvent, replace, undermine or divert revenue away from Canvas Training.

Canvas Training is a business partner within this ecosystem.

Respect all approved financial arrangements, facility policies, booking requirements and payment allocations.

A.S. Athletics should serve as the primary client-facing entry point, while the appropriate transactions ultimately flow through Canvas Training's authorized systems.

Clients should be able to begin their entire journey on the A.S. Athletics website.

The technical architecture must support an approved division of revenue between Canvas Training and A.S. Athletics according to their actual business agreement.

Do not invent revenue-sharing percentages, merchant relationships or payout rules.

Do not independently create a competing Stripe merchant account or payment processor for Dre without explicit authorization and verification of the existing arrangement.

Do not implement financial routing that bypasses Canvas Training.

---

### 18 — Integration Adapter Architecture

The exact Canvas Training booking platform, payment processor, API availability, authentication mechanism and integration capabilities have not yet been confirmed.

Build a modular integration layer capable of supporting the following approved pathways.

**Pathway A — Authorized API Integration**

Where Canvas Training provides an approved API, support:

- Availability synchronization.
- Appointment creation.
- Appointment cancellation.
- Client identity mapping.
- Training package verification.
- Payment status verification.
- Booking status synchronization.
- Authorized webhooks.
- External transaction references.

**Pathway B — Authorized Embedded Experience**

Where Canvas Training permits embedded booking or payment interfaces, integrate them into the A.S. Athletics experience.

Preserve the visual continuity of the website wherever technically permitted.

Do not bypass iframe restrictions, security policies or payment provider requirements.

**Pathway C — Secure Deep-Link Handoff**

Where direct API or embedded access is unavailable, route clients to the appropriate authorized Canvas Training booking or payment page.

Preserve relevant booking context only through supported parameters and approved mechanisms.

Provide clear return navigation to A.S. Athletics.

Do not claim that a booking or payment has completed simply because a user returns from an external page.

**Pathway D — Administrative Reconciliation**

Where no automated verification mechanism exists, support a clearly labeled pending state that allows Dre to verify the transaction through authorized facility records.

Never use screen scraping, unauthorized automation or credential sharing to circumvent integration limitations.

Implement a provider abstraction with a documented interface so the actual Canvas Training integration can be connected later without rebuilding the entire application.

Include a sandbox provider for development and testing.

Keep simulated and production providers strictly separated.

---

### 19 — Payment & Revenue Integrity

Treat Canvas Training's approved payment infrastructure as the financial source of truth unless the business owners explicitly establish another authorized arrangement.

The application may display:

- Training package information.
- Payment status.
- External payment references.
- Approved receipts.
- Credit entitlement status.
- Pending transactions.
- Verified refunds.

Support payment methods such as card and Apple Pay only when the actual authorized provider supports them.

Do not create fake checkout success states in production.

Do not issue paid training credits solely from a client-side callback.

Credits associated with payments must be granted only after verified payment confirmation or an authorized administrative action.

Where split payments are supported, use the approved provider's native financial routing capabilities.

Where revenue allocation is handled internally by Canvas Training, preserve that existing arrangement.

Do not store raw card numbers or sensitive payment credentials.

Implement webhook signature verification, idempotency, reconciliation and transaction auditability where supported.

---

# PART IV — GROKBOT INTELLIGENT CONCIERGE

### 20 — GrokBot Experience

Create GrokBot as a branded digital training concierge within the A.S. Athletics ecosystem.

GrokBot should feel like an intelligent extension of Dre's business, not a generic chatbot widget.

Design an elegant slide-over interface that adapts to the user's current context.

GrokBot should assist with:

- Training discovery.
- Session duration selection.
- Availability exploration.
- Credit balance inquiries.
- Booking guidance.
- Appointment management.
- Frequently asked questions.
- Training package information.
- Reminder preferences.
- Facility information.
- Escalation to Dre.

Support natural-language interaction alongside structured UI controls.

Example:

Client: "I want to train for an hour on Thursday afternoon."

GrokBot identifies:

- Requested duration: 60 minutes.
- Preferred date: Thursday.
- Preferred time: afternoon.

It then retrieves verified availability and displays eligible appointments.

GrokBot must never invent availability, credits, pricing, payments or booking confirmations.

Use structured, validated server-side tools for business-critical operations.

The conversational layer must not be the source of truth.

If an actual xAI Grok integration is intended, implement it through an authorized server-side API with appropriate tool calling, privacy controls and cost safeguards.

If GrokBot is an existing third-party product, use its verified integration capabilities.

If GrokBot is simply the proposed concierge name, build a provider-agnostic architecture and clearly identify the AI integration as pending.

Do not misrepresent the concierge as an official xAI product or partnership.

A conventional non-AI booking flow must remain available at all times.

---

### 21 — Automated Reminders & Communications

Create a configurable notification system supporting approved communication channels.

Potential channels:

- Email.
- SMS.
- WhatsApp.
- In-app notifications.

Potential notification events:

- Booking confirmation.
- Upcoming appointment reminder.
- Rescheduled appointment.
- Cancellation confirmation.
- Low credit balance.
- Approved credit expiration reminder.
- Training package renewal.
- New credit allocation.

Allow clients to configure communication preferences.

Collect appropriate consent before sending optional automated messages.

Distinguish transactional communications from promotional messaging.

Support opt-out and consent withdrawal.

Prevent duplicate notifications.

Use configurable reminder timing rather than hardcoded schedules.

Only claim a reminder has been scheduled when the notification system has successfully accepted it.

---

# PART V — AUTHENTICATED CLIENT EXPERIENCE

### 22 — A.S. Athletics Client Portal

Build a dedicated authenticated client dashboard that feels like a premium personal athletic operating system.

The dashboard should include:

**Overview**

- Personalized greeting.
- Next training appointment.
- Current training credits.
- Weekly training activity.
- Recent performance milestones.
- Quick booking action.

**My Schedule**

- Upcoming sessions.
- Past sessions.
- Reschedule and cancellation options.
- Calendar integration.
- Session status.

**My Credits**

- Available credits.
- Reserved credits.
- Used credits.
- Transaction history.
- Expiration information.
- Authorized package renewal pathway.

**My Performance**

- Bodyweight history.
- Strength progression.
- Personal records.
- Training volume.
- Attendance.
- Coach-entered measurements.
- Progress photographs, where authorized.
- Weekly and monthly comparisons.

**My Profile**

- Contact information.
- Training goals.
- Relevant onboarding information.
- Notification preferences.
- Privacy controls.
- Account management.

Use role-based access control and database-level authorization.

Clients must only be able to access their own private information.

Do not collect unnecessary health information.

---

# PART VI — DRE'S ADMINISTRATIVE COMMAND CENTER

### 23 — Owner Dashboard

Create a private administrative experience exclusively for authorized business personnel.

This is the operational command center for A.S. Athletics.

The dashboard should include:

**Business Overview**

- Upcoming appointments.
- Today's training schedule.
- Active clients.
- Outstanding booking requests.
- Credit activity.
- Integration status.
- Verified business metrics.

**Client Management**

- Create or invite clients.
- Search and filter client records.
- Review client profiles.
- View training history.
- Manage approved client information.
- Assign training packages.
- Add coaching notes.

**Credit Management**

- Issue credits.
- Adjust credits.
- Configure credit requirements.
- Review credit transaction history.
- Associate credits with verified payments.
- Manage authorized reversals.
- Review expiration and usage.

**Availability Management**

- Set recurring working hours.
- Block unavailable dates.
- Configure appointment durations.
- Establish buffers between sessions.
- Configure booking lead times.
- Set cancellation policies.
- View facility-synchronized availability.

Dre's availability settings must not override authoritative facility restrictions.

**Booking Management**

- Review reservations.
- Approve requests where required.
- Reschedule appointments.
- Cancel appointments.
- Review pending external confirmations.
- Resolve integration discrepancies.

**Performance Management**

- Record client performance metrics.
- Update personal records.
- Add session notes.
- Upload approved progress photographs.
- Track training consistency.
- Review historical progression.

**Integration Management**

- Canvas Training connection status.
- External booking references.
- Verified payment references.
- Synchronization history.
- Failed transaction queue.
- Reconciliation tools.
- Notification delivery status.

Protect administrative actions with appropriate authorization and audit logging.

Never rely on hidden frontend navigation as a security mechanism.

---

# PART VII — DATA ARCHITECTURE & SECURITY

### 24 — Database Design

Develop a relational database architecture supporting the complete product lifecycle.

Potential entities:

- Users
- Client profiles
- Staff profiles
- Training services
- Session types
- Training packages
- Credit accounts
- Credit transactions
- Credit reservations
- Availability rules
- Availability exceptions
- Bookings
- Booking status history
- External provider mappings
- Payment references
- Performance metrics
- Training records
- Progress media
- Notification preferences
- Notification jobs
- Consent records
- Audit logs
- Integration events

Define appropriate foreign keys, unique constraints, indexes and transactional boundaries.

Use a documented booking state machine.

Suggested states:

- Draft
- Awaiting entitlement
- Pending external confirmation
- Confirmed
- Completed
- Cancelled
- Failed
- Expired

Use server-side enforcement for all critical state transitions.

Prevent:

- Double bookings.
- Duplicate credit deductions.
- Negative credit balances.
- Duplicate payment processing.
- Unauthorized client access.
- Unauthorized administrative actions.
- Inconsistent external booking states.
- Accidental duplicate notification delivery.

Implement appropriate privacy controls, data retention policies and secure account recovery.

Provide a documented backup and migration strategy.

Never perform destructive database operations without explicit approval.

---

# PART VIII — MOTION, 3D & EXPERIENCE ENGINEERING

### 25 — Motion Design Standards

Motion must communicate hierarchy, physicality and progression.

Implement:

- Scroll-linked cinematic sequences.
- Refined text reveals.
- Contextual camera movement.
- Equipment rotation.
- Smooth calendar transitions.
- Responsive button feedback.
- Coordinated drawer transitions.
- Chart animation.
- Elegant loading states.
- Intentional page transitions.

Avoid:

- Constantly bouncing interface elements.
- Excessive parallax.
- Scroll hijacking.
- Unnecessary loading screens.
- Generic fade-in animations on every element.
- Animations that delay essential actions.

The website should remain responsive during all visual sequences.

Prioritize transform and opacity animations where practical.

Honor prefers-reduced-motion.

---

### 26 — 3D Asset Quality

Use realistic, high-quality 3D assets where available.

Potential assets:

- Matte hex dumbbells.
- Olympic barbells.
- Kettlebells.
- Weight plates.
- Training benches.
- Anatomical athletic models.
- Architectural gym environments.

Prioritize physically based materials, accurate proportions, convincing shadows and controlled environmental lighting.

Use optimized GLB or glTF assets, compressed textures, appropriate polygon budgets and lazy loading.

Do not load multiple heavy 3D scenes simultaneously without necessity.

If appropriate assets are unavailable, create polished temporary visual compositions and document the required production assets.

Do not substitute crude primitive geometry and present it as finished photorealistic artwork.

---

### 27 — Responsive Experience

Design mobile, tablet and desktop layouts intentionally.

Do not merely shrink the desktop website.

Mobile must prioritize:

- Immediate brand recognition.
- Fast loading.
- Thumb-friendly navigation.
- Accessible calendar controls.
- Clear session selection.
- Persistent booking access.
- Efficient account authentication.
- Reliable payment handoff.
- Legible performance data.

The complete booking experience must work comfortably on a standard iPhone screen.

Test across Safari, Chrome and other supported modern browsers.

Support keyboard navigation, visible focus states, appropriate contrast, accessible form labels and WCAG 2.2 AA accessibility targets.

---

### 28 — Performance & Search Visibility

The public website must be discoverable, fast and technically sound.

Implement:

- Server-rendered or statically generated marketing content where appropriate.
- Semantic HTML.
- Proper heading hierarchy.
- Optimized metadata.
- Open Graph assets.
- Sitemap.
- Robots configuration.
- Appropriate structured data.
- Verified local business information.
- Optimized responsive imagery.
- Deferred nonessential scripts.
- Lazy-loaded 3D assets.
- Progressive enhancement.

Target good Core Web Vitals on representative mobile hardware:

- LCP at or below 2.5 seconds.
- INP at or below 200 milliseconds.
- CLS at or below 0.1.

Treat these as measurable engineering targets, not unverified claims.

Never allow 3D effects to prevent users from booking training.

---

# PART IX — CONVERSION & BRAND STRATEGY

### 29 — Conversion Architecture

The website's primary business objective is to turn qualified visitors into actual A.S. Athletics clients.

Maintain a clear conversion hierarchy:

Discover → Establish Trust → Explore Training → Check Availability → Verify Credits → Book → Confirm → Return.

Include contextual booking actions throughout the website.

Preserve the user's selected program, date, session duration and other relevant booking context.

Do not force unnecessary account creation before visitors understand the service.

Do not introduce fabricated scarcity, misleading countdown timers or false social proof.

If coaching packages exist, present Dre's actual approved offerings.

Do not invent subscription tiers, membership prices or training packages merely to fill a pricing section.

Use conversion analytics to understand:

- Program engagement.
- Booking initiation.
- Calendar interaction.
- Credit-related booking abandonment.
- Authorized payment handoffs.
- Verified booking completion.
- Returning client activity.

Do not send sensitive health, financial or private client information to analytics providers.

---

# PART X — EXECUTION ROADMAP

### 30 — Phase 0: Reference & Environment Audit

Before implementation:

1. Analyze all supplied videos and screenshots.
2. Extract the official A.S. Athletics logo and verified brand information.
3. Identify the existing website quote.
4. Inventory available assets.
5. Inspect the current development environment.
6. Identify required dependencies.
7. Document missing business information.
8. Identify unconfirmed Canvas Training integration requirements.
9. Establish the design system.
10. Produce an implementation plan and architecture map.

Proceed with reasonable, reversible design decisions where possible.

Do not block visual development solely because external integration credentials are unavailable.

---

### 31 — Phase 1: Flagship Visual Experience

Build:

- Global design system.
- Navigation.
- Cinematic hero.
- Scroll-driven storytelling.
- Interactive training explorer.
- Coaching methodology.
- Results showcase.
- Performance telemetry preview.
- Meet Dre section.
- Booking entry points.
- Responsive layouts.

Deliver a polished, navigable website experience with clearly identified demonstration data.

Evaluate visual quality against the supplied references.

---

### 32 — Phase 2: Booking & Calendar Experience

Build:

- Interactive calendar.
- 30-minute and 60-minute session selection.
- Availability filtering.
- Booking drawer.
- Booking review.
- Credit verification interface.
- Loading, pending, success and failure states.
- Development-only scheduling provider.

Test the complete reservation journey using controlled test data.

Do not represent development reservations as real facility bookings.

---

### 33 — Phase 3: Authentication, Credits & Administration

Implement:

- Secure authentication.
- Client profiles.
- Role-based access.
- Credit transaction ledger.
- Credit reservations.
- Booking persistence.
- Dre's administrative dashboard.
- Client dashboard.
- Audit logging.
- Database-level access controls.

Verify concurrency handling, authorization and transaction integrity.

---

### 34 — Phase 4: Canvas Training Integration

Obtain and verify:

- Authorized Canvas Training booking platform.
- Supported integration mechanisms.
- API documentation, if available.
- Approved authentication credentials.
- Payment provider.
- Business and revenue allocation agreement.
- Training package structure.
- Facility availability policies.
- Cancellation and refund policies.
- Client identity mapping requirements.

Implement the approved integration pathway.

Validate using sandbox or explicitly authorized test transactions.

Do not activate live payments, issue real paid credits or create live facility bookings without approval.

---

### 35 — Phase 5: GrokBot & Automated Communications

Implement:

- Conversational concierge.
- Structured booking tools.
- Verified availability retrieval.
- Credit inquiries.
- Appointment management.
- Notification preferences.
- Automated reminder infrastructure.
- Human escalation.
- Error handling and cost safeguards.

Test hallucination resistance, unauthorized access prevention and duplicate action handling.

---

### 36 — Phase 6: Performance Tracking & Production Hardening

Implement and validate:

- Real client performance records.
- Coach-managed training metrics.
- Private progress media.
- Performance charts.
- Accessibility.
- Responsive behavior.
- Security.
- Performance optimization.
- Integration reliability.
- Analytics.
- Production configuration.
- Recovery procedures.

---

### 37 — Acceptance Testing

Before declaring the product ready, verify the following scenarios:

- A new visitor can explore training and view permitted availability.
- A client can select a 30-minute session.
- A client can select a 60-minute session.
- The calendar correctly accounts for session duration.
- Insufficient credits prevent booking confirmation.
- Dre can issue credits to an authorized client.
- Credit adjustments generate audit records.
- Two clients cannot reserve the same exclusive appointment.
- Duplicate requests cannot deduct credits twice.
- Failed external bookings release reserved credits.
- Confirmed bookings appear in the correct client account.
- Unauthorized users cannot access administrative functions.
- Clients cannot view other clients' private data.
- External payment completion is independently verified.
- Canvas Training's approved financial arrangement is respected.
- GrokBot cannot fabricate availability or confirmation.
- Reminder preferences are respected.
- The booking experience works on mobile Safari.
- Reduced-motion users retain full functionality.
- The website remains usable when 3D assets fail to load.
- Demonstration data cannot be mistaken for live production data.

Document all results, unresolved issues and production blockers.

---

### 38 — Development Conduct & Quality Control

Do not rush through the entire product as a single unreviewed implementation.

Work in deliberate phases.

At each major checkpoint, provide:

- What was implemented.
- Design decisions.
- Relevant files created or modified.
- Screenshots or previews where available.
- Test results.
- Known limitations.
- Outstanding dependencies.
- Recommended next steps.

Do not claim functionality has been implemented when only a visual mockup exists.

Do not claim an external service has been integrated when only a placeholder adapter exists.

Do not claim tests have passed without executing them.

Do not deploy publicly or activate real transactions without explicit authorization.

Do not silently replace approved creative direction with generic templates.

Maintain a high standard of visual craft, engineering discipline and business integrity throughout the entire project.

---

### 39 — Final Creative Mandate

A.S. Athletics must feel like a serious, independent athletic performance brand with its own identity, digital infrastructure and client experience.

It should not feel like a personal trainer renting space on another company's website.

At the same time, its operational architecture must respect and strengthen Dre's authorized relationship with Canvas Training.

The end product should establish A.S. Athletics as the digital front door for Dre's business, while preserving the integrity of the facility's approved booking and financial systems.

The visual experience should earn attention.

The results should establish credibility.

The booking system should eliminate friction.

The client portal should encourage retention.

The administrative system should give Dre operational control.

The integration architecture should protect both businesses.

Build something that feels bespoke, cinematic, sophisticated, functional and capable of evolving into a substantial athletic performance business.

**Do not build another fitness website. Build the digital flagship of A.S. Athletics.**

Begin with Phase 0, then proceed into Phase 1. Stop at the first major visual review checkpoint before advancing into production booking infrastructure.
