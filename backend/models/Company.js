const db = require('../database')
const Sequelize = require('sequelize')

const Company = db.define('Company', {
   id: {
      type: Sequelize.INTEGER,
      primaryKey: true,
      allowNull: false,
      autoIncrement: true,
   },
   financial_reporting_period: {
      type: Sequelize.ENUM("Monthly", "Quarterly", "Semi-Annually", "Annually"),
      allowNull: true,
      defaultValue: "Monthly"
      // validate: {
      //   isIn: {
      //     args: [["Monthly","Quarterly","Semi-Annually","Annually"]],
      //     msg: "Financial Reporting Period must be either one of 'Monthly', 'Quarterly', 'Semi-Annually' or 'Annually'",
      //   },
      // }
   },
   country_regulatory_compliance: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: true,
   },
   tax_id: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   default_tax_rate: {
      type: Sequelize.DOUBLE,
      allowNull: true,
      // validate: {
      //   isNumeric: {
      //     msg: "Default Tax Rate must be a number!",
      //   },
      //   min: {
      //     args: [0],
      //     msg: "Default Tax Rate must be >= 0",
      //   },
      //   max: {
      //     args: [100],
      //     msg: "Default Tax Rate must be <= 100",
      //   },
      // }
   },
   tax_filing_frequency: {
      type: Sequelize.ENUM("Monthly", "Quarterly", "Annually"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["Monthly","Quarterly","Annually"]],
      //     msg: "Tax Filing Frequency must be either one of 'Monthly', 'Quarterly' or 'Annually'",
      //   },
      // }
   },
   payment_terms: {
      type: Sequelize.ENUM("Net 7", "Net 15", "Net 30", "Net 45", "Net 60", "Due on Receipt"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["Net 7","Net 15","Net 30","Net 45","Net 60","Due on Receipt"]],
      //     msg: "Selected Payment Terms is invalid",
      //   },
      // }
   },
   phone: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   email: {
      type: Sequelize.STRING,
      allowNull: false,
      // validate: {
      //   notNull: {
      //     msg: "Email can't be empty!",
      //   },
      //   isEmail: {
      //     msg: "Email must be a valid email address!",
      //   },
      // }
   },
   website: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   same_as_headquarters: {
      type: Sequelize.BOOLEAN,
      defaultValue: false,
      allowNull: true,
   },
   street_mailing: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   street: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   fiscal_year_start: {
      type: Sequelize.DATE,
      allowNull: true,
      // validate: {
      //   isDate: {
      //     msg: "Fiscal Year Start must be a valid date or time!",
      //   },
      // }
   },
   accounting_basis: {
      type: Sequelize.ENUM("Accrual", "Cash"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["Accrual","Cash"]],
      //     msg: "Accounting Basis must be either one of 'Accrual' or 'Cash'",
      //   },
      // }
   },
   base_currency: {
      type: Sequelize.ENUM("ETB", "USD", "EUR", "SOS"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["ETB","USD","EUR","SOS"]],
      //     msg: "Base Currency must be either one of 'ETB', 'USD', 'EUR' or 'SOS'",
      //   },
      // }
   },
   company_logo: {
      type: Sequelize.TEXT,
      allowNull: true,
   },
   name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   legal_name: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   business_id: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   industry: {
      type: Sequelize.ENUM("Agriculture", "Banking and Finance", "Construction", "Education", "Healthcare", "Manufacturing", "Retail", "Technology", "Other"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["Agriculture","Banking and Finance","Construction","Education","Healthcare","Manufacturing","Retail","Technology","Other"]],
      //     msg: "Selected Industry is invalid",
      //   },
      // }
   },
   company_type: {
      type: Sequelize.ENUM("Sole Proprietorship", "Partnership", "Corporation", "Limited Liability Company (LLC)", "Cooperative", "Nonprofit"),
      allowNull: true,
      // validate: {
      //   isIn: {
      //     args: [["Sole Proprietorship","Partnership","Corporation","Limited Liability Company (LLC)","Cooperative","Nonprofit"]],
      //     msg: "Selected Company Type is invalid",
      //   },
      // }
   },
   primary_color: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   stamp: {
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
   city_mailing: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   state_province_mailing: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   country_mailing: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   zip_postal_mailing: {
      type: Sequelize.STRING,
      allowNull: true,
   },
   private_wing_time: {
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
   added_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
   updated_by: {
      type: Sequelize.INTEGER,
      allowNull: true,
   },
  }
)

Company.addScope('findByClient', (client_id) => ({
  where: {
    record_client_id: client_id,
  }
}))

Company.addScope('nonArchivedActive', {
  where: {
    isRecordArchived: false,
    is_record_active: true
  }
})

Company.addScope('active', {
  where: {
    is_record_active: true
  }
})

Company.addScope('archived', {
  where: {
    isRecordArchived: true
  }
})

Company.addScope('inactive', {
  where: {
    is_record_active: false
  }
})

Company.addScope('archivedInactive', {
  where: {
    isRecordArchived: true,
    is_record_active: false
  }
})

Company.addScope('paginate', (page, limit) => ({
  where: {
    offset: (page - 1) * limit,
    limit: limit
  }
}))

Company.addScope('search', (query, searchFields=[]) => ({
  where: {
    [Sequelize.Op.or]: searchFields.map(field => ({
      [field]: {
        [Sequelize.Op.like]: `%${query}%`
      }
    })),
  }
}))

Company.addScope('dateFilter', (dateField, startDate, endDate) => {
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

Company.addScope('sort', (sortField, sortOrder) => {
  return {
    order: [[sortField, sortOrder.toUpperCase()]]
  };
});

Company.addScope('multiFilter', (filters) => {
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

module.exports = Company