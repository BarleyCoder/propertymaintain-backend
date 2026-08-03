const Property = require('../models/Property');

// 1. ADD PROPERTY
const addProperty = async (req, res) => {
      try {
            const { name, address, state, property_type, propertyType } = req.body;
            const landlord_id = req.user.id || req.user._id;

            const property = await Property.create({
                  landlord: landlord_id,
                  name,
                  address,
                  state,
                  propertyType: propertyType || property_type || 'Residential',
            });

            res.status(201).json({
                  message: 'Property added successfully',
                  propertyId: property._id,
                  property,
            });
      } catch (error) {
            console.error('Add Property Error:', error.message);
            res.status(500).json({ message: 'Error adding property', error: error.message });
      }
};

// 2. GET ALL PROPERTIES FOR A LANDLORD
const getLandlordProperties = async (req, res) => {
      try {
            const landlord_id = req.user.id || req.user._id;

            const properties = await Property.find({ landlord: landlord_id })
                  .populate('tenant', 'fullName email phone')
                  .sort({ createdAt: -1 });

            res.status(200).json({ properties });
      } catch (error) {
            console.error('Get Landlord Properties Error:', error.message);
            res.status(500).json({ message: 'Error fetching properties', error: error.message });
      }
};

// 3. GET SINGLE PROPERTY
const getProperty = async (req, res) => {
      try {
            const { id } = req.params;

            const property = await Property.findById(id)
                  .populate('landlord', 'fullName email phone')
                  .populate('tenant', 'fullName email phone');

            if (!property) {
                  return res.status(404).json({ message: 'Property not found' });
            }

            res.status(200).json({ property });
      } catch (error) {
            console.error('Get Property Error:', error.message);
            res.status(500).json({ message: 'Error fetching property', error: error.message });
      }
};

// 4. ASSIGN TENANT TO PROPERTY
const assignTenant = async (req, res) => {
      try {
            const { tenant_id, tenantId } = req.body;
            const { id } = req.params;
            const targetTenant = tenantId || tenant_id;

            const property = await Property.findByIdAndUpdate(
                  id,
                  {
                        tenant: targetTenant,
                        status: 'occupied',
                  },
                  { new: true }
            );

            if (!property) {
                  return res.status(404).json({ message: 'Property not found' });
            }

            res.status(200).json({ message: 'Tenant assigned successfully', property });
      } catch (error) {
            console.error('Assign Tenant Error:', error.message);
            res.status(500).json({ message: 'Error assigning tenant', error: error.message });
      }
};

// 5. UPDATE PROPERTY DETAILS
const updateProperty = async (req, res) => {
      try {
            const { name, address, state, property_type, propertyType } = req.body;
            const { id } = req.params;

            const property = await Property.findByIdAndUpdate(
                  id,
                  {
                        name,
                        address,
                        state,
                        propertyType: propertyType || property_type,
                  },
                  { new: true, runValidators: true }
            );

            if (!property) {
                  return res.status(404).json({ message: 'Property not found' });
            }

            res.status(200).json({ message: 'Property updated successfully', property });
      } catch (error) {
            console.error('Update Property Error:', error.message);
            res.status(500).json({ message: 'Error updating property', error: error.message });
      }
};

module.exports = {
      addProperty,
      getLandlordProperties,
      getProperty,
      assignTenant,
      updateProperty,
};