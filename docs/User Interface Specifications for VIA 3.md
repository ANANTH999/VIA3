![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.001.png) ![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.002.png)

**User Interface Specifications**

This document provides detailed guidance for designing and implementing the VIA 3 front‑end. It complements  the  Product  Requirements  Document  by  translating  user  journeys  into  layout specifications, component definitions and style guidelines. The goal is to ensure a coherent, accessible and brand‑compliant experience across all devices.

**1Design principles**

- **Clarity and hierarchy** – Present information in a clear hierarchy. Use typography, spacing and colour to guide the eye.
- **Consistency** – Reuse components and patterns so that users learn once and recognise them everywhere. Brand colours and fonts are applied consistently[ 1 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.003.png)
- **Accessibility** – Conform to WCAG2.1AA. Maintain colour contrast of at least 4.5:1 for body text and 3:1 for large headings[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.004.png)
- **Responsiveness** – Support desktop and tablet layouts. Use flexible grids that adapt to variable viewport sizes.
- **Progressive disclosure** – Hide advanced options behind “More…” controls; show essential actions first[ 3 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.005.png)
- **User empowerment** – Provide undo/redo, version history and preview capabilities. Avoid locking users into steps; allow them to control the sequence of actions (in a manual or “genie” mode).

**2Overall layout and navigation**

The application is structured around a left‑hand navigation bar and a main content area. The nav bar provides access to Projects, Brand Kits, Workshops, Patterns and Knowledge. The main content area displays dashboards, editors or management screens.

**2.1Layout grid**

- **Grid system** – Use a 12‑column fluid grid with 16px base margin and 24px gutter between columns. On small screens, collapse to 6 columns.
- **Breakpoints** – Define breakpoints at 640px (mobile), 1024px (tablet), and 1440px (desktop). Components adjust width and stack vertically at smaller breakpoints.
- **Safe areas** – Reserve a 64px top bar for global actions and status indicators.

**2.2Navigation bar**

- Width: 240px on desktop; collapses to icons (72px) on tablets.
- Links: Projects, Brand Kits, Patterns, Workshops, Knowledge, Settings.
- Each link has an icon and label. Active link uses the primary colour (#f9d749) as a left border highlight.
- Include a user avatar and dropdown at the bottom for profile and sign out.

**3Screen specifications**

**3.1Dashboard / Project list**

**Purpose:** Provide an overview of all projects. Users can create new projects, view status and perform quick actions.

- **Header** – Displays “My Projects”, a search bar (with type‑ahead) and a “New Project” button.
- **Project cards** – Each card is 360px wide and 240px tall. They display project name, type, status badge (colour coded: draft – grey; in\_review – orange; ready – green; exported – blue), last modified date and avatar chips for collaborators.
- **Pagination / infinite scroll** – Load more projects as the user scrolls. Provide filters for type and status.

**3.2Ingestion & classification screen**

**Purpose:** Allow users to upload source materials and view parsed results.

- **Upload area** – Drag‑and‑drop zone; displays accepted file types. Show progress bars and file thumbnails.
- **Ingestion queue table** – Columns: File name, type, pages/slides, status (processing, completed, failed), actions (re‑ingest, delete). Row height 56px. Use zebra striping for readability.
- **Classification summary** – After processing, show a summary panel listing detected frameworks, keywords and extracted metrics (e.g., top entities, sentiment scores).
- **Link to analysis view** – A button “Open Analysis” navigates to deeper analysis details.

**3.3Editor (Deck & Document creator)**

The editor is the heart of the interface. It uses a two‑pane layout: a **canvas pane** on the right and a **tool pane** on the left.

**3.3.1Canvas pane**

- **Size** – Fixed aspect ratio matching the slide orientation (16:9 or A4). Rendered at 80% of the available width; centred with white margins.
- **Background** – Use a light grey (#F7F7F7) canvas around the slide to distinguish editing area.
- **Blocks** – Represented as draggable/resizable rectangles with handles at corners. Selected block shows a blue outline and anchor points.
- **Guides** – Show snap lines when moving blocks to align to grid or other blocks.
- **Undo/redo** – Buttons appear above the canvas; keyboard shortcuts (Ctrl+Z, Ctrl+Y).
- **Zoom** – Provide 50%, 100%, 200% zoom levels with fit‑to‑width option.

**3.3.2Tool pane**

Divided into tabs: **Components**, **Properties**, **Brand**, and **QA**.

1. **Components tab** – Displays draggable components (Title & Body, Two‑Column, Image & Caption, Quote, KPI Tiles, Chart, Table, Sticky Note, Icon Card, Media). Each component tile shows an icon and name; clicking adds it to the canvas at a default position. Additional component categories include: Patterns (e.g., SWOT, Journey Map) and Custom Blocks.
2. **Properties tab** – Shows editable fields for the selected block: text content, font size, weight, alignment, colours (drawn from the brand palette), image upload and cropping. Numeric fields for position and size allow fine tuning. For charts, provide dropdowns to choose chart type (bar, line, pie, scatter) and data binding.
2. **Brand tab** – Displays brand colours and typography from the current brand kit. Users can change the active palette or upload a new kit. Ensure that all text and fills selected from here maintain contrast ratios[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.006.png)
2. **QA tab** – Shows a real‑time checklist of issues flagged by the QA service: placeholders, missing citations, insufficient contrast, too many words on a slide. Each item links to the problematic block; clicking an item focuses the block on the canvas. When all issues are resolved, the tab shows a green “Ready for export” message.

**3.4QA report & preview screen**

**Purpose:** Present the results of the QA service and allow users to walk through issues sequentially.

- **Header** – “Quality Report” with timestamp and summary (“3 issues remaining”).
- **Issue list** – Accordion list grouped by category (placeholders, citations, design, accessibility). Each item displays a short description and links to the slide/block.
- **Slide preview** – Shows the slide in question with highlighted problem areas. Use yellow overlay boxes for design/accessibility issues and red for content issues.
- **Fix suggestions** – For each issue, show recommended actions (e.g., “Add citation”, “Increase font size to at least 18pt”). Provide “Fix automatically” buttons where possible (e.g., inserting missing legal notices)[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.007.png)

**3.5Export modal**

**Purpose:** Configure export options.

- **Formats section** – Checkboxes for PPTX, PDF, HTML5, SCORM, Google Slides, Keynote, Word. Show tooltips explaining differences[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.008.png)
- **Range** – Option to export all slides, selected slides or specific ranges.
- **Destination** – Dropdown with export targets: download, Google Drive, Dropbox, Slack/Teams (requires integration set‑up). Display integration status and permission errors.
- **Metadata** – Text fields for title, author(s), keywords and abstract (used in PDF properties and doc metadata).
- **Progress bar** – After submission, show export progress and links to download once complete.

**3.6Workshop dashboard**

**Purpose:** Provide facilitators with real‑time control during a workshop.

- **Status bar** – Shows session code, timer and energy level gauge. Use colours (green → orange → red) to indicate engagement[ 5 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.009.png)
- **Slides list** – Thumbnail list of slides with navigation controls (next/previous). Facilitators can jump to any slide.
- **Participants panel** – Lists attendees with icons for current status (speaking, raising hand). Clicking a participant opens user details and allows promoting them to presenter.
- **Polls** – Create, launch and view poll results. Display question and bar charts for responses. Provide anonymity toggle.
- **Breakout controls** – Buttons to start breakouts, assign participants evenly or manually, set timers, broadcast messages and close rooms.
- **Whiteboard button** – Opens a collaborative whiteboard overlay. Tools: pen, highlighter, sticky note, shape, image upload. Save snapshots back to project.

**3.7Pattern and knowledge explorer**

**Purpose:** Allow users to browse and search patterns, frameworks and insights. [6](file:///home/oai/share/via-frs-comprehensive%203.0.md)![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.010.png)

- **Search bar** – Multi‑facet search with filters for categories (framework, chart, exercise), industries, tags and popularity.
- **Pattern cards** – Show name, description, thumbnail and usage count. Clicking opens detail view with sample slides and usage guidance.
- **Insight feed** – Stream of anonymised insights (strategies, metrics, outcomes) with filters for sector and timeframe[ 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.011.png)
- **Knowledge graph view** – Interactive force‑directed graph of concepts and patterns connected to the current project. Nodes are coloured by type; hovering shows details; clicking highlights connections.

**3.8Brand kit manager**

- **Brand overview** – Cards representing existing brand kits with names and colour chips. Include “Create new brand kit” button.
- **Editing page** – Four tabs: Colours, Fonts, Logos, Data‑viz palette. Each tab displays large swatches or previews. Users can adjust palettes using colour pickers or by extracting from an uploaded image. Show contrast ratios for each colour pair in real time[ 2 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.012.png)
- **Live preview** – Right side of the page shows sample slides updating automatically when colours or fonts change (Title slide, Agenda slide, Quote slide, KPI slide).

**4Component specifications**

Each UI component is defined by its default dimensions, spacing and responsive behaviour. Dimensions are given relative to a 100 × 56.25 grid (16:9), but implementation should compute actual pixel sizes based on screen width and chosen slide format.

**4.1Title & Body block**

- **Default size:** 60% width × 30% height. Positioned at (20%, 20%).
- **Heading:** Font size 32pt, bold; supports up to two lines before AutoFit triggers smaller sizes (down to 24pt).
- **Body:** Font size 20pt; line spacing 1.4; bullets use PptxGenJS bullet indentation with 12pt indent and 4pt spacing after each line. Maximum of 6 bullets before splitting to a new slide.
- **Colours:** Text uses theme’s primary text colour; bullets use a 10% darker shade. Body area has no fill; heading may use a translucent bar if brand design calls for it.

**4.2Two‑Column block**

- **Default size:** 90% width × 40% height. Positioned at (5%, 25%).
- **Columns:** Each column has 48% width with a 4% gutter. Use equal heights; text auto‑flows within each column.
- **Styling:** Headings for each column use 24pt bold; body text 18pt. Vertical alignment defaults to top. When adding images, maintain aspect ratio; cropping centre is applied by default.

**4.3KPI Tiles block**

- **Default size:** width 90%, height 20%. Positioned at (5%, 60%).
- **Tile count:** Up to four tiles per row; automatically wraps to next row. Each tile has equal width with 4% gutter.
- **Content:** Large numeric value (40pt bold), label (18pt semi‑bold) and optional trend icon. Background fill uses a 10% tint of the primary colour; corner radius 8px.
- **Variation:** If there are more than four KPIs, provide a “View all metrics” link that opens a modal.

**4.4Chart block**

- **Default size:** 80% width × 35% height. Positioned at (10%, 30%).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.013.png)![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.014.png)![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.015.png)
- **Data binding:** Accepts  labels ,  series and  type (bar, line, pie, scatter). Charts always include axis titles and a main title as required by the guidelines.
- **Colours:** Use the brand’s data‑viz palette. Provide accessible colourblind‑safe alternatives when generating charts.[ 4 ](file:///home/oai/share/via-frs-comprehensive%203.0.md).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.016.png)
- **Legends:** Appear at the bottom with 14pt font; wrap into multiple lines when necessary.

**4.5Sticky Note block**

- **Default size:** 30% width × 15% height. Positioned where the user drops it.
- **Design:** Rounded rectangle (12px radius) with coloured background (e.g., pastel yellow, blue, pink). Drop shadow (2px X/Y offset, 6px blur). Text uses 16pt font.
- **Interaction:** Clicking opens a rich‑text editor inline; double‑clicking toggles editing; supports drag and resize.

**4.6Icon Card block**

- **Default size:** 25% width × 20% height. Contains an icon (SVG; 40px square), a heading (20pt) and description (16pt). Cards align in a grid with 4% gutter.
- **Icon library:** Provide a search field that filters built‑in icons (Material, Lucide) or custom uploads. Icons automatically adopt the brand’s accent colour.

**5Style guide**

**5.1Typography**

- **Heading font:** Use the brand kit’s  heading font. Fallback to system sans‑serif (e.g., Inter, Arial).![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.017.png)
- **Body font:** Use the brand kit’s  body font. Fallback to system sans‑serif.
- **Scale:** Define a modular scale with base size 20pt for body text. Headings scale by 1.333 (H1: 36pt, H2: 28pt, H3: 24pt, H4: 20pt). Captions use 14pt.
- **Line length:** Keep text blocks between 50–80 characters per line. Auto‑break lines when exceeding width.

**5.2Colours**

Colours are defined by the active brand kit. If no brand kit is selected, use a default neutral palette (primary: #333333, secondary: #666666, accent: #f9d749, background: #ffffff).

- **Primary text colour:** Dark grey (#333333).
- **Secondary text colour:** Grey (#666666).
- **Accent colour:** Brand primary colour (#f9d749 in example).
- **Surface:** White (#ffffff) for panels; light grey (#F4F4F4) for canvas backgrounds.
- **Interactive elements:** Buttons use accent colour with white text; on hover, darken by 10%. Disabled buttons use 50% opacity.

**5.3Spacing & layout**

- **Base unit:** 8px. Use multiples (8, 16, 24, 32) for padding and margins.
- **Component spacing:** Outer margins of panels are 16px; internal padding is 12px.
- **Dividers:** Use 1px hairline (#E0E0E0) between sections.
- **Corner radius:** 8px on cards and modals. Blocks on slides can use 4px radius when the brand design calls for soft edges.

**6Frontend architecture**

**6.1Tech stack**

- **Framework:** React with functional components and hooks. Use TypeScript for type safety.
- **State management:** Use Context API for local state (e.g., selected block) and Redux Toolkit for global state (projects, slides, workshop sessions). Persist certain state slices to localStorage for offline continuity.
- **Styling:** Use Tailwind CSS configured with design tokens extracted from the active brand kit. Tailwind ensures consistent spacing, typography and colours.
- **Canvas rendering:** Use React‑Konva for the slide canvas. It wraps the HTML5 Canvas API and provides a declarative interface for drawing shapes, images and text. Snap lines and drag handles are implemented via custom hooks.
- **Rich text:** Use TipTap (built on ProseMirror) for editing text blocks. Custom extensions are added for citations (render as footnote markers), banned phrase detection and inline AI suggestions.
- **Forms & panels:** Use headless UI components (e.g., Radix UI) for modals, menus and lists; apply custom styling for brand compliance.

**6.2Accessibility considerations**

- **Semantic HTML** – Use appropriate HTML elements (e.g.,  <button> ,  <input> ). Where non‑semantic elements are used (e.g., canvas), ensure ARIA roles and labels are provided.![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.018.png)![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.019.png)
- **Keyboard navigation** – All interactive elements must be reachable via Tab; provide skip links to main content areas.
- **Screen reader support** – Provide alt text for images; describe icons and interactive controls. For slide editing, maintain an offscreen textual description of the slide structure that updates when blocks move.
- **Contrast and font sizes** – Check colours against WCAG2.1AA and adjust in real time ![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.020.png)2 . Minimum font size on slides is 18pt for body text and 24pt for headings, as mandated by QA rules.

**7Conclusion**

These UI specifications translate the high‑level functional requirements into concrete design and development guidance. Following this document will ensure a coherent and accessible user experience that aligns with the visual identity of each brand. As the product evolves, designers should update this specification to cover new components and interactions while adhering to the core principles outlined above. ![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.021.png)

[1 2 3 4 5 6 ](file:///home/oai/share/via-frs-comprehensive%203.0.md)via-frs-comprehensive 3.0.md![](Aspose.Words.54c5060b-00dc-4ce8-bac3-7b03681c2926.022.png)

<file:///home/oai/share/via-frs-comprehensive%203.0.md>
6
