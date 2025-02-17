<<<<<<< HEAD
# Group_06

# Team Members

| Name | Email | Github Username |
|------|--------|----------------|
| Stebin George | sgeorge33@myseneca.ca | stebin1998 |
| Olivia Christy Kuitchoua Kewang | okuitchoua-kewang@myseneca.ca | Olivia2423 |
| Giuseppe Cosentino | gcosentino1@myseneca.ca | joeycose |
| Renata Toleugazina | rtoleugazina@myseneca.ca | rtlgzn |


## Brief Description:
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
- Form academic organizations and  study hubs
- Real-time collaboration tools
- Course material sharing
- Progress tracking and analytics

## Technology Stack
**Frontend**:
- **React.js**: Dynamic and responsive UI development.
- **Tailwind**: Styling and component design for a consistent user experience.

**Backend**:
- **Node.js**: JavaScript runtime environment for server-side logic.
- **Express.js**: Web application framework for routing and middleware.

**Database**:
- **MongoDB Atlas**: Cloud-based NoSQL database for flexible and scalable data storage.

**Authentication**:
- **JWT (JSON Web Tokens)**: Secure user authentication.
- **AWS Cognito (optional)**: Managed authentication services for enhanced security.

**Version Control**:
- **Git & GitHub**: Collaborative version control for efficient project management.

**Deployment**:
- **Frontend**: Deployed via Vercel (free tier).
- **Backend**: Deployed via Render (free tier).
- **Database**: Hosted on MongoDB Atlas (free tier).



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

=======
# Getting Started with Create React App

This project was bootstrapped with [Create React App](https://github.com/facebook/create-react-app).

## Available Scripts

In the project directory, you can run:

### `npm start`

Runs the app in the development mode.\
Open [http://localhost:3000](http://localhost:3000) to view it in your browser.

The page will reload when you make changes.\
You may also see any lint errors in the console.

### `npm test`

Launches the test runner in the interactive watch mode.\
See the section about [running tests](https://facebook.github.io/create-react-app/docs/running-tests) for more information.

### `npm run build`

Builds the app for production to the `build` folder.\
It correctly bundles React in production mode and optimizes the build for the best performance.

The build is minified and the filenames include the hashes.\
Your app is ready to be deployed!

See the section about [deployment](https://facebook.github.io/create-react-app/docs/deployment) for more information.

### `npm run eject`

**Note: this is a one-way operation. Once you `eject`, you can't go back!**

If you aren't satisfied with the build tool and configuration choices, you can `eject` at any time. This command will remove the single build dependency from your project.

Instead, it will copy all the configuration files and the transitive dependencies (webpack, Babel, ESLint, etc) right into your project so you have full control over them. All of the commands except `eject` will still work, but they will point to the copied scripts so you can tweak them. At this point you're on your own.

You don't have to ever use `eject`. The curated feature set is suitable for small and middle deployments, and you shouldn't feel obligated to use this feature. However we understand that this tool wouldn't be useful if you couldn't customize it when you are ready for it.

## Learn More

You can learn more in the [Create React App documentation](https://facebook.github.io/create-react-app/docs/getting-started).

To learn React, check out the [React documentation](https://reactjs.org/).

### Code Splitting

This section has moved here: [https://facebook.github.io/create-react-app/docs/code-splitting](https://facebook.github.io/create-react-app/docs/code-splitting)

### Analyzing the Bundle Size

This section has moved here: [https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size](https://facebook.github.io/create-react-app/docs/analyzing-the-bundle-size)

### Making a Progressive Web App

This section has moved here: [https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app](https://facebook.github.io/create-react-app/docs/making-a-progressive-web-app)

### Advanced Configuration

This section has moved here: [https://facebook.github.io/create-react-app/docs/advanced-configuration](https://facebook.github.io/create-react-app/docs/advanced-configuration)

### Deployment

This section has moved here: [https://facebook.github.io/create-react-app/docs/deployment](https://facebook.github.io/create-react-app/docs/deployment)

### `npm run build` fails to minify

This section has moved here: [https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify](https://facebook.github.io/create-react-app/docs/troubleshooting#npm-run-build-fails-to-minify)
>>>>>>> 4607744 (Initialize project using Create React App)
