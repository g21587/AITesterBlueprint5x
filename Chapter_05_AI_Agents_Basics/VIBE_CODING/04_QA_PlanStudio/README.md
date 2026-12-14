# Test Plan Studio

One app with three tabs. Type a Jira ticket number and get a draft **Test Plan**, **Test Strategy**, or **Test Cases**. Every result is a draft that a QA person must review.

## What each folder is for

| Folder | What is inside |
|--------|----------------|
| `01_Design/` | The picture of how the page should look. |
| `02_Plan/` | The notes for each agent: a RICE POT job card (`RICEPOT_Prompt.md`) and a template. |
| `02_Plan/01_Test_Plan/` | Job card and template for the Test Plan tab. |
| `02_Plan/02_Test_Strategy/` | Job card and template for the Test Strategy tab. |
| `02_Plan/03_Test_Cases/` | Job card and template for the Test Cases tab. |
| `03_Implementation/` | The working app (React page + small Node server). See its own README to run it. |

## Good to know

- The app keeps its own copy of the three templates in `03_Implementation/src/backend/templates/`. If you change a template in `02_Plan/`, copy it there too.
- The app only **reads** from Jira. It never changes Jira.
- Secrets live in the repository-root `.env` (or in Vercel settings), never in this folder.
- This app was copied from `01_Intelligent_Test_Planning_AIAgent/03_Implentation`. That original is unchanged.
