# Changelog

All notable oncOS frontend releases are recorded here. Versions follow semantic versioning.

## [2.2.53] - 2026-12-26

- Minimalist style: the lines are gone from the sheet list, the Appendix, the phone menu and Staging Practice, and from between the rows of the lists. One stays under the bar and each section's heading, round an open trial, and between the rows of tables with three columns or more.
- The year stands next to the study's name on a computer.
- Practice shows an answer only once it is given, in place of a dash, and lines up on the left.

## [2.2.52] - 2026-12-26

- Minimalist style: the ruled form's icons and marks are back in place of words, in the bar, the sheet list and the pages. The 【】 bands stay off.
- The Appendix is back at the foot of the sheet list, and in the menu on a phone.
- The top bar is one narrow row without the ONCOS name: 41px on a computer, 45px on a phone, where it names the page.

## [2.2.51] - 2026-12-26

- Guideline maps take the minimalist style when it is chosen: Google Sans, black on white or white on black, thin outlines in place of colour fills, trials as underlined names. The ruled form maps are unchanged.
- Switching style lays the open map out again. Outlines and lines keep their width when a map is zoomed out.
- Maps open several times faster in the minimalist style than in 2.2.50.

## [2.2.50] - 2026-12-26

- Style: a minimalist style can be chosen beside the dark mode control, or in the Sections sheet on a phone. It sets the site in Google Sans, black on white or white on black, with horizontal rules only, words in place of icons, and a top bar holding the five modules. The ruled form stays the default and is unchanged. The choice is kept on each device.
- Guideline maps keep their colours, type and layout in both styles.

## [2.2.49] - 2026-11-27

- Search: empty open shows a quiet search prompt and shortcut hint instead of "No matches"; adds an inline Clear button, backdrop click-to-close, sticky module bands, 2-column layout for non-Evidence modules, and highlighted match snippets.
- Phone top strip & Staging title: moves the mobile Theme control into the Sections sheet footer to free 44 px for sheet titles; extends the phone location label to Staging, Tox, and Acute items, and restores the Staging cancer heading when the desktop sidebar is collapsed.
- Maps: adds ruled zoom controls (− | 100% | +) in the map toolbar and full-screen bar, shows the branch quick-jump strip on desktop as well as phones, enlarges the trial card close button to a touch-safe ruled cell, and closes the trial card on empty-canvas click.
- Sidebar & square ruled form: frames the collapsed sidebar reopen button as a ruled title-block cell, dims unavailable Back/Forward arrows, and removes stray rounded corners on the loader, error button, focus ring, and landing tiles.

## [2.2.48] - 2026-11-21

- Evidence: on wide screens an open row's form runs the full width of the row. The 900 px stop from 2.2.42 is lifted.
- Evidence: one label column runs through Treatment arms, Endpoints and Results, as wide as the row's longest label up to a quarter of the form, so the vertical rules line up. Cells are more compact.
- Evidence and the map trial card: arm letters ⓐⓑ take a narrow cell of their own beside the arm text, on phones too.
- Evidence and the map trial card: Endpoints read ◎ Primary and ○ Secondary, the editor's marks, as label | value rows on wide screens and ruled lines on phones and in the card.
- The doubled rule above Results is gone.

## [2.2.47] - 2026-11-21

- Maps: a trial chip opens the trial's Evidence row in the side panel, drawn by the Evidence view's own code: Study type, Population, Treatment arms with ⓐⓑ rows, Endpoints with ① Primary and ② Secondary, Results with the ★ conclusion, label and value lines and ※ Limitations, and References with their PubMed lines. The panel is 440 px wide on desktop.
- Practice: the PRODIGE 24 link opens its Evidence row again (the row's id changed when the row was renamed).

## [2.2.46] - 2026-11-13

- Practice and Staging: gastric post-neoadjuvant (ypTNM) stage groups are added, from the AJCC 8th edition table.

## [2.2.45] - 2026-11-13

- Practice: a Score block under each result shows cases, percent correct and repeats, with a Missed table by system. A missed case comes back with new wording three cases later until it is answered right. The score stays on this device and has a Reset button.
- Practice: M1 cases make up 20% of draws. M0 cases are spread evenly over the main stage groups, with stage 0 in about 5%.
- Practice: new systems are gastric cTNM, medullary and anaplastic thyroid, p16-positive oropharynx pTNM (TNM9), melanoma and Merkel cell clinical groups, HCC TNM beside BCLC, thymic TNM beside Masaoka–Koga, and the GTN WHO prognostic score. Each has its own cases and debrief.
- Staging: gastric clinical groups, medullary and anaplastic thyroid groups, p16-positive oropharynx pathological groups, melanoma and Merkel pathological groups with their pN tables, thymic TNM, and the GTN WHO score table are added.

## [2.2.44] - 2026-11-11

- Practice: melanoma and Merkel cell cases are marked on AJCC 8th pathological stage groups (IIIA to IIID for melanoma, IIIA and IIIB for Merkel), because the cases report sentinel node and dissection results.
- Practice: cases that cannot occur are no longer drawn. These include in situ disease with nodes or metastases, no primary with no nodes, oesophagectomy for T4b or M1 disease, and organs of the other sex.
- Practice: unresectable pancreatic, bile duct and ampullary cases are written as clinical staging, without a resection specimen.
- Practice: case text is written in full sentences. The breast sentinel node sentence, the NET grade stem and the prostate cT4 findings are corrected.
- Practice: the debrief rules for mesothelioma, salivary gland, p16-positive oropharynx and nasopharynx follow the current editions, and several treatment rows are updated (endometrial, cervix, colorectal, breast, HCC, NET, glioma, prostate, sarcoma, lymphoma).
- Practice: the testis case with more than five nodes under 2 cm now reports the node count from a retroperitoneal dissection (pN2). Clinical N is by size only, and the debrief rule says so.
- Staging: the testis N1 and N2 rows now give clinical N (by size) and pathological N (size, count of positive nodes and extranodal extension) separately, as in AJCC 8th.
- Practice: GIST recurrence risk is a new single-answer site.
- Practice: the two STAMPEDE links are corrected, trial names with commas link, and nine more trials link to their Evidence rows.
- Practice: rare sites have a minimum share of cases, keyboard shortcuts ignore Ctrl, Cmd and Alt and reach 20 options, and a wrong stage shows all of its rules.

## [2.2.43] - 2026-11-11

- Fix: the first switch to a module showed the previous module's page with "Loading …" over it (2.2.42). The page left is now kept under its own name, so each module opens as itself and returning restores the page left.
- Practice: six more trials in the debrief link to their Evidence rows (CALGB 140503, OVHIPEC-1, Perry 2017, Sargent pooled analysis, Zhang 2019, Chen 2021).

## [2.2.42] - 2026-11-10

- Evidence rows come from one data file, read by the sheet, the search and the maps, and stored once; after an Evidence publish a returning visit downloads about 0.7 MB instead of about 2.2 MB.
- The Watch list landing no longer builds the hidden trial table; a sheet opens with its rows drawn once.
- A view you leave is kept as it was and shown again at once when you come back.
- The service worker stores each file under its own hash and fetches only the files a release changed.
- Search prepares its index when the browser is idle, and reuses each unchanged module from the saved copy.
- Drugs: each drug is a ruled form, renal and hepatic doses as condition | dose rows, pharmacokinetics and evidence in one group.
- Tox: the opening page is one index of supportive care, irAE by organ and CTCAE classes with counts; each irAE page is one form with management by grade as a grid (grades across) on wide screens and one form per grade on phones.
- Acute: each emergency is one form, Act now as numbered rows at the top, then label | value rows.
- Back buttons on Tox and Acute pages are removed; the sidebar and the back icon do this.
- Search results are a ruled table: Name | Sheet and section | Phase · year, one band per module, a count line and one × that closes; the panel sits on the blue-grey ground.
- Four text sizes and one heading size; nothing under 11 px; no slanted text; buttons and fields use the page font; square corners throughout.
- Evidence detail forms stop at 900 px on wide screens; tabs and selects are at least 44 px high on phones.

## [2.2.41] - 2026-11-10

- Opens from storage: a repeat visit no longer waits for the network; a new release shows at the next open.
- Dark mode is charcoal (ground #1f2327, title block #181b1f, cells #272c31, bands #30363d) in place of near-black.
- Light mode greys are blue-grey throughout; the cream browser bar colour and the warm greys of the paper palette are gone.
- Text uses the two weights BIZ UDPGothic has, 400 and 700; buttons and fields use the page face.
- Montserrat and Inter are no longer shipped; the unused Evidence change log is no longer carried in the view.
- No tooltips on the sidebar or title-block icons; search shows nothing until a query is typed and "No matches" when nothing is found.
- Maps: the root block and step headings are blue-grey bands with a heavier rule; a tree map opens on its root and first branch at reading size.
- /algorithms/ is removed.

## [2.2.40] - 2026-11-08

- Staging is a main link under Evidence, in the sidebar's title block on desktop and at the top of the Sections sheet on phones; the Appendix keeps Drugs, Tox and Acute.
- Staging has two tabs, Tables and Practice (the former Drill, still at /drill/). Each cancer's tables carry a Practise cell for that cancer.
- Practice: the sidebar's tumour groups set which cancers are practised (on phones, a scope line above the case opens the same list); the case sits in the same left-aligned column as the tables, with the result and debrief beside it on wide screens; no dark bar in light mode.
- The Watch list's ruled tab style is one shared rule for every tab pair.

## [2.2.39] - 2026-11-08

- Drill: a sixth module in the Appendix with staging case vignettes, built from the same staging tables as the Staging module.
- In a drill case, Table opens that cancer in Staging; Back returns to the same case without advancing.
- Staging: Merkel cell carcinoma lists T0 (no evidence of primary tumour).
- Staging: oesophagus adds the clinical (cTNM) groups for squamous cell carcinoma and adenocarcinoma and the post-neoadjuvant (ypTNM) groups; Table in a drill case opens the matching table.

## [2.2.38] - 2026-11-01

- Circled arm letters are drawn with BIZ UDPGothic's own ⓐ–ⓩ.

## [2.2.37] - 2026-10-25

- Circled letters Ⓐ–Ⓩ return to the system's own glyphs; the faces added in 2.2.36 are removed.

## [2.2.36] - 2026-10-25

- Circled letters Ⓐ–Ⓩ are drawn in the text face, with the same circle, size and stroke as ①②.

## [2.2.35] - 2026-10-24

- The desktop sidebar is wider (300px), so sheet names fit on one line.
- On phones the top strip names the current place: the sheet, the Watch list or the module.
- In search, Enter opens the top result; the module filter row is gone.

## [2.2.34] - 2026-10-24

- A home icon opens the Watch list from any page: in the sidebar's top row after Forward, and first in the phone strip.

## [2.2.33] - 2026-10-24

- Evidence is the only main module: Staging joins Drugs, Tox and Acute in the Appendix, and the back arrow, now also on phones, returns to Evidence.
- Square-ended line icons, ℞ and ⚠ marks for Drugs and Tox, square sheet bullets and ▼ folds in the sidebar.
- References end in a link icon; update tags read ◆ Update and ◆ Earlier report.

## [2.2.32] - 2026-10-24

- Search ranks Evidence trials by the phase named in the study type ("Randomised clinical trial (phase III)"), as well as the earlier wording and bare phases.

## [2.2.31] - 2026-10-24

- In light mode the sidebar icons and the loader are blue-grey instead of black, matching the editor.

## [2.2.30] - 2026-10-24

- On desktop the Evidence and Staging links stay in place while the section list scrolls.

## [2.2.29] - 2026-10-24

- In light mode the top of the sidebar is blue-grey, the shade of the table header and section bands.

## [2.2.28] - 2026-10-24

- Every numeral uses the text face; the separate column digits are gone.

## [2.2.27] - 2026-10-24

- Evidence is set as a ruled form: the sheet table is fully ruled with shaded header and section bands, and an open trial shows its fields as label and value rows.
- Key findings show the conclusion first, then one row per result with its label.
- Staging, Drugs, Tox and Acute use the same ruled form.
- The sidebar holds the module links in a dark title block above a ruled section list.
- The site text face is BIZ UDPGothic; numbers in columns use the digits of BIZ UDGothic, which all share one width.

## [2.2.26] - 2026-10-11

- The sand in the hourglass loader fills the lower bulb with a level surface, without a peak in the middle.

## [2.2.25] - 2026-10-11

- The hourglass loader is one closed outline, without the caps reaching past the glass.

## [2.2.24] - 2026-10-11

- Browsers that kept the old cell icon after 2.2.23 now load the new document icon.

## [2.2.23] - 2026-10-11

- The app icon is now a document page, the file icon from the Evidence editor.
- The loading indicator is now an hourglass: sand runs into the lower bulb, then the glass turns over. It is drawn in the text colour, so it matches light and dark themes, and it stands still when the device asks for reduced motion.

## [2.2.22] - 2026-10-10

- On phones a touch that starts a scroll no longer greys the row, card or button under the finger. The grey appears only for a tap: after the finger has stayed still for a moment, or briefly once a quick tap lifts. A touch that stops a moving list shows nothing.

## [2.2.21] - 2026-10-05

- The Evidence Watch list PubMed tab matches the editor's: newest papers first under a header for each day PubMed added them, the rank ordering each day, and under All categories each paper's line starts with its tumour group. A congress abstract of the same trial is named on the paper's line instead of being listed again under Congress.

## [2.2.20] - 2026-10-04

- On phones every tappable row, card, link and button presses the same grey, with no colour or size change, and clears on release. Hover tints no longer stick after a tap.

## [2.2.19] - 2026-10-04

- No animation anywhere on the site: sidebar groups, the phone Sections drawer, trial rows, page and sheet changes, search, menus and the theme switch all change at once. The loader still appears while a page downloads.

## [2.2.18] - 2026-10-04

- On desktop, choosing a sheet no longer closes the other sidebar groups; its own group opens if it was closed. The phone Sections drawer still closes the other groups.

## [2.2.17] - 2026-10-04

- Tapping a sidebar group header opens or closes only that group, and nothing above it moves. Choosing a sheet in another group closes the other groups without motion.
- The phone Sections drawer fades in and out without sliding.

## [2.2.16] - 2026-10-04

- Sidebar groups slide open and closed; the phone Sections drawer fades in; a new Evidence sheet or Tox section fades in; global search fades in. None of this runs when the device asks for reduced motion.

## [2.2.15] - 2026-10-04

- The desktop sidebar is wider (276px), so every Evidence sheet name fits on one line.

## [2.2.14] - 2026-10-04

- Sidebar items sit indented under their group.

## [2.2.13] - 2026-10-04

- Opening a sidebar group closes the others, so one group is open at a time.

## [2.2.12] - 2026-10-04

- The Evidence sheet bar is removed.

## [2.2.11] - 2026-10-04

- An Evidence sheet has a bar under the masthead naming the sheet and the section in view; tapping it lists the sheet's sections with their trial counts and jumps to the one chosen.
- On a phone, an open trial's name stays at the top while its details are on screen; tapping it closes the trial and returns to its row.
- Search results with equal scores list Evidence trials by phase (III first), then newest year first.

## [2.2.10] - 2026-09-29

- The oncOS cell has a heavier ring and a larger nucleus, in the app icons and the loader. While a module loads, the nucleus now ticks round the cell in five quick steps instead of drifting.

## [2.2.9] - 2026-09-25

- Opening an Evidence search result now shows the entry on its own disease sheet instead of the all-sheets list.

## [2.2.8] - 2026-09-25

- Notes is archived: it is no longer in the sidebar, search or offline cache, and /notes/ links open Evidence.

## [2.2.7] - 2026-09-25

- While a module is still downloading, the animated oncOS cell and "Loading <module>…" show in place of a blank or silently dimmed page. Search shows the cell while it prepares its index. Both appear only after 150ms and hold still under reduced motion.

## [2.2.6] - 2026-09-24

- The Evidence changelog lists only newly added trials, by day. Updates, removals and trials that only moved sheet or were renamed are no longer shown.

## [2.2.5] - 2026-09-23

- Evidence and Staging subsection headers use the same grey as the changelog dates.

## [2.2.4] - 2026-09-23

- Hiding the sidebar stays hidden: the pointer left on the show icon no longer slides it straight back; hovering the icon again (after moving off it) still peeks.

## [2.2.3] - 2026-09-23

- Faster module switching: the tapped module highlights at once, the page is built without waiting for a fade-out, and it fades in over 120ms.

## [2.2.2] - 2026-09-23

- The Evidence landing is labelled CHANGELOG.

## [2.2.1] - 2026-09-23

- No blue focus highlights: clicking, tapping and typing never draw a ring (including around the search box and on a chosen entry). Tab and arrow-key navigation keep a neutral grey ring.

## [2.2.0] - 2026-09-23

- Evidence opens on a changelog of published edits: grouped by publish, one line per trial (added, removed, or the fields updated), last 30 days with older history on demand. The sidebar's "All trials" and Staging's "All cancers" rows are removed; clicking Evidence or Staging in the sidebar returns to that module's start.
- Every Evidence publish extends the changelog automatically; history since 19 July was seeded from the site's publish record.
- Staging pages drop the back button and large title; the edition stays as one line, and the T, N, M and stage-group tables read as a single column on desktop as on phone.
- Evidence and Staging subsection headers stand apart: brighter, with space above and a line beneath. On phone, Evidence rows are compact (name, phase and year on one line) and Staging rows match them.
- Fixed: on phone, opening Sections below the top of a page scrolled the top strip away with its button; the scroll lock now holds the page in place.
- Dark theme follows the Claude app's layers: the sidebar sits darker than the page.
- Trial data, staging definitions and search catalogues are unchanged.

## [2.1.0] - 2026-09-23

- Desktop lists now match the phone: no panels, rows on hairlines (Evidence, Staging, Acute, Tox lists, Drugs).
- Removed the "Clinical reference only" footers from every module in the app.
- Preserved all clinical payloads and search catalogues; views differ only by the removed footer.

## [2.0.2] - 2026-09-23

- Moved the desktop Appendix to the foot of the sidebar as a quiet disclosure that opens upward; the phone drawer uses the same muted treatment.
- Unified surfaces across modules: one 10px panel radius without shadows, the same top edge on every page, one landing-tile style for Notes and Tox, and one clinical footer size.
- Phone lists (Evidence, Staging, Acute, Tox) now run edge to edge on hairlines instead of inset rounded panels; fixed section rules running past their panels.
- Hid Acute's redundant single-column header; quieter borderless search filters and close button.
- Hyphens no longer widen under tabular figures (Inter font patch); digits are unchanged.
- Preserved all clinical payloads, views and search catalogues byte-for-byte.

## [2.0.1] - 2026-09-23

- Moved mobile Appendix below module sections as a collapsed disclosure; repaired navigation focus and enlarged mobile toolbar hit areas.
- Made Evidence and Notes respond to their available content width, retaining readable layouts beside the sidebar.
- Refined wide-desktop Acute and Drugs layouts, removed redundant Drugs panels and unified mobile Staging rows.
- Added arrow-key search navigation, a darker search backdrop and content-sized desktop search panels.
- Linked explicit existing source identifiers and related topics; corrected N/A chip contrast.
- Preserved all clinical payloads and search catalogues, including the latest Evidence Editor update from 33364d3.

## [2.0.0] - 2026-09-23

- Rebuilt the interface in the Claude app's design language: a single sidebar with Evidence and Staging, and Notes, Drugs, Tox and Acute under a collapsible Appendix; hide/show with hover-to-peek, back/forward and search in the sidebar. The home page is retired and the root opens Evidence.
- New palette in both themes: near-black and off-white grounds, neutral text, and blue links; Google Drive source links carry the Drive logo. Orange remains only on clinical risk colours (Tox grades, Acute urgency, warning status).
- Section navs start collapsed and open to the current item; tighter spacing throughout; every page fills the window; no frozen headers or table shadows.
- Evidence trials expand in place inside the table (desktop and phone); fixed Safari clipping of open trials after the page width changes; removed the phase/year filter controls (existing filtered links still work).
- Published pending Evidence Editor edits to MARBLE and RELEVENT (thymic carcinoma).
- Preserved all other clinical content, catalogues and source links.

## [1.6.2] - 2026-09-07

- Updated adjuvant CDK4/6 risk selection, treatment choice and sequencing from dated NCCN, ASCO and ESMO guidance.
- Clarified monarchE and NATALEE populations, survival analyses, toxicity and node-negative subgroup interpretation.

## [1.6.1] - 2026-09-06

- Show the study-title focus outline after keyboard interaction, while keeping automatic focus and pointer selection visually quiet.
- Preserve keyboard navigation, reading-state restoration and all clinical content.

## [1.6.0] - 2026-09-06

- Unified lookup in one header search, with clearer ranked results and module filters; retained cancer, phase and year filtering in the existing sidebar.
- Added stable record and section URLs, reliable Back/Forward and reading-state restoration across the suite.
- Improved mobile Notes outlines, Evidence reading, keyboard navigation, calculator labels and converter focus handling.
- Added recovery for missing entries, unavailable search and failed or cancelled page loads.
- Preserved current clinical content, catalogues and source links.

## [1.5.16] - 2026-09-01

- Published the independently curated Head & Neck SCC Evidence sheet.
- Replaced the governed population, treatment-arm, endpoint and key-finding cells across 22 rows from 30 independently accepted publication units.
- Restored the accepted EXTREME and TMC-I PDF links and preserved all other Evidence sheets and non-Evidence modules.

## [1.5.15] - 2026-08-31

- Published the independently curated Tumour-Agnostic Basket Trials Evidence sheet.
- Replaced the governed population, treatment-arm, endpoint and key-finding cells across 11 rows from 16 independently accepted source-bound dossiers.
- Preserved all source links, other Evidence sheets and non-Evidence modules.

## [1.5.14] - 2026-08-31

- Published the independently curated Nasopharyngeal Carcinoma Evidence sheet.
- Replaced the governed population, treatment-arm, endpoint and key-finding cells across 17 rows from 21 independently accepted source-bound dossiers plus one claim-scoped source limit.
- Preserved all source links, other Evidence sheets and non-Evidence modules.

## [1.5.13] - 2026-08-30

- Published the independently curated Bladder & UTUC Evidence sheet.
- Replaced the governed population, treatment-arm, endpoint and key-finding cells across 21 rows from 25 independently accepted source-bound dossiers.
- Preserved all source links, non-Bladder modules and unrelated concurrent workbook changes.

## [1.5.12] - 2026-08-30

- Published the independently curated Advanced & Locoregional HCC Evidence sheet.
- Replaced all governed population, treatment-arm, endpoint and key-finding cells from verified source-bound dossiers while preserving formal source-limit rows.
- Kept unrelated oncOS modules and user-owned shared-checkout changes outside the release.

## [1.5.10] - 2026-08-25

- Replaced the five Breast Notes chapters with the evidence-first, independently
  accepted editions covering histopathology, DCIS, early, neoadjuvant, and
  metastatic breast cancer.
- Preserved exclusive teaching ownership across the Breast suite and the exact
  canonical Google Docs-to-cache round trip for all five chapters.
- Published the completed Breast endpoint-register and evidence-curation work
  through the Notes layer without changing unrelated suite content.

## [1.5.9] - 2026-08-16

- Replaced the three lymphoma Notes chapters with the revised DLBCL, Hodgkin
  lymphoma, and indolent non-Hodgkin lymphoma editions.
- Preserved the failed Evidence-entry and whole-suite findings as an explicit
  force-release exception; publication does not convert those gates to PASS.
- Corrected the Google Docs writer so cache frontmatter is not inserted into
  canonical Docs and inherited paragraph-list formatting is cleared.

## [1.5.8] - 2026-08-14

- Restored the complete NLST and NELSON screening evidence to the Early and
  locally advanced NSCLC note, its canonical reader-facing home.
- Correctly attached NELSON's primary male analysis, exploratory women's
  analysis, and male-cohort CT-screening operating characteristics.
- Preserved single ownership across the Lung suite: Classification retains only
  its screening bridge, with no duplicated screening evidence section.

## [1.5.7] - 2026-08-14

- Standardized sibling-list presentation across all 17 Notes: each semantic
  group now uses ordinary bullets or evidence blocks consistently, never both.
- Preserved ordered versus unordered semantics across direct transitions, blank
  paragraphs and invisible figure markers, with suite-wide regression coverage.
- Kept every visible clinical token, section, link and citation unchanged while
  reducing 87 mixed visual list groups to zero.

## [1.5.6] - 2026-08-14

- Replaced the Notes pill-matrix navigation with a restrained nested desktop
  outline and an accessible in-flow mobile outline.
- Restored semantic multi-row tables and continuous numbered lists, with
  container-local overflow for wide tables on small screens.
- Increased article typography and heading hierarchy, constrained the reading
  measure, and rendered long evidence units as readable prose blocks.
- Corrected scroll-spy behavior so the active section, including terminal
  References, remains visible and announced across desktop and mobile.

## [1.5.5] - 2026-08-14

- Reorganized SCLC into decision-led evidence blocks and concise lists without
  changing its independently accepted clinical claims, figures or citations.
- Removed cross-note Lung duplication: Early/locally advanced now owns screening,
  Classification owns staging and structural interpretation, and Metastatic owns
  treatment outcomes.
- Improved long-note readability with a centred desktop reading measure and
  left-aligned, non-hyphenated mobile prose.

## [1.5.4] - 2026-08-14

- Rebuilt the metastatic NSCLC and SCLC Notes from the complete applied Lung
  evidence layer, with independent clinical QA and exact Google Docs round-trips.
- Added the evidence-bound small-cell transformation section from Marcoux et al.
  and restored the eight previously blocked SCLC studies after governed intake.
- Kept HARMONi withheld because no accessible primary publication and accepted
  dossier chain were available.

## [1.5.3] - 2026-08-12

- Moved authoritative external citations in all four colorectal Notes—including
  Molecular—out of running prose and into numbered bibliography superscripts.
- Deduplicated repeated exact source URLs to one bibliography entry and number;
  the six ESMO metastatic-guideline citations now resolve to a single entry.
- Added lossless external-reference Google Docs round-tripping and deterministic
  release checks that reject pasted citation-only linked labels.

## [1.5.2] - 2026-08-12

- Corrected colorectal Notes citation presentation so long author, protocol and
  comparison identities render as numbered bibliography superscripts instead of
  interrupting the clinical prose.
- Preserved every clinical claim, number, qualifier, trial identity and external
  reference through independent QA and exact canonical-Doc/cache round-trips.

## [1.5.1] - 2026-08-12

- Rebuilt the four colorectal Notes as evidence-verified, no-cuts chapters with
  clearer study-level bullets, shorter prose and explicit cross-note ownership.
- Added lossless canonical-Doc round-tripping for numbered trial references,
  ordinary links and nested lists; removed all YX attribution from the released
  colorectal chapters.

## [1.5.0] - 2026-08-12

- Added deterministic suite-wide search across Notes, Evidence, Staging, Drugs,
  Tox and Acute while preserving every module's existing local search.
- Added an offline IndexedDB search snapshot with checksum-verified, atomic
  catalogue updates and a memory fallback when browser storage is unavailable.
- Global results open the exact trial, note section, staging entry, drug,
  toxicity topic or oncological emergency.

## [1.4.15] - 2026-08-11

- Rebuilt the colorectal molecular, early-colon and advanced/metastatic notes
  from the applied evidence layer, with independent clinical QA and exact
  Google Docs round-trips.
- Removed inherited YX attribution from the three replacement chapters;
  unsupported source-note claims are withheld rather than published.

## [1.4.14] - 2026-08-11

- Replaced the six module disclaimer footers with concise, module-specific
  clinical-reference wording and removed the stale Radiopaedia attribution
  from the Staging footer.
- Centred the complete disclaimer block responsively across desktop and mobile.

## [1.4.13] - 2026-08-10

- Notes and Evidence use `Gastrointestinal`, `Thoracic` and `Lymphoma` consistently.
- Staging now mirrors the applicable Evidence categories, with dedicated Skin and Sarcoma sections; out-of-scope myeloma staging was removed.

## [1.4.12] - 2026-08-10

- Notes: landing cards now use Evidence-system headings (GI, Thoracic, Haematological and Skin), Tox's tracked full-caps title treatment, and no note-count line.

## [1.4.11] - 2026-08-09

- Notes: Early rectal cancer rebuilt from the complete source note without cuts, restructured to the DLBCL reference standard, independently QA-sealed, and round-tripped through its existing canonical Google Doc.

## [1.4.10] - 2026-08-09

- Notes: Colorectal group added — molecular pathology and genetics, localized colon cancer, early rectal cancer, and metastatic colorectal cancer, each sealed under two-round clinical QA and an exact Google Docs/cache round-trip.

## [1.4.9] - 2026-08-09

- Notes: Lymphoma group added — diffuse large B-cell lymphoma, Hodgkin lymphoma, and indolent non-Hodgkin lymphomas, each sealed after two-round adversarial QA.

## [1.4.8] - 2026-08-09

- Notes: Breast group added — five chapters (histopathology/receptors/staging, DCIS, early, neoadjuvant, metastatic), QA-sealed against 171 evidence rows + wiki synthesis.

## [1.4.7] - 2026-08-09

- Notes: Lung group added — four chapters (NSCLC classification/staging/molecular, early & locally advanced, metastatic, SCLC), QA-sealed and enriched from 145 evidence rows + wiki synthesis.

## [1.4.6] - 2026-08-09

- Notes: Melanoma rephrased under the phraseology/concision rules (scientific register, no fourth wall, direct phrasing); claim-preserving, diff-verified.

## [1.4.5] - 2026-08-09

- Notes: full-width note layout on desktop (wrapping section bar, justified hyphenated paragraphs).

## [1.4.4] - 2026-08-09

- Notes: Melanoma reformatted to revision-guide density (proportional paragraphs, bullets) under the new presentation rules; claim-preserving, diff-verified.

## [1.4.3] - 2026-08-09

- Notes moved to the first position in the home launcher and module navigation.

## [1.4.2] - 2026-08-09

- Notes: per-note References section compiled from the Evidence rows (citation text + PDF links); source-attribution and dropped-figure flags removed from the rendered page.

## [1.4.1] - 2026-08-09

- Notes: provenance chips removed from the rendered page (tokens remain in the backend as the verification record).

## [1.4.0] - 2026-08-09

### Added

- **Notes** — a sixth module, the suite's narrative layer. Tumour-group
  landing cards open a group's notes; a note renders with a sticky section
  index, and search spans every note's title and section headings. Trial names
  in the prose link straight to the trial's row in Evidence, and claims carried
  over from the source notes but not yet independently verified carry a small
  YX provenance badge.

## [1.3.9] - 2026-08-08

### Changed

- Acute drops its urgency grading display entirely: no urgency column, pills,
  or drawer dots. The underlying data field remains unrendered.

## [1.3.8] - 2026-08-08

### Fixed

- Sliding module indicator is pixel-exact with the tab it marks: stray drawer
  padding had widened the tabs to 40px under a 36px pill, and the pill now
  sizes itself from the live tab box.

## [1.3.7] - 2026-08-08

### Fixed

- Sliding module indicator no longer doubles with a static tint on the active
  tab; search field shows a single border on focus (ring removed).

### Changed

- Tox landing card titles use the launcher's tracked-uppercase label style.

## [1.3.6] - 2026-08-08

### Changed

- Beautification set: the masthead's active-module pill glides between tabs;
  the search field blooms wider on focus; section labels carry a trailing
  hairline suite-wide; dark mode gains a faint top glow and a machined edge
  on raised cards. Tox landing cards are titles only (counts removed).

## [1.3.5] - 2026-08-08

### Changed

- Hub and Tox landing cards drop their descriptor lines; Tox keeps the counts.

### Fixed

- Sign-in page synced to the functional-teal identity (it still carried the
  retired wordmark gradient and iris accent).
- Masthead module tabs no longer touch the search field in the 885-905px band.
- Evidence UPDATE tag aligned to the chip system's type metrics.

## [1.3.4] - 2026-08-08

### Changed

- Evidence uses desktop width: the trial table widens to 1280px (subtitles on
  one line, shorter rows), and on wide screens the trial card becomes a
  two-column composition -- Key findings as a reading column beside a rail of
  Population, Treatment arms, Endpoint and Reference.

## [1.3.3] - 2026-08-08

### Fixed

- Mobile stage tables no longer overflow when the stage column carries entity
  names instead of short codes (Adult diffuse glioma, appendiceal carcinoma)
  or unbreakable slash-joined definitions (lung): the column may wrap under
  640px, long tokens break, and stage blocks scroll as a seatbelt.
- Evidence detail cards regained their long-token wrap guard on phones (the
  rule had rotted onto a selector no longer in the markup).

## [1.3.2] - 2026-08-08

### Fixed

- Touch press feedback rebuilt: the native grey tap-highlight is disabled, and
  highlights are driven by press intent — they appear only after a brief still
  press (or on tap release), never while scrolling, land instantly and fade
  out softly; cards compress slightly while pressed.

## [1.3.1] - 2026-08-08

### Fixed

- Touch devices no longer show card/row highlights while scrolling: hover
  tints are pointer-only, with :active press feedback on selection instead.
- Hub module icon tiles restored to the accent teal.

## [1.3.0] - 2026-08-08

### Changed

- Functional-teal design language: the five per-module wavelength accents are
  retired for one clinical-teal accent that strictly marks actionable elements
  (links, active tab and nav, focus, buttons); all static accents are slate,
  and colour otherwise belongs to clinical semantics (CTCAE grades, urgency,
  status). Wordmark "OS" and app icons in solid teal.
- One chip system suite-wide: a shared 20px pill geometry with two finishes
  (outline for categorical facts, soft fill for semantic ones) across Evidence
  phase, Staging system, Tox facet and Acute urgency chips, with fixed widths
  so chip columns align.
- Staging system chips carry the system name only (AJCC, FIGO, IASLC/UICC...);
  edition detail stays in its own column and the full label in the detail view.
- Evidence trial subtitles sentence-cased with acronyms preserved; phase chips
  neutral; balanced detail-card columns. Home cards carry module descriptors;
  the desktop masthead names the active module.
- Light-theme status colours deepened to clear the 4.5:1 small-text floor;
  Tox grade ramp rebased onto the status family; dark-theme raised surfaces
  gain an edge ring.

## [1.2.0] - 2026-07-19

### Added

- Persistent oncOS One shell with hub routing across Evidence, Staging, Drugs, Tox and Acute.
- Accessible module headings, native interactive controls, labelled filters and semantic table metadata.
- Drawer focus management, keyboard containment and state announcements.
- Sticky Evidence and Staging headers with safe-area support.
- Visible keyboard focus treatment and coarse-pointer touch targets.

### Fixed

- Navigation race handling and stale-view cancellation.
- Root service-worker coexistence with the retired Algorithms module.
- Error-response caching and root-relative PWA asset paths.
- Dynamic theme and search bindings across shell mounts.
- Evidence and Staging mouse-only navigation, sorting and row activation.

### Optimised

- Warm-view preparation and view-transition work.
- Light-theme muted-text contrast.
- Drugs heading hierarchy without altering card presentation.

### Verification

- Shell regression contracts passed.
- All five modules passed desktop and 390 px browser QA with no horizontal overflow.
- Protected production was verified after deployment with no console errors.
