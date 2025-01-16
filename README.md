# Group_06

# Team Members

| Name | Email | Github Username |
|------|--------|----------------|
| Stebin George | sgeorge33@myseneca.ca | stebin1998 |
| Olivia Christy Kuitchoua Kewang | okuitchoua-kewang@myseneca.ca | Olivia2423 |
| Giuseppe Cosentino | gcosentino1@myseneca.ca | joeycose |
| Renata Toleugazina | rtoleugazina@myseneca.ca | rtlgzn |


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

### Version Control
- Git & GitHub

## Setup
### Prerequisites
- Node.js (v14 or higher)
- MongoDB account (for Atlas)
- Acode editor like VSCode



# StudyHub - Acceptance Criteria

## User Registration & Authentication
- Users must be able to create an account using email and password
- Users must be able to login securely using their credentials
- Users must be able to log out of their account
- Users must be able to recover/reset their password
- Users must have a profile with basic academic information

## Study Group Management
- Users must be able to create a new study group
- Users must be able to specify course/subject for the study group
- Users must be able to set a maximum number of participants
- Users must be able to search for existing study groups
- Users must be able to join/leave study groups
- Group creators must be able to manage group members

## Scheduling
- Users must be able to create study sessions with date and time
- Users must be able to set session location (online/physical)
- Users must be able to view all upcoming study sessions
- Users must receive notifications for scheduled sessions
- Users must be able to RSVP to study sessions

## Group Interaction
- Users must be able to post messages in group discussion board
- Users must be able to share basic study resources
- Users must be able to view group member profiles
- Users must be able to see who's currently active in the group

## User Interface
- Application must be responsive on both desktop and mobile devices
- Application must have intuitive navigation
- Application must have consistent styling throughout
- Application must display appropriate loading states
- Application must handle and display errors appropriately

## Security
- All passwords must be securely hashed
- User sessions must be properly managed
- Private group data must only be accessible to group members
- API endpoints must be properly secured
- Form inputs must be validated and sanitized

## Performance
- Pages must load within 3 seconds
- Database queries must be optimized
- Application must handle multiple concurrent users
- Application must maintain responsiveness under load

## Technical Requirements
- Must be built using the MERN stack
- Must use responsive design principles
- Must follow proper coding standards and conventions
- Must include proper error handling
- Must be properly documented

## Usage
- To use StudyHub, first sign up or log in to the platform using JWT or AWS Cognito authentication. Once logged in, you can search for or create a study group related to your course. After joining a group, you can view its members, activities, and upcoming study sessions. You can also create a schedule for a study session and invite peers to join. During the study sessions, group members can collaborate by sharing resources, notes, or simply discussing course-related topics to help each other succeed.

## Testing Criteria
- Not Applicable Yet. 

## Deployment
- Frontend: Netlify (free tier)
- Backend: Render (free tier)
- Database: MongoDB Atlas (free tier)

