
# StudyHub - Team Working Agreement

## Team Members

| Name                            | Email                                      | GitHub Username |
| ------------------------------- | ------------------------------------------ | --------------- |
| Stebin George                   | sgeorge33@myseneca.ca                      | stebin1998      |
| Olivia Christy Kuitchoua Kewang  | okuitchoua-kewang@myseneca.ca              | Olivia2423      |
| Giuseppe Cosentino              | gcosentino1@myseneca.ca                    | joeycose        |
| Renata Toleugazina              | rtoleugazina@myseneca.ca                   | rtlgzn          |

## Meeting Schedule

- **Regular team meetings:** Weekly on Friday at 8:50 AM
- **Stand-up meetings:** Teams
- **Sprint planning:** Bi-weekly before each sprint cycle
- **Sprint retrospectives:** After each sprint to discuss improvements

# Weekly Action Plan – StudyHub (16 Weeks)

| **Week** | **Focus** | **Tasks / Functions to Implement** | **Notes** |
|----------|-----------|------------------------------------|-----------|
| **Week 1** | Project Kickoff & Setup | - Finalize requirements<br>- Create GitHub repo & assign roles<br>- Set up project structure (React + Node)<br>- Install dependencies (Tailwind, Express, MongoDB, etc.) | Confirm everyone's dev environment is working |
| **Week 2** | Design Planning | - Draft wireframes for UI<br>- Create flow diagrams for user actions<br>- Design database schema | Use tools like Figma or Whimsical |
| **Week 3** | Authentication System | - Build registration & login APIs<br>- Hash passwords with bcrypt<br>- Add JWT-based session management | Use middleware to protect routes |
| **Week 4** | Basic Frontend Auth | - Build auth pages (Login/Signup)<br>- Connect to backend<br>- Redirect based on auth state | Store token in `localStorage` or cookies |
| **Week 5** | Profile Management | - User profile creation/edit<br>- Add academic info fields<br>- Backend routes for profile CRUD | Include form validation |
| **Week 6** | Study Group CRUD | - Create study group model<br>- Group creation UI<br>- Join/leave groups<br>- Search groups by course | Add participation limit logic |
| **Week 7** | Group Management | - Admin controls (kick, approve users)<br>- Group detail view page<br>- Backend endpoints for management | Ensure role-based access |
| **Week 8** | Midpoint Check & Testing | - Manual test all existing features<br>- Fix UI bugs<br>- Merge feature branches<br>- Write unit tests for auth & group | Code cleanup and comments |
| **Week 9** | Scheduling Tools | - Create study session model<br>- Add session form<br>- RSVP to sessions<br>- View upcoming sessions | Use date/time pickers for better UX |
| **Week 10** | Notifications System | - Notification schema<br>- Notify members when session is created/updated<br>- View notifications | Optional: Add email notification |
| **Week 11** | Discussion Boards | - Group discussion component<br>- Post/edit/delete messages<br>- Backend for storing messages | Socket.io (optional later) |
| **Week 12** | Course Materials Sharing | - Upload/download files (Multer or AWS S3)<br>- Link files to groups<br>- Display previews | Validate file types |
| **Week 13** | Activity Tracking | - Track user group activity<br>- Show progress/stats per user<br>- Group-level analytics | Charts with libraries like Chart.js |
| **Week 14** | UI Polishing & Responsiveness | - Tailwind styling audit<br>- Mobile layout improvements<br>- Error/loading states UI<br>- Theme consistency | Lighthouse test for UI performance |
| **Week 15** | Final Testing & QA | - Full walkthrough testing<br>- Catch edge cases<br>- Backend load testing<br>- Fix critical bugs | Peer test each other’s flows |
| **Week 16** | Deployment & Presentation | - Final deployment to Vercel/Render<br>- Prepare demo & slides<br>- Submit documentation<br>| Confirm backend/frontend/database connected |


## Communication

- **Team collaboration:** Teams
- **Video meetings:** Teams
- **Code review discussions:** GitHub PR comments
- **Emergency contact:** Teams

### Response Expectations
- During work hours (9 AM - 5 PM EST): Within 2 hours
- Outside work hours: Next business day
- Emergency issues: Within 1 hour during work hours

## Role Assignments
- Project Manager: Responsible for sprint planning, ensuring tasks are well-defined, and maintaining timelines
- Technical Lead: Ensures that the technical aspects of the project meet quality standardsa and reviews the code
- Frontend Lead: Oversees the user interface design and ensures accessibility, responsiveness, and usability
- Backend Lead: Handles database design, API developemtn, and server-side logic
- Documentation Lead: Makes sure each updates made are documented and associated to a PR

## Escalation Process
- First Level: Team members should discuss issues directly with each other and attempt to resolve them
- Second Level: If unresolved, the team lead should be contacted to mediate.
- Final Level: If further escalation is needed, the issue will be taken to the instructor

## Development Practices
### Git Workflow
- Main branch: Production-ready code
- Develop branch: Integration branch
- Feature branches: feature/[feature-name]
- Bug fix branches: bugfix/[bug-description]
- Release branches: release/[version]

### Code Review Process
1. Create Pull Request with detailed description
2. Request review from at least 2 team members
3. Address all comments and suggestions
4. Obtain approval from minimum 2 reviewers
5. Merge only when CI/CD pipelines pass

### Task Management
- Use GitHub Projects for task tracking
- Update task status daily to reflect progress
- Add detailed descriptions and acceptance criteria for each task
- Link PRs to respective issues

## Quality Standards
- Discuss the issue directly with involved parties.
- If unresolved, escalate to the team lead.
- If still unresolved, escalate to the project advisor.
- Document decisions and outcomes.

## Conflict Resolution
1. Each team member is expected to contribute equally to coding, documentation, and testing.
2. Code reviews should be completed within 24 hours of submission.
3. Meetings should begin with a brief recap of the previous discussion and progress updates.
4. Constructive feedback is encouraged, and all concerns should be addressed professionally.

## Agreement Updates
- Review working agreement monthly
- Any team member can propose updates to the working agreement
- Changes require unanimous approval from all team members
- A change log will be maintained within this document
