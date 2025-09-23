# StudyHub - Group_06

## Team Members

| Name | Email | Github Username |
|------|--------|----------------|
| Stebin George | sgeorge33@myseneca.ca | stebin1998 |
| Olivia Christy Kuitchoua Kewang | okuitchoua-kewang@myseneca.ca | Olivia2423 |
| Giuseppe Cosentino | gcosentino1@myseneca.ca | joeycose |
| Renata Toleugazina | rtoleugazina@myseneca.ca | rtlgzn |

## Brief Description

**StudyHub** is an online collaboration platform designed to enhance academic success by enabling students to join or form course-specific study groups. The platform facilitates seamless collaboration through features such as scheduling study sessions, sharing course materials, and real-time interaction tools.

### Detailed Features
- **Study Group Management**: 
  - Create or join study groups tailored to specific courses.
  - Manage group members and set participation limits.
- **Scheduling Tools**: 
  - Schedule study sessions with details such as date, time, and location (online or in-person).
  - Receive timely notifications for upcoming sessions.
- **Real-Time Collaboration**: 
  - Engage with group members through discussion boards.
  - Share study resources and view active participants in real time.
- **Course Material Sharing**: 
  - Upload and access shared notes and learning resources to support group study.
- **Progress Tracking and Analytics**: 
  - Monitor your study habits and participation within groups to improve academic outcomes.
- **Responsive Design**: 
  - A user-friendly interface optimized for both desktop and mobile devices.

## Key Features
- Create and join course-specific study groups
- Schedule and manage study sessions
- Form academic organizations and study hubs
- Real-time collaboration tools
- Course material sharing

## Technology Stack
**Frontend**:
- **React.js**: Dynamic and responsive UI development.
- **Bootstrap**: Styling and component design for a consistent user experience.

**Backend**:
- **Node.js**: JavaScript runtime environment for server-side logic.
- **Express.js**: Web application framework for routing and middleware.

**Database**:
- **MongoDB Atlas**: Cloud-based NoSQL database for flexible and scalable data storage.

**Authentication**:
- **JWT (JSON Web Tokens)**: Secure user authentication.
- **bcrypt**: Password hashing for enhanced security.

**Version Control**:
- **Git & GitHub**: Collaborative version control for efficient project management.

**Deployment**:
- **Frontend**: Deployed via Vercel (free tier).
- **Backend**: Deployed via Render (free tier).
- **Database**: Hosted on MongoDB Atlas (free tier).

## Getting Started

### Prerequisites
- Node.js (v14 or higher)
- npm or yarn
- MongoDB Atlas account

### Installation

1. Clone the repository:
```bash
git clone https://github.com/your-repo/studyhub.git
cd studyhub
```

2. Install dependencies:
```bash
npm install
```

3. Create a `.env` file in the root directory with:
```
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret_key
```

4. Start the development server:
```bash
npm start
```

The app will open at [http://localhost:3000](http://localhost:3000).

### Available Scripts

- `npm start` - Runs the app in development mode
- `npm test` - Launches the test runner
- `npm run build` - Builds the app for production
- `npm run eject` - Ejects from Create React App (irreversible)

## Project Status
Currently in **Semester 1, Sprint 4** - focusing on authentication system and study group management features.

## Acceptance Criteria

### User Registration & Authentication
- Users must be able to create an account using email and password
- Users must be able to login securely using their credentials
- Users must be able to log out of their account
- Users must be able to recover/reset their password
- Users must have a profile with basic academic information

### Study Group Management
- Users must be able to create a new study group
- Users must be able to specify course/subject for the study group
- Users must be able to set a maximum number of participants
- Users must be able to search for existing study groups
- Users must be able to join/leave study groups
- Group creators must be able to manage group members

### Scheduling
- Users must be able to create study sessions with date and time
- Users must be able to set session location (online/physical)
- Users must be able to view all upcoming study sessions
- Users must receive notifications for scheduled sessions
- Users must be able to RSVP to study sessions

### Group Interaction
- Users must be able to post messages in group discussion board
- Users must be able to share basic study resources
- Users must be able to view group member profiles
- Users must be able to see who's currently active in the group

### User Interface
- Application must be responsive on both desktop and mobile devices
- Application must have intuitive navigation
- Application must have consistent styling throughout
- Application must display appropriate loading states
- Application must handle and display errors appropriately

### Security
- All passwords must be securely hashed
- User sessions must be properly managed
- Private group data must only be accessible to group members
- API endpoints must be properly secured
- Form inputs must be validated and sanitized

### Performance
- Pages must load within 3 seconds
- Database queries must be optimized
- Application must handle multiple concurrent users
- Application must maintain responsiveness under load

### Technical Requirements
- Must be built using the MERN stack
- Must use responsive design principles
- Must follow proper coding standards and conventions
- Must include proper error handling
- Must be properly documented

## Usage
To use StudyHub, first sign up or log in to the platform using JWT authentication. Once logged in, you can search for or create a study group related to your course. After joining a group, you can view its members, activities, and upcoming study sessions. You can also create a schedule for a study session and invite peers to join. During the study sessions, group members can collaborate by sharing resources, notes, or simply discussing course-related topics to help each other succeed.

## Testing Criteria
- Unit tests for components and utilities
- Integration tests for API endpoints
- End-to-end tests for user workflows

## Deployment
- Frontend: Vercel (free tier)
- Backend: Render (free tier)
- Database: MongoDB Atlas (free tier)
