# Changelog

All notable changes to The Black Hole. Versioning follows [SemVer](https://semver.org): MINOR for new features, PATCH for fixes and maintenance. 1.0 will mark the end of the beta.
The in-site release notes (footer → version) carry the same history in Italian.

## 0.29.1 — 2026-12-20
- Blueprints: 101 recipes missing from the ownership list (Model-K2, Hellion, Verdict, Skarnov, FPS optics and attachments, mining gadgets, med refills, Raider camos…) can now be marked as owned.
- Recently added recipes shown part by part like the others; manufacturers of the new items use the existing names; hand-mined ores show their signature in the summary.

## 0.29.0 — 2026-12-20
- **Star Citizen 5.0 LIVE:** game database updated to build 5.0.205.33738 (LIVE since 18 December): 28 new blueprints, 5 new vehicles (Origin M60, MISC Raptor and Pelican, Greycat MFC, Anvil HM6 Auxilia), 418 new items, components and mining spawns.
- Recipes aligned with LIVE (tractor beams, DustUp, Aztalan, Metamaterial tests); material names fixed; quality modifiers on recently added blueprints.
- Removed the PTU notes on shields (Craft Planner) and mining rocks; new vehicles available as favourite ship.

## 0.28.1 — 2026-12-18
- Database backup now runs once, at 07:00 Italian time, every other day.

## 0.28.0 — 2026-12-18
- **New:** “How did it turn out in game?” lets you set the quality of each part, so mixed-quality crafts are recorded and the estimate is recomputed from them.
- Database: extra automatic backup every morning at 07:00 (Italian time).

## 0.27.0 — 2026-12-17
- **New:** private refinery timers in My hangar, with a Home card and one-tap add to the hangar; Home card when a starred recipe becomes craftable.
- Phones: compact Craft Planner rows, event answer counts under their buttons. Italian decimal comma everywhere.

## 0.26.1 — 2026-12-17
- A save that finishes after you switch tab (To use, loans, a member’s hangar photos) no longer redraws over the new page.

## 0.26.0 — 2026-12-16
- Loan reminder on Home after 7 days, and "Repeat event" on event cards.
- Cleaner event card on phones, colored quality tags in the squad hangar; Aphorite, Dolivine and Beradom signatures now match game data.

## 0.25.3 — 2026-12-16
- Group orders: the new-order draft is kept across redraws and tab changes. Search accepts curly apostrophes.
- Database: migration history aligned with the repository, full schema regenerated.

## 0.25.2 — 2026-12-15
- Database snapshots now include craft goals and in-game results; loans, loot, usage log, goals and estimates can be restored from Maintenance.

## 0.25.1 — 2026-12-15
- Full audit: seats shown on the Events tab, working and de-duplicated Discord reminders, emptied hangar quantities no longer delete entries, no double submits, loot shares must match the haul, correct blueprint owners.
- Database: faster RLS, foreign-key indexes, server-side waitlist time, nightly cleanup; hangar file restore works from the site (CORS); order announcements posted once.
- QoL, Italian wording, accessibility and phone layout fixes; security headers.

## 0.25.0 — 2026-12-15
- **New:** seats per role in events, with a waitlist for late answers.
- **New:** predicted quality for mining lasers, scrapers and the Geist ASD Core (all 90 products covered).
- Event crew shown as columns with seat counts; mineral dialog opens with a summary; wider slot bars in the quality window.

## 0.24.5 — 2026-12-15
- Predicted quality window: the Q500/700/900 marks show again on the slot bars, and slot quality values are no longer oversized.
- Removed unused CSS.

## 0.24.4 — 2026-12-14
- Craft Planner: products without the simulator now use the same fixed-width quality pill as the others.

## 0.24.3 — 2026-12-14
- Faster loading: the catalog is preloaded with the page, and game data, catalog and logo are cached by the browser until the next release (`public/_headers`).

## 0.24.2 — 2026-12-14
- Craft Planner on desktop: the predicted quality window opens only on click, no longer on mouse hover.
- Predicted quality and Simula pills all share the same width; rows without a quality show Simula below the dash.

## 0.24.1 — 2026-12-14
- Craft Planner: the “Simula” button matches the width of the predicted quality above it, with centered text.

## 0.24.0 — 2026-12-14
- **New:** quality simulator in the Craft Planner: one slider for all parts and one per part, with each stat's change updated live.

## 0.23.0 — 2026-12-14
- **New:** quality tier bars for materials in the squad hangar.
- **New:** component details compare each stat with the best of the same category and size.

## 0.22.3 — 2026-12-14
- Hangar: freshly typed quantities are no longer overwritten by a redraw, and typing 0 removes the entry.
- Slow loads no longer render over another tab; the file “Restore” button is usable again after a restore.

## 0.22.2 — 2026-12-13
- Home: “Stasera ci sono” renamed to “Oggi atterro nel Verse?” with the hint “Fallo sapere agli altri membri.”

## 0.22.1 — 2026-12-13
- Maintenance tab lists only the latest 5 database snapshots, in chronological order.
- Retention script also removes manual snapshots older than 5 days.

## 0.22.0 — 2026-12-13
- New “owner” role: only the owner appoints and removes admins, revokes or deletes admins and approved members, and manages backups and restores. Nobody can take the owner's role or access away from the site.
- Admins can edit every member's hangar from the member's profile.

## 0.21.2 — 2026-12-13
- Release notes condensed into short patch notes.
- Hangar file copies and database snapshots are now kept for 5 days.
- Removed fallback code and tests left over from database migrations.
- Repository tidied up and documented in English.

## 0.21.1 — 2026-12-13
- The group is now called “squadriglia” across the site and the AI assistant.

## 0.21.0 — 2026-12-13
- **New:** “Stasera ci sono” (who is playing tonight) with one-tap event creation when players overlap.
- **New:** “Since your last visit” panel with new events, orders, loan requests and materials.
- Compact Home header on desktop; one-line, dismissible countdown on mobile; item types grouped and translated in the Database.

## 0.20.5 — 2026-12-13
- News without a date no longer show “1970”; single fetch and image retry after network errors.

## 0.20.4 — 2026-12-12
- Wider “Where to find” dialog on desktop, tables without line wraps.

## 0.20.3 — 2026-12-12
- **New:** rock signatures with real cluster multipliers in “Where to find”.

## 0.20.2 — 2026-12-12
- Home is the first item of the mobile tab bar; AI assistant panel fully readable.
- Fixed lost questions and duplicate requests in the AI assistant and briefing.

## 0.20.1 — 2026-12-11
- Loans and loot split enabled.

## 0.20.0 — 2026-12-11
- **New:** delete and undo for hangar entries, Loans page, loot split from mining events with history and undo.
- More compact Home and armor sets on mobile.

## 0.19.2 — 2026-12-11
- Mining locations for Aluminum, Stileron and Pressurized Ice; chat duplicates fixed; correct armor name for 600i and 890 Jump.

## 0.19.1 — 2026-12-10
- Ship and role selection for event attendees enabled.

## 0.19.0 — 2026-12-10
- **New:** event date badges, attendee counters with avatars, calendar export, crew roles.
- **New:** Armor sets page.
- Empty states suggest the first step.

## 0.18.7 — 2026-12-10
- Event form keeps its text on refresh; countdown reachable by keyboard.

## 0.18.6 / 0.18.5 / 0.18.4 — 2026-12-09
- Colors no longer altered by forced dark mode (Samsung Internet); original palette restored.

## 0.18.3 — 2026-12-09
- Code review: unused variables and rules removed.

## 0.18.2 / 0.18.1 — 2026-12-09
- Consistent accent color; site title always on one line on mobile.

## 0.18.0 — 2026-12-09
- **New:** in-game result vs. estimate comparison, squad craft goals, sticky Craft Planner headers.

## 0.17.2 — 2026-12-09
- Correct craftable count; group orders protected against double taps.

## 0.17.1 — 2026-12-08
- Removed a stale prerendered Home with squad data from the public file.

## 0.17.0 — 2026-12-08
- **New:** reserved lots for orders, mining expedition planner, “load the haul” for running events.
- Easier filters and forms on mobile.

## 0.16.1 — 2026-12-08
- Stable Database filters; exact game values in predicted quality.

## 0.16.0 — 2026-12-07
- **New:** global search (Ctrl+K), squad blueprint coverage, Discord announcements for orders.

## 0.15.0 — 2026-12-06
- **New:** group crafting orders, power pip alerts, quality thresholds, mobile bottom tab bar, Jaclium quality tiers.

## 0.14.1 — 2026-12-05
- All 83 craftable products verified against game data; exact averages without rounding.

## 0.14.0 — 2026-12-05
- **New:** comparison with the base item and power plant pips; modifiers up to Q1000.

## 0.13.0 — 2026-12-05
- **New:** predicted quality in the Craft Planner.

## 0.12.0 – 0.12.4 — 2026-12-05
- Release notes in the footer, SemVer numbering, AI function and full database schema in the repository.

## 0.11.0 – 0.11.3 — 2026-12-05
- **New:** nightly hangar file backups, file and database restore, admin Maintenance tab, AI quota countdown.
- Mobile layout fixes and uniform thumbnails.

## 0.10.0 — 2026-12-05
- Visual polish of headers, tables, loading states and Home.

## 0.9.0 – 0.9.4 — 2026-12-04
- **New:** event attendee names, mineral signatures, daily database backup, new materials and radars.
- Recipes and material units aligned with game blueprints.

## 0.8.0 – 0.8.2 — 2026-12-04
- **New:** real-time event alerts and countdown; one-line navigation bar.

## 0.7.0 – 0.7.4 — 2026-12-04
- **New:** mining and hauling events with RSVP and Discord reminders; automated tests on every pull request.

## 0.6.0 – 0.6.1 — 2026-12-04
- Chat in the header, compact mobile layout, maintenance notice for game data.

## 0.5.0 — 2026-12-04
- Installable as an app (web manifest).

## 0.4.0 – 0.4.2 — 2026-12-04
- New lightweight look and original logo.

## 0.3.0 – 0.3.1 — 2026-12-04
- AI assistant, chat, hangar, profile, Database and News restored.

## 0.2.0 – 0.2.1 — 2026-12-04
- Static hosting on Cloudflare Workers with continuous deployment; daily RSI news.

## 0.1.0 – 0.1.1 — 2026-12-03
- First release.
