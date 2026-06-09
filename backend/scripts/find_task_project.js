require('dotenv').config();
const mongoose = require('mongoose');

(async () => {
  try {
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tasktruck');
    const db = mongoose.connection.db;
    const t = await db.collection('tasks').findOne({ title: 'Lập trình Frontend' });
    console.log('Task:', t ? { _id: t._id, project: t.project, title: t.title } : 'not found');
    if (t) {
      const p = await db.collection('projects').findOne({ _id: t.project });
      console.log('Project:', p ? { _id: p._id, name: p.name } : 'not found');
    }
    await mongoose.disconnect();
  } catch (err) {
    console.error(err);
    process.exit(1);
  }
})();
