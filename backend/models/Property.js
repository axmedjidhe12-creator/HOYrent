const db = require('../database')
const Sequelize = require('sequelize')

const Property = db.define('Property', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   landlord_id: {
      type: Sequelize.INTEGER,
      allowNull: false,
   },
   title: {
      type: Sequelize.STRING,
      allowNull: false,
   },
   description: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   address: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   city: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   stateprovince: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   country: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   zippostal_code: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   price: {
      type: Sequelize.DOUBLE,
      allowNull: true,
   },
   currency: {
      type: Sequelize.ENUM("ETB", "USD", "EUR", "SOS"),
      allowNull: true,
      defaultValue: "ETB",
   },
   bedrooms: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   bathrooms: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   area_sqm: {
      type: Sequelize.DOUBLE,
      allowNull: true,
   },
   property_type: {
      type: Sequelize.ENUM("Apartment", "House", "Villa", "Studio", "Room", "Other"),
      allowNull: true,
      defaultValue: "Apartment",
   },
   images: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   amenities: {
      type: Sequelize.TEXT,
      allowNull: true,
      defaultValue: "[]",
   },
   status: {
      type: Sequelize.ENUM("pending_verification", "active", "rented", "inactive"),
      allowNull: false,
      defaultValue: "pending_verification",
   },
   is_verified: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
   },
   verified_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   verified_at: {
      type: Sequelize.DATE,
      allowNull: true,
   },
   is_available: {
      type: Sequelize.BOOLEAN,
      defaultValue: true,
   },
   rejection_reason: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   isRecordArchived: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
   },
   archived_reason: {
      type: Sequelize.TEXT,
      defaultValue: "",
   },
   is_record_active: {
      type: Sequelize.BOOLEAN,
      defaultValue: true,
   },
   record_inactive_reason: {
      type: Sequelize.TEXT,
      defaultValue: "",
   },
   record_client_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   record_company_id: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   added_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   updated_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
})

Property.addScope('findByClient', (client_id) => ({
  where: { record_client_id: client_id }
}))

Property.addScope('findByLandlord', (landlord_id) => ({
  where: { landlord_id }
}))

Property.addScope('nonArchivedActive', {
  where: {
    isRecordArchived: false,
    is_record_active: true,
  }
})

Property.addScope('verified', {
  where: {
    is_verified: true,
    status: 'active',
  }
})

Property.addScope('pending', {
  where: {
    status: 'pending_verification',
    is_verified: false,
  }
})

Property.addScope('search', (query, searchFields = ['title', 'city', 'address', 'property_type']) => ({
  where: {
    [Sequelize.Op.or]: searchFields.map((field) => ({
      [field]: { [Sequelize.Op.like]: `%${query}%` }
    })),
  }
}))

Property.addScope('multiFilter', (filters) => {
  const whereConditions = {};

  for (const field in filters) {
    const { value, matchMode } = filters[field];
    if (value !== undefined && matchMode) {
      switch (matchMode) {
        case 'contains':
          whereConditions[field] = { [Sequelize.Op.like]: `%${value}%` };
          break;
        case 'equals':
        case '==':
          whereConditions[field] = { [Sequelize.Op.eq]: value };
          break;
        case '>=':
          whereConditions[field] = { [Sequelize.Op.gte]: value };
          break;
        case '<=':
          whereConditions[field] = { [Sequelize.Op.lte]: value };
          break;
        case 'in':
          whereConditions[field] = { [Sequelize.Op.in]: Array.isArray(value) ? value : [value] };
          break;
        case 'between':
          if (Array.isArray(value) && value.length === 2) {
            whereConditions[field] = { [Sequelize.Op.between]: value };
          }
          break;
        default:
          break;
      }
    }
  }

  return { where: whereConditions };
})

module.exports = Property
