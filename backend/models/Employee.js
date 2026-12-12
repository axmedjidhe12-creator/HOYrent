const db = require('../database')
const Sequelize = require('sequelize')

const Employee = db.define('Employee', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   first_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   middle_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   last_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   code: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   phone: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   email: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   date_of_birth: {
      type: Sequelize.DATE,
      allowNull: true,
      validate: {
        isDate: {
          msg: "Date Of Birth must be a valid date or time!",
        },
      }
   },
   gender: {
      type: Sequelize.ENUM("Male", "Female"),
      allowNull: true,
      validate: {
        isIn: {
          args: [["Male", "Female"]],
          msg: "Gender must be either one of 'Male' or 'Female'",
        },
      }
   },
   address: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   profile_picture: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   join_date: {
      type: Sequelize.DATE,
      allowNull: true,
      validate: {
        isDate: {
          msg: "Join Date must be a valid date or time!",
        },
      }
   },
   national_id: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   passport_number: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   status: {
      type: Sequelize.ENUM("Active", "Inactive"),
      allowNull: true,
      validate: {
        isIn: {
          args: [["Active", "Inactive"]],
          msg: "Status must be either one of 'Active' or 'Inactive'",
        },
      }
   },
   bank: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   account_number: {
      type: Sequelize.DOUBLE,
      allowNull: true,
   },
   emergency_contact: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   skills: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   work_experience_if_any: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   wallet_number: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   employee_type: {
      type: Sequelize.ENUM("Full Time", "Part Time", "Contract"),
      allowNull: true,
      validate: {
        isIn: {
          args: [["Full Time", "Part Time", "Contract"]],
          msg: "Employee Type must be either one of 'Full Time', 'Part Time' or 'Contract'",
        },
      }
   },
   activity_logs_array: {
      type: Sequelize.TEXT,
      defaultValue: "[]"
   },
   isRecordArchived: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
   },
   archived_reason: {
      type: Sequelize.TEXT,
      defaultValue: "",
   },
   is_system_record: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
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
})

Employee.addHook('beforeCreate', async record => {
  const prefix = "EMP";
  const suffix = "";
  const startNo = 1;

  const lastRecord = await Employee.findOne({
    where: { record_company_id: record?.record_company_id },
    order: [['createdAt', 'DESC']]
  });

  let nextNumber;
  if (lastRecord) {
    const lastNumber = parseInt(lastRecord?.code?.replace(/\D/g, ''));
    nextNumber = lastNumber + 1;
  } else {
    nextNumber = startNo;
  }

  const paddedNumber = nextNumber.toString().padStart(4, '0');
  record.code = `${prefix}${paddedNumber}${suffix}`;
});

Employee.addScope('findByCompany', (company_id) => ({
  where: {
    record_company_id: company_id,
  }
}))

Employee.addScope('findByClient', (client_id) => ({
  where: {
    record_client_id: client_id,
  }
}))

Employee.addScope('nonArchivedActive', {
  where: {
    isRecordArchived: false,
    is_record_active: true
  }
})

Employee.addScope('active', {
  where: {
    is_record_active: true
  }
})

Employee.addScope('archived', {
  where: {
    isRecordArchived: true
  }
})

Employee.addScope('inactive', {
  where: {
    is_record_active: false
  }
})

Employee.addScope('archivedInactive', {
  where: {
    isRecordArchived: true,
    is_record_active: false
  }
})

Employee.addScope('paginate', (page, limit) => ({
  where: {
    offset: (page - 1) * limit,
    limit: limit
  }
}))

Employee.addScope('search', (query, searchFields = []) => ({
  where: {
    [Sequelize.Op.or]: searchFields.map(field => ({
      [field]: {
        [Sequelize.Op.like]: `%${query}%`
      }
    })),
  }
}))

Employee.addScope('dateFilter', (dateField, startDate, endDate) => {
  const dateFilter = {};
  if (startDate) {
    dateFilter[Sequelize.Op.gte] = new Date(startDate);
  }
  if (endDate) {
    dateFilter[Sequelize.Op.lte] = new Date(endDate);
  }

  return {
    where: {
      [dateField]: dateFilter
    }
  };
});

Employee.addScope('sort', (sortField, sortOrder) => {
  return {
    order: [[sortField, sortOrder.toUpperCase()]]
  };
});

Employee.addScope('multiFilter', (filters) => {
  const whereConditions = {};

  for (const field in filters) {
    const { value, matchMode } = filters[field];
    if (value !== undefined && matchMode) {
      switch (matchMode) {
        case 'contains':
          whereConditions[field] = { [Sequelize.Op.like]: `%${value}%` };
          break;
        case 'startsWith':
          whereConditions[field] = { [Sequelize.Op.like]: `${value}%` };
          break;
        case 'endsWith':
          whereConditions[field] = { [Sequelize.Op.like]: `%${value}` };
          break;
        case '>=':
          whereConditions[field] = { [Sequelize.Op.gte]: value };
          break;
        case '<=':
          whereConditions[field] = { [Sequelize.Op.lte]: value };
          break;
        case '>':
          whereConditions[field] = { [Sequelize.Op.gt]: value };
          break;
        case '<':
          whereConditions[field] = { [Sequelize.Op.lt]: value };
          break;
        case 'equals':
        case '==':
        case '===':
          whereConditions[field] = { [Sequelize.Op.eq]: value };
          break;
        case 'notEquals':
        case '!=':
        case '!==':
          whereConditions[field] = { [Sequelize.Op.ne]: value };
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
});

module.exports = Employee
