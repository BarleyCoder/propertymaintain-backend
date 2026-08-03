const MaintenanceRequest = require('../models/MaintenanceRequest');
const { createNotification } = require('./notificationController');

// 1. SUBMIT / CREATE MAINTENANCE REQUEST (Tenant)
const submitRequest = async (req, res) => {
      try {
            const { title, description, category, priority, unitOrAddress, propertyAddress, property_id } = req.body;
            const tenant_id = req.user.id || req.user._id;

            const request = await MaintenanceRequest.create({
                  title: title || 'Maintenance Request',
                  description,
                  category: category || 'General',
                  priority: priority || 'Medium',
                  tenant: tenant_id,
                  unitOrAddress: unitOrAddress || propertyAddress || property_id || 'Not specified',
            });

            res.status(201).json({
                  message: 'Maintenance request submitted successfully',
                  requestId: request._id,
                  request,
            });
      } catch (error) {
            console.error('Submit Request Error:', error.message);
            res.status(500).json({ message: 'Error submitting request', error: error.message });
      }
};

// 2. GET ALL REQUESTS FOR A TENANT
const getTenantRequests = async (req, res) => {
      try {
            const tenant_id = req.user.id || req.user._id;

            const requests = await MaintenanceRequest.find({ tenant: tenant_id })
                  .populate('tenant', 'fullName email phone')
                  .sort({ createdAt: -1 });

            res.status(200).json({ requests });
      } catch (error) {
            console.error('Get Tenant Requests Error:', error.message);
            res.status(500).json({ message: 'Error fetching requests', error: error.message });
      }
};

// 3. GET ALL REQUESTS FOR A LANDLORD / ADMIN
const getLandlordRequests = async (req, res) => {
      try {
            const requests = await MaintenanceRequest.find({})
                  .populate('tenant', 'fullName email phone unitOrAddress')
                  .sort({ createdAt: -1 });

            res.status(200).json({ requests });
      } catch (error) {
            console.error('Get Landlord Requests Error:', error.message);
            res.status(500).json({ message: 'Error fetching requests', error: error.message });
      }
};

// 4. GET SINGLE REQUEST BY ID
const getRequest = async (req, res) => {
      try {
            const { id } = req.params;

            const request = await MaintenanceRequest.findById(id).populate(
                  'tenant',
                  'fullName email phone unitOrAddress'
            );

            if (!request) {
                  return res.status(404).json({ message: 'Request not found' });
            }

            res.status(200).json({ request });
      } catch (error) {
            console.error('Get Request Error:', error.message);
            res.status(500).json({ message: 'Error fetching request', error: error.message });
      }
};

// 5. UPDATE REQUEST STATUS
const updateRequestStatus = async (req, res) => {
      try {
            const { status } = req.body;
            const { id } = req.params;

            const request = await MaintenanceRequest.findByIdAndUpdate(
                  id,
                  { status },
                  { new: true, runValidators: true }
            );

            if (!request) {
                  return res.status(404).json({ message: 'Request not found' });
            }

            if (typeof createNotification === 'function') {
                  const message = `Your maintenance request status has been updated to "${status}"`;
                  await createNotification(request.tenant, message);
            }

            res.status(200).json({
                  message: 'Request status updated successfully',
                  request,
            });
      } catch (error) {
            console.error('Update Request Error:', error.message);
            res.status(500).json({ message: 'Error updating request', error: error.message });
      }
};

// 6. ASSIGN TECHNICIAN TO MAINTENANCE REQUEST
const assignTechnician = async (req, res) => {
  try {
    const { id } = req.params;
    const { technicianName, technicianPhone, notes } = req.body;

    const request = await MaintenanceRequest.findByIdAndUpdate(
      id,
      {
        technician: {
          name: technicianName,
          phone: technicianPhone,
          notes: notes || '',
          assignedAt: new Date(),
        },
        status: 'Work Order Created', // Automatically bump status
      },
      { new: true, runValidators: true }
    );

    if (!request) {
      return res.status(404).json({ message: 'Request not found' });
    }

    // Trigger notification for the tenant
    if (typeof createNotification === 'function') {
      const message = `A technician (${technicianName}) has been assigned to your request: "${request.title}"`;
      await createNotification(request.tenant, message);
    }

    res.status(200).json({
      message: 'Technician assigned successfully',
      request,
    });
  } catch (error) {
    console.error('Assign Technician Error:', error.message);
    res.status(500).json({ message: 'Error assigning technician', error: error.message });
  }
};

module.exports = {
      createRequest: submitRequest,
      submitRequest,
      getTenantRequests,
      getLandlordRequests,
      getRequestById: getRequest,
      getRequest,
      updateRequestStatus,
      assignTechnician,
};