# Medical Record Quality Control Debate Learning Tool

Turn medical record quality control rule learning into a debate-style challenge game. One side plays "Writer" (residents) presenting typical defective records, the other plays "Reviewer" (QC department) spotting issues. Learners judge and view rule explanations. Progressive levels, timed scoring, suitable for department meetings training and self-study.

## Features

- **Debate Mode**: Defective and correct records alternate; judge correctness to earn points
- **Learning Mode**: Browse rule explanations, view defect vs correct writing comparisons
- **Challenge Mode**: Timed Q&A, 30s/question, 3 lives, consecutive correct answers trigger combo bonuses
- **Rule Engine**: Covers timing, mutual exclusion, and completeness rule categories
- **LLM Scenario Expansion**: AI-generated scenario descriptions supported (requires API Key configuration)
- **Progress Tracking**: Save learning records, support resume from last checkpoint
- **Result Export**: Support JSON, CSV, Markdown format export

## Tech Stack

- TypeScript / Node.js
- TUI interface (chalk + inquirer)
- Rule engine + LLM adapter

## Quick Start

```bash
# Install dependencies
npm install

# Run project
npm start

# Run tests
npm test

# Build
npm run build
```

## Project Structure

```
medical-debate-tutor/
├── src/
│   ├── types/          # Type definitions
│   ├── rules/          # Quality control rules implementation
│   ├── engine/         # Core engine (debate, scoring, templates)
│   ├── generator/      # Record generator
│   ├── ui/             # TUI interface
│   ├── api/            # LLM adapter
│   ├── utils/          # Utility functions
│   └── config/         # Configuration management
├── data/
│   └── scenarios/      # Scenario library
├── __tests__/         # Unit tests
└── README.md
```

## Usage

### Debate Mode

1. System presents a record with defects
2. Choose whether this record violates a quality control rule
3. Correct judgment earns 100 base points
4. Consecutive correct answers trigger combo multiplier (up to 3x)
5. Timeout wrong answer or wrong answer does not count toward combo

### Learning Mode

1. Browse by rule category (Timing / Mutual Exclusion / Completeness)
2. View rule details, examples, correct writing
3. Compare defective records with correct records
4. Take learning notes

### Challenge Mode

1. 10 questions per level, randomly selected
2. 30 seconds per question
3. 3 lives, game ends after 3 wrong answers
4. Skip deducts points but not lives

## Rule Categories

### Timing Rules

- Admission record completed within 24 hours
- Rescue record completed within 6 hours
- Death discussion completed within 24 hours
- Surgery record completed within 24 hours
- First progress note completed within 8 hours
- Consultation completed within 24 hours

### Mutual Exclusion Rules

- Diagnosis conflicts (e.g., pregnancy status vs prostate cancer diagnosis)
- Medication conflicts (same drug different dosages prescribed simultaneously)
- Order time contradictions (death time earlier than admission time)
- Progress note contradictions (descriptions inconsistent with surgery records)

### Completeness Rules

- Basic info required (name/age/ID/admission time)
- Diagnosis info required (primary/secondary diagnosis/coding)
- Missing signatures (physician/nurse/department head)
- Missing informed consent (surgery/anesthesia/special examinations)
- Record page completeness (admission record ≥3 pages)