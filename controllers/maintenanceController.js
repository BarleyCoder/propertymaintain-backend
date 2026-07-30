const db = require('../config/db');
const { createNotification } = require('./notificationController');

// SUBMIT MAINTENANCE REQUEST
const submitRequest = (req, res) => {
      const { property_id, category, description, priority } = req.body;
      const tenant_id = req.user.id;

      const sql = 'INSERT INTO maintenance_requests (tenant_id, property_id, category, description, priority) VALUES (?, ?, ?, ?, ?)';
      db.query(sql, [tenant_id, property_id, category, description, priority], (err, result) => {
            if (err) return res.status(500).json({ message: 'Error submitting request' });
            res.status(201).json({ message: 'Maintenance request submitted successfully', requestId: result.insertId });
      });
};

// GET ALL REQUESTS FOR A TENANT
const getTenantRequests = (req, res) => {
      const tenant_id = req.user.id;

      const sql = `SELECT mr.*, p.name as property_name 
                  FROM maintenance_requests mr 
                  JOIN properties p ON mr.property_id = p.id 
                  WHERE mr.tenant_id = ?`;
      db.query(sql, [tenant_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching requests' });
            res.status(200).json({ requests: results });
      });
};

// GET ALL REQUESTS FOR A LANDLORD
const getLandlordRequests = (req, res) => {
      const landlord_id = req.user.id;

      const sql = `SELECT mr.*, p.name as property_name, u.full_name as tenant_name 
                  FROM maintenance_requests mr 
                  JOIN properties p ON mr.property_id = p.id 
                  JOIN users u ON mr.tenant_id = u.id 
                  WHERE p.landlord_id = ?`;
      db.query(sql, [landlord_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching requests' });
            res.status(200).json({ requests: results });
      });
};

// GET SINGLE REQUEST
const getRequest = (req, res) => {
      const { id } = req.params;

      const sql = `SELECT mr.*, p.name as property_name, u.full_name as tenant_name 
                  FROM maintenance_requests mr 
                  JOIN properties p ON mr.property_id = p.id 
                  JOIN users u ON mr.tenant_id = u.id 
                  WHERE mr.id = ?`;
      db.query(sql, [id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching request' });
            if (results.length === 0) return res.status(404).json({ message: 'Request not found' });
            res.status(200).json({ request: results[0] });
      });
};

// UPDATE REQUEST STATUS (landlord approves or rejects)
const updateRequestStatus = (req, res) => {
      const { status } = req.body;
      const { id } = req.params;

      const sql = 'UPDATE maintenance_requests SET status = ? WHERE id = ?';
      db.query(sql, [status, id], (err) => {
            if (err) return res.status(500).json({ message: 'Error updating request' });

        // Send notification to tenant
            const getRequest = 'SELECT tenant_id FROM maintenance_requests WHERE id = ?';
            db.query(getRequest, [id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching request' });

            const tenant_id = results[0].tenant_id;
            const message = `Your maintenance request has been ${status}`;
            createNotification(tenant_id, message);

            res.status(200).json({ message: 'Request status updated successfully' });
            });
      });
};

module.exports = { submitRequest, getTenantRequests, getLandlordRequests, getRequest, updateRequestStatus };