# Group_06

# Team Members

| Name | Email | Github Username |
|------|--------|----------------|
| Stebin George | sgeorge33@myseneca.ca | stebin1998 |
| Olivia Christy Kuitchoua Kewang | okuitchoua-kewang@myseneca.ca | Olivia2423 |
| Giuseppe Cosentino | gcosentino1@myseneca.ca | joeycose |
| Renata Toleugazina | rtoleugazina@myseneca.ca |  |


## Brief Description:
- StudyHub is an onlince platform that enables students to join or form study groups. Users will be able to find peers in their respective courses, form organizations or Study Hubs, and create schedules for potential meetups. This is an online collabaoration tool enabling students to achieve their highest potential within a course.

## Key Features
- Create and join course-specific study groups
- Schedule and manage study sessions
- Form academic organizations and  study hubs
- Real-time collaboration tools
- Course material sharing
- Progress tracking and analytics

## Technology Stack
### Frontend
- React.js 
- Material UI or Bootstrap 5

### Backend
- Node.js (package manager)
- Express.js (routing)

### Database
- MongoDB

### Authentication
- JWT (JSON Web Tokens) or AWS Cognito

### Deployment
- Frontend: Netlify (free tier)
- Backend: Render (free tier)
- Database: MongoDB Atlas (free tier)
- CI/CD: GitHub Actions

### Version Control
- Git & GitHub

## Setup
### Prerequisites
- Node.js (v14 or higher)
- MongoDB account (for Atlas)
- Acode editor like VSCode

## Acceptance Criteria
- All required sections are present.
- The writing is clear and provides a clear introduction of the project.
- The writing is free of typos and/or grammatical mistakes.

### Usage
- To use StudyHub, first sign up or log in to the platform using JWT or AWS Cognito authentication. Once logged in, you can search for or create a study group related to your course. After joining a group, you can view its members, activities, and upcoming study sessions. You can also create a schedule for a study session and invite peers to join. During the study sessions, group members can collaborate by sharing resources, notes, or simply discussing course-related topics to help each other succeed.

## Testing Criteria
Here’s a draft for the **Testing Criteria** section:

---

## Testing Criteria
- **Frontend Testing**: Ensure that the React components are functioning correctly by writing unit tests with Jest or React Testing Library. Verify that user interactions such as signing up, logging in, creating/joining study groups, and scheduling meetups work as expected.
  
- **Backend Testing**: Implement unit and integration tests for the backend APIs using testing frameworks like Mocha or Chai. Tests should cover endpoints for user authentication, study group creation, joining groups, managing schedules, and handling database interactions.

- **End-to-End Testing**: Perform end-to-end tests to ensure the full workflow of the application is working as expected. This includes creating a study group, joining it, scheduling a meetup, and collaborating during the study session. Tools like Cypress or Selenium can be used for this.

- **Test Coverage**: Ensure sufficient test coverage for all critical features. Aim for high coverage to minimize bugs and ensure reliability.

- **Error Handling**: Test for edge cases, such as invalid inputs, failed network requests, and incorrect data formats, to ensure the platform behaves gracefully in all situations.


