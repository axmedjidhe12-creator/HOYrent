const User = require("../models/User");
const Permission = require("../models/Permission");
const UserPermission = require("../models/UserPermission");
const Role = require("../models/Role");
const RolePermission = require("../models/RolePermission");
const UserUpload = require("../models/UserUpload");
const Activity = require("../models/Activity");
const Sequelize = require("sequelize");
const express = require("express");
const route = express.Router();
const verifyRoles = require("../middlewares/verifyRoles");
let Roles = require("../roles");
const e = require("express");
const Device = require("../models/Device");
const Employee = require("../models/Employee");
const { FOLDERS, uploadFile, deleteObject, resolveMediaUrl } = require("../utils/r2Storage");
const { replaceUserExtraPermissions } = require("../utils/permissionHelpers");
const { userChangeError } = require("../utils/userAccess");
const { hashPassword, verifyPassword, readPasswords } = require("../utils/passwordCrypto");
const { passwordTooShort, PASSWORD_TOO_SHORT, requireLongPassword } = require("../utils/passwordRules");

/**
 * Settled before any file is touched: the upload step replaces the photo of the account named here.
 * `withTarget` when the request names an existing account by its id.
 */
const guardUserChange = ({ withTarget }) => async (req, res, next) => {
  try {
    let target = null;
    if (withTarget) {
      if (!req.body?.id) return res.json({ error: true, message: "You have to pass id" });
      target = await User.findOne({ where: { id: req.body.id } });
      if (!target) return res.json({ error: true, message: "User Doesn't Exist" });
    }
    const message = await userChangeError(req, {
      target,
      roleId: req.body?.role,
      permissionIds: req.body?.permissions,
    });
    // Answered like verifyRoles: the website takes a 403 to mean the sign-in has expired.
    if (message) return res.json({ error: true, message });
    req.targetUser = target;
    next();
  } catch (err) {
    console.error("User access check failed:", err?.message || err);
    return res.status(500).json({ error: true, message: "Something went wrong" });
  }
};

function normalizeDateOfBirth(value) {
  if (value == null || value === "") return undefined;
  const str = String(value).trim();
  if (!str || str.toLowerCase() === "invalid date") return undefined;
  const parsed = new Date(str);
  if (Number.isNaN(parsed.getTime())) return undefined;
  return str;
}

const checkUsernameOrPasswordExist = async (req, res, next) => {
  try {
    const { first_name, last_name, username, email } = req.body;
    // A photo sent along waits in the temporary folder, which is emptied when the answer is sent.
    const usernameFound = await User.findAll({
      where: { username: username ?? "" },
    });
    if (usernameFound.length > 0) {
      return res.send({ error: true, message: "Username Already Exist!" });
    }

    if (!first_name) {
      return res.send({ error: true, message: "First name is required!" });
    }

    if (!last_name) {
      return res.send({ error: true, message: "Last name is required!" });
    }

    next();
  } catch (err) {
    // Without an answer here the request would wait forever.
    console.error("User check failed:", err?.message || err);
    return res.status(500).json({ error: true, message: "Something went wrong" });
  }
};

const deleteFile = async (id) => {
    try {
      const oldFile = await UserUpload.findOne({ where: { id } })
      if(oldFile) {
        await deleteObject(oldFile.filepath)
        await UserUpload.destroy({where: {id: id}})
      }
      return
    } catch(e) {return}
}

const deleteProfilePhoto = async (id) => {
  try {
    const oldFile = await UserUpload.findOne({ where: { id } })
    if(oldFile) {
      await deleteObject(oldFile.filepath)
      await UserUpload.destroy({where: {id: id}})
    }
    return
  } catch(e) {return}
}

const uploadFiles = (update = false) => {
  return async (req, res, next) => {
    try {
      if (!req.files || !req.files.file) {
        return next();
      }
      
      const file = req.files.file;

      if(update) {
        const id = req.body.id
        const user = await User.findOne({where: {id: id}})
        if(user?.upload_id) {
          await deleteFile(user.upload_id)
        }
      }

      const uploaded = await uploadFile(file, FOLDERS.USER_PROFILE);
     
      const userUpload = await UserUpload.create({
        filename: uploaded.filename,
        mimetype: uploaded.mimetype,
        size: uploaded.size,
        filepath: uploaded.filepath,
        type: uploaded.type,
      });
      req.userUpload = userUpload.id;
      
      next();
    } catch (err) {
      return res.status(500).json({ error: true, message: err?.message || 'Upload failed' });
    }
  };
};

const uploadFilesProfile = (update = false) => {
  return async (req, res, next) => {
    try {
      if (!req.files || !req.files.file) {
        return next();
      }
      
      const file = req.files.file;

      if(update) {
        const id = req.body.id
        const user = await User.findOne({where: {id: id}})
        if(user?.upload_id) {
          await deleteProfilePhoto(user.upload_id)
        }
      }

      const uploaded = await uploadFile(file, FOLDERS.USER_PROFILE);
     
      const userUpload = await UserUpload.create({
        filename: uploaded.filename,
        mimetype: uploaded.mimetype,
        size: uploaded.size,
        filepath: uploaded.filepath,
        type: uploaded.type,
      });
      req.userUpload = userUpload.id;
      
      next();
    } catch (err) {
      return res.status(500).json({ error: true, message: err?.message || 'Upload failed' });
    }
  };
};

route.post(
  "/",
  verifyRoles(Roles.user_createRoles),
  guardUserChange({ withTarget: false }),
  readPasswords("password"),
  requireLongPassword("password", { required: true }),
  checkUsernameOrPasswordExist,
  uploadFilesProfile(false),
  async (req, res) => {
    try {
      const {
        //basic
        first_name,
        last_name,
        username,
        email,
        phone,
        password,
        device,
        role,
        date_of_birth,
        gender,
        about_me,
        warehouse_id,

        //other
        active,
        confirmed,
        permissions,

      } = req.body;

      const normalizedDateOfBirth = normalizeDateOfBirth(date_of_birth);
      const user = await User.create({
        //basic
        first_name: first_name ?? "",
        last_name: last_name ?? "",
        username: username ?? "",
        email: email ?? "",
        phone: phone ?? "",
        password: await hashPassword(password ?? ""),
        upload_id: req.userUpload ?? null,
        role_id: role,
        ...(normalizedDateOfBirth !== undefined
          ? { date_of_birth: normalizedDateOfBirth }
          : {}),
        gender: gender,
        added_by: req.user.id,
        updated_by: req.user.id,
        about_me: about_me??"",
        warehouse_id: warehouse_id || null,
        // employee_id is deliberately not accepted: only HR may link an employee record.

        //other
        active: active === true || active === "true",
        confirmed: confirmed === true || confirmed === "true",

        // Only a super administrator places an account in another client or company.
        ...(req?.tenant?.isSuperAdmin
          ? {
              record_client_id: req?.body?.record_client_id ?? req?.user?.client ?? req?.tenant?.clientId,
              record_company_id: req?.body?.record_company_id ?? req?.user?.company ?? req?.tenant?.companyId,
            }
          : {
              record_client_id: req?.tenant?.clientId,
              record_company_id: req?.tenant?.companyId,
            }),
        
      });

      await user.createDevice({
        device: device ?? "",
      });

      // Only store extras beyond the role — role permissions are inherited.
      if (permissions !== undefined && permissions !== null) {
        await replaceUserExtraPermissions({
          userId: user.id,
          roleId: role,
          permissionIds: permissions,
          addedBy: req.user.id,
        });
      }

      await Activity.create({
        activity: `new user "${user.first_name + " " + user.last_name}"`,
        type: "created",
        added_by: req.user.id,
      });
      return res.status(200).send({ message: "Successfully Registered" });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        error: true,
        message: err?.message || "Could not create user",
      });
    }
  }
);

route.delete("/", verifyRoles(Roles.user_destroyRoles), guardUserChange({ withTarget: true }), async (req,res)=>{
  try {
    const id = req.body.id;
    const user = req.targetUser;
    if(user.active) {
      return res.json({error: true, message: "Deactivate User First!"})
    }

    if(user) {
      if(user.upload_id) {
        await deleteFile(user.upload_id)
      }
      await UserPermission.destroy({where: {user_id: id}})
      await Device.destroy({where: {user_id: id}})
      await Activity.create({
        activity: `user "${user.first_name + " " + user.last_name}"`,
        type: "deleted",
        added_by: req.user.id,
      });
      await User.destroy({where: {id: id}})
      return res.json({message: "Successfully Deleted"})
    } else {
      return res.json({message: "User Doesn't Exist"})
    }
  } catch(e) {
    console.error("Deleting a user failed:", e?.message || e);
    return res.status(500).json({ error: true, message: "Something went wrong" });
  }
})

// Settled before any file is touched: the upload step replaces the photo of the account named here.
const ownProfileOnly = (req, res, next) => {
  if (!req.body?.id) return res.json({ error: true, message: "You have to pass id" });
  if (Number(req.body.id) !== Number(req.user.id)) {
    return res.json({ error: true, message: "You are not authorized!" });
  }
  next();
};

route.put("/profile/update", ownProfileOnly, readPasswords("old_password", "password"), uploadFilesProfile(true), async (req, res) => {
  try {
    const {
      id,
      first_name,
      last_name,
      username,
      email,
      phone,
      old_password,
      password,
      date_of_birth,
      gender,
      about_me,
    } = req.body;

    let passwordChanged = false;
    let incorrectOldPassword = false;

    const user = await User.findOne({ where: { id } });
    if (!user) {
      return res.json({ error: true, message: "User Doesn't Exist" });
    }

    // Password-only change: require current password
    if (password || old_password) {
      if (!old_password || !password) {
        return res.json({
          error: true,
          message: "Current password and new password are required",
        });
      }
      if (passwordTooShort(password)) {
        return res.json({
          error: true,
          message: PASSWORD_TOO_SHORT,
        });
      }

      const { ok: isValidUser } = await verifyPassword(old_password, user.password);
      if (!isValidUser) {
        return res.json({
          error: true,
          message: "Current password is incorrect",
          incorrectOldPassword: true,
          passwordChanged: false,
        });
      }

      user.password = await hashPassword(password);
      passwordChanged = true;
      user.updated_by = req.user.id;
      await user.save();

      return res.json({
        message: "Password updated successfully",
        passwordChanged: true,
        incorrectOldPassword: false,
      });
    }

    if (username || email) {
      let emailUpdated = false;
      let usernameUpdated = false;
      let emailTaken = false;
      let usernameTaken = false;

      if (email) {
        const findUsersEmail = await User.findAll({ where: { email } });
        findUsersEmail?.forEach((us) => {
          if (email == us.email && user.id != us.id) emailTaken = true;
        });
        if (!emailTaken && email != user.email) {
          await User.update({ email }, { where: { id: user.id } });
          emailUpdated = true;
        }
      }
      if (username) {
        const findUsersUsername = await User.findAll({ where: { username } });
        findUsersUsername?.forEach((us) => {
          if (username == us.username && user.id != us.id) usernameTaken = true;
        });
        if (!usernameTaken && username != user.username) {
          await User.update({ username }, { where: { id: user.id } });
          usernameUpdated = true;
        }
      }
      return res.json({
        message: "Successfully Updated",
        emailTaken,
        emailUpdated,
        usernameTaken,
        usernameUpdated,
      });
    }

    if (first_name) user.first_name = first_name;
    if (last_name) user.last_name = last_name;
    if (gender) user.gender = gender;
    const normalizedDateOfBirth = normalizeDateOfBirth(date_of_birth);
    if (normalizedDateOfBirth !== undefined) {
      user.date_of_birth = normalizedDateOfBirth;
    }
    if (about_me != null) user.about_me = about_me;
    if (req.userUpload) user.upload_id = req.userUpload;
    if (phone) user.phone = phone;
    // The role is not read here: nobody chooses their own. It is set in user management.

    user.updated_by = req.user.id;
    await user.save();

    return res.json({
      message: "Successfully Updated",
      passwordChanged,
      incorrectOldPassword,
    });
  } catch (err) {
    return res.json({
      error: true,
      message: err?.message || "Something went wrong",
    });
  }
});

route.put("/", verifyRoles(Roles.user_saveRoles), guardUserChange({ withTarget: true }), readPasswords("password"), requireLongPassword("password"), uploadFilesProfile(true), async (req, res) => {
  try {
    const {
      //basic
      id,
      first_name,
      last_name,
      username,
      email,
      phone,
      password,
      device,
      role,
      date_of_birth,
      gender,
      about_me,
    
      //other
      active,
      confirmed,
      permissions,
    } = req.body;
    // return res.json({...req.body, problem: true})
    if(!id) {
      return res.json({error: true, message: "You have to pass id"})
    }
    const user = await User.findOne({
      where: { id: id },
    });
    let conflicts = { username: false, email: false };
    if (first_name) {
      user.first_name = first_name;
    }
    if (last_name) {
      user.last_name = last_name;
    }
    if (gender) {
      user.gender = gender;
    }
    const normalizedDateOfBirth = normalizeDateOfBirth(date_of_birth);
    if (normalizedDateOfBirth !== undefined) {
      user.date_of_birth = normalizedDateOfBirth;
    }
    if (about_me) {
      user.about_me = about_me;
    }
    
    if (username) {
      const findUsers = await User.findAll({
        where: { username: username },
      });
      if (findUsers.length <= 0) {
        user.username = username;
      } else {
        conflicts.username = true;
      }
    }
    if (email) {
      const findUsers = await User.findAll({
        where: { email: email },
      });
      if (findUsers.length <= 0) {
        user.email = email
      } else {
        conflicts.email = true
      }
    }
    if(req.userUpload) {
      user.upload_id = req.userUpload
    }
    
    if (phone) {
      user.phone = phone
    }
    if (password) {
      user.password = await hashPassword(password)
    }

    user.updated_by = req.user.id;

    //basic
    if(role) {
      user.role_id = role
    }
   
    //other
    if (active !== undefined) {
      user.active = active === true || active === "true";
    }
    if (confirmed !== undefined) {
      user.confirmed = confirmed === true || confirmed === "true";
    }
    
    await user.save();
    
 

    await Activity.create({
      activity: `user "${user.first_name + " " + user.last_name}"`,
      type: "updated",
      added_by: req.user.id,
    });
    // FormData always sends permissions as a string (possibly empty). Persist
    // only extras beyond the role — role permissions are inherited at auth time.
    if (permissions !== undefined && permissions !== null) {
      await replaceUserExtraPermissions({
        userId: id,
        roleId: user.role_id,
        permissionIds: permissions,
        addedBy: req.user.id,
      });
    }

    // Fetch the updated user with merged permissions to return to frontend
    const updatedUserRaw = await User.findOne({
      where: { id: id },
      include: [
        {
          model: Permission,
          attributes: ["permission"],
          through: { attributes: [] },
        },
        {
          model: Role,
          as: "roles",
          attributes: ["role"],
          include: [
            {
              model: Permission,
              attributes: ["permission"],
              through: { attributes: [] },
            }
          ]
        },
        {
          model: UserUpload,
          as: "url",
          attributes: ["filepath"],
        },
      ],
    });

    const directPermissions = updatedUserRaw.Permissions?.map(p => p.permission) || [];
    const rolePermissions = updatedUserRaw.roles?.Permissions?.map(p => p.permission) || [];
    const mergedPermissions = [...new Set([...directPermissions, ...rolePermissions])];

    const updatedUserResponse = {
      ...updatedUserRaw.toJSON(),
      permissions: mergedPermissions,
      direct_permissions: directPermissions,
    };

    return res.status(200).send({ 
      message: "Successfully Updated", 
      user: updatedUserResponse 
    });
  } catch (err) {
    // The error itself names tables and columns: it stays in the log.
    console.error("Updating a user failed:", err?.message || err);
    return res.status(500).json({ error: true, message: "Something went wrong" });
  }
});

function filterBelow(roles, parentId) {
  const arr = []
  const children = roles.filter(role => role.parent === parentId);
  children.map(role=>{
       arr.push(...filterBelow(roles, role.id))
  })
  arr.push(...children)
  return arr
}

function filterRolesBelow(roles, parentId) {
  const arr = []
  const parentRole = roles.find(role => role.id === parentId && role.parent==null);
  if(parentRole) {
    arr.push({...parentRole})
  }
  
  arr.push(...filterBelow(roles, parentId))
  return arr.sort((a,b)=>a.id-b.id);
}

route.get("/", verifyRoles(Roles.user_findAllRoles), async (req, res) => {
  try {
    const roles = await Role.findAll()
    const usr = await User.findOne({where: {id: req.user.id}})

    const userWhere = {};
    if (!req?.tenant?.isSuperAdmin) {
      userWhere.record_client_id = req?.tenant?.clientId ?? usr?.record_client_id;
    }

    const users = await User.findAll({
      where: userWhere,
      attributes: [
        "id",
        "first_name",
        "last_name",
        "username",
        "email",
        "phone",
        "gender",
        "about_me",
        "date_of_birth",
        "active",
        "blocked",
        "confirmed",
        "role_id",
        "employee_id"
      ],
      include: [
        {
          model: Permission,
          attributes: ["permission"],
          through: { attributes: [] },
        },
        {
          model: Role,
          as: "roles",
          attributes: ["role"],
          include: [
            {
              model: Permission,
              attributes: ["permission"],
              through: { attributes: [] },
            }
          ]
        },
        {
          model: UserUpload,
          as: "url",
          attributes: ["filepath"],
        },
      ],
    }).then((users) => {
      const filteredRoles = filterRolesBelow(roles,usr.role_id).map((frb)=>frb?.dataValues?.id)
      let updatedUsers = [];
      users.map((user) => {
        if(true || filteredRoles.includes(user.role_id)) {
          // Merge direct permissions and role permissions
          const directPermissions = user.Permissions?.map(p => p.permission) || [];
          const rolePermissions = user.roles?.Permissions?.map(p => p.permission) || [];
          const permissions = [...new Set([...directPermissions, ...rolePermissions])];

          var fullUrl = resolveMediaUrl(user?.url?.filepath, req);
            updatedUsers.push({
              id: user.id,
              first_name: user.first_name,
              last_name: user.last_name,
              full_name: user.first_name + " " + user.last_name,
              username: user.username,
              email: user.email,
              phone: user.phone,
              active: user.active,
              blocked: user.blocked,
              confirmed: user.confirmed,
              role: user.roles?.role,
              permissions: permissions,
              img_url: fullUrl,
              gender: user.gender,
              date_of_birth: user.date_of_birth,
              about_me: user.about_me,
              role_id: user.role_id,
              employee_id: user?.employee_id,
            
              user: {
                name: user.first_name + " " + user.last_name,
                url: fullUrl,
              },

            });
          }
      });

      res.json(updatedUsers.sort((a, b) => b.id - a.id));
    });
  } catch (error) {
    res.send({ error: error.message });
  }
});

route.get("/:id", verifyRoles(Roles.user_findOneRoles), async (req, res) => {
  try {
    const id = req.params.id;
    const where = { id };
    if (!req?.tenant?.isSuperAdmin) where.record_client_id = req?.tenant?.clientId ?? null;
    const users = await User.findOne({
      where,
      include: [
        {
          model: Permission,
          attributes: ["permission"],
          through: { attributes: [] },
        },
        {
          model: Role,
          as: "roles",
          attributes: ["role"],
          include: [
            {
              model: Permission,
              attributes: ["permission"],
              through: { attributes: [] },
            }
          ]
        },
        {
          model: UserUpload,
          as: "url",
          attributes: ["filepath"],
        },
        
      ],
    }).then((user) => {
        if (!user) return res.json({ error: true, message: "User Doesn't Exist" });
        // Merge direct permissions and role permissions
        const directPermissions = user.Permissions?.map(p => p.permission) || [];
        const rolePermissions = user.roles?.Permissions?.map(p => p.permission) || [];
        const permissions = [...new Set([...directPermissions, ...rolePermissions])];

        var fullUrl = resolveMediaUrl(user?.url?.filepath, req);
          
          const updatedUser = {
            ...user.toJSON(),
            img_url: fullUrl,
            permissions: permissions,
            // Direct (user-assigned) permissions only, used to seed the edit form
            direct_permissions: directPermissions,
          }
      


      res.json(updatedUser);
    });
  } catch (error) {
    res.send({ error: error.message });
  }
});

function convertPhoneNumber(inputPhoneNumber) {
  const cleanedNumber = inputPhoneNumber.replace(/\D/g, '');

  const countryCodeMatch = inputPhoneNumber.match(/^\+\d+/);

  if (countryCodeMatch) {
    const countryCode = countryCodeMatch[0];
    const phoneNumber = cleanedNumber.substring(countryCode.length - 1);

    const formattedNumber = countryCode + '-' + phoneNumber;

    return formattedNumber;
  } else {
    return inputPhoneNumber;
  }
}



module.exports = route;
