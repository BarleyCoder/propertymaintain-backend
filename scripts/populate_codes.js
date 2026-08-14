const db = require('../config/db');

function randomChars(length) {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let s = '';
  for (let i = 0; i < length; i++) s += chars.charAt(Math.floor(Math.random() * chars.length));
  return s;
}

async function generateUniqueUserCode() {
  return `PM-${randomChars(6)}`;
}

async function generateUniquePropertyCode(id) {
  return `PM-P${String(id).padStart(3,'0')}${randomChars(2)}`;
}

function query(sql, params=[]) {
  return new Promise((resolve, reject) => db.query(sql, params, (err, res) => err ? reject(err) : resolve(res)));
}

(async () => {
  try {
    console.log('Populating landlord_code for users with role=landlord...');
    const landlords = await query("SELECT id FROM users WHERE role = 'landlord' AND (landlord_code IS NULL OR landlord_code = '')");
    for (const l of landlords) {
      let code;
      let exists = true;
      do {
        code = await generateUniqueUserCode();
        const rows = await query('SELECT id FROM users WHERE landlord_code = ?', [code]);
        exists = rows.length > 0;
      } while (exists);
      await query('UPDATE users SET landlord_code = ? WHERE id = ?', [code, l.id]);
      console.log(`Updated user ${l.id} -> ${code}`);
    }

    console.log('Populating property_code for properties...');
    const properties = await query('SELECT id FROM properties WHERE property_code IS NULL OR property_code = ""');
    for (const p of properties) {
      let code;
      let exists = true;
      do {
        code = await generateUniquePropertyCode(p.id);
        const rows = await query('SELECT id FROM properties WHERE property_code = ?', [code]);
        exists = rows.length > 0;
      } while (exists);
      await query('UPDATE properties SET property_code = ? WHERE id = ?', [code, p.id]);
      console.log(`Updated property ${p.id} -> ${code}`);
    }

    console.log('Done.');
    process.exit(0);
  } catch (err) {
    console.error('Error populating codes:', err);
    process.exit(1);
  }
})();
