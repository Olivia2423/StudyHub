// In-memory storage for groups
const groups = [];

exports.createGroup = (req, res) => {
  const { name, subject } = req.body;

  const newGroup = { id: Date.now(), name, subject, members: [req.user.email] };
  groups.push(newGroup);

  res.status(201).json(newGroup);
};

exports.joinGroup = (req, res) => {
  const { groupId } = req.params;
  const group = groups.find(g => g.id === parseInt(groupId));

  if (!group) return res.status(404).json({ msg: 'Group not found' });

  group.members.push(req.user.email);
  res.status(200).json(group);
};
