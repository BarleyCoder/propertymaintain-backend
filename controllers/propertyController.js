const db = require('../config/db');

// ADD PROPERTY
const addProperty = (req, res) => {
      const { name, address, state, property_type } = req.body;
      const landlord_id = req.user.id;

      const sql = 'INSERT INTO properties (landlord_id, name, address, state, property_type) VALUES (?, ?, ?, ?, ?)';
      db.query(sql, [landlord_id, name, address, state, property_type], (err, result) => {
            if (err) return res.status(500).json({ message: 'Error adding property' });
            res.status(201).json({ message: 'Property added successfully', propertyId: result.insertId });
      });
};

// GET ALL PROPERTIES FOR A LANDLORD
const getLandlordProperties = (req, res) => {
      const landlord_id = req.user.id;

    const sql = 'SELECT * FROM properties WHERE landlord_id = ?';
      db.query(sql, [landlord_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching properties' });
            res.status(200).json({ properties: results });
      });
};

// GET SINGLE PROPERTY
const getProperty = (req, res) => {
      const { id } = req.params;

    const sql = 'SELECT * FROM properties WHERE id = ?';
      db.query(sql, [id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching property' });
            if (results.length === 0) return res.status(404).json({ message: 'Property not found' });
            res.status(200).json({ property: results[0] });
      });
};

// ASSIGN TENANT TO PROPERTY
const assignTenant = (req, res) => {
      const { tenant_id } = req.body;
      const { id } = req.params;

      const sql = 'UPDATE properties SET tenant_id = ?, status = ? WHERE id = ?';
      db.query(sql, [tenant_id, "occupied", id], (err, result) => {
            if (err) return res.status(500).json({ message: 'Error assigning tenant' });
            res.status(200).json({ message: 'Tenant assigned successfully' });
      });
};

// UPDATE PROPERTY
const updateProperty = (req, res) => {
      const { name, address, state, property_type } = req.body;
      const { id } = req.params;

      const sql = 'UPDATE properties SET name = ?, address = ?, state = ?, property_type = ? WHERE id = ?';
      db.query(sql, [name, address, state, property_type, id], (err, result) => {
            if (err) return res.status(500).json({ message: 'Error updating property' });
            res.status(200).json({ message: 'Property updated successfully' });
      });
};

module.exports = { addProperty, getLandlordProperties, getProperty, assignTenant, updateProperty };