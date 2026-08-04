const db = require('../config/db');

// CREATE WORK ORDER (landlord assigns technician)
const createWorkOrder = (req, res) => {
    const { request_id, technician_id, scheduled_date, notes } = req.body;
    const assigned_by = req.user.id;

    console.log('Creating work order with:', { request_id, technician_id, assigned_by, scheduled_date, notes });

    const updateRequest = 'UPDATE maintenance_requests SET status = ? WHERE id = ?';
    db.query(updateRequest, ['in_progress', request_id], (err) => {
        if (err) {
            console.log('Error updating request:', err.message);
            return res.status(500).json({ message: 'Error updating request status', error: err.message });
        }

        const sql = 'INSERT INTO work_orders (request_id, technician_id, assigned_by, scheduled_date, notes) VALUES (?, ?, ?, ?, ?)';
        db.query(sql, [request_id, technician_id, assigned_by, scheduled_date, notes], (err, result) => {
            if (err) {
                console.log('Error creating work order:', err.message);
                return res.status(500).json({ message: 'Error creating work order', error: err.message });
            }
            res.status(201).json({ message: 'Work order created successfully', workOrderId: result.insertId });
        });
    });
};

// GET ALL WORK ORDERS FOR A LANDLORD
const getLandlordWorkOrders = (req, res) => {
    const landlord_id = req.user.id;

    const sql = `SELECT wo.*, mr.category, mr.description, mr.priority,
                    p.name as property_name,
                    u.full_name as technician_name,
                    t.full_name as tenant_name
                    FROM work_orders wo
                    JOIN maintenance_requests mr ON wo.request_id = mr.id
                    JOIN properties p ON mr.property_id = p.id
                    JOIN users u ON wo.technician_id = u.id
                    JOIN users t ON mr.tenant_id = t.id
                    WHERE wo.assigned_by = ?`;
    db.query(sql, [landlord_id], (err, results) => {
        if (err) return res.status(500).json({ message: 'Error fetching work orders' });
        res.status(200).json({ workOrders: results });
    });
};

// GET ALL WORK ORDERS FOR A TECHNICIAN
const getTechnicianWorkOrders = (req, res) => {
    const technician_id = req.user.id;

    const sql = `SELECT wo.*, mr.category, mr.description, mr.priority,
                  p.name as property_name, p.address as property_address,
                  t.full_name as tenant_name
                  FROM work_orders wo
                  JOIN maintenance_requests mr ON wo.request_id = mr.id
                  JOIN properties p ON mr.property_id = p.id
                  JOIN users t ON mr.tenant_id = t.id
                  WHERE wo.technician_id = ?`;
    db.query(sql, [technician_id], (err, results) => {
        if (err) return res.status(500).json({ message: 'Error fetching work orders' });
        res.status(200).json({ workOrders: results });
    });
};

// GET SINGLE WORK ORDER
const getWorkOrder = (req, res) => {
    const { id } = req.params;

    const sql = `SELECT wo.*, mr.category, mr.description, mr.priority,
                  p.name as property_name,
                  u.full_name as technician_name
                  FROM work_orders wo
                  JOIN maintenance_requests mr ON wo.request_id = mr.id
                  JOIN properties p ON mr.property_id = p.id
                  JOIN users u ON wo.technician_id = u.id
                  WHERE wo.id = ?`;
    db.query(sql, [id], (err, results) => {
        if (err) return res.status(500).json({ message: 'Error fetching work order' });
        if (results.length === 0) return res.status(404).json({ message: 'Work order not found' });
        res.status(200).json({ workOrder: results[0] });
    });
};

// UPDATE WORK ORDER STATUS (technician updates progress)
const updateWorkOrderStatus = (req, res) => {
    const { status, comment, proof_image_url } = req.body;
    const { id } = req.params;
    const updated_by = req.user.id;

    // Update work order status
    const updateSql = 'UPDATE work_orders SET status = ? WHERE id = ?';
    db.query(updateSql, [status, id], (err) => {
        if (err) return res.status(500).json({ message: 'Error updating work order' });

        // Add update log
        const logSql = 'INSERT INTO work_order_updates (work_order_id, updated_by, status_update, comment, proof_image_url) VALUES (?, ?, ?, ?, ?)';
        db.query(logSql, [id, updated_by, status, comment, proof_image_url], (err) => {
            if (err) return res.status(500).json({ message: 'Error logging update' });

            // If completed update maintenance request status too
            if (status === 'completed') {
                const getRequestSql = 'SELECT request_id FROM work_orders WHERE id = ?';
                db.query(getRequestSql, [id], (err, rows) => {
                    if (err) return res.status(500).json({ message: 'Error finding request' });
                    const request_id = rows[0].request_id;
                    const completeSql = 'UPDATE maintenance_requests SET status = ? WHERE id = ?';
                    db.query(completeSql, ['completed', request_id], (err) => {
                        if (err) return res.status(500).json({ message: 'Error completing request' });
                    });
                });
            }

            res.status(200).json({ message: 'Work order updated successfully' });
        });
    });
};

module.exports = { createWorkOrder, getLandlordWorkOrders, getTechnicianWorkOrders, getWorkOrder, updateWorkOrderStatus };