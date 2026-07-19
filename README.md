# Takween | تكوين

![Takween](public/share-card.png)

**Arabic Islamic life skills, translated into daily behavior.**

Takween is a free Arabic progressive web app for individual students aged 12 to 16. It helps students move from knowing a value to practicing it through short learning steps, realistic decisions, explanatory quizzes, and seven-day challenges. Parents and teachers can support progress without seeing the student's private reflection.

- Live product: [tk-wen.web.app](https://tk-wen.web.app)
- Public school dashboard demo: [tk-wen.web.app/?demo=class](https://tk-wen.web.app/?demo=class)
- Credentials: none required for the guest experience or school demo

## Why Takween

As a former elementary school teacher, the founder observed a recurring gap: students often knew what good behavior looked like, but that knowledge did not always reach everyday decisions involving teachers, parents, peers, study, health, or screen time.

Takween connects values to behavior through a short sequence:

1. A situation from a teenager's life.
2. A realistic decision and its immediate and later consequences.
3. A documented Islamic source presented after the problem.
4. An application to a new situation.
5. A short quiz with a second attempt and an explanation.
6. A practical mission that can become a seven-day challenge.
7. A private reflection.
8. A closing action.

## What is built

- 6 learning journeys
- 30 complete learning steps
- 8 connected stages in every step
- 90 quiz questions with explanations
- 9 ready-made challenges, plus challenges created from lesson missions
- Student, parent, teacher, and administrator experiences
- Guest access and progress migration when an account is created
- A classroom dashboard with an optional aggregate behavior intervention
- A printable before-and-after report with cautious interpretation
- Full RTL support, dark mode, offline persistence, and 360-pixel mobile layouts

## Test the product

### Student experience

1. Open [tk-wen.web.app](https://tk-wen.web.app).
2. Select the guest option on the landing page.
3. Choose a concern from the discovery cards near the top of the student home.
4. Open a learning step and follow the decision, consequence, source, application, quiz, mission, reflection, and closing flow.
5. At the mission, try turning the action into a seven-day practice.

The interface is Arabic. The Devpost submission video provides an English walkthrough.

### School experience

Open the [public school dashboard demo](https://tk-wen.web.app/?demo=class). It uses fictional data and makes no Firestore read.

The demo shows class progress, one observable classroom behavior, a short aggregate baseline, during and after measurements, and a printable report. The report describes change as a signal, not proof that Takween caused it.

## Built with

- Vanilla HTML, CSS, and JavaScript
- Progressive Web App capabilities
- Firebase Authentication
- Cloud Firestore with offline persistence
- Firebase Hosting
- Firebase App Check integration
- Validated JSON content files
- Self-hosted Readex Pro and Amiri fonts
- Self-hosted SVG and icon assets

The application intentionally has no front-end framework, external CDN, or build pipeline. This keeps it lightweight and maintainable by a solo founder.

## How Codex and GPT-5.6 were used

Codex with GPT-5.6 was used as an engineering copilot during Takween's development. It worked inside the repository with project context, constraints, and verification requirements supplied through `AGENTS.md` and the project's product, architecture, decision, brand, and technical documentation.

Codex and GPT-5.6 supported the project in these areas:

- **Repository analysis:** tracing behavior across the single-page application, Firebase data paths, and separated JSON content files.
- **Scoped implementation:** proposing and applying small changes while preserving the existing vanilla JavaScript architecture and avoiding new runtime dependencies.
- **Privacy review:** checking reflection, roster, event, and report paths against the rule that student reflection text must never appear to a parent, teacher, report, or export.
- **Interaction design:** helping refine the decision-to-consequence flow, explanatory quiz behavior, lesson-to-challenge connection, personal growth view, and classroom intervention workflow.
- **Content quality controls:** validating the 30-step structure, quiz fields, source preservation, Arabic writing constraints, and the separation between authored content and documented Islamic sources.
- **Verification:** running syntax checks, content validation, diff checks, mobile-layout review, dark-mode review, and PDF render inspection.
- **Documentation:** maintaining implementation notes and preparing the Devpost project description and judge guide.

### Human direction and review

The founder remained responsible for the product vision, educational judgment, Islamic source approval, privacy boundaries, acceptance decisions, and manual Firebase deployment. AI output was reviewed before acceptance. Codex did not publish Firestore rules or change Firebase Console settings.

No real student data, student email addresses, or private reflection text was provided to Codex or GPT-5.6. The production product does not call an OpenAI model at runtime. Codex and GPT-5.6 were development tools, not a student-facing feature.

### Working method

Tasks were framed with four elements:

- Goal: the specific behavior or artifact needed.
- Context: the relevant code, product rules, and source documents.
- Constraints: privacy, Islamic-source, mobile, RTL, and maintenance boundaries.
- Done when: the checks and observable outcomes required before acceptance.

For example, a task involving student reflections required both an interface check and a data-path check. A visual change was not complete until it worked at 360 pixels, in RTL, and in dark mode. A content change was not complete until the JSON validator passed and documented Islamic-source text remained unchanged.

## Privacy by architecture

- Student reflections are stored separately from ordinary progress.
- Teachers and parents can see only whether a reflection was written, never its text.
- Class rosters are isolated from student-facing data.
- Printed reports contain no student email addresses.
- Analytics events contain identifiers and simple values, not free text or email addresses.
- Fonts and icons are self-hosted, so minors' data is not sent to third-party asset services.
- Classroom behavior measurement is aggregate and accepts no student names or free text.

## Repository map

- `public/index.html`: single-page application UI and logic
- `public/lessons.json`: 30 learning steps
- `public/tracks.json`: six learning journeys
- `public/challenges.json`: ready-made challenges
- `public/lesson-icons.json`: lesson-to-icon mapping
- `public/fonts/` and `public/icons/`: self-hosted assets
- `scripts/verify-lessons.js`: content integrity checks
- `Architecture.md`: technical overview and data boundaries
- `AGENTS.md`: durable repository instructions and safety constraints

## Verification

Validate the separated content files:

```bash
node scripts/verify-lessons.js
```

After modifying `public/index.html`, extract every inline script block and pass each block to `node --check`. Product changes are also reviewed at a 360-pixel width, in RTL, and in both light and dark modes.

## Evidence status

Takween is a working end-to-end product, but it does not claim proven educational impact. The planned five-student field test and classroom pilot have not yet been completed. The school intervention layer is built, but real classroom use requires final Firebase rules deployment verification by the founder.

Technical readiness is not the same as validated outcomes.

## Next milestones

1. Complete final Firebase deployment checks.
2. Run a supervised test with five students, including a return session after seven days.
3. Improve only problems that repeat across students.
4. Run a six-week pilot with one class in a private school in Muscat.
5. Produce the first evidence report and reach the first paying school customer.

The individual student platform will remain free.
