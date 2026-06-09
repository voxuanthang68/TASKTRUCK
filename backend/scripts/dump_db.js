require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/tasktruck';
const outDir = path.resolve(__dirname, '../../tasktruck-backup');

(async () => {
  try {
    if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

    await mongoose.connect(uri);
    console.log('Connected to', uri);
    const db = mongoose.connection.db;
    const collections = await db.listCollections().toArray();
    console.log('Collections:', collections.map(c => c.name).join(', '));

    for (const col of collections) {
      const name = col.name;
      const docs = await db.collection(name).find({}).toArray();
      const filePath = path.join(outDir, `${name}.json`);
      fs.writeFileSync(filePath, JSON.stringify(docs, null, 2), 'utf8');
      console.log(`Wrote ${docs.length} documents to ${filePath}`);
    }

    console.log('Dump completed:', outDir);
    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Error during dump:', err);
    process.exit(1);
  }
})();
