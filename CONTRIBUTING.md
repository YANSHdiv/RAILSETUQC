# Contributing to RAILSETU

Thank you for contributing to RAILSETU.

## Local Setup
- **Backend**: Java 25 and Maven (`backend/pom.xml`)
- **Frontend**: Node.js and npm (`frontend/package.json`)

## Workflow
1. Create a feature or fix branch from `main`.
2. Keep backend (`backend/`) and frontend (`frontend/`) changes scoped and tested before opening a pull request.
3. Avoid committing environment files (`.env`), build outputs (`backend/target/`, `frontend/dist/`), or local IDE settings.

## Pull Request Checklist
- Confirm local backend and frontend builds pass before requesting review.
- Keep commit messages clear and scoped to the module changed.
- Update `README.md` if environment variables or startup commands change.
- Include brief testing notes in the pull request description.
