// In-memory storage for sessions
const sessions = [];

exports.createSession = (req, res) => {
  const { groupId, date, time, location } = req.body;

  const newSession = { id: Date.now(), groupId, date, time, location };
  sessions.push(newSession);

  res.status(201).json(newSession);
};

exports.getSessions = (req, res) => {
  const groupSessions = sessions.filter(session => session.groupId === parseInt(req.params.groupId));
  res.status(200).json(groupSessions);
};
