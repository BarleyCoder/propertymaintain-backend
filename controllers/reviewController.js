const db = require('../config/db');
const { createNotification } = require('./notificationController');

// CREATE REVIEW (tenant reviews completed work)
const createReview = (req, res) => {
      const { work_order_id, rating, comment } = req.body;
      const tenant_id = req.user.id;

    // Check if work order is completed first
    const checkSql = 'SELECT * FROM work_orders WHERE id = ? AND status = ?';
      db.query(checkSql, [work_order_id, 'completed'], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error checking work order' });
            if (results.length === 0) return res.status(400).json({ message: 'Work order is not completed yet' });

        // Check if review already exists
        const checkReview = 'SELECT * FROM reviews WHERE work_order_id = ?';
            db.query(checkReview, [work_order_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error checking review' });
            if (results.length > 0) return res.status(400).json({ message: 'Review already exists for this work order' });

            // Create the review
            const sql = 'INSERT INTO reviews (work_order_id, tenant_id, rating, comment) VALUES (?, ?, ?, ?)';
            db.query(sql, [work_order_id, tenant_id, rating, comment], (err, result) => {
                  if (err) return res.status(500).json({ message: 'Error creating review' });

                // Notify the landlord
                  const getLandlord = 'SELECT assigned_by FROM work_orders WHERE id = ?';
                  db.query(getLandlord, [work_order_id], (err, rows) => {
                        if (!err && rows.length > 0) {
                        createNotification(rows[0].assigned_by, `A tenant has left a ${rating} star review for a completed work order`);
                        }
                  });

                  res.status(201).json({ message: 'Review submitted successfully', reviewId: result.insertId });
            });
            });
      });
};

// GET ALL REVIEWS FOR A LANDLORD
const getLandlordReviews = (req, res) => {
      const landlord_id = req.user.id;

      const sql = `SELECT r.*, u.full_name as tenant_name, p.name as property_name
                  FROM reviews r
                  JOIN work_orders wo ON r.work_order_id = wo.id
                  JOIN maintenance_requests mr ON wo.request_id = mr.id
                  JOIN properties p ON mr.property_id = p.id
                  JOIN users u ON r.tenant_id = u.id
                  WHERE wo.assigned_by = ?`;
      db.query(sql, [landlord_id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching reviews' });
            res.status(200).json({ reviews: results });
      });
};

// GET SINGLE REVIEW
const getReview = (req, res) => {
      const { id } = req.params;

      const sql = `SELECT r.*, u.full_name as tenant_name
                  FROM reviews r
                  JOIN users u ON r.tenant_id = u.id
                  WHERE r.id = ?`;
      db.query(sql, [id], (err, results) => {
            if (err) return res.status(500).json({ message: 'Error fetching review' });
            if (results.length === 0) return res.status(404).json({ message: 'Review not found' });
            res.status(200).json({ review: results[0] });
      });
};

module.exports = { createReview, getLandlordReviews, getReview };