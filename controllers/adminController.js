const User = require('../models/User');
const Property = require('../models/Property');
const MaintenanceRequest = require('../models/MaintenanceRequest');
const WorkOrder = require('../models/WorkOrder');
const TechnicianProfile = require('../models/TechnicianProfile');
const Notification = require('../models/Notification');
const PropertyAccess = require('../models/PropertyAccess');

const getDashboardStats = async (req, res) => {
    try {
        const [
            totalUsers,
            tenantCount,
            landlordCount,
            technicianCount,
            adminCount,
            totalProperties,
            totalMaintenanceRequests,
            pendingMaintenanceRequests,
            activeWorkOrders,
            pendingTechnicians,
            verifiedTechnicians
        ] = await Promise.all([
            User.countDocuments(),
            User.countDocuments({ role: 'tenant' }),
            User.countDocuments({ role: 'landlord' }),
            User.countDocuments({ role: 'technician' }),
            User.countDocuments({ role: 'admin' }),
            Property.countDocuments(),
            MaintenanceRequest.countDocuments(),
            MaintenanceRequest.countDocuments({ status: 'pending' }),
            WorkOrder.countDocuments({ status: { $in: ['assigned', 'in_progress'] } }),
            TechnicianProfile.countDocuments({ verificationStatus: 'pending' }),
            TechnicianProfile.countDocuments({ verificationStatus: 'verified' })
        ]);

        const stats = {
            totalUsers,
            tenantCount,
            landlordCount,
            technicianCount,
            adminCount,
            totalProperties,
            totalMaintenanceRequests,
            pendingMaintenanceRequests,
            activeWorkOrders,
            pendingTechnicians,
            verifiedTechnicians
        };

        res.status(200).json({ stats });
    } catch (error) {
        console.error('Get dashboard stats error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getUsers = async (req, res) => {
    try {
        const users = await User.find({ role: { $ne: 'admin' } })
            .select('-password -emailVerificationToken -emailVerificationExpires')
            .sort({ createdAt: -1 });

        res.status(200).json({ users });
    } catch (error) {
        console.error('Get users error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getTechnicians = async (req, res) => {
    try {
        const technicians = await TechnicianProfile.find({})
            .populate('userId', 'full_name email phone_number role isEmailVerified')
            .sort({ createdAt: -1 });

        res.status(200).json({ technicians });
    } catch (error) {
        console.error('Get technicians error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getProperties = async (req, res) => {
    try {
        const properties = await Property.find({})
            .populate('landlordId', 'full_name email')
            .populate('tenantId', 'full_name email')
            .sort({ createdAt: -1 });

        // Add tenant count for each property (count of approved PropertyAccess records)
        const propertiesWithCounts = await Promise.all(
            properties.map(async (property) => {
                const tenantCount = await PropertyAccess.countDocuments({
                    propertyId: property._id,
                    status: 'approved'
                });
                return {
                    ...property.toObject(),
                    tenantCount
                };
            })
        );

        res.status(200).json({ properties: propertiesWithCounts });
    } catch (error) {
        console.error('Get properties error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getMaintenanceRequests = async (req, res) => {
    try {
        const requests = await MaintenanceRequest.find({})
            .populate('tenantId', 'full_name email')
            .populate('propertyId', 'name propertyCode')
            .sort({ createdAt: -1 });

        res.status(200).json({ requests });
    } catch (error) {
        console.error('Get maintenance requests error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getWorkOrders = async (req, res) => {
    try {
        const workOrders = await WorkOrder.find({})
            .populate('requestId', 'category description priority status')
            .populate('technicianId', 'full_name email')
            .populate('assignedBy', 'full_name email')
            .sort({ createdAt: -1 });

        res.status(200).json({ workOrders });
    } catch (error) {
        console.error('Get work orders error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

const getRecentActivity = async (req, res) => {
    try {
        const notifications = await Notification.find({})
            .populate('userId', 'full_name email')
            .sort({ createdAt: -1 })
            .limit(12);

        const activity = notifications.map((entry) => ({
            id: entry._id,
            message: entry.message,
            user: entry.userId ? entry.userId.full_name || entry.userId.email : 'System',
            createdAt: entry.createdAt
        }));

        res.status(200).json({ activity });
    } catch (error) {
        console.error('Get recent activity error:', error);
        res.status(500).json({ message: 'Server error', error: error.message });
    }
};

module.exports = {
    getDashboardStats,
    getUsers,
    getTechnicians,
    getProperties,
    getMaintenanceRequests,
    getWorkOrders,
    getRecentActivity
};
