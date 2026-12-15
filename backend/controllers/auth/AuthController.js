const bcrypt = require("bcrypt");
const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const User = require("../../models/User");
const Permission = require("../../models/Permission");
const Role = require("../../models/Role");
const Device = require("../../models/Device");
const UserUpload = require("../../models/UserUpload");
const Sequelize = require("sequelize");
const express = require("express");
const { sendEmailLink, isEmailConfigured } = require("../../middlewares/emailController");
const route = express.Router();
require("dotenv").config();
const fs = require("fs");
const CryptoJS = require('crypto-js');
const { buildCompaniesPayload } = require("../../utils/tenantHelpers");
const { getBrandingForClient } = require("../../utils/brandingHelpers");
const { FOLDERS, uploadFile, resolveMediaUrl } = require("../../utils/r2Storage");

const emailAuthEnabled = process.env.EMAIL_AUTH == "true";
const smsVerificationEnabled = process.env.SMS_VERIFICATION == "true";

const rateLimit = require('express-rate-limit');

const encrypt = (data, key) => {
  if (!data) return null;
  const encrypted = CryptoJS.AES.encrypt(
    JSON.stringify(data),
    key
  ).toString();
  return encrypted;
};

const decrypt = (encryptedText, key) => {
  if (!encryptedText || !key) return null;
  try {
    const bytes = CryptoJS.AES.decrypt(encryptedText, key);
    const originalText = bytes.toString(CryptoJS.enc.Utf8);
    return originalText || null;
  } catch {
    return null;
  }
};

const parseLoginPayload = (body = {}) => {
  if (body.data) {
    const decryptedData = decrypt(body.data, mlek);
    if (decryptedData) {
      try {
        return JSON.parse(decryptedData);
      } catch {
        return {};
      }
    }
  }

  if (body.userOrEmail && body.password) {
    return {
      userOrEmail: body.userOrEmail,
      password: body.password,
      device: body.device,
      otp: body.otp,
    };
  }

  return {};
};

const mlek = "1edwrdkjakjfdk";

const loginLimiter = rateLimit({
  windowMs: 5 * 60 * 1000, // 5 minutes
  max: 5, // limit each combination of username and device to 5 attempts per windowMs
  keyGenerator: (req) => {
    const { userOrEmail, device } = parseLoginPayload(req.body);
    return `${userOrEmail || "unknown"}-${device || "unknown"}`;
  },
  handler: (req, res) => {
    const retryAfter = Math.ceil((req.rateLimit.resetTime - Date.now()) / 60000);
    res.json({
      error: true,
      message: `Too many login attempts. Try again in ${retryAfter} minute${retryAfter > 1 ? "s" : ""}.`
    });
  }
});

route.post("/login", loginLimiter, async (req, res) => {
  try {
    const extractedData = parseLoginPayload(req.body);
    // console.log(extractedData);
    const rateLimitRemaining = req.rateLimit ? req.rateLimit.remaining : "unknown"
    const { userOrEmail, password, device, otp="" } = extractedData;
    // if(!device) return res.status(400).json({message: "You are not authorized to login"})
    if (!userOrEmail || !password)
      return res
        .status(400)
        .json({ message: "Both username/email and password are required." });
    let where = {}
    if(emailAuthEnabled) {
      where = Sequelize.or({ username: userOrEmail }, { email: userOrEmail })
    } else {
      where = { username: userOrEmail }
    }
    const user = await User.findOne({
      where: where,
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

    if (!user)
      return res
        .status(401)
        .send({ message: "Incorrect Credentials."+(rateLimitRemaining != "unknown" ? " ( " + rateLimitRemaining + " attempts left )" : "") }); 
    const isValidUser = await bcrypt.compare(password, user.password);
    if (!isValidUser)
      return res
        .status(401)
        .send({ message: "Incorrect Credentials."+(rateLimitRemaining != "unknown" ? " ( " + rateLimitRemaining + " attempts left )" : "") });

    if(!user?.active) {
      return res.json({error: true, message: "You account has been disabled."})
    }
    const devices = await Device.findOne({
      where: { device: device ?? null, user_id: user.id },
    });

    let checkDevice = smsVerificationEnabled;
    // let checkDevice = true;
    if(checkDevice && String(otp)?.length == 6 && user?.device_otp == otp && device) {
      await user.createDevice({
        device: device,
      });
      user.device_otp = null
      await user.save();
      checkDevice = false;
    } else if(String(otp) && device && user?.device_otp != otp && user?.device_otp) {
      return res.json({error: true, otp: user?.device_otp, message: "Invalid OTP. Please try again."})
    }

    /*   
      if(user?.password_change_required) {
        const token = jwt.sign({id: user.id, device: device??null}, process.env.ACCESS_TOKEN_SECRET, { expiresIn: process.env.EMAIL_TOKEN_EXPIRES_IN, algorithm: 'HS256'} )
        user.reset_password_token = token
        await user.save()
        await sendEmailLink({send_to: user.email, token: token, type: "first-time-password", username: user.first_name+" "+user.last_name})
        return res.json({message: "We have sent you a password reset link to your email address, change your password first before using the system."})
      }


      if(!devices) {
         const token = jwt.sign({id: user.id, device: device??null}, process.env.ACCESS_TOKEN_SECRET, { expiresIn: process.env.EMAIL_TOKEN_EXPIRES_IN, algorithm: 'HS256'} )
         const result = await sendEmailLink({send_to: user.email, token: token, type: "new-device", username: user.first_name+" "+user.last_name})
         if(result == true) {
           return res.json({message: "We have sent you a confirmation link to your email address"})
         } else {
           return res.json({message: "Error in the email server, check back again soon"})
         }
      }

      if(!user?.confirmed) {
        const token = jwt.sign({id: user.id, device: device??null}, process.env.ACCESS_TOKEN_SECRET, { expiresIn: process.env.EMAIL_TOKEN_EXPIRES_IN, algorithm: 'HS256'} )
        await sendEmailLink({send_to: user.email, token: token, type: "verify-email", username: user.first_name+" "+user.last_name})
        return res.json({message: "We have sent you a confirmation link to your email address"})
      }
*/

    if(!devices && checkDevice) {
      const otp =  Math.floor(100000 + Math.random() * 900000);
      user.device_otp = String(otp);
      await user.save();
      return res.json({otp: otp, message: "Please verify your device"})
    }

    // Merge direct permissions and role permissions
    const directPermissions = user.Permissions?.map(p => p.permission) || [];
    const rolePermissions = user.roles?.Permissions?.map(p => p.permission) || [];
    const permissions = [...new Set([...directPermissions, ...rolePermissions])];

    var fullUrl = resolveMediaUrl(user?.url?.filepath, req);

    const allCompanies = await buildCompaniesPayload(req, user, permissions);
    const branding = await getBrandingForClient(user?.record_client_id);

    const updatedUser = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      username: user.username,
      phone: user.phone,
      active: user.active,
      blocked: user.blocked,
      confirmed: user.confirmed,
      role: user.roles?.role,
      role_id: user.role_id,
      gender: user.gender,
      date_of_birth: user.date_of_birth,
      about_me: user.about_me,
      permissions: permissions,
      img_url: fullUrl,
      warehouse_id: user.warehouse_id,
      client_id: user?.record_client_id,
      company_id: user?.record_company_id,
      companies: allCompanies,
    };

    const userData = {
      id: updatedUser.id,
      role: updatedUser.role,
      permissions: updatedUser.permissions,
      client: updatedUser.client_id,
      company: updatedUser.company_id,
    };
    
    const refreshData = {
      id: updatedUser.id,
    };
    const accessToken = generateAccessToken(userData);
    const refreshToken = jwt.sign(
      refreshData,
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN, algorithm: "HS256" }
    );
    user.refresh_token = refreshToken;
    user.save();
    res.cookie("rt", refreshToken, {
      httpOnly: true,
      secure: false,
      maxAge: convertToMilliseconds(process.env.REFRESH_TOKEN_EXPIRES_IN),
    });

    const responseData = {
      user: updatedUser,
      accessToken: accessToken,
      rt: refreshToken,
      branding,
      message: "Successfully Logged In!",
    };
    const key = `${userOrEmail}-${device}`;
    // Reset the rate limit for this key
    loginLimiter.resetKey(key);
    // Proceed with successful login response
    return res.json(responseData);
  } catch (e) {
    res.json({ error: e.message });
  }
});

function generateAccessToken(user) {
  return jwt.sign(user, process.env.ACCESS_TOKEN_SECRET, {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN,
    algorithm: "HS256",
  });
}

function convertToMilliseconds(timeString) {
  const unit = timeString.slice(-1);
  const value = parseInt(timeString.slice(0, -1));
  switch (unit) {
    case "s":
      return value * 1000;
    case "m":
      return value * 60 * 1000;
    case "h":
      return value * 60 * 60 * 1000;
    case "d":
      return value * 24 * 60 * 60 * 1000;
    default:
      throw new Error("Invalid time unit specified");
  }
}

route.post("/verify_email", async (req, res) => {
  const { token } = req.body;
  if (!token) return res.json({ error: true, message: "Email Not Verified!" });
  try {
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
      algorithms: ["HS256"],
    });
    const user = await User.findOne({ where: { id: decodedToken.id } });
    if (user) {
      user.confirmed = 1;
      await user.save();
      if (decodedToken?.device) {
        await user.createDevice({
          device: decodedToken.device,
        });
      }
      return res.json({ message: "Email Verified Successfully" });
    }
    res.json({ error: true, message: "Token Expired, Try Again Later!" });
  } catch (e) {
    res.sendStatus(401);
  }
});

route.post("/verify_new_device", async (req, res) => {
  const { token } = req.body;
  if (!token) return res.json({ error: true, message: "Device Not Verified!" });
  try {
    const decodedToken = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET, {
      algorithms: ["HS256"],
    });
    const user = await User.findOne({ where: { id: decodedToken.id } });
    if (user) {
      user.confirmed = 1;
      await user.save();
      if (decodedToken?.device) {
        await user.createDevice({
          device: decodedToken.device,
        });
      }
      return res.json({ message: "Device Verified Successfully" });
    }
    res.json({ error: true, message: "Token Expired, Try Again Later!" });
  } catch (e) {
    res.sendStatus(401);
  }
});

// Reset links have a key of their own, so one can never pass as an access token.
const resetSecret = () => `${process.env.ACCESS_TOKEN_SECRET}:reset-password`;

/** Only this fingerprint is stored: reading the database does not give a working link. */
const hashResetToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

const resetLimit = (options) =>
  rateLimit({
    windowMs: 15 * 60 * 1000,
    handler: (req, res) => {
      const minutes = Math.max(1, Math.ceil((req.rateLimit.resetTime - Date.now()) / 60000));
      res.status(429).json({
        error: true,
        message: `Too many requests. Try again in ${minutes} minute${minutes > 1 ? "s" : ""}.`,
      });
    },
    ...options,
  });

const resetEmailLimiter = resetLimit({
  max: 3,
  keyGenerator: (req) => `reset-${String(req.body?.email ?? "").trim().toLowerCase()}`,
});
const resetAddressLimiter = resetLimit({ max: 20 });

route.post("/reset_password", resetAddressLimiter, resetEmailLimiter, async (req, res) => {
  try {
    const email = typeof req.body?.email === "string" ? req.body.email.trim() : "";
    if (!email) return res.status(400).json({ error: true, message: "Enter your email address." });
    if (!isEmailConfigured()) {
      return res.status(503).json({
        error: true,
        message: "Password reset emails are not set up yet. Please contact support.",
      });
    }

    const user = await User.findOne({ where: { email } });
    if (user?.active && !user.blocked) {
      const token = jwt.sign({ id: user.id, jti: crypto.randomUUID() }, resetSecret(), {
        expiresIn: process.env.EMAIL_TOKEN_EXPIRES_IN || "1h",
        algorithm: "HS256",
      });
      const { iat, exp } = jwt.decode(token);
      user.reset_password_token = hashResetToken(token);
      await user.save();

      const sent = await sendEmailLink({
        send_to: user.email,
        token,
        type: "reset-password",
        username: [user.first_name, user.last_name].filter(Boolean).join(" "),
        minutes: Math.round((exp - iat) / 60),
      });
      if (!sent) {
        user.reset_password_token = "";
        await user.save();
        return res.status(502).json({
          error: true,
          message: "We could not send the email. Please try again later.",
        });
      }
    }

    // The same answer whether or not the account exists.
    return res.json({
      message: "If an account uses this email address, we have sent it a reset link. Check your spam folder too.",
    });
  } catch (e) {
    console.error("Password reset request failed:", e.message);
    return res.status(500).json({ error: true, message: "Something went wrong. Please try again." });
  }
});

/** The user a reset link belongs to, or null when it is wrong, used or expired. */
async function findUserByResetToken(token) {
  if (typeof token !== "string" || !token) return null;
  try {
    const { id } = jwt.verify(token, resetSecret(), { algorithms: ["HS256"] });
    return await User.findOne({ where: { id, reset_password_token: hashResetToken(token), active: true } });
  } catch (e) {
    if (e instanceof jwt.JsonWebTokenError) return null;
    throw e;
  }
}

route.post("/set_new_password", async (req, res) => {
  try {
    const { newPassword, resetToken } = req.body ?? {};
    const user = await findUserByResetToken(resetToken);
    if (!user) {
      return res.json({ error: true, message: "This reset link is wrong, already used or expired. Ask for a new one." });
    }
    if (!newPassword) return res.json({ error: false, message: "Valid Token" });
    if (typeof newPassword !== "string" || newPassword.length < 6) {
      return res.json({ error: true, message: "Password must be at least 6 characters." });
    }

    user.password = await bcrypt.hash(newPassword, 10);
    user.reset_password_token = "";
    // Whoever was logged in with the old password has to log in again.
    user.refresh_token = "";
    user.confirmed = true;
    await user.save();
    return res.json({ message: "Successfully Updated" });
  } catch (e) {
    console.error("Password reset failed:", e.message);
    return res.status(500).json({ error: true, message: "Something went wrong. Please try again." });
  }
});

const checkUsernameOrPasswordExist = async (req, res, next) => {
  try {
    const { first_name, last_name, username, email } = req.body;
    const usernameFound = await User.findAll({
      where: { username: username ?? "" },
    });
    if (usernameFound.length > 0) {
      const { file } = req?.files || {};
      if (file) {
        fs.unlink(file.tempFilePath, (err) => {});
      }
      return res.json({ error: true, message: "Username Already Exist!" });
    }

    const emailFound = await User.findAll({
      where: { email: email ?? "" },
    });
    if (emailFound.length > 0) {
      const { file } = req.files || {};
      if (file) {
        fs.unlink(file.tempFilePath, (err) => {});
      }
      return res.json({ error: true, message: "Email Already Exist!" });
    }

    if (!first_name) {
      const { file } = req.files || {};
      if (file) {
        fs.unlink(file.tempFilePath, (err) => {});
      }
      return res.json({ error: true, message: "First name is required!" });
    }

    if (!last_name) {
      const { file } = req.files || {};
      if (file) {
        fs.unlink(file.tempFilePath, (err) => {});
      }
      return res.json({ error: true, message: "Last name is required!" });
    }

    next();
  } catch (err) {
    console.log(err);
  }
};

const uploadFilesProfile = (update = false) => {
  return async (req, res, next) => {
    try {
      if (!req.files || !req.files.file) {
        return next();
      }

      const file = req.files.file;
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
      return res.status(500).json({ error: true, message: err?.message || "Upload failed" });
    }
  };
};

// route.post(
//   "/create_account", (req, res) => {
//     return res.json({message: "create_account"})
//   }
// )
route.post(
  "/create_account1",
  checkUsernameOrPasswordExist,
  uploadFilesProfile(false),
  async (req, res) => {
    try {
      const {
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
      } = req.body;
      User.create({
        //basic
        first_name: first_name ?? "",
        last_name: last_name ?? "",
        username: username ?? "",
        email: email ?? "",
        phone: phone ?? "",
        password: bcrypt.hashSync(password ?? "", 10),
        upload_id: req.userUpload ?? null,
        role_id: role == 12 ? 12 : 5,
        date_of_birth: date_of_birth,
        gender: gender,
        // added_by: req.user.id,
        // updated_by: req.user.id,
        about_me: about_me ?? "",

        //other
        active: true,
        confirmed: false,
      }).then((user) => {
        user
          .createDevice({
            device: device ?? "",
          })
          .then(async (_) => {
            // Role permissions are inherited at login — do not snapshot them
            // onto UserPermission or they will stick after role edits.
            return res.status(200).send({ message: "Successfully Registered" });
          });
      });
    } catch (e) {
      if (e?.errors?.length > 0 && e?.errors[0]?.message) {
        return res.json({ error: true, message: e?.errors[0]?.message });
      } else if (e?.message) {
        res.json({ error: true, message: e?.message });
      } else {
        return res.json({ error: true, message: "Something went wrong" });
      }
    }
  }
);

// Public self-service signup for tenants and landlords.
// Tenant -> role_id 4, Landlord -> role_id 3. Role permissions are inherited
// from the role at login time (see the /login include above), so we only need
// to set role_id here. Landlord verification remains a separate dashboard step.
const SIGNUP_ROLES = {
  tenant: 4,
  landlord: 3,
};

route.post("/register", async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      username,
      email,
      phone,
      password,
      role,
      device,
    } = req.body || {};

    const roleId = SIGNUP_ROLES[String(role || "").toLowerCase()];
    if (!roleId) {
      return res.json({ error: true, message: "Please choose an account type (tenant or landlord)." });
    }
    if (!first_name) {
      return res.json({ error: true, message: "First name is required!" });
    }
    if (!last_name) {
      return res.json({ error: true, message: "Last name is required!" });
    }
    if (!username) {
      return res.json({ error: true, message: "Username is required!" });
    }
    if (!email) {
      return res.json({ error: true, message: "Email is required!" });
    }
    if (!password || String(password).length < 6) {
      return res.json({ error: true, message: "Password must be at least 6 characters." });
    }

    const usernameFound = await User.findOne({ where: { username } });
    if (usernameFound) {
      return res.json({ error: true, message: "Username already exists!" });
    }
    const emailFound = await User.findOne({ where: { email } });
    if (emailFound) {
      return res.json({ error: true, message: "Email already exists!" });
    }

    const createdUser = await User.create({
      first_name,
      last_name,
      username,
      email,
      phone: phone ?? "",
      password: bcrypt.hashSync(password, 10),
      role_id: roleId,
      record_client_id: 1,
      record_company_id: 1,
      active: true,
      confirmed: true,
    });

    await createdUser.createDevice({ device: device ?? "" });

    // Reload with permissions/role so we can issue a session identical to login.
    const user = await User.findOne({
      where: { id: createdUser.id },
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
            },
          ],
        },
        {
          model: UserUpload,
          as: "url",
          attributes: ["filepath"],
        },
      ],
    });

    const directPermissions = user.Permissions?.map((p) => p.permission) || [];
    const rolePermissions = user.roles?.Permissions?.map((p) => p.permission) || [];
    const permissions = [...new Set([...directPermissions, ...rolePermissions])];

    const fullUrl = resolveMediaUrl(user?.url?.filepath, req);

    const allCompanies = await buildCompaniesPayload(req, user, permissions);
    const branding = await getBrandingForClient(user?.record_client_id);

    const updatedUser = {
      id: user.id,
      first_name: user.first_name,
      last_name: user.last_name,
      email: user.email,
      username: user.username,
      phone: user.phone,
      active: user.active,
      blocked: user.blocked,
      confirmed: user.confirmed,
      role: user.roles?.role,
      role_id: user.role_id,
      gender: user.gender,
      date_of_birth: user.date_of_birth,
      about_me: user.about_me,
      permissions: permissions,
      img_url: fullUrl,
      warehouse_id: user.warehouse_id,
      client_id: user?.record_client_id,
      company_id: user?.record_company_id,
      companies: allCompanies,
    };

    const accessToken = generateAccessToken({
      id: updatedUser.id,
      role: updatedUser.role,
      permissions: updatedUser.permissions,
      client: updatedUser.client_id,
      company: updatedUser.company_id,
    });
    const refreshToken = jwt.sign(
      { id: updatedUser.id },
      process.env.REFRESH_TOKEN_SECRET,
      { expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN, algorithm: "HS256" }
    );
    user.refresh_token = refreshToken;
    await user.save();
    res.cookie("rt", refreshToken, {
      httpOnly: true,
      secure: false,
      maxAge: convertToMilliseconds(process.env.REFRESH_TOKEN_EXPIRES_IN),
    });

    return res.json({
      user: updatedUser,
      accessToken: accessToken,
      rt: refreshToken,
      branding,
      message: "Account created successfully!",
    });
  } catch (e) {
    if (e?.errors?.length > 0 && e?.errors[0]?.message) {
      return res.json({ error: true, message: e?.errors[0]?.message });
    }
    return res.json({ error: true, message: e?.message || "Something went wrong" });
  }
});

module.exports = route;
