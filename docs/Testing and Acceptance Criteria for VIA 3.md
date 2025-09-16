<!--  -->

# Testing and Acceptance Criteria

This document outlines the testing strategy and acceptance criteria for the VIA  3 platform. It is organised by functional areas and aligns with the Product Requirements Document (PRD) and Functional Requirements Specifcation (FRS). The goal is to ensure that every requirement is verifable through one or more test cases. Developers and QA engineers should use these cases to drive unit tests, integration tests, end‑to‑end (E2E) tests and acceptance testing.

# 1 Test case format

Each test case is defned by:

• Test ID – Unique identifer (e.g., ING-001 ).

• Requirement – Reference to the FRS requirement(s).

• Description – What the test covers.

• Preconditions – Setup required before execution.

• Steps – Ordered list of actions to perform.

• Expected result – Observable outcome that must occur for the test to pass.

Where appropriate, include performance thresholds (e.g., latency &lt; 200 ms) and error tolerances.

# 2 Functional test suites

## 2.1 Ingestion tests


| Test ID  | Requirement  | Description  | Preconditions  | Ste  | psExpected result  |
| --- | --- | --- | --- | --- | --- |
| ING‑001 | FR‑022,<br>FR‑223 | Upload valid PDF  | User has a<br>project in<br>draft status  | Upl 10 <br>via pro {iding  | The ingestion service oad aaccepts the fle, stores MB PDFit in object storage, /updates the<br>jects/document table with status=processed}/and emits a <br>estFileIngested<br>event within 5 s |
| ING‑002 | FR‑022 | Upload<br>unsupported fle type  | Same as<br>above  | Upl .e  | Service rejects the fle oad awith HTTP 400 and<br>xe fleerror message<br>“Unsupported fle<br>type” |
| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| ING‑003 | FR‑022,<br>FR‑223 | Ingestion<br>queue<br>processing  | At least three fles are in <br>pending<br>status  | Wait for<br>ingestion<br>worker to<br>pick up<br>fles  | Each fle status<br>transitions to <br>processed or <br>failed ; queue<br>length decreases to<br>zero within 60 s |
| ING‑004 | FR‑023 | Chunk<br>creation and classifcation  | A PDF with 30 pages is<br>uploaded  | Inspect DB and vector<br>store after<br>processing  | 30 ContentChunk<br>nodes are created,<br>each with<br>embeddings;<br>classifcation tags are stored in document<br>metadata  |


<!-- 1 -->

## 2.2 Analysis and knowledge management tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected<br>result  |
| --- | --- | --- | --- | --- | --- |
| ANL‑001 | FR‑041,<br>FR‑037 | Keyword<br>extraction  | At least one<br>document is<br>processed  | Call analysis<br>endpoint to<br>retrieve<br>keywords  | Returns a<br>list of top<br>keywords<br>and key<br>phrases;<br>keywords<br>are stored<br>in Neo4j<br>and<br>associated<br>with the<br>document  |
| ANL‑002 | FR‑161–<br>FR‑168 | Pattern mining  | The system<br>has ≥ 10<br>completed<br>projects with patterns and<br>outcomes  | Run the<br>knowledge<br>mining job  | New <br>Insight<br>nodes are<br>created<br>linking<br>concepts to patterns;<br>anonymised metrics are stored1  |
| ANL‑003 | FR‑169 | Concept<br>recommendations  | A project<br>contains<br>patterns and content  | Request related concepts via /<br>graphs/<br>{project_id}/concepts  | Returns a<br>list of<br>connected concepts<br>sorted by<br>relevance;<br>each<br>concept has at least one supporting content<br>node  |


<!-- 2 -->

## 2.3 Generation tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| --- | --- | --- | --- | --- | --- |
| GEN‑001 | FR‑031–<br>FR‑035 | Outline<br>generation  | A project has<br>ingested<br>documents  | Call /<br>projects/<br>{id}/<br>outline with desired output type<br>(presentation)  | The service<br>returns a nested JSON structure<br>with sections<br>and slides. Each slide has a<br>recommended<br>pattern and<br>objectives  |
| GEN‑002 | FR‑109,<br>FR‑114 | Critique and<br>improvement  | A user<br>provides draft text  | Call the <br>critique<br>endpoint of<br>the generation service  | Response<br>contains a list of issues (e.g., logic gaps, tone) and<br>suggestions2  |
| GEN‑003 | FR‑110 | Rephrasing  | Provide a<br>paragraph of text  | Call the <br>rephrase<br>endpoint  | Returns the text rewritten with<br>improved clarity and tone;<br>original meaning preserved  |
| GEN‑004 | FR‑107 | Outline<br>adjustment  | User rejects a suggested<br>pattern  | Update outline via API; call /<br>projects/<br>{id}/<br>generate  | Generation<br>service respects user changes<br>and populates<br>slides<br>accordingly  |


<!-- 3 -->

## 2.4 Visual design and brand tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| --- | --- | --- | --- | --- | --- |
| VIS‑001 | FR‑038,<br>FR‑155 | Brand<br>application  | Brand kit with<br>colours and<br>fonts is<br>associated with<br>a project  | Generate a slide via<br>generation service  | Generated slides<br>use the brand’s<br>primary colours for titles, secondary<br>colours for body<br>text, and prescribed fonts; logos appear in designated<br>positions  |
| VIS‑002 | FR‑040 | Template<br>remix  | A slide exists in the project  | Request a<br>remix from the visual<br>design<br>service  | Response includes<br>alternate layouts<br>and chart<br>suggestions that ft within the same<br>content but use<br>diferent spatial<br>arrangements  |
| VIS‑003 | FR‑149 | Image<br>contrast<br>check  | A user inserts<br>an image with<br>text overlay  | Run QA  | QA fags the slide if overlay text does<br>not meet 4.5:1<br>contrast; suggests<br>darker overlay or<br>colour adjustment  |


## 2.5 Quality assurance tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| --- | --- | --- | --- | --- | --- |
| QA‑001 | FR‑141,<br>FR‑152 | Placeholder<br>detection  | A draft slide<br>contains<br>“[TODO]” text  | Call /<br>projects/{id}/qa-<br>check  | Response <br>is_pass = <br>false and issues include<br>“placeholder<br>detected on slide X, block Y”3 |
| QA‑002 | FR‑153 | Citation<br>coverage  | A draft slide<br>contains<br>factual<br>sentences<br>without<br>citations  | Run QA  | Response<br>includes citation<br>issues and<br>suggests<br>inserting<br>citations; after<br>citations are<br>added, re‑runningQA results in <br>is_pass = <br>true  |
| QA‑003 | FR‑156 | Colour<br>contrast<br>compliance  | A slide uses<br>light text on a<br>light<br>background  | Run QA  | Response fags<br>the colour<br>contrast issue;<br>providing darker colours resolves<br>the problem  |
| QA‑004 | FR‑155,<br>FR‑159 | Brand<br>compliance<br>and<br>completeness  | Slide uses<br>unapproved<br>colours or<br>missing legal<br>notice  | Run QA  | Response<br>includes brand<br>issues and<br>missing legal<br>footnote; after<br>corrections QA<br>passes  |


<!-- 4 -->

## 2.6 Export tests


| Test ID  | Requirement  | Description  | Preconditions  | Step  | s  | Expected result  |
| --- | --- | --- | --- | --- | --- | --- |
| EXP‑001 | FR‑181 | PPTX<br>export  | A project is<br>marked ready for export  | Call {idwith for  | /projects/}/export<br> <br>mat=[pptx] | Export job<br>completes;<br>download link returns a PPTX that opens<br>without errors in PowerPoint;slide count<br>matches<br>project; all<br>images and<br>fonts embed<br>correctly4  |
| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Steps  | Expected result  |
| EXP‑002 | FR‑182 | PDF export with<br>bookmarks  | Ready project  | Export to PDF  | Export to PDF  | PDF includes<br>bookmarks for each slide, table of contents and proper<br>compression;<br>fle size &lt; 5 MBper 50 slides  |
| EXP‑003 | FR‑187–<br>FR‑194 | Google<br>Slides<br>export  | Ready project;user has<br>connected<br>Google<br>account  | Export to Google<br>Slides  | Export to Google<br>Slides  | A new<br>presentation<br>appears in the<br>user’s Google<br>Drive with<br>correct<br>formatting;<br>fonts are<br>substituted<br>appropriately;<br>slide masters<br>are applied  |
| EXP‑004 | FR‑195–<br>FR‑200 | SCORM<br>export  | Project<br>includes<br>knowledge<br>checks  | Export to SCORM  | Export to SCORM  | ZIP package<br>validates<br>against SCORM 1.2 or 2004;<br>LMS can import and track quiz<br>scores  |


<!-- 5 -->

## 2.7 Workshop & real‑time tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| --- | --- | --- | --- | --- | --- |
| WS‑001 | FR‑121,<br>FR‑134 | Workshop<br>creation  | User schedules<br>a session  | Call POST /<br>workshops  | Workshop record created; invites<br>generated;<br>participants can join using session code  |
| WS‑002 | FR‑127 | Energy<br>tracking  | A workshop is<br>ongoing with<br>≥ 5<br>participants  | Collect<br>energy scores via reactions  | Energy curve<br>updates in<br>facilitator<br>dashboard in<br>near real time;<br>high activity<br>triggers green<br>zone, low triggers red zone5  |
| WS‑003 | FR‑129 | Poll<br>management  | Session is<br>active  | Create a poll<br>and submit<br>votes via API  | Vote counts<br>update live;<br>results display<br>properly;<br>anonymity<br>respected  |
| WS‑004 | FR‑132 | Breakout<br>rooms  | Participants<br>join a<br>workshop  | Start<br>breakout<br>rooms  | Participants<br>move to<br>sub‑rooms;<br>timers display;<br>closing rooms<br>returns<br>participants to<br>main room within 5 s |
| WS‑005 | FR‑137 | Whiteboard<br>and<br>annotations  | Active<br>workshop  | Open<br>whiteboard;<br>draw and<br>place sticky<br>notes  | All participants<br>see updates in<br>real time;<br>drawings are<br>saved as assets in the project  |
| WS‑006 | FR‑140 | Hybrid<br>support  | Workshop<br>includes online and in‑person<br>users  | Launch<br>session  | Remote<br>participants see<br>live slides;<br>in‑person<br>facilitators can<br>annotate slides<br>with stylus;<br>updates<br>synchronise to<br>remote attendees  |


<!-- 6 -->

## 2.8 Non‑functional tests


| Test ID  | Requirement  | Description  | Preconditions  | Steps  | Expected result  |
| --- | --- | --- | --- | --- | --- |
| PERF‑001 | FR‑223 | Presentation generation<br>time  | Completed<br>outline ready<br>for generation  | Call /<br>projects/{id}/<br>generate  | Response<br>returns within<br>3 min for a<br>20‑slide deck;<br>CPU usage<br>remains below<br>80 % on average  |
| PERF‑002 | FR‑224 | Horizontal<br>scaling  | Deploy<br>generation<br>service with<br>HPA (min 3,<br>max 10<br>replicas)  | Simulate<br>1 000<br>concurrent<br>generation<br>requests  | Cluster scales<br>out; average<br>response time<br>remains within<br>acceptable<br>range; no errors returned3  |
| RELI‑001 | FR‑225 | Fault<br>tolerance  | Take down one instance of the QA service<br>during<br>processing  | Send QA<br>requests  | Remaining<br>replicas handle<br>requests; no<br>user‑visible<br>errors; failed<br>pod restarts<br>automatically  |
| SEC‑001 | FR‑216,<br>FR‑218 | Role<br>enforcement  | User with<br>viewer role  | Attempt to<br>POST /<br>projects  | Response 403<br>Forbidden;<br>viewer cannot<br>create a project  |
| ACC‑001 | FR‑156 | Accessibility<br>compliance  | Create a<br>project with<br>provided brand kit  | Run axe‑coreaccessibility<br>scan on<br>generated<br>HTML<br>preview  | No critical<br>accessibility<br>issues (ARIA<br>roles, labels,<br>contrast) are<br>detected  |


<!-- 7 -->

# 3 Acceptance criteria summary

For each feature cluster, the following conditions must hold for acceptance:

• Ingestion – Supports all specifed fle types; gracefully rejects unsupported types; processes within defned performance limits.

• Analysis/Knowledge – Extracts and stores metadata; populates vector and graph stores; returns meaningful insights.

• Generation – Produces outlines and drafts that adhere to narrative frameworks; supports user modifcations; responds with critique, rephrasing and translations.

• Visual/Brand – Applies brand kits consistently; ofers viable remix options; enforces contrast and design rules.

• Quality Assurance – Flags all placeholders and citation gaps; measures contrast and font sizes;ensures legal and brand compliance.3

• Export – Generates documents that open without errors in target programs; includes metadata and bookmarks; integrates with cloud storage and LMS systems.4

• Workshop – Enables scheduling, joining, polling, breakout and whiteboard features; tracks engagement and produces analytics.5

• Non‑functional – Meets performance SLAs (latency, throughput); scales horizontally; remains available under failure scenarios; enforces security and accessibility standards.

<!-- 8 -->

# 4 Testing strategy

Implement automated tests at multiple layers:

• Unit tests – Use frameworks like PyTest/Jest for service logic. Cover business rules, parsing and transformation functions. Aim for ≥ 80 % code coverage.

• Integration tests – Spin up services with test databases; test API endpoints and event fows. Use TestContainers to emulate external dependencies (Neo4j, Chroma).

• End‑to‑end tests – Use Cypress or Playwright to script user fows through the UI. Mock out LLM calls for determinism.

• Performance tests – Use Locust or k6 to simulate concurrent users and measure API latencies and error rates. Stress test autoscaling by gradually increasing load.

• Security tests – Run static analysis (bandit, semgrep), dynamic application security testing (OWASP ZAP), and penetration tests. Validate OWASP Top 10 compliance.

• Accessibility tests – Integrate axe‑core into CI to catch issues early. Manually test with screen readers.

• User acceptance testing – Conduct hands‑on sessions with end‑users (consultants, designers,facilitators) to validate workfows and gather feedback. Evaluate satisfaction, learnability and error rates.

# 5 Conclusion

The test cases and acceptance criteria defned here ensure that the VIA 3 platform not only meets its functional requirements but also delivers a robust, secure and accessible experience. Teams should treat this document as a living asset; as new features are added or requirements change, update the test suites and acceptance criteria accordingly. Automated testing combined with user feedback will drive continuous improvement and confdence in the quality of the product. 

12345 via-frs-comprehensive 3.0.md

fle:///home/oai/share/via-frs-comprehensive%203.0.md

<!-- 9 -->

