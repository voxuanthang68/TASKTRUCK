require('dotenv').config();
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tasktruck';

(async () => {
  try {
    await mongoose.connect(uri);
    console.log('Connected to', uri);
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections:');
    collections.forEach(c => console.log('-', c.name));
    const users = await db.collection('users').findOne();
    console.log('\nSample user:');
    console.log(users);
    process.exit(0);
  } catch (err) {
    console.error('Error:', err);
    process.exit(1);
  }
})();
